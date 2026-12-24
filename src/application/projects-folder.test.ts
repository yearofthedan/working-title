import { describe, expect, it } from 'vite-plus/test';
import type {
  ListedProject,
  ProjectFolder,
  ProjectsFolder,
  ProjectsFolderChooser,
  StartedProject,
} from '../ports/projects-folder';
import { folderChooser, folderOf } from './projects-folder';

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
  open: async () => undefined,
  ...overrides,
});

const portChooser = (overrides: Partial<ProjectsFolderChooser> = {}): ProjectsFolderChooser => ({
  canChoose: true,
  choose: async () => portFolder(),
  ...overrides,
});

describe('choosing a folder', () => {
  it('gives nothing to choose when the picker cannot choose', async () => {
    const choice = await folderChooser(portChooser({ canChoose: false })).choose();

    expect(choice).toEqual({ kind: 'unavailable' });
  });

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
