# Roadmap

**Audience:** the builder, and anyone working out what to build next or writing a backlog entry for an epic.
**Purpose:** the epics not yet built, in the order they are planned, and what is planned after them. It holds plans, not what the app does: that is in [product](product/) and the scenarios it links.

An epic is a chunk of the product a writer could watch working: its outcome, a demo, when it is done, what it is and is not, and the risks to settle before building goes past them. The work to build one goes in the [backlog](backlog.md). Once an epic's demo works, it is deleted from this page; anything in it still worth knowing, such as why something was left out, moves to [product](product.md) or a decision record first.

Epics are numbered in their planned order. Epic 1, Plan on the graph, is built.

## Epic 2: Keep your work in your own folder

### Outcome

A writer's project lives in a folder they own. The app opens it from there and keeps it up to date as they write. This is what makes the app safe for real writing.

### Demo

1. Open the app, choose where your projects are kept, and start one titled The Ferryman. A folder named after it appears there.
2. Focus beat 2 and type a new line in its paragraph. Open the folder, find beat 2's file, and see that line in it.
3. Clear the browser's data, reopen, and open your project from its folder. Everything comes back.
4. Reload. When the browser asks, one click reconnects your folder, and until then the app says plainly that it isn't connected.
5. Open it in Firefox. You're told up front that this browser can't keep your work in a folder.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Your folder catches up within a couple of seconds of you stopping, and is never more than about 10 seconds behind while you type ([target](architecture.md#quality-targets)).
- Opening from the folder recovers everything that was in it.

### Is

- Starting a project: choose once where projects are kept, then give each one a title, and the app makes its folder there.
- Opening a project from Your projects, whether the browser holds none of it or an older copy.
- Writing every piece to it as a readable file, up to date as you write.
- A piece's file changed outside the app is never written over: the writer is told, and keeps both versions.
- Reconnecting the folder after a reload, and showing when it's disconnected.
- Telling unsupported browsers up front.

### Is not

- Saving as you type within the browser (epic 1).
- Taking in edits made to the files in another app, even though the files are readable there ([your folder](product/your-folder.md#what-the-files-offer)).
- Syncing across devices (parked).
- Exporting by hand from browsers without folder access (parked with mobile).

### Risks to resolve

- **Folder access after a reload.** The browser needs a click to grant access again. At stake: a writer who misses that moment may believe their folder is up to date when it isn't.
- **Getting work back from a damaged folder.** Missing files, or files edited by hand. At stake: the writer must get back everything that's still good and be told clearly what isn't. Text the app can't show is kept exactly as written.
- **A piece changed in both places.** At stake: neither version may be lost, and the writer must be told without a dialog over the prose (principle 2).

### Open questions

- None open. Opening another project while the current one has edits not yet written to its folder was settled in #217: each project keeps its own copy in the browser, so those edits stay in it.

## Epic 3: Plan a pass

### Outcome

A writer can plan a whole pass of their story with the method leading the way. Each stage says what it asks for, the piece above stays in view, the next stage is offered as a move, and their characters are planned alongside the story, as Snowflake has them.

### Demo

1. Focus the story. Its sentence stage reads "Your whole story in one line, under about 25 words." Write the sentence.
2. The story now offers two moves: write its paragraph, and add characters. Write the paragraph in five sentences, then split each out into a beat. Each beat is offered a tag, Setup, Disaster 1, Disaster 2, Disaster 3 or Ending, and a tagged beat shows that tag's guidance.
3. Focus the beat tagged Disaster 1. The story sentence sits above it. Write its sentence, then take the offered move to grow it into a paragraph, then into a page.
4. With the page written, the beat tagged Disaster 1 offers to list its scenes. Add a scene and fill in What happens, leaving POV empty. The list line still counts as done.
5. Go up to the story, then add characters. Fill in Name and Motivation in the summary, leave the other prompts empty, and see the description offered next. The character appears on the graph, beside the story tree rather than in it.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Every stage of the story, its beats, scenes and characters has settled guidance and prompts in the [method definition](domain/snowflake-extended.md), replacing the placeholders.
- Moving around, focusing and moving to a piece's parent or children still feel instant, under a tenth of a second, at the [design size](architecture.md#quality-targets) of about 300 pieces, counting characters.

### Is

- Each stage's instruction, shown in the stage.
- Prompts within a stage, such as POV and What happens for a scene. Any prompt can be left empty or cleared.
- The piece above, shown alongside the focused piece: a scene shows its beat's furthest stage, a beat shows the story sentence, and a character shows the story sentence.
- Next moves on the focused piece: the stages now open to it, and the tags no beat carries yet.
- The story's paragraph, split into beats one sentence at a time.
- Tags the story offers its beats, each with its guidance. A beat may carry any of them, or none.
- Characters: creating them, working through their stages, and seeing them on the graph.

### Is not

- Places and themes, even though they sit beside characters in Snowflake, extended (epic 4).
- POV pointing at a character, even though the POV prompt is there. It stays plain text until links arrive (epic 7).
- A scene's characters shown alongside it, even though context is shown (epic 7).
- "Draft here" as a move, even though moves are offered (epic 5).
- Moves that come from links, such as "this character has no description yet" (after v1).
- Changing the stages or their guidance, even though they are data (deferred with modify the flow).

### Risks to resolve

- **Guidance that helps rather than nags.** What each stage says, and how much room it takes. The same holds for a tag's guidance on a beat, and for a tag offer the writer dismissed: whether it stays gone. At stake: wording the writer learns to skip is noise on every screen, and too little leaves them facing a blank box.
- **Splitting a facet into children.** How a split part shows inside the parent's facet. How the writer picks the text to split, whether one part per sentence is offered, and whether a tag is offered during the split. What an edit, a paste or the caret does at a part's edge, and one undo across both places a part shows. Where a child added from the graph puts its part. At stake: if the paragraph and its beats ever disagree, the writer stops trusting both and keeps the beats by hand.
- **Characters on the graph.** Where pieces outside the story tree sit. At stake: the graph must stay readable and instant with them, without the cast crowding the story, and leave room for places, which follow in epic 4.

## Epic 4: Places and theme

### Outcome

A writer can say where their story happens and what it is about. Places and themes are planned beside the characters, outside the story's tree.

### Demo

1. From the story, take the offered move to add places. Add The inn. Its description stage asks for a place the story uses. Write it.
2. Add a second place, The harbour. Both places appear on the graph beside the characters, outside the story tree.
3. Add a theme, Loyalty, and describe what the story explores about it.
4. Add a second theme, Inheritance. Both themes appear on the graph beside the characters and places.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- The places and themes stages have settled guidance in the [method definition](domain/snowflake-extended.md), replacing the placeholder.
- Moving around, focusing and moving to a piece's parent or children still feel instant, under a tenth of a second, at the [design size](architecture.md#quality-targets) of about 300 pieces, counting characters, places and themes.

### Is

- Places: creating them, writing their description, and seeing them on the graph.
- Themes: creating them, writing their description, and seeing them on the graph.

### Is not

- Linking a theme to the pieces that carry it, even though themes are pieces (epic 7, with links).
- A theme judging scenes, even though themes are on the graph (an open question, after v1).
- Scenes pointing at their places, even though places exist (epic 7).

### Risks to resolve

- **Themes on the graph without crowding it.** Where they sit beside characters and places. At stake: the graph must stay readable and instant with them.

## Epic 5: Draft a scene

### Outcome

A writer can draft their novel's prose inside the plan, one scene at a time, with the formatting a novel needs, while the plan stays in reach.

### Demo

1. Focus a scene under Disaster 1 whose list line is written. "Draft here" is offered. Take it, and a full writing surface opens with Disaster 1 in view above it.
2. Write a few paragraphs. Put a word in italics, a sign on a door in small capitals, and a line of verse centred.
3. Clear the browser's data and get your work back from the folder. The prose comes back with its italics, small capitals and centred line intact.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Every keystroke appears within a frame, in a long scene as well as a short one ([target](architecture.md#quality-targets)).
- Every formatting the writing surface offers comes back exactly from the folder ([target](architecture.md#quality-targets)).

### Is

- A full writing surface for a scene's prose, offered as "draft here" once the scene's list line is written.
- The formatting a novel needs: italics, bold, small capitals and centred lines, each kept exactly in the folder.

### Is not

- Chapters, even though a novel is read in them (epic 6).
- Naming a character in the prose so the scene links to them, even though you are writing about them (linking by hand is epic 7; linking from prose comes after v1).
- Jumping from the draft to its beat or a character to change them, even though the beat is in view (epic 8).
- Exporting a manuscript for an editor, even though the prose is written (not yet scoped).
- Page layout such as indents, spacing and fonts, even though it is a manuscript (applied at export, never stored).

### Risks to resolve

- **Formatting that comes back exactly.** Every formatting the writing surface offers has to survive the folder copy unchanged. At stake: a writer who gets their work back and finds italics or small capitals lost or altered stops trusting the folder.

## Epic 6: Shape chapters

### Outcome

A writer can gather drafted scenes into chapters in the order the book will be read, without disturbing the plan, and read a chapter as one continuous text, stepping into any scene to change it.

### Demo

1. Draft two scenes under Disaster 1. Each starts as a chapter of its own.
2. Join them into one chapter and open it. Their prose reads as one continuous text, with a scene break between them.
3. Move a scene from Disaster 2 to the start of that chapter. On the graph it still sits under Disaster 2.
4. Reading the chapter, click a sentence in the second scene. That scene opens at that sentence. Change it, step back up, and the chapter is where you left it, with the change in place.
5. Split the chapter in two, give each a title, and put the chapters in order.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Opening a chapter, stepping into a scene and stepping back feel instant, under a tenth of a second, in a long chapter as well as a short one ([target](architecture.md#quality-targets)).

### Is

- Chapters: every new scene starts in a chapter of its own, and the writer can join, split, title and order chapters and move scenes between them.
- Manuscript order kept separate from the plan, so regrouping chapters never moves a scene in the story tree.
- Reading a chapter as one continuous text with scene breaks, and stepping from any passage into its scene to change it, then back to the same place.

### Is not

- Typing inside the chapter itself, even though it shows all the prose. Changes happen in the scene (decided 2026-10-07; revisit if stepping in proves awkward in real use).
- Exporting the chapters as a manuscript, even though they are in reading order (not yet scoped).
- Page layout such as indents, spacing and fonts, even though it is a manuscript (applied at export, never stored).
- Seeing on the graph which scenes are drafted, even though chapters gather drafted prose (after v1: see the shape).

### Risks to resolve

- **Landing in the right place.** Stepping from a passage into its scene and back again. At stake: a writer who loses their place each time stops reading in chapters at all.
- **Long chapters staying fast.** At stake: a chapter that is slow to open or scroll defeats reading the book through.

## Epic 7: Bind pieces

### Outcome

A writer can tie pieces together, such as who appears in a scene and where it is set, see those ties beside whatever they focus, and catch a new character or place mid-draft without losing it or their place in the prose.

### Demo

1. Focus a scene under Disaster 1. Link Mara and The inn to it. Both now show beside the scene.
2. Fill in the scene's POV by choosing Mara.
3. Focus Mara. The scenes she appears in show beside her, and on the graph her links are drawn to them.
4. Back in the scene's prose, a ferryman turns up mid-sentence. Add a character from here, named the ferryman. He is created already linked to this scene, and the cursor is still where it was.
5. Remove the link between Mara and the scene. It is gone from both sides.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Showing a piece's links, beside it and on the graph, feels instant, under a tenth of a second, at the [design size](architecture.md#quality-targets) of about 300 pieces and 2,000 links.
- Getting work back from the folder brings back every link.

### Is

- Linking any two pieces by hand, and removing a link.
- POV choosing a character from the cast, which links the scene to them.
- A focused piece's links shown beside it, and drawn on the graph for that piece only.
- Adding a character or place from wherever you are, linked to the focused piece from the start, without leaving the prose.
- A character or place added this way sits on the graph with the others from the start, like any other character or place.

### Is not

- Linking by typing a name in the prose, even though you are writing the name (after v1: assisted linking).
- Every link drawn on the graph at once, even though the links exist (after v1: dense relationship web).
- Moves suggested from links, such as "this character has no description yet" (after v1).
- Changing a linked piece and landing back in the draft, even though the link is right there (epic 8).

### Risks to resolve

- **Adding a piece without breaking the draft.** At stake: if adding a piece mid-sentence pulls the writer out of the prose, they stop adding and the idea is lost.
- **Links without clutter.** What shows beside a piece and on the graph when a character appears in forty scenes. At stake: context the writer cannot scan is no context at all.

## Epic 8: Replan from the draft

### Outcome

When drafting teaches the writer something, they can change the plan above the scene, or any character or place in it, straight from the draft, and be back in the prose where they left off.

### Demo

1. Drafting the inn scene, you realise Mara wouldn't trust the ferryman yet. From the draft, open Disaster 1's page and rewrite the line about the crossing. You land back in the prose with the cursor where you left it, and the beat shown above the draft has the new wording.
2. From the same draft, open the story sentence, change a word, and land back.
3. Open Mara, who is linked to this scene, and change her motivation. Land back.
4. Open The inn and add a line to its description. Land back, mid-sentence, where you were.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Going from the draft to a piece and back feels instant, under a tenth of a second, at the [design size](architecture.md#quality-targets) of about 300 pieces.
- The writer always lands back at the same cursor and scroll position in the prose.

### Is

- From a scene's draft, opening any piece above it (its beat, the story) or linked to it (its characters and places), changing it, and landing back in the prose where you were.
- The draft's context showing each change as soon as you are back.

### Is not

- Seeing what else a plan change affects across the novel, even though you just changed the plan (deferred: ripple).
- Reaching pieces that are neither above the scene nor linked to it, even though the draft is open (the graph and focus reach any piece, without the way back, epic 1).
- Replanning straight from the chapter view, even though you read there (step into the scene first, epic 6).

### Risks to resolve

- **Leaving the draft without losing the thread.** Whether the piece opens in place of the draft or beside it, and how the way back is shown. At stake: if changing the plan feels like leaving the draft, the writer stops doing it and the plan goes stale, which is the loop the product exists for.
- **Showing what a change affects.** How the app points out, quietly, what a changed facet affects. At stake: too loud and every edit nags; too quiet and the plan drifts from the draft without the writer seeing it.

## Epic 9: Leave yourself notes

### Outcome

A writer can leave themselves notes on passages of prose, or on a whole character, place, beat or scene, find them all again for a revision pass, and delete them once dealt with.

### Demo

1. Reading chapter 1, select Mara's line "I knew your father" and leave a note: "too early, she wouldn't say this until Disaster 2". The passage is marked, and the note shows with it.
2. Step into the scene. The same note is on the same passage.
3. Rewrite the sentence around that line. The note stays with the line.
4. Focus Mara and leave a note on her: "check her age matches in Disasters 1 and 3".
5. Open the project's notes. Both notes are listed, with one left earlier under Disaster 2. Choose one, and you are at its passage or its piece.
6. Delete the first note. It leaves the list and the passage.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Getting work back from the folder brings back every note on its passage or piece.
- Opening the project's notes feels instant, under a tenth of a second, at the [design size](architecture.md#quality-targets) of about 300 pieces.

### Is

- Leaving a note on a passage of prose, in a scene or while reading a chapter.
- Leaving a note on a whole piece, such as a character, place, beat or scene.
- A web link pasted into a note opens when clicked.
- Notes staying with their passage as the prose around them changes.
- One list of the project's notes, each taking you to its passage or piece.
- Deleting a note.

### Is not

- Typing in the chapter itself, even though notes can be left there (changes happen in the scene, epic 6).
- Sharing notes or replying to them, even though they look like comments (single writer, single device).
- Images and a shelf for research, even though a note can hold a link (after v1: Keep your research).

### Risks to resolve

- **Where notes show without crowding the prose.** In the margin, inline, or on demand. At stake: notes the writer cannot see get forgotten, and notes always in view break the reading this epic grew out of.
- **Notes staying with their passage.** Through rewrites in the app, and in the folder copy, where plain Markdown has no comments. At stake: a note that drifts to the wrong line, or vanishes when work comes back from the folder, is worse than no note.

## Epic 10: Get back earlier work

### Outcome

A writer can get back what they lose: anything removed stays readable in the trash until they empty it, and earlier versions of anything they wrote can be read and restored, in the app and from their folder.

### Demo

1. Remove Disaster 2, confirming that its three drafted scenes go with it. Open the trash. Disaster 2 is at the top with its scenes. Open the first scene, read its prose and copy a paragraph.
2. Rewrite the inn scene's opening paragraph. Open the scene's history. Earlier versions are listed by time. Open yesterday's and read it.
3. Restore yesterday's version. The prose is as it was, and today's version is in the history too.
4. Do the same for Disaster 1's page: open its history, and restore last week's version.
5. Clear the browser's data and get your work back from the folder. The trash and every history come back with it.
6. Delete one scene from the trash for good, confirming. Then empty the trash, confirming. Both are gone from the app and from the folder.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- Keeping history never slows typing: every keystroke still appears within a frame ([target](architecture.md#quality-targets)).
- Opening the trash or a history, and restoring a version, feels instant, under a tenth of a second, at the [design size](architecture.md#quality-targets) of about 300 pieces.

### Is

- Removing anything sends it, with everything under it, to the trash.
- The trash as its own view: removed pieces newest first, each one's text readable and ready to copy.
- Deleting a piece from the trash, or emptying it, both asking first: the one way something is gone for good, from the folder too.
- Earlier versions of the text in every stage, from a story sentence to a scene's prose, taken when you pause on a piece, thinned as they age, and listed by time.
- Reading an earlier version and restoring it, with the current one kept in the history.
- The folder copy keeping the trash and the histories, the histories apart from the work itself.

### Is not

- Putting a removed piece back where it was, even though the trash keeps it; its text is there to copy (after v1, if writers need it).
- Comparing two versions word by word, even though versions are listed (after v1).
- Starting a deliberate redraft or an alternative version of a scene, even though versions are kept (after v1: Redraft a scene).
- Undo history kept after the app closes, even though the writing surface has undo while you work (the history covers it).

### Risks to resolve

- **When versions are taken and how long they are kept.** Starting point: a version when you pause on a piece, thinned to one a day and then one a week, kept for about three months. At stake: too few, and the version the writer needs is not there; too many, and the history is unreadable and the folder grows without limit.

## Epic 11: Try it with a sample project

### Outcome

A writer new to the app can open a short sample novel and see the method at work, from a one-sentence story to drafted prose, before starting their own.

### Demo

1. Open the app for the first time. It offers three ways in: start a project, open a project, or open the sample. Open the sample.
2. The graph shows the sample's story sentence, its five beats and their scenes. Two beats are planned down to a page; the others stop at a paragraph, and the next moves point at those gaps.
3. Focus on the inn scene. Read its prose. Its point-of-view character and its place are linked, the theme is in view, and a note sits on its second paragraph.
4. Open chapter 1 and read it through, scene into scene.
5. Rewrite Disaster 1's sentence. Reset the sample. The sentence is as it was.
6. Start your own project. The sample stays out of it and out of your folder. Open the sample again from the start screen: it is still there.

### Done when

- The demo runs end to end, automatically, and keeps passing as later epics land.
- The sample opens with every change to the method or the way work is stored, checked automatically on every build ([target](architecture.md#quality-targets)).
- Opening the sample on first run fits inside the two-second cold start ([target](architecture.md#quality-targets)).

### Is

- An original short novel written for the app: five beats, about twelve scenes, a small cast and a few places, with three scenes drafted.
- Every stage of the method filled somewhere in the sample, and something from every v1 epic in view: theme, places, characters, links, notes, chapters.
- Unfinished on purpose, so guidance and next moves have real gaps to point at.
- Offered on first run beside starting and opening a project (epic 2), and openable any time from the start screen.
- Editable like any project, with a reset back to the original.
- Kept apart from the writer's own projects and their folder.

### Is not

- A guided tour or tutorial overlay, even though the sample teaches by example (after v1: a tour through the sample; until then the guided pass in epic 3 does the teaching).
- A choice of samples by genre, even though one sample sets the tone (after v1).

### Risks to resolve

- **Keeping the sample in step as the app grows.** Every later change to the method or to how work is stored must still open it. At stake: a broken sample is the first thing a new writer sees.
- **A sample worth reading.** A short story good enough to show the method without pulling attention from it. At stake: a thin sample makes the method look thin.

## After v1

Deliberately after the epics above:

- **Assisted linking.** Type a name and tab to link it while drafting; an unknown name adds a new piece. Held back so v1 proves linking by hand first.
- **Link-aware next moves.** Next moves drawn from links, such as "this character has no description yet".
- **Redraft a scene.** Start a deliberate new draft of a scene, or another version of it, keep them side by side and pick one. Distinct from the history in epic 10, which catches what was lost rather than what was tried.
- **Tour the sample.** A short tour of four or five stops over the sample project (epic 11), for writers who don't know where to look on the graph.
- **Keep your research.** Images and web links on any piece, such as a portrait on a character or a mood board on a place, and a shelf for research not yet tied to a piece. Until then, a note can hold a link.
- **See the shape.** The whole project at a glance as a map, coloured by how complete each piece is and what is drafted, so planning far ahead of drafting shows.
- **Export a manuscript.** A `.docx` for editors and agents, with manuscript formatting applied at export, never stored.
- **Modify the flow.** Change the method, from turning stages off to writing one from scratch. Left unshaped: it hides at least two different mechanisms, and the built-in method will show where the pressure comes from.
- **Consistency assistant.** Reads across the work and raises a gentle question, such as a character behaving against what was planned. Stage warnings, such as "a detailed synopsis needs a major character", may be a cheap first rung.
- **Ripple.** When a change upstream affects the rest of the work, help the writer see and manage it.
- **Dense relationship web.** Every thematic and causal relation across the work, maintained: the ambitious form of links, kept out of the core on purpose.
- **Sync and mobile.** More than one device, and browsers without folder access, including exporting by hand.
