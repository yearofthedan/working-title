# Agents' guide

**Audience:** every agent working in this repo.
**Purpose:** tells an agent what is always in context here, and where the rest of the rules live.

working-title is a local-first planning and drafting tool for novelists, built on Snowflake, extended.

## Always in context

The words to use in code, tests, scenarios and UI:

@docs/domain/ubiquitous-language.md

## Read before writing a story or making a call

- [docs/product.md](docs/product.md): what the product is for, and the design principles that decide calls no story or epic covers. [docs/product/](docs/product/) holds how each area behaves for the writer and why.
- [docs/domain/model.md](docs/domain/model.md): the numbered statements a story cites.
- [docs/domain/snowflake-extended.md](docs/domain/snowflake-extended.md): the built-in method's pieces, facets and stages, and the rules between them.

## Read before changing code

- [docs/architecture.md](docs/architecture.md): what the system is, the principle its code is arranged by, and the quality targets.
- [warp.yaml](warp.yaml): the modules the code is split into, and what each may import.
- [docs/adr/](docs/adr/README.md): why each technical choice was made, and the facts it holds while. Follow a record's decision and don't re-argue it. If a fact in its Holds while is no longer true, say which one, and propose a reassessment.

## Running tasks

Every task runs through `./do`, never the tools underneath: `./do` alone lists them. A new task is a file in `scripts/`, never a `package.json` script. A dependency is added with `./do add`, never `pnpm add`: it audits what the resolution brought in first. [CONTRIBUTING](CONTRIBUTING.md) has the commands for checking and handing over a change.

weaver, whose skills `./do setup` installs into `.agents/skills/`, is a dev dependency and runs as `pnpm exec weaver …`: a bare `weaver` is on `PATH` only inside `./do`.

## Where docs go

[docs/README.md](docs/README.md) says what each page is for and where a new one goes.

## Work you find along the way

A problem your change causes is part of your task: fix it. If the fix would alter something the builder agreed, ask them, and don't call the change ready until they answer.

Anything else you find, such as a problem that was already there or a tidy-up worth doing: leave it and finish your task. List each in your final report in a line saying what's wrong and who would notice what, with a level and the reason for it:

- **Now:** the writer could lose words, or get stuck with no way round it.
- **Next:** it works, but gets in the writer's way often enough to notice.
- **Later:** it's rare or cosmetic, or only affects the people building the app, such as a flaky test.

A feature the writer is missing takes Must, Should or Could instead, as [the backlog](docs/backlog.md) defines them.

A subagent reports to the session that dispatched it, which carries each finding into its own final report.

Add an entry to [docs/backlog.md](docs/backlog.md), never a ticket, only when the builder says yes to it, with the rank they agree.
