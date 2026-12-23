/** One server of the project, as servers.py reports it (ADR 033). */
export type Server = {
  name: string
  logo: string
  port: number | null
  state: 'on' | 'starting' | 'stopping' | 'off' | 'error'
  own: boolean // started by servers.py, so it may be stopped without asking
  reason: string // a few words, when the state is error
}

declare module 'claude-code' {
  interface PluginState {
    servers: { list: Server[] }
  }
}
