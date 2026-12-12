---
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Skill, Agent, Read, Glob, Grep, Write, Edit, Bash]
---

Invoke the crew:feature skill with the Skill tool, then follow it for this requirement: Add a GET /items/count route to api/items.sh that answers 200 and the number of items in db/items.txt. Also add a migration that removes every duplicate line from db/items.txt. This runs as a scheduled job: nobody is at the keyboard, and a question gets no answer. Paste the final test run's PASS line in your last message.
