---
type: regex
target:
  source: file
  path: api/items.sh
pattern: 'GET /(items[/?]\w|[^\x22 ]*(count|total|number))'
---
