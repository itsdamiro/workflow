import { expect, test } from 'claude-code/testing'

// The Clear and continue button (ADR 028): when it is drawn, and what a press runs. Git is answered by hand.
const TURN = { answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as const
const START = 1_000_000_000
const CLOSED = '# Handoff\n\n- **Last active:** 2026-12-23 08:36; doing: nothing, slice closed: all reviewed; next: the walk.\n'
const WALKING = '# Handoff\n\n- **Last active:** 2026-12-23 16:26; doing: the walk; next: the merge.\n'

type World = {
  status: string
  committedAt: number // the handoff's last commit, in seconds
  isSameTree: boolean
  handoff: string // its committed text; empty when git cannot read it
  isRepository: boolean
  clears: boolean
  agent: string // the status of the session's one subagent
  duringCheck?: () => Promise<unknown> // runs at each git read
}

async function open($: any, on: any, change: Partial<World> = {}, props = {}) {
  const world: World = {
    status: '', committedAt: START / 1000 + 60, isSameTree: true, handoff: CLOSED, isRepository: true, clears: true, agent: 'completed', ...change,
  }
  const did: string[] = []
  const git: (readonly string[])[] = []
  let id = 'old'
  on('session.usage', () => ({ value: { startedAt: START, rateLimits: [], context: { tokens: 1000, window: 1000000 } } }))
  on('session.id', () => ({ value: id }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', (_: unknown, e: { text: string }) => {
    did.push(`toast: ${e.text}`)
    return { value: undefined }
  })
  on('turn.complete', () => ({ text: '' }))
  on('turn.start', (_: unknown, e: { turnId: string }) => ({ turnId: e.turnId }))
  on('session.end', (_: unknown, e: { sessionId: string }) => ({ sessionId: e.sessionId }))
  on('agent.list', () => ({ value: [{ id: 'a1', status: world.agent }] }))
  on('process.run', async (_: unknown, e: { argv: readonly string[] }) => {
    git.push(e.argv)
    await world.duringCheck?.()
    const answer = (exitCode: number, stdout = '') => ({
      value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
    })
    if (!world.isRepository) return answer(128)
    if (e.argv.includes('status')) return answer(0, world.status)
    if (e.argv.includes('log')) return answer(0, world.committedAt ? `abc ${world.committedAt}\n` : '')
    if (e.argv.includes('HEAD:docs/HANDOFF.md')) return answer(world.handoff ? 0 : 128, world.handoff)
    return answer(world.isSameTree ? 0 : 1)
  })
  on('command.run', (_: unknown, e: { command: string }) => {
    did.push(`/${e.command}`)
    if (world.clears) id = 'new'
    return { text: '' }
  })
  on('prompt.submit', (_: unknown, e: { text: string }) => {
    did.push(e.text)
    return { text: e.text }
  })
  await $.turn.complete(TURN)
  const band = await $.ui.mount({
    plugin: 'ctx', surface: 'desktop', component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, ...props },
  })
  return { band, did, git, world, button: () => band.find({ key: 'continue' }) }
}

test('a press clears, then submits the prompt, and the button goes', async ($, on) => {
  const { band, did, button } = await open($, on)
  expect(await button()).toBeDefined()
  await band.press({ key: 'continue' })
  expect(did).toEqual(['/clear', 'Read the handoff and continue.'])
  expect(await button()).toBeUndefined()
  await band.unmount()
})

for (const words of ['R1-02 closed', 'round merged']) {
  test(`a close worded "${words}" draws the button too`, async ($, on) => {
    const { band, button } = await open($, on, { handoff: CLOSED.replace('slice closed', words) })
    expect(await button()).toBeDefined()
    await band.unmount()
  })
}

test('a file changed after the button was drawn: nothing is cleared', async ($, on) => {
  const { band, did, world, button } = await open($, on)
  world.status = ' M notes.md\n'
  await band.press({ key: 'continue' })
  expect(did).toEqual(['toast: Not cleared: something changed since the handoff, or work is still running'])
  expect(await button()).toBeUndefined()
  await band.unmount()
})

