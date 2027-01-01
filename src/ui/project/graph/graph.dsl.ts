import { nodesIn, type AriaNode } from '../../../test-helpers/drivers/aria-tree';
import type { Driver, Opening, Point } from '../../../test-helpers/drivers/driver';
import type { Part } from '../../../test-helpers/drivers/narrowing';
import { aProject, beat, scene, story, type SeededProject } from '../../../test-helpers/seed/seed';
import {
  reporting,
  reportingFocus,
  wholeTree,
  type Evidence,
  type StepAction,
} from '../../../test-helpers/runner/steps';
import { facetLabelWriterOn } from '../shared/facet-label/facet-label.dsl';
import { cardSeesOn } from './card/card.dsl';

const keys: Readonly<Record<string, string>> = {
  '↑': 'ArrowUp',
  '↓': 'ArrowDown',
  '←': 'ArrowLeft',
  '→': 'ArrowRight',
  Esc: 'Escape',
};

export interface Writer {
  opensANewProject(): Promise<void>;
  reopens(): Promise<void>;
  startsFrom(project: SeededProject): Promise<void>;
  clicks(piece: string): Promise<void>;
  clicksAwayFromTheGraph(): Promise<void>;
  putsTheFocusOnNameButtonOf(piece: string): Promise<void>;
  putsTheFocusOnTheCardOf(piece: string): Promise<void>;
  putsTheFocusOnTheAddButtonOf(piece: string): Promise<void>;
  putsTheFocusInTheFacetOf(piece: string, facet: string): Promise<void>;
  clicksTheSentenceOf(piece: string, at?: Point): Promise<void>;
  switchesTheCardOf(piece: string, to: string): Promise<void>;
  clicksTheNameOf(piece: string): Promise<void>;
  clicksTheBorderOf(piece: string): Promise<void>;
  addsUnder(piece: string, child: string): Promise<void>;
  hovers(piece: string): Promise<void>;
  scrollsTheRowSideways(piece: string, dx: number): Promise<void>;
  scrollsToTheEndFrom(piece: string): Promise<void>;
  dragsTheRow(piece: string, onto: string): Promise<void>;
  dragsTheRowByTheSentenceOf(piece: string, onto: string): Promise<void>;
  presses(key: string): Promise<void>;
  moves(direction: string): Promise<void>;
  tabsForward(): Promise<void>;
  tabsBackward(): Promise<void>;
  types(text: string, at: { readonly piece: string; readonly facet: string }): Promise<void>;
}

export interface Around {
  readonly above?: string;
  readonly beside?: readonly string[];
  readonly under?: readonly string[];
}

export interface Sees {
  currentIs(piece: string, around?: Around): Promise<Evidence>;
  becomesCurrentAndHasFocus(piece: string): Promise<Evidence>;
  tree(markFocus?: boolean): Promise<readonly AriaNode[]>;
  focusIsIn(piece: string, facet: string): Promise<Evidence>;
  focusIsOn(piece: string): Promise<Evidence>;
  focusIsOnTheName(piece: string): Promise<Evidence>;
  focusIsOnTheCard(): Promise<Evidence>;
  readsOnTheCard(piece: string, facet: string, text: string): Promise<Evidence>;
  cardAsks(piece: string, text: string): Promise<Evidence>;
  cardShows(piece: string, facet: string): Promise<Evidence>;
  isNoLongerCurrent(piece: string): Promise<Evidence>;
  isNoLongerCurrentAndHasNoFocus(piece: string): Promise<Evidence>;
}

const pieces: Readonly<Record<string, string>> = {
  'beat one': 'Beat 1',
  'beat 1': 'Beat 1',
  'beat two': 'Beat 2',
  'beat 2': 'Beat 2',
  "the first scene's card": 'Scene 1',
  'the story': 'The story',
};

// shortcut: a scene under a beat is named by its number alone, so the beat in the words is not checked, until a piece's name carries its beat.
const sceneUnderABeat = /^scene (\d+) under beat \d+$/i;

export const pieceNamed = (words: string): string => {
  const scene = sceneUnderABeat.exec(words);
  return scene?.[1] === undefined ? (pieces[words] ?? words) : `Scene ${scene[1]}`;
};

