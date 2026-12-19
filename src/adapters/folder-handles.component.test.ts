import { describe, expect, it } from 'vite-plus/test';
import { theFolderAt } from '../test-helpers/folders/folders';
import { folderHandles } from './folder-handles';

const anIndexedDBThatRefuses: IDBFactory = {
  cmp: () => 0,
  databases: async () => [],
  deleteDatabase: () => {
    throw new Error('this browser has no IndexedDB');
  },
  open: () => {
    throw new Error('this browser has no IndexedDB');
  },
};

describe('the handle the app keeps of the projects folder', () => {
  it('is the directory handle it was given, read back', async () => {
    const projects = await theFolderAt(['Writing']);
    const handles = folderHandles();

    await handles.put(projects);

    expect(await handles.get()).toBeInstanceOf(FileSystemDirectoryHandle);
    expect((await handles.get())?.name).toBe('Writing');
  });

  it('is no handle where what was kept is not a directory', async () => {
    const projects = await theFolderAt(['Writing']);
    const handles = folderHandles();

    await handles.put(await projects.getFileHandle('a note', { create: true }));

    expect(await handles.get()).toBeUndefined();
  });

  it('never stops a caller when the browser has no IndexedDB to keep it in', async () => {
    const handles = folderHandles(anIndexedDBThatRefuses);

    await expect(handles.put(await theFolderAt(['Writing']))).resolves.toBeUndefined();
    expect(await handles.get()).toBeUndefined();
  });
});
