import type {
  PieceDocument,
  ProjectsFolder as PortProjectsFolder,
  ProjectsFolderChooser as PortProjectsFolderChooser,
} from '../ports/projects-folder';
import type { FolderContents } from './restore/restore';

export interface ProjectFolder {
  write(piece: PieceDocument, ours: readonly string[]): Promise<string>;
  read(directory: string, stem: string): Promise<Blob | undefined>;
  keepCopy(directory: string, stem: string, label: string, content: Blob | string): Promise<string>;
}

export interface StartedProject {
  readonly name: string;
  readonly folder: ProjectFolder;
}

export interface ListedProject {
  readonly title: string;
  readonly name: string;
}

export interface HeldProject extends FolderContents {
  readonly folder: ProjectFolder;
}

export interface ProjectsFolder {
  readonly name: string;
  readonly projects: readonly ListedProject[];
  nameFor(title: string): Promise<string | undefined>;
  start(title: string): Promise<StartedProject>;
  open(name: string): Promise<HeldProject | undefined>;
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

export const folderOf = (
  folder: PortProjectsFolder,
  projects: readonly ListedProject[],
): ProjectsFolder => ({
  name: folder.name,
  projects,
  nameFor: (title) => folder.freeNameFor(title).catch(() => undefined),
  start: (title) => folder.start(title),
  open: (name) => folder.open(name).catch(() => undefined),
});

export const listedIn = async (folder: PortProjectsFolder): Promise<ProjectsFolder | undefined> => {
  try {
    return folderOf(folder, await folder.projects());
  } catch {
    return undefined;
  }
};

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
    const folder = await listedIn(chosen);
    return folder === undefined ? { kind: 'failed' } : { kind: 'chosen', folder };
  },
});
