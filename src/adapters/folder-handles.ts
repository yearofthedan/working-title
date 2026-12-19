import type { FolderHandles } from '../ports/folder-handles';

const databaseName = 'working-title:folder-handles';
const storeName = 'handles';
const projectsKey = 'projects';

const opened = (factory: IDBFactory): Promise<IDBDatabase> => {
  const { promise, resolve, reject } = Promise.withResolvers<IDBDatabase>();
  const request = factory.open(databaseName, 1);
  request.onupgradeneeded = () => request.result.createObjectStore(storeName);
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error ?? new Error('IndexedDB refused to open'));
  return promise;
};

const asked = <Value>(request: IDBRequest<Value>): Promise<Value> => {
  const { promise, resolve, reject } = Promise.withResolvers<Value>();
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error ?? new Error('IndexedDB refused the request'));
  return promise;
};

// shortcut: the store keeps the handle best-effort, since losing it costs the writer a folder they choose again and nothing else; upgrade when the writer is told the folder could not be remembered.
const inDatabase = async <Value>(
  factory: IDBFactory,
  mode: IDBTransactionMode,
  ask: (store: IDBObjectStore) => Promise<Value>,
  whenItFails: Value,
): Promise<Value> => {
  try {
    const database = await opened(factory);
    try {
      return await ask(database.transaction(storeName, mode).objectStore(storeName));
    } finally {
      database.close();
    }
  } catch {
    return whenItFails;
  }
};

export const folderHandles = (factory: IDBFactory = indexedDB): FolderHandles => ({
  put: async (handle) => {
    await inDatabase(
      factory,
      'readwrite',
      async (store) => {
        await asked(store.put(handle, projectsKey));
      },
      undefined,
    );
  },
  get: () =>
    inDatabase(
      factory,
      'readonly',
      async (store) => {
        const held: unknown = await asked(store.get(projectsKey));
        return held instanceof FileSystemDirectoryHandle ? held : undefined;
      },
      undefined,
    ),
});
