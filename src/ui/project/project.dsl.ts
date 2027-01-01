import { nodesIn, type AriaNode } from '../../test-helpers/drivers/aria-tree';
import type { Driver, Opening } from '../../test-helpers/drivers/driver';
import { aProject, beat, story, type SeededProject } from '../../test-helpers/seed/seed';
import {
  reporting,
  wholeTree,
  type Evidence,
  type StepAction,
} from '../../test-helpers/runner/steps';
import {
  besideTheGraph,
  clicking,
  graphSteps,
  pieceNamed,
  seesOn,
  underABeat,
  writerOn,
  type Sees,
  type Writer,
} from './graph/graph.dsl';
import { headingWriterOn, type HeadingWriter } from './heading/heading.dsl';
import { panelWriterOn, type PanelWriter } from './panel/panel.dsl';

export interface ProjectWriter extends Writer, PanelWriter, HeadingWriter {
  makesCurrent(piece: string): Promise<void>;
  opensBeside(piece: string): Promise<void>;
  clicksOpenBesideOn(piece: string): Promise<void>;
  types(text: string, at: { readonly piece: string; readonly facet: string }): Promise<void>;
  typesBeside(text: string, at: { readonly piece: string; readonly facet: string }): Promise<void>;
}

export interface ProjectSees extends Sees {
  panelIsOpenOn(piece: string): Promise<Evidence>;
  noPanelIsOpen(): Promise<Evidence>;
  readsBeside(piece: string, facet: string, text: string): Promise<Evidence>;
  focusIsInTheParagraph(): Promise<void>;
}

const shows = (nodes: readonly AriaNode[], piece: string): boolean =>
  nodesIn(nodes).some(
    (node) => node.role === 'group' && node.name?.toLowerCase() === piece.toLowerCase(),
  );

const panelsIn = (nodes: readonly AriaNode[]): readonly AriaNode[] =>
  nodesIn(nodes).filter((node) => node.role === 'complementary');

const reaching = async (driver: Driver, piece: string): Promise<void> => {
  if (!shows(await driver.tree(), pieceNamed(piece))) {
    await headingWriterOn(driver).clicksThePathTo('The story');
  }
  await clicking(driver, piece);
};

const openingBeside = async (driver: Driver, piece: string): Promise<void> => {
  const named = pieceNamed(piece);
  await reaching(driver, piece);
  await driver.click('button', 'Open beside', { role: 'group', name: named });
};

export const projectWriterOn = (
  driver: Driver,
  opening: Opening,
  startFrom?: (project: SeededProject) => Promise<void>,
): ProjectWriter => ({
  ...writerOn(driver, opening, startFrom),
  ...headingWriterOn(driver),
  makesCurrent: (piece) => reaching(driver, piece),
  addsUnder: async (piece, child) => {
    const named = pieceNamed(piece);
    await reaching(driver, piece);
    await driver.click('button', `Add a ${child}`, { role: 'group', name: named });
  },
  opensBeside: (piece) => openingBeside(driver, piece),
  clicksOpenBesideOn: async (piece) => {
    const named = pieceNamed(piece);
    await driver.hover('group', named);
    await driver.click('button', 'Open beside', { role: 'group', name: named });
  },
  ...panelWriterOn(driver),
  // shortcut: a facet written "{facet} under {beat}" makes that beat current first, until the table can name a piece and its beat apart.
  types: async (text, at) => {
    const under = underABeat.exec(at.facet)?.groups;
    const beat = under?.['beat'];
    const facet = under?.['facet'] ?? at.facet;
    if (beat !== undefined) await reaching(driver, beat);
    await driver.type(text, facet, { role: 'group', name: at.piece });
  },
  typesBeside: (text, at) =>
    driver.type(text, at.facet, { role: 'complementary', name: pieceNamed(at.piece) }),
});