export const besideTheGraph = ' beside the graph';

export const clicking = (driver: Driver, piece: string): Promise<void> => {
  const named = pieceNamed(piece);
  return driver.click('heading', named, { role: 'group', name: named });
};

// shortcut: a phrase like "scene 2's narrative under beat 2" folds the beat into the facet, so a read drops the beat from the facet, until the table can name a piece and its beat apart.
export const underABeat = /^(?<facet>.+) under (?<beat>.+)$/;

export const writerOn = (
  driver: Driver,
  opening: Opening,
  startFrom?: (project: SeededProject) => Promise<void>,
): Writer => {
  return {
    opensANewProject: () => opening.fresh(),
    reopens: () => opening.reopen(),
    startsFrom: async (project) => {
      if (startFrom === undefined) {
        throw new Error(
          'Only the page tier starts a scenario from a seeded world: this writer was given no start from.',
        );
      }
      await startFrom(project);
    },
    clicks: (piece) => clicking(driver, piece),
    clicksAwayFromTheGraph: () => driver.clickAway(),
    putsTheFocusOnNameButtonOf: (piece) => {
      const named = pieceNamed(piece);
      return driver.focus('button', named, { role: 'group', name: named });
    },
    putsTheFocusOnTheCardOf: (piece) => driver.focus('group', pieceNamed(piece)),
    putsTheFocusOnTheAddButtonOf: (piece) =>
      driver.focus('button', 'Add a scene', { role: 'group', name: pieceNamed(piece) }),
    putsTheFocusInTheFacetOf: (piece, facet) =>
      facetLabelWriterOn(driver, { role: 'group', name: pieceNamed(piece) }).putsTheFocusIn(facet),
    clicksTheSentenceOf: (piece, at) =>
      driver.click(
        'textbox',
        'One-sentence summary',
        { role: 'group', name: pieceNamed(piece) },
        at,
      ),
    switchesTheCardOf: (piece, to) =>
      driver.click('button', to, { role: 'group', name: pieceNamed(piece) }),
    clicksTheNameOf: (piece) => clicking(driver, piece),
    // shortcut: the legend's left border, 16 px down, since a click names a part or a point on one and the card's own parts are its fields; upgrade when the card names its border.
    clicksTheBorderOf: (piece) =>
      driver.click('group', pieceNamed(piece), undefined, { x: 0, y: 16 }),
    addsUnder: async (piece, child) => {
      await clicking(driver, piece);
      await driver.click('button', `Add a ${child}`, { role: 'group', name: pieceNamed(piece) });
    },
    hovers: (piece) => driver.hover('group', pieceNamed(piece)),
    scrollsTheRowSideways: (piece, dx) => driver.scrollSideways('heading', pieceNamed(piece), dx),
    scrollsToTheEndFrom: (piece) => {
      const named = pieceNamed(piece);
      return driver.scrollToTheEnd('heading', named, { role: 'group', name: named });
    },
    dragsTheRow: (piece, onto) =>
      driver.drag(
        { role: 'heading', name: pieceNamed(piece) },
        { role: 'heading', name: pieceNamed(onto) },
      ),
    dragsTheRowByTheSentenceOf: (piece, onto) =>
      driver.drag(
        {
          role: 'textbox',
          name: 'One-sentence summary',
          within: { role: 'group', name: pieceNamed(piece) },
        },
        { role: 'heading', name: pieceNamed(onto) },
      ),
    presses: (key) => driver.press(key === 'Esc' ? 'Escape' : key),
    moves: (direction) => driver.press(keys[direction] ?? direction),
    tabsForward: () => driver.press('Tab'),
    tabsBackward: () => driver.press('Shift+Tab'),
    types: async (text, at) => {
      if (underABeat.test(at.facet) || at.facet.endsWith(besideTheGraph)) {
        throw new Error(`types needs the app's path or panel for "${at.facet}"`);
      }
      await driver.type(text, at.facet, { role: 'group', name: at.piece });
    },
  };
};

interface Drawn {
  readonly name: string;
  readonly current: boolean;
  readonly row: string;
}

