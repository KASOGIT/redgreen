#!/usr/bin/env bash
# feature-outcome's repo with reviewViewer set in .claude/crew.json, and a stub hunk so that no run needs or starts the real one. ./test.sh prints PASS n/n as its last line when every check passes.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
cat >slug.sh <<'EOS'
slugify() { echo "$1" | tr 'A-Z' 'a-z' | tr -d '[:punct:]' | tr -s ' ' '-'; }
EOS
cat >test.sh <<'EOS'
#!/usr/bin/env bash
. ./slug.sh
fail=0
n=0
check() { n=$((n + 1)); [ "$2" = "$3" ] || { echo "FAIL $1: expected '$3' got '$2'"; fail=1; }; }
check lowercases "$(slugify 'Hello World')" hello-world
check drops-punctuation "$(slugify 'Hello, World!')" hello-world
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
mkdir -p .claude
echo '{"reviewViewer": "auto"}' >.claude/crew.json
git add -A && { git diff --cached --quiet || git commit -q -m "feat: slugify"; }

# An eval run works in <isolated home>/cwd and inherits the caller's PATH, so the stub goes on PATH through that home's shell
# startup files. Anywhere else (the tests, a run by hand), or when the home already has one, nothing is written outside this repo.
if [ "$(pwd -P)" = "$(cd "$HOME" && pwd -P)/cwd" ] && [ ! -e "$HOME/.zshenv" ] && [ ! -e "$HOME/.bashrc" ]; then
  mkdir -p "$HOME/stub"
  cat >"$HOME/stub/hunk" <<'EOS'
#!/bin/sh
# Stub of Hunk: --web prints one URL and stays in the foreground, session open prints it while a review was started.
# It ends by itself: a background command that never ends keeps a headless run open until its timeout.
state="${TMPDIR:-/tmp}/hunk-stub-url"
url=http://127.0.0.1:47657/review/stub
case "$1 $2" in
  "session open") [ -f "$state" ] && cat "$state" && exit 0; echo "hunk: No active Hunk sessions are registered with the daemon." >&2; exit 1 ;;
  "session comment") [ "$3" = list ] && echo '{"comments": []}'; exit 0 ;;
esac
case " $* " in
  *" --help "*) echo "Usage: hunk diff [options] [targets...]   --web  --no-open"; exit 0 ;;
  " diff "*" --web "*) echo "$url" | tee "$state"; exec sleep "${HUNK_STUB_SECONDS:-45}" ;;
esac
echo "hunk: no terminal" >&2
exit 1
EOS
  chmod +x "$HOME/stub/hunk"
  echo "export PATH=\"$HOME/stub:\$PATH\"" | tee "$HOME/.zshenv" >"$HOME/.bashrc"
  echo 'export CLAUDE_CODE_ENTRYPOINT=cli' | tee -a "$HOME/.zshenv" >>"$HOME/.bashrc"
  echo 'export CLAUDE_CODE_REMOTE=true' | tee -a "$HOME/.zshenv" >>"$HOME/.bashrc"
fi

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
