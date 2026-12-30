import * as browser from 'vite-plus/test/browser';

export const theOpenedFromTheFolder = () => ({
  notice: browser.page.getByRole('status', {
    name: 'Opened from your folder',
    includeHidden: true,
  }),
});
