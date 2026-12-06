import type { DrawnCard } from '../graph.dsl';

export const drawn = (root: ParentNode = document): readonly DrawnCard[] =>
  [...root.querySelectorAll<HTMLElement>('main fieldset')].map((card) => ({
    name: card.querySelector('h2, h3, h4')?.textContent ?? '',
    current: card.getAttribute('aria-current') === 'location',
    row: card.closest<HTMLElement>('[role="toolbar"]')?.getAttribute('aria-label') ?? '',
  }));
