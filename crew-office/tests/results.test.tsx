import { expect, test } from 'claude-code/testing'

import { DESKS as MODEL_DESKS, arrange, crewSummary, headerText } from '../hooks/model'
import { composeDesk } from '../hooks/scene'

import {
  CARD_SURFACES,
  DESKS,
  agentInfo,
  expectRows,
  finishTurn,
  gridOf,
  headerOf,
  meterOf,
  mountPane,
  seedOffice,
  spawn,
  startTurn,
  statusOf,
  svgOf,
  taskOf,
  world,
} from './kit'

// Spec: the pane says who works and what each desk did last. The header names
// the manager and counts failed runs; an idle desk keeps its number of runs and
// its last result; a failure stays until that desk's next run; a waiting desk
// shows a bubble.

const RUNNER = 'test-runner'
const HOUR = 3_600_000

const run = async (
  $: any,
  type: string,
  reason: 'answer' | 'error' | 'refusal' | 'aborted' = 'answer',
  durationMs = 12_000,
  description = 'full check',
) => {
  const { agentId } = await spawn($, type, description)
  await finishTurn($, reason, agentId, durationMs)

  return agentId as string
}

// What one desk says, as the pane draws it.
const says = async (
  $: any,
  slot = RUNNER,
  surface: 'terminal' | 'desktop' | 'vscode' = 'terminal',
) => {
  const ui = await mountPane($, surface, 54, 'dock', 60)
  const status = await statusOf(ui, slot)
  const meter = (await meterOf(ui, slot))?.trim() ?? ''
  const task = (await taskOf(ui, slot))?.[0]?.trim() ?? ''
  await ui.unmount()

  return [status, meter, task]
}

const header = async ($: any, bodyColumns = 120) => {
  const ui = await mountPane($, 'terminal', bodyColumns)
  const text = await headerOf(ui)
  await ui.unmount()

  return text
}

// The header

const BUSY = {
  desks: {
    manager: { agentIds: ['main'] },
    'test-runner': { agentIds: ['a1'], count: 3, failed: 1 },
    'architecture-planner': { agentIds: ['a2'] },
    'code-reviewer': { agentIds: [], count: 2, failed: 1 },
  },
  deskOf: { main: 'manager', a1: 'test-runner', a2: 'architecture-planner' },
  usage: { percent: 40, fiveHour: 42, sevenDay: 18, usd: 0.12 },
}
const WHOLE =
  'manager busy · 2 agents · 5 done · 2 failed · ctx 40% · 5h 42% · 7d 18% · ~$0.12'

test('the header names the busy manager, the agents at work, and the runs done and failed', async ($, on) => {
  world(on)
  seedOffice(on, BUSY)

  expect(await header($)).toBe(WHOLE)
})

for (const [width, want] of [
  [80, WHOLE],
  [79, 'manager busy · 2 agents · 5 done · 2 failed · ctx 40% · 5h 42% · 7d 18%'],
  [54, 'manager busy · 2 agents · 5 done · 2 failed · ctx 40%'],
  [52, 'manager busy · 2 agents · 5 done · 2 failed'],
  [43, 'manager busy · 2 agents · 5 done · 2 failed'],
  [42, 'manager busy · 2 agents · 5 done'],
  [31, 'manager busy · 2 agents'],
  [22, 'manager busy'],
] as const) {
  test(`a header ${width} columns wide reads ${want}`, () => {
    expect(headerText(BUSY, width)).toBe(want)
  })
}

test('one agent is singular, an idle manager is not named, no failure is not counted', () => {
  expect(headerText({ desks: { guest: { agentIds: ['a1'] } }, deskOf: { a1: 'guest' } }, 80)).toBe(
    '1 agent · 0 done',
  )
  expect(headerText({ desks: {}, deskOf: {} }, 80)).toBe('0 agents · 0 done')
})

