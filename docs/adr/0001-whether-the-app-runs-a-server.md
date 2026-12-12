# 1. Whether the app runs a server

Assessed: 2026-12-12

## Context

Does the writer's work live on a server we run, or only on the writer's machine?

- **One builder.** One person builds and runs the app, with no time or money for operating services.
- **One writer, one device.** The product serves one writer working alone on one device, with no account ([your folder](../product/your-folder.md)).
- **Privacy.** Manuscripts are private, and holding them on a server brings security and trust obligations.
- **Later wants.** Sync across devices, and features built on a language model with logic of our own on top, would need code running on a server.

## Options considered

| Option | One builder | One writer, one device | Privacy | Later wants |
| --- | --- | --- | --- | --- |
| No server | Nothing to run | Fits | The work stays with the writer | Each one reopens this record |
| A server with accounts and cloud storage | Servers to run, secure and pay for | More than the product offers | We hold manuscripts | Ready |
| A hosted sync service over local storage | An account and an outside dependency | A second device the product does not offer | A third party holds copies | Sync only |

## Decision

The app runs no server: there are no accounts, and no network is used after the first load. All of the writer's work is stored on their machine.

One builder and privacy decided it. Both other options mean running or depending on a service and holding copies of manuscripts, for a second device the product does not offer.

## Consequences

There is nothing to run, secure or pay for. The writer backs up by keeping their projects folder in a synced drive or copying it. Sync, a second device and any feature that needs code on a server each reopen this record.

## Holds while

- Checked: one person builds and runs the app, with no time or money to run servers.
- Decided: the product serves one writer on one device, with no account ([your folder](../product/your-folder.md)).
- Assumed: a writer gets real value on one device. Wrong if writers ask for a second device or for mobile.
- Assumed: copying the folder or keeping it in a synced drive is enough backup. Wrong if writers lose work that way.
- Checked: no feature needs code on a server. Wrong once sync or a feature built on a language model is taken up.
