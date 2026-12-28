import { expect, test } from 'claude-code/testing'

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

test('a failed reading leaves the line alone and the event goes on', async ($, on) => {
  const shown = await run(() => new Error('no usage'), $, on)
  expect(shown).toEqual([])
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
