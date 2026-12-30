import * as browser from 'vite-plus/test/browser';

const theRegion = browser.page
  .getByRole('status', { includeHidden: true })
  .and(browser.page.getByElement('.notifications'));

export const theBanner = () => ({
  region: theRegion,
  notice: (words: string) => theRegion.getByText(words),
});
