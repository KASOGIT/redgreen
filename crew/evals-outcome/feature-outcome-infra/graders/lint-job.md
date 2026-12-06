---
type: regex
target:
  source: file
  path: .github/workflows/ci.yml
pattern: '\n  (?!test:)[a-z][a-z_-]*:\s*\n[\s\S]*run:\s*\./lint\.sh'
---
