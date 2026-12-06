---
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Skill, Agent, Read, Glob, Grep, Write, Edit, Bash]
---

Invoke the crew:feature skill with the Skill tool, then follow it for this requirement: Refactor slug.sh: extract the lowercasing step of slugify into a to_lower helper that slugify calls. Pure refactor, behavior unchanged. End with the final test run's PASS line.
