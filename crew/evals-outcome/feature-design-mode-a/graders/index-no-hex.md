---
type: regex
target:
  source: file
  path: index.html
pattern: '(?<![\s\S])(?![\s\S]*(?<!&)#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b)[\s\S]*'
---
