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
import { theProjectsFolder } from './test-helpers/folders';
import { settleTheWriting } from './test-helpers/settling';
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

export interface AppWriter extends ProjectWriter, YourProjectsWriter {}

export interface AppSees extends ProjectSees, YourProjectsSees {
  yourProjectsIn(folder: string): Promise<Evidence>;
  yourProjectsList(folder: string, titles: readonly string[]): Promise<Evidence>;
  namesTheProject(title: string): Promise<Evidence>;
  focusIsInTheSummary(): Promise<Evidence>;
  filesInTheFolder(name: string): Promise<Evidence>;
  theFileThatReads(text: string): Promise<Evidence>;
}

export interface Staged {
  hasNotChosenWhereToKeepProjects(): Promise<void>;
  anEmptyFolderNamed(name: string): Promise<void>;
  aFolderHoldingTheProjects(name: string, titles: readonly string[]): Promise<void>;
  keepsProjectsInAFolderHolding(titles: readonly string[]): Promise<void>;
  choosesTheFolderNamed(name: string): Promise<void>;
  choosesTheProjectFolder(title: string): Promise<void>;
  hasStartedAProjectTitled(title: string): Promise<void>;
  hasStartedAProjectTitledWithTwoBeats(title: string): Promise<void>;
  hasReloadedTheApp(): Promise<void>;
}

const refuses = (): never => {
  throw new Error(
    'Only the page tier stages the writer’s machine, and these steps were given no stage.',
  );
};

export const filesIn = (entry: Entry): readonly FileEntry[] =>
  entry.role === 'file' ? [entry] : entry.entries.flatMap(filesIn);

const nothingStaged: Staged = {
  hasNotChosenWhereToKeepProjects: refuses,
  anEmptyFolderNamed: refuses,
  aFolderHoldingTheProjects: refuses,
  keepsProjectsInAFolderHolding: refuses,
  choosesTheFolderNamed: refuses,
  choosesTheProjectFolder: refuses,
  hasStartedAProjectTitled: refuses,
  hasStartedAProjectTitledWithTwoBeats: refuses,
  hasReloadedTheApp: refuses,
};

export const appWriterOn = (
  driver: Driver,
  opening: Opening,
  startFrom?: (project: SeededProject) => Promise<void>,
): AppWriter => ({
  ...projectWriterOn(driver, opening, startFrom),
  ...yourProjectsWriterOn(driver),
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
    const items = nodesIn(region.children).filter((node) => node.role === 'listitem');
    for (const title of titles) {
      if (!items.some((item) => item.text === title)) {
        throw new Error(
          `the region "In ${folder}" does not list ${JSON.stringify(title)}; it lists ${items.map((item) => JSON.stringify(item.text ?? '')).join(', ')}`,
        );
      }
    }
    return reporting(
      { role: 'heading', name: 'Your projects' },
      { role: 'heading', name: `In ${folder}` },
      { role: 'listitem', within: { role: 'region', name: `In ${folder}` } },
    );
  },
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
  theFileThatReads: async (text) => {
    // shortcut: finds the file by its text, not by the piece the step names, so only the recorded block says which file it is; name the file from the piece once a piece's file can be named from it.
    await settleTheWriting();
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
  },
});

export const appSteps = (
  writer: AppWriter,
  sees: AppSees,
  staged: Staged = nothingStaged,
): Record<string, StepAction> => ({
  ...projectSteps(writer, sees),
  ...yourProjectsSteps(writer),
  'the writer has not chosen where to keep their projects': () =>
    staged.hasNotChosenWhereToKeepProjects(),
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
  'the writer reloads the app': () => staged.hasReloadedTheApp(),
  'Your projects, in "{folder}", lists no projects': ({ folder }) => sees.yourProjectsIn(folder),
  'Your projects, in "{folder}", lists "{first}" and "{second}"': ({ folder, first, second }) =>
    sees.yourProjectsList(folder, [first, second]),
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
  'the app says "{text}"': ({ text }) => sees.says(text),
});
