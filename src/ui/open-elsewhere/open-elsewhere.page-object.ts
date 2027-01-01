import * as browser from 'vite-plus/test/browser';

const theNotice = browser.page.getByElement('.open-elsewhere');

export const theOpenElsewhere = () => ({
  notice: theNotice,
  useItHere: theNotice.getByRole('button', { name: 'Use it here', includeHidden: true }),
});
