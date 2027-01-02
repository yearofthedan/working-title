import type { Locator } from 'vite-plus/test/browser';
import { widthOf } from '../../../test-helpers/measures';

export const textDrawnIn = (part: Locator): string => {
  const texts = document.createTreeWalker(part.element(), NodeFilter.SHOW_TEXT);
  const drawn: string[] = [];
  for (let node = texts.nextNode(); node !== null; node = texts.nextNode()) {
    const holder = node.parentElement;
    if (holder !== null && widthOf(holder) > 1) drawn.push(node.textContent ?? '');
  }
  return drawn.join('');
};
