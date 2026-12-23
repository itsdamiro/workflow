import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Server } from '../types'
import { logo } from './logos'

const list = atom({ plugin: 'servers', key: 'list' } as const, [])

const PANE = 'servers'
const COMMAND = 'servers'
const LOOK_EVERY_MS = 10000
const ON_SCREEN_AFTER_MS = 3000 // from the first message until the app surely shows the conversation
const STOP = 'Stop it'

const busy = new Set<string>() // the servers whose press is being carried out
let presses = 0 // presses begun and ended, so a look can tell that its answer is out of date
let isListed = false // kept here too, as a cleared session may forget its state
let isOnScreen = false // the app starts a session behind its start screen, which uses up the request for a widget and draws none
let isOffered = false // the widget is opened once: if it is gone after that, the owner closed it, and only /servers brings it back

// Everything is done by servers.py; each of its commands answers with the state of every server.
async function run($: EngineInterface, args: string[]): Promise<Server[]> {
  const folder = await $.session.root() // not cwd: a `cd` of the assistant's must not change the project
  const done = await $.process.run(['python3', `${$.plugin.root}/servers.py`, folder, ...args], { timeoutMs: 60000 })
  if (done.exitCode !== 0) throw new Error(done.stderr.trim().split('\n').pop() || 'servers.py failed')
  return JSON.parse(done.stdout)
}

const replace = ($: EngineInterface, server: Server) =>
  update($, list, servers => servers.map(s => (s.name === server.name ? server : s)))

async function place($: EngineInterface) {
  if (isListed === isOffered || (isListed && !isOnScreen)) return
  isOffered = isListed // before the wait below, in which another look may find the list changed
  if (isListed) await $.ui.open({ id: PANE, title: 'Servers', placement: 'widget' })
  else await $.ui.close({ id: PANE })
}

async function refresh($: EngineInterface) {
  const before = presses
  const found = await run($, ['status'])
  isListed = found.length > 0
  if (presses === before) {
    const shown = await read($, list)
    const servers = found.map(server => (busy.has(server.name) && shown.find(s => s.name === server.name)) || server)
    if (JSON.stringify(shown) !== JSON.stringify(servers)) await update($, list, () => servers)
  }
  await place($)
}

// A look that fails leaves the buttons as they were; a press or /servers says what is wrong.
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
    await run($, args)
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
  on('session.start', async ($, e, next) => {
    $.clock.every(LOOK_EVERY_MS, async () => {
      if (isListed) await look($)
    })
    void look($)
    await $.command.register({ name: COMMAND, description: "Show the project's servers in their widget", immediate: true })
    return next(e)
  })

  on('prompt.submit', ($, e, next) => {
    if (!isOnScreen) {
      $.clock.after(ON_SCREEN_AFTER_MS, async () => {
        isOnScreen = true
        await look($)
      })
    }
    return next(e)
  })

  // Also what finds a list written during the session, and what draws the buttons again after a /clear.
  on('turn.complete', ($, e, next) => {
    if (!e.agentId) {
      isOnScreen = true
      void look($)
    }
    return next(e)
  })

  on('command.run', { command: COMMAND }, async $ => {
    try {
      await refresh($)
      if (isListed) await $.ui.close({ id: PANE }) // the app gives a widget only to a pane it does not list yet, else a tab
      isOnScreen = true
      isOffered = false
      await place($)
    } catch (error) {
      return { text: `The servers could not be read: ${error instanceof Error ? error.message : error}` }
    }
    return { text: isListed ? 'The servers are in their widget.' : 'This project lists no servers in .claude/servers.json.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const servers = await read($, list)
    const { Box, Button, Text } = $.ui.resolve(e)
    const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
    return (
      <Box alignItems="center" gap="xs">
        {servers.map(server => {
          const label = `${server.name}: ${server.state}`
          const words = server.state === 'error' ? server.reason : server.state.endsWith('ing') ? `${server.state}…` : ''
          return (
            <Box key={`${server.name}-row`} alignItems="center" gap="xs">
              <Button key={server.name} plain label={label} onPress={() => press($, server)}>
                {Svg ? <Svg source={logo(server.logo, server.state)} alt={label} width={14} height={14} /> : label}
              </Button>
              {words && <Text dimColor>{words}</Text>}
              {server.state === 'on' && server.port && (
                <Button key={`${server.name}-open`} plain dimColor label={`Open ${server.name}`} onPress={() => openSite($, server)}>
                  ↗
                </Button>
              )}
            </Box>
          )
        })}
      </Box>
    )
  })
}
