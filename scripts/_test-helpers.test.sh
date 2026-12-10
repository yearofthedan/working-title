#!/bin/sh

root=$(cd "$(dirname "$0")/.." && pwd)
. "$root/scripts/_test-helpers"

left=$(GIT_DIR=/elsewhere/.git GIT_WORK_TREE=/elsewhere GIT_INDEX_FILE=/elsewhere/index sh -c '. "$1/scripts/_test-helpers"; printf "%s" "${GIT_DIR:-}${GIT_WORK_TREE:-}${GIT_INDEX_FILE:-}"' _ "$root")
if [ -z "$left" ]; then ok "a suite run by a git command does not inherit its repository"; else no "a suite run by a git command does not inherit its repository (kept $left)"; fi

make_copy

marker=logged-its-call
for stub in "$copy/node_modules/.bin/"*; do
  name=$(basename "$stub")
  : >"$VP_LOG"
  "$stub" "$marker" >/dev/null 2>&1 || true
  if grep -q "$marker" "$VP_LOG"; then
    ok "$name logs its call"
  else
    no "$name logs its call"
  fi
done

finish
