import type {
  PieceDocument,
  ProjectsFolder as PortProjectsFolder,
  ProjectsFolderChooser as PortProjectsFolderChooser,
} from '../ports/projects-folder';

export interface ProjectFolder {
  write(piece: PieceDocument, ours: readonly string[]): Promise<string>;
  read(directory: string, stem: string): Promise<Blob | undefined>;
  keepCopy(directory: string, stem: string, label: string, content: Blob | string): Promise<string>;
}

export interface StartedProject {
  readonly name: string;
  readonly folder: ProjectFolder;
}

export interface ProjectsFolder {
  readonly name: string;
  readonly titles: readonly string[];
  nameFor(title: string): Promise<string | undefined>;
  start(title: string): Promise<StartedProject>;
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
  titles: readonly string[],
): ProjectsFolder => ({
  name: folder.name,
  titles,
  nameFor: (title) => folder.freeNameFor(title).catch(() => undefined),
  start: (title) => folder.start(title),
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
    let titles: readonly string[];
    try {
      titles = await chosen.titles();
    } catch {
      return { kind: 'failed' };
    }
    return { kind: 'chosen', folder: folderOf(chosen, titles) };
  },
});
