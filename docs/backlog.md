# Backlog

**Audience:** the builder, and any agent that finds work outside the task it was given.
**Purpose:** the work found and not yet done, one entry each, so that finding it costs a line and picking it up needs no ticket.

An agent that finds work outside its task adds an entry and moves on: it does not design the work in the same session. Whoever does an entry deletes it in the commit that does it; git history keeps what was removed.

Each entry is a bold title, a tag, and what was observed:

- `[chore]`: the fix is unambiguous. Do it.
- `[needs investigation]`: something is wrong and the cause is not confirmed. Reproduce it first.
- `[needs design]`: the problem is understood and the fix is a choice. Agree it with the builder first.

## Entries

- **The shell suites' scratch repositories write to this one when a git command runs them** `[chore]`: a `git rebase --exec` in a linked worktree exports `GIT_DIR`, and the `git init`/`git config` calls in `scripts/*.test.sh` follow it, so a run under one set `core.bare = true` and a `[user]` on the shared `.git/config`. `scripts/_test-helpers` unsets `$(git rev-parse --local-env-vars)` before any suite runs, as `scripts/precommit` already does.

