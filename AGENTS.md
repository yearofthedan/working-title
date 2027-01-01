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

Once the builder says yes to an entry, add it to [docs/backlog.md](docs/backlog.md), never a ticket, with the rank they agree.
