import { expect, mock, test } from 'claude-code/testing'

// The logo buttons in their widget (ADR 033). servers.py is answered by hand; its own tests are in test_servers.py.
type Row = { name: string; logo: string; port: number | null; state: string; own: boolean; reason: string }
const web = (change: Partial<Row> = {}): Row => ({ name: 'Web app', logo: 'vite', port: 8000, state: 'off', own: false, reason: '', ...change })
const bot = (change: Partial<Row> = {}): Row => ({ name: 'Slack', logo: 'slack', port: null, state: 'off', own: false, reason: '', ...change })

async function open($: any, on: any, rows: Row[], options: { surface?: string; answer?: string; isNameTaken?: boolean; isNew?: boolean } = {}) {
  const world = { rows, calls: [] as string[], looks: 0, asked: 0, toasts: [] as string[], opened: [] as unknown[], isOpen: false, seat: '', closed: 0, error: '', duringOpen: async () => {}, during: async () => {}, duringLook: async () => {} }
  const clock = mock.clock(on)
  on('session.root', () => ({ value: '/project' }))
  on('session.cwd', () => ({ value: '/where/the/shell/went' }))
  on('session.start', (_: unknown, e: { cwd: string }) => ({ cwd: e.cwd }))
  on('command.register', (_: unknown, e: { name: string }) => (options.isNameTaken ? { deny: 'taken' } : { value: { command: e.name } }))
  on('ui.open', async (_: unknown, e: { id: string; placement?: string }) => {
    world.opened.push([e.id, e.placement])
    await world.duringOpen()
    world.seat = world.isOpen ? 'tab' : 'widget' // as the desktop app does: a pane it already lists opens as a tab
    world.isOpen = true
    return { value: { isPlaced: true } }
  })
  on('ui.close', () => {
    world.closed += 1
    world.isOpen = false
    return { value: undefined }
  })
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
  on('prompt.submit', (_: unknown, e: { text: string }) => ({ text: e.text }))
  if (!options.isNew) await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' })
  await clock.advance(0)
  const widget = await $.ui.mount({
    plugin: 'servers', surface: options.surface ?? 'desktop', component: 'Pane', requestId: 'servers',
    props: { title: 'Servers', isFocused: false, bodyColumns: 20, placement: 'widget', scroll: { offset: 0, bodyRows: 4 }, view: {} },
  })
  const look = async () => {
    await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't2', reason: 'answer' })
    await clock.advance(0)
  }
  const strength = async (index: number) => {
    const all = await widget.findAll({ type: 'Svg' })
    return all[index]?.props.source.match(/opacity="([\d.]+)"/)?.[1]
  }
  return { widget, world, clock, look, strength }
}

test('no list, no widget', async ($, on) => {
  const { widget, world } = await open($, on, [])
  expect(world.opened).toEqual([])
  expect(await $.command.run({ command: 'servers' })).toEqual({ text: 'This project lists no servers in .claude/servers.json.' })
  expect(world.opened).toEqual([])
  await widget.unmount()
})

test('a list opens one widget, and an open one is left alone', async ($, on) => {
  const { widget, world, look } = await open($, on, [web()])
  await look()
  expect(world.opened).toEqual([['servers', 'widget']])
  await widget.unmount()
})

test('the widget waits for the first message, as the start screen would use up the request', async ($, on) => {
  const { widget, world, clock } = await open($, on, [web()], { isNew: true })
  await $.session.start({ cwd: '/project', source: 'startup' })
  await clock.advance(20000)
  expect(world.opened).toEqual([])
  await ($ as any).prompt.submit({ text: 'hello' })
  await clock.advance(2999)
  expect(world.opened).toEqual([])
  await clock.advance(1)
  expect(world.opened).toEqual([['servers', 'widget']])
  await widget.unmount()
})

test('a list that is emptied closes the widget, and one written again opens it', async ($, on) => {
  const { widget, world, look } = await open($, on, [web()])
  world.rows = []
  await look()
  expect(world.isOpen).toBe(false)
  world.rows = [web()]
  await look()
  expect(world.isOpen).toBe(true)
  await widget.unmount()
})

