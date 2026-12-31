import type { OpenProject, PieceView } from '../../../application/project/project';
import type { Timer } from '../../../application/utils/timer';
import { aFakeTimer } from '../../../test-helpers/folders/fake-timer';
import { renderPanel, type Panel } from './panel.dom';
import type { ChangedFileChoice } from './changed-file/changed-file.dom';
import { aChangedFile } from './changed-file/changed-file.harness';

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

export const aGuidedBeat: PieceView = {
  ...theBeat,
  facets: [
    {
      id: 'one-sentence-summary',
      label: 'One-sentence summary',
      text: '',
      guidance: 'Say it in a line.',
    },
  ],
  longFacets: [
    { id: 'paragraph', label: 'Paragraph', text: '' },
    { id: 'page', label: 'Page', text: '', guidance: 'Say it in a page.' },
  ],
};

export interface PanelHooks {
  readonly elaborate?: OpenProject['elaborate'];
  readonly timer?: Timer;
  readonly close?: () => void;
  readonly choose?: (pieceId: string, choice: ChangedFileChoice) => Promise<string | undefined>;
}

export const mountThePanel = (piece: PieceView = theBeat, hooks: PanelHooks = {}): Panel => {
  const panel = renderPanel({
    timer: hooks.timer ?? aFakeTimer(),
    elaborate: hooks.elaborate ?? (() => Promise.resolve()),
    close: hooks.close ?? (() => undefined),
    choose: hooks.choose ?? (() => Promise.resolve(undefined)),
  });
  document.body.replaceChildren(panel.element);
  panel.open(piece);
  return panel;
};

export const theGraphBesideThePanel = { role: 'main', name: 'The graph' } as const;

export const placeTheGraphBesideThePanel = (): void => {
  const graph = document.createElement('main');
  graph.setAttribute('aria-label', theGraphBesideThePanel.name);
  graph.style.height = '100px';
  document.body.append(graph);
};

export const theFieldBesideThePanel = 'Beside the panel';

export const placeAFieldBesideThePanel = (text: string): void => {
  const field = document.createElement('textarea');
  field.setAttribute('aria-label', theFieldBesideThePanel);
  field.value = text;
  document.body.append(field);
};

export const theAppSetsAField = (panel: Panel, facetId: string, text: string): void => {
  panel.show(facetId, text);
};

export const theAppClosesThePanel = (panel: Panel): void => {
  panel.close();
};

export const theAppLeavesTheProject = (panel: Panel): void => {
  panel.stop();
  panel.element.remove();
};

export const theAppShowsHelp = (panel: Panel, shown: boolean): void => {
  panel.showHelp(shown);
};

export const theAppOpensThePanelAgain = (panel: Panel, piece: PieceView): void => {
  panel.close();
  panel.open(piece);
};

export const theAppShowsAChangedFile = (panel: Panel): void => {
  panel.showChange(aChangedFile.id, aChangedFile);
};
