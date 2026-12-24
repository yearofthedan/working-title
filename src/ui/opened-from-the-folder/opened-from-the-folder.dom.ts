import type { Rehomed } from '../../application/restore/restore';
import { html } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { strings } from '../strings/strings';
import { linesFor } from './opened-from-the-folder';

export const renderOpenedFromTheFolder = (
  title: string,
  folder: string,
  unopened: readonly string[],
  rehomed: readonly Rehomed[],
): HTMLElement | undefined => {
  const lines = linesFor(title, folder, unopened, rehomed);
  if (lines.length === 0) return undefined;
  return rootOf(
    html`<div role="status" aria-label=${strings.openedFromTheFolder.name}>
      ${lines.map((line) => html`<p>${line}</p>`)}
    </div>`,
    HTMLDivElement,
  );
};
