import { nodesIn } from '../test-helpers/drivers/aria-tree';
import type { Driver, Opening } from '../test-helpers/drivers/driver';
import type { Entry, FileEntry } from '../test-helpers/folders/folder';
import { theEntriesIn } from '../test-helpers/folders/folders';
import type { SeededProject } from '../test-helpers/seed/seed';
import {
  reporting,
  reportingFocus,
  type Evidence,
  type StepAction,
} from '../test-helpers/runner/steps';
import {
  aFileCopiedAsAnotherPieces,
  aHeadingAddedToThePieceFile,
  thePieceFileChangedToRead,
  thePieceFileReplacedWith,
  theProjectFolderRenamed,
  theProjectsFolder,
  theProjectsFolderName,
} from './test-helpers/folders';
import { settleTheWriting } from './test-helpers/settling';
import { changedFilesWriterOn, type ChangedFilesWriter } from './changed-files/changed-files.dsl';
import { appActionsWriterOn, type AppActionsWriter } from './app-actions/app-actions.dsl';
import {
  missingFolderWriterOn,
  type MissingFolderWriter,
} from './missing-folder/missing-folder.dsl';
import {
  openElsewhereWriterOn,
  type OpenElsewhereWriter,
} from './open-elsewhere/open-elsewhere.dsl';
import {
  folderConnectionWriterOn,
  type FolderConnectionWriter,
} from './folder-connection/folder-connection.dsl';
import {
  projectSeesOn,
  projectSteps,
  projectWriterOn,
  type ProjectSees,
  type ProjectWriter,
} from './project/project.dsl';
import {
  yourProjectsSeesOn,
  yourProjectsSteps,
  yourProjectsWriterOn,
  type YourProjectsSees,
  type YourProjectsWriter,
} from './your-projects/your-projects.dsl';

export interface AppWriter
  extends
    ProjectWriter,
    YourProjectsWriter,
    FolderConnectionWriter,
    MissingFolderWriter,
    OpenElsewhereWriter,
    ChangedFilesWriter,
    AppActionsWriter {}

export interface AppSees extends ProjectSees, YourProjectsSees {
  yourProjectsIn(folder: string): Promise<Evidence>;
  yourProjectsList(folder: string, titles: readonly string[]): Promise<Evidence>;
  theWayBackBeside(way: string, title: string): Promise<Evidence>;
  theFileThatAlreadyReads(text: string): Promise<Evidence>;
  namesTheProject(title: string): Promise<Evidence>;
  focusIsInTheSummary(): Promise<Evidence>;
  filesInTheFolder(name: string): Promise<Evidence>;
  theFileThatReads(text: string): Promise<Evidence>;
  theFileBesideItReads(name: string, text: string): Promise<Evidence>;
  showsTheFileText(text: string, heading: string): Promise<Evidence>;
  offersTheChoice(offered: string, notOffered: string): Promise<Evidence>;
}

export interface Staged {
  hasNotChosenWhereToKeepProjects(): Promise<void>;
  hasABrowserThatCannotKeepProjectsInAFolder(): Promise<void>;
  anEmptyFolderNamed(name: string): Promise<void>;
  aFolderHoldingTheProjects(name: string, titles: readonly string[]): Promise<void>;
  keepsProjectsInAFolderHolding(titles: readonly string[]): Promise<void>;
  choosesTheFolderNamed(name: string): Promise<void>;
  choosesTheProjectFolder(title: string): Promise<void>;
  hasStartedAProjectTitled(title: string): Promise<void>;
  hasStartedAProjectTitledWithTwoBeats(title: string): Promise<void>;
  hasReloadedTheApp(): Promise<void>;
  hasClearedTheBrowsersData(): Promise<void>;
  hasABrowserThatAsksAgain(): Promise<void>;
  hasClosedAndOpenedTheApp(): Promise<void>;
  hasMovedTheProjectsFolder(): Promise<void>;
  reconnectsTheProjectsFolder(answer: 'granted' | 'denied'): Promise<void>;
  reconnectsTheProject(answer: 'granted' | 'denied'): Promise<void>;
  pauses(): Promise<void>;
}

