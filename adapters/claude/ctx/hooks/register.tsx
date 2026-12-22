import type { EngineInterface, Register } from 'claude-code'

// Absolute limits suit a large window; a smaller window caps them by share.
const SOFT = 150000
const HARD = 200000
const SOFT_SHARE = 0.75
const HARD_SHARE = 0.9

const k = (n: number) => `${Math.round(n / 1000)}k`

// The status line takes plain text, so the colour is an emoji dot.
const line = (n: number, window: number) =>
  n >= Math.min(HARD, window * HARD_SHARE)
    ? `🔴 ${k(n)} · clear now`
    : n >= Math.min(SOFT, window * SOFT_SHARE)
      ? `🟡 ${k(n)} · clear soon`
      : `🟢 ${k(n)}`

// A failed reading leaves the line as it was and never blocks the event.
async function refresh($: EngineInterface) {
  try {
    const { context } = await $.session.usage()
    $.ui.status(context.tokens == null ? undefined : line(context.tokens, context.window))
  } catch {}
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await refresh($)
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    await refresh($)
    return next(e)
  })
}
