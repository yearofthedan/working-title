Rule: help stays hidden once the writer hides it.

### Scenario: the writer hides help and reloads the app

```
Given a new project
When the writer chooses "Hide help"
And reloads the app
Then the story's card shows no help
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - heading "The story" [level=2]
      - button "Sentence" [pressed]
      - button "Paragraph"
      - text: One-sentence summary
      - textbox "One-sentence summary"
      - button "Add a beat"
      - button "Open beside"
And the app actions read "Show help"
- group "Actions":
  - button "Show help"
```
