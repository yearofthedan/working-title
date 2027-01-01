# Components

**Audience:** anyone writing or placing a UI component.
**Purpose:** where a component's root element comes from, who places it and decides its size, what a component may reach outside it, and which folder shared parts go in.

- **A component builds and returns its root element from a template, and whoever creates it places it.** `rootOf` renders the template into a fragment and returns its first element; the templates and `rootOf` come from [`src/ui/toolkit/markup/`](../../src/ui/toolkit/markup/), the one place that imports lit-html. The graph builds its root, the element inside it that holds the rows, and the row toolbars with `createElement`, since it draws them a row at a time. The element a component builds carries the tag and role it chose ([markup](markup.md)), the element travels with the component wherever the app places it, and its harness supplies only a place to append it ([testing](testing.md)).
- **A component lays out what is inside it, and its parent decides where it goes and how much room it gets.** The parent's CSS sets the component's position, its outer margin and any fixed size. The component may fit its content, or change its inside to suit the room it has, for example with a container query. A tag that names a place on the page, such as `<footer>`, belongs to the parent, which may wrap the component in it.
- **Only start-up, `renderApp`, finds elements of the page.** The app holds where each component goes, so a component is placed without changing it, and its markup is read whole in its own file.
- **A component never looks up, listens on or writes to an element outside its root.** It may read global state, such as focus (`document.activeElement`) and the viewport's size (`window.innerHeight`). It reports what the writer does through hooks, the functions its creator passes it.
- **A component's `*.dom.ts` exports one function, `render<Component>`, and types.**
- **A component that measures itself is placed first, then asked to draw**, because it can measure only once its element is attached and its parent gives it a size. Its harness does the same.
- **An action for the whole app goes in `app-actions`, a piece's action on its card, and an action for the panel in the panel.**
- **A component that several components draw goes in the `shared/` folder of the nearest component they all sit inside.** What any component may use and knows nothing about the app, such as an icon, goes in [`src/ui/toolkit/`](../../src/ui/toolkit/), and so do the app's words.

What would show these rules are wrong: a component that needs to know where it is placed to work.