test('the status line counts the failed runs too, from the first one', () => {
  expect(crewSummary(BUSY)).toBe('crew: 2 working · 5 done · 2 failed')
  expect(crewSummary({ desks: {}, deskOf: {} })).toBe('crew: 0 working · 0 done')
})

for (const reason of ['error', 'refusal'] as const) {
  test(`a run that ends with ${reason} counts as failed in the header, once`, async ($, on) => {
    world(on)
    const agentId = await run($, 'crew:test-runner', reason)
    await finishTurn($, reason, agentId)

    expect(await header($)).toBe('0 agents · 0 done · 1 failed')
  })
}

test('an aborted run and a failed turn of the manager count nowhere', async ($, on) => {
  world(on)
  await run($, 'crew:test-runner', 'aborted')
  await startTurn($)
  await finishTurn($, 'error')

  expect(await header($)).toBe('0 agents · 0 done')
})

for (const status of ['failed', 'killed'] as const) {
  test(`a run the agent list reports ${status} counts as failed`, async ($, on) => {
    const { clock } = world(on, { agents: [agentInfo('a1', 'crew:test-runner', status)] })
    await spawn($, 'crew:test-runner')
    await clock.advance(2000)
    await clock.settle()

    expect(await header($)).toBe('0 agents · 0 done · 1 failed')
  })
}

// The last result of an idle desk

test('an idle desk shows its runs, how long the last one took and its task', async ($, on) => {
  const { clock } = world(on)
  await run($, 'crew:test-runner', 'answer', 5000, 'first')
  await run($, 'crew:test-runner', 'answer', 238_000)
  expect(await says($)).toEqual(['2 · done 3m58s', '', 'full check'])

  await clock.advance(5000)
  expect(await says($)).toEqual(['2 runs', 'last 3m58s', 'full check'])

  await clock.advance(HOUR)
  expect(await says($)).toEqual(['2 runs', 'last 3m58s', 'full check'])
})

test('a desk that never ran says idle and nothing more', async ($, on) => {
  world(on)

  expect(await says($)).toEqual(['idle', '', ''])
})

test('one run is singular, in the text list as well', async ($, on) => {
  const { clock } = world(on)
  await run($, 'crew:test-runner')
  await clock.advance(5000)

  expect((await says($))[0]).toBe('1 run')
  await expectRows($, { 'test-runner': '1 run' })
})

test('the last result outlives the end of a run on another desk', async ($, on) => {
  const { clock } = world(on)
  await run($, 'crew:test-runner')
  await clock.advance(5000)
  await run($, 'crew:debugger-analyst', 'answer', 1000, 'reads the log')
  await clock.advance(5000)

  expect(await says($)).toEqual(['1 run', 'last 12s', 'full check'])
  expect(await says($, 'debugger-analyst')).toEqual(['1 run', 'last 1s', 'reads the log'])
})

test('of two agents on a desk, the last to end gives the result, not the last to start', async ($, on) => {
  const { clock } = world(on)
  await spawn($, 'crew:test-runner', 'started first')
  await spawn($, 'crew:test-runner', 'started last')
  await finishTurn($, 'answer', 'a2', 3000)
  await finishTurn($, 'answer', 'a1', 9000)
  expect(await says($)).toEqual(['2 · done 9s', '', 'started first'])

  await clock.advance(5000)
  expect(await says($)).toEqual(['2 runs', 'last 9s', 'started first'])
})

test('an aborted run leaves the last result as it was', async ($, on) => {
  const { clock } = world(on)
  await run($, 'crew:test-runner')
  await clock.advance(5000)
  await run($, 'crew:test-runner', 'aborted', 1000, 'stopped')

  expect(await says($)).toEqual(['1 run', 'last 12s', 'full check'])
})

