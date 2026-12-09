# 13. Test code sits in named layers

Status: Proposed, 2026-12-09

## Context

Dave Farley's acceptance-test model separates a test into four layers ([Acceptance Test Driven Development](https://continuous-delivery.co.uk/downloads/ATDD%20Guide%2026-03-21.pdf), pp. 2-3): the test cases, written in the problem domain's language from an external user's perspective; the domain-specific language (DSL), shared between test cases and kept to domain concepts, clean of how the system works; the protocol drivers, which translate the DSL into the system's language, mirror the interface to the DSL, and isolate all test-infrastructure knowledge of the system; and the system under test. The guide creates a new protocol driver for each channel the system offers.

This app has one channel, the web UI, and two runners drive it: Vitest browser mode for a behaviour within one page, and Playwright for a journey through the built app ([ADR 7](0007-playwright-for-browser-specs.md), [ADR 8](0008-story-scenarios-run-from-their-approved-files.md)). The two runners see different things: Playwright prints text, Vitest browser mode yields nodes. The test code has to say which file belongs to which layer, which layer may import which, and where a component's knowledge may sit.

A reasonable person could have chosen differently. A driver mirroring the DSL could be written per runner, each exposing the DSL's own operations. One web-UI driver could sit over an adapter, its operations implemented over each runner's API. Or one runner could be dropped, so a single driver suffices.

## Decision

Test code sits in named layers.

| Layer | Holds |
| --- | --- |
| Test cases | The scenarios in `*.approved.md`, the `*.component.test.ts` files, and `e2e/*.spec.ts` |
| Test framework | The runner and the harnesses: `runner/`, the scenario entries, `*.harness.ts`, `e2e/writer.ts`, `e2e/private-build.ts`, `locators.ts`, `matchers.ts`, and the setup in `seed/`, `staging/` and a component's `seed.ts` and `staging.ts` |
| DSL | `*.dsl.ts`: what the writer does and sees, as roles and labels, and queries of the tree |
| Protocol driver | `src/test-helpers/drivers/`: the `Driver` interface, the tree as nodes, and how a printed tree is narrowed, with the Playwright implementation beside them and the Vitest one in `src/ui/test-helpers/` |
| Page objects | `*.page-object.ts`: a Locator for each part, for the hand-written tests that don't go through the DSL |
| Measures | `measures.ts`, `frames.ts`: boxes and frame samples for the style, geometry and timing tests |

The DSL names what the writer does and sees, in roles and labels, over one browser-action driver interface, and holds no knowledge of the runner. The protocol driver returns the accessibility tree as nodes with the ARIA states merged in, and knows ARIA and no component. Page objects and measures serve the hand-written tests that no scenario can express.

## Consequences

The DSL runs under either runner unchanged, because it calls the one driver interface and each runner supplies an implementation of it. A behaviour within a page stays in Vitest browser mode and a journey through the built app in Playwright ([ADR 7](0007-playwright-for-browser-specs.md)); the one driver interface is what the DSL depends on, so neither runner's API reaches the DSL.

ADR 8 stands: the runner still compares the printed blocks with the approved files, so the driver prints a tree as it always has, and a scenario file reads the same whichever runner approved it.

A second channel brings back a driver mirroring the DSL, one per channel, as the guide says; the one browser-action interface is enough only while the web UI is the app's one channel.

The tree is printed text with ARIA states merged in from the page, because the two runners report an element differently; a query of the tree reads nodes rather than the DOM, and the driver knows no component, so the DSL is where a component's roles and labels live.
