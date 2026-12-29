import { describe, expect, it } from 'vite-plus/test';
import '../../page.css';
import { aNoticeSaying, mountTheBanner } from './banner.harness';
import { theBannerNotice } from './banner.page-object';

describe('the banner', () => {
  it('shows only the most urgent notice, and the next once that one goes', async () => {
    const banner = mountTheBanner();
    banner.show('newVersion', aNoticeSaying('A new version'));
    banner.show('missingFolder', aNoticeSaying('A missing folder'));

    await expect.element(theBannerNotice('A missing folder')).toBeVisible();
    await expect.element(theBannerNotice('A new version')).not.toBeVisible();

    banner.show('missingFolder', undefined);

    await expect.element(theBannerNotice('A new version')).toBeVisible();
  });

  it('passes over a notice with nothing to say yet', async () => {
    const banner = mountTheBanner();
    banner.show('changes', aNoticeSaying(''));
    banner.show('newVersion', aNoticeSaying('A new version'));

    await expect.element(theBannerNotice('A new version')).toBeVisible();
  });
});
