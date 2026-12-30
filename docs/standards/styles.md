# Styles

**Audience:** anyone writing CSS for the app.
**Purpose:** which file a style goes in, and which CSS features it may rely on.

- **A component's own rules go in `<component>.css` beside its `*.dom.ts`, which imports it**, in one `@scope` rooted on the component's element. A rule for the page's layout, for both headers or for the whole page goes in `src/page.css`.
- **CSS uses only features MDN marks Baseline**, newly or widely available: each feature's MDN page shows its Baseline status at the top ([MDN: Baseline](https://developer.mozilla.org/en-US/docs/Glossary/Baseline/Compatibility)). The app needs desktop Chromium only because the writer's folder needs the File System Access API ([record 11](../adr/0011-which-copy-of-the-work-the-app-trusts.md)), and its styles add no second reason.
