import { isTheSameProject, type Method, type Project } from '../domain/project';
import {
  FolderFileNotOurs,
  type FolderFile,
  type HeldFolder,
  type HeldProject,
  type HeldProjectsFolder,
  type ListedProject,
  type PieceDocument,
  type ProjectFolder,
  type ProjectsFolder,
  type ProjectsFolderChooser,
  type Reconnected,
} from '../ports/projects-folder';
import { folderNameFor } from '../domain/folder-name';
import type { FolderHandles } from '../ports/folder-handles';
import { digestOf, pieceFileText } from '../ports/piece-file';

declare global {
  interface Window {
    showDirectoryPicker?(options: {
      readonly mode: 'readwrite';
    }): Promise<FileSystemDirectoryHandle>;
  }
  interface FileSystemHandle {
    // workaround: typescript 7.0.2's lib.dom has no FileSystemHandle.queryPermission, though Chromium implements it; remove when lib.dom declares it.
    queryPermission?(descriptor?: {
      readonly mode?: 'read' | 'readwrite';
    }): Promise<PermissionState>;
    // workaround: as for queryPermission, lib.dom has no FileSystemHandle.requestPermission; remove when lib.dom declares it.
    requestPermission?(descriptor?: {
      readonly mode?: 'read' | 'readwrite';
    }): Promise<PermissionState>;
  }
}

export interface DirectoryPicker {
  showDirectoryPicker?(options: { readonly mode: 'readwrite' }): Promise<FileSystemDirectoryHandle>;
}

const projectFileName = 'project.md';

const projectFile = (method: Method, title: string): string =>
  `---\ntitle: ${JSON.stringify(title)}\nmethod: ${method.name}\nversion: ${method.version}\n---\n`;

const isFree = async (parent: FileSystemDirectoryHandle, name: string): Promise<boolean> => {
  const asked = name.toLowerCase();
  for await (const entry of parent.values()) if (entry.name.toLowerCase() === asked) return false;
  return true;
};

const aFreeName = async (
  parent: FileSystemDirectoryHandle,
  name: string,
  extension = '',
  alsoTaken: readonly string[] = [],
): Promise<string> => {
  const taken = new Set(alsoTaken.map((one) => one.toLowerCase()));
  for (let number = 1; ; number += 1) {
    const candidate = number === 1 ? `${name}${extension}` : `${name} ${number}${extension}`;
    if (taken.has(candidate.toLowerCase())) continue;
    if (await isFree(parent, candidate)) return candidate;
  }
};

const parsed = (json: string): unknown => {
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
};

const fieldsOf = (
  text: string,
): {
  readonly title: string;
  readonly method: string;
  readonly version: number | undefined;
  readonly hasTitle: boolean;
  readonly hasMethod: boolean;
} => {
  const titleLine = /^title: ([^\n]*)$/m.exec(text);
  const methodLine = /^method: ([^\n]*)$/m.exec(text);
  const versionLine = /^version: (\d+)$/m.exec(text);
  const written = (titleLine?.[1] ?? '').trim();
  const title = parsed(written);
  return {
    title: typeof title === 'string' ? title : written,
    method: (methodLine?.[1] ?? '').trim(),
    version: versionLine === null ? undefined : Number(versionLine[1]),
    hasTitle: titleLine !== null,
    hasMethod: methodLine !== null,
  };
};

const ownFileOf = async (
  folder: FileSystemDirectoryHandle,
): Promise<
  | { readonly title: string; readonly method: string; readonly version: number | undefined }
  | undefined
> => {
  try {
    const file = await folder.getFileHandle(projectFileName);
    const { title, method, version } = fieldsOf(await (await file.getFile()).text());
    return { title, method, version };
  } catch {
    return undefined;
  }
};

const titleOf = async (folder: FileSystemDirectoryHandle): Promise<string | undefined> => {
  let file: FileSystemFileHandle;
  try {
    file = await folder.getFileHandle(projectFileName);
  } catch (error) {
    const holdsNoProjectFile =
      error instanceof DOMException &&
      (error.name === 'NotFoundError' || error.name === 'TypeMismatchError');
    return holdsNoProjectFile ? undefined : folder.name;
  }
  try {
    const { title, hasTitle, hasMethod } = fieldsOf(await (await file.getFile()).text());
    return hasTitle || hasMethod ? title : undefined;
  } catch {
    return folder.name;
  }
};

