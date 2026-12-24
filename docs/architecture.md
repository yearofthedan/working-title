# Architecture

**Audience:** anyone changing code or deciding where something new belongs.
**Purpose:** shows the shape of the system and how its decisions fit together. Why each technical choice was made is in its [record](adr/README.md); terms are in the [ubiquitous language](domain/ubiquitous-language.md).

working-title is a web app that runs entirely in the writer's desktop browser. The writer chooses once where their projects are kept; each project is a folder there holding readable Markdown, and the app saves their work in browser storage as they type and writes it to the folder in the background. What the writer plans with (piece definitions, their facets, the stages of the method) comes from a method definition the app reads, not from code.

## The layers

The code is split into layers whose dependencies point inward, with storage and the editor behind ports. This is a principle rather than a recorded choice: a well-structured core lets the system evolve, and it stays cheap to test without a browser. Each layer's folder, and which layers it may import, is in [warp.yaml](../warp.yaml).

### UI

What the writer sees and does, drawn in plain HTML and CSS with no framework. Each screen builds what it owns — the project screen its heading and the panel beside the graph, which holds another piece's facets for typing — and hands its heading to the app; the app places that heading, swaps it as one screen replaces another, builds the new version's notification itself, and is the one that starts each screen. The graph arranges the pieces around the current piece, which it holds in memory alone. Each component builds and returns its own element and reports through hooks, and only `main` (`src/*.ts`) finds elements of the page ([components](standards/components.md)). A component builds that element's markup from a lit-html template, imported from `src/ui/markup/lit.ts` ([record 15](adr/0015-how-a-components-markup-is-built.md)); the graph builds its root and its row toolbars by hand, one row at a time. Every sentence and label it shows is in `src/ui/strings/en.ts`, typed by `src/ui/strings/strings.ts`, so the code holds a property path, not the words. Why the graph is drawn in plain HTML and CSS is in [record 9](adr/0009-how-the-graph-is-drawn.md).

### Application

The use cases (move, elaborate, branch, link) and queries (next moves, upstream, what links here).

### Domain

Pieces, facets, links, chapters and the engine that runs a method, named in the ubiquitous language.

### Ports

What the application asks of storage: the **project store**, which loads and saves the project; the **projects folder**, which the writer chooses, and which says whether it is a project's own folder, gives the titles of the projects in it and starts a new project's folder; and the **folder handles**, which keep the projects folder's handle so the app can write in it again after a reload.

### Adapters

The **browser working copy** implements the project store: every change is saved here first, so typing never waits on a file. The **file system folders** adapter implements the projects folder through the browser's folder picker, and, given the projects folder's kept handle, finds a project's own folder in it again where the browser still lets the app write there and the folder's project file names the same title and method. Where the browser would ask again, it says the folder is disconnected and asks the browser when the writer reconnects it. The **folder handles** adapter keeps the projects folder's handle in IndexedDB, so the app finds the folder again after a reload. The app makes each project's **folder** in the projects folder, named after the project's title and holding its project file, and writes each change to it in the background, one Markdown file per piece. When a piece's file holds text the app did not write, the app leaves the file alone until the writer chooses a version ([your folder](product/your-folder.md)). It reads the folder to restore a project the browser no longer holds, and, after a reload, to check that the project's folder still names the same project ([record 11](adr/0011-which-copy-of-the-work-the-app-trusts.md), [record 12](adr/0012-which-format-holds-the-prose.md), [record 14](adr/0014-how-a-projects-folder-is-laid-out.md)).

## Outside the layers

The method definition, start-up and the service worker are not layers.

### Method definition

Snowflake, extended, as data the engine reads. The code never names a method ([record 5](adr/0005-how-the-app-knows-the-writing-method.md)). It is built on the domain's types, so a change to the domain can break it.

### Start-up

Chooses the screen: it builds the notification from `src/ui/notification/`, which waits for a new version, and, where the project's folder is disconnected, the line from `src/ui/folder-connection/` that says so and reconnects it; it takes each screen's own heading, which holds the screen's title and, on a project, the path; it finds the page's `main` and places both before it, then opens the project with the method and the browser working copy — keeping the handle of the folder the writer chooses and, after a reload, writing again in the project's folder inside it where the browser still lets it and the folder names the same project — and calls `renderProject` in `src/ui/project/project.dom.ts`, which hands its heading over through `showHeading`, places the panel it builds beside main, draws the app and returns the function that stops it; or, when no project is open yet, it places the component in `src/ui/your-projects/`, which asks where the writer keeps their projects and starts a project in that folder ([components](standards/components.md)). It sits outside the layers, so it may import each of them and the method definition. The entry registers the service worker, and hands `startApp` the promise a new version resolves and the reload that moves the tab onto it. The words it shows it reads through `src/ui/strings/strings.ts`, as a component does.

