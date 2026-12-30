import type { OpenProject, PieceView } from '../../../application/project/project';
import { renderPanel, type Panel } from './panel.dom';
import type { ChangedFileChoice } from './changed-file/changed-file.dom';

export const theBeat: PieceView = {
  id: 'beat-2',
  name: 'Beat 2',
  facets: [{ id: 'one-sentence-summary', label: 'One-sentence summary', text: '' }],
  longFacets: [
    { id: 'paragraph', label: 'Paragraph', text: '' },
    { id: 'page', label: 'Page', text: '' },
  ],
  children: [],
  childLabel: 'Scene',
};

export interface PanelHooks {
  readonly elaborate?: OpenProject['elaborate'];
  readonly close?: () => void;
  readonly choose?: (pieceId: string, choice: ChangedFileChoice) => Promise<string | undefined>;
}

export const mountThePanel = (piece: PieceView = theBeat, hooks: PanelHooks = {}): Panel => {
  const panel = renderPanel({
    elaborate: hooks.elaborate ?? (() => Promise.resolve()),
    close: hooks.close ?? (() => undefined),
    choose: hooks.choose ?? (() => Promise.resolve(undefined)),
  });
  document.body.replaceChildren(panel.element);
  panel.open(piece);
  return panel;
};

export const theAppSetsAField = (panel: Panel, facetId: string, text: string): void => {
  panel.show(facetId, text);
};

export const theAppClosesThePanel = (panel: Panel): void => {
  panel.close();
};
