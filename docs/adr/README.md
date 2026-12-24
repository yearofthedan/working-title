# Architecture decision records

**Audience:** anyone who needs to know why a technical choice was made, before changing it or what rests on it.
**Purpose:** records each technical choice made between real alternatives, on the facts known when it was last assessed, and the facts it holds while.

How to decide whether a choice needs a record, and how to write or reassess one: [the writing-adrs skill](https://github.com/yearofthedan/snippets/blob/main/plugins/dev-skills/skills/writing-adrs/SKILL.md). Follow a record's decision and don't re-argue it. If a fact in its Holds while is no longer true, say which one, and propose a reassessment.

| # | Question | Decision |
| --- | --- | --- |
| [1](0001-whether-the-app-runs-a-server.md) | Whether the app runs a server | No server, no accounts, no network after the first load |
| [5](0005-how-the-app-knows-the-writing-method.md) | How the app knows the writing method | A method definition, read by a generic engine |
| [6](0006-which-tools-check-and-test-the-code.md) | Which tools check and test the code | Vite+ |
| [7](0007-what-runs-specs-of-the-built-app-in-a-browser.md) | What runs specs of the built app in a browser | Playwright |
| [8](0008-how-tests-show-what-the-writer-sees.md) | How tests show what the writer sees | Scenario files, played and approved |
| [9](0009-how-the-graph-is-drawn.md) | How the graph is drawn | Absolute-positioned HTML, no framework or layout library |
| [11](0011-which-copy-of-the-work-the-app-trusts.md) | Which copy of the work the app trusts | The browser first, written to the folder in the background; the folder read to restore a project and to check before writing |
| [12](0012-which-format-holds-the-prose.md) | Which format holds the prose | Markdown, with a documented extension where it has no syntax |
| [13](0013-where-knowledge-of-the-page-sits-in-test-code.md) | Where knowledge of the page sits in test code | The DSL, over one driver interface with an implementation per runner |
| [14](0014-how-a-projects-folder-is-laid-out.md) | How a project's folder is laid out | A file per piece, in flat folders by type, its structure in its frontmatter |
| [15](0015-how-a-components-markup-is-built.md) | How a component's markup is built | lit-html templates, one entry point |
