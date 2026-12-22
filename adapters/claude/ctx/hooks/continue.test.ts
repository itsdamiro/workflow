import { expect, test } from 'claude-code/testing'

// The Clear and continue button (ADR 028): when it is drawn, and what a press runs. Git is answered by hand.
const TURN = { answer: '', durationMs: 1, isAborted: false, turnId: 't1', reason: 'answer' } as const
const START = 1_000_000_000

type World = {
  status: string
  committedAt: number // the handoff's last commit, in seconds
  isSameTree: boolean
  isRepository: boolean
  clears: boolean
}

async function open($: any, on: any, change: Partial<World> = {}, props = {}) {
  const world: World = {
    status: '', committedAt: START / 1000 + 60, isSameTree: true, isRepository: true, clears: true, ...change,
  }
  const did: string[] = []
  let id = 'old'
  on('session.usage', () => ({ value: { startedAt: START, rateLimits: [], context: { tokens: 1000, window: 1000000 } } }))
  on('session.id', () => ({ value: id }))
  on('ui.status', () => ({ value: undefined }))
  on('ui.toast', (_: unknown, e: { text: string }) => {
    did.push(`toast: ${e.text}`)
    return { value: undefined }
  })
  on('turn.complete', () => ({ text: '' }))
  on('process.run', (_: unknown, e: { argv: readonly string[] }) => {
    const answer = (exitCode: number, stdout = '') => ({
      value: { exitCode, stdout, stderr: '', isStdoutTruncated: false, isStderrTruncated: false },
    })
    if (!world.isRepository) return answer(128)
    if (e.argv[1] === 'status') return answer(0, world.status)
    if (e.argv[1] === 'log') return answer(0, world.committedAt ? `abc ${world.committedAt}\n` : '')
    return answer(world.isSameTree ? 0 : 1)
  })
  on('command.run', (_: unknown, e: { command: string }) => {
    did.push(`/${e.command}`)
    if (world.clears) id = 'new'
    return { text: '' }
  })
  on('prompt.submit', (_: unknown, e: { text: string }) => {
    did.push(e.text)
    return { text: e.text }
  })
  await $.turn.complete(TURN)
  const band = await $.ui.mount({
    plugin: 'ctx', surface: 'desktop', component: 'AbovePrompt', props: { hasSurvey: false, isWorking: false, ...props },
  })
  return { band, did, world, button: () => band.find({ key: 'continue' }) }
}

test('a press clears, then submits the prompt, and the button goes', async ($, on) => {
  const { band, did, button } = await open($, on)
  expect(await button()).toBeDefined()
  await band.press({ key: 'continue' })
  expect(did).toEqual(['/clear', 'Read the handoff and continue.'])
  expect(await button()).toBeUndefined()
  await band.unmount()
})

test('a file changed after the button was drawn: nothing is cleared', async ($, on) => {
  const { band, did, world, button } = await open($, on)
  world.status = ' M notes.md\n'
  await band.press({ key: 'continue' })
  expect(did).toEqual(['toast: Not cleared: something changed since the handoff'])
  expect(await button()).toBeUndefined()
  await band.unmount()
})

test('a clear that did not happen submits nothing', async ($, on) => {
  const { band, did } = await open($, on, { clears: false })
  await band.press({ key: 'continue' })
  expect(did).toEqual(['/clear', 'toast: Clear and continue stopped: the session was not cleared'])
  await band.unmount()
})

const HIDDEN: [string, Partial<World>, object?][] = [
  ['a changed or untracked file', { status: '?? new.md\n' }],
  ['a commit after the handoff', { isSameTree: false }],
  ['a handoff older than the session', { committedAt: START / 1000 - 60 }],
  ['a project with no committed handoff', { committedAt: 0 }],
  ['a folder outside a repository', { isRepository: false }],
  ['a turn that is running', {}, { isWorking: true }],
]
for (const [name, world, props] of HIDDEN) {
  test(`no button: ${name}`, async ($, on) => {
    const { band, button } = await open($, on, world, props)
    expect(await button()).toBeUndefined()
    await band.unmount()
  })
}