const theFerryman = 'The Ferryman';
const theBeatDirectory = 'beat';
const theSecondBeat = 'Beat 2';
const theSummary = 'One-sentence summary';

const refuses = (): never => {
  throw new Error(
    'Only the page tier stages the writer’s machine, and these steps were given no stage.',
  );
};

export const filesIn = (entry: Entry): readonly FileEntry[] =>
  entry.role === 'file' ? [entry] : entry.entries.flatMap(filesIn);

// shortcut: finds the file by its text, not by the piece the step names, so only the recorded block says which file it is; name the file from the piece once a piece's file can be named from it.
const theOneFileReading = async (text: string): Promise<Evidence> => {
  const reading = (await theEntriesIn(await theProjectsFolder()))
    .flatMap(filesIn)
    .filter((file) => file.text.join('\n').includes(text));
  const [only] = reading;
  if (reading.length !== 1 || only === undefined) {
    throw new Error(
      `expected one file in the projects folder to read ${JSON.stringify(text)}, and ${reading.length} do`,
    );
  }
  return reporting({ role: 'file', name: only.name });
};

const nothingStaged: Staged = {
  hasNotChosenWhereToKeepProjects: refuses,
  hasABrowserThatCannotKeepProjectsInAFolder: refuses,
  anEmptyFolderNamed: refuses,
  aFolderHoldingTheProjects: refuses,
  keepsProjectsInAFolderHolding: refuses,
  choosesTheFolderNamed: refuses,
  choosesTheProjectFolder: refuses,
  hasStartedAProjectTitled: refuses,
  hasStartedAProjectTitledWithTwoBeats: refuses,
  hasReloadedTheApp: refuses,
  hasClearedTheBrowsersData: refuses,
  hasABrowserThatAsksAgain: refuses,
  hasClosedAndOpenedTheApp: refuses,
  hasMovedTheProjectsFolder: refuses,
  reconnectsTheProjectsFolder: refuses,
  reconnectsTheProject: refuses,
  pauses: refuses,
};

export const appWriterOn = (
  driver: Driver,
  opening: Opening,
  startFrom?: (project: SeededProject) => Promise<void>,
): AppWriter => ({
  ...projectWriterOn(driver, opening, startFrom),
  ...yourProjectsWriterOn(driver),
  ...folderConnectionWriterOn(driver),
  ...missingFolderWriterOn(driver),
  ...openElsewhereWriterOn(driver),
  ...changedFilesWriterOn(driver),
  ...appActionsWriterOn(driver),
});

