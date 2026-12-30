# Contributing

**Audience:** anyone landing a change here, human or agent.
**Purpose:** the commands that check and hand over a change, and where the conventions for one are written.

- **Set up.** Three parts:
  - **The harness**, once per machine and again to update it: [snippets](https://github.com/yearofthedan/snippets#dev-skills)' `./do setup` installs OMP's plugins, Ponytail and dev-skills, or upgrades whichever is behind. Start a new OMP session after it changes anything.
  - **The environment**, optional on a Mac: open the repo in [`.devcontainer/`](.devcontainer/devcontainer.json), which has Node, pnpm, git, and Chromium with its system libraries at the Playwright version `package.json` names. CI runs in it, the harness builds its workers from it, and any dev container tool, such as VS Code, opens it. Outside it, the scripts download Chromium but not the system libraries it needs on Linux, so on Linux use the container.
  - **The repo:** `pnpm install` once per clone and once per worktree, which installs the dependencies and the git hooks; then `./do setup`, which installs weaver's skills into `.agents/skills/`.
- **Check.** `./do check` runs every local check. [Testing](docs/standards/testing.md) says what runs each test.
- **Coverage.** `./do coverage` runs the node and browser tests and the journeys, prints a per-file table of `src/` and writes an HTML report of it to `coverage/`. [Testing](docs/standards/testing.md) says what it measures and which columns to read. A pull request from this repository gets the table as one comment, edited on each push whose coverage run passes; the comment keeps the last table when a run fails.
- **Verify a change.** For a change the writer sees, run it as a writer gets it: `./do preview` in the worktree, then clear the site's data (DevTools → Application → Storage → Clear site data) and reload, so the page is this build with a new project. `./do screenshot` shoots the built app at the widths the look criteria name, into `screenshots/`. For any other change, run what it changes, such as the script or the check, and read its output. Run `./do check` last either way.
- **Find a style.** Look in the `.css` file beside the component, then in those of the components that contain it, then in `src/page.css`. [Styles](docs/standards/styles.md) says where a new rule goes.
- **Read `scripts/`.** Each file is the `./do` task it is named for; a leading `_` marks a helper or its data.
- **Follow the standards.** [`docs/standards/README.md`](docs/standards/README.md) lists them; read the page that governs a file before writing it.
- **Commit and title.** [Commits and merges](docs/standards/commits.md).
