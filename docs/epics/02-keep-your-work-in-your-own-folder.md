# Epic 2: Keep your work in your own folder

**Audience:** the builder, and anyone slicing this epic into backlog entries or writing a scenario for it.
**Purpose:** what this epic gives the writer, the demo that shows it, and where it stops.

## Outcome

A writer's project lives in a folder they own. The app opens it from there and keeps it up to date as they write. This is what makes the app safe for real writing.

## Demo

1. Open the app, choose where your projects are kept, and start one titled The Ferryman. A folder named after it appears there.
2. Focus beat 2 and type a new line in its paragraph. Open the folder, find beat 2's file, and see that line in it.
3. Clear the browser's data, reopen, and open your project from its folder. Everything comes back.
4. Go back to Your projects, start Salt Road, then open The Ferryman again. It's as you left it.
5. Close the app and open it again. Until you reconnect your folder, the app says plainly that it isn't connected, and one click reconnects it when the browser asks.
6. Open it in Firefox. You're told up front that this browser can't keep your work in a folder.

## Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Your folder catches up within a couple of seconds of you stopping, and is never more than about 10 seconds behind while you type ([target](../architecture.md#quality-targets)).
- Opening from the folder recovers everything that was in it.

## Is

- Starting a project: choose once where projects are kept, then give each one a title, and the app makes its folder there.
- Opening a project from Your projects, whether the browser holds none of it or an older copy.
- Writing every piece to it as a readable file, up to date as you write.
- Telling the writer when a piece's file has changed outside the app, and letting them keep either version ([your folder](../product/your-folder.md#what-the-files-offer)).
- Reconnecting the folder after a reload, and showing when it's disconnected.
- Telling unsupported browsers up front.

## Is not

- Saving as you type within the browser (epic 1).
- Taking in an edit made in another app unless the writer chooses it, even though the files are readable there ([your folder](../product/your-folder.md#what-the-files-offer)).
- Syncing across devices (parked).
- Exporting by hand from browsers without folder access (parked with mobile).

## Risks to resolve

- **Folder access after a reload.** The browser needs a click to grant access again. At stake: a writer who misses that moment may believe their folder is up to date when it isn't.
- **Getting work back from a damaged folder.** Missing files, or files edited by hand. At stake: the writer must get back everything that's still good and be told clearly what isn't. Text the app can't show is kept exactly as written.
- **A piece changed in both places.** At stake: neither version may be lost, and the writer must be told without a dialog over the prose (principle 2).

## Open questions

- None open. Opening another project while the current one has edits not yet written to its folder was settled in #217: each project keeps its own copy in the browser, so those edits stay in it.
