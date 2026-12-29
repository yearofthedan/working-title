Rule: a writer can go back to Your projects from an open project, open or start another, and find each one as they left it.

### Scenario: the writer goes back and finds the project in the list, its words already in its folder

```
Given the writer has started a project titled "The Ferryman"
And the writer has typed "A ferryman learns the river took his brother on purpose" as the story's one-sentence summary
When the writer goes back to Your projects
Then Your projects lists "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "Start a project"
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
And the story's file in the project's folder already reads "A ferryman learns the river took his brother on purpose"
- folder "The Ferryman":
  - folder "story":
    - file "The story.md":
      ---
      id: "placeholder_id_1"
      definition: "story"
      parent: null
      order: 0
      ---
      ## One-sentence summary
      A ferryman learns the river took his brother on purpose
```

### Scenario: the writer starts another project, then opens the first as they left it

```
Given the writer has started a project titled "The Ferryman"
And the writer has typed "A ferryman learns the river took his brother on purpose" as the story's one-sentence summary
When the writer goes back to Your projects
And starts another project titled "Salt Road"
And goes back to Your projects
And the writer opens "The Ferryman" from Your projects
Then the heading reads "Your projects", then "The Ferryman"
- banner:
  - button "Your projects"
  - heading "The Ferryman" [level=1]
And the story's one-sentence summary on its card reads "A ferryman learns the river took his brother on purpose"
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - textbox "One-sentence summary": A ferryman learns the river took his brother on purpose
```

### Scenario: a file changed while the project was closed is the writer's to settle

```
Given the writer has started a project titled "The Ferryman" with two beats
And the writer has gone back to Your projects
And beat 2's file has since been changed outside the app to read "Maren burns the log"
When the writer opens "The Ferryman" from Your projects
Then the app says "Beat 2’s file in your folder has changed."
- banner:
  - status:
    - text: Beat 2’s file in your folder has changed.
    - button "Compare"
```

### Scenario: a file for a beat the browser doesn't hold is named and left as it is

```
Given the writer has started a project titled "The Ferryman" with two beats
And the writer has gone back to Your projects
And a beat reading "Maren rows back" has since been added to the project's folder outside the app as "Beat 3.md"
When the writer opens "The Ferryman" from Your projects
Then the app says "Couldn’t open 1 file in The Ferryman’s folder: beat/Beat 3.md. It’s left as it is."
- banner:
  - status
- status "Opened from your folder":
  - paragraph: "Couldn’t open 1 file in The Ferryman’s folder: beat/Beat 3.md. It’s left as it is."
But the added beat's file still reads "Maren rows back"
- folder "The Ferryman":
  - folder "beat":
    - file "Beat 3.md":
      ---
      id: "placeholder_id_1"
      definition: "beat"
      parent: "placeholder_id_2"
      order: 1
      ---
      ## One-sentence summary
      Maren rows back
      ## Paragraph
      ## Page
```

### Scenario: reloading on Your projects stays on Your projects

```
Given the writer has started a project titled "The Ferryman"
And the writer has gone back to Your projects
When the writer reloads the app
Then Your projects lists "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "Start a project"
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
```

### Scenario: reloading after going back to an earlier project stays on that project

```
Given the writer has started a project titled "The Ferryman"
When the writer goes back to Your projects
And starts another project titled "Salt Road"
And goes back to Your projects
And the writer opens "The Ferryman" from Your projects
And the writer reloads the app
Then the heading reads "Your projects", then "The Ferryman"
- banner:
  - button "Your projects"
  - heading "The Ferryman" [level=1]
```

### Scenario: reloading after opening a project from its folder stays on that project

```
Given the writer has started a project titled "The Ferryman"
And the browser's data has since been cleared
When the writer chooses "Writing" to keep their projects in
And the writer opens "The Ferryman" from Your projects
And the writer reloads the app
Then the heading reads "Your projects", then "The Ferryman"
- banner:
  - button "Your projects"
  - heading "The Ferryman" [level=1]
```

### Scenario: after the app is closed and opened again, Your projects lists what this browser keeps

```
Given the writer keeps their projects in a folder that holds a project's folder named "Salt Road"
And the browser asks about the projects folder again each time the app is closed and opened
When the writer starts a project titled "The Ferryman"
And goes back to Your projects
And closes the app and opens it again
Then the app says "Writing isn’t connected, so only the projects kept in this browser are listed."
- main:
  - status "Your projects folder":
    - paragraph:
      - text: Writing isn’t connected, so only the projects kept in this browser are listed.
      - button "Reconnect…"
    - paragraph: Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.
And Your projects lists "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
```

### Scenario: reconnecting the projects folder lists every project in it

```
Given the writer keeps their projects in a folder that holds a project's folder named "Salt Road"
And the browser asks about the projects folder again each time the app is closed and opened
When the writer starts a project titled "The Ferryman"
And goes back to Your projects
And closes the app and opens it again
And reconnects the projects folder
Then Your projects, in "Writing", lists "Salt Road" and "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "Start a project"
      - listitem:
        - button "Salt Road"
        - paragraph: Writing › Salt Road
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
```

### Scenario: a project opened while the projects folder isn't connected is as the writer left it

