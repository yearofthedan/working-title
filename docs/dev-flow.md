# Dev flow

**Audience:** the builder.
**Purpose:** how work is picked up, agreed, built and landed. The agent's side of each step is a skill, in `.agents/skills/` or the [dev-skills plugin](https://github.com/yearofthedan/snippets/tree/main/plugins/dev-skills).

## Pick up work

Describe the change to an agent, or ask it to take an entry from the [backlog](backlog.md). To find what's next on the current epic in the [roadmap](roadmap.md), ask an agent to slice it: the dev-skills `slice` skill walks the epic's demo against the app and proposes a backlog entry for each step that doesn't work yet, for you to agree. Other work an agent finds along the way comes back to you in its final report, with a suggested priority (now, next or later), and [goes in the backlog only if you say yes](../AGENTS.md#work-you-find-along-the-way).

## Agree it

The agent narrates the change, split into blocks, and builds nothing until you say yes to the plan. Your yes in the session is the agreement.

## Have it built

Each block is built in its own worktree by an execution agent, which writes the tests first, runs `./do check` and commits. The main session reads the agent's notes, has the block reviewed, and pushes to `main` once the check passes: [commits and merges](standards/commits.md). A scenario for something the writer would see is worded and agreed with you before it is built: [scenarios](standards/scenarios.md).

## See it published

A push to `main` publishes once the checks pass: the `deploy` job in `.github/workflows/ci.yml` waits on the check job, builds the app in the same dev container, and uploads the build with `./do deploy`, which speaks Netlify's deploy API directly. It reads the site from the `NETLIFY_SITE_ID` and `NETLIFY_AUTH_TOKEN` repository secrets. The site's own auto publishing stays off, so this job is the only thing that publishes. By hand, `./do build` then `./do deploy` does the same, with those two in the environment.

## Set up a machine

Set up OMP and the repo as [CONTRIBUTING](../CONTRIBUTING.md) says.
