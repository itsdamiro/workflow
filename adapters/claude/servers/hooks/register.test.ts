import { expect, mock, test } from 'claude-code/testing'

// The logo buttons (ADR 033). servers.py is answered by hand; its own tests are in test_servers.py.
type Row = { name: string; logo: string; port: number | null; state: string; own: boolean; reason: string }
const web = (change: Partial<Row> = {}): Row => ({ name: 'Web app', logo: 'vite', port: 8000, state: 'off', own: false, reason: '', ...change })
const bot = (change: Partial<Row> = {}): Row => ({ name: 'Slack', logo: 'slack', port: null, state: 'off', own: false, reason: '', ...change })

async function open($: any, on: any, rows: Row[], options: { surface?: string; props?: object; answer?: string } = {}) {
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
  const band = await $.ui.mount({
    plugin: 'servers', surface: options.surface ?? 'desktop', component: 'AbovePrompt',
    props: { hasSurvey: false, isWorking: false, ...options.props },
  })
  const look = async () => {
    await $.turn.complete({ answer: '', durationMs: 1, isAborted: false, turnId: 't2', reason: 'answer' })
    await clock.advance(0)
  }
  const strength = async (index: number) => {
    const all = await band.findAll({ type: 'Svg' })
    return all[index]?.props.source.match(/opacity="([\d.]+)"/)?.[1]
  }
  return { band, world, clock, look, strength }
}

test('no list, no row', async ($, on) => {
  const { band } = await open($, on, [])
  expect(await band.find({ type: 'Button' })).toBeUndefined()
  await band.unmount()
})

test('a survey has the row to itself', async ($, on) => {
  const { band } = await open($, on, [web()], { props: { hasSurvey: true } })
  expect(await band.find({ type: 'Button' })).toBeUndefined()
  await band.unmount()
})

test('on, off and error are three greys, and only an error has words', async ($, on) => {
  const { band, strength } = await open($, on, [web({ state: 'on' }), bot(), bot({ name: 'Bad', state: 'error', reason: 'port 3 is in use' })])
  expect([await strength(0), await strength(1), await strength(2)]).toEqual(['1', '0.5', '0.25'])
  expect(await band.find({ type: 'Text', text: 'port 3 is in use' })).toBeDefined()
  await band.unmount()
})

test('a logo that is not known draws the plain one, whatever its name', async ($, on) => {
  const { band } = await open($, on, [bot({ logo: 'constructor' }), bot({ name: 'b', logo: '' }), bot({ name: 'c' })])
  const [odd, none, slack] = (await band.findAll({ type: 'Svg' })).map((svg: any) => svg.props.source)
  expect(odd).toBe(none)
  expect(odd).not.toBe(slack)
  expect(odd).toContain('d="M')
  await band.unmount()
})

test('a terminal, which draws no SVG, says the state in words', async ($, on) => {
  const { band } = await open($, on, [web({ state: 'on' })], { surface: 'terminal' })
  expect((await band.find({ key: 'Web app' }))?.text).toContain('Web app: on')
  await band.unmount()
})

test('a press on a server that is off starts it, and says so meanwhile', async ($, on) => {
  const { band, world, strength } = await open($, on, [web(), bot()])
  let words: unknown
  world.during = async () => {
    words = await band.find({ type: 'Text', text: 'starting…' })
    world.rows = [web({ state: 'on', own: true }), bot()]
  }
  await band.press({ key: 'Web app' })
  expect(world.calls).toEqual(['start Web app'])
  expect(words).toBeDefined()
  expect([await strength(0), await strength(1)]).toEqual(['1', '0.5'])
  await band.unmount()
})

test('a press on a failed server tries again', async ($, on) => {
  const { band, world } = await open($, on, [bot({ state: 'error', reason: 'no' })])
  await band.press({ key: 'Slack' })
  expect(world.calls).toEqual(['start Slack'])
  await band.unmount()
})

test('a press on a server started from here stops it without a question', async ($, on) => {
  const { band, world } = await open($, on, [bot({ state: 'on', own: true })])
  await band.press({ key: 'Slack' })
  expect([world.calls, world.asked]).toEqual([['stop Slack'], 0])
  await band.unmount()
})

