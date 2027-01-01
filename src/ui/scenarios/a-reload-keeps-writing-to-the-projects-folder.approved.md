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
      ## One-paragraph summary
```

### Scenario: a writer is told where to put back a project's folder that was renamed

```
Given the writer has started a project titled "The Ferryman"
And the project's folder has since been renamed from "The Ferryman" to "Old drafts" outside the app
When the writer reloads the app
Then the app says "Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”."
- status:
  - paragraph:
    - text: Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”.
    - button "Retry"
```

### Scenario: a writer is told while writing that the folder is gone

```
Given the writer has started a project titled "The Ferryman"
And the project's folder has since been renamed from "The Ferryman" to "Old drafts" outside the app
When the writer types "Maren rows back" as the story's one-sentence summary
And the writer pauses
Then the notification reads "Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”."
- status:
  - paragraph:
    - text: Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”.
    - button "Retry"
```

### Scenario: pressing Retry once the folder is back writes what was typed meanwhile

```
Given the writer has started a project titled "The Ferryman"
And the project's folder has since been renamed from "The Ferryman" to "Old drafts" outside the app
And the writer has reloaded the app
And the writer has typed "Maren rows back" as the story's one-sentence summary
And the project's folder has since been renamed from "Old drafts" to "The Ferryman" outside the app
When the writer chooses "Retry"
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
      ## One-paragraph summary
```

### Scenario: pressing Retry while the folder is still gone leaves the notification

```
Given the writer has started a project titled "The Ferryman"
And the project's folder has since been renamed from "The Ferryman" to "Old drafts" outside the app
And the writer has reloaded the app
When the writer chooses "Retry"
Then the app says "Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”."
- status:
  - paragraph:
    - text: Couldn’t find this project’s folder. Put it back in Writing as “The Ferryman”.
    - button "Retry"
```
