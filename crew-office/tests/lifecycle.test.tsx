import { expect, test } from 'claude-code/testing'

import {
  expectRows,
  expectedRows,
  finishTurn,
  rowsOn,
  spawn,
  startTurn,
  useTool,
  world,
} from './kit'

test('a finished turn marks the desk done, then idle after 5000 ms', async ($, on) => {
  const { clock } = world(on)

  await spawn($, 'crew:test-runner')
  await useTool($, 'Bash', 'a1')
  await finishTurn($, 'answer', 'a1')

  await expectRows($, { 'test-runner': '1 · done' })

  await clock.advance(4999)
  expect(await rowsOn($, 'terminal')).toEqual(
    expectedRows({ 'test-runner': '1 · done' }),
  )

  await clock.advance(1)
  await expectRows($, { 'test-runner': '1 run' })
})

test('an errored turn marks the desk failed, and still does after 5000 ms', async ($, on) => {
  const { clock } = world(on)

  await spawn($, 'crew:test-runner')
  await finishTurn($, 'error', 'a1')

  await expectRows($, { 'test-runner': '1 · failed' })

  await clock.advance(4999)
  expect(await rowsOn($, 'terminal')).toEqual(
    expectedRows({ 'test-runner': '1 · failed' }),
  )

  await clock.advance(1)
  await expectRows($, { 'test-runner': '1 · failed' })
})

test('a refused turn marks the desk failed', async ($, on) => {
  world(on)

  await spawn($, 'crew:test-runner')
  await finishTurn($, 'refusal', 'a1')

  await expectRows($, { 'test-runner': '1 · failed' })
})

test('an aborted turn leaves the desk idle at once, with no mark', async ($, on) => {
  world(on)

  await spawn($, 'crew:test-runner')
  await finishTurn($, 'aborted', 'a1')

  await expectRows($)
})

test('the manager is done after its own turn completes', async ($, on) => {
  world(on)

  await startTurn($)
  await finishTurn($, 'answer')

  await expectRows($, { manager: 'done' })
})

test('two architects show x2, and no mark while one still runs', async ($, on) => {
  const { clock } = world(on)

  await spawn($, 'crew:architecture-planner')
  await spawn($, 'crew:architecture-planner')

  await expectRows($, { architect: 'working x2' })

  await useTool($, 'Edit', 'a1')
  await expectRows($, { architect: 'working x2 Edit' })

  await finishTurn($, 'answer', 'a1')
  await expectRows($, { architect: '1 · working Edit' })

  await clock.advance(5000)
  expect(await rowsOn($, 'terminal')).toEqual(
    expectedRows({ architect: '1 · working Edit' }),
  )

  await finishTurn($, 'answer', 'a2')
  await expectRows($, { architect: '2 · done' })
})

test('one finished architect of two leaves working, with a count of 1', async ($, on) => {
  world(on)

  await spawn($, 'crew:architecture-planner')
  await spawn($, 'crew:architecture-planner')
  await finishTurn($, 'answer', 'a1')

  await expectRows($, { architect: '1 · working' })
})

for (const reason of ['answer', 'error'] as const) {
  test(`a new spawn on a desk showing ${reason === 'answer' ? 'done' : 'failed'} works at once, and the old mark expiry does not undo it`, async ($, on) => {
    const { clock } = world(on)

    await spawn($, 'crew:test-runner')
    await finishTurn($, reason, 'a1')
    await spawn($, 'crew:test-runner')

    const shown = '1 · working'
    await expectRows($, { 'test-runner': shown })

    await clock.advance(5000)
    expect(await rowsOn($, 'terminal')).toEqual(
      expectedRows({ 'test-runner': shown }),
    )
  })
}

test('a later turn start of a finished agent brings its desk back to work', async ($, on) => {
  world(on)

  await spawn($, 'crew:test-runner')
  await finishTurn($, 'answer', 'a1')
  await startTurn($, 'a1')

  await expectRows($, { 'test-runner': '1 · working' })
})

test('a later turn start of a finished agent works after the mark has expired too', async ($, on) => {
  const { clock } = world(on)

  await spawn($, 'crew:test-runner')
  await finishTurn($, 'answer', 'a1')
  await clock.advance(5000)
  await startTurn($, 'a1')

  await expectRows($, { 'test-runner': '1 · working' })
})
