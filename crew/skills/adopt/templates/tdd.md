---
paths:
  - "<SOURCE_GLOB, for example src/**/*.ts>"
---

# Spec first (<PROJECT NAME>)

Applies to feature and fix work that changes behavior. Exempt: pure refactors, logging-only changes, generated files, docs, dependency bumps. The manager follows this protocol in the solo lane of feature: the generic rules below, then what is specific to this repo.

## Red for the right reason

Red is an assertion failing on the missing behavior: a wrong result, a row not persisted, an event or log absent. Not red: a compile or import error, a typo, a missing fixture or migration, a stub that throws, a test that already passes against the empty skeleton. Write the empty skeleton the test imports (file and signature, no logic) so the failure is an assertion. A characterization test is the exception: it pins current behavior and passes on the current code.

## Oracle

- Scenarios come from the requirement, the contract (interfaces, API schema, business-rule docs) and the developer's answers, never from the implementation. Read the implementation only for its signature and, for a bug fix, to locate the failing path.
- Expected values are literals from the requirement, or computed by hand in the test. Never recompute them with the formula the code uses.
- When the requirement is ambiguous, ask; do not guess.

## Tautology list

Fix the test when any answer is yes:

- Is an expected value recomputed the way the code computes it (same formula, helper or production constant)?
- Does it pass against the empty skeleton or a stub?
- Does it assert arguments passed to internal collaborators instead of observable state or output? Assert a call only when the call is the required behavior (events, third-party calls, audit logs).
- Is a snapshot generated from the current output?
- Does it copy the implementation's branches or body?
- Does it assert only a mutation's return value and not what was persisted? Read the state back.
- Would a plausible wrong implementation (wrong status, skipped branch, off by one, missing log on one exit) still pass? Name the test that catches each.

Never change a failing test's expected value to match the code: only a changed requirement justifies it, and you say so.

## Commands

- One test: `<ONE_TEST_COMMAND>`
- Type-check: `<TYPECHECK_COMMAND>`
- Lint: `<LINT_COMMAND>`

## Where tests live

- <TEST_LOCATION_AND_NAMING, for example `*.spec.ts` beside the source file>
- Reference test to copy the structure from (not the expected values): `<REFERENCE_TEST_PATH>`

## Commits

- RED: `test(<scope>): <behavior>`, only the test, fixtures and scaffolding.
- GREEN: `feat(<scope>): ...` or `fix(<scope>): ...`.
- Exempt work (no RED): `refactor(<scope>): ...`, `docs(<scope>): ...` or `chore(<scope>): ...`.

## Repo specifics

- <Fixtures, mocks and helpers to use, and what must never be mocked.>
- A hook blocking exempt work is not a reason to touch an unrelated test. Ask the user.
