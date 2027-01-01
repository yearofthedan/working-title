import { describe, expect, it } from 'vite-plus/test';
import type { Project } from '../../domain/project';
import type {
  HeldProjectsFolder,
  ListedProject,
  ProjectFolder,
  ProjectsFolder,
  ProjectsFolderChooser,
  StartedProject,
} from '../../ports/projects-folder';
import { aFakeTimer } from '../../test-helpers/folders/fake-timer';
import { folderChooser, folderOf, keptProjectsFolder } from './projects-folder';

const aFolder: ProjectFolder = {
  write: async () => '',
  read: async () => undefined,
  keepCopy: async () => '',
};

const portFolder = (overrides: Partial<ProjectsFolder> = {}): ProjectsFolder => ({
  name: 'Projects',
  ownTitle: async () => undefined,
  freeNameFor: async (title) => title,
  start: async (title) => ({ name: title, folder: aFolder }),
  projects: async () => [],
  folderFor: async () => undefined,
  open: async () => undefined,
  ...overrides,
});

const portChooser = (overrides: Partial<ProjectsFolderChooser> = {}): ProjectsFolderChooser => ({
  canChoose: true,
  choose: async () => portFolder(),
  ...overrides,
});

describe('choosing a folder', () => {
  it('reports a failure when choosing throws', async () => {
    const choose = async (): Promise<ProjectsFolder> => {
      throw new Error('no picker');
    };

    const choice = await folderChooser(portChooser({ choose })).choose();

    expect(choice).toEqual({ kind: 'failed' });
  });

  it('reports nothing chosen when choosing gives nothing', async () => {
    const choice = await folderChooser(portChooser({ choose: async () => undefined })).choose();

    expect(choice).toEqual({ kind: 'none' });
  });

  it('reports the folder owns a title', async () => {
    const chosen = portFolder({ ownTitle: async () => 'My Novel' });

    const choice = await folderChooser(portChooser({ choose: async () => chosen })).choose();

    expect(choice).toEqual({ kind: 'own', title: 'My Novel' });
  });

  it('reports the folder owns an empty title', async () => {
    const chosen = portFolder({ ownTitle: async () => '' });

    const choice = await folderChooser(portChooser({ choose: async () => chosen })).choose();

    expect(choice).toEqual({ kind: 'own', title: '' });
  });

  it('reports a failure when reading the owned title throws', async () => {
    const ownTitle = async (): Promise<string | undefined> => {
      throw new Error('the folder went away');
    };

    const choice = await folderChooser(
      portChooser({ choose: async () => portFolder({ ownTitle }) }),
    ).choose();

    expect(choice).toEqual({ kind: 'failed' });
  });

  it('gives the chosen folder', async () => {
    const chosen = portFolder({ name: 'Novels' });

    const choice = await folderChooser(portChooser({ choose: async () => chosen })).choose();

    expect(choice.kind).toBe('chosen');
    if (choice.kind !== 'chosen') return;
    expect(choice.folder.name).toBe('Novels');
  });

  it('gives the chosen folder the projects in it', async () => {
    const listed = [
      { title: 'Salt Year', name: 'Salt Year' },
      { title: 'The Ferryman', name: 'Ferry' },
    ];
    const chosen = portFolder({ projects: async () => listed });

    const choice = await folderChooser(portChooser({ choose: async () => chosen })).choose();

    expect(choice.kind).toBe('chosen');
    if (choice.kind !== 'chosen') return;
    expect(choice.folder.projects).toEqual(listed);
  });

  it('reports a failure when the chosen folder cannot be listed', async () => {
    const projects = async (): Promise<readonly ListedProject[]> => {
      throw new Error('the folder went away');
    };

    const choice = await folderChooser(
      portChooser({ choose: async () => portFolder({ projects }) }),
    ).choose();

    expect(choice).toEqual({ kind: 'failed' });
  });
});

describe('a folder', () => {
  it('carries the port folder name', () => {
    expect(folderOf(portFolder({ name: 'Novels' }), []).name).toBe('Novels');
  });

  it('carries the projects it was given', () => {
    const listed = [{ title: 'The Ferryman', name: 'Ferry' }];

    expect(folderOf(portFolder(), listed).projects).toEqual(listed);
  });

  it('opens a project through the port folder', async () => {
    const held = {
      name: 'Ferry',
      title: 'The Ferryman',
      method: 'snowflake-extended',
      version: 2,
      files: [],
      folder: aFolder,
    };
    const folder = folderOf(portFolder({ open: async (name) => ({ ...held, name }) }), []);

    expect(await folder.open('Ferry')).toEqual(held);
  });

  it('gives nothing when opening rejects', async () => {
    const open = async (): Promise<undefined> => {
      throw new Error('the folder went away');
    };

    expect(await folderOf(portFolder({ open }), []).open('Ferry')).toBeUndefined();
  });

  it('gives the folder the port made for the project it was named and given', async () => {
    const project: Project = {
      title: 'The Ferryman',
      method: 'snowflake-extended',
      version: 2,
      pieces: [],
    };
    const named: [string, Project][] = [];
    const folder = folderOf(
      portFolder({
        folderFor: async (name, given) => {
          named.push([name, given]);
          return aFolder;
        },
      }),
      [],
    );

    expect(await folder.folderFor('Ferry', project)).toBe(aFolder);
    expect(named).toEqual([['Ferry', project]]);
  });

  it("gives the port folder's free name", async () => {
    const folder = folderOf(portFolder({ freeNameFor: async (title) => `${title}-free` }), []);

    expect(await folder.nameFor('Draft')).toBe('Draft-free');
  });

  it('gives nothing when the free name rejects', async () => {
    const freeNameFor = async (): Promise<string> => {
      throw new Error('cannot read the folder');
    };

    expect(await folderOf(portFolder({ freeNameFor }), []).nameFor('Draft')).toBeUndefined();
  });

  it('gives the name and the folder the port started', async () => {
    const start = async (title: string): Promise<StartedProject> => ({
      name: `${title}!`,
      folder: aFolder,
    });

    expect(await folderOf(portFolder({ start }), []).start('Draft')).toEqual({
      name: 'Draft!',
      folder: aFolder,
    });
  });
});