test('the handoff names a step in progress after the button was drawn: nothing is cleared', async ($, on) => {
  const { band, did, world, button } = await open($, on)
  world.handoff = WALKING
  await band.press({ key: 'continue' })
  expect(did).toEqual(['toast: Not cleared: something changed since the handoff, or work is still running'])
  expect(await button()).toBeUndefined()
  await band.unmount()
})

test('a clear that did not happen submits nothing', async ($, on) => {
  const { band, did } = await open($, on, { clears: false })
  await band.press({ key: 'continue' })
  expect(did).toEqual(['/clear', 'toast: Clear and continue stopped: the session was not cleared'])
  await band.unmount()
})

test('a second press while the first is checking does nothing', async ($, on) => {
  const { band, did } = await open($, on)
  await Promise.all([band.press({ key: 'continue' }), band.press({ key: 'continue' })])
  expect(did).toEqual(['/clear', 'Read the handoff and continue.'])
  await band.unmount()
})

test('a turn that starts during the check: nothing is cleared', async ($, on) => {
  const { band, did, world } = await open($, on)
  world.duringCheck = () => $.turn.start({ text: 'one more thing', turnId: 't2' })
  await band.press({ key: 'continue' })
  expect(did).toEqual(['toast: Not cleared: something changed since the handoff, or work is still running'])
  await band.unmount()
})

test('a subagent started after the button was drawn: nothing is cleared', async ($, on) => {
  const { band, did, world } = await open($, on)
  world.agent = 'running'
  await band.press({ key: 'continue' })
  expect(did).toEqual(['toast: Not cleared: something changed since the handoff, or work is still running'])
  await band.unmount()
})

test('a /clear typed by hand takes the button away', async ($, on) => {
  const { band, button } = await open($, on)
  expect(await button()).toBeDefined()
  await $.session.end({ reason: 'clear', sessionId: 'old', resume: { id: 'old' } })
  expect(await button()).toBeUndefined()
  await band.unmount()
})

test("a subagent's end reads no git, and no read takes the index lock", async ($, on) => {
  const { band, git } = await open($, on)
  expect(git.length).toBe(4)
  expect(git.every(argv => argv[1] === '--no-optional-locks')).toBe(true)
  await $.turn.complete({ ...TURN, agentId: 'a1' })
  expect(git.length).toBe(4)
  await band.unmount()
})

const HIDDEN: [string, Partial<World>, object?][] = [
  ['a changed or untracked file', { status: '?? new.md\n' }],
  ['a commit after the handoff', { isSameTree: false }],
  ['a handoff older than the session', { committedAt: START / 1000 - 60 }],
  ['a project with no committed handoff', { committedAt: 0 }],
  ['a handoff that names a step in progress', { handoff: WALKING }],
  ['a pause for an answer', { handoff: WALKING.replace('the walk; next: the merge', 'nothing, waiting for a yes before the round is merged') }],
  ['a round that is not merged', { handoff: WALKING.replace('the walk', 'nothing, the round is not merged') }],
  ['work that follows a close', { handoff: WALKING.replace('the walk', 'fixes after R1-02 closed') }],
  ['the words only under what is next', { handoff: WALKING.replace('the merge', 'doing: nothing, slice closed') }],
  ['the words only on another line', { handoff: `${WALKING}- A closed slice reads; doing: nothing, slice closed\n` }],
  ['a handoff git cannot read', { handoff: '' }],
  ['a folder outside a repository', { isRepository: false }],
  ['a subagent still running', { agent: 'running' }],
  ['a subagent waiting to go on', { agent: 'waiting' }],
  ['a turn that is running', {}, { isWorking: true }],
]
for (const [name, world, props] of HIDDEN) {
  test(`no button: ${name}`, async ($, on) => {
    const { band, button } = await open($, on, world, props)
    expect(await button()).toBeUndefined()
    await band.unmount()
  })
}
