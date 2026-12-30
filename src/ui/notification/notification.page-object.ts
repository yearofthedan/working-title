import * as browser from 'vite-plus/test/browser';

// shortcut: the new version's notification is found as the unnamed paragraph in the banner or on the page, since the banner's other lines share its role; upgrade when it has a name of its own.
const theStatus = browser.page
  .getByRole('status', { includeHidden: true })
  .and(
    browser.page.getByElement(
      'body > [role="status"], .notifications > p[role="status"]:not([aria-label])',
    ),
  );

export const theNotification = () => ({
  notification: theStatus,
  reload: theStatus.getByRole('button', { name: 'Reload', includeHidden: true }),
  dismiss: theStatus.getByRole('button', { name: 'Dismiss', includeHidden: true }),
});
