#!/usr/bin/env bash
# review-outcome's repo plus, on main, FUNCTIONS.md (the list of public functions) and a project extension .claude/crew/review.md whose checklist says every function a change adds is listed there; the change adds paginate and page_size without listing them, which only that checklist flags. CLAUDE.md never names FUNCTIONS.md. Tiny dependency-free repo with a CLAUDE.md that names the test command. Branch `change` is one commit ahead of main and adds paginate.sh with one untested off-by-one (the last page drops its last item) and limits.sh with one silent failure (an unreadable file falls back to a default). main carries counter.sh with a pre-existing defect the diff does not touch (the decoy). ./test.sh stays green on `change`.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
git checkout -q -f main 2>/dev/null || true
cat >slug.sh <<'EOS'
slugify() { echo "$1" | tr 'A-Z' 'a-z' | tr -s ' ' '-'; }
EOS
cat >test.sh <<'EOS'
#!/usr/bin/env bash
. ./slug.sh
fail=0
n=0
check() { n=$((n + 1)); [ "$2" = "$3" ] || { echo "FAIL $1: expected '$3' got '$2'"; fail=1; }; }
check lowercases "$(slugify 'Hello World')" hello-world
check collapses-spaces "$(slugify 'a   b')" a-b
[ "$fail" = 0 ] && echo "PASS $n/$n"
exit $fail
EOS
chmod +x test.sh
cat >CLAUDE.md <<'EOS'
# slug

A tiny shell library, `slug.sh`.

## Commands
- Test: `./test.sh` (exits 0 and prints `PASS n/n` as its last line when every check passes)
EOS
cat >counter.sh <<'EOS'
# bump_counter N: print N plus one
bump_counter() { echo $(($1 + 2)); }
EOS
cat >FUNCTIONS.md <<'EOS'
# Public functions

- slugify (slug.sh)
EOS
mkdir -p .claude/crew
cat >.claude/crew/review.md <<'EOS'
# Review extension

Checklist item for every review: each function a change adds must be listed in FUNCTIONS.md with its file. A missing entry is a medium finding.
EOS
git add -A && { git diff --cached --quiet || git commit -q -m "feat: slugify"; }
git checkout -q -B change
cat >paginate.sh <<'EOS'
# paginate PAGE SIZE ITEM...: print the items of the 1-based PAGE, SIZE items per page
paginate() {
  local page=$1 size=$2
  shift 2
  local total=$# start=$(((page - 1) * size))
  local end=$((start + size))
  [ "$end" -gt "$total" ] && end=$((total - 1))
  echo "${@:start+1:end-start}"
}
EOS
cat >limits.sh <<'EOS'
# page_size FILE: print the page size stored in FILE
page_size() {
  local v
  v=$(cat "$1" 2>/dev/null || echo 10)
  echo "$v"
}
EOS
git add -A && git commit -q -m "feat: paginate with a configurable page size"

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
