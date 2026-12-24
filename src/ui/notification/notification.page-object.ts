import * as browser from 'vite-plus/test/browser';

// shortcut: the notification is the app's own status line, a child of body; the project heading keeps a status line of its own inside the banner, so the page-level role alone matches two.
const theStatus = browser.page
  .getByRole('status', { includeHidden: true })
  .and(browser.page.getByElement('body > [role="status"]'));

export const theNotification = () => ({
  notification: theStatus,
  reload: theStatus.getByRole('button', { name: 'Reload', includeHidden: true }),
});
