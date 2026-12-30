import * as browser from 'vite-plus/test/browser';

const theNotice = browser.page.getByRole('status', { name: 'Changed files', includeHidden: true });

export const theChangedFiles = () => ({
  notice: theNotice,
  compare: theNotice.getByRole('button', { name: 'Compare', includeHidden: true }),
});
