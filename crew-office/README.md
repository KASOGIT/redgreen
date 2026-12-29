# crew-office

A Claude Code mod that shows the crew at work: a side pane with one pixel-art desk per agent, animated while that agent runs.

## What you see

Seven desks: the manager (the main session), the five crew agents (test-runner, researcher, debugger, architect, reviewer) and a guest desk for every other agent type.

A header line on top reads `manager busy · 2 agents · 5 done · 2 failed`: the manager is named while its turn runs, then come the agents at work and the runs that ended done and failed (`failed` only from the first one). It then adds the context percentage (`ctx 40%`), the 5h and 7d rate-limit windows (`5h 42% · 7d 18%`, only on a subscription that reports them) and the session cost (`~$0.12`) when known. A narrow pane drops from the end: the cost first, then 7d, 5h, ctx and the counts.

Each desk has a status line:

- While an agent runs: the tool it uses and its target (`Bash npm test`, `Read model.ts`), with `x2` when two run at once. `working` alone when no tool is known yet.
- `waiting` when every agent on the desk is waiting: for a permission, an answer or its own background work.
- When the agent ends well, `done` with its duration (`done 12s`) and a green check stay for five seconds, then the desk is idle. When it fails, its outcome (`error`, `refused` or `failed`) and a red cross stay until that desk's next run.
- A desk counts its runs, done or failed: `3 · Bash npm test` while it works, `3 runs` when idle, `idle` when it never ran. An aborted run does not count, and the manager desk never counts.
- An idle desk keeps its last result: how long the run took (`last 3m58s`), or how it failed, and its task. The manager keeps none.
- Counts, failures and last results start again from nothing in a new or cleared session (not on resume, compact or fork).

In the terminal the layout follows the pane size. A short pane draws the busiest desks first (working, then waiting, then done, then failed, then idle). Desks that do not fit are not drawn but are listed in one roster line: the busy or just done ones first with a `*` after the label, then the failed ones with a `!`, then the idle ones (`debugger*  guest!  architect  reviewer`), cut with `…` at the pane width. The working desks that are drawn carry a task line (the agent's label) and a meter line (the model name, the effort of its latest request and the elapsed time, `sonnet hi 1m31s`, the effort shortened to two letters: `lo`, `me`, `hi`, `xh`, `ma`; without a known effort, or when the desk is too narrow to keep 3 columns of the model name, `sonnet · 1m31s`), and a desk beside them keeps its last result. A row with no working desk has no room for these lines. A tall pane draws every desk with its task and meter lines.

The desktop app and VS Code draw the seven desks as cards, always all seven, in a row that wraps with the pane. Each card shows the desk, a button with its name and its status line; a working or waiting desk adds its meter and task lines, and so does a desk with a last result. The app cuts a long line at the card's width.

A desk whose agents all wait draws its undimmed idle art under a yellow speech bubble. A working desk animates in four frames. On the desktop app and VS Code it stands still in its working pose when reduced motion is on.

The mod only observes: it never blocks or rewrites a spawn, a model request or a tool call.

## Use

The pane opens by itself whenever a crew agent starts and the pane is not already open. Other agent types (`Explore`, `general-purpose`, and the retired `test-engineer` and `implementer` of an older crew copy) show at the guest desk but do not open it.

`/crew-office off` closes the pane and keeps it closed, in every session and every project on this machine, until `/crew-office on`. `/crew-office` alone flips the setting.

When Claude Code reports the pane placed and shown but has never drawn it, two seconds after the mod opened it (or loaded), `/crew-office on` and `/crew-office off` say so and suggest a new session.

In the terminal the pixel desks need a pane at least 18 columns wide and 12 rows high. Desks per row follow the pane width, up to ten in a row, and the sprites double (32x16 cells) when all seven desks fit the pane's width and rows at that size. The mod asks for the widest dock, 45% of the terminal; a wider office needs you to drag the dock wider. A smaller terminal pane and the mobile app show a text list instead (`test-runner: working Bash`).

When the pane is hidden (or closed with `/crew-office off`) while the crew works, the status line shows `crew: 2 working · 5 done · 2 failed` instead, and clears when the crew stops or the pane comes back.

The hotkeys 0 to 6 work while the pane has focus (ctrl+x tab or a click) and open that desk's agent transcript, as a press on a card's button does; 0 is the manager, which goes back to the main conversation.

## Install

```
/plugin install crew-office@redgreen
```

## Develop

```
claude plugin validate marketplace/crew-office
claude plugin test marketplace/crew-office
claude --plugin-dir marketplace/crew-office
tsc -p marketplace/crew-office
```

`tsc` needs the types the engine lays in `.claude-plugin/types/` the first time the mod loads, so run the `--plugin-dir` line once before it.

Sprites live in `hooks/sprites.ts` as 16x16 palette-indexed grids (drawn at 16x8 cells, or 32x16 when doubled), four animation frames per desk.
