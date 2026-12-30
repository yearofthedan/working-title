# New versions

**Audience:** anyone changing how the app updates, or wording a scenario about it.
**Purpose:** what the writer sees when a new version of the app is released, and when it takes over.

The scenario that shows it: [a new version waits for the writer](../../e2e/a-new-version-waits-for-the-writer.approved.md).

A new version installs beside the running one and waits, and a notification says it is ready. Reloading the page alone doesn't bring it in ([service worker lifecycle](https://web.dev/articles/service-worker-lifecycle#waiting)). It takes over once every tab is closed, or when the writer reloads from the notification.

After a reload from the notification, another open tab keeps the page it loaded until it is reloaded too ([`new-version.spec.ts`](../../e2e/new-version.spec.ts)).
