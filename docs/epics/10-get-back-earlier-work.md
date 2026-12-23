# Epic 10: Get back earlier work

**Audience:** the builder, and anyone slicing this epic into backlog entries or writing a scenario for it.
**Purpose:** what this epic gives the writer, the demo that shows it, and where it stops.

## Outcome

A writer can get back what they lose: anything removed stays readable in the trash until they empty it, and earlier versions of anything they wrote can be read and restored, in the app and from their folder.

## Demo

1. Remove Disaster 2, confirming that its three drafted scenes go with it. Open the trash. Disaster 2 is at the top with its scenes. Open the first scene, read its prose and copy a paragraph.
2. Rewrite the inn scene's opening paragraph. Open the scene's history. Earlier versions are listed by time. Open yesterday's and read it.
3. Restore yesterday's version. The prose is as it was, and today's version is in the history too.
4. Do the same for Disaster 1's page: open its history, and restore last week's version.
5. Clear the browser's data and get your work back from the folder. The trash and every history come back with it.
6. Delete one scene from the trash for good, confirming. Then empty the trash, confirming. Both are gone from the app and from the folder.

## Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Keeping history never slows typing: every keystroke still appears within a frame ([target](../architecture.md#quality-targets)).
- Opening the trash or a history, and restoring a version, feels instant, under a tenth of a second, at the [design size](../architecture.md#quality-targets) of about 300 pieces.

## Is

- Removing anything sends it, with everything under it, to the trash.
- The trash as its own view: removed pieces newest first, each one's text readable and ready to copy.
- Deleting a piece from the trash, or emptying it, both asking first: the one way something is gone for good, from the folder too.
- Earlier versions of the text in every stage, from a story sentence to a scene's prose, taken when you pause on a piece, thinned as they age, and listed by time.
- Reading an earlier version and restoring it, with the current one kept in the history.
- The folder copy keeping the trash and the histories, the histories apart from the work itself.

## Is not

- Putting a removed piece back where it was, even though the trash keeps it; its text is there to copy (after v1, if writers need it).
- Comparing two versions word by word, even though versions are listed (after v1).
- Starting a deliberate redraft or an alternative version of a scene, even though versions are kept (after v1: Redraft a scene).
- Undo history kept after the app closes, even though the writing surface has undo while you work (the history covers it).

## Risks to resolve

- **When versions are taken and how long they are kept.** Starting point: a version when you pause on a piece, thinned to one a day and then one a week, kept for about three months. At stake: too few, and the version the writer needs is not there; too many, and the history is unreadable and the folder grows without limit.
