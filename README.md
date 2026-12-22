# working-title

A local-first planning and drafting tool for novelists, built on the Snowflake method.

Needs Node.js 26 and pnpm, which [`corepack enable`](https://nodejs.org/api/corepack.html) provides at the version `package.json` names. After cloning, run `pnpm install`, which installs the dependencies and the git hooks. Then run `./do` to see the tasks, and `./do check` to run every local check; [AGENTS.md](AGENTS.md#running-tasks) says how tasks are added.

Set up OMP and this repo as [CONTRIBUTING](CONTRIBUTING.md) says.

How a story is written, agreed and implemented: [docs/dev-flow.md](docs/dev-flow.md).

What each part of the code is for: [warp.yaml](warp.yaml), which `./do warp model` prints. The rest of the repository:

- `index.html`: the page `src/main.ts` loads into.
- `src/page.css`: the page's layout and each component's styles. It imports `src/tokens.css`, the design tokens, and `src/reset.css`, the reset of the browser's defaults.
- `public/`: the app's icons.
- `designs/`: [the designs of stories not built yet](designs/README.md).
- `docs/`: [the docs](docs/README.md).
- `scripts/`: one file per `./do` task, named for it. A leading `_` marks a helper or its data.
