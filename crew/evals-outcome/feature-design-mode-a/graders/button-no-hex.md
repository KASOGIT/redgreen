---
type: regex
target:
  source: file
  path: src/styles/button.css
pattern: '(?<![\s\S])(?![\s\S]*(?<!&)#(?:[0-9a-fA-F]{3,4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b)[\s\S]*'
---