const heldIn = async (
  folder: FileSystemDirectoryHandle,
  name: string,
): Promise<FileSystemFileHandle | undefined> => {
  try {
    return await folder.getFileHandle(name);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return undefined;
    throw error;
  }
};

const writePiece = async (
  made: FileSystemDirectoryHandle,
  piece: PieceDocument,
  ours: readonly string[],
): Promise<string> => {
  const text = pieceFileText(piece);
  const directory = await made.getDirectoryHandle(piece.directory, { create: true });
  const name = `${piece.stem}.md`;
  const held = await heldIn(directory, name);
  if (held !== undefined) {
    const there = await digestOf(await (await held.getFile()).text());
    if (!ours.includes(there)) {
      throw new FolderFileNotOurs(`${piece.directory}/${name} holds text this app did not write`);
    }
  }
  // shortcut: the check and the write are separate awaits, so an edit made between them is lost; upgrade when the API offers an exclusive create
  const file = held ?? (await directory.getFileHandle(name, { create: true }));
  const writable = await file.createWritable();
  await writable.write(text);
  await writable.close();
  return digestOf(text);
};

const readPiece = async (
  made: FileSystemDirectoryHandle,
  directory: string,
  stem: string,
): Promise<Blob | undefined> => {
  let pieceDirectory: FileSystemDirectoryHandle;
  try {
    pieceDirectory = await made.getDirectoryHandle(directory);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return undefined;
    throw error;
  }
  const held = await heldIn(pieceDirectory, `${stem}.md`);
  if (held === undefined) return undefined;
  return new Blob([await (await held.getFile()).arrayBuffer()]);
};

const keepCopy = async (
  made: FileSystemDirectoryHandle,
  directory: string,
  stem: string,
  label: string,
  content: Blob | string,
): Promise<string> => {
  const pieceDirectory = await made.getDirectoryHandle(directory, { create: true });
  const name = await aFreeName(pieceDirectory, `${stem} (${label})`, '.md');
  const file = await pieceDirectory.getFileHandle(name, { create: true });
  try {
    const writable = await file.createWritable();
    await writable.write(content);
    await writable.close();
  } catch (error) {
    await pieceDirectory.removeEntry(name).catch(() => undefined);
    throw error;
  }
  return name;
};

const folderIn = (made: FileSystemDirectoryHandle): ProjectFolder => ({
  write: (piece, ours) => writePiece(made, piece, ours),
  read: (directory, stem) => readPiece(made, directory, stem),
  keepCopy: (directory, stem, label, content) => keepCopy(made, directory, stem, label, content),
});

const filesIn = async (made: FileSystemDirectoryHandle): Promise<readonly FolderFile[]> => {
  const files: FolderFile[] = [];
  for await (const directory of made.values()) {
    if (directory.kind !== 'directory') continue;
    for await (const file of directory.values()) {
      if (file.kind !== 'file') continue;
      const blob = new Blob([await (await file.getFile()).arrayBuffer()]);
      files.push({ directory: directory.name, name: file.name, blob });
    }
  }
  return files;
};

const heldProjectIn = async (
  projects: FileSystemDirectoryHandle,
  name: string,
): Promise<HeldProject | undefined> => {
  let made: FileSystemDirectoryHandle;
  try {
    made = await projects.getDirectoryHandle(name);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'NotFoundError') return undefined;
    throw error;
  }
  const own = await ownFileOf(made);
  if (own === undefined) return undefined;
  return { name, ...own, files: await filesIn(made), folder: folderIn(made) };
};

const permissionIn = async (
  ask: () => Promise<PermissionState> | undefined,
): Promise<PermissionState | undefined> => {
  try {
    return await ask();
  } catch {
    return 'denied';
  }
};

const theProjectIn = async (
  projects: FileSystemDirectoryHandle,
  project: Pick<Project, 'title' | 'method'>,
  folder: string,
): Promise<ProjectFolder | undefined> => {
  let made: FileSystemDirectoryHandle;
  try {
    made = await projects.getDirectoryHandle(folder);
  } catch {
    return undefined;
  }
  const own = await ownFileOf(made);
  if (own === undefined || !isTheSameProject(own, project)) return undefined;
  return folderIn(made);
};

type Finding<Folder> = (projects: FileSystemDirectoryHandle) => Promise<Folder | undefined>;

