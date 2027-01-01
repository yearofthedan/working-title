import { html } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import './banner.css';

const mostUrgentFirst = [
  'openElsewhere',
  'missingFolder',
  'notConnected',
  'changes',
  'leftOut',
  'newVersion',
] as const;

export type Notice = (typeof mostUrgentFirst)[number];

export interface Banner {
  readonly element: HTMLElement;
  readonly show: (notice: Notice, content: HTMLElement | undefined) => void;
}

export const renderBanner = (): Banner => {
  const element = rootOf(
    html`<div class="notifications" role="status" aria-live="polite"></div>`,
    HTMLDivElement,
  );
  const held = new Map<Notice, HTMLElement>();
  const showTheMostUrgent = (): void => {
    const next = mostUrgentFirst
      .map((notice) => held.get(notice))
      .find((content) => content !== undefined && content.textContent.trim() !== '');
    if (element.firstElementChild === (next ?? null)) return;
    element.replaceChildren(...(next === undefined ? [] : [next]));
  };
  const contentChanges = new MutationObserver(showTheMostUrgent);
  return {
    element,
    show: (notice, content) => {
      if (content === undefined) held.delete(notice);
      else {
        held.set(notice, content);
        contentChanges.observe(content, { childList: true, characterData: true, subtree: true });
      }
      showTheMostUrgent();
    },
  };
};
