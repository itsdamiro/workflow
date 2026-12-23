import type { ClientModule } from 'claude-code'

import type { Server } from '../types'
import { SHAPES } from './shapes'

// Sizes are in character cells. The app does not say how large a cell is; these two make the logos square on the owner's screen.
const CELL_WIDTH = 7.2
const CELL_HEIGHT = 18
const SIDE = 14 // of a logo, in px
const DOT = SIDE / 28
const SEAM = 0.15 // px by which the boxes of a logo overlap, or thin lines show between them

export const ROW = 1.4 // rows for one server
export const LOGO = 3 // columns for a logo with its room to click
export const ARROW = 2 // columns for the arrow

// Greys of the theme (ADR 033): the logo is one colour and only its strength says the state.
const PAINT = { on: 'text', starting: 'inactive', stopping: 'inactive', off: 'subtle', error: 'promptBorder' } as const

export type Click = { act: 'press' | 'open'; name: string }
type Shown = Pick<Server, 'name' | 'logo' | 'state'> & { hasSite: boolean }

const Logos: ClientModule<{ servers: Shown[] }, string> = ({ servers }, surface) => {
  const { Box, Text } = surface.elements
  const over = surface.state ?? '' // the spot under the pointer: "press 0" is the first logo, "open 0" its arrow

  surface.onPointer(e => {
    const x = e.fine?.x ?? e.x + 0.5
    const row = Math.floor((e.fine?.y ?? e.y + 0.5) / ROW)
    const server = e.type === 'leave' || x < 0 ? undefined : servers[row]
    const act = x < LOGO ? 'press' : server?.hasSite ? 'open' : null
    if (e.type === 'down' && e.button === 'left' && server && act) surface.post({ act, name: server.name })
    const spot = server && act ? `${act} ${row}` : ''
    if (e.type !== 'enter' && spot !== over) surface.setState(spot)
  })

  // The app hands on clicks only where something is painted, so each spot has a ground, too faint to see until the pointer is on it.
  const ground = (spot: string) => (spot === over ? '#80808040' : '#80808005')
  return (
    <Box width="100%" height="100%">
      {servers.map((server, row) => (
        <Box key={server.name} position="absolute" top={row * ROW} left={0} width={LOGO} height={ROW} backgroundColor={ground(`press ${row}`)}>
          {(Object.hasOwn(SHAPES, server.logo) ? SHAPES[server.logo]! : SHAPES.plain!).map(([x, y, width, height]) => (
            <Box
              key={`${x},${y}`}
              position="absolute"
              left={LOGO / 2 + (x! * DOT - SIDE / 2) / CELL_WIDTH}
              top={ROW / 2 + (y! * DOT - SIDE / 2) / CELL_HEIGHT}
              width={(width! * DOT + SEAM) / CELL_WIDTH}
              height={(height! * DOT + SEAM) / CELL_HEIGHT}
              backgroundColor={PAINT[server.state]}
            />
          ))}
        </Box>
      ))}
      {servers.map((server, row) =>
        server.hasSite ? (
          <Box key={`${server.name}-open`} position="absolute" top={row * ROW + 0.2} left={LOGO} width={ARROW} height={1} backgroundColor={ground(`open ${row}`)}>
            <Text color="inactive">↗</Text>
          </Box>
        ) : null,
      )}
    </Box>
  )
}

export default Logos
