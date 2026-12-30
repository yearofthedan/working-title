import { describe, expect, it, vi } from 'vite-plus/test';
import { vitestBrowserDriver } from '../test-helpers/vitest-browser.driver';
import { notificationWriterOn } from './notification.dsl';
import { mountTheNotification } from './notification.harness';
import { theNotification } from './notification.page-object';

const writer = notificationWriterOn(vitestBrowserDriver());

describe('the notification', () => {
  it('says a new version is ready once one is waiting to run', async () => {
    const waiting = Promise.withResolvers<void>();
    mountTheNotification({ waiting: waiting.promise, reload: () => undefined });

    const { notification, reload } = theNotification();
    await expect.element(notification).toBeEmptyDOMElement();
    await expect.element(reload).not.toBeInTheDocument();

    waiting.resolve();

    await expect.element(notification).toHaveTextContent('A new version is ready. Reload Dismiss');
    await expect.element(reload).toBeInTheDocument();
  });

  it('reloads when the writer clicks Reload', async () => {
    const waiting = Promise.withResolvers<void>();
    const reload = vi.fn();
    mountTheNotification({ waiting: waiting.promise, reload });
    waiting.resolve();
    await expect.element(theNotification().reload).toBeInTheDocument();

    await writer.clicksReload();

    expect(reload).toHaveBeenCalledOnce();
  });

  it('empties itself, without reloading, when the writer clicks Dismiss', async () => {
    const waiting = Promise.withResolvers<void>();
    const reload = vi.fn();
    mountTheNotification({ waiting: waiting.promise, reload });
    waiting.resolve();
    await expect.element(theNotification().dismiss).toBeInTheDocument();

    await writer.dismissesTheNotification();

    await expect.element(theNotification().notification).toBeEmptyDOMElement();
    expect(reload).not.toHaveBeenCalled();
  });
});
