# Backlog

**Audience:** the builder, and any agent that finds work outside the task it was given.
**Purpose:** the work found and not yet done, one entry each, so that finding it costs a line and picking it up needs no ticket.

An agent that finds work outside its task adds an entry and moves on: it does not design the work in the same session. Whoever does an entry deletes it in the commit that does it; git history keeps what was removed.

Each entry is a bold title, a tag, and what was observed:

- `[chore]`: the fix is unambiguous. Do it.
- `[needs investigation]`: something is wrong and the cause is not confirmed. Reproduce it first.
- `[needs design]`: the problem is understood and the fix is a choice. Agree it with the builder first.

## Entries

- **`drivers/driver.ts` and `graph/graph.dsl.ts` fall into unrelated groups** `[needs design]`: 202 and 376 lines against a 200-line tripwire, in 4 and 2 groups that share no calls or types (warp `file-cohesion`).
- **`./do precommit` aborts a commit that leaves a rename unstaged** `[chore]`: `scripts/_check-links.mjs:42` lists files with `git ls-files`, which still holds the old path of an unstaged move, and opening it fails with ENOENT. List only the paths that exist, as `lint/index.test.ts` does.
