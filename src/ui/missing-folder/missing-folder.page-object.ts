import * as browser from 'vite-plus/test/browser';

const theNotice = browser.page.getByRole('status', { name: 'Missing folder', includeHidden: true });

export const theMissingFolder = () => ({
  notice: theNotice,
  retry: theNotice.getByRole('button', { name: 'Retry', includeHidden: true }),
});
