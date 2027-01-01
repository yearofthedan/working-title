import type { Driver, Within } from '../../../../test-helpers/drivers/driver';
import type { Role } from '../../../../test-helpers/drivers/narrowing';
import {
  reporting,
  reportingFocus,
  type Evidence,
  type StepAction,
} from '../../../../test-helpers/runner/steps';
import { facetLabelSeesOn, facetLabelWriterOn } from '../../shared/facet-label/facet-label.dsl';

const beat = 'Beat 2';
const theCard: Within = { role: 'group', name: beat };
const summary = 'One-sentence summary';
const action = 'Add a scene';
const openBeside = 'Open beside';

export interface CardWriter {
  opensTheCard(): Promise<void>;
  showsTheCard(): Promise<void>;
  clicksTheCard(): Promise<void>;
  putsTheFocusInTheSummary(): Promise<void>;
  putsTheFocusOnTheAction(): Promise<void>;
  putsTheFocusOnOpenBeside(): Promise<void>;
  chooses(facet: string): Promise<void>;
  putsTheFocusOnTheChoiceOf(facet: string): Promise<void>;
  putsTheFocusIn(facet: string): Promise<void>;
  presses(key: string): Promise<void>;
  tabsForward(): Promise<void>;
  tabsBackward(): Promise<void>;
}

export interface CardSees {
  asks(piece: string, text: string): Promise<Evidence>;
  focusIsInTheSummary(): Promise<Evidence>;
  focusIsOnTheAction(): Promise<Evidence>;
  focusIsOnTheCard(): Promise<Evidence>;
}

export const cardWriterOn = (
  driver: Driver,
  stage: () => Promise<void>,
  stageUnfocused: () => Promise<void>,
): CardWriter => ({
  opensTheCard: stage,
  showsTheCard: stageUnfocused,
  clicksTheCard: () => driver.click('heading', beat, theCard),
  putsTheFocusInTheSummary: () => facetLabelWriterOn(driver, theCard).putsTheFocusIn(summary),
  putsTheFocusOnTheAction: () => driver.focus('button', action, theCard),
  putsTheFocusOnOpenBeside: () => driver.focus('button', openBeside, theCard),
  chooses: (facet) => driver.click('button', facet, theCard),
  putsTheFocusOnTheChoiceOf: (facet) => driver.focus('button', facet, theCard),
  putsTheFocusIn: (facet) => facetLabelWriterOn(driver, theCard).putsTheFocusIn(facet),
  presses: (key) => driver.press(key === 'Esc' ? 'Escape' : key),
  tabsForward: () => driver.press('Tab'),
  tabsBackward: () => driver.press('Shift+Tab'),
});

const insistTheFocusIs = async (
  driver: Driver,
  role: Role,
  name: string,
  where: string,
  within?: Within,
): Promise<void> => {
  if (!(await driver.focusIs(role, name, within))) {
    throw new Error(`the focus is not ${where}`);
  }
};

export const cardSeesOn = (driver: Driver): CardSees => ({
  asks: async (piece, text) => {
    const card: Within = { role: 'group', name: piece };
    const read = await facetLabelSeesOn(driver, card).whatTheFacetAsks();
    if (read !== text) {
      throw new Error(`${piece}'s card reads ${JSON.stringify(read)}, not ${JSON.stringify(text)}`);
    }
    return reporting({ role: 'paragraph', within: card });
  },
  focusIsInTheSummary: async () => {
    await insistTheFocusIs(driver, 'textbox', summary, `in ${beat}'s ${summary}`, theCard);
    return reportingFocus(theCard);
  },
  focusIsOnTheAction: async () => {
    await insistTheFocusIs(driver, 'button', action, `on ${beat}'s "${action}"`, theCard);
    return reportingFocus(theCard);
  },
  focusIsOnTheCard: async () => {
    await insistTheFocusIs(driver, 'group', beat, `on ${beat}'s card`);
    return reportingFocus(theCard);
  },
});

export const cardSteps = (writer: CardWriter, sees: CardSees): Record<string, StepAction> => ({
  'a beat card is current': () => writer.showsTheCard(),
  'a beat card is current with tab focus': () => writer.opensTheCard(),
  'a beat card is current with focus in its one-sentence summary': async () => {
    await writer.opensTheCard();
    await writer.putsTheFocusInTheSummary();
  },
  'a beat card is current with focus on "Add a scene"': async () => {
    await writer.opensTheCard();
    await writer.putsTheFocusOnTheAction();
  },
  'a beat card is current with focus on "Open beside"': async () => {
    await writer.opensTheCard();
    await writer.putsTheFocusOnOpenBeside();
  },
  'the writer presses {key}': ({ key }) => writer.presses(key ?? ''),
  'the writer clicks the card': () => writer.clicksTheCard(),
  'the writer tabs forward': () => writer.tabsForward(),
  'the writer tabs backward': () => writer.tabsBackward(),
  'focus moves to the one-sentence summary': () => sees.focusIsInTheSummary(),
  'focus moves to "Add a scene"': () => sees.focusIsOnTheAction(),
  'focus moves to the card': () => sees.focusIsOnTheCard(),
});
