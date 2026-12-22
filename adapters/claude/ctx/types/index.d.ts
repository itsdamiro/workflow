/** Whether the session may be cleared now without losing anything (ADR 028). */
export type CanContinue = boolean

declare module 'claude-code' {
  interface PluginState {
    ctx: { canContinue: CanContinue }
  }
}
