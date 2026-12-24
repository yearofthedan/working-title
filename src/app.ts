import {
  fileSystemFolders,
  heldProjectFolder,
  type DirectoryPicker,
} from './adapters/file-system-folders';
import { folderHandles } from './adapters/folder-handles';
import { projectStore } from './adapters/local-storage-project-store';
import type { Timer } from './application/folder-writer';
import {
  openFromItsFolder,
  openProject,
  startProject,
  type OpenProject,
} from './application/project';
import { folderChooser } from './application/projects-folder';
import { realTimer } from './application/timer';
import { snowflakeExtended } from './methods/snowflake-extended';
import type { FolderHandles } from './ports/folder-handles';
import type { HeldFolder } from './ports/projects-folder';
import type { ProjectStore } from './ports/project-store';
import { renderFolderConnection } from './ui/folder-connection/folder-connection.dom';
import { renderNotification, type NewVersion } from './ui/notification/notification.dom';
import { renderOpenedFromTheFolder } from './ui/opened-from-the-folder/opened-from-the-folder.dom';
import { renderProject, type ProjectScreen } from './ui/project/project.dom';
import { strings } from './ui/strings/strings';
import { renderYourProjects } from './ui/your-projects/your-projects.dom';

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

const folderConnectionFor = (held: HeldFolder, opened: OpenProject): HTMLElement | undefined => {
  if (held.kind === 'refused') {
    return renderFolderConnection({
      title: opened.title,
      refused: true,
      reconnect: async () => 'refused',
    });
  }
  if (held.kind !== 'disconnected') return undefined;
  return renderFolderConnection({
    title: opened.title,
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
  const opened = await openProject(snowflakeExtended, store, undefined, folder, timer);
  return { opened, connection: folderConnectionFor(held, opened) };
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

  let heading: HTMLElement | undefined;
  let connection: HTMLElement | undefined;
  const linesBelowTheHeading = (): HTMLElement[] =>
    [notification, connection].filter((line) => line !== undefined);
  const placeHeading = (next: HTMLElement): void => {
    if (heading === undefined) {
      main.before(next);
      next.after(...linesBelowTheHeading());
    } else {
      heading.replaceWith(next);
    }
    heading = next;
  };

  const keys = new AbortController();
  document.addEventListener('keydown', (event) => app?.keys(event), { signal: keys.signal });

  let app: ProjectScreen | undefined;
  let shown = false;

  // shortcut: a change of screen fades only after the first one, and only its DOM swap is inside the transition; upgrade when a screen's own work belongs inside its fade.
  const show = async (update: () => void | Promise<void>): Promise<void> => {
    if (!shown || document.startViewTransition === undefined) {
      shown = true;
      await update();
      return;
    }
    await document.startViewTransition(update).updateCallbackDone;
  };

  const showTheProject = async (opened: OpenProject, entered = false): Promise<void> => {
    await show(async () => {
      app = await renderProject(main, opened, {
        enterTheCurrentPiece: entered,
        showHeading: placeHeading,
      });
    });
  };

  const screen = renderYourProjects({
    chooser: folderChooser(
      fileSystemFolders(snowflakeExtended, keepingTheChosenFolder(picker, handles)),
    ),
    showingYourProjects: (draw) => show(draw),
    start: async (title, started) => {
      const opened = await startProject(snowflakeExtended, store, title, started, undefined, timer);
      await showTheProject(opened, true);
    },
    open: async (folder, listed) => {
      const held = await folder.open(listed.name);
      if (held === undefined) return false;
      const restored = await openFromItsFolder(
        snowflakeExtended,
        store,
        held,
        Object.values(strings.changedFile.labels),
        undefined,
        timer,
      );
      if (restored === undefined) return false;
      connection = renderOpenedFromTheFolder(
        restored.opened.title,
        restored.folder,
        restored.unopened,
        restored.rehomed,
      );
      await showTheProject(restored.opened);
      heading?.after(...linesBelowTheHeading());
      return true;
    },
  });

  placeHeading(screen.heading);

  const showTheFirstScreen = (): Promise<void> =>
    show(() => {
      main.replaceChildren(screen.element);
    });

  const opening = await openTheStoredProject(store, handles, timer);
  if (opening === undefined) {
    await showTheFirstScreen();
  } else {
    connection = opening.connection;
    await showTheProject(opening.opened);
    heading?.after(...linesBelowTheHeading());
  }

  return {
    settled: () => app?.settled() ?? Promise.resolve(),
    stop: () => {
      keys.abort();
      app?.stop();
      heading?.remove();
      notification?.remove();
      connection?.remove();
    },
  };
};
