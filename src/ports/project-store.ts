import type { Project } from '../domain/project';

export interface KeptCopy {
  readonly title: string;
  readonly name: string;
}

export interface ProjectStore {
  load(): Promise<Project | undefined>;
  save(project: Project): Promise<void>;
  copyOf(folder: string): Promise<Project | undefined>;
  copies(): Promise<readonly KeptCopy[]>;
  show(folder: string): Promise<void>;
  close(): Promise<void>;
  claim(folder: string): Promise<{ readonly taken: Promise<void> }>;
  refusedTheSave(error: unknown): boolean;
}
