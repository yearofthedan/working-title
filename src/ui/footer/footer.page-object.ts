import * as browser from 'vite-plus/test/browser';

const footer = browser.page.getByRole('contentinfo', { includeHidden: true });

export const theFooter = () => ({
  footer,
  actions: footer.getByRole('button', { name: 'Actions', exact: true, includeHidden: true }),
  hideHelp: footer.getByRole('button', { name: 'Hide help', exact: true, includeHidden: true }),
  showHelp: footer.getByRole('button', { name: 'Show help', exact: true, includeHidden: true }),
});
