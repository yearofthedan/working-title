import * as browser from 'vite-plus/test/browser';

const theLine = browser.page.getByElement('.folder-connection');

export const theFolderConnection = () => ({
  line: theLine,
  reconnect: theLine.getByRole('button', { name: 'Reconnect…', includeHidden: true }),
});
