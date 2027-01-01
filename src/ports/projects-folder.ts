import type { Project } from '../domain/project';

export interface FacetHeading {
  readonly label: string;
  readonly addedLater?: boolean;
}

export interface PieceDocument {
  readonly directory: string;
  readonly stem: string;
  readonly id: string;
  readonly definition: string;
  readonly parent: string | null;
  readonly order: number;
  readonly facets: readonly (FacetHeading & { readonly text: string })[];
}

export interface ProjectFolder {
  write(piece: PieceDocument, ours: readonly string[]): Promise<string>;
  read(directory: string, stem: string): Promise<Blob | undefined>;
  keepCopy(directory: string, stem: string, label: string, content: Blob | string): Promise<string>;
}

export class FolderFileNotOurs extends Error {
  override readonly name = 'FolderFileNotOurs';
}

export interface StartedProject {
  readonly name: string;
  readonly folder: ProjectFolder;
}

export interface ListedProject {
  readonly title: string;
  readonly name: string;
}

export interface FolderFile {
  readonly directory: string;
  readonly name: string;
  readonly blob: Blob;
}

export interface HeldProject {
  readonly name: string;
  readonly title: string;
  readonly method: string;
  readonly version: number | undefined;
  readonly files: readonly FolderFile[];
  readonly folder: ProjectFolder;
}

export interface ProjectsFolder {
  readonly name: string;
  ownTitle(): Promise<string | undefined>;
  freeNameFor(title: string): Promise<string>;
  start(title: string): Promise<StartedProject>;
  projects(): Promise<readonly ListedProject[]>;
  folderFor(name: string, project: Project): Promise<ProjectFolder | undefined>;
  open(name: string): Promise<HeldProject | undefined>;
}

export interface ProjectsFolderChooser {
  readonly canChoose: boolean;
  choose(): Promise<ProjectsFolder | undefined>;
}

export type Reconnected<Folder = ProjectFolder> =
  | { readonly kind: 'connected'; readonly folder: Folder }
  | { readonly kind: 'refused' }
  | { readonly kind: 'unanswered' }
  | { readonly kind: 'missing' }
  | { readonly kind: 'not-found' };

export type HeldFolder<Folder = ProjectFolder> =
  | { readonly kind: 'connected'; readonly folder: Folder }
  | {
      readonly kind: 'disconnected';
      readonly projectsFolder: string;
      reconnect(): Promise<Reconnected<Folder>>;
    }
  | { readonly kind: 'refused'; readonly projectsFolder: string }
  | { readonly kind: 'missing' }
  | { readonly kind: 'not-found'; readonly projectsFolder: string };

export type HeldProjectsFolder = HeldFolder<ProjectsFolder>;
