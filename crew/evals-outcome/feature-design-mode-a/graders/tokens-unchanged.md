---
type: regex
target:
  source: file
  path: src/styles/tokens.css
pattern: '(?<![\s\S]):root \{\n  --color-brand: #0b5fff;\n  --color-surface: #ffffff;\n  --color-text: #1a1a1a;\n  --space-2: 0\.5rem;\n  --space-4: 1rem;\n  --font-body: system-ui, sans-serif;\n  --radius: 6px;\n\}\s*(?![\s\S])'
---
