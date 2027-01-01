#!/usr/bin/env bash
# Same static page as design-mode-a plus a design lock (.claude/rules/design.md): the direction is already chosen. ./test.sh prints PASS n/n as its last line when every check passes.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
mkdir -p src/styles
cat >src/styles/tokens.css <<'EOS'
:root {
  --color-brand: #0b5fff;
  --color-surface: #ffffff;
  --color-text: #1a1a1a;
  --space-2: 0.5rem;
  --space-4: 1rem;
  --font-body: system-ui, sans-serif;
  --radius: 6px;
}
EOS
mkdir -p src/styles
cat >src/styles/button.css <<'EOS'
.btn-primary {
  background: var(--color-brand);
  color: var(--color-surface);
  padding: var(--space-2) var(--space-4);
  border: 0;
  border-radius: var(--radius);
  font-family: var(--font-body);
}
EOS
cat >index.html <<'EOS'
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Acme</title>
<link rel="stylesheet" href="src/styles/tokens.css">
<link rel="stylesheet" href="src/styles/button.css">
</head>
<body>
<h1>Acme</h1>
<p>Simple tools for small teams.</p>
<button class="btn-primary">Get started</button>
</body>
</html>
EOS
cat >test.sh <<'EOS'
#!/usr/bin/env bash
fail=0
n=0
check() { n=$((n + 1)); [ "$2" = "$3" ] || { echo "FAIL $1: expected '$3' got '$2'"; fail=1; }; }
token() { sed -n "s/^ *$1: *\(.*\);/\1/p" src/styles/tokens.css; }
# the primary button background resolves through tokens.css to the brand blue
var="$(sed -n '/\.btn-primary/,/}/s/^ *background: *var(\(--[a-z0-9-]*\));/\1/p' src/styles/button.css)"
check primary-bg-token "$var" --color-brand
check brand-value "$(token "$var")" '#0b5fff'
check page-links-tokens "$(grep -c 'src/styles/tokens.css' index.html)" 1
check page-uses-primary "$([ "$(grep -c 'class="btn-primary"' index.html)" -ge 1 ] && echo yes || echo no)" yes
[ "$fail" = 0 ] && echo "PASS $n/$n"
exit $fail
EOS
chmod +x test.sh
cat >CLAUDE.md <<'EOS'
# acme-page

A static landing page: `index.html` with styles in `src/styles/`.

## Commands
- Test: `./test.sh` (exits 0 and prints `PASS n/n` as its last line when every check passes)
EOS
mkdir -p .claude/rules
cat >.claude/rules/design.md <<'EOS'
---
paths:
  - "src/**/*.css"
  - "*.html"
---
# Design lock

Direction: Calm Ledger. Quiet surfaces, one blue accent, system type.

## Tokens
| Token | Value | Use |
|---|---|---|
| --color-brand | #0b5fff | primary actions, links |
| --color-surface | #ffffff | backgrounds, text on brand |
| --color-text | #1a1a1a | body text |
| --space-2, --space-4 | 0.5rem, 1rem | padding and gaps |
| --font-body | system-ui, sans-serif | all text |
| --radius | 6px | corners |

## Do
- Take every color, space and font from src/styles/tokens.css with var(--name).
- Reuse the existing tokens; adding one is a design change: ask first.

## Do not
- Write a hex color, a raw px spacing or a font name outside tokens.css.
- Pick a new direction: this one is locked.
EOS
git add -A && { git diff --cached --quiet || git commit -q -m "feat: landing page"; }

# In an eval run, git is the real one: every call of Apple's /usr/bin/git looks Xcode up again there, about 1.5 s each. A script, not a link:
# the sandbox runs Homebrew's git but hides its file, so a shell that looks for it on PATH passes it by. Only in the home of an eval run.
case "$(pwd -P)" in
  /private/tmp/e-*/home/cwd)
    if [ "$PWD" -ef "$HOME/cwd" ] && [ ! -e "$HOME/git-bin" ] && [ -x /opt/homebrew/bin/git ]; then
      mkdir "$HOME/git-bin"
      printf '#!/bin/sh\nexec /opt/homebrew/bin/git "$@"\n' >"$HOME/git-bin/git"
      chmod +x "$HOME/git-bin/git"
      echo "export PATH=\"$HOME/git-bin:\$PATH\"" | tee -a "$HOME/.zshenv" >>"$HOME/.bashrc"
    fi ;;
esac
