# Your folder

**Audience:** anyone deciding how the writer's work is kept, or wording a scenario about it.
**Purpose:** what the app offers the writer about where their work is kept and what they can do with the files, and why.

The scenarios that show it: [a project starts in a folder of its own](../../src/ui/scenarios/a-project-starts-in-a-folder-of-its-own.approved.md), [every piece is written into the project's folder](../../src/ui/scenarios/every-piece-is-written-into-the-projects-folder.approved.md), [a reload keeps writing to the project's folder](../../src/ui/scenarios/a-reload-keeps-writing-to-the-projects-folder.approved.md), [a file changed outside the app is the writer's to settle](../../src/ui/scenarios/a-file-changed-outside-the-app-is-the-writers-to-settle.approved.md), [a project opens from its folder](../../src/ui/scenarios/a-project-opens-from-its-folder.approved.md) and [your words survive a reload](../../e2e/your-words-survive-a-reload.approved.md).

## Where the work is kept

The writer chooses one folder, once, where their projects are kept, and the app makes each project's folder inside it, named after its title. Choosing comes first, so every project starts in a folder of its own, and all of a writer's projects sit in one place they can find, back up or sync. A folder chosen for each project as it starts would ask the writer to place every project, and would leave no one place to list them from.

The work stays on the writer's machine: one writer, on one device, with no account, and no network needed after the first load. Keeping work in a folder needs desktop Chromium.

## Opening a project from its folder

The folder holds everything the project needs, so a writer whose browser has lost its copy, such as after clearing the browser's data, gets it back: they choose the projects folder again, and choose the project on Your projects. The app writes nothing to the folder as it opens.

What the folder still holds comes back, and what it can't open is named rather than lost:

- **A piece's file that no longer has the layout the app writes**, such as one with a heading of the writer's own, comes back as the piece, empty, with the line that says its file has changed. The file is not written over until the writer chooses, so its text is theirs to copy in.
- **A file the app can't place in the plan**, such as one whose frontmatter was edited, or a second file for the same piece, is left as it is, and a line beside the heading names it: "working-title couldn’t open 1 file in The Ferryman’s folder: beat/Beat 4.md. It’s left as it is."
- **A missing file can't be told from a piece that never was**, since nothing in the folder lists the pieces: a deleted beat comes back as one fewer beat. Scenes whose beat's file is missing come back under a new empty beat at the end, and the line says so.

## What the files offer

The writer's prose is readable in the folder's files, in any text editor, without the app. If the app breaks or stops being maintained, the words are still theirs to read.

The files do not offer:

- **Edits that enter the project by themselves.** An edit made to a file in another app enters the project only if the writer chooses it. The app says beside the heading that the piece's file has changed, and shows the file's text in the panel, above the piece's fields. The writer chooses **Keep mine** or, where the file still has the layout the app writes, **Use the file's**. The version not kept is saved as a copy beside the piece's file.
- **The plan's structure outside the app.** Which pieces there are, their order and their links are kept so the project can be restored, not so they read well in another app.
- **One folder from two devices.** Keeping the projects folder in a synced drive backs it up; opening it on a second device is not offered.