### Service worker

Serves the app's own files. The app is static files from one build, and the service worker caches all of it, fonts included, on the first load, so the app opens with no network after that. A new version installs beside the running one and stays waiting: a reload alone does not replace the running one ([service worker lifecycle](https://web.dev/articles/service-worker-lifecycle#waiting)), so it takes over once every tab is closed. It tells the open tab when a new version waits, and the tab moves onto it when the writer reloads from the notification.

## Development environment

The builder's machine, the agents working in worktrees on it, and CI. Code from the package registry and commands from agents run here with the machine's credentials, which the app never holds.

## Problems solved

- **Persistence.** Spans the ports, the browser working copy, the projects folder and the handle the app keeps of it. Each project is a folder holding its project file: every change is saved in the browser first and the pieces are written to the folder in the background, and after a reload where the browser no longer lets the app write in the folder, or the folder's project file names another project, the browser copy is the only one the app keeps up to date until the writer reconnects the folder, which then catches up ([record 11](adr/0011-which-copy-of-the-work-the-app-trusts.md), [record 14](adr/0014-how-a-projects-folder-is-laid-out.md)).

## Constraints

- No backend: no server, no accounts, one writer on one device. ([record 1](adr/0001-whether-the-app-runs-a-server.md))
- Desktop Chromium only, because reading and writing a folder the writer picks needs the File System Access API. ([record 11](adr/0011-which-copy-of-the-work-the-app-trusts.md))

## Quality targets

