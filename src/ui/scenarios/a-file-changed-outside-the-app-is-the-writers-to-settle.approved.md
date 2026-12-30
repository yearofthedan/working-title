Rule: when a piece's file is changed outside the app, the writer is told and neither version is lost.

### Scenario: the writer is told their file has changed

```
Given the writer has started a project titled "The Ferryman" with two beats
And beat 2's file has since been changed outside the app to read "Maren burns the log"
When the writer types "Maren hides the log" as beat 2's one-sentence summary
Then the app says "Beat 2’s file in your folder has changed."
- status:
  - paragraph:
    - text: Beat 2’s file in your folder has changed.
    - button "Compare"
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

### Scenario: the writer keeps their own version

```
Given the writer has started a project titled "The Ferryman" with two beats
And beat 2's file has since been changed outside the app to read "Maren burns the log"
And the writer has typed "Maren hides the log" as beat 2's one-sentence summary
When the writer chooses "Compare"
And then "Keep mine"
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
And the file "Beat 2 (from the folder).md" beside it reads "Maren burns the log"
- folder "The Ferryman":
  - folder "beat":
    - file "Beat 2 (from the folder).md":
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
And the app says "The other version is saved as “Beat 2 (from the folder).md”."
- status
- complementary "Beat 2":
  - status: The other version is saved as “Beat 2 (from the folder).md”.
```

### Scenario: the writer uses the file's version

```
Given the writer has started a project titled "The Ferryman" with two beats
And beat 2's file has since been changed outside the app to read "Maren burns the log"
And the writer has typed "Maren hides the log" as beat 2's one-sentence summary
When the writer chooses "Compare"
And then "Use the file’s"
Then beat 2's one-sentence summary reads "Maren burns the log"
- main:
  - toolbar "Beats under The story":
    - group "Beat 2" [current]:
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
And the file "Beat 2 (from working-title).md" beside it reads "Maren hides the log"
- folder "The Ferryman":
  - folder "beat":
    - file "Beat 2 (from working-title).md":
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
And the app says "The other version is saved as “Beat 2 (from working-title).md”."
- status
- complementary "Beat 2":
  - status: The other version is saved as “Beat 2 (from working-title).md”.
```

### Scenario: a file given a heading of the writer's own can be read but not used

```
Given the writer has started a project titled "The Ferryman" with two beats
And the writer has since added a heading "Ideas" of their own to beat 2's file outside the app
And the writer has typed "Maren hides the log" as beat 2's one-sentence summary
When the writer chooses "Compare"
Then the app shows the file's text, with "## Ideas", under "In your folder"
- complementary "Beat 2":
  - group "In your folder": "--- id: \"placeholder_id_1\" definition: \"beat\" parent: \"placeholder_id_2\" order: 1 --- ## One-sentence summary ## Paragraph ## Page ## Ideas"
And the app says "This file’s layout can’t be used. Copy what you need into the piece."
- status:
  - paragraph:
    - text: Beat 2’s file in your folder has changed.
    - button "Compare"
- complementary "Beat 2":
  - status: This file’s layout can’t be used. Copy what you need into the piece.
And the app offers "Keep mine" and no "Use the file’s"
- complementary "Beat 2":
  - heading "Beat 2" [level=2]
  - button "Close"
  - heading "In your folder" [level=3]
  - group "In your folder": "--- id: \"placeholder_id_1\" definition: \"beat\" parent: \"placeholder_id_2\" order: 1 --- ## One-sentence summary ## Paragraph ## Page ## Ideas"
  - button "Keep mine"
  - status: This file’s layout can’t be used. Copy what you need into the piece.
  - text: One-sentence summary
  - textbox "One-sentence summary": Maren hides the log
  - text: Paragraph
  - paragraph: "Grow the sentence: how it starts, what goes wrong, where it ends."
  - textbox "Paragraph"
  - text: Page
  - textbox "Page"
```

### Scenario: the writer is told when they open the app

```
Given the writer has started a project titled "The Ferryman" with two beats
And beat 2's file was changed outside the app to read "Maren burns the log" while the app was closed
When the writer opens the app
Then the app says "Beat 2’s file in your folder has changed."
- status:
  - paragraph:
    - text: Beat 2’s file in your folder has changed.
    - button "Compare"
```
