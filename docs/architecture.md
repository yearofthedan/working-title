# Architecture

**Audience:** anyone changing code or deciding where something new belongs.
**Purpose:** shows the shape of the system and how its decisions fit together. Why each technical choice was made is in its [record](adr/README.md); terms are in the [ubiquitous language](domain/ubiquitous-language.md).

working-title is a web app that runs entirely in the writer's desktop browser. The writer chooses once where their projects are kept; each project is a folder there holding readable Markdown, and the app saves their work in browser storage as they type and writes it to the folder in the background. What the writer plans with (piece definitions, their facets, the stages of the method) comes from a method definition the app reads, not from code.

## The layers

The code is split into layers whose dependencies point inward, with storage and the editor behind ports. This is a principle rather than a recorded choice: a well-structured core lets the system evolve, and it stays cheap to test without a browser. Each layer's folder, and which layers it may import, is in [warp.yaml](../warp.yaml).

### UI

What the writer sees and does, drawn in plain HTML and CSS with no framework ([record 9](adr/0009-how-the-graph-is-drawn.md)). Each component builds its own element and reports through hooks ([components](standards/components.md)). The graph arranges the pieces around the current piece, which it holds in memory alone.

### Application

The use cases (move, elaborate, branch, link) and queries (next moves, upstream, what links here).

### Domain

Pieces, facets, links, chapters and the engine that runs a method, named in the ubiquitous language.

### Ports

What the application asks of storage: the **project store**, which keeps the browser's copy of each project and which one is on screen; the **projects folder**, which the writer chooses; the **folder handles**, which keep that folder's handle so the app can write in it again after a reload; and the **preferences**, which keep how the writer left the app: whether help is shown, and whether the footer is folded.

### Adapters

The **browser working copy** implements the project store: every change is saved there first, so typing never waits on a file. The **file system folders** adapter makes each project's folder in the projects folder and writes each change to it in the background, one Markdown file per piece, leaving a file the writer changed alone until they choose a version ([your folder](product/your-folder.md)). When the browser no longer lets the app write in the folder, or the folder names another project, the browser copy is the only one kept up to date until the writer reconnects the folder, which then catches up ([record 11](adr/0011-which-copy-of-the-work-the-app-trusts.md), [record 12](adr/0012-which-format-holds-the-prose.md), [record 14](adr/0014-how-a-projects-folder-is-laid-out.md)). The **local storage preferences** keep those choices in the browser, and fall back to help shown and the footer open when the browser can't keep or read them.

## Outside the layers

The method definition, start-up and the service worker are not layers.

### Method definition

Snowflake, extended, as data the engine reads. The code never names a method ([record 5](adr/0005-how-the-app-knows-the-writing-method.md)). It is built on the domain's types, so a change to the domain can break it.

### Start-up

Chooses the screen, opens the project with the method and the browser working copy, and places each screen's heading and the footer they share. It is the one place that may import every layer and the method definition.

### Service worker

Caches the whole build on the first load, so the app opens with no network after that. A new version installs beside the running one and waits: a reload alone does not replace it ([service worker lifecycle](https://web.dev/articles/service-worker-lifecycle#waiting)), so it takes over once every tab is closed, or when the writer reloads from the notification that a new version waits.

## Development environment

The builder's machine, the agents working in worktrees on it, and CI. Code from the package registry and commands from agents run here with the machine's credentials, which the app never holds.

## Constraints

- No backend: no server, no accounts, one writer on one device. ([record 1](adr/0001-whether-the-app-runs-a-server.md))
- Desktop Chromium only, because reading and writing a folder the writer picks needs the File System Access API. ([record 11](adr/0011-which-copy-of-the-work-the-app-trusts.md))

## Quality targets

The attributes for the code are named as in [ISO/IEC 25010:2023](https://webstore.iec.ch/en/publication/90024). Where a target has no check yet, the work to add one is in the [backlog](backlog.md).

### For the writer

Design size is about 300 pieces and 2,000 links.

| Attribute | Target | Checked by |
| --- | --- | --- |
| Durability | A crash loses at most about 2 s of typing | [`your-words-survive-a-reload`](../e2e/your-words-survive-a-reload.approved.md), for a reload |
| Disaster recovery | The folder is at most about 10 s behind while typing | [`folder-writer.test.ts`](../src/application/project/folder-writer.test.ts), against a fake clock; [`every-piece-is-written-into-the-projects-folder`](../src/ui/scenarios/every-piece-is-written-into-the-projects-folder.approved.md) and [`a-reload-keeps-writing-to-the-projects-folder`](../src/ui/scenarios/a-reload-keeps-writing-to-the-projects-folder.approved.md), for a file read back |
| Typing | Every keystroke renders within one frame (16 ms) | nothing yet |
| Movement | A change of the current piece, such as moving to its parent or children, starts within 100 ms, and every frame of the motion it brings renders within one frame (16 ms), at the design size | nothing yet |
| Motion | Motion meets WCAG 2.2 at AA, and stops when the writer's system asks for reduced motion (2.3.3), as the [motion standard](standards/motion.md) sets out | [`motion.spec.ts`](../e2e/motion.spec.ts) and the component tests |
| Data | Filtering and querying the whole project takes under 100 ms | nothing yet |
| Start-up | Usable within 2 s, and fully offline after the first load | [`e2e/offline.spec.ts`](../e2e/offline.spec.ts), for offline |
| Fidelity | Prose survives the round trip to Markdown and back unchanged | nothing yet |
| Accessibility | Meets [WCAG 2.2](https://www.w3.org/TR/WCAG22/) at level AA. The [markup standard](standards/markup.md) sets how elements and their names are written | Review of the accessibility tree in each story's approved files ([record 8](adr/0008-how-tests-show-what-the-writer-sees.md)), the lint's locator rules, [`e2e/contrast.spec.ts`](../e2e/contrast.spec.ts) |

### For the code

`./do check` is the one check, and the ruleset on `main` requires it ([the workflow](../.github/workflows/ci.yml)). `./do mutate` runs [on its own](../.github/workflows/mutate.yml) and is not required.

| Attribute | What it guards against |
| --- | --- |
| Security of the development environment: integrity and resistance | A malicious release running on the machine when it is installed. The release cutoff and trust policy are in `pnpm-workspace.yaml`, and a dependency is added only through `./do add` |
| Security of the development environment: confidentiality | A credential leaking, committed to the repository or read off the machine by an install script or an agent |
| Security of the app: integrity | A compromised dependency shipping into the writer's tab, which holds their manuscript and their folder's permission. The runtime dependencies the tab loads are exact-pinned |
| Modifiability | Moving storage, replacing the editor or changing the method forcing a change in the domain ([the layers](#the-layers), [record 5](adr/0005-how-the-app-knows-the-writing-method.md)) |
| Testability | Behaviour that can only be checked in a browser, and tests that pass while the code is wrong ([testing](standards/testing.md), [record 13](adr/0013-where-knowledge-of-the-page-sits-in-test-code.md)) |
| Analysability | Code, files and docs an agent takes longer to read or find than it needs to, since agents write most of the code and copy what they find |

## Toolchain

`./do` lists every task. Why each tool was chosen is in [record 6](adr/0006-which-tools-check-and-test-the-code.md), [record 7](adr/0007-what-runs-specs-of-the-built-app-in-a-browser.md) and [record 8](adr/0008-how-tests-show-what-the-writer-sees.md).