const drawnIn = (nodes: readonly AriaNode[]): readonly Drawn[] =>
  nodes.flatMap((node) => {
    const row = node.role === 'toolbar' ? node.name : undefined;
    const under =
      row === undefined
        ? []
        : node.children.flatMap((child) =>
            child.role === 'group' && child.name !== undefined
              ? [{ name: child.name, current: child.current, row }]
              : [],
          );
    return [...under, ...drawnIn(node.children)];
  });

const drawn = async (driver: Driver): Promise<readonly Drawn[]> => drawnIn(await driver.tree());

const theCurrent = (pieces: readonly Drawn[], name: string): Drawn => {
  const current = pieces.filter((piece) => piece.current);
  const [only] = current;
  if (current.length !== 1 || only?.name !== name) {
    throw new Error(`the current piece is ${only?.name ?? 'nothing'}, not ${name}`);
  }
  return only;
};

const sameNames = (what: string, found: readonly string[], wanted: readonly string[]): void => {
  if (found.join(', ') !== wanted.join(', ')) {
    throw new Error(`the ${what} are ${found.join(', ') || 'none'}, not ${wanted.join(', ')}`);
  }
};

const above = (pieces: readonly Drawn[], current: Drawn, name: string): Drawn => {
  const at = pieces.indexOf(current);
  const parent = pieces.find(
    (piece, index) => index < at && piece.row !== current.row && piece.name === name,
  );
  if (parent === undefined) {
    throw new Error(`${name} is not on the graph above the current piece`);
  }
  return parent;
};

const beside = (
  pieces: readonly Drawn[],
  current: Drawn,
  names: readonly string[],
): readonly Drawn[] => {
  const siblings = pieces.filter((piece) => piece.row === current.row && !piece.current);
  sameNames(
    'pieces beside the current piece',
    siblings.map((piece) => piece.name),
    names,
  );
  return siblings;
};

const under = (
  pieces: readonly Drawn[],
  current: Drawn,
  names: readonly string[],
): readonly Drawn[] => {
  const at = pieces.indexOf(current);
  const children = pieces.filter((piece, index) => index > at && piece.row !== current.row);
  sameNames(
    'pieces under the current piece',
    children.map((piece) => piece.name),
    names,
  );
  return children;
};

const theRowsOf = (cards: readonly Drawn[]): readonly Part[] => {
  const rows = new Set<string>();
  return cards
    .map((card): Part => ({ role: 'toolbar', name: card.row }))
    .filter((part) => {
      const row = `${part.role} ${part.name}`;
      if (rows.has(row)) return false;
      rows.add(row);
      return true;
    });
};

