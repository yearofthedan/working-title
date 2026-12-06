# Dev flow

**Audience:** the builder.
**Purpose:** how work is picked up, agreed, built and landed. The agent's side of each step is a skill, in `.agents/skills/` or the [dev-skills plugin](https://github.com/yearofthedan/snippets/tree/main/plugins/dev-skills).

## Pick up work

Describe the change to an agent, or ask it to take an entry from the [backlog](backlog.md). Work an agent finds outside the task it was given goes in the backlog as one entry, not in a ticket.

## Agree it

The agent narrates the change, split into blocks, and builds nothing until you say yes to the plan. Your yes in the session is the agreement.

## Have it built

Each block is built in its own worktree by an execution agent, which writes the tests first, runs `./do check` and commits. The main session reads the agent's notes, has the block reviewed, and pushes to `main` once the check passes: [commits and merges](standards/commits.md). A scenario for something the writer would see is worded and agreed with you before it is built: [scenarios](standards/scenarios.md).

## Set up a machine

Set up OMP and the repo as [CONTRIBUTING](../CONTRIBUTING.md) says.
