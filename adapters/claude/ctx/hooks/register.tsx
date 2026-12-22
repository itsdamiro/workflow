import type { EngineInterface, Register } from 'claude-code'

// Absolute limits suit a large window; a smaller window caps them by share.
const SOFT = 150000
const HARD = 200000
const SOFT_SHARE = 0.75
const HARD_SHARE = 0.9

const k = (n: number) => `${Math.round(n / 1000)}k`

const isRed = (n: number, window: number) => n >= Math.min(HARD, window * HARD_SHARE)

// The status line takes plain text, so the colour is an emoji dot.
const line = (n: number, window: number) =>
  isRed(n, window)
    ? `🔴 ${k(n)} · clear now`
    : n >= Math.min(SOFT, window * SOFT_SHARE)
      ? `🟡 ${k(n)} · close after this slice`
      : `🟢 ${k(n)}`

const forAssistant = (n: number) =>
  `This session holds ${k(n)} tokens of context, past the limit. Finish the current step, close the slice with the handoff, and tell the owner that a fresh session is due.`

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

  // At red the assistant is told too. A failed reading adds nothing, and the prompt always goes on.
  on('prompt.submit', async ($, e, next) => {
    const context = [...(e.context ?? [])]
    try {
      const { context: size } = await $.session.usage()
      if (size.tokens != null && isRed(size.tokens, size.window)) context.push(forAssistant(size.tokens))
    } catch {}
    return next(context.length ? { ...e, context } : e)
  })
}
