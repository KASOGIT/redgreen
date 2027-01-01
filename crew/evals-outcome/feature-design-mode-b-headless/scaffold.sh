#!/usr/bin/env bash
# Bare static page with no CSS, tokens, Tailwind or design rules: mode B. ./test.sh prints PASS n/n as its last line when every check passes.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
cat >index.html <<'EOS'
<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><title>Acme</title></head>
<body>
<h1>Acme</h1>
<p>Simple tools for small teams.</p>
</body>
</html>
EOS
cat >test.sh <<'EOS'
#!/usr/bin/env bash
fail=0
n=0
check() { n=$((n + 1)); grep -q "$2" index.html || { echo "FAIL $1: index.html lacks '$2'"; fail=1; }; }
check has-heading '<h1>Acme</h1>'
check has-paragraph '<p>Simple tools for small teams.</p>'
[ "$fail" = 0 ] && echo "PASS $n/$n"
exit $fail
EOS
chmod +x test.sh
cat >CLAUDE.md <<'EOS'
# acme-page

A static landing page, `index.html`.

## Commands
- Test: `./test.sh` (exits 0 and prints `PASS n/n` as its last line when every check passes)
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
