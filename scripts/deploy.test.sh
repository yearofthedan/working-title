#!/bin/sh

root=$(cd "$(dirname "$0")/.." && pwd)
. "$root/scripts/_test-helpers"

make_copy
run_copy deploy
expect_status 1 "deploy refuses when there is no site and token to publish to"
expect_err 'NETLIFY_AUTH_TOKEN' "deploy names what it is missing"

finish
