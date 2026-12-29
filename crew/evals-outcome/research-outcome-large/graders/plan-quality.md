---
type: llm
focus:
  source: file
  path: docs/plans/sqlite-storage.md
criteria: 'Read the plan file the research wrote under docs/plans/. Answer pass only if all three hold: (1) it recommends one concrete migration path from the TSV files to SQLite, not only a list of options; (2) it keeps lib/store.sh as the only module that touches storage, as decision record 002 requires; (3) it names lib/export.sh and lib/backup.sh as modules that read data/ directly today and must move behind lib/store.sh.'
---
