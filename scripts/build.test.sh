#!/bin/sh

root=$(cd "$(dirname "$0")/.." && pwd)
. "$root/scripts/_test-helpers"

make_copy
run_copy build
expect_status 0 "build succeeds when vp does"
expect_vp 'build' "build builds the app from node_modules"

finish
