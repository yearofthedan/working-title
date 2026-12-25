import { describe, expect, it } from 'vite-plus/test';
import {
  folderChooser,
  folderOf,
  type FolderChoice,
  type FolderChooser,
  type ProjectsFolder,
} from '../../../application/projects-folder';
import {
  aChosenFolderAt,
  aChooserGivingTheFolder,
  anEmptyFolderNamed,
} from '../../../test-helpers/folders/folders';
import {
  aChooserTheWriterCancels,
  aChooserThatFails,
  aChooserWithNoPicker,
} from './test-helpers/folders';
import { vitestBrowserDriver } from '../../test-helpers/vitest-browser.driver';
import { projectsFolderSeesOn, projectsFolderWriterOn } from './projects-folder.dsl';
import { mountFolderQuestion } from './projects-folder.harness';
import { choosingAgain, whereTheProjectsAreKept } from './projects-folder.page-object';
import { aFolderHoldingProjects, theProjectsFolderName } from '../../test-helpers/folders';

const driver = vitestBrowserDriver();
const writer = projectsFolderWriterOn(driver);
const sees = projectsFolderSeesOn(driver);

const theRefusal =
  "“The Ferryman” is a project's own folder, so it can't hold other projects. Choose the folder it sits in instead.";

describe('choosing where the projects are kept', () => {
  it('leaves the first screen as it was when the writer cancels the folder picker', async () => {
    mountFolderQuestion({ chooser: aChooserTheWriterCancels() });
    const before = await sees.tree();

    await writer.choosesAFolder();

    await expect.element(whereTheProjectsAreKept().chooseAFolder).toBeInTheDocument();
    await expect.element(whereTheProjectsAreKept().refusal).toBeEmptyDOMElement();
    expect(await sees.tree()).toEqual(before);
  });

  it("tells the writer when a folder won't open", async () => {
    mountFolderQuestion({ chooser: aChooserThatFails() });

    await writer.choosesAFolder();

    await expect
      .element(whereTheProjectsAreKept().refusal)
      .toHaveTextContent("working-title couldn't open that folder. Try another one.");
    await expect.element(whereTheProjectsAreKept().chooseAFolder).toBeInTheDocument();
  });

  it('tells the writer this browser has no folders to keep projects in', async () => {
    mountFolderQuestion({ chooser: aChooserWithNoPicker() });

    await writer.choosesAFolder();

    await expect
      .element(whereTheProjectsAreKept().refusal)
      .toHaveTextContent(
        "This browser can't keep your projects in a folder. Open working-title in Chrome or Edge on a computer.",
      );
  });

  it('refuses the folder of a project with an icon only the sighted writer sees', async () => {
    await aFolderHoldingProjects(theProjectsFolderName, ['The Ferryman']);
    mountFolderQuestion({
      chooser: folderChooser(aChooserGivingTheFolder(theProjectsFolderName, 'The Ferryman')),
    });

    await writer.choosesAFolder();

    await expect.element(whereTheProjectsAreKept().refusal).toHaveTextContent(theRefusal);
    await expect
      .element(whereTheProjectsAreKept().refusalIcon)
      .toHaveAttribute('aria-hidden', 'true');
  });

  it('asks for a folder once when the writer clicks again while a choice is under way', async () => {
    const asking = Promise.withResolvers<FolderChoice>();
    let times = 0;
    const chosen: ProjectsFolder[] = [];
    const chooser: FolderChooser = {
      choose: () => {
        times += 1;
        return asking.promise;
      },
    };
    mountFolderQuestion({
      chooser,
      chosen: async (folder) => {
        chosen.push(folder);
      },
    });

    await writer.choosesAFolder();
    await writer.choosesAFolder();

    expect(times).toBe(1);
    await anEmptyFolderNamed(theProjectsFolderName);
    const folder = folderOf(await aChosenFolderAt(theProjectsFolderName), []);
    asking.resolve({ kind: 'chosen', folder });
    await expect.poll(() => chosen.length).toBe(1);
    expect(times).toBe(1);
  });

  const failedOrCancelled: [string, FolderChoice][] = [
    ['failed', { kind: 'failed' }],
    ['cancelled', { kind: 'none' }],
  ];

  it.each(failedOrCancelled)('chooses again after a choice that was %s', async (_, first) => {
    await anEmptyFolderNamed(theProjectsFolderName);
    const folder = folderOf(await aChosenFolderAt(theProjectsFolderName), []);
    let asked = 0;
    const chosen: ProjectsFolder[] = [];
    const chooser: FolderChooser = {
      choose: async () => {
        asked += 1;
        return asked === 1 ? first : { kind: 'chosen', folder };
      },
    };
    mountFolderQuestion({
      chooser,
      chosen: async (picked) => {
        chosen.push(picked);
      },
    });

    await writer.choosesAFolder();
    await writer.choosesAFolder();

    await expect.poll(() => chosen.length).toBe(1);
    expect(asked).toBe(2);
  });
});

describe('choosing the projects folder again', () => {
  it('shows the button alone, and says why a folder won’t open', async () => {
    mountFolderQuestion({ again: true, chooser: aChooserThatFails() });
    await expect.element(whereTheProjectsAreKept().screen).not.toBeInTheDocument();

    await writer.choosesAFolder();

    await expect
      .element(choosingAgain().refusal)
      .toHaveTextContent("working-title couldn't open that folder. Try another one.");
    await expect.element(choosingAgain().chooseAFolder).toBeInTheDocument();
  });
});
