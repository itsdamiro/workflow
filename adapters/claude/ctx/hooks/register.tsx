import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

const canContinue = atom({ plugin: 'ctx', key: 'canContinue' } as const, false)

// Absolute limits suit a large window; a smaller window caps them by share.
const SOFT = 150000
const HARD = 200000
const SOFT_SHARE = 0.75
const HARD_SHARE = 0.9

const k = (n: number) => `${Math.round(n / 1000)}k`

// For the owner only: the assistant is not told, and does not stop for its size (ADR 034).
// The status line takes plain text, so the colour is an emoji dot.
const line = (n: number, window: number) =>
  n >= Math.min(HARD, window * HARD_SHARE)
    ? `🔴 ${k(n)} · clear now`
    : n >= Math.min(SOFT, window * SOFT_SHARE)
      ? `🟡 ${k(n)} · close after this slice`
      : `🟢 ${k(n)}`

const LOOK_EVERY_MS = 10000

let size: string | undefined // the size as last read
let away: string | undefined

// What the owner's `/away` flag says (ADR 026, docs/sop/away.md); undefined when there is none. The git-safety hook looks in the same place.
async function readAway($: EngineInterface) {
  let path = ''
  try {
    path = (await $.env.get('WORKFLOW_AWAY_FILE')) || `${await $.env.get('HOME')}/.config/workflow/away`
    const flag = await $.fs.read(path)
    const field = (name: string) => flag.match(new RegExp(`^${name}: *(.*)$`, 'm'))?.[1]?.trim()
    const since = field('Away since')
    const note = field('Note')
    return `Away${since ? ` since ${since}` : ''}${note && note !== '(none)' ? ` (${note})` : ''}`
  } catch {
    const isThere = await $.fs.exists(path).catch(() => false)
    return isThere ? 'Away' : undefined // the hook goes by the file's existence, so a failed read must not read as "back"
  }
}

const show = ($: EngineInterface) => $.ui.status([size, away].filter(Boolean).join(' · ') || undefined)

// A failed reading leaves the size as it was and never blocks the event.
async function refresh($: EngineInterface) {
  try {
    const { context } = await $.session.usage()
    size = context.tokens == null ? undefined : line(context.tokens, context.window)
  } catch {}
  away = await readAway($)
  show($)
}

// For a session that sits idle while the flag is set or removed in another one.
async function lookAway($: EngineInterface) {
  const before = away
  away = await readAway($)
  if (away !== before) show($)
}

const BUSY = ['pending', 'running', 'waiting']

// What the "Last active" line of a handoff says once its slice is closed or its round merged (docs/COLLABORATION_STANDARDS.md).
const CLOSED = /\*\*Last active:\*\*[^;]*; doing: nothing, [\w-]+ (closed|merged)\b/

// The handoff is the last thing committed, nothing changed since, this session wrote it, it says the slice is
// closed, and no subagent is still at work (ADR 028). A check that cannot run, or takes too long, is a no.
async function isHandedOff($: EngineInterface) {
  // These run unasked, so they must not take the index lock from a git command of the owner's.
  const git = (...args: string[]) => $.process.run(['git', '--no-optional-locks', ...args], { timeoutMs: 3000 })
  try {
    if ((await $.agent.list()).some(agent => BUSY.includes(agent.status))) return false
    const status = await git('status', '--porcelain')
    if (status.exitCode !== 0 || status.stdout !== '') return false
    const last = await git('log', '-1', '--format=%H %ct', '--', ':/docs/HANDOFF.md')
    const [sha, seconds] = last.stdout.trim().split(' ')
    if (last.exitCode !== 0 || !sha) return false
    const { startedAt } = await $.session.usage()
    if (Number(seconds) * 1000 <= startedAt) return false // also what keeps the button away after a /clear
    if ((await git('diff', '--quiet', sha, 'HEAD')).exitCode !== 0) return false
    return CLOSED.test((await git('show', 'HEAD:docs/HANDOFF.md')).stdout)
  } catch {
    return false
  }
}

let turns = 0 // turns started, so a press can tell that one began while it was checking
let isPressed = false

async function clearAndContinue($: EngineInterface) {
  if (isPressed) return // a double press would clear the new session too
  isPressed = true
  try {
    const turnsBefore = turns
    const isSafe = await isHandedOff($)
    await update($, canContinue, () => false)
    if (!isSafe || turns !== turnsBefore) {
      $.ui.toast('Not cleared: something changed since the handoff, or work is still running')
      return
    }
    const before = await $.session.id()
    await $.command.run({ command: 'clear' })
    if ((await $.session.id()) === before) throw new Error('the session was not cleared')
    await $.prompt.submit({ text: 'Read the handoff and continue.', asUser: true })
  } catch (error) {
    $.ui.toast(`Clear and continue stopped: ${error instanceof Error ? error.message : error}`)
  } finally {
    isPressed = false
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await refresh($)
    $.clock.every(LOOK_EVERY_MS, () => lookAway($))
    return next(e)
  })

  // A /clear typed by hand raises this and no session.start.
  on('session.end', async ($, e, next) => {
    await update($, canContinue, () => false)
    return next(e)
  })

  on('turn.start', ($, e, next) => {
    turns += 1
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await refresh($)
    if (e.agentId) return next(e) // a subagent's end is never the moment to clear
    const isSafe = await isHandedOff($)
    await update($, canContinue, () => isSafe)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || e.props.isWorking || !(await read($, canContinue))) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    return (
      <Box gap="sm">
        <Text dimColor>The handoff is committed.</Text>
        <Button key="continue" label="Clear and continue" onPress={() => clearAndContinue($)} />
      </Box>
    )
  })
}
