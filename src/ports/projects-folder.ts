export interface PieceDocument {
  readonly directory: string;
  readonly stem: string;
  readonly id: string;
  readonly definition: string;
  readonly parent: string | null;
  readonly order: number;
  readonly facets: readonly { readonly label: string; readonly text: string }[];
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

export interface ProjectsFolder {
  readonly name: string;
  ownTitle(): Promise<string | undefined>;
  freeNameFor(title: string): Promise<string>;
  start(title: string): Promise<StartedProject>;
  titles(): Promise<readonly string[]>;
}

export interface ProjectsFolderChooser {
  readonly canChoose: boolean;
  choose(): Promise<ProjectsFolder | undefined>;
}

export type Reconnected =
  | { readonly kind: 'connected'; readonly folder: ProjectFolder }
  | { readonly kind: 'refused' }
  | { readonly kind: 'unanswered' }
  | { readonly kind: 'missing' };

export type HeldFolder =
  | { readonly kind: 'connected'; readonly folder: ProjectFolder }
  | { readonly kind: 'disconnected'; reconnect(): Promise<Reconnected> }
  | { readonly kind: 'refused' }
  | { readonly kind: 'missing' };
