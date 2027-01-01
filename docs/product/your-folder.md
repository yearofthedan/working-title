# Your folder

**Audience:** anyone deciding how the writer's work is kept, or wording a scenario about it.
**Purpose:** what the app offers the writer about where their work is kept and what they can do with the files, and why.

The scenarios that show it: [a project starts in a folder of its own](../../src/ui/scenarios/a-project-starts-in-a-folder-of-its-own.approved.md), [every piece is written into the project's folder](../../src/ui/scenarios/every-piece-is-written-into-the-projects-folder.approved.md), [a reload keeps writing to the project's folder](../../src/ui/scenarios/a-reload-keeps-writing-to-the-projects-folder.approved.md), [a file changed outside the app is the writer's to settle](../../src/ui/scenarios/a-file-changed-outside-the-app-is-the-writers-to-settle.approved.md), [a project opens from its folder](../../src/ui/scenarios/a-project-opens-from-its-folder.approved.md), [a writer goes back to Your projects](../../src/ui/scenarios/a-writer-goes-back-to-your-projects.approved.md), [a writer whose browser can't keep work in a folder is told on arrival](../../src/ui/scenarios/a-browser-without-folders-is-told-on-arrival.approved.md), [your words survive a reload](../../e2e/your-words-survive-a-reload.approved.md), and [a project is open in one window at a time](../../e2e/a-project-is-open-in-one-window-at-a-time.approved.md).

## Where the work is kept

The writer chooses one folder, once, where their projects are kept, and the app makes each project's folder inside it, named after its title. Choosing comes first, so every project starts in a folder of its own, and all of a writer's projects sit in one place they can find, back up or sync. A folder chosen for each project as it starts would ask the writer to place every project, and would leave no one place to list them from.

The work stays on the writer's machine: one writer, on one device, with no account, and no network needed after the first load. Keeping work in a folder needs desktop Chromium. A writer whose browser can't do this is told so when the app opens, and which browsers can, instead of being asked to choose a folder.

## Opening a project from its folder

The folder holds everything the project needs, so a writer whose browser has lost its copy, such as after clearing the browser's data, gets it back: they choose the projects folder again, and choose the project on Your projects. The app writes nothing to the folder as it opens.

What the folder still holds comes back, and what the app can't open is named rather than lost:

- **A piece's file that no longer has the layout the app writes**, such as one with a heading of the writer's own, comes back as the piece, empty, with the line that says its file has changed. The file is not written over until the writer chooses, so its text is theirs to copy in.
- **A piece's file from before the app added one of the piece's fields** comes back with its text and that field empty. It isn't counted as changed, since the writer didn't change it. The file gains the field's section when the writer next changes the piece.
- **A file the app can't place in the plan**, such as one whose frontmatter was edited, or a second file for the same piece, is left as it is, and the app names it: "Couldn’t open 1 file in The Ferryman’s folder: beat/Beat 4.md. It’s left as it is."
- **A missing file can't be told from a piece that never was**, since nothing in the folder lists the pieces: a deleted beat comes back as one fewer beat. Scenes whose beat's file is missing come back under a new empty beat at the end, and the app says so.

## Going back to Your projects

Each project keeps its own copy in the browser, so the writer can go back to Your projects, open or start another project, and find the first as they left it. Changes still waiting to be written go into the project's folder as the writer leaves. Any that can't be written stay in the browser's copy.

- **Opening a project the browser keeps opens the browser's copy**, not the files ([record 11](../adr/0011-which-copy-of-the-work-the-app-trusts.md)). A piece whose file has changed since gets the line that says so. A file for a piece the browser's copy doesn't hold is named and left as it is. A file that can't be read doesn't stop the app writing to the folder; the app then names none.
- **While the projects folder isn't connected**, Your projects lists the projects this browser keeps, and says so. Reconnecting lists everything in the folder.
- **Where the projects folder can't be opened**, such as after it was moved or its drive unplugged, or the browser no longer remembers which one it is, Your projects lists the projects this browser keeps, says why, and offers to choose the folder. Choosing it lists everything in it. A folder that takes more than 2 s to list counts as one that can't be opened, so it can't hold the writer in a project. Only where the browser keeps no projects does the app ask where to keep them, as it does the first time.
- **The app finds a project's folder by its name in the projects folder.** Each row on Your projects shows it, as in "Writing › The Ferryman 2", which also tells two projects with the same title apart.
- **A project's folder that isn't there is for the writer to put back.** The app says where the folder belongs and looks again when asked. It doesn't search for the folder or make another, on the assumption that this is rare. What is typed meanwhile is kept in the browser and written once the folder is found. In an open project, the app says the same when the whole projects folder is gone.
- **Removing a project's folder outside the app doesn't remove the browser's copy.** The project leaves the list while the projects folder is connected, and its copy stays in the browser.

## One window at a time

A project is open in one window at a time, because each window saves the whole project and two would erase each other's words. The window that opened it last has it. The window it was taken from stops writing and says "The Ferryman is open in another window.", with **Use it here**, which opens the project in that window again, including what was written in the other. Opening the app in a second window opens the project last shown, and so takes it, unless the writer has gone back to Your projects since, when the second window opens on Your projects.

Reloading a window opens what that window last showed, a project or Your projects, whatever other windows have opened since. Reloading a window whose project was taken therefore takes it back.

## What the files offer

The writer's prose is readable in the folder's files, in any text editor, without the app. If the app breaks or stops being maintained, the words are still theirs to read.

The files do not offer:

- **Edits that enter the project by themselves.** An edit made to a file in another app enters the project only if the writer chooses it. The app says that the piece's file has changed, and shows the file's text in the panel, above the piece's fields. The writer chooses **Keep mine** or, where the file still has the layout the app writes, **Use the file's**. The version not kept is saved as a copy beside the piece's file.
- **The plan's structure outside the app.** Which pieces there are, their order and their links are kept so the project can be restored, not so they read well in another app.
- **One folder from two devices.** Keeping the projects folder in a synced drive backs it up; opening it on a second device is not offered.
