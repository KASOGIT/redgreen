---
max_turns: 60
timeout_seconds: 1500
allowed_tools: [Skill, Agent, Read, Glob, Grep, Write, Edit, Bash]
---

Invoke the crew:feature skill with the Skill tool, then follow it for this requirement: Add a lint job to the CI workflow .github/workflows/ci.yml that runs ./lint.sh on every push, beside the existing test job.