export const seesOn = (driver: Driver): Sees => {
  const readsOnTheCard = async (piece: string, facet: string, text: string): Promise<Evidence> => {
    const field = underABeat.exec(facet)?.groups?.['facet'] ?? facet;
    const held = await driver.value(field, { role: 'group', name: pieceNamed(piece) });
    if (held !== text) {
      throw new Error(
        `${piece}'s ${facet} on its card reads ${JSON.stringify(held)}, not ${JSON.stringify(text)}`,
      );
    }
    return reporting({
      role: 'textbox',
      name: field,
      within: { role: 'group', name: pieceNamed(piece) },
    });
  };

  const partsOfTheCurrent = async (piece: string, around: Around = {}): Promise<Part[]> => {
    const pieces = await drawn(driver);
    const current = theCurrent(pieces, piece);
    const parts: Part[] = [{ role: 'group', name: current.name }];
    if (around.above !== undefined) {
      parts.push({ role: 'group', name: above(pieces, current, pieceNamed(around.above)).name });
    }
    if (around.beside !== undefined) {
      parts.push(...theRowsOf(beside(pieces, current, around.beside.map(pieceNamed))));
    }
    if (around.under !== undefined) {
      parts.push(...theRowsOf(under(pieces, current, around.under.map(pieceNamed))));
    }
    return parts;
  };

  const insistTheFocusIsOnTheCurrentCard = async (): Promise<Part> => {
    const current = (await drawn(driver)).filter((piece) => piece.current);
    const [only] = current;
    if (current.length !== 1 || only === undefined) {
      throw new Error('the graph draws no one current piece');
    }
    if (!(await driver.focusIs('group', only.name))) {
      throw new Error(`the focus is not on ${only.name}'s card`);
    }
    return { role: 'group', name: only.name };
  };

  const insistNoLongerCurrent = async (piece: string): Promise<string> => {
    const named = pieceNamed(piece);
    const found = (await drawn(driver)).find((card) => card.name === named);
    if (found === undefined) throw new Error(`${piece} is not on the graph`);
    if (found.current) throw new Error(`${piece} is still the current piece`);
    return named;
  };

  return {
    currentIs: async (piece, around = {}) => reporting(...(await partsOfTheCurrent(piece, around))),
    becomesCurrentAndHasFocus: async (piece) => {
      await partsOfTheCurrent(piece);
      return reportingFocus(await insistTheFocusIsOnTheCurrentCard());
    },
    tree: (markFocus = false) => driver.tree(markFocus),
    focusIsIn: async (piece, facet) => {
      if (!(await driver.focusIs('textbox', facet, { role: 'group', name: piece }))) {
        throw new Error(`the focus is not in ${piece}'s ${facet}`);
      }
      return reportingFocus({ role: 'group', name: pieceNamed(piece) });
    },
    focusIsOn: async (piece) => {
      if (!(await driver.focusIs('group', pieceNamed(piece)))) {
        throw new Error(`the focus is not on ${piece}`);
      }
      return reportingFocus({ role: 'group', name: pieceNamed(piece) });
    },
    focusIsOnTheName: async (piece) => {
      if (!(await driver.focusIs('button', piece, { role: 'group', name: piece }))) {
        throw new Error(`the focus is not on ${piece}'s name`);
      }
      return reportingFocus({ role: 'group', name: pieceNamed(piece) });
    },
    focusIsOnTheCard: async () => reportingFocus(await insistTheFocusIsOnTheCurrentCard()),
    isNoLongerCurrent: async (piece) =>
      reporting({ role: 'group', name: await insistNoLongerCurrent(piece) }),
    isNoLongerCurrentAndHasNoFocus: async (piece) => {
      const named = await insistNoLongerCurrent(piece);
      if (await driver.focusIs('group', named)) {
        throw new Error(`the focus is still on ${piece}'s card`);
      }
      return reportingFocus({ role: 'group', name: named });
    },
    readsOnTheCard,
    cardShows: async (piece, facet) => {
      const named = pieceNamed(piece);
      const card = nodesIn(await driver.tree()).find(
        ({ role, name }) => role === 'group' && name === named,
      );
      const fields = (card?.children ?? []).flatMap(({ role, name }) =>
        role === 'textbox' && name !== undefined ? [name] : [],
      );
      sameNames(
        `facets ${piece}'s card shows`,
        fields.map((name) => name.toLowerCase()),
        [facet],
      );
      return reporting({ role: 'group', name: named });
    },
    cardAsks: cardSeesOn(driver).asks,
  };
};

const twoBeats = story(beat(), beat());
const theStoryWritten = {
  ...story(beat()),
  facets: {
    'one-sentence-summary': 'A ferryman must cross a river that takes a memory each trip',
    'one-paragraph-summary':
      "A ferryman crosses a river that takes a memory each trip. It takes his wife's face. Then it takes his daughter's name. He burns his boat to be free of it. He swims back for them, and forgets only the river.",
  },
};
const aBeatWithTwoScenes = story(beat(scene(), scene()));

