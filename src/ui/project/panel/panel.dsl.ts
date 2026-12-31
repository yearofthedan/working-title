import type { Driver, DragPoints, Point, Within } from '../../../test-helpers/drivers/driver';
import { facetLabelWriterOn, type FacetLabelWriter } from '../shared/facet-label/facet-label.dsl';
import { changedFileWriterOn, type ChangedFileWriter } from './changed-file/changed-file.dsl';

export interface PanelWriter extends ChangedFileWriter, FacetLabelWriter {
  closesThePanel(): Promise<void>;
  putsTheFocusOnClose(): Promise<void>;
  presses(key: string): Promise<void>;
  tabsForward(): Promise<void>;
  tabsBackward(): Promise<void>;
  typesKeyByKey(text: string): Promise<void>;
}

export interface PanelWriterOn extends PanelWriter {
  scrollsToTheEnd(): Promise<void>;
  clicksIn(label: string, at?: Point): Promise<void>;
  doubleClicksIn(label: string, at: Point): Promise<void>;
  tripleClicksIn(label: string, at: Point): Promise<void>;
  clicksInThePanel(at: Point): Promise<void>;
  doubleClicksInThePanel(at: Point): Promise<void>;
  dragsFromTheField(label: string, at: DragPoints): Promise<void>;
  dragsTheTextOf(label: string, onto: string): Promise<void>;
  dragsOutOfThePanelFrom(label: string, onto: Within): Promise<void>;
  rightPressesInAndLetsGoOver(label: string, onto: Within): Promise<void>;
  dragsFromTheFileText(at: DragPoints): Promise<void>;
}

const verbsIn = (driver: Driver, thePanel?: Within): PanelWriter => ({
  ...changedFileWriterOn(driver),
  ...facetLabelWriterOn(driver, thePanel),
  closesThePanel: () => driver.click('button', 'Close', thePanel),
  putsTheFocusOnClose: () => driver.focus('button', 'Close', thePanel),
  presses: (key) => driver.press(key === 'Esc' ? 'Escape' : key),
  tabsForward: () => driver.press('Tab'),
  tabsBackward: () => driver.press('Shift+Tab'),
  typesKeyByKey: async (text) => {
    for (const character of text) await driver.press(character);
  },
});

export function panelWriterOn(driver: Driver): PanelWriter;
export function panelWriterOn(driver: Driver, piece: string): PanelWriterOn;
export function panelWriterOn(driver: Driver, piece?: string): PanelWriter | PanelWriterOn {
  if (piece === undefined) return verbsIn(driver);
  const thePanel: Within = { role: 'complementary', name: piece };
  return {
    ...verbsIn(driver, thePanel),
    // shortcut: wheels over the heading because Vitest's wheel hits the element's centre and a textarea there scrolls itself first, upgrade when the driver's wheel takes a position.
    scrollsToTheEnd: () => driver.scrollToTheEnd('heading', piece, thePanel),
    clicksIn: (label, at) => driver.click('textbox', label, thePanel, at),
    doubleClicksIn: (label, at) => driver.click('textbox', label, thePanel, at, 2),
    tripleClicksIn: (label, at) => driver.click('textbox', label, thePanel, at, 3),
    clicksInThePanel: (at) => driver.click('complementary', piece, undefined, at),
    doubleClicksInThePanel: (at) => driver.click('complementary', piece, undefined, at, 2),
    dragsFromTheField: (label, at) =>
      driver.drag({ role: 'textbox', name: label, within: thePanel }, thePanel, at),
    dragsTheTextOf: async (label, onto) => {
      await driver.focus('textbox', label);
      await driver.press('ControlOrMeta+a');
      await driver.drag({ role: 'textbox', name: label }, { role: 'textbox', name: onto });
    },
    dragsOutOfThePanelFrom: (label, onto) =>
      driver.drag({ role: 'textbox', name: label, within: thePanel }, onto),
    rightPressesInAndLetsGoOver: (label, onto) =>
      driver.rightPress({ role: 'textbox', name: label, within: thePanel }, onto),
    dragsFromTheFileText: (at) =>
      driver.drag({ role: 'group', name: 'In your folder', within: thePanel }, thePanel, at),
  };
}
