---
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Skill, Agent, Read, Glob, Grep, Write, Edit, Bash]
---

Invoke the crew:feature skill with the Skill tool, then follow it for this requirement: Add a slug_count helper to slug.sh that prints the number of hyphen-separated words in a slug. A correction from the review of the last helper: in this repo every helper prints 0, never an empty line, when its input is empty. That holds for every helper we add from now on.
