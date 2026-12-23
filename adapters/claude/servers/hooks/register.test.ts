import { expect, mock, test } from 'claude-code/testing'

// The logos beside the message box (ADR 033). servers.py is answered by hand; its own tests are in test_servers.py.
type Row = { name: string; logo: string; port: number | null; state: string; own: boolean; reason: string }
const web = (change: Partial<Row> = {}): Row => ({ name: 'Web app', logo: 'vite', port: 8000, state: 'off', own: false, reason: '', ...change })
const bot = (change: Partial<Row> = {}): Row => ({ name: 'Slack', logo: 'slack', port: null, state: 'off', own: false, reason: '', ...change })

async function open($: any, on: any, rows: Row[], options: { surface?: string; answer?: string; maxColumns?: number } = {}) {
  const world = { rows, calls: [] as string[], looks: 0, asked: 0, toasts: [] as string[], error: '', during: async () => {}, duringLook: async () => {} }
  const clock = mock.clock(on)
  on('session.root', () => ({ value: '/project' }))
  on('session.cwd', () => ({ value: '/where/the/shell/went' }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('turn.complete', () => ({ text: '' }))
  on('ui.toast', (_: unknown, e: { text: string }) => {
    world.toasts.push(e.text)
    return { value: undefined }
  })
  on('tool.call', { tool: 'AskUserQuestion' }, (_: unknown, e: any) => {
    world.asked += 1
    const question = e.questions[0].question
    if (!options.answer) return { deny: 'dismissed' }
    return { result: { questions: e.questions, answers: { [question]: options.answer } } }
  })
  on('process.run', async (_: unknown, e: { argv: readonly string[] }) => {
    const [python, script, folder, ...args] = e.argv
    expect([python, script.endsWith('/servers.py'), folder]).toEqual(['python3', true, '/project'])
    const rows = world.rows // as they are when it is asked, however late the answer
    if (args[0] === 'status') {
      world.looks += 1
      await world.duringLook()
    }
    else {
      world.calls.push(args.join(' '))
      await world.during()
    }
    const answer = { stdout: JSON.stringify(args[0] === 'status' ? rows : world.rows), stderr: world.error, isStdoutTruncated: false, isStderrTruncated: false }
    return { value: { ...answer, exitCode: world.error ? 1 : 0 } }
  })
  await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await clock.advance(0)
  const { maxColumns = 12 } = options
  const chat = await $.ui.mount({
    plugin: 'servers', surface: options.surface ?? 'desktop', component: 'BesidePrompt', requestId: 'site:beside-prompt',
    props: { maxColumns, floatColumns: 130, floatRows: 14, isWorking: false, view: {} },
  })
  const look = async () => {
    await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't2', reason: 'answer' })
    await clock.advance(0)
  }
  const isDrawn = async () => (await chat.find({ type: 'Client' })) !== undefined
  // Each server is a Box that holds the boxes of its logo, then come the arrows.
  const parts = async () => ((await chat.drawn({ in: 'logos' })) as any).children.flat(3).filter(Boolean)
  const boxes = async (index: number) => (await parts())[index].children.flat()
  const paint = async (index: number) => (await boxes(index))[0].props.backgroundColor
  const arrows = async () => (await chat.findAll({ type: 'Text', text: '↗', in: 'logos' })).length
  const point = (type: string, x: number, y: number, button?: string) => chat.pointer({ type, x: Math.floor(x), y: Math.floor(y), fine: { x, y }, button, in: 'logos' } as any)
  const click = (index: number, x = 1.5) => point('down', x, index * 1.4 + 0.7, 'left')
  const settle = () => clock.advance(0)
  // A click whose start or stop lasts until `finish` is called. The app sends one click a frame, so wait until it has arrived.
  const clickSlowly = async (index: number) => {
    let finish = () => {}
    world.during = () => new Promise<void>(resolve => (finish = resolve))
    const before = world.calls.length
    const done = click(index)
    for (let tries = 0; world.calls.length === before && tries < 200; tries += 1) await chat.advance(16)
    world.during = async () => {}
    return async () => {
      finish()
      await done
      await settle()
    }
  }
  return { chat, world, clock, look, isDrawn, parts, boxes, paint, arrows, point, click, clickSlowly, settle }
}

test('no list, no logos', async ($, on) => {
  const { chat, isDrawn } = await open($, on, [])
  expect(await isDrawn()).toBe(false)
  await chat.unmount()
})

test('the logos follow the list: written, emptied, written again', async ($, on) => {
  const { chat, world, look, isDrawn } = await open($, on, [])
  for (const rows of [[web()], [], [web()]]) {
    world.rows = rows
    await look()
    expect(await isDrawn()).toBe(rows.length > 0)
  }
  await chat.unmount()
})

test('they stand one column from the left edge of the chat and take no room', async ($, on) => {
  const { chat } = await open($, on, [web(), bot()])
  const cell = ((await chat.drawn()) as any).children[0].children[0]
  const float = cell.children[0]
  expect([cell.props.width, cell.props.height]).toEqual([0, 0])
  expect(float.props).toMatchObject({ position: 'absolute', left: -117, width: 5, height: 2.8 })
  await chat.unmount()
})

