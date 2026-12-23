import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Server } from '../types'
import { ARROW, LOGO, ROW } from './logos'
import type { Click } from './logos'

const list = atom({ plugin: 'servers', key: 'list' } as const, [])

const LOOK_EVERY_MS = 10000
const STOP = 'Stop it'

const busy = new Set<string>() // the servers whose press is being carried out
let presses = 0 // presses begun and ended, so a look can tell that its answer is out of date
let isListed = false // kept here too, as a cleared session may forget its state

// Everything is done by servers.py; each of its commands answers with the state of every server.
async function run($: EngineInterface, args: string[]): Promise<Server[]> {
  const folder = await $.session.root() // not cwd: a `cd` of the assistant's must not change the project
  const done = await $.process.run(['python3', `${$.plugin.root}/servers.py`, folder, ...args], { timeoutMs: 60000 })
  if (done.exitCode !== 0) throw new Error(done.stderr.trim().split('\n').pop() || 'servers.py failed')
  return JSON.parse(done.stdout)
}

const replace = ($: EngineInterface, server: Server) =>
  update($, list, servers => servers.map(s => (s.name === server.name ? server : s)))

async function refresh($: EngineInterface) {
  const before = presses
  const found = await run($, ['status'])
  isListed = found.length > 0
  if (presses === before) {
    const shown = await read($, list)
    const servers = found.map(server => (busy.has(server.name) && shown.find(s => s.name === server.name)) || server)
    if (JSON.stringify(shown) !== JSON.stringify(servers)) await update($, list, () => servers)
  }
}

// A look that fails leaves the buttons as they were; a press says what is wrong.
const look = ($: EngineInterface) => refresh($).catch(() => {})

const complain = ($: EngineInterface, server: Server, error: unknown) =>
  $.ui.toast(`${server.name}: ${error instanceof Error ? error.message : error}`)

async function openSite($: EngineInterface, server: Server) {
  try {
    await run($, ['open', server.name])
  } catch (error) {
    complain($, server, error)
  }
}

async function press($: EngineInterface, server: Server) {
  if (busy.has(server.name)) return
  busy.add(server.name)
  presses += 1
  try {
    const isRunning = server.state === 'on' || server.state === 'starting'
    if (isRunning && !server.own) {
      const answer = await $.ui.ask(`${server.name} was not started from here. Stop it?`, [STOP, 'Keep it']).catch(() => '')
      if (answer !== STOP) return
    }
    await replace($, { ...server, state: isRunning ? 'stopping' : 'starting', reason: '' })
    const args = !isRunning ? ['start', server.name] : server.own ? ['stop', server.name] : ['stop', server.name, '--any']
    const now = (await run($, args)).find(s => s.name === server.name)
    if (now?.state === 'error') $.ui.toast(`${server.name}: ${now.reason}`) // beside the message box is no room for words
  } catch (error) {
    await replace($, server)
    complain($, server, error)
  } finally {
    busy.delete(server.name)
    presses += 1
    await look($)
  }
}

export const register: Register = on => {
  on('session.start', ($, e, next) => {
    $.clock.every(LOOK_EVERY_MS, async () => {
      if (isListed) await look($)
    })
    void look($)
    return next(e)
  })

  // Also what finds a list written during the session, and what draws the logos again after a /clear.
  on('turn.complete', ($, e, next) => {
    if (!e.agentId) void look($)
    return next(e)
  })

  // The cell itself has no size, so it takes no room. From it, right of the message box, the logos float to the left edge of the chat.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const servers = await read($, list)
    const { maxColumns, floatColumns } = e.props
    if (e.surface !== 'desktop' || !servers.length || maxColumns <= LOGO) return next(e) // the last: no margin to stand in
    const { Box, Client } = $.ui.resolve(e)
    const hasArrow = maxColumns > LOGO + ARROW
    const shown = servers.map(({ name, logo, port, state }) => ({ name, logo, state, hasSite: hasArrow && state === 'on' && !!port }))
    return (
      <Box width={0} height={0}>
        <Box position="absolute" left={maxColumns - floatColumns + 1} bottom={0.4} width={hasArrow ? LOGO + ARROW : LOGO} height={ROW * servers.length}>
          <Client key="logos" module="./logos.tsx" props={{ servers: shown }} width="100%" height="100%" />
        </Box>
      </Box>
    )
  })

  on('ui.message', async ($, e, next) => {
    if (e.element !== 'logos') return next(e)
    const { act, name } = e.data as Click
    const server = (await read($, list)).find(s => s.name === name)
    if (server) void (act === 'open' ? openSite($, server) : press($, server)) // not awaited: a start may take half a minute
    return {}
  })
}
