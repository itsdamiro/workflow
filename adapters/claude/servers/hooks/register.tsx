import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Server } from '../types'
import { logo } from './logos'

const list = atom({ plugin: 'servers', key: 'list' } as const, [])

const LOOK_EVERY_MS = 10000
const STOP = 'Stop it'

let isBusy = false // a press is being carried out, and it reports the state itself

// Everything is done by servers.py; each of its commands answers with the state of every server.
async function run($: EngineInterface, args: string[]): Promise<Server[]> {
  const folder = await $.session.cwd()
  const done = await $.process.run(['python3', `${$.plugin.root}/servers.py`, folder, ...args], { timeoutMs: 60000 })
  if (done.exitCode !== 0) throw new Error(done.stderr.trim().split('\n').pop() || 'servers.py failed')
  return JSON.parse(done.stdout)
}

async function show($: EngineInterface, servers: Server[]) {
  if (JSON.stringify(await read($, list)) !== JSON.stringify(servers)) await update($, list, () => servers)
}

// A look that fails leaves the buttons as they were; a press says what is wrong.
async function look($: EngineInterface) {
  if (isBusy) return
  try {
    const servers = await run($, ['status'])
    if (!isBusy) await show($, servers)
  } catch {}
}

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
  if (isBusy) return
  isBusy = true
  try {
    const isRunning = server.state === 'on' || server.state === 'starting'
    if (isRunning && !server.own) {
      const answer = await $.ui.ask(`${server.name} was not started from here. Stop it?`, [STOP, 'Keep it']).catch(() => '')
      if (answer !== STOP) return
    }
    const passing = isRunning ? 'stopping' : 'starting'
    await update($, list, servers => servers.map(s => (s.name === server.name ? { ...s, state: passing, reason: '' } : s)))
    const args = !isRunning ? ['start', server.name] : server.own ? ['stop', server.name] : ['stop', server.name, '--any']
    await show($, await run($, args))
  } catch (error) {
    complain($, server, error)
  } finally {
    isBusy = false
    await look($)
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    $.clock.every(LOOK_EVERY_MS, async () => {
      if ((await read($, list)).length) await look($)
    })
    void look($)
    return next(e)
  })

  // Also what finds a list written during the session, and what draws the buttons again after a /clear.
  on('turn.complete', ($, e, next) => {
    if (!e.agentId) void look($)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const servers = await read($, list)
    if (e.props.hasSurvey || !servers.length) return next(e)
    const { Box, Button, Text } = $.ui.resolve(e)
    const Svg = e.surface === 'terminal' ? null : $.ui.resolve(e).Svg
    return (
      <Box justifyContent="flex-end" alignItems="center" gap="md" width="100%">
        {servers.map(server => {
          const label = `${server.name}: ${server.state}`
          const words = server.state === 'error' ? server.reason : server.state.endsWith('ing') ? `${server.state}…` : ''
          return (
            <Box key={`${server.name}-row`} alignItems="center" gap="xs">
              <Button key={server.name} plain label={label} onPress={() => press($, server)}>
                {Svg ? <Svg source={logo(server.logo, server.state)} alt={label} width={18} height={18} /> : label}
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
