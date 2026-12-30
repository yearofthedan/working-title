import * as browser from 'vite-plus/test/browser';

const theNotice = browser.page.getByElement('.missing-folder');

export const theMissingFolder = () => ({
  notice: theNotice,
  retry: theNotice.getByRole('button', { name: 'Retry', includeHidden: true }),
});
