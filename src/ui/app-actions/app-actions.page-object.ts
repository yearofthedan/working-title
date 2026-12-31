import * as browser from 'vite-plus/test/browser';

const group = browser.page.getByRole('group', {
  name: 'Actions',
  exact: true,
  includeHidden: true,
});

export const theAppActions = () => ({
  group,
  arrow: group.getByRole('button', { name: 'Actions', exact: true, includeHidden: true }),
  hideHelp: group.getByRole('button', { name: 'Hide help', exact: true, includeHidden: true }),
  showHelp: group.getByRole('button', { name: 'Show help', exact: true, includeHidden: true }),
});
