import { isProject, type Project } from '../domain/project';
import type { ProjectStore } from '../ports/project-store';

const databaseName = 'working-title:projects';
const storeName = 'copies';
const onScreenKey = 0;
const olderVersionsKey = 'working-title:project';

const opened = (factory: IDBFactory, whenItCloses: () => void): Promise<IDBDatabase> => {
  const { promise, resolve, reject } = Promise.withResolvers<IDBDatabase>();
  const request = factory.open(databaseName, 1);
  let blocked = false;
  request.onupgradeneeded = () => request.result.createObjectStore(storeName);
  request.onblocked = () => {
    blocked = true;
    reject(new Error(`another tab keeps ${databaseName} from opening`));
  };
  request.onsuccess = () => {
    const database = request.result;
    if (blocked) {
      database.close();
      return;
    }
    database.onclose = whenItCloses;
    database.onversionchange = () => {
      database.close();
      whenItCloses();
    };
    resolve(database);
  };
  request.onerror = () => reject(request.error ?? new Error('IndexedDB refused to open'));
  return promise;
};

type Connection = () => Promise<IDBDatabase>;

const oneConnectionTo = (factory: IDBFactory): Connection => {
  let connection: Promise<IDBDatabase> | undefined;
  const forget = (): void => {
    connection = undefined;
  };
  return async () => {
    connection ??= opened(factory, forget);
    try {
      return await connection;
    } catch (error) {
      forget();
      throw error;
    }
  };
};

const asked = <Value>(request: IDBRequest<Value>): Promise<Value> => {
  const { promise, resolve, reject } = Promise.withResolvers<Value>();
  request.onsuccess = () => resolve(request.result);
  request.onerror = () => reject(request.error ?? new Error('IndexedDB refused the request'));
  return promise;
};

const completed = (transaction: IDBTransaction): Promise<void> => {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  transaction.oncomplete = () => resolve();
  transaction.onabort = () =>
    reject(transaction.error ?? new Error('IndexedDB undid the transaction'));
  return promise;
};

const inOneTransaction = async <Value>(
  connected: Connection,
  mode: IDBTransactionMode,
  ask: (copies: IDBObjectStore) => Promise<Value>,
): Promise<Value> => {
  const transaction = (await connected()).transaction(storeName, mode);
  const [answer] = await Promise.all([
    ask(transaction.objectStore(storeName)),
    completed(transaction),
  ]);
  return answer;
};

type ProjectInAFolder = Project & { readonly folder: string };

const isInAFolder = (value: unknown): value is ProjectInAFolder =>
  isProject(value) && value.folder !== undefined;

const olderVersionsCopy = (storage: Storage): ProjectInAFolder | undefined => {
  const saved = storage.getItem(olderVersionsKey);
  if (saved === null) return undefined;
  try {
    const project: unknown = JSON.parse(saved);
    return isInAFolder(project) ? project : undefined;
  } catch {
    return undefined;
  }
};

const copyIn = async (copies: IDBObjectStore, folder: string): Promise<Project | undefined> => {
  const copy: unknown = await asked(copies.get(folder));
  return isInAFolder(copy) ? copy : undefined;
};

const carryOver = async (storage: Storage, connected: Connection): Promise<void> => {
  const project = olderVersionsCopy(storage);
  if (project === undefined) return;
  const carried = await inOneTransaction(connected, 'readwrite', async (copies) => {
    if ((await copyIn(copies, project.folder)) !== undefined) return false;
    await asked(copies.put(project, project.folder));
    await asked(copies.put(project.folder, onScreenKey));
    return true;
  });
  if (carried) storage.removeItem(olderVersionsKey);
};

export const projectStore = (
  storage: Storage = localStorage,
  factory: IDBFactory = indexedDB,
): ProjectStore => {
  const connected = oneConnectionTo(factory);
  let carriedOver: Promise<void> | undefined;

  const inTheCopies = async <Value>(
    mode: IDBTransactionMode,
    ask: (copies: IDBObjectStore) => Promise<Value>,
  ): Promise<Value> => {
    carriedOver ??= carryOver(storage, connected);
    await carriedOver;
    return inOneTransaction(connected, mode, ask);
  };

  const writeAtOnce = async (write: (copies: IDBObjectStore) => IDBRequest): Promise<void> => {
    await inTheCopies('readwrite', async (copies) => {
      const request = write(copies);
      copies.transaction.commit();
      await asked(request);
    });
  };

  return {
    load: () =>
      inTheCopies('readonly', async (copies) => {
        const folder: unknown = await asked(copies.get(onScreenKey));
        return typeof folder === 'string' ? copyIn(copies, folder) : undefined;
      }),
    save: async (project) => {
      const { folder } = project;
      if (folder === undefined) throw new Error('the project has no folder to be kept under');
      await writeAtOnce((copies) => copies.put(project, folder));
    },
    copyOf: (folder) => inTheCopies('readonly', (copies) => copyIn(copies, folder)),
    copies: () =>
      inTheCopies('readonly', async (copies) => {
        const everyFolder = IDBKeyRange.lowerBound('');
        const kept: readonly unknown[] = await asked(copies.getAll(everyFolder));
        return kept.filter(isInAFolder).map(({ title, folder }) => ({ title, name: folder }));
      }),
    show: (folder) => writeAtOnce((copies) => copies.put(folder, onScreenKey)),
    close: () => writeAtOnce((copies) => copies.delete(onScreenKey)),
  };
};
