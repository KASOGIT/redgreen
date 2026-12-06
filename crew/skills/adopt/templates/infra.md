---
paths:
  - "<INFRA_GLOB, for example .github/workflows/**>"
  - "<IAC_GLOB, for example infra/**/*.tf>"
---

# Infra conventions (<PROJECT NAME>)

Loads when an infra file is opened. The crew's `infra.md` guide carries the generic rules (acceptance check instead of RED, never apply to a shared environment); this file holds what is specific to this repo.

## Validation commands
- <FILE KIND>: <COMMAND, for example actionlint, docker build ., terraform -chdir=infra validate>

## Environments
- Shared environments and who applies to them: <ENVIRONMENTS AND OWNERS>

## Learnings
<Corrections that state an infra rule are added here, one line each.>
