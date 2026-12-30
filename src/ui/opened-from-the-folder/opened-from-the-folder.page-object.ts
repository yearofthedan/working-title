import * as browser from 'vite-plus/test/browser';

export const theOpenedFromTheFolder = () => ({
  notice: browser.page.getByElement('.opened-from-the-folder'),
});
