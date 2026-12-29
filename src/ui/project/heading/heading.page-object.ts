import * as browser from 'vite-plus/test/browser';

const theBanner = browser.page.getByRole('banner', { includeHidden: true });
const thePath = theBanner.getByRole('navigation', { name: 'Where you are' });
const theNotice = theBanner.getByRole('status', { includeHidden: true });

export const theHeading = () => ({
  banner: theBanner,
  heading: theBanner.getByRole('heading', { includeHidden: true }),
  yourProjects: theBanner.getByRole('button', { name: 'Your projects', includeHidden: true }),
  change: theNotice,
  compare: theNotice.getByRole('button', { name: 'Compare', includeHidden: true }),
  retry: theNotice.getByRole('button', { name: 'Retry', includeHidden: true }),
  path: thePath,
  currentPiece: thePath.getByElement('[aria-current]'),
  pathButtons: thePath.getByRole('button', { includeHidden: true }),
});
