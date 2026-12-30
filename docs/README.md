# Docs

**Audience:** anyone looking for a page, or deciding where a new one goes.
**Purpose:** which page or folder holds each kind of content.

## In `docs/`

| Page or folder | Holds |
| --- | --- |
| [product.md](product.md) | What the product is for, and its design principles |
| [product/](product/) | How each area of the product behaves for the writer and why, one page per area, each linking the scenarios that show it |
| [domain/](domain/) | The writer's world: the [ubiquitous language](domain/ubiquitous-language.md), the [domain model](domain/model.md), and each method's design |
| [architecture.md](architecture.md) | What the system is, the principle its code is arranged by, and the quality targets |
| [adr/](adr/README.md) | Why each technical choice was made, and the facts it holds while |
| [standards/](standards/README.md) | The conventions a change has to satisfy |
| [dev-flow.md](dev-flow.md) | The builder's page for how work is picked up, built and landed |
| [roadmap.md](roadmap.md) | The order the epics not yet built are planned in, and what comes after them |
| [epics/](epics/README.md) | One page per epic not yet built, and the page to copy for a new one |
| [backlog.md](backlog.md) | The work found and not yet done, one entry each |

An explainer, for something tricky, goes in `docs/explainers/<topic>.md`, created with the first one and linked from the doc or code it explains.

A page here opens the way [`./do check-docs`](../scripts/check-docs) says.

## Outside `docs/`

| Where | Holds |
| --- | --- |
| [AGENTS.md](../AGENTS.md) | What an agent has in context at session start |
| [.omp/RULES.md](../.omp/RULES.md) | A rule that must hold on every turn, subagents included: [OMP sends it with every request](https://github.com/can1357/oh-my-pi/blob/main/docs/context-files.md) |
| [CONTRIBUTING.md](../CONTRIBUTING.md) | The commands that check and hand over a change |
| [.agents/skills/](../.agents/skills) | How an agent does a repeated job in this repo |
| The [dev-skills plugin](https://github.com/yearofthedan/snippets/tree/main/plugins/dev-skills) | A rule or skill shared with the builder's other projects, changed there |
