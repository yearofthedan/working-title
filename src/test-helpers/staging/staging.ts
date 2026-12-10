import type { Locator } from 'vite-plus/test/browser';
import * as browser from 'vite-plus/test/browser';
import { settled } from '../drivers/driver';
import { laidOut } from './graph-page';
import { stopTheApp } from './the-app';

export const thePage = async (width: number): Promise<Document> => {
  await browser.page.viewport(width, 900);
  stopTheApp();
  await laidOut();
  await settled();
  document.body.replaceChildren();
  const main = document.createElement('main');
  main.style.width = `${width}px`;
  document.body.append(main);
  return document;
};
export const aPageFocusedOnSomethingUnnamed = (): Element => {
  stopTheApp();
  const unnamed = document.createElement('p');
  unnamed.tabIndex = 0;
  document.body.replaceChildren(unnamed);
  unnamed.focus();
  return document.body;
};
export const aPageWithAPathAndACard = (): Element => {
  stopTheApp();
  const path = document.createElement('nav');
  path.setAttribute('aria-label', 'Where you are');
  const list = document.createElement('ol');
  const earlier = document.createElement('li');
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = 'The story';
  earlier.append(button);
  const item = document.createElement('li');
  item.setAttribute('aria-current', 'location');
  item.textContent = 'Beat 1';
  list.append(earlier, item);
  path.append(list);
  const main = document.createElement('main');
  const card = document.createElement('fieldset');
  const legend = document.createElement('legend');
  legend.textContent = 'Beat 1';
  const field = document.createElement('textarea');
  field.setAttribute('aria-label', 'One-sentence summary');
  field.textContent = 'Maren rows out';
  card.append(legend, field);
  main.append(card);
  document.body.replaceChildren(path, main);
  return main;
};
export const setStyleOn = (part: Locator, property: string, value: string): void => {
  part.element().style.setProperty(property, value);
};