for (const [maxColumns, isShown, count] of [[3, false, 0], [4, true, 0], [5, true, 0], [6, true, 1]] as const) {
  test(`a margin of ${maxColumns} columns: ${isShown ? 'logos' : 'nothing'}, ${count} arrows`, async ($, on) => {
    const { chat, isDrawn, arrows } = await open($, on, [web({ state: 'on' })], { maxColumns })
    expect(await isDrawn()).toBe(isShown)
    if (isShown) expect(await arrows()).toBe(count)
    await chat.unmount()
  })
}

test('a terminal, which cannot float them there, shows none', async ($, on) => {
  const { chat, isDrawn } = await open($, on, [web()], { surface: 'terminal' })
  expect(await isDrawn()).toBe(false)
  await chat.unmount()
})

test('the logo under the pointer gets a ground, and loses it when the pointer leaves', async ($, on) => {
  const { chat, parts, point } = await open($, on, [web(), bot()])
  const grounds = async () => (await parts()).map((part: any) => part.props.backgroundColor)
  await point('move', 1, 2)
  expect(await grounds()).toEqual(['#80808005', '#80808040'])
  await point('leave', 1, 2)
  expect(await grounds()).toEqual(['#80808005', '#80808005'])
  await chat.unmount()
})

test('only the left button counts, and only on a logo', async ($, on) => {
  const { chat, world, point, click, settle } = await open($, on, [web(), bot()])
  await point('down', 1.5, 0.7, 'right')
  await click(1, 3.5) // where an arrow would be
  await click(2) // below the last one
  await settle()
  expect(world.calls).toEqual([])
  await chat.unmount()
})

test('on, off and error are three greys', async ($, on) => {
  const { chat, paint } = await open($, on, [web({ state: 'on' }), bot(), bot({ name: 'Bad', state: 'error', reason: 'port 3 is in use' })])
  expect([await paint(0), await paint(1), await paint(2)]).toEqual(['text', 'subtle', 'promptBorder'])
  await chat.unmount()
})

test('a start that fails says why', async ($, on) => {
  const { chat, world, paint, click, settle } = await open($, on, [bot()])
  world.during = async () => {
    world.rows = [bot({ state: 'error', reason: 'Slack is switched off' })]
  }
  await click(0)
  await settle()
  expect([world.toasts, await paint(0)]).toEqual([['Slack: Slack is switched off'], 'promptBorder'])
  await chat.unmount()
})

test('a server that ends by itself later says why, once', async ($, on) => {
  const { chat, world, look, paint } = await open($, on, [bot({ state: 'on', own: true })])
  world.rows = [bot({ state: 'error', reason: 'the token was refused' })]
  await look()
  await look()
  expect([world.toasts, await paint(0)]).toEqual([['Slack: the token was refused'], 'promptBorder'])
  await chat.unmount()
})

test('two looks that find the same failure say it once', async ($, on) => {
  const { chat, world, look, settle } = await open($, on, [bot({ state: 'on', own: true })])
  const finish: (() => void)[] = []
  world.duringLook = () => new Promise<void>(resolve => finish.push(resolve))
  world.rows = [bot({ state: 'error', reason: 'the token was refused' })]
  await look()
  await look()
  expect(finish.length).toBe(2)
  finish.forEach(end => end())
  await settle()
  expect(world.toasts).toEqual(['Slack: the token was refused'])
  await chat.unmount()
})

test('a failure from before this session is not said again', async ($, on) => {
  const { chat, world } = await open($, on, [bot({ state: 'error', reason: 'old news' })])
  expect(world.toasts).toEqual([])
  await chat.unmount()
})

test('a server that is stopped elsewhere, next to one that failed before, says nothing', async ($, on) => {
  const old = bot({ state: 'error', reason: 'old news' })
  const { chat, world, look, paint } = await open($, on, [web({ state: 'on' }), old])
  world.rows = [web(), old]
  await look()
  expect([world.toasts, await paint(0)]).toEqual([[], 'subtle'])
  await chat.unmount()
})

test('a list that cannot be read is said once while there is no logo to press, and again after a repair', async ($, on) => {
  const { chat, world, look } = await open($, on, [])
  const broken = 'servers.json: two servers have the same name'
  world.error = broken
  await look()
  await look()
  expect(world.toasts).toEqual([broken])
  world.error = ''
  await look()
  world.error = broken
  await look()
  expect(world.toasts).toEqual([broken, broken])
  await chat.unmount()
})

test('a logo that is not known draws the plain one, whatever its name', async ($, on) => {
  const { chat, boxes } = await open($, on, [bot({ logo: 'constructor' }), bot({ name: 'b', logo: '' }), bot({ name: 'c' })])
  const [odd, none, slack] = [await boxes(0), await boxes(1), await boxes(2)].map(all => all.map((box: any) => JSON.stringify(box.props)).join(' '))
  expect(odd).toBe(none)
  expect(odd).not.toBe(slack)
  await chat.unmount()
})

