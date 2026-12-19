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
