# Backlog

**Audience:** the builder, and any agent that finds work outside the task it was given.
**Purpose:** the work found and not yet done, one entry each, so that finding it costs a line and picking it up needs no ticket.

An agent that finds work outside its task adds an entry and moves on: it does not design the work in the same session. Whoever does an entry deletes it in the commit that does it; git history keeps what was removed.

Each entry is a bold title, a tag, and what was observed:

- `[chore]`: the fix is unambiguous. Do it.
- `[needs investigation]`: something is wrong and the cause is not confirmed. Reproduce it first.
- `[needs design]`: the problem is understood and the fix is a choice. Agree it with the builder first.

## Entries

- **A file changed outside the app stops that piece's write, and the writer is not told** `[needs design]`: the piece write refuses a file it did not write ([record 11](adr/0011-which-copy-of-the-work-the-app-trusts.md)), and nothing yet shows the writer. The direction agreed with the builder: first tell the writer and let them keep either version, saving the other as a copy beside it so nothing is lost; later, a side-by-side view, then merging. Detecting the change needs nothing in the file, since the app keeps what it last wrote; a device id goes into a file only when a view needs to name which device wrote a version, and then it is a random id the app makes.
- **Nothing shows the method engine is generic** `[chore]`: [record 5](adr/0005-how-the-app-knows-the-writing-method.md) needs a second method, shaped differently from the built-in one, to run through the engine unchanged, and none exists; nothing checks that method words stay out of the domain and the application either.
- **Each component builds its markup from lit-html templates** `[chore]`: the builder has agreed to adopt lit-html as a builder. Each `*.dom.ts` in `src/ui/` renders its markup once from a lit-html template with the strings file's words in it, returns that element, and keeps the code that updates it, rather than redrawing from state. A spike over every component passed the tests, the approved trees and the journeys, and found two things the change has to carry. [The strings lint](../lint/words-from-the-strings.ts) passes a word written in a template's text or attribute, so it is extended in the same change. lit's marker comments dropped the space between paired keys in a card's accessible description, which only the [`the-keys-on-the-current-card`](../e2e/the-keys-on-the-current-card.spec.ts) journey caught, so text read as one name or description is written in one flat template. lit-html is added with `./do add`, and a record of the choice, with its options measured, is Proposed in that pull request; [record 9](adr/0009-how-the-graph-is-drawn.md) rules out a framework for drawing the graph, and stands.
- **Refuse unsafe sinks and unneeded lit entry points** `[chore]`: outside `src/ui/lit.ts`, only the root `lit-html` entry is imported, and no other entry (`lit-html/static.js` and the rest) reaches a component; `innerHTML`, `outerHTML`, `insertAdjacentHTML`, `setHTMLUnsafe`, `createContextualFragment`, `srcdoc` and `DOMParser` are refused in `src/ui`; and a template that writes `on*=`, `href`, `src`, `style`, `<script>`, `<foreignObject>` or `<use>` is refused. Observed: no lint bans these today — the only mention of `innerHTML` is in `lint/find-elements.ts`, and that is the page object's actions, not a sink — and the writer's own text is safe only because the code writes it with `textContent` and `.value`, which nothing yet holds it to.
