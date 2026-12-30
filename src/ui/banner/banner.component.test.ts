import { describe, expect, it } from 'vite-plus/test';
import '../../page.css';
import { aNoticeSaying, mountTheBanner } from './banner.harness';
import { theBannerNotice } from './banner.page-object';

describe('the banner', () => {
  it('shows only the most urgent notice, in order as each one goes', async () => {
    const banner = mountTheBanner();
    const inOrder = ['missingFolder', 'notConnected', 'changes', 'leftOut', 'newVersion'] as const;
    for (const notice of inOrder.toReversed()) banner.show(notice, aNoticeSaying(notice));

    for (const [at, notice] of inOrder.entries()) {
      await expect.element(theBannerNotice(notice)).toBeVisible();
      for (const less of inOrder.slice(at + 1)) {
        await expect.element(theBannerNotice(less)).not.toBeVisible();
      }
      banner.show(notice, undefined);
    }
  });

  it('passes over a notice with nothing to say yet', async () => {
    const banner = mountTheBanner();
    banner.show('changes', aNoticeSaying(''));
    banner.show('newVersion', aNoticeSaying('A new version'));

    await expect.element(theBannerNotice('A new version')).toBeVisible();
  });
});
