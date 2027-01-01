import {
  fileSystemFolders,
  heldProjectFolder,
  heldProjectsFolder,
  type DirectoryPicker,
} from './adapters/file-system-folders';
import { folderHandles } from './adapters/folder-handles';
import { projectStore } from './adapters/indexed-db-project-store';
import { localStoragePreferences } from './adapters/local-storage-preferences';
import {
  openFromItsFolder,
  openTheBrowsersCopy,
  openTheShownProject,
  startProject,
  type OpenProject,
  type TheBrowsersCopy,
} from './application/project/project';
import {
  folderChooser,
  keptProjectsFolder,
  type KeptProjectsFolder,
  type ProjectsFolder,
} from './application/projects-folder/projects-folder';
import { realTimer, type Timer } from './application/utils/timer';
import { snowflakeExtended } from './methods/snowflake-extended';
import type { FolderHandles } from './ports/folder-handles';
import type { Preferences } from './ports/preferences';
import type { HeldFolder } from './ports/projects-folder';
import type { ProjectStore } from './ports/project-store';
import { renderAppActions } from './ui/app-actions/app-actions.dom';
import { renderBanner, type Notice } from './ui/banner/banner.dom';
import { renderChangedFiles } from './ui/changed-files/changed-files.dom';
import { renderFolderConnection } from './ui/folder-connection/folder-connection.dom';
import { renderMissingFolder } from './ui/missing-folder/missing-folder.dom';
import { renderOpenElsewhere } from './ui/open-elsewhere/open-elsewhere.dom';
import { renderNotification, type NewVersion } from './ui/notification/notification.dom';
import { renderOpenedFromTheFolder } from './ui/opened-from-the-folder/opened-from-the-folder.dom';
import { renderProject, type ProjectScreen } from './ui/project/project.dom';
import { strings } from './ui/toolkit/strings/strings';
import { renderYourProjects, type YourProjects } from './ui/your-projects/your-projects.dom';

