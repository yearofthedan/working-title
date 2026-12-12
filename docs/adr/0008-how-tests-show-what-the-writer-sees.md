# 8. How tests show what the writer sees

Assessed: 2026-12-12

## Context

How are the tests that show what the writer sees written, run and reviewed?

- **Agent-written tests.** Agents write most of the tests here, and the pattern this follows exists because reviewing many of them does not scale: an assertion can be weak and still read as thorough.
- **Two runners.** A behaviour within one page runs in Vitest browser mode; a journey through the built app runs in Playwright ([record 7](0007-what-runs-specs-of-the-built-app-in-a-browser.md)).
- **The agreed text.** What the writer will see is agreed as text before anything is built ([scenarios](../standards/scenarios.md)), and the tests have to read as that text rather than drift from it.
- **Review cost.** A change is reviewed by reading a diff, so what a test asserts should appear in a file the reviewer scans, not only in code.

## Options considered

| Option | Agent-written tests | Two runners | The agreed text | Review cost |
| --- | --- | --- | --- | --- |
| Scenario files, played and approved | The runner's assertions are written once; a case is a file diff | One format, which each runner has to print | The rule and scenarios are the agreed text, and the file is refused unless it reads as it prints | A behaviour change is a few lines of diff in the file |
| Hand-written tests against a printed scenario | Each case hand-writes its steps and its assertions | Both, as the harness around it allows | The scenario is printed to an approved file, but the assertions sit beside it | A weak assertion can be added without the file changing |
| Gherkin with a shared step library | Steps are reused, so a case is short | Both, with a step binding each | Reads as prose, and drifts from the agreed text unless the two are kept in step | A change in wording hides a change in behaviour |

## Decision

What the writer sees is specified in scenario files: the agreed text, which a runner plays against the page and compares with what the file records, refusing a difference. Only an approving run replaces a recorded block. How a file is written, played and approved is in [testing](../standards/testing.md#approved-scenarios).

Review cost and the agreed text decided it: the pattern makes a weak assertion unwritable, because the file holds what was agreed and the runner holds the comparison. Gherkin lost on the drift between a fixed step library and the agreed words; hand-written tests lost because their assertions are what a reviewer cannot see changing.

## Consequences

- Adding a case is a file diff, and a behaviour change shows as a line diff in that file.
- Both runners have to print the same tree format, so a scenario file reads the same whichever runner approved it.
- A runner must be able to hand the tree back and to write the file it read; a runner that could only compare would force a second way to approve.
- The tree normalises whitespace, so a facet's text as typed needs a value-level test.
- Vitest browser mode needs Chromium installed wherever the tests run.

## Holds while

- Checked: agents write most of the tests here, and a weak assertion can read as thorough.
- Decided: what the writer will see is agreed as text before it is built ([scenarios](../standards/scenarios.md)).
- Assumed: a reviewer reads each scenario file's diff. Wrong if approvals get waved through.
- Checked: both runners can print and write the same tree.
