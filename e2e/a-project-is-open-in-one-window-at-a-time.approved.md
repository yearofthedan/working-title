Rule: a project is open in one window at a time, and what the writer typed in another is there.
Sees: the app

### Scenario: opening the app in a second window takes the project there

```
Given the writer has a project titled "The Ferryman" open in one window
When the writer types "A ferryman must cross a river that takes a memory each trip" as the story's one-sentence summary
And opens the app in a second window
Then the story's one-sentence summary on its card in the second window reads "A ferryman must cross a river that takes a memory each trip"
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - textbox "One-sentence summary": A ferryman must cross a river that takes a memory each trip
And the first window says "The Ferryman is open in another window."
- status:
  - paragraph:
    - text: The Ferryman is open in another window.
    - button "Use it here"
```

### Scenario: using the project in the first window again brings what was written in the second

```
Given the writer has a project titled "The Ferryman" open in two windows, the second opened last
When the writer adds a beat in the second window
And types "The river takes his daughter's name" as beat 1's one-sentence summary in the second window
And chooses "Use it here" in the first window
Then beat 1's one-sentence summary on its card in the first window reads "The river takes his daughter's name"
- main:
  - toolbar "Beats under The story":
    - group "Beat 1":
      - textbox "One-sentence summary": The river takes his daughter's name
And the second window says "The Ferryman is open in another window."
- status:
  - paragraph:
    - text: The Ferryman is open in another window.
    - button "Use it here"
```

### Scenario: reloading a window stays on its own project

```
Given the writer has a project titled "The Ferryman" open in one window and "Salt Road" in a second
When the writer reloads the first window
Then the first window's heading names the project "The Ferryman"
- banner:
  - heading "The Ferryman" [level=1]
But the second window's heading still names the project "Salt Road"
- banner:
  - heading "Salt Road" [level=1]
```
