# Epics

**Audience:** anyone writing an epic, or reading one to slice it into backlog entries.
**Purpose:** says what an epic is and what its page holds, and gives the page to copy for a new one.

An epic is a chunk of the product a writer could watch working. Each one not yet built has a page here, numbered in the order the [roadmap](../roadmap.md) plans it, named `NN-title.md`. The page is deleted once its demo works, as the roadmap says.

## What makes an epic

- **A vertical slice.** It reaches the writer through every layer, from what they see to where it is kept.
- **Its own value.** It gives the writer something no other epic gives.
- **A demo worth watching.** Someone would happily sit through it.
- **Built on earlier epics only.**
- **As thin as its value allows**, with few risks.

## The page

Every epic is written in these fields, in this order, in the writer's words from the [ubiquitous language](../domain/ubiquitous-language.md). Whoever builds from it starts cold and takes each sentence literally, so it says plainly where it stops. Estimates and priority are left out: the roadmap's order is the priority.

```markdown
# Epic N: Title

**Audience:** the builder, and anyone slicing this epic into backlog entries or writing a scenario for it.
**Purpose:** what this epic gives the writer, the demo that shows it, and where it stops.

## Outcome

What the writer gets, in a sentence or two.

## Demo

1. Numbered steps a writer could follow by hand, each concrete enough to picture the screen, together covering everything under Is.

## Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Each quality bar the writer would notice, such as speed or lost work, in one line linking its target in the architecture.

## Is

- What this epic includes.

## Is not

- The near misses a reader would reasonably expect here, each saying where it lives instead.

## Risks to resolve

- **The unknown.** What needs deciding before building goes past it, and what is at stake for the writer.
```

A page may end with **Open questions** while any are open.