const canBeRead = async (folder: FileSystemDirectoryHandle): Promise<boolean> => {
  try {
    await folder.keys().next();
    return true;
  } catch {
    return false;
  }
};

const foundIn = async <Folder>(
  projects: FileSystemDirectoryHandle,
  find: Finding<Folder>,
): Promise<
  | { readonly kind: 'connected'; readonly folder: Folder }
  | { readonly kind: 'missing' }
  | { readonly kind: 'not-found'; readonly projectsFolder: string }
> => {
  const folder = await find(projects);
  if (folder !== undefined) return { kind: 'connected', folder };
  return (await canBeRead(projects))
    ? { kind: 'not-found', projectsFolder: projects.name }
    : { kind: 'missing' };
};

const reconnecting = async <Folder>(
  projects: FileSystemDirectoryHandle,
  find: Finding<Folder>,
): Promise<Reconnected<Folder>> => {
  const answer = await permissionIn(() => projects.requestPermission?.({ mode: 'readwrite' }));
  if (answer === 'prompt') return { kind: 'unanswered' };
  if (answer !== 'granted') return { kind: 'refused' };
  return foundIn(projects, find);
};

const heldIfAllowed = async <Folder>(
  handles: FolderHandles,
  find: Finding<Folder>,
): Promise<HeldFolder<Folder>> => {
  const projects = await handles.get();
  if (projects === undefined) return { kind: 'missing' };
  const permission = await permissionIn(() => projects.queryPermission?.({ mode: 'readwrite' }));
  if (permission === 'prompt') {
    return {
      kind: 'disconnected',
      projectsFolder: projects.name,
      reconnect: () => reconnecting(projects, find),
    };
  }
  if (permission === 'denied') return { kind: 'refused', projectsFolder: projects.name };
  if (permission === undefined) return { kind: 'missing' };
  return foundIn(projects, find);
};

export const heldProjectFolder = async (
  handles: FolderHandles,
  project: Pick<Project, 'title' | 'method' | 'folder'>,
): Promise<HeldFolder> => {
  const folder = project.folder;
  if (folder === undefined) return { kind: 'missing' };
  return heldIfAllowed(handles, (projects) => theProjectIn(projects, project, folder));
};

export type TakenNames = () => Promise<readonly string[]>;

const noneTaken: TakenNames = async () => [];

const projectsFolder = (
  method: Method,
  folder: FileSystemDirectoryHandle,
  taken: TakenNames,
): ProjectsFolder => ({
  name: folder.name,

  ownTitle: async () => (await ownFileOf(folder))?.title,

  freeNameFor: async (title) => aFreeName(folder, folderNameFor(title), '', await taken()),

  start: async (title) => {
    const name = await aFreeName(folder, folderNameFor(title), '', await taken());
    const made = await folder.getDirectoryHandle(name, { create: true });
    const writable = await (
      await made.getFileHandle(projectFileName, { create: true })
    ).createWritable();
    await writable.write(projectFile(method, title));
    await writable.close();
    return { name, folder: folderIn(made) };
  },

  projects: async () => {
    const projects: FileSystemDirectoryHandle[] = [];
    for await (const entry of folder.values()) if (entry.kind === 'directory') projects.push(entry);
    const found = await Promise.all(
      projects.map(async (project) => ({ name: project.name, title: await titleOf(project) })),
    );
    return found.filter((listed): listed is ListedProject => listed.title !== undefined);
  },

  folderFor: (name, project) => theProjectIn(folder, project, name),

  open: (name) => heldProjectIn(folder, name),
});

export const heldProjectsFolder = (
  method: Method,
  handles: FolderHandles,
  taken: TakenNames = noneTaken,
): Promise<HeldProjectsFolder> =>
  heldIfAllowed(handles, async (projects) => projectsFolder(method, projects, taken));

export const fileSystemFolders = (
  method: Method,
  picker: DirectoryPicker,
  taken: TakenNames = noneTaken,
): ProjectsFolderChooser => ({
  canChoose: picker.showDirectoryPicker !== undefined,
  choose: async () => {
    if (picker.showDirectoryPicker === undefined) {
      throw new Error('this browser has no folder picker');
    }
    let folder: FileSystemDirectoryHandle;
    try {
      folder = await picker.showDirectoryPicker({ mode: 'readwrite' });
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return undefined;
      throw error;
    }
    return projectsFolder(method, folder, taken);
  },
});
