import { isProject, type Project } from '../domain/project';
import type { ProjectStore } from '../ports/project-store';

const databaseName = 'working-title:projects';
const storeName = 'copies';
const onScreenKey = 0;
const onScreenInThisWindowKey = 'working-title:project-on-screen';
const olderVersionsKey = 'working-title:project';
const claimsChannel = 'working-title:projects-claimed';

class ProjectTaken extends Error {
  override readonly name = 'ProjectTaken';
}

const holderKey = (folder: string): [string, string] => ['holder', folder];
const takenKey = (token: string): [string, string] => ['taken', token];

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

const recordInTheWindow = (
  thisWindow: Pick<Storage, 'getItem' | 'setItem'>,
  folder: string,
): void => {
  thisWindow.setItem(onScreenInThisWindowKey, folder);
};

const theCopyThisWindowShows = async (
  copies: IDBObjectStore,
  thisWindow: Pick<Storage, 'getItem' | 'setItem'>,
): Promise<Project | undefined> => {
  const shownInThisWindow = thisWindow.getItem(onScreenInThisWindowKey);
  if (shownInThisWindow !== null) {
    const project = shownInThisWindow === '' ? undefined : await copyIn(copies, shownInThisWindow);
    if (project === undefined) recordInTheWindow(thisWindow, '');
    return project;
  }
  const folder: unknown = await asked(copies.get(onScreenKey));
  if (typeof folder !== 'string') {
    recordInTheWindow(thisWindow, '');
    return undefined;
  }
  const project = await copyIn(copies, folder);
  recordInTheWindow(thisWindow, project === undefined ? '' : folder);
  return project;
};

const listing = async (
  copies: IDBObjectStore,
): Promise<readonly { title: string; name: string }[]> => {
  const kept: readonly unknown[] = await asked(copies.getAll(IDBKeyRange.lowerBound('')));
  return kept.filter(isInAFolder).map(({ title, folder }) => ({ title, name: folder }));
};

const carryOver = async (
  storage: Storage,
  thisWindow: Pick<Storage, 'getItem' | 'setItem'>,
  connected: Connection,
): Promise<void> => {
  const project = olderVersionsCopy(storage);
  if (project === undefined) return;
  const carried = await inOneTransaction(connected, 'readwrite', async (copies) => {
    if ((await copyIn(copies, project.folder)) !== undefined) return false;
    await asked(copies.put(project, project.folder));
    await asked(copies.put(project.folder, onScreenKey));
    return true;
  });
  if (carried) {
    recordInTheWindow(thisWindow, project.folder);
    storage.removeItem(olderVersionsKey);
  }
};

type TheCopies = <Value>(
  mode: IDBTransactionMode,
  ask: (copies: IDBObjectStore) => Promise<Value>,
) => Promise<Value>;

interface Claim {
  readonly token: string;
  readonly taken: PromiseWithResolvers<void>;
}

type Claims = Map<string, Claim>;

const writeAtOnce = async (
  inTheCopies: TheCopies,
  write: (copies: IDBObjectStore) => IDBRequest,
): Promise<void> => {
  await inTheCopies('readwrite', async (copies) => {
    const request = write(copies);
    copies.transaction.commit();
    await asked(request);
  });
};

const savingUnderTheClaim = async (
  claim: Claim,
  project: Project,
  folder: string,
  inTheCopies: TheCopies,
): Promise<void> => {
  let theTokenWasTaken = false;
  try {
    await inTheCopies('readwrite', async (copies) => {
      const marker = asked(copies.add(0, takenKey(claim.token)));
      void marker.then(
        () => undefined,
        (error: unknown) => {
          if (error instanceof DOMException && error.name === 'ConstraintError') {
            theTokenWasTaken = true;
          }
        },
      );
      copies.delete(takenKey(claim.token));
      const written = copies.put(project, folder);
      copies.transaction.commit();
      await asked(written);
    });
  } catch (error) {
    if (!theTokenWasTaken) throw error;
    claim.taken.resolve();
    throw new ProjectTaken();
  }
};

const saving = async (project: Project, inTheCopies: TheCopies, claims: Claims): Promise<void> => {
  const { folder } = project;
  if (folder === undefined) throw new Error('the project has no folder to be kept under');
  const claim = claims.get(folder);
  if (claim === undefined) {
    await writeAtOnce(inTheCopies, (copies) => copies.put(project, folder));
    return;
  }
  await savingUnderTheClaim(claim, project, folder, inTheCopies);
};

const toldOfTheFolder = async (
  folder: string,
  claims: Claims,
  inTheCopies: TheCopies,
): Promise<void> => {
  const claim = claims.get(folder);
  if (claim === undefined) return;
  const holder: unknown = await inTheCopies('readonly', (copies) =>
    asked(copies.get(holderKey(folder))),
  );
  if (holder !== claim.token) claim.taken.resolve();
};

const claiming = async (
  folder: string,
  inTheCopies: TheCopies,
  claims: Claims,
  told: BroadcastChannel,
): Promise<{ readonly taken: Promise<void> }> => {
  const token = crypto.randomUUID();
  const taken = Promise.withResolvers<void>();
  await inTheCopies('readwrite', async (copies) => {
    const holder: unknown = await asked(copies.get(holderKey(folder)));
    await asked(copies.put(token, holderKey(folder)));
    if (typeof holder === 'string') await asked(copies.put(true, takenKey(holder)));
  });
  const earlier = claims.get(folder);
  claims.set(folder, { token, taken });
  earlier?.taken.resolve();
  told.postMessage(folder);
  return { taken: taken.promise };
};

export const projectStore = (
  storage: Storage = localStorage,
  factory: IDBFactory = indexedDB,
  thisWindow: Pick<Storage, 'getItem' | 'setItem'> = sessionStorage,
): ProjectStore => {
  const connected = oneConnectionTo(factory);
  const claims: Claims = new Map();
  const told = new BroadcastChannel(claimsChannel);
  let carriedOver: Promise<void> | undefined;

  const inTheCopies: TheCopies = async (mode, ask) => {
    carriedOver ??= carryOver(storage, thisWindow, connected);
    await carriedOver;
    return inOneTransaction(connected, mode, ask);
  };

  told.onmessage = (event: MessageEvent) => {
    const folder: unknown = event.data;
    if (typeof folder !== 'string') return;
    void toldOfTheFolder(folder, claims, inTheCopies).catch(() => undefined);
  };

  return {
    load: () => inTheCopies('readonly', (copies) => theCopyThisWindowShows(copies, thisWindow)),
    save: (project) => saving(project, inTheCopies, claims),
    copyOf: (folder) => inTheCopies('readonly', (copies) => copyIn(copies, folder)),
    copies: () => inTheCopies('readonly', listing),
    show: (folder) => {
      recordInTheWindow(thisWindow, folder);
      return writeAtOnce(inTheCopies, (copies) => copies.put(folder, onScreenKey));
    },
    close: () => {
      recordInTheWindow(thisWindow, '');
      return writeAtOnce(inTheCopies, (copies) => copies.delete(onScreenKey));
    },
    claim: (folder) => claiming(folder, inTheCopies, claims, told),
    refusedTheSave: (error) => error instanceof ProjectTaken,
  };
};
