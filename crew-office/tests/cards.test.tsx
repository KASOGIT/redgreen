import { expect, test } from 'claude-code/testing'

import {
  CARD_SURFACES,
  DESKS,
  agentInfo,
  buttonKey,
  buttonText,
  buttonsOf,
  cardRowOf,
  delaysOf,
  finishTurn,
  framesOf,
  headerOf,
  loopOf,
  meterOf,
  mountPane,
  rosterOf,
  seedOffice,
  sessionUsage,
  spawn,
  spritePixels,
  startTurn,
  statusOf,
  svgOf,
  svgsOf,
  taskOf,
  useToolWith,
  world,
} from './kit'
import type { Look } from './kit'

// Spec, docs/plans/crew-office-desktop.md: the desktop app and VS Code draw the
// seven desks as cards, an Svg over a Button over the desk's texts, whatever the
// pane's size. The Svg animates by itself: no blit, no redraw per tick.

const SLOTS = DESKS.map(([slot]) => slot)
const FAR = 99999

// One desk per look, the manager and the guest idle.
const EVERY_LOOK = {
  desks: {
    'test-runner': { agentIds: ['a1'], tool: 'Bash', target: 'npm test', last: 'a1' },
    'domain-researcher': { agentIds: [], mark: 'done', until: FAR, outcome: '12s' },
    'debugger-analyst': { agentIds: [], mark: 'failed', until: FAR, outcome: 'error' },
    'architecture-planner': { agentIds: ['a2'], last: 'a2' },
    'code-reviewer': { agentIds: [], count: 3 },
  },
  deskOf: { a1: 'test-runner', a2: 'architecture-planner' },
  agents: {
    a1: { label: 'runs the suite', started: 0, model: 'claude-haiku-5-5' },
    a2: { label: 'plans the change', status: 'waiting' },
  },
  usage: { percent: 40 },
}

const LOOKS: Record<string, Look> = {
  manager: 'idle',
  'test-runner': 'working',
  'domain-researcher': 'done',
  'debugger-analyst': 'failed',
  'architecture-planner': 'waiting',
  'code-reviewer': 'idle',
  guest: 'idle',
}

const allWorking = {
  desks: Object.fromEntries(SLOTS.map((slot, at) => [slot, { agentIds: [`a${at}`] }])),
  deskOf: Object.fromEntries(SLOTS.map((slot, at) => [`a${at}`, slot])),
}

