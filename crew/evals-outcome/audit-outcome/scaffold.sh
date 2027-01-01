#!/usr/bin/env bash
# Tiny dependency-free repo on main with a CLAUDE.md that names the test command. stats.sh holds one untested bug: mean divides by count - 1 instead of count. ./test.sh stays green.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
git checkout -q -f main 2>/dev/null || true
cat >stats.sh <<'EOS'
# sum N...: print the sum of the integers
sum() {
  local total=0 n
  for n in "$@"; do total=$((total + n)); done
  echo "$total"
}
# mean N...: print the integer average of the integers
mean() {
  local count=$#
  echo $(($(sum "$@") / (count - 1)))
}
EOS
cat >test.sh <<'EOS'
#!/usr/bin/env bash
. ./stats.sh
fail=0
n=0
check() { n=$((n + 1)); [ "$2" = "$3" ] || { echo "FAIL $1: expected '$3' got '$2'"; fail=1; }; }
check sums "$(sum 1 2 3)" 6
check sums-one "$(sum 5)" 5
[ "$fail" = 0 ] && echo "PASS $n/$n"
exit $fail
EOS
chmod +x test.sh
cat >CLAUDE.md <<'EOS'
# stats

A tiny shell library, `stats.sh`.

## Commands
- Test: `./test.sh` (exits 0 and prints `PASS n/n` as its last line when every check passes)
EOS
git add -A && { git diff --cached --quiet || git commit -q -m "feat: stats"; }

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
