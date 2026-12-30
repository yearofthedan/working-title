import { html } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';

const mostUrgentFirst = [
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
  const element = rootOf(html`<div class="notifications"></div>`, HTMLDivElement);
  const shown = new Map<Notice, HTMLElement>();
  return {
    element,
    show: (notice, content) => {
      const before = shown.get(notice);
      if (before === content) return;
      before?.remove();
      shown.delete(notice);
      if (content === undefined) return;
      const next = mostUrgentFirst
        .slice(mostUrgentFirst.indexOf(notice) + 1)
        .map((less) => shown.get(less))
        .find((one) => one?.isConnected === true);
      element.insertBefore(content, next ?? null);
      shown.set(notice, content);
    },
  };
};