for (const [answer, calls] of [['Stop it', ['stop Slack --any']], ['Keep it', []], ['', []]] as const) {
  test(`a server started elsewhere is asked about: "${answer || 'dismissed'}"`, async ($, on) => {
    const { band, world } = await open($, on, [bot({ state: 'on' })], { answer })
    await band.press({ key: 'Slack' })
    expect(world.asked).toBe(1)
    expect(world.calls).toEqual([...calls])
    await band.unmount()
  })
}

test('a second press on a server while the first is carried out does nothing', async ($, on) => {
  const { band, world } = await open($, on, [web(), bot()])
  await Promise.all([band.press({ key: 'Web app' }), band.press({ key: 'Web app' })])
  expect(world.calls).toEqual(['start Web app'])
  await band.unmount()
})

test('a server that is slow to start does not hold up another, and stays marked', async ($, on) => {
  const { band, world } = await open($, on, [web(), bot()])
  let finish = () => {}
  world.during = () => new Promise<void>(resolve => (finish = resolve))
  const slow = band.press({ key: 'Web app' })
  for (let tries = 0; !world.calls.length && tries < 1000; tries += 1) await Promise.resolve()
  world.during = async () => {}
  await band.press({ key: 'Slack' })
  expect(world.calls).toEqual(['start Web app', 'start Slack'])
  expect(await band.find({ type: 'Text', text: 'starting…' })).toBeDefined()
  finish()
  await slow
  expect(await band.find({ type: 'Text', text: 'starting…' })).toBeUndefined()
  await band.unmount()
})

test('the next press counts once the first is done', async ($, on) => {
  const { band, world } = await open($, on, [web(), bot()])
  await band.press({ key: 'Web app' })
  await band.press({ key: 'Web app' })
  expect(world.calls).toEqual(['start Web app', 'start Web app'])
  await band.unmount()
})

test('a script that fails is said, and the buttons stay as they were', async ($, on) => {
  const { band, world, look, strength } = await open($, on, [web({ state: 'on', own: true })])
  world.error = 'servers.json: two servers have the same name'
  await look()
  expect([await strength(0), world.toasts]).toEqual(['1', []])
  await band.press({ key: 'Web app-open' })
  await band.press({ key: 'Web app' })
  expect(world.toasts).toEqual(Array(2).fill('Web app: servers.json: two servers have the same name'))
  expect(await strength(0)).toBe('1')
  await band.unmount()
})

test('the arrow opens the site, and only a running server with a port has one', async ($, on) => {
  const { band, world } = await open($, on, [web({ state: 'on' }), bot({ state: 'on' })])
  expect(await band.find({ key: 'Slack-open' })).toBeUndefined()
  await band.press({ key: 'Web app-open' })
  expect(world.calls).toEqual(['open Web app'])
  await band.unmount()
})

test('a server started elsewhere shows by itself within ten seconds', async ($, on) => {
  const { band, world, clock, strength } = await open($, on, [web()])
  await $.session.start({ cwd: '/project', source: 'startup' })
  world.rows = [web({ state: 'on' })]
  await clock.advance(10000)
  expect(await strength(0)).toBe('1')
  await band.unmount()
})

test('the row comes back by itself when a clear has emptied the state', async ($, on) => {
  let isForgotten = false
  on('state.get', async (_: unknown, e: any, next: any) => (isForgotten ? { value: { value: undefined, version: 0 } } : next(e)))
  const { band, world, clock } = await open($, on, [web()])
  await $.session.start({ cwd: '/project', source: 'startup' })
  isForgotten = true
  world.looks = 0
  await clock.advance(10000)
  expect(world.looks).toBe(1)
  await band.unmount()
})

test('a look that a press overtook does not put the old state back', async ($, on) => {
  const { band, world, look, clock, strength } = await open($, on, [web()])
  let finish = () => {}
  world.duringLook = () => new Promise<void>(resolve => (finish = resolve))
  await look()
  world.duringLook = async () => {}
  world.during = async () => {
    world.rows = [web({ state: 'on', own: true })]
  }
  await band.press({ key: 'Web app' })
  finish()
  await clock.advance(0)
  expect(await strength(0)).toBe('1')
  await band.unmount()
})