```
Given the writer has started a project titled "The Ferryman"
And the writer has typed "A ferryman learns the river took his brother on purpose" as the story's one-sentence summary
And the writer has gone back to Your projects
And the browser asks about the projects folder again each time the app is closed and opened
When the writer closes the app and opens it again
And the writer opens "The Ferryman" from Your projects
Then the app says "The Ferryman’s folder isn’t connected. Your changes are kept in this browser until you reconnect it."
- banner:
  - status
- status "Your folder":
  - paragraph:
    - text: The Ferryman’s folder isn’t connected. Your changes are kept in this browser until you reconnect it.
    - button "Reconnect…"
  - paragraph: Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.
And the story's one-sentence summary on its card reads "A ferryman learns the river took his brother on purpose"
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - textbox "One-sentence summary": A ferryman learns the river took his brother on purpose
```

### Scenario: going back from a project that isn't connected says the projects folder isn't either

```
Given the writer has started a project titled "The Ferryman"
And the browser asks about the projects folder again each time the app is closed and opened
When the writer closes the app and opens it again
And goes back to Your projects
Then the app says "Writing isn’t connected, so only the projects kept in this browser are listed."
- main:
  - status "Your projects folder":
    - paragraph:
      - text: Writing isn’t connected, so only the projects kept in this browser are listed.
      - button "Reconnect…"
    - paragraph: Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.
And Your projects lists "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
```

### Scenario: a writer who didn't allow the projects folder is told how to reconnect after a reload

```
Given the writer has started a project titled "The Ferryman"
And the writer has gone back to Your projects
And the browser asks about the projects folder again each time the app is closed and opened
When the writer closes the app and opens it again
And reconnects the projects folder, but does not allow working-title to edit it
And reloads the app
Then the app says "Editing Writing wasn’t allowed, so only the projects kept in this browser are listed. Close the app and open it again to reconnect."
- main:
  - status "Your projects folder":
    - paragraph: Editing Writing wasn’t allowed, so only the projects kept in this browser are listed. Close the app and open it again to reconnect.
And Your projects lists "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
```

### Scenario: a writer who didn't allow a project's folder is told how to reconnect on going back

```
Given the writer has started a project titled "The Ferryman"
And the browser asks about the projects folder again each time the app is closed and opened
When the writer closes the app and opens it again
And reconnects the project, but does not allow working-title to edit its folder
And goes back to Your projects
Then the app says "Editing Writing wasn’t allowed, so only the projects kept in this browser are listed. Close the app and open it again to reconnect."
- main:
  - status "Your projects folder":
    - paragraph: Editing Writing wasn’t allowed, so only the projects kept in this browser are listed. Close the app and open it again to reconnect.
And Your projects lists "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
```

### Scenario: a writer whose projects folder was moved still finds the projects this browser keeps

```
Given the writer has started a project titled "The Ferryman"
And the projects folder has since been moved outside the app
When the writer goes back to Your projects
Then the app says "Couldn’t open Writing. Only the projects kept in this browser are listed."
- main:
  - status "Your projects folder":
    - paragraph: Couldn’t open Writing. Only the projects kept in this browser are listed.
And Your projects lists "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
```

### Scenario: reloading on Your projects once the projects folder was moved lists what this browser keeps

```
Given the writer has started a project titled "The Ferryman"
And the writer has typed "A ferryman learns the river took his brother on purpose" as the story's one-sentence summary
And the writer has gone back to Your projects
And the projects folder has since been moved outside the app
When the writer reloads the app
And the writer opens "The Ferryman" from Your projects
Then the story's one-sentence summary on its card reads "A ferryman learns the river took his brother on purpose"
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - textbox "One-sentence summary": A ferryman learns the river took his brother on purpose
```

### Scenario: choosing the projects folder where it was moved to lists every project in it

```
Given the writer has started a project titled "The Ferryman"
And the projects folder has since been moved outside the app
When the writer goes back to Your projects
And the writer chooses "Moved" to keep their projects in
Then Your projects, in "Moved", lists only "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Moved":
    - heading "In Moved" [level=2]
    - list:
      - listitem:
        - button "Start a project"
      - listitem:
        - button "The Ferryman"
        - paragraph: Moved › The Ferryman
```

### Scenario: two projects with the same title are told apart by their folders

```
Given the writer has started a project titled "The Ferryman"
When the writer goes back to Your projects
And starts another project titled "The Ferryman"
And goes back to Your projects
Then Your projects, in "Writing", lists "The Ferryman" and "The Ferryman"
- banner:
  - heading "Your projects" [level=1]
- main:
  - region "In Writing":
    - heading "In Writing" [level=2]
    - list:
      - listitem:
        - button "Start a project"
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman
      - listitem:
        - button "The Ferryman"
        - paragraph: Writing › The Ferryman 2
```

### Scenario: a project whose folder is renamed while the list is showing says where to put it back

```
Given the writer has started a project titled "The Ferryman"
And the writer has gone back to Your projects
And the project's folder has since been renamed from "The Ferryman" to "Old drafts" outside the app
When the writer opens "The Ferryman" from Your projects
Then the app says "Couldn’t find The Ferryman’s folder in Writing. Your changes are kept in this browser. If the folder was moved or renamed, put it back as “The Ferryman”, then open the project again from Your projects."
- banner:
  - status
- status "Your folder":
  - paragraph: Couldn’t find The Ferryman’s folder in Writing. Your changes are kept in this browser. If the folder was moved or renamed, put it back as “The Ferryman”, then open the project again from Your projects.
```