export const appSeesOn = (driver: Driver): AppSees => ({
  ...yourProjectsSeesOn(driver),
  ...projectSeesOn(driver),
  yourProjectsIn: async (folder) =>
    reporting(
      { role: 'heading', name: 'Your projects' },
      { role: 'heading', name: `In ${folder}` },
      { role: 'paragraph' },
    ),
  yourProjectsList: async (folder, titles) => {
    const nodes = nodesIn(await driver.tree());
    const region = nodes.find((node) => node.role === 'region' && node.name === `In ${folder}`);
    if (region === undefined) throw new Error(`the page holds no region "In ${folder}"`);
    const rows = nodesIn(region.children).filter((node) => node.role === 'button');
    for (const title of titles) {
      if (!rows.some((row) => row.name === title)) {
        throw new Error(
          `the region "In ${folder}" does not list ${JSON.stringify(title)}; it lists ${rows.map((row) => JSON.stringify(row.name ?? '')).join(', ')}`,
        );
      }
    }
    return reporting(
      { role: 'heading', name: 'Your projects' },
      { role: 'heading', name: `In ${folder}` },
      { role: 'listitem', within: { role: 'region', name: `In ${folder}` } },
    );
  },
  theWayBackBeside: async (way, title) =>
    reporting({ role: 'button', name: way }, { role: 'heading', name: title }),
  namesTheProject: async (title) => reporting({ role: 'heading', name: title }),
  focusIsInTheSummary: async () => {
    const summary = { role: 'textbox', name: 'One-sentence summary' } as const;
    const story = { role: 'group', name: 'The story' } as const;
    if (!(await driver.focusIs('textbox', summary.name, story))) {
      throw new Error("the focus is not in the story's one-sentence summary");
    }
    return reportingFocus({ ...summary, within: story });
  },
  filesInTheFolder: async (name) => reporting({ role: 'folder', name }),
  theFileBesideItReads: async (name, text) => {
    await settleTheWriting();
    const reading = (await theEntriesIn(await theProjectsFolder()))
      .flatMap(filesIn)
      .filter((file) => file.name === name);
    const [only] = reading;
    if (reading.length !== 1 || only === undefined) {
      throw new Error(
        `expected one file named ${name} in the projects folder, and ${reading.length} are`,
      );
    }
    const held = only.text.join('\n');
    if (!held.includes(text)) {
      throw new Error(`${name} reads ${JSON.stringify(held)}, not holding ${JSON.stringify(text)}`);
    }
    return reporting({ role: 'file', name });
  },
  showsTheFileText: async (text, heading) => {
    const region = nodesIn(await driver.tree()).find(
      (node) => node.role === 'group' && node.name?.toLowerCase() === heading.toLowerCase(),
    );
    if (region === undefined) throw new Error(`nothing on the page is named "${heading}"`);
    const shown = [region, ...nodesIn(region.children)].map((node) => node.text ?? '').join('\n');
    if (!shown.includes(text)) {
      throw new Error(
        `"${heading}" reads ${JSON.stringify(shown)}, not holding ${JSON.stringify(text)}`,
      );
    }
    return reporting({ role: 'group', name: heading });
  },
  offersTheChoice: async (offered, notOffered) => {
    const nodes = nodesIn(await driver.tree());
    const buttons = nodes.filter((node) => node.role === 'button');
    if (!buttons.some((node) => node.name === offered)) {
      throw new Error(`the app offers no "${offered}"`);
    }
    if (buttons.some((node) => node.name === notOffered)) {
      throw new Error(`the app offers "${notOffered}"`);
    }
    const panel = nodes.find(
      (node) =>
        node.role === 'complementary' &&
        nodesIn(node.children).some((child) => child.role === 'button' && child.name === offered),
    );
    if (panel?.name === undefined) {
      throw new Error(`"${offered}" is not inside the panel beside the graph`);
    }
    return reporting({ role: 'complementary', name: panel.name });
  },
  theFileThatReads: async (text) => {
    await settleTheWriting();
    return theOneFileReading(text);
  },
  theFileThatAlreadyReads: theOneFileReading,
});

const theChoicesFor = (writer: AppWriter): Readonly<Record<string, () => Promise<void>>> => ({
  Compare: () => writer.compares(),
  Retry: () => writer.retriesTheFolder(),
  'Keep mine': () => writer.choosesToKeepMine(),
  'Use the file’s': () => writer.choosesToUseTheFile(),
  'Use it here': () => writer.usesItHere(),
  'Hide help': () => writer.hidesHelp(),
});

export const theChoiceNamed = async (writer: AppWriter, choice: string): Promise<void> => {
  const said = theChoicesFor(writer)[choice];
  if (said === undefined) {
    throw new Error(`nothing the writer can choose is called ${JSON.stringify(choice)}`);
  }
  await said();
};