export const projectSeesOn = (driver: Driver): ProjectSees => ({
  ...seesOn(driver),
  panelIsOpenOn: async (piece) => {
    const open = panelsIn(await driver.tree()).some(
      (node) => node.name?.toLowerCase() === pieceNamed(piece).toLowerCase(),
    );
    if (!open) throw new Error(`${piece} is not open beside the graph`);
    return reporting({ role: 'complementary', name: pieceNamed(piece) });
  },
  noPanelIsOpen: async () => {
    if (panelsIn(await driver.tree()).length > 0) {
      throw new Error('something is open beside the graph');
    }
    return wholeTree();
  },
  readsBeside: async (piece, facet, text) => {
    const held = await driver.value(facet, { role: 'complementary', name: pieceNamed(piece) });
    if (held !== text) {
      throw new Error(
        `${piece}'s ${facet} beside the graph reads ${JSON.stringify(held)}, not ${JSON.stringify(text)}`,
      );
    }
    return reporting({
      role: 'textbox',
      name: facet,
      within: { role: 'complementary', name: pieceNamed(piece) },
    });
  },
  focusIsInTheParagraph: async () => {
    if (!(await driver.focusIs('textbox', 'Paragraph'))) {
      throw new Error('the focus is not in the paragraph beside the graph');
    }
  },
});

const typesIn = (
  writer: ProjectWriter,
  text: string,
  piece: string,
  facet: string,
): Promise<void> =>
  facet.endsWith(besideTheGraph)
    ? writer.typesBeside(text, { piece, facet: facet.slice(0, -besideTheGraph.length) })
    : writer.types(text, { piece, facet });

export const projectSteps = (
  writer: ProjectWriter,
  sees: ProjectSees,
): Record<string, StepAction> => ({
  ...graphSteps(writer, sees),
  'beat 1 is open beside the graph': async () => {
    await writer.startsFrom(aProject(story(beat())));
    await writer.opensBeside('beat 1');
  },
  'a project with two beats, beat 1 is open beside the graph': async () => {
    await writer.startsFrom(aProject(story(beat(), beat())));
    await writer.opensBeside('beat 1');
  },
  '{piece} is still open beside the graph': ({ piece }) => sees.panelIsOpenOn(piece),
  '{scene} under {beat} is open beside the graph, with its narrative and then its prose': ({
    scene,
  }) => sees.panelIsOpenOn(scene),
  "{piece}'s paragraph is open beside the graph": ({ piece }) => sees.panelIsOpenOn(piece),
  '{piece} is open beside the graph, with its paragraph and then its page': ({ piece }) =>
    sees.panelIsOpenOn(piece),
  'the story is open beside the graph, with its one-sentence summary and then its one-paragraph summary':
    () => sees.panelIsOpenOn('The story'),
  'the writer opens {piece} beside the graph': ({ piece }) => writer.opensBeside(piece),
  'opens {piece} beside the graph': ({ piece }) => writer.opensBeside(piece),
  'the writer closes the panel': () => writer.closesThePanel(),
  'nothing is open beside the graph': () => sees.noPanelIsOpen(),
  'focus moves to the paragraph': () => sees.focusIsInTheParagraph(),
  'the writer types "{text}" as {piece}\'s {facet}': ({ text, piece, facet }) =>
    typesIn(writer, text, piece, facet),
  'types "{text}" as the story\'s {facet}': ({ text, facet }) =>
    typesIn(writer, text, 'The story', facet),
  '{piece}\'s {facet} beside the graph reads "{text}"': ({ piece, facet, text }) =>
    sees.readsBeside(piece, facet, text),
  'the writer adds two scenes under {beat}': async ({ beat }) => {
    await writer.addsUnder(beat, 'scene');
    await writer.addsUnder(beat, 'scene');
  },
  'types "{text}" as {scene}\'s list line under {beat}': async ({ text, scene, beat }) => {
    await writer.makesCurrent(beat);
    if (!shows(await sees.tree(), scene)) throw new Error(`${scene} is not under ${beat}`);
    await writer.types(text, { piece: scene, facet: 'List line' });
  },
});
