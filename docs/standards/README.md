# Standards

**Audience:** anyone landing a change here, before they have to ask.
**Purpose:** the conventions a change has to satisfy, one page per subject.

What belongs here is a convention on an artefact you read: a commit, a pull request title or body, a file's name, the words in the UI. Each page says what to do, and links whatever backs it up.

What belongs elsewhere:

| It is | It goes in |
| --- | --- |
| How a session behaves — check a claim before asserting it, work only from an agreed issue | `.omp/RULES.md`, `AGENTS.md`, the skills and the [dev-skills plugin](https://github.com/yearofthedan/snippets/tree/main/plugins/dev-skills)'s rules, where it binds without being looked up |
| How to write anything, and when a comment has value | the [dev-skills plugin](https://github.com/yearofthedan/snippets/tree/main/plugins/dev-skills)'s rules, shared with the builder's other projects |
| What a machine enforces — a ruleset, a check | the check, whose message names the standard it enforces; the standard states the rule and names no check |

## Pages

- [Commits and merges](commits.md): a plain imperative subject, and a push to `main` once the check passes.
- [Components](components.md): where a component's root element comes from, who places it and decides its size, what it may reach outside it, and which folder shared parts go in.
- [Markup](markup.md): what an element is, what its name means to the writer hearing it, and where its words come from.
- [Motion](motion.md): when the app may move something, how long it may take, and when nothing moves.
- [Notifications](notifications.md): where a message about a project, its files or the app goes.
- [Scenarios](scenarios.md): what each of a story's Given, When and Then lines holds, the words it uses, and which file it is written into.
- [Styles](styles.md): which file a style goes in, and which CSS features it may rely on.
- [Testing](testing.md): a test beside its code, the level each starts at and the name it takes, what runs each, and approved scenarios.
- [UI wording](ui-wording.md): how a message says what happened, and when the app is named.
