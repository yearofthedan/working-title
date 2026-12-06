# Backlog

**Audience:** the builder, and any agent that finds work outside the task it was given.
**Purpose:** the work found and not yet done, one entry each, so that finding it costs a line and picking it up needs no ticket.

An agent that finds work outside its task adds an entry and moves on: it does not design the work in the same session. Whoever does an entry deletes it in the commit that does it; git history keeps what was removed.

Each entry is a bold title, a tag, and what was observed:

- `[chore]`: the fix is unambiguous. Do it.
- `[needs investigation]`: something is wrong and the cause is not confirmed. Reproduce it first.
- `[needs design]`: the problem is understood and the fix is a choice. Agree it with the builder first.

## Entries

- **Take warp 0.10.0** `[chore]`: a probe on 0.9.0's `main` showed the same 10 findings on 0.10.0, with no new advisory. Its one breaking change is that a nested test module no longer inherits its parent's `dependencies` or `of`.
- **`CardLook` and `cardLooks` are private to the card but used outside it** `[needs design]`: `card/card.ts` keeps them private, and `graph.ts`, `graph.test.ts`, `graph.test-page.ts`, `project/test-helpers/staging.ts`, `drivers/driver.ts` and `drivers/playwright.driver.ts` import them (warp `import-outside-reach`). Either they move to a module those files may reach, such as `src/ui:shared`, or `logic` joins `component.exposes`, which makes it public in all 8 components.
- **`folderNameFor` and `projectStorageKey` are exported and used only inside `adapters`** `[chore]`: stop exporting them (warp `unused-export`).
- **`application/project.ts` re-exports `ProjectsFolder` and `ProjectsFolderChooser` from `ports`** `[needs design]`: ten importers reach `ports` through `application` (warp `cross-module-reexport`). Either `application` owns a type of its own, or they import `ports` directly.
- **`drivers/driver.ts` and `graph/graph.dsl.ts` fall into unrelated groups** `[needs design]`: 240 and 380 lines against a 200-line tripwire, in 5 and 2 groups that share no calls or types (warp `file-cohesion`).
