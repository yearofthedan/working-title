# Components

**Audience:** anyone writing or placing a UI component.
**Purpose:** what a component is built with, where its root element comes from, who places it, how it reports what the writer does, and what it may reach outside it.

- **The UI uses no framework.** Markup is built from lit-html templates ([record 15](../adr/0015-how-a-components-markup-is-built.md)), and the graph is HTML the UI positions itself ([record 9](../adr/0009-how-the-graph-is-drawn.md)).
- **A component builds and returns its root element from a template, and whoever creates it places it.** `rootOf` renders the template into a fragment and returns its first element; the templates and `rootOf` come from [`src/ui/markup/`](../../src/ui/markup/), the one place that imports lit-html. The graph builds its root and its row toolbars with `createElement`, since it draws them a row at a time. The element a component builds carries the tag and role it chose ([markup](markup.md)), the element travels with the component wherever the app places it, and its harness supplies only a place to append it ([testing](testing.md)).
- **A component reports what the writer does through hooks**, the functions its creator passes it.
- **Only start-up, `renderApp`, finds elements of the page.** The app holds where each component goes, so a component is placed without changing it, and its markup is read whole in its own file.
- **A component never looks up, listens on or writes to an element outside its root.** It may read global state, such as focus (`document.activeElement`) and the viewport's size (`window.innerHeight`).
- **A component's `*.dom.ts` exports one function, `render<Component>`, and types.**
- **A component that measures itself is placed first, then asked to draw**, because it can measure only once its element is attached and its parent gives it a size. Its harness does the same.

What would show these rules are wrong: a parent wrapping a component's element in a host of its own to place it, or a component that needs to know where it is placed to work.