test('a widget the owner closes stays closed until /servers', async ($, on) => {
  const { widget, world, look } = await open($, on, [web()])
  world.isOpen = false
  await look()
  expect(world.isOpen).toBe(false)
  expect(await $.command.run({ command: 'servers' })).toEqual({ text: 'The servers are in their widget.' })
  expect(world.isOpen).toBe(true)
  await widget.unmount()
})

test('/servers gives a widget, not a tab, when the app still lists the pane', async ($, on) => {
  const { widget, world } = await open($, on, [web()])
  await $.command.run({ command: 'servers' })
  expect([world.isOpen, world.seat]).toEqual([true, 'widget'])
  await widget.unmount()
})

test('/servers says why a list cannot be read, and the widget can still be closed after', async ($, on) => {
  const { widget, world, look } = await open($, on, [web()])
  world.error = 'servers.json: not a list'
  expect(await $.command.run({ command: 'servers' })).toEqual({ text: 'The servers could not be read: servers.json: not a list' })
  world.error = ''
  world.rows = []
  await look()
  expect(world.isOpen).toBe(false)
  await widget.unmount()
})

test('a list emptied while the widget is being opened still closes it', async ($, on) => {
  const { widget, world, look, clock } = await open($, on, [])
  let finish = () => {}
  world.duringOpen = () => new Promise<void>(resolve => (finish = resolve))
  world.rows = [web()]
  await look()
  world.rows = []
  await look()
  finish()
  await clock.advance(0)
  await look()
  expect([world.opened.length, world.closed]).toEqual([1, 1])
  await widget.unmount()
})

test('a command name that is refused does not stop the looks', async ($, on) => {
  const { widget, world, clock } = await open($, on, [web()], { isNameTaken: true })
  await $.session.start({ cwd: '/project', source: 'startup' })
  world.looks = 0
  await clock.advance(10000)
  expect(world.looks).toBe(1)
  await widget.unmount()
})

test('on, off and error are three greys, and only an error has words', async ($, on) => {
  const { widget, strength } = await open($, on, [web({ state: 'on' }), bot(), bot({ name: 'Bad', state: 'error', reason: 'port 3 is in use' })])
  expect([await strength(0), await strength(1), await strength(2)]).toEqual(['1', '0.5', '0.25'])
  expect(await widget.find({ type: 'Text', text: 'port 3 is in use' })).toBeDefined()
  await widget.unmount()
})

test('a logo that is not known draws the plain one, whatever its name', async ($, on) => {
  const { widget } = await open($, on, [bot({ logo: 'constructor' }), bot({ name: 'b', logo: '' }), bot({ name: 'c' })])
  const [odd, none, slack] = (await widget.findAll({ type: 'Svg' })).map((svg: any) => svg.props.source)
  expect(odd).toBe(none)
  expect(odd).not.toBe(slack)
  expect(odd).toContain('d="M')
  await widget.unmount()
})

test('a terminal, which draws no SVG, says the state in words', async ($, on) => {
  const { widget } = await open($, on, [web({ state: 'on' })], { surface: 'terminal' })
  expect((await widget.find({ key: 'Web app' }))?.text).toContain('Web app: on')
  await widget.unmount()
})

test('a press on a server that is off starts it, and says so meanwhile', async ($, on) => {
  const { widget, world, strength } = await open($, on, [web(), bot()])
  let words: unknown
  world.during = async () => {
    words = await widget.find({ type: 'Text', text: 'starting…' })
    world.rows = [web({ state: 'on', own: true }), bot()]
  }
  await widget.press({ key: 'Web app' })
  expect(world.calls).toEqual(['start Web app'])
  expect(words).toBeDefined()
  expect([await strength(0), await strength(1)]).toEqual(['1', '0.5'])
  await widget.unmount()
})

test('a press on a failed server tries again', async ($, on) => {
  const { widget, world } = await open($, on, [bot({ state: 'error', reason: 'no' })])
  await widget.press({ key: 'Slack' })
  expect(world.calls).toEqual(['start Slack'])
  await widget.unmount()
})

test('a press on a server started from here stops it without a question', async ($, on) => {
  const { widget, world } = await open($, on, [bot({ state: 'on', own: true })])
  await widget.press({ key: 'Slack' })
  expect([world.calls, world.asked]).toEqual([['stop Slack'], 0])
  await widget.unmount()
})

