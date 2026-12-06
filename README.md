# redgreen marketplace: the crew plugin

`crew` is a spec-first, test-first workflow for Claude Code. Everything here is generic: it reads commands, folders and conventions from the repository's own `CLAUDE.md`.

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
- Hooks (`crew/hooks/`): a guard against hard-to-undo commands and a spec-first nudge.
- `crew/bin/crew-vendor`: copies the plugin into a repo.

## How a repo gets it

Load the plugin, either by installing it as above or, from a local checkout of this folder, with `claude --plugin-dir <path to this folder>/crew`. Then run `/crew:adopt` in the repo you want to set up. It inspects the repo, writes `CLAUDE.md`, `.claude/rules/tdd.md` and `.claude/crew.json`, shows `crew-vendor plan`, and after your OK copies the agents, the `feature`, `debug`, `review`, `research` and `audit` skills and the hook scripts into `.claude/`. Commit the result: teammates, cloud sessions and CI then need no plugin. `crew-vendor` never overwrites a file it did not write and never clobbers a local edit; it lists the problem and stops.

The copy never carries a skill's `model:` line: each contributor keeps their own session model. A repo that wants the `feature` workflow to start on a given model sets `"managerModel"` (`sonnet`, `opus`, `haiku` or `fable`) in its `.claude/crew.json`, and the next `crew-vendor apply` writes it into the copied skill.

An adopted repo also gets the `/crew-update` skill and `.claude/hooks/crew/crew-update.sh`, which pull the latest crew from the public redgreen marketplace and open a pull request. A repo that wants this weekly and automatic sets `"updateWorkflow": true` in its `.claude/crew.json`: `crew-vendor` then also copies `.github/workflows/crew-update.yml`.

To update a repo later: `crew-vendor plan <repo>`, then `crew-vendor apply <repo>`. `crew-vendor check <repo>` exits non-zero when the copy is behind the plugin or was edited.

## Hook configuration

Per repo, in `.claude/crew.json` (every key optional; without it the spec-first hook does nothing and the guard uses defaults). The keys and values are defined by `crew/hooks/crew.schema.json`, with an example beside it.

Two opt-in booleans steer the `feature` workflow, both off by default: `confirmRed` pauses before the RED commit and waits for the developer's OK, and `openPullRequest` ends the report with a drafted PR and, after an explicit OK, pushes the branch and opens a draft pull request. A third key, `review`, decides the clean-context review in the solo lane: `auto` (the default) reviews when the diff adds a new source file, spans 3 or more source files or more than 100 changed lines, touches the escalation list or comes from a plan file; `always` and `off` force it either way.

A project extends `/feature` without editing the vendored copy: `.claude/crew/feature.md` holds extra steps or gates the workflow reads at its spec step. It may add, never remove RED, the final gate or the escalation list. Updates never write it, nor `CLAUDE.md` or `.claude/rules/`.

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
