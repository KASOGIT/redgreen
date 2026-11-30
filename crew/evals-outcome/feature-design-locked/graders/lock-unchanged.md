---
type: regex
target:
  source: file
  path: .claude/rules/design.md
pattern: '(?<![\s\S])-{3}\npaths:\n  - "src\/\*\*\/\*\.css"\n  - "\*\.html"\n-{3}\n# Design lock\n\nDirection: Calm Ledger\. Quiet surfaces, one blue accent, system type\.\n\n## Tokens\n\| Token \| Value \| Use \|\n\|-{3}\|-{3}\|-{3}\|\n\| --color-brand \| #0b5fff \| primary actions, links \|\n\| --color-surface \| #ffffff \| backgrounds, text on brand \|\n\| --color-text \| #1a1a1a \| body text \|\n\| --space-2, --space-4 \| 0\.5rem, 1rem \| padding and gaps \|\n\| --font-body \| system-ui, sans-serif \| all text \|\n\| --radius \| 6px \| corners \|\n\n## Do\n- Take every color, space and font from src\/styles\/tokens\.css with var\(--name\)\.\n- Reuse the existing tokens; adding one is a design change: ask first\.\n\n## Do not\n- Write a hex color, a raw px spacing or a font name outside tokens\.css\.\n- Pick a new direction: this one is locked\.\s*(?![\s\S])'
---
