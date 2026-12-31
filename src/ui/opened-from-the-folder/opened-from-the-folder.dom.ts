import type { Rehomed } from '../../application/restore/restore';
import { html } from '../toolkit/markup/lit';
import { rootOf } from '../toolkit/markup/render-template.dom';
import { strings } from '../toolkit/strings/strings';
import { linesFor } from './opened-from-the-folder';

export const renderOpenedFromTheFolder = (
  title: string,
  folder: string,
  unopened: readonly string[],
  rehomed: readonly Rehomed[],
): HTMLElement | undefined => {
  const lines = linesFor(title, folder, unopened, rehomed);
  if (lines.length === 0) return undefined;
  const { dismiss } = strings.openedFromTheFolder;
  const element = rootOf(
    html`<div class="opened-from-the-folder">
      ${lines.slice(0, -1).map((line) => html`<p>${line}</p>`)}
      <p>${lines.at(-1)} <button type="button">${dismiss}</button></p>
    </div>`,
    HTMLDivElement,
  );
  element.querySelector('button')!.addEventListener('click', () => element.replaceChildren());
  return element;
};
