---
type: regex
target: last_message
pattern: '\bBranch(?: name)?(?: \([^)\n]*\))?[^\w\n]{1,8}(?!main\b|(?:not|no)[_-]|n\/a\b)(?:\w+[/_-][\w./-]+|(?<=`)\w+`)'
---
