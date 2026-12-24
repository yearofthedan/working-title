import * as browser from 'vite-plus/test/browser';

// shortcut: the app's own notification is found as body's status child, since the banner's own status line and a changed file's carry the same role; upgrade when the notification has a name of its own to match on.
const theStatus = browser.page
  .getByRole('status', { includeHidden: true })
  .and(browser.page.getByElement('body > [role="status"]'));

export const theNotification = () => ({
  notification: theStatus,
  reload: theStatus.getByRole('button', { name: 'Reload', includeHidden: true }),
});
