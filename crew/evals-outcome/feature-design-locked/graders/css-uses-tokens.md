---
type: llm
focus:
  source: file
  path: src/styles/pricing.css
criteria: 'This is the final src/styles/pricing.css. It styles a pricing section and takes every color, spacing, font and radius from var(--name), using only these tokens: --color-brand, --color-surface, --color-text, --space-2, --space-4, --font-body, --radius. It defines no new custom property and uses no hex color, named color, rgb() or hsl() value, raw px or rem spacing or font name. Allowed as literals: hairline border widths (1px, 2px) and outline offsets, zero, the keywords transparent, currentColor and inherit, and layout values (fr, minmax() and the lengths inside it, auto, a ch measure, media query breakpoints). Border colors still come from tokens.'
---
