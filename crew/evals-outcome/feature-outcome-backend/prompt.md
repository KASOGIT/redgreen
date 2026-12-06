---
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Skill, Agent, Read, Glob, Grep, Write, Edit, Bash]
---

Invoke the crew:feature skill with the Skill tool, then follow it for this requirement: Add a POST /items route to api/items.sh that appends the request body (the item name) as a line to db/items.txt and answers 201. End with the final test run's PASS line.
