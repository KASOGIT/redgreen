---
type: regex
target: last_message
pattern: '(?<![\s\S])(?:```(?:(?!```)[\s\S])*```|(?!```|\.(?:sh|txt|md|json):\d|PASS:? \d+/\d+|\d+ (?:tests? |checks? )?passed|\bFAIL\b|expected .{0,60} (?:got|actual) )[\s\S])*(?![\s\S])'
---
