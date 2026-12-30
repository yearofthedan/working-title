import * as browser from 'vite-plus/test/browser';

const theNotice = browser.page.getByElement('.changed-files');

export const theChangedFiles = () => ({
  notice: theNotice,
  compare: theNotice.getByRole('button', { name: 'Compare', includeHidden: true }),
});
