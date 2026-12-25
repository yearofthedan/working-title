import { fileSystemFolders, type DirectoryPicker } from '../../adapters/file-system-folders';
import { snowflakeExtended } from '../../methods/snowflake-extended';
import type { ProjectsFolder } from '../../ports/projects-folder';
import type { Entry } from './folder';

export const theFolderAt = async (path: readonly string[]): Promise<FileSystemDirectoryHandle> => {
  let folder = await navigator.storage.getDirectory();
  for (const name of path) folder = await folder.getDirectoryHandle(name, { create: true });
  return folder;
};

const emptied = async (folder: FileSystemDirectoryHandle): Promise<FileSystemDirectoryHandle> => {
  const names: string[] = [];
  for await (const name of folder.keys()) names.push(name);
  for (const name of names) await folder.removeEntry(name, { recursive: true });
  return folder;
};

export const anEmptyFolderNamed = async (name: string): Promise<FileSystemDirectoryHandle> =>
  await emptied(await theFolderAt([name]));
const aPickerGivingTheFolder = (...path: readonly string[]): DirectoryPicker =>
  aPickerGivingWhatIsStaged(() => path);
export const aChooserGivingTheFolder = (...path: readonly string[]) =>
  fileSystemFolders(snowflakeExtended, aPickerGivingTheFolder(...path));

export const aChosenFolderAt = async (...path: readonly string[]): Promise<ProjectsFolder> => {
  const chosen = await aChooserGivingTheFolder(...path).choose();
  if (chosen === undefined) throw new Error('the picker gave nothing');
  return chosen;
};

export const writingIn = async (
  folder: FileSystemDirectoryHandle,
  name: string,
  text: string,
): Promise<void> => {
  const writable = await (await folder.getFileHandle(name, { create: true })).createWritable();
  await writable.write(text);
  await writable.close();
};

export const theEntriesIn = async (
  folder: FileSystemDirectoryHandle,
): Promise<readonly Entry[]> => {
  const entries: Entry[] = [];
  for await (const [name, handle] of folder.entries()) {
    if (handle.kind === 'directory') {
      entries.push({ role: 'folder', name, entries: await theEntriesIn(handle) });
      continue;
    }
    const lines = (await (await handle.getFile()).text()).split('\n');
    if (lines.at(-1) === '') lines.pop();
    entries.push({ role: 'file', name, text: lines });
  }
  return entries;
};

export const aPickerGivingWhatIsStaged = (path: () => readonly string[]): DirectoryPicker => ({
  showDirectoryPicker: () => theFolderAt(path()),
});

export interface FolderPermission {
  now: PermissionState;
  answer: PermissionState;
}

export const aPickerGivingAFolderWithPermission = (
  path: () => readonly string[],
  permission: FolderPermission,
): DirectoryPicker => ({
  showDirectoryPicker: async () => {
    const projects = await theFolderAt(path());
    Object.defineProperty(projects, 'queryPermission', { value: async () => permission.now });
    Object.defineProperty(projects, 'requestPermission', {
      value: async () => {
        permission.now = permission.answer;
        return permission.answer;
      },
    });
    return projects;
  },
});

export const aPickerGivingAFolderTheBrowserAsksAbout = (
  path: () => readonly string[],
  answer: PermissionState = 'prompt',
): DirectoryPicker => aPickerGivingAFolderWithPermission(path, { now: 'prompt', answer });
