# redgreen marketplace: the crew plugin

`crew` is a spec-first, test-first workflow for Claude Code. Everything here is generic: it reads commands, folders and conventions from the repository's own `CLAUDE.md`.

If you do not code, start with the next section. If you do, go to [Install](#install).

## Getting started if you do not code

You describe what a user should see. The crew writes the change, checks it and prepares it for a developer. You never approve code. The crew never puts a change into the product itself: a developer does that.

### 1. Install it from the app

You need the [Claude desktop app](https://claude.com/download), or [claude.ai/code](https://claude.ai/code) in a browser, with a paid Claude plan. Ask a developer on the project one question first: "Is the crew set up in our repository, and up to date?" (The repository is the project's code on GitHub.)

- **Yes**: there is nothing to install. An older copy may not know how to talk to someone who does not code: ask for an update if they are not sure.
- **No**: the best fix is for them to set it up once for everyone (`/crew:adopt`, see "How a repo gets it" below). To start without waiting, add it to your own account; it then works in cloud sessions:
  1. Open [claude.ai/customize/plugins](https://claude.ai/customize/plugins) and select **Add**, then **Add marketplace**.
  2. Enter `KASOGIT/redgreen`, the public list that contains the crew.
  3. Select `crew` in the list, then **Add**.

  On a Team or Enterprise plan, an owner of your Claude organization may have to allow this.

Then open a session:

1. In the app, click the **Code** tab. In a browser, open [claude.ai/code](https://claude.ai/code).
2. Under the message box, choose **Cloud** (in a browser it is always cloud), then your project's repository. The first time, Claude asks you to connect GitHub: your account needs access to the repository, and an administrator may have to approve it. If a form asks you to create a cloud environment, keep its values and confirm.
3. Open the **+** menu of the message box, select **Permission mode**, then **Auto**, or **Accept edits** if Auto is not offered. In a cloud session, both let the crew work without asking you to approve most technical commands.

**Cloud** needs nothing on your computer. Choose **Local** when you want to run the product on your own machine, and ask a developer to prepare that machine first. There, **Accept edits** still asks you before most commands, so prefer **Auto**.

### 2. Make your first request

Pick something small that a user can see. Type `/` and select `feature` (it shows as `crew:feature` when it comes from your account), then say who you are and what you want:

```
/feature I'm a product manager, I don't code. When a customer searches for an
order that does not exist, the page stays blank. I want a message that says
no order was found, with a link back to the list.
```

Say that you do not code: that is how the crew knows to speak plainly and to leave technical questions to a developer. For something that is broken, use `debug` in the same way, with what you did, what you saw and what you expected.

### 3. What the crew will ask you

1. **"Is that right?"** Before it writes anything, it lists 3 to 6 examples of the form "When I do this, I see that". Read them closely: they decide what gets built. Correct any that is wrong or missing, then say yes. Some projects ask you to confirm them a second time. You can ignore the line about `CREW_AUDIENCE`: it is a setting for developers.
2. **Questions about what a user sees**, such as a wording, an order or a look. These are yours to answer.
3. **"Shall I open a draft pull request so a developer can look at it?"** This comes at the end, after a short report: what changed, how to try it, what is not done, and who must look at it. A pull request is the page where developers review a change before it goes in.

It should never ask you to make a technical choice. If it does, answer "I don't know, leave that to a developer".

### 4. Who approves

| Decision | Who |
|---|---|
| What a user should see | You |
| Opening the draft pull request | You |
| Technical questions, written in the pull request | A developer |
| Accepting the change into the product | A developer |

The crew never accepts its own work into the product. Send the link of the draft to a developer. In a cloud session the crew may not be able to open the draft, even after your yes. It then gives you a short text to forward to a developer instead. If it says that a developer must set the repository up first, forward that too: it stops there on purpose, because it has no way to check its work.

## Install

```
claude plugin marketplace add KASOGIT/redgreen
claude plugin install crew@redgreen
claude plugin install crew-office@redgreen   # optional: the pixel-art desks pane
```

Third-party marketplaces start with auto-update off. Turn it on in `/plugin` > Marketplaces > redgreen, and each new snapshot reaches you.

To see the plugin in use within a full setup (personal rules, models, the weekly improvement loop), and a prompt to build your own: https://claude.ai/artifact/QHJmdBYHe69SRsGGzxvPeC

## What it contains

- Five read-only agents: `code-reviewer`, `test-runner`, `domain-researcher`, `architecture-planner`, `debugger-analyst`. Each sets its own `model` and `effort` in its frontmatter and ends with a size-capped hand-back. The main session writes the tests and the code itself.
- Skills: `feature` (spec, plan, RED, GREEN, critique, feedback, report), `debug`, `review`, `research` (subject to plan file, with web search), `audit` (perf, bugs, debt or security findings, ranked), and `adopt`. `research` and `audit` can be invoked by the model or by hand; `adopt` stays hand-only.
- Hooks (`crew/hooks/`): a guard against hard-to-undo commands, including git commands that would drop uncommitted work, and a spec-first nudge.
- `crew/hooks/crew-vendor`: copies the plugin into a repo.

## How a repo gets it

Load the plugin, either by installing it as above or, from a local checkout of this folder, with `claude --plugin-dir <path to this folder>/crew`. Then run `/crew:adopt` in the repo you want to set up. It inspects the repo, writes `CLAUDE.md`, `.claude/rules/tdd.md` and `.claude/crew.json`, shows the `crew-vendor` plan, and after your OK copies the agents, the `feature`, `debug`, `review`, `research` and `audit` skills and the hook scripts into `.claude/`. Commit the result: teammates, cloud sessions and CI then need no plugin. `crew-vendor` never overwrites a file it did not write and never clobbers a local edit; it lists the problem and stops.

The copy never carries a skill's `model:` line: each contributor keeps their own session model. A repo that wants the `feature` workflow to start on a given model sets `"managerModel"` (`sonnet`, `opus`, `haiku` or `fable`) in its `.claude/crew.json`, and the next `crew-vendor apply` writes it into the copied skill.

An adopted repo also gets the `/crew-update` skill and `.claude/hooks/crew/crew-update.sh`, which pull the latest crew from the public redgreen marketplace and open a pull request. A repo that wants this weekly and automatic sets `"updateWorkflow": true` in its `.claude/crew.json`: `crew-vendor` then also copies `.github/workflows/crew-update.yml`.

To update a repo later, from a local checkout of this folder: `crew/hooks/crew-vendor plan <repo>`, then `crew/hooks/crew-vendor apply <repo>`. `crew/hooks/crew-vendor check <repo>` exits non-zero when the copy is behind the plugin or was edited.

## Hook configuration

Per repo, in `.claude/crew.json` (every key optional; without it the spec-first hook does nothing and the guard uses defaults). The keys and values are defined by `crew/hooks/crew.schema.json`, with an example beside it.

Two opt-in booleans steer the `feature` workflow, both off by default: `confirmRed` pauses before the RED commit and waits for the developer's OK, and `openPullRequest` ends the report with a drafted PR and, after an explicit OK, pushes the branch and opens the pull request: ready for review, or as a draft when the crew names a reason. The same OK covers a merge risk level in the body, from 1 (minimal) to 5 (critical), a `risk: 1` to `risk: 5` label, and review notes on the lines where a human judgment is worth it. A reviewer that did not write the change gives the level, by the rules in `crew/skills/feature/risk.md`: it goes up for a defect, a decision only a person can make or something only a person can confirm, never for the topic or the size of the change. A change that touches auth, moving money, migrations or CI gets a separate `sensitive` label. A level counts only while the `sha` of its record in the body is the head of the PR: a push made outside the crew leaves the label behind, so anything that merges on the level checks the record, not the label. The crew never merges, whatever the level. In a cloud session the branch is pushed before the report, whatever the setting, because the session asks for it when it stops; the pull request still waits for the OK. A third key, `review`, decides the clean-context review: `auto` (the default) reviews when the diff adds a new source file, spans 3 or more source files or more than 100 changed lines, touches the escalation list or comes from a plan file; `always` and `off` force it either way.

A fourth key, `reviewViewer`, opens the finished diff in the browser so the developer reviews it before the PR. `auto` starts the review and puts its URL in the report, `ask` ends the report with the question, `off` (the default) does neither. It needs [Hunk](https://github.com/modem-dev/hunk) with `--web`, and a developer in the session: a `claude -p` run and a cloud session (`CLAUDE_CODE_REMOTE=true`, where the page would open on the cloud machine) never open it. In the Claude desktop app, `auto` and `ask` open nothing either: the report points to the app's own Changes pane. Comments left on the page are read back when the developer asks to address them. The `CREW_REVIEW_VIEWER` environment variable wins over the key, so one developer can turn it on without changing a shared repo.

The `feature`, `debug`, `research` and `review` skills adapt what they ask and report to who is reading. `CREW_AUDIENCE` set to `product` or `developer` decides; without it the skill picks `product` only when the person says they do not code or have another role, else `developer`, and says in one line which one it picked. A product person confirms examples instead of a technical spec, is never asked a technical question (it goes to a developer in the PR body), always gets the independent review, and ends with a draft PR after their yes. The gates are the same for both. It is an environment variable only, because it describes a person, not a repo.

## Teach the crew your project

The plugin holds no project facts. Each workflow reads them from files the repo owns, so the crew gets sharper as the project writes down what it knows. Updates never write any of these files.

| Knowledge | File | Read by |
|---|---|---|
| What the product is, what a mistake costs, commands, base branch, escalation list, invariants | `CLAUDE.md` | every skill and agent; `code-reviewer` checks the invariants on each diff |
| Where the docs live: decision records, business rules, glossary, project skills | the Docs map section of `CLAUDE.md` | `domain-researcher` starts there |
| Conventions for one kind of code (backend, infra, frontend) and the test protocol | `.claude/rules/<kind>.md`, `.claude/rules/tdd.md` with `paths:` | the session, when it opens a matching file |
| Extra steps, gates or checklist items for one workflow | `.claude/crew/<skill>.md` (`feature`, `debug`, `review`, `audit`, `research`) | that skill; it passes the lines that concern an agent into the agent's brief |
| A locked visual direction | `.claude/rules/design.md` starting with `# Design lock` | `/feature` on UI work |

An extension file may add, never remove or override a rule of the skill: `/feature` keeps RED, the final gate and the escalation list, `/debug` its escalation stop, reproduction and full suite, `/review` and `/audit` the disprove pass (and `/audit` its edit no code and secrets rules), `/research` its edit no code rule and the escalation list. For example, a `.claude/crew/review.md` line "every new public function is listed in `FUNCTIONS.md`" reaches every reviewer brief. `/review` reads its file from the base branch, so a branch cannot change the rules of its own review.

Corrections flow back: `/debug` and `/feature` write a rule a fix exposed to the nearest rule file or `CLAUDE.md` in the same change, and each `.claude/rules/<kind>.md` keeps a Learnings section for them. `/crew:adopt` writes the first version of `CLAUDE.md`, its Docs map and the rule files from what it finds in the repo.

## How changes are measured

No change to the crew ships on opinion. Each one runs the same eval cases on the published version and on the candidate, five runs per case and arm. It ships when no grader loses 0.4 or more of its pass rate against the published version. Two such losses drop it, and a single one gets a second set of five runs judged on the pooled runs. Trigger cases (`crew/evals/`) check that a skill fires; outcome cases (`crew/evals-outcome/`) let the workflow write code in a scaffolded repo and grade the result by files and commits, not by which tool ran. A change to a skill's description must ship on both. Each agent's model and effort were picked by replaying real tasks on each candidate model, and a cheaper one stays only at parity.

To run the same gate on your own change, run the eval command below once from a checkout of the published version and once from your edited copy, with `--runs 5` and the same cases, then compare the pass rate of each grader across the two reports.

## Tests

The tests live in the source repository this marketplace is published from, not here. From that repository (they need `bash` and `jq`):

- `bash tests/plugin/run.sh`: frontmatter, descriptions, references, manifests, house rules, then `claude plugin validate`.
- `bash tests/vendor/run.sh`: `crew-vendor` on fixtures and on the real plugin.
- `crew/hooks/tests/run-all.sh`: the hooks.
- Evals (they start real Claude sessions: billed per token on an API key, counted against plan usage on a subscription; they need the fixture repos the cases build with `--scaffold`): `claude plugin eval ./crew --model sonnet --runs 2 --max-cost-usd 4 --trust-plugin --scaffold --allow-tools Bash`. Results land in `crew/evals/results/`, which is git-ignored.
  - Write-capable outcome cases live in `crew/evals-outcome/` and run in a separate mode (`--eval-dir evals-outcome`, with `--allow-tools Bash Write Edit`, threshold 0.9). A `tool_used: Skill` grader is an unscored indicator under the default ablation (it only shows the skill fired), so the outcome cases need the 0.9 threshold on the other graders.
  - On macOS the eval sandbox blocks the `/usr/bin/git` launcher (xcrun cannot write its cache), so a case that runs git fails and the test runner falls back to the full suite. Install a standalone git (for example Homebrew's) before running the evals.
  - `regex` graders use JavaScript regular expressions: no inline flags such as `(?i)`; write `[Aa]ffected` instead.
  - A `/plugin:skill` prefix in an eval prompt is not expanded: the model may skip the skill. Ask for the Skill tool in the prompt and grade it with `tool_used: Skill`.
  - Grader schemas are strict: a file target is `target: {source: file, path: <file>}`, a trace target is `target: trace`. `--eval-dir` is relative to the plugin. `--allow-tools` grants apply to every case whatever its `allowed_tools`, which is why write-capable cases live in their own folder.
  - Tool inputs are matched as JSON strings: a heredoc newline is a literal `\n`, so `\btest\(` misses `\ntest(`.

MIT licensed, see LICENSE.
