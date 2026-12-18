import * as browser from 'vite-plus/test/browser';

const theStatus = browser.page.getByRole('status', { includeHidden: true });

export const theNotification = () => ({
  notification: theStatus,
  reload: theStatus.getByRole('button', { name: 'Reload', includeHidden: true }),
});
