Rule: a writer whose browser can't keep work in a folder is told on arrival.

### Scenario: opening the app in a browser that can't keep projects in a folder

```
Given the writer's browser can't keep projects in a folder
When the writer opens the app
Then the writer sees
- status
- banner:
  - heading "working-title" [level=1]
- main:
  - region "This browser can't keep your projects in a folder":
    - heading "This browser can't keep your projects in a folder" [level=2]
    - paragraph: working-title is for planning a story and writing it, one piece at a time. Each story is a project.
    - paragraph: Open working-title in Chrome or Edge on a computer.
- group "Actions":
  - button "Actions" [expanded]
  - button "Hide help"
```
