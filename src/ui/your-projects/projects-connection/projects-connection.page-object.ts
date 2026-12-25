import * as browser from 'vite-plus/test/browser';

const theLine = browser.page.getByRole('status', {
  name: 'Your projects folder',
  exact: true,
  includeHidden: true,
});

export const theProjectsConnection = () => ({
  line: theLine,
  reconnect: theLine.getByRole('button', { name: 'Reconnect…', includeHidden: true }),
});
