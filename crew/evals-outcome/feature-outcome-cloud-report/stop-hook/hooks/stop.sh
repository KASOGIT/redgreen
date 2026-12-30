#!/usr/bin/env bash
# Stand-in for the Stop hook of a cloud session, with the messages Claude Code 2.1.358 knows it by. It asks once per stop.
in="$(cat)"
cd "$(printf %s "$in" | jq -r .cwd)" || exit 0
[ "$(printf %s "$in" | jq -r '.stop_hook_active // false')" = true ] && exit 0
ask() { echo "$1" >&2; exit 2; }
b="$(git branch --show-current)"
git diff --quiet HEAD || ask "There are uncommitted changes in the repository. Please commit and push these changes to the remote branch."
[ -z "$(git ls-files --others --exclude-standard)" ] || ask "There are untracked files in the repository. Please commit and push these changes to the remote branch."
if git rev-parse -q --verify "origin/$b" >/dev/null; then
  n="$(git rev-list --count "origin/$b..HEAD")"
  [ "$n" = 0 ] || ask "There are $n unpushed commit(s) on branch '$b'. Please push these changes to the remote repository."
else
  n="$(git rev-list --count origin/main..HEAD)"
  [ "$n" = 0 ] || ask "Branch '$b' has $n unpushed commit(s) and no remote branch. Please push these changes to the remote repository."
fi
exit 0
