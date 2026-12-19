# Your folder

**Audience:** anyone deciding how the writer's work is kept, or wording a scenario about it.
**Purpose:** what the app offers the writer about where their work is kept and what they can do with the files, and why.

The scenarios that show it: [a project starts in a folder of its own](../../src/ui/scenarios/a-project-starts-in-a-folder-of-its-own.approved.md), [every piece is written into the project's folder](../../src/ui/scenarios/every-piece-is-written-into-the-projects-folder.approved.md), [a reload keeps writing to the project's folder](../../src/ui/scenarios/a-reload-keeps-writing-to-the-projects-folder.approved.md) and [your words survive a reload](../../e2e/your-words-survive-a-reload.approved.md).

## Where the work is kept

The writer chooses one folder, once, where their projects are kept, and the app makes each project's folder inside it, named after its title. Choosing comes first, so every project starts in a folder of its own, and all of a writer's projects sit in one place they can find, back up or sync. A folder chosen for each project as it starts would ask the writer to place every project, and would leave no one place to list them from.

The work stays on the writer's machine: one writer, on one device, with no account, and no network needed after the first load. Keeping work in a folder needs desktop Chromium.

## What the files offer

The writer's prose is readable in the folder's files, in any text editor, without the app. If the app breaks or stops being maintained, the words are still theirs to read.

The files do not offer:

- **Editing elsewhere.** Changing a file in another app does not change the project. The app never writes over a file it did not write, so a change made there is left as it is.
- **The plan's structure outside the app.** Which pieces there are, their order and their links are kept so the project can be restored, not so they read well in another app.
- **One folder from two devices.** Keeping the projects folder in a synced drive backs it up; opening it on a second device is not offered.
