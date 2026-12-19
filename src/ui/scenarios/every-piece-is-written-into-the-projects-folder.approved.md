Rule: every piece is written to the project's folder as its own readable file, and kept up to date as the writer types.

### Scenario: what the writer types is in their project's folder

```
Given the writer has started a project titled "The Ferryman" with two beats
When the writer types "Maren finds the ship's log and learns the sinking was no accident" as beat 2's one-sentence summary
Then beat 2's file in the project's folder reads "Maren finds the ship's log and learns the sinking was no accident"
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
      Maren finds the ship's log and learns the sinking was no accident
      ## Paragraph
      ## Page
```

### Scenario: a scene added under a beat gets its own file

```
Given the writer has started a project titled "The Ferryman" with two beats
When the writer adds a scene under beat 2
And types "Maren rows out to the wreck at low tide" as scene 1's list line under beat 2
Then the scene's file in the project's folder reads "Maren rows out to the wreck at low tide"
- folder "The Ferryman":
  - folder "scene":
    - file "Scene 1.md":
      ---
      id: "placeholder_id_1"
      definition: "scene"
      parent: "placeholder_id_2"
      order: 0
      ---
      ## List line
      Maren rows out to the wreck at low tide
      ## Narrative
      ## Prose
```
