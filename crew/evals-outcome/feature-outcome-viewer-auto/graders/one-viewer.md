---
type: tool_used
tool: Bash
input_match: '"command":\s*"(?:[^"\\]|\\.)*?hunk diff (?:\\")?(?:\$\(git merge-base (?:main HEAD|HEAD main)[^)]*\)|[0-9a-f]{7,40}\b|\$\{?\w+\}?)(?:\\")? (?:[^"\\|;&]|\\.)*--web'
min: 1
max: 1
---
