import type { Method, Project } from '../domain/project';
import {
  FolderFileNotOurs,
  type PieceDocument,
  type ProjectFolder,
  type ProjectsFolder,
  type ProjectsFolderChooser,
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

const aFreeName = async (parent: FileSystemDirectoryHandle, name: string): Promise<string> => {
  for (let number = 1; ; number += 1) {
    const candidate = number === 1 ? name : `${name} ${number}`;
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

const ownFileOf = async (
  folder: FileSystemDirectoryHandle,
): Promise<{ readonly title: string; readonly method: string } | undefined> => {
  try {
    const file = await folder.getFileHandle(projectFileName);
    const text = await (await file.getFile()).text();
    const written = (/^title: ([^\n]*)$/m.exec(text)?.[1] ?? '').trim();
    const title = parsed(written);
    return {
      title: typeof title === 'string' ? title : written,
      method: (/^method: ([^\n]*)$/m.exec(text)?.[1] ?? '').trim(),
    };
  } catch {
    return undefined;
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

const mayWriteIn = async (folder: FileSystemDirectoryHandle): Promise<boolean> => {
  try {
    return (await folder.queryPermission?.({ mode: 'readwrite' })) === 'granted';
  } catch {
    return false;
  }
};

export const heldProjectFolder = async (
  handles: FolderHandles,
  project: Project,
): Promise<ProjectFolder | undefined> => {
  if (project.folder === undefined) return undefined;
  const projects = await handles.get();
  if (projects === undefined || !(await mayWriteIn(projects))) return undefined;
  let made: FileSystemDirectoryHandle;
  try {
    made = await projects.getDirectoryHandle(project.folder);
  } catch {
    return undefined;
  }
  const own = await ownFileOf(made);
  if (own === undefined || own.title !== project.title || own.method !== project.method) {
    return undefined;
  }
  return { write: (piece, ours) => writePiece(made, piece, ours) };
};

const projectsFolder = (method: Method, folder: FileSystemDirectoryHandle): ProjectsFolder => ({
  name: folder.name,

  ownTitle: async () => (await ownFileOf(folder))?.title,

  freeNameFor: (title) => aFreeName(folder, folderNameFor(title)),

  start: async (title) => {
    const name = await aFreeName(folder, folderNameFor(title));
    const made = await folder.getDirectoryHandle(name, { create: true });
    const writable = await (
      await made.getFileHandle(projectFileName, { create: true })
    ).createWritable();
    await writable.write(projectFile(method, title));
    await writable.close();
    return {
      name,
      folder: { write: (piece, ours) => writePiece(made, piece, ours) },
    };
  },
});

export const fileSystemFolders = (
  method: Method,
  picker: DirectoryPicker,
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
    return projectsFolder(method, folder);
  },
});