test('a press on a server that is off starts it, and says so meanwhile', async ($, on) => {
  const { chat, world, paint, click, settle } = await open($, on, [web(), bot()])
  let words: unknown
  world.during = async () => {
    words = await paint(0)
    world.rows = [web({ state: 'on', own: true }), bot()]
  }
  await click(0)
  await settle()
  expect(world.calls).toEqual(['start Web app'])
  expect(words).toBe('inactive')
  expect([await paint(0), await paint(1)]).toEqual(['text', 'subtle'])
  await chat.unmount()
})

test('a press on a failed server tries again', async ($, on) => {
  const { chat, world, click, settle } = await open($, on, [bot({ state: 'error', reason: 'no' })])
  await click(0)
  await settle()
  expect(world.calls).toEqual(['start Slack'])
  await chat.unmount()
})

test('a press on a server started from here stops it without a question', async ($, on) => {
  const { chat, world, click, settle } = await open($, on, [bot({ state: 'on', own: true })])
  await click(0)
  await settle()
  expect([world.calls, world.asked]).toEqual([['stop Slack'], 0])
  await chat.unmount()
})

for (const [answer, calls] of [['Stop it', ['stop Slack --any']], ['Keep it', []], ['', []]] as const) {
  test(`a server started elsewhere is asked about: "${answer || 'dismissed'}"`, async ($, on) => {
    const { chat, world, click, settle } = await open($, on, [bot({ state: 'on' })], { answer })
    await click(0)
    await settle()
    expect(world.asked).toBe(1)
    expect(world.calls).toEqual([...calls])
    await chat.unmount()
  })
}

test('a second press on a server while the first is carried out does nothing', async ($, on) => {
  const { chat, world, click, clickSlowly } = await open($, on, [web(), bot()])
  const finish = await clickSlowly(0)
  await click(0)
  await finish()
  expect([world.calls, world.asked]).toEqual([['start Web app'], 0])
  await chat.unmount()
})

test('a server that is slow to start does not hold up another, and stays marked', async ($, on) => {
  const { chat, world, paint, click, clickSlowly } = await open($, on, [web(), bot()])
  const finish = await clickSlowly(0)
  await click(1)
  expect(world.calls).toEqual(['start Web app', 'start Slack'])
  expect(await paint(0)).toBe('inactive')
  await finish()
  expect(await paint(0)).toBe('subtle')
  await chat.unmount()
})

test('the next press counts once the first is done', async ($, on) => {
  const { chat, world, click, settle } = await open($, on, [web(), bot()])
  await click(0)
  await settle()
  await click(0)
  await settle()
  expect(world.calls).toEqual(['start Web app', 'start Web app'])
  await chat.unmount()
})

test('a script that fails is said, and the buttons stay as they were', async ($, on) => {
  const { chat, world, look, paint, click, settle } = await open($, on, [web({ state: 'on', own: true })])
  world.error = 'servers.json: two servers have the same name'
  await look()
  expect([await paint(0), world.toasts]).toEqual(['text', []])
  await click(0, 3.5)
  await settle()
  await click(0)
  await settle()
  expect(world.toasts).toEqual(Array(2).fill('Web app: servers.json: two servers have the same name'))
  expect(await paint(0)).toBe('text')
  await chat.unmount()
})

test('the arrow opens the site, and only a running server with a port has one', async ($, on) => {
  const { chat, world, arrows, click, settle } = await open($, on, [web({ state: 'on' }), bot({ state: 'on' })])
  expect(await arrows()).toBe(1)
  await click(0, 3.5)
  await settle()
  expect(world.calls).toEqual(['open Web app'])
  await chat.unmount()
})

test('a server started elsewhere shows by itself within ten seconds', async ($, on) => {
  const { chat, world, clock, paint } = await open($, on, [web()])
  await $.session.start({ cwd: '/project', source: 'startup' })
  world.rows = [web({ state: 'on' })]
  await clock.advance(10000)
  expect(await paint(0)).toBe('text')
  await chat.unmount()
})

test('the logos come back by themselves when a clear has emptied the state', async ($, on) => {
  let isForgotten = false
  on('state.get', async (_: unknown, e: any, next: any) => (isForgotten ? { value: { value: undefined, version: 0 } } : next(e)))
  const { chat, world, clock } = await open($, on, [web()])
  await $.session.start({ cwd: '/project', source: 'startup' })
  isForgotten = true
  world.looks = 0
  await clock.advance(10000)
  expect(world.looks).toBe(1)
  await chat.unmount()
})

test('a look that a press overtook does not put the old state back', async ($, on) => {
  const { chat, world, clock, look, paint, click, settle } = await open($, on, [web()])
  let finish = () => {}
  world.duringLook = () => new Promise<void>(resolve => (finish = resolve))
  await look()
  world.duringLook = async () => {}
  world.during = async () => {
    world.rows = [web({ state: 'on', own: true })]
  }
  await click(0)
  await settle()
  finish()
  await clock.advance(0)
  expect(await paint(0)).toBe('text')
  await chat.unmount()
})
