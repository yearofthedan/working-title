# 9. How the graph is drawn

Assessed: 2026-12-12

## Context

How is the graph drawn?

- **Movement.** A focus or level change takes under 100 ms and every keystroke renders within one frame, at a design size of about 300 pieces and 2,000 links ([architecture](https://github.com/yearofthedan/working-title/blob/cfe00897c8cc55c21471b1888b8c53ac6f8ed1f3/docs/architecture.md#quality-targets)). Each option was measured on 300 pieces — one story, five beats and 294 scenes — every piece a fixed-size box joined to its parent, with no links across the tree, drawn and redrawn with nothing measured, in headless Chromium, median of 7 runs ([the run](https://github.com/yearofthedan/working-title/issues/100#issuecomment-6386376231)). The keystroke times move by about 8 ms between runs, so they show only that every option is under one frame.
- **Accessibility tree.** A piece is a named boundary, and a wrapper that exists only for layout carries no role and no name ([the markup standard](https://github.com/yearofthedan/working-title/blob/cfe00897c8cc55c21471b1888b8c53ac6f8ed1f3/docs/standards/markup.md)). The approved scenario files record the tree ([record 8](0008-how-tests-show-what-the-writer-sees.md)), so what the graph adds to it is read in a diff.
- **Bundle and dependencies.** The app is static files from one build, which the service worker caches whole on the first load, and it is usable within 2 s ([architecture: parts](https://github.com/yearofthedan/working-title/blob/cfe00897c8cc55c21471b1888b8c53ac6f8ed1f3/docs/architecture.md#parts), [quality targets](https://github.com/yearofthedan/working-title/blob/cfe00897c8cc55c21471b1888b8c53ac6f8ed1f3/docs/architecture.md#quality-targets)). A graph library brings its own bundle and its own release schedule into that.
- **Room for later needs.** Scenes under a beat, links across the tree, and panning once the graph outgrows the screen are needs the graph will meet.

## Options considered

| Option | Movement | Accessibility tree | Bundle and dependencies | Room for later needs |
| --- | --- | --- | --- | --- |
| Nested HTML, laid out by CSS, the joins as pseudo-elements | 26.9 ms first draw, 18.7 ms focus change, 14.2 ms keystroke | A group per piece, and nothing between it and the writer | About 1 KiB, nothing to install | A piece's children are its children in the markup, in order, so a beat's scenes arrive as markup. Panning and links across the tree need coordinates it does not keep |
| Absolute-positioned HTML with SVG lines | 22.7 ms, 9.9 ms, 11.4 ms — the fastest of the three | A group per piece, with the joins in a drawing layer of their own | About 1 KiB, nothing to install | A position per piece, computed and kept: the coordinates panning and links across the tree need |
| React Flow | 48.4 ms, 19.5 ms, 7.6 ms | Wraps the graph in an `application` role, and gives every piece an unnamed `group` | 389 KiB, a framework and its release schedule | Panning, zoom and edge routing are built in |

## Decision

The graph is absolute-positioned HTML, without the SVG lines: every piece is an element kept on the page, as the [markup standard](../standards/markup.md) says, and the UI module writes each one a width, a position and a class. No framework and no layout library draw any of it.

The accessibility tree decided against React Flow. It wraps the graph in an `application` role and gives every piece an unnamed `group`, both against the markup standard, so it lost whatever it gains elsewhere. The movement target separates neither of the plain-HTML options: both are far inside 100 ms at the design size. Room for later needs chose between them: the positioned option keeps a position per piece, which a layout that places each piece afresh on every move needs, and which nested markup does not have.

## Consequences

- Every piece keeps a position the UI works out, so a move can be animated on the same elements, with nothing rebuilt.
- The UI keeps a layout pass in step with the tree, the window's size and each card's size: work CSS layout did before.
- The graph's shape is checked: a piece that moves, renames or loses its group is refused by `./do check` until its approved file is re-approved. A width or a position is not in the tree a scenario records, so the browser test measures those.
- Ruled out: a framework or layout library for the graph, and its bundle on the first load.

## Holds while

- Checked: both plain-HTML options move well inside the movement target at the design size ([architecture](../architecture.md#quality-targets), [the run](https://github.com/yearofthedan/working-title/issues/100#issuecomment-6386376231)).
- Checked: React Flow wraps the graph in an `application` role and gives every piece an unnamed `group`, against the markup standard. Wrong if a graph library meets the standard.
- Assumed: panning and links across the tree can be built on the positions the UI keeps. Wrong if routing links by hand proves costly.
