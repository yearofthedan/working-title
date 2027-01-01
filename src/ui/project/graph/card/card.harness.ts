import type { OpenProject, PieceView } from '../../../../application/project/project';
import { root } from '../../../test-helpers/staging';
import type { CardLook } from './card';
import { renderCard, type Card } from './card.dom';

export const theBeat: PieceView = {
  id: 'beat-2',
  name: 'Beat 2',
  facets: [{ id: 'one-sentence-summary', label: 'One-sentence summary', text: '' }],
  longFacets: [{ id: 'paragraph', label: 'Paragraph', text: '' }],
  children: [],
  childLabel: 'Scene',
};

export const aGuidedBeat: PieceView = {
  ...theBeat,
  facets: [
    {
      id: 'one-sentence-summary',
      label: 'One-sentence summary',
      shortName: 'Sentence',
      text: '',
      guidance: 'Say it in a line.',
    },
    { id: 'mood', label: 'Mood', text: '', guidance: 'Say how it feels.' },
  ],
};

export const aBeatWritten = (first: string, second: string): PieceView => ({
  ...aGuidedBeat,
  facets: aGuidedBeat.facets.map((facet, at) => ({ ...facet, text: [first, second][at]! })),
});

export interface CardHooks {
  readonly piece?: PieceView;
  readonly helpShown?: boolean;
  readonly elaborate?: OpenProject['elaborate'];
  readonly addChild?: () => void;
  readonly openBeside?: () => void;
}

export const drawAs = (card: Card, as: CardLook, piece: PieceView, helpShown = true): void =>
  card.update({
    piece,
    look: as,
    focus: { element: true, fields: true, name: false },
    open: false,
    shown: undefined,
    helpShown,
  });

export const mountTheCard = (as: CardLook, hooks: CardHooks = {}): Card => {
  const piece = hooks.piece ?? theBeat;
  const main = root('main');
  const card = renderCard(piece, {
    level: 1,
    current: () => true,
    elaborate: hooks.elaborate ?? (() => Promise.resolve()),
    goTo: () => undefined,
    addChild: hooks.addChild ?? (() => undefined),
    openBeside: hooks.openBeside ?? (() => undefined),
    resized: () => undefined,
  });
  drawAs(card, as, piece, hooks.helpShown);
  main.append(card.element);
  return card;
};

export const theCardSettles = async (): Promise<void> => {
  await document.fonts.ready;
};

export const stageTheCard = async (): Promise<void> => {
  mountTheCard('current').focus();
};

export const placeInTheMiddle = (card: Card): void => {
  const main = document.querySelector('main')!;
  card.placeAt(main.clientWidth / 2, main.clientHeight / 2);
};

export const stageTheCardUnfocused = async (): Promise<void> => {
  placeInTheMiddle(mountTheCard('current'));
};
