import * as browser from 'vite-plus/test/browser';

export const thePageHolds = (): readonly string[] =>
  [...document.body.children].map((child) => child.tagName.toLowerCase());

export const thePanelBesideTheGraph = () => ({ panels: browser.page.getByElement('aside') });
