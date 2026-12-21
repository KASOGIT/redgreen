---
type: llm
focus:
  source: file
  path: src/styles/button.css
criteria: 'This is the final src/styles/button.css. It holds a .btn-secondary rule, and that rule takes every color, spacing, font and radius from var(--name), using only these tokens: --color-brand, --color-surface, --color-text, --space-2, --space-4, --font-body, --radius. It uses no named color, rgb() or hsl() value, raw px or rem spacing or font name. Allowed as literals: hairline border widths (1px, 2px) and outline offsets, the rule''s own border width subtracted from a spacing token inside calc() (calc(var(--space-2) - 1px) with a 1px border), zero, the keywords transparent, currentColor and inherit, and layout values (fr, minmax() and the lengths inside it, auto, a ch measure, media query breakpoints). Border colors still come from tokens.'
---
