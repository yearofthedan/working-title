Rule: Enter on a piece in another row makes it current.

### Scenario: Enter on a scene makes it current

```
Given a current beat with two scenes
And the first scene has focus
When the writer presses Enter
Then the first scene becomes current, and has focus
- main:
  - toolbar "Scenes under Beat 1":
    - group "Scene 1" [active] [current]:
      - heading "Scene 1" [level=4]
      - text: List line
      - paragraph: Who the scene follows and what happens, in one line.
      - textbox "List line"
      - button "Open beside"
      - paragraph: Enter to write · Tab for the next row · ← → along the row · ↑ ↓ a level
```
