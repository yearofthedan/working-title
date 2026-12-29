import type { Project } from '../domain/project';
import type {
  HeldProjectsFolder,
  PieceDocument,
  ProjectsFolder as PortProjectsFolder,
  ProjectsFolderChooser as PortProjectsFolderChooser,
} from '../ports/projects-folder';
import type { FolderContents } from './restore/restore';
import { inTime, realTimer, type Timer } from './timer/timer';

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
  folderFor(name: string, project: Project): Promise<ProjectFolder | undefined>;
  open(name: string): Promise<HeldProject | undefined>;
}

export type FolderChoice =
  | { readonly kind: 'failed' }
  | { readonly kind: 'none' }
  | { readonly kind: 'own'; readonly title: string }
  | { readonly kind: 'chosen'; readonly folder: ProjectsFolder };

export interface FolderChooser {
  readonly canChoose: boolean;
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
  folderFor: (name, project) => folder.folderFor(name, project).catch(() => undefined),
  open: (name) => folder.open(name).catch(() => undefined),
});

const listedIn = (folder: PortProjectsFolder): Promise<ProjectsFolder | undefined> =>
  folder
    .projects()
    .then((projects) => folderOf(folder, projects))
    .catch(() => undefined);

export interface TheBrowsersProjects<Name = string | undefined> {
  readonly name: Name;
  readonly projects: readonly ListedProject[];
}

export type OpenedProjectsFolder =
  | { readonly kind: 'connected'; readonly folder: ProjectsFolder }
  | (TheBrowsersProjects & { readonly kind: 'unlisted' })
  | { readonly kind: 'missing' };

export type ReconnectedProjectsFolder =
  | OpenedProjectsFolder
  | { readonly kind: 'refused' }
  | { readonly kind: 'unanswered' };

export type KeptProjectsFolder =
  | OpenedProjectsFolder
  | (TheBrowsersProjects<string> & {
      readonly kind: 'disconnected';
      reconnect(): Promise<ReconnectedProjectsFolder>;
    })
  | (TheBrowsersProjects<string> & { readonly kind: 'refused' });

type TheCopies = () => Promise<readonly ListedProject[]>;

const unlisted = async (
  name: string | undefined,
  copies: TheCopies,
): Promise<OpenedProjectsFolder> => {
  const projects = await copies();
  return projects.length === 0 ? { kind: 'missing' } : { kind: 'unlisted', name, projects };
};

const connectedTo = async (
  folder: PortProjectsFolder,
  copies: TheCopies,
  timer: Timer,
): Promise<OpenedProjectsFolder> => {
  const listed = await inTime(timer, listedIn(folder));
  return listed === undefined
    ? unlisted(folder.name, copies)
    : { kind: 'connected', folder: listed };
};

export const keptProjectsFolder = async (
  held: HeldProjectsFolder,
  copies: TheCopies,
  timer: Timer = realTimer,
): Promise<KeptProjectsFolder> => {
  if (held.kind === 'missing' || held.kind === 'not-found') return unlisted(undefined, copies);
  if (held.kind === 'connected') return connectedTo(held.folder, copies, timer);
  const kept: TheBrowsersProjects<string> = { name: held.projectsFolder, projects: await copies() };
  if (held.kind === 'refused') return { kind: 'refused', ...kept };
  return {
    kind: 'disconnected',
    ...kept,
    reconnect: async () => {
      const answer = await held.reconnect();
      if (answer.kind === 'connected') return connectedTo(answer.folder, copies, timer);
      if (answer.kind === 'missing' || answer.kind === 'not-found') {
        return unlisted(held.projectsFolder, copies);
      }
      return answer;
    },
  };
};

export const folderChooser = (chooser: PortProjectsFolderChooser): FolderChooser => ({
  canChoose: chooser.canChoose,
  choose: async () => {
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
