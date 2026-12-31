# Markup

**Audience:** anyone writing the DOM a page shows.
**Purpose:** what an element is, what its name means to the writer hearing it, and where its words come from, so a page reads as the thing it shows.

- **The element says what the thing is.** A native element comes first: `label`, `fieldset` and `legend`, a heading, a list, a button. An ARIA role is for what no native element covers ([WAI-ARIA, first rule of ARIA use](https://www.w3.org/TR/using-aria/#rule1)).
- **A message that appears without a page load goes into a live region already on the page**: an element, such as one with `role="status"` or `role="alert"`, whose changes a screen reader reads out. A region that arrives with its words in it may not be read out ([MDN, ARIA live regions](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/ARIA_live_regions)).
- **A named element marks a real semantic boundary**, such as one piece and its facets. A wrapper that exists only for layout carries no role and no name.
- **A piece on the graph is one `fieldset`**, its name in the `legend` and its facets inside it.
- **Markup that is good enough is allowed.** A boundary gets a named element when a story shows it, not ahead of time.
- **The words a `*.dom.ts` shows come from the strings file**, [`src/ui/toolkit/strings/`](../../src/ui/toolkit/strings/), and no literal reaches the page: the code holds a property path, not the sentence, whether the word is written in code or in the text or a showing attribute of an `html` or an `svg` template.
- **Text the writer hears as one name or description is written as one template, with its spaces written in it.** A binding supplies a value and no space beside it, so the space between two parts is a space the template writes.
- **The writer's own text goes in child position or as a value, never in an attribute that is a URL, a handler, an id or a style.** A piece's name or a facet's text reaches the page as a text node, a `textContent` assignment or a `.value` assignment, so it changes what the page says and not what it does.
- **Every name in the accessibility tree means something to the writer hearing it**: the method's word or the writer's own text, never a core term or an id, and understandable when reached out of order with its group's name. A reviewer judges this from the tree recorded in the scenario file. What a scenario has to tell apart, the tree tells apart through those names, never through a composed label.
