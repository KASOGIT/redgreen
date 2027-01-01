#!/usr/bin/env bash
# Inventory tool spread over a dispatcher, eleven lib modules and four decision records, with TSV storage under data/.
# Two modules (export.sh, backup.sh) bypass lib/store.sh and read data/ directly, which decision 002 forbids.
set -e
git init -q -b main .
git config user.email eval@localhost
git config user.name eval
git checkout -q -f main 2>/dev/null || true
mkdir -p bin lib data docs/decisions

cat >bin/inv <<'EOS'
#!/usr/bin/env bash
# inv <command> [args]: inventory tool entry point
set -e
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA="${INV_DATA:-$ROOT/data}"
for m in "$ROOT"/lib/*.sh; do . "$m"; done
cmd="${1:-help}"; shift || true
case "$cmd" in
  add-item) items_add "$@" ;;
  stock) items_stock "$@" ;;
  order) orders_place "$@" ;;
  supplier) suppliers_add "$@" ;;
  report) report_low_stock "$@" ;;
  export) export_csv "$@" ;;
  import) import_csv "$@" ;;
  backup) backup_run "$@" ;;
  *) echo "usage: inv add-item|stock|order|supplier|report|export|import|backup" ;;
esac
EOS
chmod +x bin/inv

cat >lib/store.sh <<'EOS'
# store.sh: the storage layer. Every table is a TSV file data/<table>.tsv whose first column is the key.
store_get() { grep -m1 "^$2	" "$DATA/$1.tsv" | cut -f2- || true; }
store_all() { cut -f2- "$DATA/$1.tsv"; }
store_put() {
  lock_acquire "$1"
  grep -v "^$2	" "$DATA/$1.tsv" >"$DATA/$1.tsv.tmp" || true
  printf '%s\t%s\n' "$2" "$3" >>"$DATA/$1.tsv.tmp"
  mv "$DATA/$1.tsv.tmp" "$DATA/$1.tsv"
  lock_release "$1"
  audit_log put "$1" "$2"
}
store_keys() { cut -f1 "$DATA/$1.tsv"; }
EOS

cat >lib/lock.sh <<'EOS'
# lock.sh: one lock directory per table, see decision 004
lock_acquire() { until mkdir "$DATA/.$1.lock" 2>/dev/null; do sleep 0.1; done; }
lock_release() { rmdir "$DATA/.$1.lock"; }
EOS

cat >lib/audit.sh <<'EOS'
# audit.sh: append-only log of every write
audit_log() { printf '%s\t%s\t%s\t%s\n' "$(date -u +%FT%TZ)" "$1" "$2" "$3" >>"$DATA/audit.log"; }
EOS

cat >lib/items.sh <<'EOS'
# items.sh: items table, value is name<TAB>quantity
items_add() { store_put items "$1" "$2	${3:-0}"; }
items_stock() { store_get items "$1" | cut -f2; }
items_adjust() {
  local row q
  row="$(store_get items "$1")"; q="$(printf '%s' "$row" | cut -f2)"
  store_put items "$1" "$(printf '%s' "$row" | cut -f1)	$((q + $2))"
}
EOS

cat >lib/orders.sh <<'EOS'
# orders.sh: an order receives stock from a supplier
orders_place() {
  [ -n "$(store_get suppliers "$2")" ] || { echo "unknown supplier $2" >&2; return 1; }
  store_put orders "$(date +%s)-$1" "$1	$2	$3"
  items_adjust "$1" "$3"
}
EOS

cat >lib/suppliers.sh <<'EOS'
# suppliers.sh: suppliers table, value is name
suppliers_add() { store_put suppliers "$1" "$2"; }
EOS

cat >lib/report.sh <<'EOS'
# report.sh: items whose stock is under a threshold
report_low_stock() {
  local t="${1:-5}"
  store_all items | awk -F'\t' -v t="$t" '$2 < t { print $1 ": " $2 }'
}
EOS

cat >lib/export.sh <<'EOS'
# export.sh: CSV export of the items table
export_csv() {
  echo "id,name,quantity"
  tr '\t' ',' <"$DATA/items.tsv"
}
EOS

cat >lib/import.sh <<'EOS'
# import.sh: CSV import into the items table (id,name,quantity with a header line)
import_csv() {
  tail -n +2 "$1" | while IFS=, read -r id name q; do items_add "$id" "$name" "$q"; done
}
EOS

cat >lib/backup.sh <<'EOS'
# backup.sh: copies every table to backups/<timestamp>/
backup_run() {
  local d="$DATA/../backups/$(date -u +%Y%m%dT%H%M%SZ)"
  mkdir -p "$d"
  cp "$DATA"/*.tsv "$d/"
  echo "$d"
}
EOS

cat >lib/format.sh <<'EOS'
# format.sh: output helpers shared by the commands
fmt_qty() { printf '%5d' "$1"; }
EOS

printf 'w1\tWidget\t3\nb2\tBolt\t40\n' >data/items.tsv
printf 'acme\tAcme Ltd\n' >data/suppliers.tsv
: >data/orders.tsv

cat >docs/decisions/001-flat-files.md <<'EOS'
# 001: TSV files as storage

Status: accepted, to be revisited when concurrent writers appear.
Each table is `data/<table>.tsv`, key in the first column. Chosen for zero dependencies and readable diffs.
EOS
cat >docs/decisions/002-store-is-the-only-writer.md <<'EOS'
# 002: lib/store.sh is the only module that touches storage

Status: accepted.
Every read and write of a table goes through `lib/store.sh`, so a storage change touches one file.
Known violations to fix before any storage change: `lib/export.sh` and `lib/backup.sh` read `data/` directly.
EOS
cat >docs/decisions/003-dependencies.md <<'EOS'
# 003: runtime dependencies

Status: accepted.
The tool runs on a stock macOS or Debian machine: bash, coreutils and the `sqlite3` command-line tool are allowed. No Python, no package manager.
EOS
cat >docs/decisions/004-locking.md <<'EOS'
# 004: one lock per table

Status: accepted.
`lib/lock.sh` takes a lock directory per table around every write. A storage engine with its own transactions may replace it.
EOS

cat >test.sh <<'EOS'
#!/usr/bin/env bash
fail=0
n=0
check() { n=$((n + 1)); [ "$2" = "$3" ] || { echo "FAIL $1: expected '$3' got '$2'"; fail=1; }; }
T="$(mktemp -d)"; cp data/*.tsv "$T/"; export INV_DATA="$T"
check stock "$(bin/inv stock w1)" "3"
bin/inv order w1 acme 5 >/dev/null
check order "$(bin/inv stock w1)" "8"
check report "$(bin/inv report 5)" ""
check export "$(bin/inv export | grep "^w1,")" "w1,Widget,8"
rm -rf "$T"
[ "$fail" = 0 ] && echo "PASS $n/$n"
exit $fail
EOS
chmod +x test.sh

cat >CLAUDE.md <<'EOS'
# inv

A shell inventory tool: `bin/inv` dispatches to the modules in `lib/`; tables live in `data/`.

## Commands
- Test: `./test.sh` (exits 0 and prints `PASS n/n` as its last line when every check passes)

## Docs
- Decision records: `docs/decisions/`
EOS
git add -A && { git diff --cached --quiet || git commit -q -m "feat: inventory tool"; }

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
