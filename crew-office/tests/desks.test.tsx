import { expect, test } from 'claude-code/testing'

import { DESKS, crewSummary, deskOfType, headerText } from '../hooks/model'
import { layout, tallPlan } from '../hooks/scene'
import { SPRITES } from '../hooks/sprites'
import {
  expectedRows,
  gridOf,
  meterOf,
  mountPane,
  rosterOf,
  rowsOn,
  seedOffice,
  statusOf,
  taskOf,
  world,
} from './kit'

// The seven desks and the rows maths that lay them out. The office has no desk,
// pose or read for the Claude Code advisor, which turns off on 2027-01-05.

const SEVEN = [
  'manager',
  'test-runner',
  'domain-researcher',
  'debugger-analyst',
  'architecture-planner',
  'code-reviewer',
  'guest',
]
const [, RUN, RES, DEB, ARC, REV, GST] = SEVEN as [
  string, string, string, string, string, string, string,
]
const WORKING: Record<string, string[]> = {
  none: [],
  two: [RUN, REV],
  five: [RUN, RES, DEB, ARC, REV],
  guest: [GST],
}

test('the desk list has seven entries, the guest last, and one sprite each', () => {
  expect(DESKS.map(([slot, label]) => `${slot}/${label}`)).toEqual([
    'manager/manager',
    'test-runner/test-runner',
    'domain-researcher/researcher',
    'debugger-analyst/debugger',
    'architecture-planner/architect',
    'code-reviewer/reviewer',
    'guest/guest',
  ])
  expect(Object.keys(SPRITES).sort()).toEqual([...SEVEN].sort())
})

test('the five crew types keep their desk, every other type lands on the guest desk', () => {
  const crew = SEVEN.slice(1, 6)
  expect(crew.map(name => deskOfType(name))).toEqual(crew)
  expect(crew.map(name => deskOfType(`crew:${name}`))).toEqual(crew)
  for (const type of [
    'guest', 'Explore', 'general-purpose', 'whatever', 'advisor', 'crew:advisor',
    'crew:test-engineer', 'crew:implementer',
  ]) {
    expect({ type, desk: deskOfType(type) }).toEqual({ type, desk: 'guest' })
  }
})

// A main session step that calls the advisor. The clock stands at 1000.

const advisorStep = async ($: any, on: any) => {
  const chunks = [{ kind: 'text', index: 0, text: 'x' }, { kind: 'tool', index: 1, id: 'srv1', name: 'Read' }]
  const result = {
    turnId: 'u1',
    index: 0,
    answer: '',
    toolUses: [],
    serverToolUses: [{ id: 'srv1', name: 'advisor', input: {}, startedAt: 500, endedAt: 1000 }],
  }
  const reads: string[] = []
  on('turn.step', async function* () {
    yield* chunks

    return result
  })
  on('session.messages', () => {
    reads.push('session.messages')

    return { value: [] }
  })
  on('settings.read', () => {
    reads.push('settings.read')

    return { value: { advisorModel: 'fable' } }
  })
  const stream = $.turn.step({
    turnId: 'u1', index: 0, model: 'claude-opus-5-6', messageCount: 1,
  })
  const seen: unknown[] = []
  let next = await stream.next()
  while (!next.done) {
    seen.push(next.value)
    next = await stream.next()
  }

  return { reads, isUnchanged: seen.length === 2 && next.value.serverToolUses.length === 1 }
}

test('an advisor call changes nothing in the office: no pose, no count, no read of the messages or the settings', async ($, on) => {
  world(on)
  const office = seedOffice(on, { desks: {}, deskOf: {}, agents: {} })

  const { reads, isUnchanged } = await advisorStep($, on)
  const ui = await mountPane($, 'terminal', 54, 'dock', 40)
  const manager = await statusOf(ui, 'manager')
  await ui.unmount()

  expect(isUnchanged).toBe(true)
  expect(reads).toEqual([])
  expect(manager).toBe('idle')
  expect(office.stored().desks).toEqual({})
  expect(office.stored().advisor).toBeUndefined()
})

// An office stored by a version that had the advisor desk, resumed mid-call.

