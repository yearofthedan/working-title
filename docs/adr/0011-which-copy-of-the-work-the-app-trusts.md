# 11. Which copy of the work the app trusts

Assessed: 2026-12-24

## Context

Which copy of the writer's work does the app trust, the browser's or the project's folder, and when does it read the folder?

- **Words never lost.** The first design principle ([product](../product.md#1-your-words-are-never-lost)): a crash loses no more than the durability target allows ([architecture](../architecture.md#quality-targets)), and nothing the writer wrote is overwritten unasked.
- **Instant typing.** Every keystroke renders within a frame; file writes from a browser are asynchronous and slower than that.
- **Cleared storage.** Browsers can clear site storage, through the writer or under storage pressure.
- **Readable prose.** The writer's prose is readable in the folder's files ([your folder](../product/your-folder.md)).
- **Folder access.** Writable folder access exists only in desktop Chromium, through the File System Access API. Access lapses when the last tab closes unless the writer allows it on every visit or has installed the app ([persistent permissions](https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api)).

## Options considered

| Option | Words never lost | Instant typing | Cleared storage | Readable prose | Folder access |
| --- | --- | --- | --- | --- | --- |
| The browser first, written to the folder in the background; the folder read to restore a project and to check before writing | Saved in the browser first; a piece's file is checked before it is written over | Typing never waits on files | Restore from the folder | Each piece's prose is in its file | Chromium only; edits wait in the browser while access lapses |
| The folder is the project, and edits made elsewhere are read back in | Saved in the browser first; a piece changed in both places keeps both | Typing never waits on files | Reopen from the folder, the same path as every open | As above, and edits made elsewhere come back | Chromium only; edits wait in the browser while access lapses |
| The folder as the only store | Nothing saved while access has lapsed | Every save waits on a file write | Fine | Fine | Saving blocks until access is granted |
| A native shell | Fine | Fine | Fine | Fine | Every OS, but a native app to build and ship |

## Decision

Every change is saved in the browser first and written to the project's folder in the background. The app reads the folder to restore a project its browser storage no longer holds, and to check before it writes: that the folder's project file still names the same project and method, where it kept the folder's handle, and that each piece's file still holds what the app last wrote there. What the app offers the writer when a file has changed outside it is a product rule ([your folder](../product/your-folder.md)).

Words never lost and instant typing rule out the folder as the only store. Reading edits back would take edits made elsewhere into the project without the writer choosing them. A native shell meets every force, but a second app to build and ship is more than one builder can carry ([record 1](0001-whether-the-app-runs-a-server.md)).

## Consequences

Typing never waits on the file system. The app keeps, per piece, a digest of the text it last wrote, so it can tell its own writes from a file changed elsewhere. Other browsers cannot keep work in a folder.

## Holds while

- Checked: a file write from the browser is slower than a frame.
- Checked: folder access can lapse between visits ([persistent permissions](https://developer.chrome.com/blog/persistent-permissions-for-the-file-system-access-api)). Wrong once browsers keep it for good, which brings the folder as the only store back as an option.
- Checked: browsers can clear site storage, so the folder has to hold everything a restore needs.
- Decided: the prose is readable in the folder ([your folder](../product/your-folder.md)). Wrong if the product doc changes it.
- Decided: an edit made to a file elsewhere never enters the project unless the writer chooses it ([your folder](../product/your-folder.md)). Wrong if the product doc has edits taken in by themselves, which brings the folder as the project back as an option.
- Checked: a native app is more than one builder can ship ([record 1](0001-whether-the-app-runs-a-server.md)).
- Assumed: writing to the folder in the background keeps up with real typing. Wrong if a real project shows lag or lost writes.
