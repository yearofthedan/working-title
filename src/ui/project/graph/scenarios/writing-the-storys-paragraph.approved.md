Rule: the writer writes the story's one-paragraph summary on the story's card, switching the card between it and the one-sentence summary. Coming to the story shows the paragraph once it is written.

### Scenario: an empty paragraph is ready to type in

```
Given a new project
When the writer switches the story's card to "Paragraph"
Then focus moves to the story's one-paragraph summary
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - heading "The story" [level=2]
      - button "Sentence"
      - button "Paragraph" [pressed]
      - text: One-paragraph summary
      - paragraph: "Your whole story in about five sentences: the setup, three disasters and the ending."
      - textbox "One-paragraph summary" [active]
      - button "Add a beat"
      - button "Open beside"
```

### Scenario: the story's paragraph is there when the writer comes back to it

```
Given a project with a beat
When the writer switches the story's card to "Paragraph"
And the writer types "A ferryman crosses a river that takes a memory each trip. It takes his wife's face. Then it takes his daughter's name. He burns his boat to be free of it. He swims back for them, and forgets only the river." as the story's one-paragraph summary
And the writer clicks beat 1
And the writer clicks the story
Then the story's card shows its one-paragraph summary
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - heading "The story" [level=2]
      - button "Sentence"
      - button "Paragraph" [pressed]
      - text: One-paragraph summary
      - paragraph: "Your whole story in about five sentences: the setup, three disasters and the ending."
      - textbox "One-paragraph summary": A ferryman crosses a river that takes a memory each trip. It takes his wife's face. Then it takes his daughter's name. He burns his boat to be free of it. He swims back for them, and forgets only the river.
      - button "Add a beat"
      - button "Open beside"
      - paragraph: Enter to write · Tab for the next row · ← → along the row · ↑ ↓ a level
```

### Scenario: switching back to the sentence finds it as it was

```
Given the story's one-sentence summary and one-paragraph summary are written, and it has a beat
When the writer switches the story's card to "Sentence"
Then the story's card shows its one-sentence summary
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - heading "The story" [level=2]
      - button "Sentence" [pressed]
      - button "Paragraph"
      - text: One-sentence summary
      - paragraph: Your whole story in one line, under about 25 words.
      - textbox "One-sentence summary": A ferryman must cross a river that takes a memory each trip
      - button "Add a beat"
      - button "Open beside"
```

### Scenario: the story's card above a beat shows its sentence

```
Given the story's one-sentence summary and one-paragraph summary are written, and it has a beat
When the writer clicks beat 1
Then the story's card shows its one-sentence summary
- main:
  - toolbar "The story":
    - group "The story":
      - heading "The story" [level=2]:
        - button "The story"
      - text: One-sentence summary
      - textbox "One-sentence summary": A ferryman must cross a river that takes a memory each trip
      - button "Open beside"
```