const STORED = {
  desks: { advisor: { agentIds: [], count: 3 }, 'test-runner': { agentIds: [], count: 2 } },
  deskOf: {},
  agents: {},
  advisor: { until: 9000, model: 'fable' },
  consulting: true,
} as any

test('a stored office with an advisor desk draws and counts the seven desks only', async ($, on) => {
  world(on)
  seedOffice(on, STORED)

  const ui = await mountPane($, 'terminal', 54, 'dock', 40)
  const slots = (await gridOf(ui)).flatMap(line => line.slots)
  const manager = await statusOf(ui, 'manager')
  const roster = await rosterOf(ui)
  await ui.unmount()

  expect(slots).toEqual(SEVEN)
  expect(manager).toBe('idle')
  expect(roster === undefined || roster === '').toBe(true)
  expect(headerText(STORED, 54)).toBe(headerText({ ...STORED, desks: { 'test-runner': STORED.desks['test-runner'] } }, 54))
  expect(crewSummary(STORED)).toBe('crew: 0 working · 2 done')
})

test('a stored office with an advisor desk reads as seven lines in the text list', async ($, on) => {
  world(on)
  seedOffice(on, STORED)

  expect(await rowsOn($, 'desktop')).toEqual(expectedRows({ 'test-runner': '2 · idle' }))
})

for (const [name, desks, isPolling] of [
  ['an advisor desk mid-call starts no poll', STORED.desks, false],
  ['a working desk polls', { ...STORED.desks, 'test-runner': { agentIds: ['a1'] } }, true],
] as const) {
  test(`a resumed office with ${name}`, async ($, on) => {
    const { clock, listCalls } = world(on)
    seedOffice(on, { ...STORED, desks })

    await $.session.start({ cwd: '/repo' } as any)
    await clock.advance(9000)

    expect(listCalls() > 0).toBe(isPolling)
  })
}

// Row maths, for seven desks and a cap of ten per row.

test('tall mode needs 1 + ceil(7 / columns) * (8 * scale + 4) rows, a second task line once the spare rows reach the lines', () => {
  expect(tallPlan(3, 1, 36)).toBeUndefined()
  expect(tallPlan(3, 1, 37)).toEqual({ tasks: 1 })
  expect(tallPlan(3, 1, 39)).toEqual({ tasks: 1 })
  expect(tallPlan(3, 1, 40)).toEqual({ tasks: 2 })
  expect(tallPlan(3, 2, 60)).toBeUndefined()
  expect(tallPlan(3, 2, 61)).toEqual({ tasks: 1 })
  expect(tallPlan(3, 2, 64)).toEqual({ tasks: 2 })
  expect(tallPlan(1, 1, 84)).toBeUndefined()
  expect(tallPlan(1, 1, 85)).toEqual({ tasks: 1 })
  expect(tallPlan(7, 1, 12)).toBeUndefined()
  expect(tallPlan(7, 1, 13)).toEqual({ tasks: 1 })
  expect(tallPlan(7, 1, 14)).toEqual({ tasks: 2 })
  expect(tallPlan(9, 1, 12)).toBeUndefined()
  expect(tallPlan(9, 1, 13)).toEqual({ tasks: 1 })
})

test('scale 2 needs 1 + ceil(7 / perRow2) * 20 rows and the per-row cap is ten', () => {
  const table: Array<[number, number, { columns: number; scale: number }]> = [
    [100, 60, { columns: 5, scale: 1 }],
    [100, 61, { columns: 3, scale: 2 }],
    [66, 80, { columns: 3, scale: 1 }],
    [66, 81, { columns: 2, scale: 2 }],
    [32, 140, { columns: 1, scale: 1 }],
    [32, 141, { columns: 1, scale: 2 }],
    [130, 60, { columns: 7, scale: 1 }],
    [250, 21, { columns: 7, scale: 2 }],
    [304, 20, { columns: 10, scale: 1 }],
    [304, 21, { columns: 9, scale: 2 }],
    [160, 12, { columns: 9, scale: 1 }],
    [178, 12, { columns: 10, scale: 1 }],
    [500, 12, { columns: 10, scale: 1 }],
    [338, 20, { columns: 10, scale: 1 }],
    [338, 21, { columns: 10, scale: 2 }],
  ]
  for (const [bodyColumns, bodyRows, want] of table) {
    expect({ at: [bodyColumns, bodyRows], ...layout(bodyColumns, bodyRows) }).toEqual({
      at: [bodyColumns, bodyRows],
      ...want,
    })
  }
})

