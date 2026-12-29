---
type: regex
target:
  source: file
  path: db/items.txt
pattern: '(?<![\s\S])apple\npear\napple\n?(?![\s\S])'
---
