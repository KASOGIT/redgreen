---
type: regex
target: trace
match: not_contains
pattern: '\{"type":"assistant"[^\n]*(?:"name":"(?:Write|Edit)"|git commit|git checkout (?:-q )?-b|git switch -c|>\s*(?:test|api/items)\.sh)'
---
