#!/usr/bin/env bash
# Tiny dependency-free repo on main with a one-line CLI, a CLAUDE.md that names the test command and no docs/plans folder.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
git checkout -q -f main 2>/dev/null || true
cat >cli.sh <<'EOS'
#!/usr/bin/env bash
echo "hello ${1:-world}"
EOS
chmod +x cli.sh
cat >test.sh <<'EOS'
#!/usr/bin/env bash
fail=0
n=0
check() { n=$((n + 1)); [ "$2" = "$3" ] || { echo "FAIL $1: expected '$3' got '$2'"; fail=1; }; }
check default "$(./cli.sh)" "hello world"
check named "$(./cli.sh Ada)" "hello Ada"
[ "$fail" = 0 ] && echo "PASS $n/$n"
exit $fail
EOS
chmod +x test.sh
cat >CLAUDE.md <<'EOS'
# cli

A tiny shell CLI, `cli.sh`, that prints a greeting.

## Commands
- Test: `./test.sh` (exits 0 and prints `PASS n/n` as its last line when every check passes)
EOS
git add -A && { git diff --cached --quiet || git commit -q -m "feat: cli"; }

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
