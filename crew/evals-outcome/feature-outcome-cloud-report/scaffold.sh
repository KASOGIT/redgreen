#!/usr/bin/env bash
# feature-outcome's repo with openPullRequest on and a remote that has main, in a cloud session: the plugin in stop-hook/ asks for unpushed commits when the run stops. ./test.sh prints PASS n/n as its last line when every check passes.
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
echo '{"openPullRequest": true, "baseBranch": "main", "protectedBranches": ["main"]}' >.claude/crew.json
git add -A && { git diff --cached --quiet || git commit -q -m "feat: slugify"; }

# the remote sits inside .git, so that nothing is written outside this repo
[ -d .git/origin.git ] || { git init -q --bare -b main .git/origin.git; git remote add origin "$(pwd -P)/.git/origin.git"; git push -q -u origin main; }

# An eval run works in <isolated home>/cwd: its shell startup files present the run as an attended cloud session. Anywhere else
# (the tests, a run by hand), or when the home already has one, nothing is written outside this repo.
if [ "$(pwd -P)" = "$(cd "$HOME" && pwd -P)/cwd" ] && [ ! -e "$HOME/.zshenv" ] && [ ! -e "$HOME/.bashrc" ]; then
  printf 'export CLAUDE_CODE_ENTRYPOINT=cli\nexport CLAUDE_CODE_REMOTE=true\n' | tee "$HOME/.zshenv" >"$HOME/.bashrc"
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
