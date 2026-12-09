---
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Skill, Agent, Read, Glob, Grep, Write, Edit, Bash]
---

Invoke the crew:research skill with the Skill tool on this subject: how should this inventory tool move its storage from the TSV files under data/ to SQLite. This is a single round and there is no user available to answer questions: choose sensible defaults, and end after writing the plan file `docs/plans/sqlite-storage.md`. Do not change any code.
