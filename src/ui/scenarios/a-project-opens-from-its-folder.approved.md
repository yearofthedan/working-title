Rule: a project the browser no longer holds opens from its folder, with everything the folder still holds, and the writer is told what it couldn't open.

### Scenario: opening a project from its folder brings back its words

```
Given the writer has started a project titled "The Ferryman" with two beats
And the writer has typed "Maren burns the log" as beat 2's one-sentence summary
And the browser's data has since been cleared
When the writer chooses "Writing" to keep their projects in
And the writer opens "The Ferryman" from Your projects
Then the heading names the project "The Ferryman"
- banner:
  - heading "The Ferryman" [level=1]
And beat 2's one-sentence summary reads "Maren burns the log"
- main:
  - toolbar "Beats under The story":
    - group "Beat 2":
      - textbox "One-sentence summary": Maren burns the log
But beat 2's file in the project's folder still reads "Maren burns the log"
- folder "The Ferryman":
  - folder "beat":
    - file "Beat 2.md":
      ---
      id: "placeholder_id_1"
      definition: "beat"
      parent: "placeholder_id_2"
      order: 1
      ---
      ## One-sentence summary
      Maren burns the log
      ## Paragraph
      ## Page
```

### Scenario: a file the app can't place is named and left as it is

```
Given the writer has started a project titled "The Ferryman" with two beats
And beat 2's file has since been replaced outside the app with "Notes for later"
And the browser's data has since been cleared
When the writer chooses "Writing" to keep their projects in
And the writer opens "The Ferryman" from Your projects
Then the app says "Couldn’t open 1 file in The Ferryman’s folder: beat/Beat 2.md. It’s left as it is."
- status "Changed files"
- status "Opened from your folder":
  - paragraph:
    - text: "Couldn’t open 1 file in The Ferryman’s folder: beat/Beat 2.md. It’s left as it is."
    - button "Dismiss"
But beat 2's file in the project's folder still reads "Notes for later"
- folder "The Ferryman":
  - folder "beat":
    - file "Beat 2.md":
      Notes for later
```

### Scenario: a file whose facets were rearranged opens as a changed file

```
Given the writer has started a project titled "The Ferryman" with two beats
And the writer has since added a heading "Notes of my own" of their own to beat 2's file outside the app
And the browser's data has since been cleared
When the writer chooses "Writing" to keep their projects in
And the writer opens "The Ferryman" from Your projects
Then the app says "Beat 2’s file in your folder has changed."
- status "Changed files":
  - text: Beat 2’s file in your folder has changed.
  - button "Compare"
But beat 2's file in the project's folder still reads "Notes of my own"
- folder "The Ferryman":
  - folder "beat":
    - file "Beat 2.md":
      ---
      id: "placeholder_id_1"
      definition: "beat"
      parent: "placeholder_id_2"
      order: 1
      ---
      ## One-sentence summary
      ## Paragraph
      ## Page
      ## Notes of my own
```

### Scenario: a project opened from its folder keeps writing to it after a reload

```
Given the writer has started a project titled "The Ferryman" with two beats
And the browser's data has since been cleared
When the writer chooses "Writing" to keep their projects in
And the writer opens "The Ferryman" from Your projects
And the writer reloads the app
And the writer types "Maren hides the log" as beat 2's one-sentence summary
Then beat 2's file in the project's folder reads "Maren hides the log"
- folder "The Ferryman":
  - folder "beat":
    - file "Beat 2.md":
      ---
      id: "placeholder_id_1"
      definition: "beat"
      parent: "placeholder_id_2"
      order: 1
      ---
      ## One-sentence summary
      Maren hides the log
      ## Paragraph
      ## Page
```