export interface StartUp {
  readonly newVersion?: NewVersion;
  readonly store?: ProjectStore;
  readonly picker?: DirectoryPicker;
  readonly handles?: FolderHandles;
  readonly timer?: Timer;
  readonly preferences?: Preferences;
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

type NotFound = (projectsFolder: string, of: OpenProject) => void;

interface FolderNotices {
  readonly notConnected?: HTMLElement | undefined;
  readonly leftOut?: HTMLElement | undefined;
  readonly notFoundIn?: string | undefined;
}

const folderConnectionFor = (
  held: HeldFolder,
  opened: OpenProject,
  notFound: NotFound,
): FolderNotices => {
  if (held.kind === 'not-found') return { notFoundIn: held.projectsFolder };
  if (held.kind === 'refused') {
    return {
      notConnected: renderFolderConnection({
        title: opened.title,
        refused: true,
        reconnect: async () => 'refused',
      }),
    };
  }
  if (held.kind !== 'disconnected') return {};
  return {
    notConnected: renderFolderConnection({
      title: opened.title,
      refused: false,
      reconnect: async () => {
        const answer = await held.reconnect();
        if (answer.kind === 'connected') opened.connect(answer.folder);
        if (answer.kind === 'not-found') notFound(held.projectsFolder, opened);
        return answer.kind;
      },
    }),
  };
};

const openTheStoredProject = async (
  store: ProjectStore,
  handles: FolderHandles,
  timer: Timer,
  notFound: NotFound,
): Promise<{ readonly opened: OpenProject; readonly under: FolderNotices } | undefined> => {
  const opening = await openTheShownProject(
    snowflakeExtended,
    store,
    (shown) => heldProjectFolder(handles, shown),
    undefined,
    timer,
  );
  if (opening === undefined) return undefined;
  return {
    opened: opening.opened,
    under: folderConnectionFor(opening.held, opening.opened, notFound),
  };
};

const watchingForTheFolder = (
  handles: FolderHandles,
  opened: OpenProject,
  onScreen: () => boolean,
  show: Frame['showNotice'],
  looking: (work: Promise<void>) => void,
): NotFound => {
  let shown = false;
  const look = (): Promise<HeldFolder> =>
    heldProjectFolder(handles, {
      title: opened.title,
      method: snowflakeExtended.name,
      folder: opened.folderName,
    });
  const found = (): void => {
    if (!shown || !onScreen()) return;
    shown = false;
    show('missingFolder', undefined);
  };
  const retry = async (): Promise<void> => {
    const held = await look();
    if (held.kind !== 'connected' || !onScreen()) return;
    opened.reconnect(held.folder);
    found();
  };
  const notFound: NotFound = (projectsFolder, of) => {
    if (of !== opened || !onScreen()) return;
    shown = true;
    show(
      'missingFolder',
      renderMissingFolder({
        projectsFolder,
        folder: opened.folderName,
        retry: () => looking(retry()),
      }),
    );
  };
  opened.watchWrites({
    failed: () => {
      if (shown) return;
      void look()
        .then((held) => {
          if (held.kind === 'not-found') notFound(held.projectsFolder, opened);
        })
        .catch(() => undefined);
    },
    wroteAgain: found,
  });
  return notFound;
};

interface Frame {
  readonly placeHeading: (next: HTMLElement) => void;
  readonly showNotice: (notice: Notice, content: HTMLElement | undefined) => void;
  readonly clearProjectNotices: () => void;
  readonly remove: () => void;
}

const watchingForTheTake = (
  screen: ProjectScreen,
  opened: OpenProject,
  onScreen: () => boolean,
  forget: () => void,
  frame: Frame,
  reopen: () => Promise<void>,
): void => {
  void opened.taken.then(() => {
    if (!onScreen()) return;
    screen.drop();
    forget();
    frame.clearProjectNotices();
    const notice = renderOpenElsewhere({
      title: screen.title(),
      useItHere: () => {
        frame.showNotice('openElsewhere', undefined);
        void reopen();
      },
    });
    frame.showNotice('openElsewhere', notice.element);
    notice.focus();
  });
};

const frameAround = (
  main: HTMLElement,
  actions: HTMLElement,
  newVersion: NewVersion | undefined,
): Frame => {
  let heading: HTMLElement | undefined;
  const banner = renderBanner();
  main.before(banner.element);
  main.after(actions);
  if (newVersion !== undefined) banner.show('newVersion', renderNotification(newVersion));

  return {
    placeHeading: (next) => {
      if (heading === undefined) main.before(next);
      else heading.replaceWith(next);
      heading = next;
    },
    showNotice: (notice, content) => banner.show(notice, content),
    clearProjectNotices: () => {
      for (const notice of [
        'openElsewhere',
        'missingFolder',
        'notConnected',
        'changes',
        'leftOut',
      ] as const) {
        banner.show(notice, undefined);
      }
    },
    remove: () => {
      heading?.remove();
      banner.element.remove();
      actions.remove();
    },
  };
};

interface HelpSwitch {
  readonly actions: HTMLElement;
  readonly helpShown: () => boolean;
}

const switchingHelp = (
  preferences: Preferences,
  showHelp: (shown: boolean) => void,
): HelpSwitch => {
  const { actionsFolded, ...kept } = preferences.read();
  let { helpShown } = kept;
  const { element } = renderAppActions({
    helpShown,
    folded: actionsFolded,
    showHelp: (shown) => {
      helpShown = shown;
      preferences.save({ helpShown });
      showHelp(shown);
    },
    fold: (folded) => preferences.save({ actionsFolded: folded }),
  });
  return { actions: element, helpShown: () => helpShown };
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
  readonly folderNotices: () => Promise<FolderNotices>;
}

const copyLabels = Object.values(strings.changedFile.labels);

const connectingItsFolder = async (
  handles: FolderHandles,
  copy: TheBrowsersCopy,
  folder: ProjectsFolder,
  name: string,
): Promise<FolderNotices> => {
  const found = await copy.connect(folder, copyLabels);
  if (found === 'not-found') {
    const held = await heldProjectFolder(handles, {
      title: copy.opened.title,
      method: snowflakeExtended.name,
      folder: name,
    });
    return held.kind === 'not-found' ? { notFoundIn: folder.name } : {};
  }
  return { leftOut: renderOpenedFromTheFolder(copy.opened.title, name, found, []) };
};

const openWithoutTheFolder = async (
  store: ProjectStore,
  handles: FolderHandles,
  timer: Timer,
  name: string,
  notFound: NotFound,
): Promise<OpenedFromTheList | undefined> => {
  await store.show(name);
  const opening = await openTheStoredProject(store, handles, timer, notFound);
  if (opening === undefined) return undefined;
  return { opened: opening.opened, folderNotices: async () => opening.under };
};

const openFromTheList = async (
  store: ProjectStore,
  handles: FolderHandles,
  timer: Timer,
  folder: ProjectsFolder | undefined,
  name: string,
  notFound: NotFound,
): Promise<OpenedFromTheList | undefined> => {
  if (folder === undefined) return openWithoutTheFolder(store, handles, timer, name, notFound);
  const copy = await openTheBrowsersCopy(snowflakeExtended, store, name, undefined, timer);
  if (copy !== undefined) {
    return {
      opened: copy.opened,
      folderNotices: () => connectingItsFolder(handles, copy, folder, name),
    };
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
    folderNotices: async () => ({
      leftOut: renderOpenedFromTheFolder(opened.title, restored.folder, unopened, rehomed),
    }),
  };
};

export const startApp = async (root: ParentNode, startUp: StartUp = {}): Promise<StartedApp> => {
  const {
    newVersion,
    store = projectStore(),
    picker = window,
    handles = folderHandles(),
    timer = realTimer,
    preferences = localStoragePreferences(),
  } = startUp;

  const main = root.querySelector<HTMLElement>('main');
  if (main === null) throw new Error('the page has no <main>');

  const help = switchingHelp(preferences, (shown) => app?.showHelp(shown));
  const frame = frameAround(main, help.actions, newVersion);
  const show = fadingAfterTheFirst();

  const keys = new AbortController();
  document.addEventListener('keydown', (event) => app?.keys(event), { signal: keys.signal });

  let app: ProjectScreen | undefined;
  let notFound: NotFound = () => undefined;
  let connecting = Promise.resolve();

  const showTheProject = async (
    opened: OpenProject,
    entered = false,
  ): Promise<ProjectScreen | undefined> => {
    let leaving = false;
    let screen: ProjectScreen | undefined;
    await show(async () => {
      const changedFiles = renderChangedFiles();
      frame.showNotice('changes', changedFiles.element);
      screen = renderProject(main, opened, {
        timer,
        enterTheCurrentPiece: entered,
        showHeading: frame.placeHeading,
        showChanges: changedFiles.show,
        leave: () => {
          if (leaving) return;
          leaving = true;
          // shortcut: going back that fails leaves the project on screen without a word; upgrade when the app has words for a browser store that can't be read.
          void goBackToYourProjects(opened).catch(() => {
            leaving = false;
          });
        },
      });
      screen.showHelp(help.helpShown());
      app = screen;
      notFound = watchingForTheFolder(
        handles,
        opened,
        () => app === screen,
        frame.showNotice,
        (work) => {
          connecting = work;
        },
      );
      watchingForTheTake(
        screen,
        opened,
        () => app === screen,
        () => {
          app = undefined;
        },
        frame,
        () => openWhatTheWindowShowed(true),
      );
      await screen.drawn;
    });
    return screen;
  };

  const showTheFolderNoticesOn = async (
    screen: ProjectScreen | undefined,
    { opened, folderNotices }: OpenedFromTheList,
  ): Promise<void> => {
    const { notConnected, leftOut, notFoundIn } = await folderNotices();
    if (app !== screen) return;
    frame.showNotice('notConnected', notConnected);
    frame.showNotice('leftOut', leftOut);
    if (notFoundIn !== undefined) notFound(notFoundIn, opened);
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
        const found = await openFromTheList(store, handles, timer, folder, name, (where, of) =>
          notFound(where, of),
        );
        if (found === undefined) return false;
        const shown = showTheProject(found.opened);
        connecting = shown.then(
          (screen) => showTheFolderNoticesOn(screen, found),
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
      frame.clearProjectNotices();
      main.replaceChildren(screen.element);
    });
  };

  const goBackToYourProjects = async (opened: OpenProject): Promise<void> => {
    const kept = await theProjectsFolderKept();
    await opened.leave();
    await store.close().catch(() => undefined);
    await showYourProjects(kept);
  };

  const openWhatTheWindowShowed = async (entered = false): Promise<void> => {
    const opening = await openTheStoredProject(store, handles, timer, (where, of) =>
      notFound(where, of),
    );
    if (opening === undefined) {
      await showYourProjects(await theProjectsFolderKept());
      return;
    }
    const screen = await showTheProject(opening.opened, entered);
    await showTheFolderNoticesOn(screen, {
      opened: opening.opened,
      folderNotices: async () => opening.under,
    });
  };

  frame.placeHeading(yourProjectsIn({ kind: 'missing' }).heading);
  await openWhatTheWindowShowed();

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