test('a run the agent list ends gives its label, its task and how long it took', async ($, on) => {
  const { clock } = world(on, {
    agents: [agentInfo('a1', 'crew:test-runner', 'completed', { label: 'unit tests', startTime: 0 })],
  })
  await spawn($, 'crew:test-runner', 'full check')
  await clock.advance(2000)
  await clock.settle()
  await clock.advance(5000)

  // 80 rows leave room for two task lines at this width.
  const ui = await mountPane($, 'terminal', 54, 'dock', 80)
  const meter = (await meterOf(ui, RUNNER))?.trim()
  const task = (await taskOf(ui, RUNNER))?.map(one => one.trim())
  await ui.unmount()
  expect(meter).toBe('last 3s')
  expect(task).toEqual(['unit tests', 'full check'])
})

test('an office stored before results existed still draws', async ($, on) => {
  world(on)
  seedOffice(on, {
    desks: {
      'test-runner': { agentIds: [], count: 3, last: 'a1' },
      'code-reviewer': { agentIds: [], mark: 'failed', until: 1, outcome: 'refused' },
    },
    deskOf: {},
  })

  expect(await says($)).toEqual(['3 runs', '', ''])
  expect(await says($, 'code-reviewer')).toEqual(['refused', '', ''])
})

test('the manager keeps no last result', async ($, on) => {
  const { clock } = world(on)
  await startTurn($)
  await finishTurn($, 'answer', undefined, 5000)
  await clock.advance(5000)

  expect(await says($, 'manager')).toEqual(['idle', '', ''])
})

for (const surface of CARD_SURFACES) {
  test(`on ${surface} an idle card shows its last result, and a card that never ran only its status`, async ($, on) => {
    const { clock } = world(on)
    await run($, 'crew:test-runner')
    await clock.advance(5000)

    expect(await says($, RUNNER, surface)).toEqual(['1 run', 'last 12s', 'full check'])

    const ui = await mountPane($, surface)
    const meter = await meterOf(ui, 'guest')
    const task = await taskOf(ui, 'guest')
    await ui.unmount()
    expect([meter, task]).toEqual([undefined, undefined])
  })
}

// A failure stays

const lookOnCard = async ($: any, slot: string) => {
  const ui = await mountPane($, 'desktop')
  const alt = (await svgOf(ui, slot)).props.alt
  await ui.unmount()

  return alt
}

for (const [reason, word] of [['error', 'error'], ['refusal', 'refused']] as const) {
  test(`a desk whose last run ended with ${reason} says so, with its cross, until its next run`, async ($, on) => {
    const { clock } = world(on)
    await run($, 'crew:test-runner')
    await run($, 'crew:test-runner', reason)
    await clock.advance(HOUR)

    expect(await says($)).toEqual([`2 · ${word}`, '', 'full check'])
    expect(await lookOnCard($, RUNNER)).toBe('test-runner: failed')

    await spawn($, 'crew:test-runner')
    expect(await lookOnCard($, RUNNER)).toBe('test-runner: working')
  })
}

test('a good run after a failure replaces it, and both count as runs', async ($, on) => {
  const { clock } = world(on)
  await run($, 'crew:test-runner', 'error')
  await run($, 'crew:test-runner')
  await clock.advance(5000)

  expect(await says($)).toEqual(['2 runs', 'last 12s', 'full check'])
  expect(await header($)).toBe('0 agents · 1 done · 1 failed')
})

test('a run aborted after a failure clears the cross and keeps the result readable', async ($, on) => {
  world(on)
  await run($, 'crew:test-runner', 'error')
  await run($, 'crew:test-runner', 'aborted')

  expect(await says($)).toEqual(['1 run', 'last error', 'full check'])
})

test('a failed manager turn shows until the next turn', async ($, on) => {
  const { clock } = world(on)
  await startTurn($)
  await finishTurn($, 'error')
  await clock.advance(HOUR)
  expect((await says($, 'manager'))[0]).toBe('error')

  await startTurn($)
  await finishTurn($, 'answer')
  await clock.advance(5000)
  expect((await says($, 'manager'))[0]).toBe('idle')
})