describe('the projects folder the app kept', () => {
  const theCopies: readonly ListedProject[] = [{ title: 'The Ferryman', name: 'Ferry' }];
  const copies = async (): Promise<readonly ListedProject[]> => theCopies;
  const inTheFolder: readonly ListedProject[] = [
    { title: 'Salt Road', name: 'Salt Road' },
    { title: 'The Ferryman', name: 'Ferry' },
  ];
  const aListedFolder = portFolder({ projects: async () => inTheFolder });
  const aFolderThatCannotBeListed = portFolder({
    projects: async () => {
      throw new Error('the folder went away');
    },
  });

  const disconnected = (
    answer: Awaited<ReturnType<Extract<HeldProjectsFolder, { kind: 'disconnected' }>['reconnect']>>,
  ): HeldProjectsFolder => ({
    kind: 'disconnected',
    projectsFolder: 'Writing',
    reconnect: async () => answer,
  });

  const reconnected = async (held: HeldProjectsFolder) => {
    const kept = await keptProjectsFolder(held, copies);
    if (kept.kind !== 'disconnected') throw new Error(`the folder was ${kept.kind}`);
    return kept.reconnect();
  };

  it('lists the projects in it where it is connected', async () => {
    const kept = await keptProjectsFolder({ kind: 'connected', folder: aListedFolder }, copies);

    if (kept.kind !== 'connected') throw new Error(`the folder was ${kept.kind}`);
    expect(kept.folder.projects).toEqual(inTheFolder);
  });

  it('gives its name and the projects the browser keeps where it cannot be listed', async () => {
    expect(
      await keptProjectsFolder({ kind: 'connected', folder: aFolderThatCannotBeListed }, copies),
    ).toEqual({
      kind: 'unlisted',
      name: 'Projects',
      projects: [{ title: 'The Ferryman', name: 'Ferry' }],
    });
  });

  it('gives the projects the browser keeps, and no name, where the app kept no folder', async () => {
    expect(await keptProjectsFolder({ kind: 'missing' }, copies)).toEqual({
      kind: 'unlisted',
      name: undefined,
      projects: [{ title: 'The Ferryman', name: 'Ferry' }],
    });
  });

  const heldButUnlisted: [string, HeldProjectsFolder][] = [
    ['cannot be listed', { kind: 'connected', folder: aFolderThatCannotBeListed }],
    ['was never kept', { kind: 'missing' }],
  ];

  it.each(heldButUnlisted)(
    'is missing where it %s and the browser keeps no projects',
    async (_, held) => {
      expect(await keptProjectsFolder(held, async () => [])).toEqual({ kind: 'missing' });
    },
  );

  it('is not listed where listing it takes 2 s', async () => {
    const timer = aFakeTimer();
    const listing = Promise.withResolvers<readonly ListedProject[]>();
    const folder = portFolder({ projects: () => listing.promise });
    let kind: string | undefined;

    const kept = keptProjectsFolder({ kind: 'connected', folder }, copies, timer).then((found) => {
      kind = found.kind;
    });
    timer.advance(1999);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(kind).toBeUndefined();
    timer.advance(1);
    await kept;

    expect(kind).toBe('unlisted');
  });

  it('gives its name and the projects the browser keeps where it is not connected', async () => {
    expect(await keptProjectsFolder(disconnected({ kind: 'unanswered' }), copies)).toMatchObject({
      kind: 'disconnected',
      name: 'Writing',
      projects: [{ title: 'The Ferryman', name: 'Ferry' }],
    });
  });

  it('gives its name and the projects the browser keeps where the writer has not allowed it', async () => {
    expect(
      await keptProjectsFolder({ kind: 'refused', projectsFolder: 'Writing' }, copies),
    ).toEqual({
      kind: 'refused',
      name: 'Writing',
      projects: [{ title: 'The Ferryman', name: 'Ferry' }],
    });
  });

  it('lists the projects in it once it is reconnected', async () => {
    const answer = await reconnected(disconnected({ kind: 'connected', folder: aListedFolder }));

    if (answer.kind !== 'connected') throw new Error(`the folder was ${answer.kind}`);
    expect(answer.folder.projects).toEqual(inTheFolder);
  });

  it('gives the projects the browser keeps where it is reconnected but cannot be listed', async () => {
    expect(
      await reconnected(disconnected({ kind: 'connected', folder: aFolderThatCannotBeListed })),
    ).toEqual({
      kind: 'unlisted',
      name: 'Projects',
      projects: [{ title: 'The Ferryman', name: 'Ferry' }],
    });
  });

  it('gives the projects the browser keeps where reconnecting finds no folder', async () => {
    expect(await reconnected(disconnected({ kind: 'not-found' }))).toEqual({
      kind: 'unlisted',
      name: 'Writing',
      projects: [{ title: 'The Ferryman', name: 'Ferry' }],
    });
  });

  it.each(['refused', 'unanswered'] as const)(
    'passes on that reconnecting was %s',
    async (kind) => {
      expect(await reconnected(disconnected({ kind }))).toEqual({ kind });
    },
  );
});
