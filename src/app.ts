import {
  fileSystemFolders,
  heldProjectFolder,
  heldProjectsFolder,
  type DirectoryPicker,
} from './adapters/file-system-folders';
import { folderHandles } from './adapters/folder-handles';
import { projectStore } from './adapters/indexed-db-project-store';
import {
  openFromItsFolder,
  openProject,
  openTheBrowsersCopy,
  startProject,
  type OpenProject,
  type TheBrowsersCopy,
} from './application/project';
import {
  folderChooser,
  keptProjectsFolder,
  type KeptProjectsFolder,
  type ProjectsFolder,
} from './application/projects-folder';
import { realTimer, type Timer } from './application/timer';
import { snowflakeExtended } from './methods/snowflake-extended';
import type { FolderHandles } from './ports/folder-handles';
import type { HeldFolder } from './ports/projects-folder';
import type { ProjectStore } from './ports/project-store';
import { renderFolderConnection } from './ui/folder-connection/folder-connection.dom';
import { renderNotification, type NewVersion } from './ui/notification/notification.dom';
import { renderOpenedFromTheFolder } from './ui/opened-from-the-folder/opened-from-the-folder.dom';
import { renderProject, type ProjectScreen } from './ui/project/project.dom';
import { strings } from './ui/strings/strings';
import { renderYourProjects, type YourProjects } from './ui/your-projects/your-projects.dom';

export interface StartUp {
  readonly newVersion?: NewVersion;
  readonly store?: ProjectStore;
  readonly picker?: DirectoryPicker;
  readonly handles?: FolderHandles;
  readonly timer?: Timer;
}

export interface StartedApp {
  stop(): void;
  settled(): Promise<void>;
}

const keepingTheChosenFolder = (
  asked: DirectoryPicker,
  handles: FolderHandles,
): DirectoryPicker => {
  if (asked.showDirectoryPicker === undefined) return asked;
  return {
    showDirectoryPicker: async (options) => {
      const handle = await asked.showDirectoryPicker!(options);
      await handles.put(handle);
      return handle;
    },
  };
};

const folderNotFoundFor = (title: string, projectsFolder: string, folder: string): HTMLElement =>
  renderFolderConnection({
    title,
    projectsFolder,
    folder,
    refused: false,
    notFound: true,
    reconnect: async () => 'not-found',
  });

const folderConnectionFor = (held: HeldFolder, opened: OpenProject): HTMLElement | undefined => {
  const folder = opened.folderName;
  if (held.kind === 'not-found') {
    return folderNotFoundFor(opened.title, held.projectsFolder, folder);
  }
  if (held.kind === 'refused') {
    return renderFolderConnection({
      title: opened.title,
      projectsFolder: held.projectsFolder,
      folder,
      refused: true,
      reconnect: async () => 'refused',
    });
  }
  if (held.kind !== 'disconnected') return undefined;
  return renderFolderConnection({
    title: opened.title,
    projectsFolder: held.projectsFolder,
    folder,
    refused: false,
    reconnect: async () => {
      const answer = await held.reconnect();
      if (answer.kind === 'connected') opened.connect(answer.folder);
      return answer.kind;
    },
  });
};

const openTheStoredProject = async (
  store: ProjectStore,
  handles: FolderHandles,
  timer: Timer,
): Promise<
  { readonly opened: OpenProject; readonly connection: HTMLElement | undefined } | undefined
> => {
  const stored = await store.load();
  if (stored === undefined) return undefined;
  const held = await heldProjectFolder(handles, stored);
  const folder = held.kind === 'connected' ? held.folder : undefined;
  const opened = await openProject(snowflakeExtended, store, stored, undefined, folder, timer);
  return { opened, connection: folderConnectionFor(held, opened) };
};

interface Frame {
  placeHeading(next: HTMLElement): void;
  showBelowTheHeading(line: HTMLElement | undefined): void;
  remove(): void;
}

const frameAround = (main: HTMLElement, notification: HTMLElement | undefined): Frame => {
  let heading: HTMLElement | undefined;
  let below: HTMLElement | undefined;

  return {
    placeHeading: (next) => {
      if (heading === undefined) {
        main.before(next, ...(notification === undefined ? [] : [notification]));
      } else {
        heading.replaceWith(next);
      }
      heading = next;
    },
    showBelowTheHeading: (line) => {
      below?.remove();
      below = line;
      if (line !== undefined) main.before(line);
    },
    remove: () => {
      heading?.remove();
      notification?.remove();
      below?.remove();
    },
  };
};

type ChangeOfScreen = (update: () => void | Promise<void>) => Promise<void>;

// shortcut: a change of screen fades only after the first one, and only its DOM swap is inside the transition; upgrade when a screen's own work belongs inside its fade.
const fadingAfterTheFirst = (): ChangeOfScreen => {
  let shown = false;
  return async (update) => {
    if (!shown || document.startViewTransition === undefined) {
      shown = true;
      await update();
      return;
    }
    await document.startViewTransition(update).updateCallbackDone;
  };
};

interface OpenedFromTheList {
  readonly opened: OpenProject;
  readonly lineOnceShown: () => Promise<HTMLElement | undefined>;
}

const copyLabels = Object.values(strings.changedFile.labels);

const connectingItsFolder = async (
  copy: TheBrowsersCopy,
  folder: ProjectsFolder,
  name: string,
): Promise<HTMLElement | undefined> => {
  const found = await copy.connect(folder, copyLabels);
  if (found === 'not-found') {
    return folderNotFoundFor(copy.opened.title, folder.name, name);
  }
  return renderOpenedFromTheFolder(copy.opened.title, name, found, []);
};

