import * as browser from 'vite-plus/test/browser';

export const theBannerNotice = (words: string) => browser.page.getByText(words);
