import * as browser from 'vite-plus/test/browser';

const theNewVersion = browser.page.getByElement('.new-version');

export const theNotification = () => ({
  notification: theNewVersion,
  reload: theNewVersion.getByRole('button', { name: 'Reload', includeHidden: true }),
  dismiss: theNewVersion.getByRole('button', { name: 'Dismiss', includeHidden: true }),
});
