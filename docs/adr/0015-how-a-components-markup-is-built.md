# 15. How a component's markup is built

Assessed: 2026-12-17

## Context

How is the markup a component shows built, and what keeps building it cheap as the writer types and moves?

- **The shape the code already has.** A component builds its root element and returns it; whoever creates it places it, and only start-up finds elements of the page ([components](../standards/components.md)). Markup is built once and updated after that: the UI writes each card's width, its position and its class, and a field's text changes as the writer types ([record 9](0009-how-the-graph-is-drawn.md)). Building markup is a small part of what the UI does, and nothing rebuilds a whole component to show a change.
- **The words come from the strings file.** No literal reaches the page: the code holds a property path, and a word written in a `*.dom.ts` is refused ([markup](../standards/markup.md)). Where markup is written, the lint has to see its words to refuse them, and a word spread over several nodes of markup is where that gets hard.
- **The accessibility tree.** A piece is one named `fieldset`, its name in the `legend`, and a wrapper that exists only for layout carries no role and no name ([markup](../standards/markup.md)). What the tree holds is what the approved scenario files record, so a node added between a name and the thing it names is refused ([record 8](0008-how-tests-show-what-the-writer-sees.md)).
- **Movement and start-up.** A change of the current piece starts within 100 ms and every frame renders within one frame, at about 300 pieces; the app is usable within 2 s, and offline after the first load ([architecture](../architecture.md#quality-targets)). A builder that is slow at the design size, or heavy in the first bundle, misses one of those.
- **Integrity.** The writer's tab holds their manuscript and their folder's permission, so every runtime dependency is code that can reach both; the install guards, `./do audit`, Renovate and CodeQL are what keep that in hand ([architecture](../architecture.md#for-the-code)). The app has one runtime dependency, the service worker client, so a builder becomes the second.

The figures below come from a probe in a throwaway checkout of commit `0528272`, which is not kept in the repository: `bun build --minify` of an entry importing `html`, `svg`, `render` and `static.js` gave the bundle sizes; 300 cards built in headless Chromium, three runs each, gave the timings; and the lockfile diff after `./do add lit-html` gave the resolution.

## Options considered

| Option | The words | Accessibility tree | Movement at the design size | Bundle and runtime dependencies |
| --- | --- | --- | --- | --- |
| Hand-written `createElement` | A word is a literal in the code that names one node, and the lint reads literals | The elements the code writes, node by node | 300 cards built in 1.2, 1.5 and 3.8 ms | Nothing added |
| lit-html templates | A word sits in a template's text or attribute, where one lint over the template reads the markup, its words and its bindings together | The template's own elements; a rendered fragment's first child is a marker comment | 300 cards built in 2.3, 2.8 and 4.2 ms | 8,218 B, 3,628 B gzip for `html`, `svg`, `render` and `static.js`; a second runtime dependency, and `@types/trusted-types` type-only |
| A tagged template of our own | As lit-html | Not measured; would be written here | Not measured: it would be written here | Nothing added |

## Decision

Each component builds its markup from a lit-html template, and returns the element that template built; the code that updates the element afterwards stays. The graph is the exception: it builds its root and its row toolbars with `createElement`, since it draws them a row at a time ([components](../standards/components.md)). `src/ui/toolkit/markup/lit.ts` is the one file that imports lit-html, and every other file imports its templates from there.

Both measured options are far inside the movement target at the design size, 2.3–4.2 ms through lit-html and 1.2–3.8 ms by hand, so movement decides neither. The words decide it: a template holds the markup, its words and its bindings in one expression, so the lint reads a word where the markup is written, and a word is refused as one rule rather than a rule per node. The bundle is small against the start-up target, and a second runtime dependency is what the integrity row's guards already cover. A tagged template of our own would reproduce what lit-html already does, with code to write and keep; it is not measured.

lit-html turns a template into elements; [record 9](0009-how-the-graph-is-drawn.md) stands, and the UI still writes each card's width, its position and its class.

## Consequences

- A word written in a template is refused by the strings lint, so the strings file stays the only place a word is written.
- Spaces in text read as one name or description are characters in the template that writes it, and the card's keys line is one flat template with them in it; a template's whole description is checked against the approved card scenario and the keys journey.
- lit-html is imported from `src/ui/toolkit/markup/lit.ts` alone, so a version change, or replacing it, touches one file.

## Holds while

- Checked: the production bundle of `html`, `svg`, `render` and `static.js` is 8,218 B, 3,628 B gzip (the probe: `bun build --minify` over that checkout's tree). Wrong once the app's own bundle pushes the 2 s start-up target out.
- Checked: building 300 cards takes 2.3–4.2 ms through lit-html and 1.2–3.8 ms by hand (the same probe, one process per run), both far inside the movement target. Wrong if a built app at the design size misses 100 ms.
- Checked: lit-html resolves to itself and `@types/trusted-types` alone, which is type-only, so the app's runtime dependency count moves by one (the same probe). Wrong once the resolution brings in a runtime package, which puts the integrity row of [architecture](../architecture.md#for-the-code) in front of the builder.
- Decided: the graph is drawn in absolute-positioned HTML the UI computes, with no framework ([record 9](0009-how-the-graph-is-drawn.md)). Wrong if a framework is adopted for the graph.
- Checked: the card's keys line keeps the spaces in its described text, as one flat template and as the spike's loop of bindings reconstructed, so the spike's report of a dropped space is not reproduced; the approved card scenario ([`beside-the-graph.approved.md`](../../src/ui/project/scenarios/beside-the-graph.approved.md)) and [`the-keys-on-the-current-card`](../../e2e/the-keys-on-the-current-card.spec.ts) check it. Wrong if a missing space reaches the description.
