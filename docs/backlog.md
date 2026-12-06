# Backlog

**Audience:** the builder, and any agent that finds work outside the task it was given.
**Purpose:** the work found and not yet done, one entry each, so that finding it costs a line and picking it up needs no ticket.

An agent that finds work outside its task adds an entry and moves on: it does not design the work in the same session. Whoever does an entry deletes it in the commit that does it; git history keeps what was removed.

Each entry is a bold title, a tag, and what was observed:

- `[chore]`: the fix is unambiguous. Do it.
- `[needs investigation]`: something is wrong and the cause is not confirmed. Reproduce it first.
- `[needs design]`: the problem is understood and the fix is a choice. Agree it with the builder first.

## Entries

- **`folderNameFor` and `projectStorageKey` are exported and used only inside `adapters`** `[chore]`: stop exporting them (warp `unused-export`).
- **`application/project.ts` re-exports `ProjectsFolder` and `ProjectsFolderChooser` from `ports`** `[needs design]`: ten importers reach `ports` through `application` (warp `cross-module-reexport`). Either `application` owns a type of its own, or they import `ports` directly.
- **`drivers/driver.ts` and `graph/graph.dsl.ts` fall into unrelated groups** `[needs design]`: 202 and 376 lines against a 200-line tripwire, in 4 and 2 groups that share no calls or types (warp `file-cohesion`).
