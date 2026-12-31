# Testing

**Audience:** anyone writing or moving a test.
**Purpose:** where a test goes, what it is named, what runs it, and how a scenario's approved file is kept.

- **A test sits beside the code it tests**, named after it: `piece.test.ts` beside `piece.ts`, `scripts/audit.test.sh` beside `scripts/audit`.
- `./do test` runs the tests, `./do e2e` the journeys, and `./do check` every local check, the tests and the journeys among them. A shell suite beside a task runs under `./do test`, and so under `./do check`: `do.test.ts` spawns each one. What the checks are is `scripts/check`, which is what `./do` lists.
- `./do coverage` runs the node and browser tests and the journeys, prints a per-file table of `src/` and writes an HTML report of it to `coverage/`. It measures that a line ran, not that a test checked its result; `./do mutate` checks that, for the files `stryker.config.mjs` names. Read the line and branch columns: the journeys' statement and function counts did not line up with the tests' when the two were merged.
- **Every commit runs the checks first**: all of them, or only the docs, links and names checks for a change to Markdown alone outside `src/` and `e2e/`. An agent's commit that would skip them is refused.

## Levels

Most cases are unit or component tests; a journey is kept for what only the built app can show.

| Level | File | Starts | Runs in | Written as | Uses |
| --- | --- | --- | --- | --- | --- |
| Unit | `*.test.ts` beside the code | the code it tests, alone | node | `describe`/`it` | the code it tests |
| Component | `*.component.test.ts` beside a component | one component, mounted by its `*.harness.ts`. The app's harness, `src/ui/app.harness.ts`, starts the whole app instead, for the cases that open it, change screens or open it again | Vitest browser mode | scenario files in its `scenarios/` folder, or `describe`/`it` for style, geometry or timing | its `*.page-object.ts`, its `*.dsl.ts`, and the Vitest driver |
| Journey | `e2e/*.spec.ts`, since it drives the whole product and no one file owns it | the built app, with the browser's own storage | Playwright ([record 7](../adr/0007-what-runs-specs-of-the-built-app-in-a-browser.md)) | scenario files in `e2e/`, played by `e2e/scenarios.spec.ts`, or `test` | `e2e/journey.dsl.ts`, the `writer` fixture, and the Playwright driver |

- **A case is tested at the lowest level that can catch it.** Everything a unit test can reach is pushed down, where it runs in milliseconds and reads in one screen. A component test is for what only the rendered page shows. A journey is the last resort: it is worth its cost only where the built app, a driver, or the browser's own storage is what could break.
- **The file's name decides what runs it**: a `*.component.test.ts` runs in Vitest's browser project, any other test file under `src/` in node, and Playwright runs `e2e/`, which Vitest excludes.
- **The panel's component tests run in two browsers**, both named in `vite.config.ts`: Chromium as it is, where a right press opens the menu at once, and Chromium with the menu opening on the release, as on Windows. Another file whose cases press the right button is added to the second one's `include`.

## Where test code goes

The test code sits in layers ([record 13](../adr/0013-where-knowledge-of-the-page-sits-in-test-code.md)), and each file belongs to one. The test cases are the files in the levels above; the other layers are these.

| Layer | File | Holds |
| --- | --- | --- |
| Test framework | `*.harness.ts` beside its component | The harness: the component mounted alone, with the data and hooks a test needs |
| Test framework | `e2e/writer.ts`, `e2e/private-build.ts` | The spec fixtures: the writer, and a served copy of the build; the writer collects each journey's coverage when `COVERAGE_DIR` is set |
| Test framework | `src/test-helpers/runner/`, a component's scenario entry, `seed/`, `staging/`, a component's `seed.ts` and `staging.ts`, `locators.ts`, `matchers.ts` | The runner and what it plays a scenario file with; a project or a page the writer cannot make; the registrations every browser test loads |
| DSL | `*.dsl.ts` beside its component, `e2e/journey.dsl.ts` | What the writer does and sees, in the [ubiquitous language](../domain/ubiquitous-language.md), as roles and labels, and what it sees it reads as a query of the driver's tree. The app's builds on the graph's and the panel's |
| Protocol driver | `src/test-helpers/drivers/`, `src/ui/test-helpers/vitest-browser.driver.ts` | The `Driver` interface every DSL calls, the accessibility tree as nodes, each runner's implementation of it, and how a printed tree is read and narrowed (`aria-tree.ts`, `narrowing.ts`) |
| Page object | `*.page-object.ts` beside its component | A Locator for each part, by role or label where one exists |
| Measures | `measures.ts` and `frames.ts` in a component's `test-helpers/` | Measuring a part for a style, geometry or timing case: its box, a field's caret, whether it is drawn shown or hidden, and, in `frames.ts`, the boxes sampled frame by frame for motion |

The DSL names what the writer does over the driver interface, so one DSL runs under either protocol driver.

**A helper sits in the `test-helpers/` folder of the nearest folder that holds every file importing it**, other helpers among them: a component's own folder where one component uses it, `src/ui/` where several do, and `src/test-helpers/` for what reaches beyond `src/ui/`, such as `e2e/`, `src/adapters/`, `src/application/` or `src/domain/`. A `test-helpers/` folder holds one file per kind it needs, named for the kind — `measures.ts`, `seed.ts`, `staging.ts` — and a whole file that moves into one keeps its name, such as `recording.ts`. Each folder takes the `*.test.ts` of what it holds.

The helpers in `src/test-helpers/` and `src/ui/test-helpers/` are described beside their modules in [warp.yaml](../../warp.yaml). A component's scenario entry, which plays its `scenarios/` folder, sits in its own `test-helpers/`.

