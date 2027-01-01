import { describe, expect, it } from 'vite-plus/test';
import '../../page.css';
import { aNoticeSaying, mountTheBanner } from './banner.harness';
import { theBanner } from './banner.page-object';

describe('the banner', () => {
  it('is an empty status region, taking no room, before any notice arrives', async () => {
    mountTheBanner();

    await expect.element(theBanner().region).toBeEmptyDOMElement();
    expect(theBanner().region.element().getBoundingClientRect().height).toBe(0);
  });

  it('puts a notice that arrives into the region already on the page', async () => {
    const banner = mountTheBanner();
    const alreadyThere = theBanner().region.element();

    banner.show('missingFolder', aNoticeSaying('The folder is missing').element);

    await expect.element(theBanner().region).toHaveTextContent('The folder is missing');
    expect(theBanner().region.element()).toBe(alreadyThere);
  });

  it('holds only the most urgent notice, in order as each one is withdrawn', async () => {
    const banner = mountTheBanner();
    const inOrder = [
      'openElsewhere',
      'missingFolder',
      'notConnected',
      'changes',
      'leftOut',
      'newVersion',
    ] as const;
    for (const notice of inOrder.toReversed()) banner.show(notice, aNoticeSaying(notice).element);

    for (const [at, notice] of inOrder.entries()) {
      await expect.element(theBanner().notice(notice)).toBeVisible();
      for (const less of inOrder.slice(at + 1)) {
        await expect.element(theBanner().notice(less)).not.toBeInTheDocument();
      }
      banner.show(notice, undefined);
    }

    await expect.element(theBanner().region).toBeEmptyDOMElement();
  });

  it('puts in the next notice when the one shown empties itself', async () => {
    const banner = mountTheBanner();
    const leftOut = aNoticeSaying('A file was left out');
    banner.show('leftOut', leftOut.element);
    banner.show('newVersion', aNoticeSaying('A new version').element);
    await expect.element(theBanner().notice('A file was left out')).toBeVisible();
    await expect.element(theBanner().notice('A new version')).not.toBeInTheDocument();

    leftOut.says('');

    await expect.element(theBanner().notice('A new version')).toBeVisible();
  });

  it('is empty again when the only notice empties itself', async () => {
    const banner = mountTheBanner();
    const newVersion = aNoticeSaying('A new version');
    banner.show('newVersion', newVersion.element);

    newVersion.says('');

    await expect.element(theBanner().region).toBeEmptyDOMElement();
  });

  it('shows a notice filled after it was handed over', async () => {
    const banner = mountTheBanner();
    const changes = aNoticeSaying('');
    banner.show('changes', changes.element);
    banner.show('newVersion', aNoticeSaying('A new version').element);
    await expect.element(theBanner().notice('A new version')).toBeVisible();

    changes.says('A file has changed');

    await expect.element(theBanner().notice('A file has changed')).toBeVisible();
    await expect.element(theBanner().notice('A new version')).not.toBeInTheDocument();
  });

  it('does not bring back a notice that emptied itself while a more urgent one was shown', async () => {
    const banner = mountTheBanner();
    const notConnected = aNoticeSaying('The folder isn’t connected');
    banner.show('notConnected', notConnected.element);
    banner.show('missingFolder', aNoticeSaying('The folder is missing').element);
    notConnected.says('');

    banner.show('missingFolder', undefined);

    await expect.element(theBanner().region).toBeEmptyDOMElement();
  });

  it('leaves the notice shown, and the focus in it, alone when a less urgent one arrives', async () => {
    const banner = mountTheBanner();
    const changes = aNoticeSaying('A file has changed');
    banner.show('changes', changes.element);
    changes.takesTheFocus();

    banner.show('newVersion', aNoticeSaying('A new version').element);

    await expect.element(theBanner().notice('A file has changed')).toHaveFocus();
  });
});