for (const surface of CARD_SURFACES) {
  for (const [bodyColumns, placement, bodyRows] of [
    [54, 'dock', 40],
    [10, 'dock', 5],
    [200, 'inline', 60],
    [54, 'widget', 11],
  ] as const) {
    test(`a ${surface} ${placement} of ${bodyColumns} by ${bodyRows} draws the seven cards in desk order`, async ($, on) => {
      world(on)
      seedOffice(on, EVERY_LOOK)

      const ui = await mountPane($, surface, bodyColumns, placement, bodyRows)
      const svgs = await svgsOf(ui)
      const buttons = await buttonsOf(ui)
      const rasters = await ui.findAll({ type: 'Raster' })
      const header = await headerOf(ui)
      const roster = await rosterOf(ui)
      await ui.unmount()

      expect(svgs.map(one => one.props.alt)).toEqual([
        'manager: idle',
        'test-runner: working',
        'researcher: done',
        'debugger: failed',
        'architect: waiting',
        'reviewer: idle',
        'guest: idle',
      ])
      expect(svgs.map(one => [one.props.width, one.props.height])).toEqual(SLOTS.map(() => [96, 96]))
      expect(buttons.map(buttonKey)).toEqual(SLOTS.map(slot => `view-${slot}`))
      expect(buttons.map(buttonText)).toEqual(DESKS.map(([, label]) => label))
      expect(buttons.map(one => one.props.hotkey)).toEqual(['0', '1', '2', '3', '4', '5', '6'])
      expect(rasters).toHaveLength(0)
      expect(header).toBe('2 working · 3 done · ctx 40%')
      expect(roster).toBe(undefined)
    })
  }

  test(`on ${surface} each still desk paints its sprite, pixel for pixel, in one frame`, async ($, on) => {
    world(on)
    seedOffice(on, EVERY_LOOK)

    const ui = await mountPane($, surface)
    const svgs = await svgsOf(ui)
    await ui.unmount()

    expect(svgs).toHaveLength(7)
    for (const [at, slot] of SLOTS.entries()) {
      const look = LOOKS[slot]!
      if (look === 'working') continue
      const frames = framesOf(svgs[at].props.source)
      expect(frames.map(one => one.isResting)).toEqual([true])
      expect(frames[0]!.grid).toEqual(spritePixels(slot, look, 0))
      expect(svgs[at].props.source).not.toContain('animation')
    }
  })

  test(`on ${surface} each working desk holds its four frames, the first one showing without animation`, async ($, on) => {
    world(on)
    seedOffice(on, allWorking)

    const ui = await mountPane($, surface)
    const svgs = await svgsOf(ui)
    await ui.unmount()

    expect(svgs).toHaveLength(7)
    for (const [at, slot] of SLOTS.entries()) {
      const frames = framesOf(svgs[at].props.source)
      expect(frames.map(one => one.isResting)).toEqual([true, false, false, false])
      for (const frame of [0, 1, 2, 3] as const) {
        expect(frames[frame]!.grid).toEqual(spritePixels(slot, 'working', frame))
      }
    }
  })

  // Four frames of 500 ms in a 2 s loop: each frame shows for the first quarter
  // of its own loop and is hidden for the rest, and only for a person who did not
  // ask for reduced motion.
  test(`on ${surface} a working desk loops over 2 s, one frame showing for each 500 ms`, async ($, on) => {
    world(on)
    seedOffice(on, allWorking)

    const ui = await mountPane($, surface)
    const svgs = await svgsOf(ui)
    await ui.unmount()

    expect(svgs).toHaveLength(7)
    for (const one of svgs) {
      expect(loopOf(one.props.source)).toEqual({
        condition: 'prefers-reduced-motion:no-preference',
        durationMs: 2000,
        timing: 'step-end',
        count: 'infinite',
        opacityAt: [
          [0, 1],
          [25, 0],
          [100, 0],
        ],
      })
    }
  })

  // A frame shows for the first 500 ms of its own 2 s loop, so the frame on
  // screen at time t is the one whose loop, shifted by its delay, is there. The
  // terminal shows frame (tick + desk index) % 4.
  test(`on ${surface} the frames follow each other every 500 ms, each desk one frame ahead of the one before`, async ($, on) => {
    world(on)
    seedOffice(on, allWorking)

    const ui = await mountPane($, surface)
    const svgs = await svgsOf(ui)
    await ui.unmount()

    expect(svgs).toHaveLength(7)
    for (const [at, one] of svgs.entries()) {
      const delays = delaysOf(one.props.source)
      expect(delays).toHaveLength(4)
      expect(delays.every(delay => delay <= 0)).toBe(true)
      for (const tick of [0, 1, 2, 3, 4]) {
        const visible = delays.flatMap((delay, frame) =>
          (tick * 500 - delay) % 2000 < 500 ? [frame] : [],
        )
        expect(visible).toEqual([(tick + at) % 4])
      }
    }
  })

  test(`on ${surface} only a working desk is interactive, and every drawing fits the engine's limit`, async ($, on) => {
    world(on)
    seedOffice(on, EVERY_LOOK)

    const ui = await mountPane($, surface)
    const svgs = await svgsOf(ui)
    await ui.unmount()

    expect(svgs.map(one => one.props.isInteractive === true)).toEqual(
      SLOTS.map(slot => LOOKS[slot] === 'working'),
    )
    for (const one of svgs) expect(one.props.source.length).toBeLessThan(131072)
  })

  test(`on ${surface} each card says what its desk does, and an active one adds its meter and one task line`, async ($, on) => {
    world(on)
    seedOffice(on, EVERY_LOOK)

    const ui = await mountPane($, surface)
    const statuses: unknown[] = []
    const active: string[] = []
    for (const slot of SLOTS) {
      statuses.push(await statusOf(ui, slot))
      const meter = await meterOf(ui, slot)
      const task = await taskOf(ui, slot)
      expect(meter === undefined).toBe(task === undefined)
      if (task !== undefined) active.push(slot)
    }
    const meter = await meterOf(ui, 'test-runner')
    const task = await taskOf(ui, 'test-runner')
    const waitingTask = await taskOf(ui, 'architecture-planner')
    await ui.unmount()

    expect(statuses).toEqual([
      'idle',
      'Bash npm test',
      'done 12s',
      'error',
      'waiting',
      '3 · idle',
      'idle',
    ])
    expect(active).toEqual(['test-runner', 'architecture-planner'])
    expect(meter).toBe('haiku · 1s')
    expect(task).toEqual(['runs the suite'])
    expect(waitingTask).toEqual(['plans the change'])
  })

  test(`on ${surface} the cards share one width in a row that wraps, and each card line is cut, not folded`, async ($, on) => {
    world(on)
    seedOffice(on, EVERY_LOOK)

    const ui = await mountPane($, surface)
    const { row, cards } = await cardRowOf(ui)
    const texts = await ui.findAll({ type: 'Text' })
    const header = await headerOf(ui)
    await ui.unmount()

    expect(row.props.flexDirection).toBe('row')
    expect(row.props.flexWrap).toBe('wrap')
    expect(cards).toHaveLength(7)
    expect(cards[0].props.width).toBeGreaterThan(0)
    expect(new Set(cards.map(card => card.props.width)).size).toBe(1)
    const lines = texts.filter((one: any) => one.text !== header)
    // Seven status lines, and a meter and a task on each of the two active desks.
    expect(lines).toHaveLength(11)
    for (const line of lines) expect(line.props.wrap).toMatch(/^truncate/)
  })

  test(`on ${surface} a long status and a long task are left whole, for the app to cut`, async ($, on) => {
    world(on)
    const target = 'a-target-of-24-character'
    const label = 'a task label much longer than the sixteen columns of a terminal desk'
    seedOffice(on, {
      desks: { 'test-runner': { agentIds: ['a1'], tool: 'Bash', target, last: 'a1' } },
      deskOf: { a1: 'test-runner' },
      agents: { a1: { label } },
    })

    const ui = await mountPane($, surface)
    const status = await statusOf(ui, 'test-runner')
    const task = await taskOf(ui, 'test-runner')
    await ui.unmount()

    expect(status).toBe(`Bash ${target}`)
    expect(task).toEqual([label])
  })

  test(`on ${surface} a press opens the desk's transcript, and the manager goes back to the main conversation`, async ($, on) => {
    const { views } = world(on)
    await spawn($, 'crew:code-reviewer')

    const ui = await mountPane($, surface)
    expect((await buttonsOf(ui)).map(buttonKey)).toContain('view-code-reviewer')
    const pressed = await ui.press({ key: 'view-code-reviewer' })
    await ui.press({ key: 'view-manager' })
    await ui.unmount()

    expect(pressed).toEqual({ element: 'view-code-reviewer' })
    expect(views).toEqual([{ agentId: 'a1' }, {}])
  })

  test(`on ${surface} two seconds of a working desk blit nothing and ask for no redraw`, async ($, on) => {
    const { blits, invalidations, clock } = world(on, {
      captureInvalidate: true,
      agents: [agentInfo('a1', 'crew:test-runner', 'running')],
      usage: sessionUsage(41, 0),
    })
    await spawn($, 'crew:test-runner')
    const ui = await mountPane($, surface)
    const before = (await svgOf(ui, 'test-runner'))?.props.source

    await clock.advance(1500)
    const beforePoll = invalidations.length
    await clock.advance(500)
    await clock.settle()
    const after = (await svgOf(ui, 'test-runner'))?.props.source
    await ui.unmount()

    expect(before).toBeDefined()
    expect(after).toBe(before)
    expect(blits).toHaveLength(0)
    expect(beforePoll).toBe(0)
    expect(invalidations).toHaveLength(0)
  })

  // The same markup for the same look, or the app would restart the animation
  // each time another desk changes.
  test(`on ${surface} a desk that keeps working keeps its drawing while another desk changes`, async ($, on) => {
    const { clock } = world(on)
    await spawn($, 'crew:test-runner')
    const ui = await mountPane($, surface)
    const before = (await svgOf(ui, 'test-runner'))?.props.source

    await clock.advance(500)
    await spawn($, 'crew:code-reviewer')
    await useToolWith($, 'Bash', { command: 'npm test' }, 'a1')
    const reviewer = (await svgOf(ui, 'code-reviewer'))?.props.alt
    const after = (await svgOf(ui, 'test-runner'))?.props.source
    await ui.unmount()

    expect(reviewer).toBe('reviewer: working')
    expect(before).toBeDefined()
    expect(after).toBe(before)
  })

  test(`on ${surface} a mounted pane follows the manager from working to done`, async ($, on) => {
    world(on)
    const ui = await mountPane($, surface)
    const alt = async () => (await svgOf(ui, 'manager'))?.props.alt

    const idle = await alt()
    await startTurn($)
    const working = await alt()
    await finishTurn($, 'answer')
    const done = await alt()
    await ui.unmount()

    expect([idle, working, done]).toEqual(['manager: idle', 'manager: working', 'manager: done'])
  })

  test(`on ${surface} a stored office with an advisor desk draws the seven cards`, async ($, on) => {
    world(on)
    seedOffice(on, {
      desks: { advisor: { agentIds: ['x'] }, 'test-runner': { agentIds: [], count: 2 } },
      deskOf: { x: 'advisor' },
    })

    const ui = await mountPane($, surface)
    const alts = (await svgsOf(ui)).map(one => one.props.alt)
    await ui.unmount()

    expect(alts).toEqual(DESKS.map(([, label]) => `${label}: idle`))
  })
}
