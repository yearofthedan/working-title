#!/bin/sh

root=$(cd "$(dirname "$0")/.." && pwd)
. "$root/scripts/_test-helpers"

project="$work/project"

write() {
  mkdir -p "$project/$(dirname "$1")"
  printf '%s\n' "$2" >"$project/$1"
}
run_check() {
  status=0
  (cd "$project" && "$root/scripts/check-scenarios") >"$work/out" 2>"$work/err" || status=$?
}

run_do check-scenarios
expect_status 0 "every scenarios folder this repository has is read by a test beside it"

write src/ui/focus/scenarios/a-rule.approved.md "Rule: A rule"
run_check
expect_status 1 "a scenarios folder with no test beside it is refused"
expect_err 'src/ui/focus/scenarios has no test beside it' "the refusal names the folder"

write src/ui/focus/focus.component.test.ts 'const glob = "/src/ui/focus/scenarios/*.approved.md";'
run_check
expect_status 0 "a component test beside the folder that reads it is allowed"

write src/ui/focus/focus.component.test.ts 'const glob = "/src/ui/other/scenarios/*.approved.md";'
run_check
expect_status 1 "a test beside the folder that reads a different folder is refused"

rm -f "$project/src/ui/focus/focus.component.test.ts"
write src/ui/focus/focus.test.ts 'const glob = "/src/ui/focus/scenarios/*.approved.md";'
run_check
expect_status 1 "a test that is not a component test is refused"

finish
