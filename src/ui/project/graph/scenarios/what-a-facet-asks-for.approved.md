Rule: each facet on the current card says what it asks for.

### Scenario: the story's card says what its one-sentence summary asks for

```
Given a new project
When the writer opens the app
Then the story's card reads "Your whole story in one line, under about 25 words."
- main:
  - toolbar "The story":
    - group "The story" [current]:
      - paragraph: Your whole story in one line, under about 25 words.
```
