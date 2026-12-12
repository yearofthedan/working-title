# 7. What runs specs of the built app in a browser

Assessed: 2026-12-12

## Context

What runs the specs that need the built app in a real browser, such as opening offline after the first load?

- **The built app.** The app works with no network after the first load ([your folder](../product/your-folder.md)). Only a build has the whole app in the service worker's precache ([development](https://vite-pwa-org.netlify.app/guide/development)), and opening offline means loading the app, cutting the network, and reloading the page.
- **Agents copy.** Every runner and config beside Vite+ is another pattern to copy wrongly ([record 6](0006-which-tools-check-and-test-the-code.md)).
- **Lock-in.** Every spec, and the writer driver, is written against one runner's API.

## Options considered

| Option | The built app | Agents copy | Lock-in |
| --- | --- | --- | --- |
| Playwright | [Builds and serves the app](https://playwright.dev/docs/test-webserver) before the specs; a spec owns the page and [the context's network](https://playwright.dev/docs/api/class-browsercontext#browser-context-set-offline) | A second runner and config | Specs and the driver import `@playwright/test` |
| Vitest browser mode, inside Vite+ | Runs each test [inside an iframe](https://vitest.dev/guide/browser/#running-tests) of its own page, [served by the Vite dev server](https://vitest.dev/guide/browser/#browser-compatibility); reaching a build means a [custom command](https://vitest.dev/api/browser/commands#custom-playwright-commands) that opens a page through Playwright's `BrowserContext` | Vitest for the test and Playwright's API inside each command: two patterns either way | Specs import `vite-plus/test`, and the commands are written against Playwright's API |

## Decision

Specs that need the built app in a browser run in Playwright.

The built app decided it. Vitest browser mode runs each test inside a frame of its own page, so the test cannot itself be the page that loads the build, goes offline and reloads. Doing that from Vitest means a custom command that opens a page through Playwright's `BrowserContext` and drives it with Playwright's API, so the spec becomes Playwright code called through Vitest. That cancels the lead Vitest browser mode would have on agents copy, since there are two patterns to learn either way, and on lock-in, since the specs depend on Playwright's API either way.

## Consequences

A spec builds the app first, which makes it slower than a test, so what needs no build is tested in Vitest instead ([testing](../standards/testing.md#levels)). Leaving Playwright means rewriting every spec and the writer driver, a cost that grows with each journey.

## Holds while

- Decided: the app works with no network after the first load ([your folder](../product/your-folder.md)), so a spec has to load the build, go offline and reload.
- Checked: Vitest browser mode runs each test inside a frame of its own page ([Vitest](https://vitest.dev/guide/browser/#running-tests)), so a test cannot be that page.