const openWithoutTheFolder = async (
  store: ProjectStore,
  handles: FolderHandles,
  timer: Timer,
  name: string,
): Promise<OpenedFromTheList | undefined> => {
  await store.show(name);
  const opening = await openTheStoredProject(store, handles, timer);
  if (opening === undefined) return undefined;
  return { opened: opening.opened, lineOnceShown: async () => opening.connection };
};

const openFromTheList = async (
  store: ProjectStore,
  handles: FolderHandles,
  timer: Timer,
  folder: ProjectsFolder | undefined,
  name: string,
): Promise<OpenedFromTheList | undefined> => {
  if (folder === undefined) return openWithoutTheFolder(store, handles, timer, name);
  const copy = await openTheBrowsersCopy(snowflakeExtended, store, name, undefined, timer);
  if (copy !== undefined) {
    return { opened: copy.opened, lineOnceShown: () => connectingItsFolder(copy, folder, name) };
  }
  const held = await folder.open(name);
  if (held === undefined) return undefined;
  const restored = await openFromItsFolder(
    snowflakeExtended,
    store,
    held,
    copyLabels,
    undefined,
    timer,
  );
  if (restored === undefined) return undefined;
  const { opened, unopened, rehomed } = restored;
  return {
    opened,
    lineOnceShown: async () =>
      renderOpenedFromTheFolder(opened.title, restored.folder, unopened, rehomed),
  };
};

export const startApp = async (root: ParentNode, startUp: StartUp = {}): Promise<StartedApp> => {
  const {
    newVersion,
    store = projectStore(),
    picker = window,
    handles = folderHandles(),
    timer = realTimer,
  } = startUp;

  const main = root.querySelector<HTMLElement>('main');
  if (main === null) throw new Error('the page has no <main>');

  const notification = newVersion === undefined ? undefined : renderNotification(newVersion);
  const frame = frameAround(main, notification);
  const show = fadingAfterTheFirst();

  const keys = new AbortController();
  document.addEventListener('keydown', (event) => app?.keys(event), { signal: keys.signal });

  let app: ProjectScreen | undefined;
  let connecting = Promise.resolve();

  const showTheProject = async (
    opened: OpenProject,
    entered = false,
  ): Promise<ProjectScreen | undefined> => {
    let leaving = false;
    let screen: ProjectScreen | undefined;
    await show(async () => {
      screen = renderProject(main, opened, {
        enterTheCurrentPiece: entered,
        showHeading: frame.placeHeading,
        leave: () => {
          if (leaving) return;
          leaving = true;
          // shortcut: going back that fails leaves the project on screen without a word; upgrade when the app has words for a browser store that can't be read.
          void goBackToYourProjects(opened).catch(() => {
            leaving = false;
          });
        },
      });
      app = screen;
      await screen.drawn;
    });
    return screen;
  };

  const showTheLineOn = async (
    screen: ProjectScreen | undefined,
    lineOnceShown: OpenedFromTheList['lineOnceShown'],
  ): Promise<void> => {
    const line = await lineOnceShown();
    if (app === screen) frame.showBelowTheHeading(line);
  };

  const namesKept = async (): Promise<readonly string[]> =>
    (await store.copies()).map(({ name }) => name);

  const yourProjectsIn = (kept: KeptProjectsFolder): YourProjects =>
    renderYourProjects({
      kept,
      chooser: folderChooser(
        fileSystemFolders(snowflakeExtended, keepingTheChosenFolder(picker, handles), namesKept),
      ),
      showingYourProjects: (draw) => show(draw),
      start: async (title, started) => {
        const opened = await startProject(
          snowflakeExtended,
          store,
          title,
          started,
          undefined,
          timer,
        );
        await showTheProject(opened, true);
      },
      open: async (folder, { name }) => {
        const found = await openFromTheList(store, handles, timer, folder, name);
        if (found === undefined) return false;
        const shown = showTheProject(found.opened);
        connecting = shown.then(
          (screen) => showTheLineOn(screen, found.lineOnceShown),
          () => undefined,
        );
        await shown;
        return true;
      },
    });

  const theProjectsFolderKept = async (): Promise<KeptProjectsFolder> =>
    keptProjectsFolder(
      await heldProjectsFolder(snowflakeExtended, handles, namesKept),
      () => store.copies(),
      timer,
    );

  const showYourProjects = async (kept: KeptProjectsFolder): Promise<void> => {
    const screen = yourProjectsIn(kept);
    await show(() => {
      frame.placeHeading(screen.heading);
      app?.stop();
      app = undefined;
      frame.showBelowTheHeading(undefined);
      main.replaceChildren(screen.element);
    });
  };

  const goBackToYourProjects = async (opened: OpenProject): Promise<void> => {
    const kept = await theProjectsFolderKept();
    await opened.leave();
    await store.close().catch(() => undefined);
    await showYourProjects(kept);
  };

  frame.placeHeading(yourProjectsIn({ kind: 'missing' }).heading);

  const opening = await openTheStoredProject(store, handles, timer);
  if (opening === undefined) {
    await showYourProjects(await theProjectsFolderKept());
  } else {
    const screen = await showTheProject(opening.opened);
    await showTheLineOn(screen, async () => opening.connection);
  }

  return {
    settled: async () => {
      await connecting;
      await app?.settled();
    },
    stop: () => {
      keys.abort();
      app?.stop();
      app = undefined;
      frame.remove();
    },
  };
};
