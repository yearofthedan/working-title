Rule: what the writer types is written to their project's folder, and keeps being written after a reload.

### Scenario: a reload keeps writing to the project's folder

```
Given the writer has started a project titled "The Ferryman"
When the writer reloads the app
And types "A ferryman learns the river took his brother on purpose" as the story's one-sentence summary
Then the story's file in the project's folder reads "A ferryman learns the river took his brother on purpose"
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

### Scenario: a writer is told where to put back a project's folder that was renamed

```
Given the writer has started a project titled "The Ferryman"
And the project's folder has since been renamed from "The Ferryman" to "Old drafts" outside the app
When the writer reloads the app
Then the app says "Couldn’t find The Ferryman’s folder in Writing. Your changes are kept in this browser. If the folder was moved or renamed, put it back as “The Ferryman”, then open the project again from Your projects."
- banner:
  - status
- status "Your folder":
  - paragraph: Couldn’t find The Ferryman’s folder in Writing. Your changes are kept in this browser. If the folder was moved or renamed, put it back as “The Ferryman”, then open the project again from Your projects.
```

### Scenario: words typed while a folder was missing go into it once it is put back

```
Given the writer has started a project titled "The Ferryman"
And the project's folder has since been renamed from "The Ferryman" to "Old drafts" outside the app
And the writer has reloaded the app
And the writer has typed "Maren rows back" as the story's one-sentence summary
And the project's folder has since been renamed from "Old drafts" to "The Ferryman" outside the app
When the writer goes back to Your projects
And the writer opens "The Ferryman" from Your projects
Then the story's file in the project's folder reads "Maren rows back"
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
      Maren rows back
```
