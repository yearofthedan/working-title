# New versions

**Audience:** anyone changing how the app loads or updates, or wording a scenario about it.
**Purpose:** what the writer gets when they open the app with no network, and when a new version of it is released.

The scenario that shows it: [a new version waits for the writer](../../e2e/a-new-version-waits-for-the-writer.approved.md).

## Opening with no network

The first load caches the whole build, so the app opens with no network after that ([`offline.spec.ts`](../../e2e/offline.spec.ts)).

## When a new version is released

A new version installs beside the running one and waits, and a notification says it is ready. Reloading the page alone doesn't bring it in ([service worker lifecycle](https://web.dev/articles/service-worker-lifecycle#waiting)). It takes over once every tab is closed, or when the writer reloads from the notification.

After a reload from the notification, another open tab keeps the page it loaded until it is reloaded too ([`new-version.spec.ts`](../../e2e/new-version.spec.ts)).
