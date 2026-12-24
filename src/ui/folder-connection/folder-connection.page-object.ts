import * as browser from 'vite-plus/test/browser';

const theLine = browser.page.getByRole('status', { name: 'Your folder', includeHidden: true });

export const theFolderConnection = () => ({
  line: theLine,
  reconnect: theLine.getByRole('button', { name: 'Reconnect…', includeHidden: true }),
});