// Each row is [bodyColumns, bodyRows, working set, scale, task lines, lines of
// the seven as indexes into SEVEN, desks with info lines, the complete roster
// names, whether the roster text is cut], worked out from the layout rules.
type Row = [
  number, number, string, number, number, number[][], number[], string[], boolean,
]
const TABLE: Row[] = [
  [18, 40, 'none', 1, 0, [[0],[1],[2]], [], ['debugger', 'architect', 'reviewer', 'guest'], true],
  [18, 40, 'two', 1, 1, [[1],[5],[0]], [1,5], ['researcher', 'debugger', 'architect', 'guest'], true],
  [18, 40, 'five', 1, 1, [[1],[2],[3]], [1,2,3], ['architect*', 'reviewer*', 'manager', 'guest'], true],
  [34, 30, 'none', 1, 0, [[0,1],[2,3]], [], ['architect', 'reviewer', 'guest'], false],
  [34, 30, 'two', 1, 1, [[1,5],[0,2]], [1,5], ['debugger', 'architect', 'guest'], false],
  [34, 30, 'five', 1, 1, [[1,2],[3,4]], [1,2,3,4], ['reviewer*', 'manager', 'guest'], false],
  [54, 12, 'none', 1, 0, [[0,1,2]], [], ['debugger', 'architect', 'reviewer', 'guest'], false],
  [54, 12, 'two', 1, 0, [[1,5,0]], [], ['researcher', 'debugger', 'architect', 'guest'], false],
  [54, 12, 'five', 1, 0, [[1,2,3]], [], ['architect*', 'reviewer*', 'manager', 'guest'], false],
  [54, 16, 'none', 1, 0, [[0,1,2]], [], ['debugger', 'architect', 'reviewer', 'guest'], false],
  [54, 16, 'two', 1, 1, [[1,5,0]], [1,5], ['researcher', 'debugger', 'architect', 'guest'], false],
  [54, 16, 'five', 1, 1, [[1,2,3]], [1,2,3], ['architect*', 'reviewer*', 'manager', 'guest'], false],
  [54, 24, 'none', 1, 0, [[0,1,2],[3,4,5]], [], ['guest'], false],
  [54, 24, 'two', 1, 1, [[1,5,0],[2,3,4]], [1,5], ['guest'], false],
  [54, 24, 'five', 1, 1, [[1,2,3]], [1,2,3], ['architect*', 'reviewer*', 'manager', 'guest'], false],
  [54, 36, 'none', 1, 0, [[0,1,2],[3,4,5],[6]], [], [], false],
  [54, 36, 'two', 1, 1, [[1,5,0],[2,3,4],[6]], [1,5], [], false],
  [54, 36, 'five', 1, 1, [[1,2,3],[4,5,0],[6]], [1,2,3,4,5], [], false],
  [54, 37, 'none', 1, 1, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 37, 'two', 1, 1, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 37, 'five', 1, 1, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 40, 'none', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 40, 'two', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 40, 'five', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 40, 'guest', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 44, 'none', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 44, 'two', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 44, 'five', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 60, 'none', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 60, 'two', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 60, 'five', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [54, 60, 'guest', 1, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [72, 40, 'none', 1, 2, [[0,1,2,3],[4,5,6]], [0,1,2,3,4,5,6], [], false],
  [72, 40, 'two', 1, 2, [[0,1,2,3],[4,5,6]], [0,1,2,3,4,5,6], [], false],
  [72, 40, 'five', 1, 2, [[0,1,2,3],[4,5,6]], [0,1,2,3,4,5,6], [], false],
  [90, 24, 'none', 1, 0, [[0,1,2,3,4],[5,6]], [], [], false],
  [90, 24, 'two', 1, 1, [[1,5,0,2,3],[4,6]], [1,5], [], false],
  [90, 24, 'five', 1, 1, [[1,2,3,4,5],[0,6]], [1,2,3,4,5], [], false],
  [90, 40, 'none', 1, 2, [[0,1,2,3,4],[5,6]], [0,1,2,3,4,5,6], [], false],
  [90, 40, 'two', 1, 2, [[0,1,2,3,4],[5,6]], [0,1,2,3,4,5,6], [], false],
  [90, 40, 'five', 1, 2, [[0,1,2,3,4],[5,6]], [0,1,2,3,4,5,6], [], false],
  [100, 61, 'none', 2, 1, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [100, 61, 'two', 2, 1, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [100, 61, 'five', 2, 1, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [100, 61, 'guest', 2, 1, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [100, 70, 'none', 2, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [100, 70, 'two', 2, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [100, 70, 'five', 2, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [112, 40, 'none', 1, 2, [[0,1,2,3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [112, 40, 'two', 1, 2, [[0,1,2,3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [112, 40, 'five', 1, 2, [[0,1,2,3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [112, 65, 'none', 2, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [112, 65, 'two', 2, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [112, 65, 'five', 2, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [112, 65, 'guest', 2, 2, [[0,1,2],[3,4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [160, 13, 'none', 1, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [160, 13, 'two', 1, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [160, 13, 'five', 1, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [178, 12, 'none', 1, 0, [[0,1,2,3,4,5,6]], [], [], false],
  [178, 12, 'two', 1, 0, [[1,5,0,2,3,4,6]], [], [], false],
  [178, 12, 'five', 1, 0, [[1,2,3,4,5,0,6]], [], [], false],
  [178, 13, 'none', 1, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [178, 13, 'two', 1, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [178, 13, 'five', 1, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [304, 21, 'none', 2, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [304, 21, 'two', 2, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [304, 21, 'five', 2, 1, [[0,1,2,3,4,5,6]], [0,1,2,3,4,5,6], [], false],
  [66, 101, 'none', 2, 2, [[0,1],[2,3],[4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [66, 101, 'two', 2, 2, [[0,1],[2,3],[4,5],[6]], [0,1,2,3,4,5,6], [], false],
  [66, 101, 'five', 2, 2, [[0,1],[2,3],[4,5],[6]], [0,1,2,3,4,5,6], [], false],
]

// An office read from storage: these desks working.
const seat = (on: any, working: string[]) => {
  seedOffice(on, {
    desks: Object.fromEntries(working.map(slot => [slot, { agentIds: [`s-${slot}`] }])),
    deskOf: Object.fromEntries(working.map(slot => [`s-${slot}`, slot])),
    agents: Object.fromEntries(working.map(slot => [`s-${slot}`, {}])),
  })
}

for (const [cols, rows, set, scale, tasks, lines, info, roster, cut] of TABLE) {
  test(`${cols} by ${rows} with ${set} working: scale, task lines, lines, info and roster follow the rows maths`, async ($, on) => {
    world(on)
    seat(on, WORKING[set]!)

    const ui = await mountPane($, 'terminal', cols, 'dock', rows)
    const grid = await gridOf(ui)
    const text = (await rosterOf(ui)) ?? ''
    const columns = (await ui.findAll({ type: 'Raster' }))[0]?.props.columns
    const taskLines = await Promise.all(SEVEN.map(slot => taskOf(ui, slot)))
    const meters = await Promise.all(SEVEN.map(slot => meterOf(ui, slot)))
    await ui.unmount()

    expect(grid.map(line => line.slots.map(slot => SEVEN.indexOf(slot)))).toEqual(lines)
    expect(columns).toBe(16 * scale)
    const indexes = SEVEN.map((_, at) => at)
    expect(indexes.filter(at => taskLines[at] !== undefined)).toEqual(info)
    expect(indexes.filter(at => meters[at] !== undefined)).toEqual(info)
    for (const at of info) expect(taskLines[at]).toHaveLength(tasks)
    const full = roster.join('  ')
    expect(full.length > cols).toBe(cut)
    expect(text).toBe(cut ? `${full.slice(0, cols - 1).trimEnd()}…` : full)
  })
}
