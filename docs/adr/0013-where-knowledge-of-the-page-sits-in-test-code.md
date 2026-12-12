# 13. Where knowledge of the page sits in test code

Assessed: 2026-12-12

## Context

Which part of the test code knows the page's roles and labels: the domain-specific language (DSL) the tests are written in, or the drivers that reach the page?

A common model for acceptance tests separates a test into four layers ([Acceptance Test Driven Development, a how-to guide](https://continuous-delivery.co.uk/downloads/ATDD%20Guide%2026-03-21.pdf), pp. 2-3). The test cases are written in the problem domain's language from an external user's perspective. A DSL, shared between the test cases, is kept to domain concepts and clean of how the system works. Protocol drivers translate the DSL into the system's language, mirror the DSL's interface, and isolate all of the test infrastructure's knowledge of the system; the guide asks for at least one per channel the system offers. The fourth layer is the system under test.

- **One channel.** The app has one channel, the web UI.
- **Two runners.** Two runners drive it: Vitest browser mode for a behaviour within one page, and Playwright for a journey through the built app ([record 7](0007-what-runs-specs-of-the-built-app-in-a-browser.md), [record 8](0008-how-tests-show-what-the-writer-sees.md)).
- **What each runner reports.** Playwright gives the accessibility tree as text, and Vitest browser mode as nodes, and neither reports `aria-current`.

## Options considered

| Option | One channel | Two runners | What each runner reports |
| --- | --- | --- | --- |
| The DSL holds roles and labels, over one driver interface with an implementation per runner | No layer that only passes calls through | One DSL runs under either runner | Each implementation merges in the states its runner leaves out |
| A driver per runner, each mirroring the DSL | Each driver passes every DSL call through | Every DSL call is written twice | Each driver fills its own runner's gaps |
| One driver mirroring the DSL, over an adapter per runner | The driver passes every call through to an adapter | Written once, over the adapters | The adapters fill the gaps |
| One runner dropped, so one driver mirroring the DSL suffices | Fits the guide's model | Loses what record 7 gives each runner | One runner's report to read |

## Decision

Roles and labels live in the DSL, which calls one browser-action interface. Each runner has an implementation of it, which returns the accessibility tree as nodes, with the ARIA states the runners leave out merged in from the page. The driver knows ARIA and no component's markup. Which files sit in which layer is in [testing](../standards/testing.md#where-test-code-goes), and [warp.yaml](../../warp.yaml) holds each DSL to the driver interface.

One channel decided it. With one channel, a driver that mirrored the DSL would only pass each call through, whether written once per runner or once over an adapter per runner. Dropping a runner is ruled out by record 7, not by this record.

## Consequences

Roles and labels live in the DSL, which departs from the guide's model, where the driver holds all knowledge of the system. A second channel brings back a driver per channel that mirrors the DSL. The DSL runs under either runner unchanged, because it calls the one driver interface. A query of the page in the DSL reads the driver's nodes rather than the DOM, so knowledge of a component that a scenario needs sits in that component's DSL. The runner prints the driver's nodes as the tree each scenario file records, so a scenario file reads the same whichever runner approved it.

## Holds while

- Checked: the web UI is the app's only channel. Wrong once a second channel is added.
- Decided: both runners stay ([record 7](0007-what-runs-specs-of-the-built-app-in-a-browser.md)).
- Checked: the runners report the page differently, so the driver has to merge in what each leaves out.