- **A component has one page object, one DSL and one harness.** One that holds another component builds on that component's own, and what the owner lacks is added to the owner's file.
- **A component test reaches markup only through the page object, and acts only through its DSL**, never through `userEvent` or the driver. It asserts with `expect.element` and an aria matcher, and reads style or a box only when the case is about style, geometry or timing. It waits on the page only through `expect.element`; `expect.poll` and `vi.waitFor` are for what the page doesn't show, such as the folder on disk or a stand-in's calls.
- **A page object returns Locators**, each found inside its part and grouped by what the writer does with them, such as a card's `actions`, so a check retries until the page settles.
- **A spec and a DSL find no element; a driver finds one only by role or label**, as [the markup standard](markup.md) says.
- **A DSL imports the driver interface, never a driver.** warp holds each DSL to it, except those in `e2e/`, which share the journeys' reach to the Playwright driver.
- **Staging imports an adapter only as a type.** warp counts a type import as an import, so it lets staging reach `adapters` and cannot tell the two apart.
- **A registration every browser test shares** goes in a file `setupFiles` loads, such as `src/test-helpers/locators.ts`.

## Names and cases

- **A case is a scenario when the recorded tree can show the outcome, and a hand-written test when it cannot**, such as style, geometry or timing.
- **Code in `src/ui/` that touches the DOM is in a `*.dom.ts` file**, and its logic is in a plain file beside it, with a `describe`/`it` test the node project runs. A plain file uses no DOM global and imports no `*.dom.ts`. A component's `*.page-object.ts` and its `*.harness.ts` are test code, and may use DOM globals and reach the component's `*.dom.ts`.
- **A unit test is `describe` and `it`**: the subject, then the behaviour — "it refuses a value that parses but is not a project". The name says what the code does, so the body needs no comment saying it.
- **An `it.each` body holds no conditional.** Each row runs the same steps and the same check, with what differs passed in the table. A case the table cannot drive, such as an attribute present on one row and absent on the others, is a test of its own.
- **A journey is `test`**, named for the scenario it covers whole, because that name is the behaviour the writer sees.
- **An assertion that cannot fail is not a test.** Where nothing the code could do would make it fail, it goes: it reads as a guard while checking nothing.
- **A case over a setting covers a guarantee, not a value.** A setting gets a case only when changing it would quietly lose a guarantee, such as layers importing only inward or the app working offline, and the case shows that outcome failing. A case that reads a setting's value back fails only on a deliberate change and catches nothing, so it is not written. A setting a tool already holds by default passes before anything here exists, so a line left at that default gets no case either.

## Approved scenarios

The harness comes from the [Approved Scenarios](https://lexler.github.io/augmented-coding-patterns/patterns/approved-scenarios/) pattern: an approval file holds the input and the expected output, the runner regenerates it from what it observes, and the execution logic is written once.

- **A scenario file is the story template's acceptance criteria**, copied as agreed: a `Rule:` line, an optional `Sees: the app` line after it, then per scenario a heading and one fenced block holding its steps, each assertion followed by the block the runner observed for it. `Sees: the app` starts a journey's tree at the whole app rather than the graph, and `e2e/scenarios.spec.ts` is what reads it; the entry beside a `scenarios/` folder sets its root in code and does not read the line. A file that adds `Serves: a private build` runs against its own served copy of the build, which its steps can publish a new version into, and `e2e/scenarios.spec.ts` is what reads that line too. A file that does not read as it prints is refused, so what was agreed is never silently rewritten.
- **A step names what plays it**, and a phrase nothing plays or several play is refused.
- **What is observed is what the runner prints**, and a difference is refused as lines; replacing it is what approving means, and an approving run is one played with that option set.
- **Each assertion prints its own block, under it**: one for a Then, and for an And or But under one, read right after that step. A Then that reports nothing is refused, and so is a Given or a When that reports anything. A part a step reports and the tree does not hold is refused, so a record cannot silently empty, and `Then the writer sees` reports the whole tree. The tree does not carry which piece is current, so the line of the card that is current is marked `[current]`.
- **A block holds what its step reported and the lines it sits in, and nothing else**: each reported part with everything under it, below every line it sits in from the top of the tree, so a line shows the piece or the region it sits in. A sibling of a reported line, such as its card's own heading, is not kept. A part that names the part it sits in picks that line among the same-named ones on the page.
- **A step can report a folder or file in the folder the writer chose** instead of page parts, and its block prints that file in full.
- **A tree marks the element that holds focus for the step that asserted focus**, and prints as it always has for a step that asserted none: a marker on a line is a claim that step made, never one it did not.
- **A scenario file is named for what it is about** — `focus-interactions`, `your-words-survive-a-reload` — **and ends `.approved.md`**; its `Rule:` line carries the claim verbatim from the story, so the name stays short while the claim stays exact.
- **Each `scenarios/` folder has one entry beside it**, the `*.component.test.ts` that globs the folder and gives `playScenarioFiles` the driver and that DSL's steps. It generates a test per scenario, so a story adds no hand-written test code. The journeys in `e2e/` have `e2e/scenarios.spec.ts`.
- **Only `./do approve <scenario file>` writes an observed block.** It finds the entry beside the folder and runs that entry with the file named, so only that file records; `./do test` refuses `--update`, and a browser run may write a file only when approving set API allowWrite for it.
- **A scenario file holds one rule**, and a case the format cannot express is a `describe`/`it` test against the same driver, with nothing built for it.
- **A scenario lands in the file for the behaviour it specifies**, whichever story brings it, and that file changes when the behaviour does: a story that extends or changes a recorded scenario quotes it as it will read there, and a story whose scenario restates a recorded one adds none, since a copy can fail only when the original does. The issue is the dated record of what each story asked for; the file holds what is true now.
- **The tree flattens whitespace**, so a facet's text as the writer typed it is carried by a unit test on the storage round trip, not by a scenario's recorded tree.