test('a cleared session forgets the failures and the last results', async ($, on) => {
  const { clock } = world(on)
  on('classic.SessionStart', () => ({}))
  await run($, 'crew:test-runner', 'error')
  await run($, 'crew:debugger-analyst')
  await clock.advance(5000)
  await $.classic.SessionStart({ source: 'clear' })

  expect(await header($)).toBe('0 agents · 0 done')
  expect(await says($)).toEqual(['idle', '', ''])
  expect(await says($, 'debugger-analyst')).toEqual(['idle', '', ''])
  expect(await lookOnCard($, RUNNER)).toBe('test-runner: idle')
})

test('a short pane draws a failed desk before the idle ones', async ($, on) => {
  const { clock } = world(on)
  await run($, 'crew:code-reviewer', 'error')
  await clock.advance(HOUR)

  const ui = await mountPane($, 'terminal', 34, 'dock', 14)
  const lines = await gridOf(ui)
  await ui.unmount()
  expect(lines[0]!.slots[0]).toBe('code-reviewer')
})

// A late report: the agent list ends the run first, the turn speaks after it

const polledFirst = async ($: any, on: any, status: string, reason: any) => {
  const w = world(on, { agents: [agentInfo('a1', 'crew:test-runner', status, { label: 'full check' })] })
  const { agentId } = await spawn($, 'crew:test-runner', 'full check')
  await w.clock.advance(2000)
  await w.clock.settle()
  await finishTurn($, reason, agentId, 12_000)

  return w
}

for (const [status, reason, counts, line] of [
  ['completed', 'refusal', '0 agents · 0 done · 1 failed', '1 · refused'],
  ['completed', 'error', '0 agents · 0 done · 1 failed', '1 · error'],
  ['failed', 'answer', '0 agents · 1 done', '1 · done 12s'],
  ['killed', 'error', '0 agents · 0 done · 1 failed', '1 · error'],
  ['completed', 'answer', '0 agents · 1 done', '1 · done 12s'],
  ['killed', 'aborted', '0 agents · 0 done', 'idle'],
] as const) {
  test(`a run listed ${status}, then reported ${reason} by its turn, goes by the turn`, async ($, on) => {
    await polledFirst($, on, status, reason)

    expect(await header($)).toBe(counts)
    expect((await says($))[0]).toBe(line)
    expect((await says($))[2]).toBe(reason === 'aborted' ? '' : 'full check')
  })
}

test('a late report leaves the newer run of another agent alone', async ($, on) => {
  const { clock } = world(on, { agents: [agentInfo('a1', 'crew:test-runner', 'completed')] })
  const { agentId } = await spawn($, 'crew:test-runner', 'first check')
  await clock.advance(2000)
  await clock.settle()
  await run($, 'crew:test-runner', 'error', 12_000, 'second check')
  await finishTurn($, 'answer', agentId, 12_000)

  expect(await says($)).toEqual(['2 · error', '', 'second check'])
  expect(await lookOnCard($, RUNNER)).toBe('test-runner: failed')
  expect(await header($)).toBe('0 agents · 1 done · 1 failed')
})

test('a late report after a clear leaves the desk as if it never ran', async ($, on) => {
  on('classic.SessionStart', () => ({}))
  const { clock } = world(on, { agents: [agentInfo('a1', 'crew:test-runner', 'completed')] })
  const { agentId } = await spawn($, 'crew:test-runner')
  await clock.advance(2000)
  await clock.settle()
  await $.classic.SessionStart({ source: 'clear' })
  await finishTurn($, 'error', agentId)
  // The green check from before the clear still has its five seconds.
  await clock.advance(5000)

  expect(await says($)).toEqual(['idle', '', ''])
  expect(await lookOnCard($, RUNNER)).toBe('test-runner: idle')
})

test('a resumed agent that ends before the list names it again keeps its task', async ($, on) => {
  const { clock } = world(on)
  const agentId = await run($, 'crew:test-runner')
  await clock.advance(5000)
  await startTurn($, agentId)
  await finishTurn($, 'answer', agentId, 1000)
  await clock.advance(5000)

  expect(await says($)).toEqual(['2 runs', 'last 1s', 'full check'])
})