The attributes for the code are named as in [ISO/IEC 25010:2023](https://webstore.iec.ch/en/publication/90024). Confidence says how sure we are that the target holds today, judged on whether a break is caught early (before it reaches `main`), broadly (on every path it can arrive by) and reliably (by something automatic rather than someone remembering). High is all three; a rating below that says which is missing, and so where a check would raise it.

### For the writer

Design size is about 300 pieces and 2,000 links.

| Attribute | Target | Checked by | Confidence |
| --- | --- | --- | --- |
| Durability | A crash loses at most about 2 s of typing | [`your-words-survive-a-reload`](../e2e/your-words-survive-a-reload.approved.md) | Medium: a reload is checked, a crash mid-typing is not |
| Disaster recovery | The folder is at most about 10 s behind while typing | [`folder-writer.test.ts`](../src/application/folder-writer.test.ts), [`every-piece-is-written-into-the-projects-folder`](../src/ui/scenarios/every-piece-is-written-into-the-projects-folder.approved.md), [`a-reload-keeps-writing-to-the-projects-folder`](../src/ui/scenarios/a-reload-keeps-writing-to-the-projects-folder.approved.md) | Medium: the 2 s pause after a change and the 10 s limit are unit-tested against a fake clock, and a browser run reads a piece's file back after typing and after a reload; neither measures a real project's typing |
| Typing | Every keystroke renders within one frame (16 ms) | nothing yet | Low: no test times a keystroke at the design size |
| Movement | A change of the current piece, such as moving to its parent or children, starts within 100 ms, and every frame of the motion it brings renders within one frame (16 ms), at the design size | nothing yet | Low: nothing times a move or a frame at the design size; the motion a move brings is built, and the test below checks how long it takes, but not the 100 ms or the frame time |
| Motion | Motion meets WCAG 2.2 at AA, and stops when the writer's system asks for reduced motion (2.3.3), as the [motion standard](standards/motion.md) sets out | [`graph.component.test.ts`](../src/ui/project/graph/graph.component.test.ts), [`project.component.test.ts`](../src/ui/project/project.component.test.ts), [`app.component.test.ts`](../src/ui/app.component.test.ts), [`motion.spec.ts`](../e2e/motion.spec.ts) | Medium: every kind of move is timed in the browser — no animation over 400 ms, each easing out — the panel's slide is timed and ends where a resize at rest does, and nothing moves at open or under reduced motion; motion on an action that is not a move, such as a card's field taking focus, is not checked |
| Data | Filtering and querying the whole project takes under 100 ms | nothing yet | Low: no test times a query at the design size |
| Start-up | Usable within 2 s, and fully offline after the first load | [`e2e/offline.spec.ts`](../e2e/offline.spec.ts) | Medium: offline is checked, the 2 s is not |
| Fidelity | Prose survives the round trip to Markdown and back unchanged | nothing yet | Low: the Markdown round trip is not built |
| Accessibility | Meets [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at level AA. The [markup standard](standards/markup.md) sets how elements and their names are written | Review of the accessibility tree each story's approved files record ([record 8](adr/0008-how-tests-show-what-the-writer-sees.md)); the lint's locator rules; [`e2e/contrast.spec.ts`](../e2e/contrast.spec.ts), [`graph.component.test.ts`](../src/ui/project/graph/graph.component.test.ts) | Low: text contrast is checked on the built app on every run, except in an empty field, and on each field rather than on what is shown: a beat's or scene's text while it is not focused sits in an `aria-hidden` layer that [axe-core](https://github.com/dequelabs/axe-core#readme) skips, so only the component test that draws that layer in its field's colour covers it. Beyond that and names, it rests on a reviewer noticing, non-text contrast such as a field's outline, the focus ring and the card edges included. Focus order and keyboard reach on the graph are checked in a browser, but nothing checks them with a screen reader |

### For the code

`./do check` runs the `./do` tasks named here other than `./do add` and `./do mutate`, and the ruleset on `main` requires it ([the workflow](../.github/workflows/ci.yml)).

| Attribute | What it guards against | Standard | Enforced by | Confidence |
| --- | --- | --- | --- | --- |
| Security of the development environment: integrity and resistance | A malicious release running on the machine when it is installed | The release cutoff and trust policy in `pnpm-workspace.yaml`, and the lockfile | pnpm, which applies both on every install ([`trustLockfile`](https://pnpm.io/settings/dependency-resolution#trustlockfile)); `./do add`, which audits a dependency in a scratch copy before it is installed; the dev-skills plugin's [`refuse-a-direct-add`](https://github.com/yearofthedan/snippets/blob/main/plugins/dev-skills/extensions/refuse-a-direct-add.ts); `./do audit` | High: pnpm refuses on every install, whoever runs it. The hook adds an earlier stop for agents only. No page states the policy, which lives in the settings and the scripts |
| Security of the development environment: confidentiality | A credential leaking, committed to the repository or read off the machine by an install script or an agent | none | `./do secrets`, over what is committed | Medium: `./do secrets` refuses a committed credential; nothing keeps one on the machine from an install script or an agent |
| Security of the app: integrity | A compromised dependency shipping into the writer's tab, which holds their manuscript and their folder's permission | as above | The install guards above, `./do audit`, [Renovate](https://docs.renovatebot.com/) on the schedule in `renovate.json`, and CodeQL on `main`; the two runtime dependencies the tab loads, `workbox-window` and `lit-html`, are exact-pinned, and warp refuses `lit-html` outside `src/ui/markup/` | High |
| Modifiability | Moving storage, replacing the editor or changing the method forcing a change in the domain | [The layers](#the-layers), [record 5](adr/0005-how-the-app-knows-the-writing-method.md) | `./do warp` | Medium: `./do check` refuses an import a change brings in that `warp.yaml` does not allow, which holds the direction between domain, application, ports, adapters and UI, the test-helper kinds and the components; nothing checks that a method's words stay out of the domain and the application |
| Testability | Behaviour that can only be checked in a browser, and tests that pass while the code is wrong | [Testing](standards/testing.md), [record 13](adr/0013-where-knowledge-of-the-page-sits-in-test-code.md) | `./do test`; warp in `./do check`, the lint's locator rules and `./do check-names`, which refuse a file in the wrong layer; warp and the lint's DOM-globals rule, which refuse DOM code in a plain `src/ui/` file other than a component's `*.page-object.ts`; the lint over `src/ui/**/*.dom.ts`, which refuses a lookup or listener outside a component, and a literal that shows words of its own; the component-test lint, which refuses a lookup in a `*.component.test.ts` outside its component's page object; review, for a test seen to fail first | Low: a test that passes while the code is wrong is caught only by a reviewer, or by `./do mutate`, which runs [on its own](../.github/workflows/mutate.yml) and which the ruleset does not require |
| Analysability | Code, files and docs an agent takes longer to read or find than it needs to, since agents write most of the code and copy what they find | The dev-skills plugin's [comments rule](https://github.com/yearofthedan/snippets/blob/main/plugins/dev-skills/rules/comments.md); doc openings and file names: none, each check holds its rule | The comments lint, `./do check-comments`, `./do check-names`, `./do check-docs`, `./do check-links` | Medium: the checks cover comments, names, doc openings and links; the rest is review |

## Toolchain

The code is TypeScript on the Node.js version in `.node-version`, installed with pnpm, checked and tested with [Vite+](https://github.com/voidzero-dev/vite-plus#readme) ([record 6](adr/0006-which-tools-check-and-test-the-code.md)), and the journeys of the built app run in [Playwright](https://playwright.dev/docs/intro) ([record 7](adr/0007-what-runs-specs-of-the-built-app-in-a-browser.md)). What the writer sees is tested from scenario files ([record 8](adr/0008-how-tests-show-what-the-writer-sees.md)). `./do` lists every task.
