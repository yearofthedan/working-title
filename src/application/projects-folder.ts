import type {
  ProjectsFolder as PortProjectsFolder,
  ProjectsFolderChooser as PortProjectsFolderChooser,
} from '../ports/projects-folder';

export interface ProjectsFolder {
  readonly name: string;
  nameFor(title: string): Promise<string | undefined>;
  start(title: string): Promise<string>;
}

export type FolderChoice =
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'failed' }
  | { readonly kind: 'none' }
  | { readonly kind: 'own'; readonly title: string }
  | { readonly kind: 'chosen'; readonly folder: ProjectsFolder };

export interface FolderChooser {
  choose(): Promise<FolderChoice>;
}

export const folderOf = (folder: PortProjectsFolder): ProjectsFolder => ({
  name: folder.name,
  nameFor: (title) => folder.freeNameFor(title).catch(() => undefined),
  start: async (title) => (await folder.start(title)).name,
});

export const folderChooser = (chooser: PortProjectsFolderChooser): FolderChooser => ({
  choose: async () => {
    if (!chooser.canChoose) return { kind: 'unavailable' };
    let chosen: PortProjectsFolder | undefined;
    try {
      chosen = await chooser.choose();
    } catch {
      return { kind: 'failed' };
    }
    if (chosen === undefined) return { kind: 'none' };
    let ownTitle: string | undefined;
    try {
      ownTitle = await chosen.ownTitle();
    } catch {
      return { kind: 'failed' };
    }
    if (ownTitle !== undefined) return { kind: 'own', title: ownTitle };
    return { kind: 'chosen', folder: folderOf(chosen) };
  },
});