for (const source of ['resume', 'compact', 'fork'] as const) {
  test(`a session that starts by ${source} keeps the failure and the last results`, async ($, on) => {
    on('classic.SessionStart', () => ({}))
    const { clock } = world(on)
    await run($, 'crew:test-runner', 'error')
    await run($, 'crew:debugger-analyst')
    await clock.advance(5000)
    await $.classic.SessionStart({ source })

    expect(await header($)).toBe('0 agents · 1 done · 1 failed')
    expect((await says($))[0]).toBe('1 · error')
    expect(await says($, 'debugger-analyst')).toEqual(['1 run', 'last 12s', 'full check'])
  })
}

// Short panes: a failure stands for hours, so it costs no height

const NAMES = MODEL_DESKS.map(([slot]) => slot).filter(slot => slot !== 'manager')
const withFailures = (failures: number) => ({
  desks: {
    manager: { agentIds: ['main'] },
    ...Object.fromEntries(
      NAMES.map((slot, at) => [
        slot,
        at < failures
          ? {
              agentIds: [],
              failed: 1,
              mark: 'failed',
              result: { agentId: slot, isGood: false, outcome: 'error', tasks: ['full check'] },
            }
          : { agentIds: [] },
      ]),
    ),
  },
  deskOf: { main: 'manager' },
})

for (const [columns, rows] of [
  [54, 24],
  [36, 34],
  [72, 24],
] as const) {
  test(`standing failures hide no desk of a ${columns}x${rows} pane`, () => {
    const drawn = (failures: number) =>
      arrange(withFailures(failures) as any, 0, columns, rows).lines.map(line => line.length)
    for (const failures of [1, 2, 3, 4, 5, 6]) expect(drawn(failures)).toEqual(drawn(0))
  })
}

test('the roster marks a failed desk with ! and only a busy one with *', () => {
  const { roster } = arrange(withFailures(6) as any, 0, 54, 24)
  expect(roster).toMatch(/^[a-z-]+!/)
  expect(roster).not.toContain('*')
})

test('beside a busy desk, a short pane draws the last result of a failed or idle one', () => {
  const office = withFailures(1) as any
  const { mark: _, ...ran } = office.desks[NAMES[0]!]
  office.desks[NAMES[1]!] = { ...ran, failed: 0, count: 1 }
  const { lines, info } = arrange(office, 0, 72, 24)
  expect(lines[0]).toEqual(['manager', ...NAMES.slice(0, 3)])
  expect([...info]).toEqual(['manager', NAMES[0], NAMES[1]])
})

// The waiting pose

const Y = 0xf8cf2c
const K = 0x1a1a26
// The bubble by hand: the top right corner, four pixel rows of five.
const BUBBLE = [
  [Y, Y, Y, Y, Y],
  [Y, K, Y, K, Y],
  [Y, Y, Y, Y, Y],
  [undefined, Y, undefined, undefined, undefined],
]

test('every waiting desk wears the yellow bubble over its idle drawing, and no other look does', () => {
  const at = (cells: number[], x: number, y: number) =>
    cells[((y >> 1) * 16 + x) * 3 + (y % 2 === 0 ? 1 : 2)]
  for (const [slot] of MODEL_DESKS) {
    const waiting = composeDesk(slot, 'waiting', 0, 1)
    BUBBLE.forEach((row, y) =>
      row.forEach((colour, x) => {
        if (colour !== undefined) expect(at(waiting, 11 + x, y)).toBe(colour)
      }),
    )
    for (const look of ['idle', 'working', 'done', 'failed'] as const) {
      expect(composeDesk(slot, look, 0, 1).slice(33, 48)).not.toEqual(waiting.slice(33, 48))
    }
  }
  expect(MODEL_DESKS).toHaveLength(DESKS.length)
})
