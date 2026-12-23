# Epic 11: Try it with a sample project

**Audience:** the builder, and anyone slicing this epic into backlog entries or writing a scenario for it.
**Purpose:** what this epic gives the writer, the demo that shows it, and where it stops.

## Outcome

A writer new to the app can open a short sample novel and see the method at work, from a one-sentence story to drafted prose, before starting their own.

## Demo

1. Open the app for the first time. It offers three ways in: start a project, open a project, or open the sample. Open the sample.
2. The graph shows the sample's story sentence, its five beats and their scenes. Two beats are planned down to a page; the others stop at a paragraph, and the next moves point at those gaps.
3. Focus on the inn scene. Read its prose. Its point-of-view character and its place are linked, the theme is in view, and a note sits on its second paragraph.
4. Open chapter 1 and read it through, scene into scene.
5. Rewrite Disaster 1's sentence. Reset the sample. The sentence is as it was.
6. Start your own project. The sample stays out of it and out of your folder. Open the sample again from the start screen: it is still there.

## Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- The sample opens with every change to the method or the way work is stored, checked automatically on every build ([target](../architecture.md#quality-targets)).
- Opening the sample on first run fits inside the two-second cold start ([target](../architecture.md#quality-targets)).

## Is

- An original short novel written for the app: five beats, about twelve scenes, a small cast and a few places, with three scenes drafted.
- Every stage of the method filled somewhere in the sample, and something from every v1 epic in view: theme, places, characters, links, notes, chapters.
- Unfinished on purpose, so guidance and next moves have real gaps to point at.
- Offered on first run beside starting and opening a project (epic 2), and openable any time from the start screen.
- Editable like any project, with a reset back to the original.
- Kept apart from the writer's own projects and their folder.

## Is not

- A guided tour or tutorial overlay, even though the sample teaches by example (after v1: a tour through the sample; until then the guided pass in epic 3 does the teaching).
- A choice of samples by genre, even though one sample sets the tone (after v1).

## Risks to resolve

- **Keeping the sample in step as the app grows.** Every later change to the method or to how work is stored must still open it. At stake: a broken sample is the first thing a new writer sees.
- **A sample worth reading.** A short story good enough to show the method without pulling attention from it. At stake: a thin sample makes the method look thin.
