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

// Sends one prompt at the given size and returns what entered the conversation.
async function send(usage: () => { tokens?: number; window: number }, $: any, on: any) {
  const entered: { text: string; context?: readonly string[] }[] = []
  on('session.usage', () => ({ value: { startedAt: 0, rateLimits: [], context: usage() } }))
  on('prompt.submit', (_: unknown, e: { text: string; context?: readonly string[] }) => {
    entered.push({ text: e.text, context: e.context })
    return { text: e.text, context: e.context }
  })
  await $.prompt.submit({ text: 'carry on' })
  return entered
}

test('at red the prompt carries one line for the assistant', async ($, on) => {
  const [prompt, ...rest] = await send(() => ({ tokens: 200000, window: 1000000 }), $, on)
  expect(rest).toEqual([])
  expect(prompt!.text).toBe('carry on')
  expect(prompt!.context).toEqual([
    'This session holds 200k tokens of context, past the limit. Finish the current step, close the slice with the handoff, and tell the owner that a fresh session is due.',
  ])
})

test('just below red the prompt carries nothing', async ($, on) => {
  const entered = await send(() => ({ tokens: 199999, window: 1000000 }), $, on)
  expect(entered).toEqual([{ text: 'carry on', context: undefined }])
})

test('a small window adds the line at its own share', async ($, on) => {
  let tokens = 89999
  const entered = await send(() => ({ tokens, window: 100000 }), $, on)
  tokens = 90000
  await ($ as any).prompt.submit({ text: 'and again' })
  expect(entered.map(p => p.context?.length ?? 0)).toEqual([0, 1])
})

test('a size that cannot be read never stops the prompt', async ($, on) => {
  const entered = await send(() => { throw new Error('no usage') }, $, on)
  expect(entered).toEqual([{ text: 'carry on', context: undefined }])
})

test('no size yet adds nothing', async ($, on) => {
  const entered = await send(() => ({ window: 200000 }), $, on)
  expect(entered).toEqual([{ text: 'carry on', context: undefined }])
})

test('at red the line comes after what the prompt already carried', async ($, on) => {
  const entered = await send(() => ({ tokens: 200000, window: 1000000 }), $, on)
  await ($ as any).prompt.submit({ text: 'with a note', context: ['a note'] })
  expect(entered[1]!.context!.length).toBe(2)
  expect(entered[1]!.context![0]).toBe('a note')
})
