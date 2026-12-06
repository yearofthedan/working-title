# Commits and merges

**Audience:** anyone landing a change here.
**Purpose:** what a change's messages look like, and how a change reaches `main`.

- **A subject is a plain imperative sentence** saying what the change does: `Remove the pre-push hook`. It carries no type prefix and no issue number. A ticket, where one exists, is named in the body as `#123` or `Closes #123`. Merges keep their own shape, `Merge branch 'main' into …`.
- **A change reaches `main` by a push** from the worktree it was built in, once `./do check` passes there. A push refused because `main` moved is rebased onto `origin/main`, checked again, and pushed.
- **The ruleset on `main`** ([the ruleset](https://github.com/yearofthedan/working-title/rules/24845766)) refuses a force push and deletion of `main`, and lets a repository admin bypass it.
- **A commit does not record its model.** What a change needs said about who wrote it goes in its body.