for (const [answer, calls] of [['Stop it', ['stop Slack --any']], ['Keep it', []], ['', []]] as const) {
  test(`a server started elsewhere is asked about: "${answer || 'dismissed'}"`, async ($, on) => {
    const { widget, world } = await open($, on, [bot({ state: 'on' })], { answer })
    await widget.press({ key: 'Slack' })
    expect(world.asked).toBe(1)
    expect(world.calls).toEqual([...calls])
    await widget.unmount()
  })
}

test('a second press on a server while the first is carried out does nothing', async ($, on) => {
  const { widget, world } = await open($, on, [web(), bot()])
  await Promise.all([widget.press({ key: 'Web app' }), widget.press({ key: 'Web app' })])
  expect(world.calls).toEqual(['start Web app'])
  await widget.unmount()
})

test('a server that is slow to start does not hold up another, and stays marked', async ($, on) => {
  const { widget, world } = await open($, on, [web(), bot()])
  let finish = () => {}
  world.during = () => new Promise<void>(resolve => (finish = resolve))
  const slow = widget.press({ key: 'Web app' })
  for (let tries = 0; !world.calls.length && tries < 1000; tries += 1) await Promise.resolve()
  world.during = async () => {}
  await widget.press({ key: 'Slack' })
  expect(world.calls).toEqual(['start Web app', 'start Slack'])
  expect(await widget.find({ type: 'Text', text: 'starting…' })).toBeDefined()
  finish()
  await slow
  expect(await widget.find({ type: 'Text', text: 'starting…' })).toBeUndefined()
  await widget.unmount()
})

test('the next press counts once the first is done', async ($, on) => {
  const { widget, world } = await open($, on, [web(), bot()])
  await widget.press({ key: 'Web app' })
  await widget.press({ key: 'Web app' })
  expect(world.calls).toEqual(['start Web app', 'start Web app'])
  await widget.unmount()
})

test('a script that fails is said, and the buttons stay as they were', async ($, on) => {
  const { widget, world, look, strength } = await open($, on, [web({ state: 'on', own: true })])
  world.error = 'servers.json: two servers have the same name'
  await look()
  expect([await strength(0), world.toasts]).toEqual(['1', []])
  await widget.press({ key: 'Web app-open' })
  await widget.press({ key: 'Web app' })
  expect(world.toasts).toEqual(Array(2).fill('Web app: servers.json: two servers have the same name'))
  expect(await strength(0)).toBe('1')
  await widget.unmount()
})

test('the arrow opens the site, and only a running server with a port has one', async ($, on) => {
  const { widget, world } = await open($, on, [web({ state: 'on' }), bot({ state: 'on' })])
  expect(await widget.find({ key: 'Slack-open' })).toBeUndefined()
  await widget.press({ key: 'Web app-open' })
  expect(world.calls).toEqual(['open Web app'])
  await widget.unmount()
})

test('a server started elsewhere shows by itself within ten seconds', async ($, on) => {
  const { widget, world, clock, strength } = await open($, on, [web()])
  await $.session.start({ cwd: '/project', source: 'startup' })
  world.rows = [web({ state: 'on' })]
  await clock.advance(10000)
  expect(await strength(0)).toBe('1')
  await widget.unmount()
})

test('the logos come back by themselves when a clear has emptied the state', async ($, on) => {
  let isForgotten = false
  on('state.get', async (_: unknown, e: any, next: any) => (isForgotten ? { value: { value: undefined, version: 0 } } : next(e)))
  const { widget, world, clock } = await open($, on, [web()])
  await $.session.start({ cwd: '/project', source: 'startup' })
  isForgotten = true
  world.looks = 0
  await clock.advance(10000)
  expect(world.looks).toBe(1)
  await widget.unmount()
})

test('a look that a press overtook does not put the old state back', async ($, on) => {
  const { widget, world, look, clock, strength } = await open($, on, [web()])
  let finish = () => {}
  world.duringLook = () => new Promise<void>(resolve => (finish = resolve))
  await look()
  world.duringLook = async () => {}
  world.during = async () => {
    world.rows = [web({ state: 'on', own: true })]
  }
  await widget.press({ key: 'Web app' })
  finish()
  await clock.advance(0)
  expect(await strength(0)).toBe('1')
  await widget.unmount()
})
