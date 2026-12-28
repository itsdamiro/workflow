import { expect, mock, test } from 'claude-code/testing'

const TURN = {
  answer: '',
  durationMs: 1,
  isAborted: false,
  turnId: 't1',
  reason: 'answer',
} as const

// Nothing sits beneath the plugin: each hook here stands for the engine.
async function run(
  usage: () => { context: { tokens?: number; window: number } } | Error,
  $: any,
  on: any,
) {
  mock.clock(on)
  const shown: (string | undefined)[] = []
  on('session.usage', () => {
    const u = usage()
    if (u instanceof Error) throw u
    return { value: { startedAt: 0, rateLimits: [], ...u } }
  })
  on('ui.status', (_: unknown, e: { text: string | undefined }) => {
    shown.push(e.text)
    return { value: undefined }
  })
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  await $.turn.complete(TURN)
  return shown
}

test('a large window shows the absolute limits', async ($, on) => {
  let tokens = 40000
  const shown = await run(() => ({ context: { tokens, window: 1000000 } }), $, on)
  tokens = 150000
  await $.turn.complete(TURN)
  tokens = 200000
  await $.turn.complete(TURN)
  expect(shown).toEqual(['🟢 40k', '🟢 40k', '🟡 150k · close after this slice', '🔴 200k · clear now'])
})

test('a small window caps the limits by its share', async ($, on) => {
  // 100k window: yellow from 75k, red from 90k, though the absolute limits are higher.
  const shown = await run(() => ({ context: { tokens: 80000, window: 100000 } }), $, on)
  expect(shown.at(-1)).toBe('🟡 80k · close after this slice')
})

test('a small window turns red at its share too', async ($, on) => {
  const shown = await run(() => ({ context: { tokens: 95000, window: 100000 } }), $, on)
  expect(shown.at(-1)).toBe('🔴 95k · clear now')
})

test('no reading clears the line', async ($, on) => {
  const shown = await run(() => ({ context: { window: 200000 } }), $, on)
  expect(shown.at(-1)).toBeUndefined()
})

test('a failed reading leaves the size as it was and the event goes on', async ($, on) => {
  let isBroken = false
  const shown = await run(() => (isBroken ? new Error('no usage') : { context: { tokens: 40000, window: 1000000 } }), $, on)
  isBroken = true
  await $.turn.complete(TURN)
  expect(shown.at(-1)).toBe('🟢 40k')
})

// The away flag (ADR 026). `world.flag` is the text of the file, undefined when there is none.
async function openAway($: any, on: any, flag: string | undefined, variables: Record<string, string> = { HOME: '/home/me' }, tokens: number | undefined = 40000) {
  const world = { flag, isReadable: true, paths: new Set<string>(), shown: [] as (string | undefined)[] }
  const clock = mock.clock(on)
  mock.env(on, variables)
  on('fs.read', (_: unknown, e: { path: string }) => {
    world.paths.add(e.path)
    if (world.flag === undefined || !world.isReadable) throw new Error('no file, or no permission')
    return { value: world.flag }
  })
  on('fs.exists', () => ({ value: world.flag !== undefined }))
  on('session.usage', () => ({ value: { startedAt: 0, rateLimits: [], context: { tokens, window: 1000000 } } }))
  on('ui.status', (_: unknown, e: { text: string | undefined }) => {
    world.shown.push(e.text)
    return { value: undefined }
  })
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  await $.session.start({ cwd: '/', surface: 'desktop', isInteractive: true })
  return { world, clock }
}
const FLAG = 'Away since: 2026-12-24 23:10\nProcedure: /somewhere/away.md\n'

test('away: the line says since when, after the size', async ($, on) => {
  const { world } = await openAway($, on, FLAG)
  expect(world.shown).toEqual(['🟢 40k · Away since 2026-12-24 23:10'])
  expect([...world.paths]).toEqual(['/home/me/.config/workflow/away'])
})

test('not away: the line holds the size alone', async ($, on) => {
  const { world } = await openAway($, on, undefined)
  expect(world.shown).toEqual(['🟢 40k'])
})

for (const [note, tail] of [['back around 6', ' (back around 6)'], ['(none)', ''], ['', '']]) {
  test(`away with the note "${note}"`, async ($, on) => {
    const { world } = await openAway($, on, `${FLAG}Note: ${note}\n`)
    expect(world.shown).toEqual([`🟢 40k · Away since 2026-12-24 23:10${tail}`])
  })
}

test('away is shown before there is a size, and for a flag with no time in it', async ($, on) => {
  const { world } = await openAway($, on, '', undefined, null as any)
  expect(world.shown).toEqual(['Away'])
})

test('a flag that is there but cannot be read still says away', async ($, on) => {
  const { world, clock } = await openAway($, on, FLAG)
  world.isReadable = false
  await clock.advance(10000)
  expect(world.shown.at(-1)).toBe('🟢 40k · Away')
})

test('WORKFLOW_AWAY_FILE names the file', async ($, on) => {
  const { world } = await openAway($, on, FLAG, { HOME: '/home/me', WORKFLOW_AWAY_FILE: '/elsewhere/flag' })
  expect([...world.paths]).toEqual(['/elsewhere/flag'])
})

test('an empty WORKFLOW_AWAY_FILE means the default place', async ($, on) => {
  const { world } = await openAway($, on, FLAG, { HOME: '/home/me', WORKFLOW_AWAY_FILE: '' })
  expect([...world.paths]).toEqual(['/home/me/.config/workflow/away'])
})

test('an idle session shows a flag set elsewhere, and its removal, within ten seconds', async ($, on) => {
  const { world, clock } = await openAway($, on, undefined)
  world.flag = FLAG
  await clock.advance(10000)
  await clock.advance(10000)
  world.flag = undefined
  await clock.advance(10000)
  expect(world.shown).toEqual(['🟢 40k', '🟢 40k · Away since 2026-12-24 23:10', '🟢 40k'])
})

test('far past the limit a prompt still arrives as typed: the assistant is not told to stop (ADR 034)', async ($, on) => {
  const entered: { text: string; context?: readonly string[] }[] = []
  on('session.usage', () => ({ value: { startedAt: 0, rateLimits: [], context: { tokens: 900000, window: 1000000 } } }))
  on('prompt.submit', (_: unknown, e: { text: string; context?: readonly string[] }) => {
    entered.push({ text: e.text, context: e.context })
    return { text: e.text }
  })
  await $.prompt.submit({ text: 'carry on' })
  expect(entered).toEqual([{ text: 'carry on', context: undefined }])
})
