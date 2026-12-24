# Your folder

**Audience:** anyone deciding how the writer's work is kept, or wording a scenario about it.
**Purpose:** what the app offers the writer about where their work is kept and what they can do with the files, and why.

The scenarios that show it: [a project starts in a folder of its own](../../src/ui/scenarios/a-project-starts-in-a-folder-of-its-own.approved.md), [every piece is written into the project's folder](../../src/ui/scenarios/every-piece-is-written-into-the-projects-folder.approved.md), [a reload keeps writing to the project's folder](../../src/ui/scenarios/a-reload-keeps-writing-to-the-projects-folder.approved.md), [a file changed outside the app is the writer's to settle](../../src/ui/scenarios/a-file-changed-outside-the-app-is-the-writers-to-settle.approved.md) and [your words survive a reload](../../e2e/your-words-survive-a-reload.approved.md).

## Where the work is kept

The writer chooses one folder, once, where their projects are kept, and the app makes each project's folder inside it, named after its title. Choosing comes first, so every project starts in a folder of its own, and all of a writer's projects sit in one place they can find, back up or sync. A folder chosen for each project as it starts would ask the writer to place every project, and would leave no one place to list them from.

The work stays on the writer's machine: one writer, on one device, with no account, and no network needed after the first load. Keeping work in a folder needs desktop Chromium.

## What the files offer

The writer's prose is readable in the folder's files, in any text editor, without the app. If the app breaks or stops being maintained, the words are still theirs to read.

The files do not offer:

- **Edits that enter the project by themselves.** An edit made to a file in another app enters the project only if the writer chooses it. The app says beside the heading that the piece's file has changed, and shows the file's text in the panel, above the piece's fields. The writer chooses **Keep mine** or, where the file still has the layout the app writes, **Use the file's**. The version not kept is saved as a copy beside the piece's file.
- **The plan's structure outside the app.** Which pieces there are, their order and their links are kept so the project can be restored, not so they read well in another app.
- **One folder from two devices.** Keeping the projects folder in a synced drive backs it up; opening it on a second device is not offered.