export const appSteps = (
  writer: AppWriter,
  sees: AppSees,
  staged: Staged = nothingStaged,
): Record<string, StepAction> => {
  const choosing = async (choice: string): Promise<void> => {
    await settleTheWriting();
    await theChoiceNamed(writer, choice);
    await settleTheWriting();
  };
  const aFileChangedOutsideTheApp = async (text: string): Promise<void> =>
    await thePieceFileChangedToRead(theFerryman, theBeatDirectory, theSecondBeat, theSummary, text);
  return {
    ...projectSteps(writer, sees),
    ...yourProjectsSteps(writer),
    'the writer has not chosen where to keep their projects': () =>
      staged.hasNotChosenWhereToKeepProjects(),
    "the writer's browser can't keep projects in a folder": () =>
      staged.hasABrowserThatCannotKeepProjectsInAFolder(),
    'a folder "{name}" on the writer\'s machine is empty': ({ name }) =>
      staged.anEmptyFolderNamed(name),
    'a folder "{name}" on the writer\'s machine holds the projects "{first}" and "{second}"': ({
      name,
      first,
      second,
    }) => staged.aFolderHoldingTheProjects(name, [first, second]),
    'the writer keeps their projects in a folder': () => staged.keepsProjectsInAFolderHolding([]),
    'the writer keeps their projects in a folder that holds a project\'s folder named "{title}"': ({
      title,
    }) => staged.keepsProjectsInAFolderHolding([title]),
    'the writer chooses "{name}" to keep their projects in': ({ name }) =>
      staged.choosesTheFolderNamed(name),
    'the writer chooses the folder of a project titled "{title}"': ({ title }) =>
      staged.choosesTheProjectFolder(title),
    'the writer has started a project titled "{title}"': ({ title }) =>
      staged.hasStartedAProjectTitled(title),
    'the writer has started a project titled "{title}" with two beats': ({ title }) =>
      staged.hasStartedAProjectTitledWithTwoBeats(title),
    'the writer opens the app': () => staged.hasReloadedTheApp(),
    'beat 2\'s file has since been changed outside the app to read "{text}"': ({ text }) =>
      aFileChangedOutsideTheApp(text),
    'beat 2\'s file was changed outside the app to read "{text}" while the app was closed': ({
      text,
    }) => aFileChangedOutsideTheApp(text),
    'the writer has since added a heading "{heading}" of their own to beat 2\'s file outside the app':
      async ({ heading }) => {
        await aHeadingAddedToThePieceFile(theFerryman, theBeatDirectory, theSecondBeat, heading);
      },
    'the project\'s folder has since been renamed from "{from}" to "{to}" outside the app': async ({
      from,
      to,
    }) => {
      await settleTheWriting();
      await theProjectFolderRenamed(from, to);
    },
    'the writer has reloaded the app': () => staged.hasReloadedTheApp(),
    'the writer has gone back to Your projects': () => writer.goesBackToYourProjects(),
    'the writer goes back to Your projects': () => writer.goesBackToYourProjects(),
    'goes back to Your projects': () => writer.goesBackToYourProjects(),
    'starts another project titled "{title}"': ({ title }) => writer.startsAProjectTitled(title),
    'a beat reading "{text}" has since been added to the project\'s folder outside the app as "{name}.md"':
      async ({ text, name }) => {
        await aFileCopiedAsAnotherPieces(theFerryman, theBeatDirectory, theSecondBeat, name);
        await thePieceFileChangedToRead(theFerryman, theBeatDirectory, name, theSummary, text);
      },
    'the writer has typed "{text}" as {piece}\'s {facet}': ({ text, piece, facet }) =>
      writer.types(text, { piece, facet }),
    'beat 2\'s file in the project\'s folder still reads "{text}"': ({ text }) =>
      sees.theFileThatReads(text),
    'the writer chooses "{choice}"': ({ choice }) => choosing(choice),
    'then "{choice}"': ({ choice }) => choosing(choice),
    'the writer reloads the app': () => staged.hasReloadedTheApp(),
    'the browser asks about the projects folder again each time the app is closed and opened': () =>
      staged.hasABrowserThatAsksAgain(),
    'the projects folder has since been moved outside the app': () =>
      staged.hasMovedTheProjectsFolder(),
    'the writer closes the app and opens it again': () => staged.hasClosedAndOpenedTheApp(),
    'closes the app and opens it again': () => staged.hasClosedAndOpenedTheApp(),
    'reconnects the projects folder': () => staged.reconnectsTheProjectsFolder('granted'),
    'reconnects the projects folder, but does not allow working-title to edit it': () =>
      staged.reconnectsTheProjectsFolder('denied'),
    'reconnects the project, but does not allow working-title to edit its folder': () =>
      staged.reconnectsTheProject('denied'),
    'reloads the app': () => staged.hasReloadedTheApp(),
    "the browser's data has since been cleared": () => staged.hasClearedTheBrowsersData(),
    'the writer opens "{title}" from Your projects': async ({ title }) => {
      await writer.opensTheProject(title);
      await settleTheWriting();
    },
    'beat 2\'s file has since been replaced outside the app with "{text}"': async ({ text }) => {
      await thePieceFileReplacedWith(theFerryman, theBeatDirectory, theSecondBeat, text);
    },
    'Your projects, in "{folder}", lists no projects': ({ folder }) => sees.yourProjectsIn(folder),
    'Your projects, in "{folder}", lists "{first}" and "{second}"': ({ folder, first, second }) =>
      sees.yourProjectsList(folder, [first, second]),
    'Your projects, in "{folder}", lists only "{title}"': ({ folder, title }) =>
      sees.yourProjectsList(folder, [title]),
    'Your projects lists "{title}"': ({ title }) =>
      sees.yourProjectsList(theProjectsFolderName, [title]),
    'the heading reads "{way}", then "{title}"': ({ way, title }) =>
      sees.theWayBackBeside(way, title),
    'the heading names the project "{title}"': ({ title }) => sees.namesTheProject(title),
    "focus is in the story's one-sentence summary": () => sees.focusIsInTheSummary(),
    'the new project\'s files are in a folder "{name}" beside it': ({ name }) =>
      sees.filesInTheFolder(name),
    'the files in "{name}" are as they were': ({ name }) => sees.filesInTheFolder(name),
    'beat 2\'s file in the project\'s folder reads "{text}"': ({ text }) =>
      sees.theFileThatReads(text),
    'the scene\'s file in the project\'s folder reads "{text}"': ({ text }) =>
      sees.theFileThatReads(text),
    'the story\'s file in the project\'s folder reads "{text}"': ({ text }) =>
      sees.theFileThatReads(text),
    'the story\'s file in the project\'s folder already reads "{text}"': ({ text }) =>
      sees.theFileThatAlreadyReads(text),
    'the added beat\'s file still reads "{text}"': ({ text }) => sees.theFileThatReads(text),
    'the file "{name}" beside it reads "{text}"': ({ name, text }) =>
      sees.theFileBesideItReads(name, text),
    'the app shows the file\'s text, with "{text}", under "{heading}"': ({ text, heading }) =>
      sees.showsTheFileText(text, heading),
    'the app offers "{offered}" and no "{notOffered}"': ({ offered, notOffered }) =>
      sees.offersTheChoice(offered, notOffered),
    'beat 2\'s one-sentence summary reads "{text}"': ({ text }) =>
      sees.readsOnTheCard('beat 2', 'one-sentence summary', text),
    'the writer pauses': () => staged.pauses(),
    "the story's card shows no help": () => reporting({ role: 'group', name: 'The story' }),
    'the app actions read "{button}"': ({ button }) => reporting({ role: 'button', name: button }),
    'the notification reads "{text}"': ({ text }) => sees.says(text),
    'the app says "{text}"': async ({ text }) => {
      await settleTheWriting();
      return sees.says(text);
    },
  };
};
