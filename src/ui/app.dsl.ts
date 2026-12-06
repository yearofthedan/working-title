import type { Driver, Opening } from '../test-helpers/drivers/driver';
import type { SeededProject } from '../test-helpers/seed/seed';
import {
  reporting,
  reportingFocus,
  type Evidence,
  type StepAction,
} from '../test-helpers/runner/steps';
import type { DrawnCards } from './project/graph/graph.dsl';
import {
  projectSeesOn,
  projectSteps,
  projectWriterOn,
  type ProjectSees,
  type ProjectWriter,
  type WhereYouAre,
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
  namesTheProject(title: string): Promise<Evidence>;
  focusIsInTheSummary(): Promise<Evidence>;
  filesInTheFolder(name: string): Promise<Evidence>;
}

export interface Staged {
  hasNotChosenWhereToKeepProjects(): Promise<void>;
  anEmptyFolderNamed(name: string): Promise<void>;
  keepsProjectsInAFolderHolding(titles: readonly string[]): Promise<void>;
  choosesTheFolderNamed(name: string): Promise<void>;
  choosesTheProjectFolder(title: string): Promise<void>;
}

const refuses = (): never => {
  throw new Error(
    'Only the page tier stages the writer’s machine, and these steps were given no stage.',
  );
};

const nothingStaged: Staged = {
  hasNotChosenWhereToKeepProjects: refuses,
  anEmptyFolderNamed: refuses,
  keepsProjectsInAFolderHolding: refuses,
  choosesTheFolderNamed: refuses,
  choosesTheProjectFolder: refuses,
};

export const appWriterOn = (
  driver: Driver,
  opening: Opening,
  startFrom?: (project: SeededProject) => Promise<void>,
): AppWriter => ({
  ...projectWriterOn(driver, opening, startFrom),
  ...yourProjectsWriterOn(driver),
});

export const appSeesOn = (
  driver: Driver,
  cards: DrawnCards,
  whereYouAre: WhereYouAre,
): AppSees => ({
  ...yourProjectsSeesOn(driver),
  ...projectSeesOn(driver, cards, whereYouAre),
  yourProjectsIn: async (folder) =>
    reporting(
      { role: 'heading', name: 'Your projects' },
      { role: 'heading', name: `In ${folder}` },
      { role: 'paragraph' },
    ),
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
  'the writer keeps their projects in a folder': () => staged.keepsProjectsInAFolderHolding([]),
  'the writer keeps their projects in a folder that holds a project\'s folder named "{title}"': ({
    title,
  }) => staged.keepsProjectsInAFolderHolding([title]),
  'the writer chooses "{name}" to keep their projects in': ({ name }) =>
    staged.choosesTheFolderNamed(name),
  'the writer chooses the folder of a project titled "{title}"': ({ title }) =>
    staged.choosesTheProjectFolder(title),
  'Your projects, in "{folder}", lists no projects': ({ folder }) => sees.yourProjectsIn(folder),
  'the header names the project "{title}"': ({ title }) => sees.namesTheProject(title),
  "focus is in the story's one-sentence summary": () => sees.focusIsInTheSummary(),
  'the new project\'s files are in a folder "{name}" beside it': ({ name }) =>
    sees.filesInTheFolder(name),
  'the files in "{name}" are as they were': ({ name }) => sees.filesInTheFolder(name),
  'the app says "{text}"': ({ text }) => sees.says(text),
});
