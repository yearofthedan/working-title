import * as browser from 'vite-plus/test/browser';

const theBanner = browser.page.getByRole('banner', { includeHidden: true });
const thePath = theBanner.getByRole('navigation', { name: 'Where you are' });

export const theHeading = () => ({
  banner: theBanner,
  heading: theBanner.getByRole('heading', { includeHidden: true }),
  yourProjects: theBanner.getByRole('button', { name: 'Your projects', includeHidden: true }),
  path: thePath,
  currentPiece: thePath.getByElement('[aria-current]'),
  pathButtons: thePath.getByRole('button', { includeHidden: true }),
});
