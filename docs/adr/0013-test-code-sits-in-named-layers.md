# 13. Test code sits in named layers

Status: Accepted, 2026-12-10

## Context

A common model for acceptance tests separates a test into four layers ([Acceptance Test Driven Development, a how-to guide](https://continuous-delivery.co.uk/downloads/ATDD%20Guide%2026-03-21.pdf), pp. 2-3). The test cases are written in the problem domain's language from an external user's perspective. A domain-specific language (DSL), shared between the test cases, is kept to domain concepts and clean of how the system works. Protocol drivers translate the DSL into the system's language, mirror the DSL's interface, and isolate all of the test infrastructure's knowledge of the system; the guide asks for at least one per channel the system offers. The fourth layer is the system under test.

This app has one channel, the web UI, and two runners drive it: Vitest browser mode for a behaviour within one page, and Playwright for a journey through the built app ([ADR 7](0007-playwright-for-browser-specs.md), [ADR 8](0008-story-scenarios-run-from-their-approved-files.md)). The two runners report the page differently: Playwright gives the accessibility tree as text, and Vitest browser mode as nodes, and neither reports `aria-current`. The test code also holds kinds of file the model does not name: the runner and harnesses that play the cases, and the locators and measures that the hand-written style, geometry and timing tests read.

The test code has to say which layer each file belongs to, which layer may import which, and where knowledge of a component may sit. A reasonable person could choose differently: a driver mirroring the DSL could be written once per runner; one web-UI driver mirroring the DSL could sit over a small adapter per runner; or one runner could be dropped so that a single driver suffices.

## Decision

We will keep the test code in six layers, and [the testing standard](../standards/testing.md#where-test-code-goes) will say which files belong to each.

- The **test cases** are the approved scenarios, the component tests and the journeys.
- The **test framework** plays them: the runner, the harnesses, the fixtures and the setup.
- The **DSL** names what the writer does and sees, and turns it into roles and labels. A DSL imports the driver interface and no runner's API, except a DSL in `e2e/`, which shares the journeys' reach to the Playwright driver.
- The **protocol driver** is one browser-action interface with an implementation per runner. It returns the accessibility tree as nodes, with the ARIA states the runners leave out merged in from the page. It knows ARIA and no component's markup; the Playwright driver also knows how to open the built app on a new project, since only a journey starts that way.
- **Page objects** give the hand-written tests a locator for each part of a component.
- **Measures** give them boxes and frame samples.

## Consequences

Roles and labels live in the DSL, which departs from the guide's model, where the driver holds all knowledge of the system. With one channel, a driver that mirrored the DSL would only pass each call through, whether written once per runner or once over an adapter per runner, so both are ruled out while the web UI is the app's one channel. A second channel brings back a driver per channel that mirrors the DSL.

Both runners stay, each for what [ADR 7](0007-playwright-for-browser-specs.md) gives it, so dropping one is ruled out by that record and not by this one. The DSL runs under either runner unchanged, because it calls the one driver interface.

[ADR 8](0008-story-scenarios-run-from-their-approved-files.md) stands: the runner prints the driver's nodes as the tree each approved file records, so a scenario file reads the same whichever runner approved it.

A query of the page in the DSL reads the driver's nodes rather than the DOM, and the driver finds no element by a component's markup. Knowledge of a component that a scenario needs sits in that component's DSL.