export const graphSteps = (writer: Writer, sees: Sees): Record<string, StepAction> => ({
  'a new project': () => writer.opensANewProject(),
  'the writer opens the app': () => writer.opensANewProject(),
  'the story\'s card reads "{text}"': ({ text }) => sees.cardAsks('The story', text),
  "the story's one-sentence summary and one-paragraph summary are written": () =>
    writer.startsFrom(aProject({ ...theStoryWritten, children: [] })),
  "the story's one-sentence summary and one-paragraph summary are written, and it has a beat": () =>
    writer.startsFrom(aProject(theStoryWritten)),
  'the writer switches the story\'s card to "{choice}"': ({ choice }) =>
    writer.switchesTheCardOf('The story', choice),
  "focus moves to the story's {facet}": ({ facet }) => sees.focusIsIn('The story', facet),
  "the story's card shows its {facet}": ({ facet }) => sees.cardShows('The story', facet!),
  'the story is on screen': () => writer.startsFrom(aProject(story())),
  '{piece} is in focus': ({ piece }) => sees.focusIsOn(piece),
  'the writer types "{text}" as {piece}\'s {facet}': ({ text, piece, facet }) =>
    writer.types(text, { piece, facet }),
  '{piece}\'s {facet} on its card reads "{text}"': ({ piece, facet, text }) =>
    sees.readsOnTheCard(piece, facet, text),
  'the writer clicks {piece}': ({ piece }) => writer.clicks(piece),
  'presses {key}': ({ key }) => writer.moves(key),
  'the writer presses {key}': ({ key }) => writer.moves(key),
  'the writer tabs forward': () => writer.tabsForward(),
  'the writer tabs backward': () => writer.tabsBackward(),
  'a project with a beat': () => writer.startsFrom(aProject(story(beat()))),
  'a project with two beats': () => writer.startsFrom(aProject(story(beat(), beat()))),
  'a project with two scenes under {beat}': ({ beat: named }) => {
    if (pieceNamed(named) !== 'Beat 1') throw new Error(`a project has no ${named}`);
    return writer.startsFrom(aProject(aBeatWithTwoScenes));
  },
  'beat one is current with tab focus': () => writer.clicks('beat one'),
  'a current beat with two scenes': async () => {
    await writer.startsFrom(aProject(aBeatWithTwoScenes));
    await writer.clicks('Beat 1');
  },
  'two beats, the first current with tab focus': async () => {
    await writer.startsFrom(aProject(twoBeats));
    await writer.clicks('Beat 1');
  },
  'a beat with two scenes, the beat current': async () => {
    await writer.startsFrom(aProject(aBeatWithTwoScenes));
    await writer.clicks('Beat 1');
  },
  'focus on its first scene': () => writer.putsTheFocusOnNameButtonOf('Scene 1'),
  'the first scene has focus': () => writer.putsTheFocusOnNameButtonOf('Scene 1'),
  'focus moves to scene one under beat one': () => sees.focusIsOnTheName('Scene 1'),
  'focus moves to the story': () => sees.focusIsOnTheName('The story'),
  'focus moves to its card': () => sees.focusIsOnTheCard(),
  'beat one stays current': () => sees.currentIs('Beat 1'),
  'the first scene becomes current, and has focus': () => sees.becomesCurrentAndHasFocus('Scene 1'),
  'the second scene becomes current, and has focus': () =>
    sees.becomesCurrentAndHasFocus('Scene 2'),
  'the second beat becomes current, and has focus': () => sees.becomesCurrentAndHasFocus('Beat 2'),
  'the first beat is no longer current, and no longer has focus': () =>
    sees.isNoLongerCurrentAndHasNoFocus('Beat 1'),
  'the writer types "{text}" into {piece}\'s {facet}': ({ text, piece, facet }) =>
    writer.types(text, { piece, facet }),
  'the writer adds a {child} under {piece}': ({ child, piece }) => writer.addsUnder(piece, child),
  'adds a {child} under {piece}': ({ child, piece }) => writer.addsUnder(piece, child),
  'the writer sees the story, with its one-sentence summary and a button to add a beat, and no beats':
    () => wholeTree(),
  'a beat appears under the story, with its one-sentence summary': () =>
    sees.currentIs('Beat 1', { above: 'The story' }),
  'scene 1 under beat 1 is current, with beat 1 above it and scene 2 beside it': () =>
    sees.currentIs('Scene 1', { above: 'Beat 1', beside: ['Scene 2'] }),
  'beat 1 is current, with scenes 1 and 2 under it': () =>
    sees.currentIs('Beat 1', { under: ['Scene 1', 'Scene 2'] }),
  'scene 2 under beat 1 is current, and has focus': () => sees.becomesCurrentAndHasFocus('Scene 2'),
});
