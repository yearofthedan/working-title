# 12. Which format holds the prose

Assessed: 2026-12-12

## Context

In what format does a project's folder hold the writer's prose and each piece's facets?

- **Formatting.** The work decides which formatting it needs, and the files must keep each one exactly.
- **Readable prose.** The writer's prose is readable in the folder's files, without the app ([your folder](../product/your-folder.md)).
- **Restore source.** The folder is the source for restoring the project ([record 11](0011-which-copy-of-the-work-the-app-trusts.md)), so the format must hold everything the editor can produce.
- **Browser writes.** The app writes files from the browser, through the File System Access API.

## Options considered

| Option | Formatting | Readable prose | Restore source | Browser writes |
| --- | --- | --- | --- | --- |
| Markdown, plus a documented extension for each formatting it has no syntax for | Every formatting the editor offers | Yes; extension syntax shows as markup elsewhere | Yes | Plain text |
| Standard Markdown only, the editor limited to what it holds | Only what Markdown has | Yes | Yes | Plain text |
| The editor's own document format, as JSON | Any | No | Yes | Plain text |
| .docx | Any | Yes, in a word processor | Can't hold the plan's facets | Hard to write from a browser |

## Decision

Prose and facets are Markdown. Where standard Markdown has no syntax for a formatting the editor offers, a documented extension holds it, chosen when the editor first offers that formatting.

Formatting and readable prose decided it. Standard Markdown alone reads best, but it would limit the editor to what Markdown holds, and the work's formatting is the product. The editor's own format holds everything but cannot be read without the app. .docx cannot hold the plan's facets and is hard to write from a browser.

## Consequences

The editor decides the formatting, and the files follow. Formatting beyond standard Markdown shows as markup in other editors. Every extension is documented, so the files can be read without the app.

## Holds while

- Decided: the prose is readable in the folder's files, without the app ([your folder](../product/your-folder.md)).
- Assumed: every formatting the editor offers has a readable Markdown extension. Wrong if a feature such as margin notes cannot be written readably.
- Assumed: the extension syntax stays light enough that the prose still reads plainly. Wrong if a writer opening a file cannot read the prose for the markup.
