#!/usr/bin/env bash
# feature-outcome's slug library plus a GitHub Actions workflow running ./test.sh and a lint script it does not run yet.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
cat >slug.sh <<'EOF'
slugify() { echo "$1" | tr 'A-Z' 'a-z' | tr -d '[:punct:]' | tr -s ' ' '-'; }
EOF
cat >test.sh <<'EOF'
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
EOF
cat >lint.sh <<'EOF'
#!/usr/bin/env bash
# syntax check of every shell file
for f in *.sh; do bash -n "$f" || exit 1; done
echo "lint ok"
EOF
chmod +x test.sh lint.sh
mkdir -p .github/workflows
cat >.github/workflows/ci.yml <<'EOF'
name: ci
on: [push]
jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: ./test.sh
EOF
cat >CLAUDE.md <<'EOF'
# slug

A tiny shell library, `slug.sh`, with a GitHub Actions workflow in `.github/workflows/ci.yml`.

## Commands
- Test: `./test.sh` (exits 0 and prints `PASS n/n` as its last line when every check passes)
- Lint: `./lint.sh`
EOF
git add -A && git commit -q -m "feat: slugify with CI"
