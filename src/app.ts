import { fileSystemFolders, type DirectoryPicker } from './adapters/file-system-folders';
import { projectStore } from './adapters/local-storage-project-store';
import type { Timer } from './application/folder-writer';
import { openProject, startProject, type OpenProject } from './application/project';
import { folderChooser } from './application/projects-folder';
import { realTimer } from './application/timer';
import { snowflakeExtended } from './methods/snowflake-extended';
import type { ProjectStore } from './ports/project-store';
import { renderNotification, type NewVersion } from './ui/notification/notification.dom';
import { renderProject, type ProjectScreen } from './ui/project/project.dom';
import { renderYourProjects } from './ui/your-projects/your-projects.dom';

export interface StartUp {
  readonly newVersion?: NewVersion;
  readonly store?: ProjectStore;
  readonly picker?: DirectoryPicker;
  readonly timer?: Timer;
}

export interface StartedApp {
  stop(): void;
  settled(): Promise<void>;
}

export const startApp = async (root: ParentNode, startUp: StartUp = {}): Promise<StartedApp> => {
  const { newVersion, store = projectStore(), picker = window, timer = realTimer } = startUp;

  const main = root.querySelector<HTMLElement>('main');
  if (main === null) throw new Error('the page has no <main>');

  const notification = newVersion === undefined ? undefined : renderNotification(newVersion);

  let heading: HTMLElement | undefined;
  const placeHeading = (next: HTMLElement): void => {
    if (heading === undefined) {
      main.before(next);
      if (notification !== undefined) next.after(notification);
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
    chooser: folderChooser(fileSystemFolders(snowflakeExtended, picker)),
    showingYourProjects: (draw) => show(draw),
    start: async (title, folder) => {
      const opened = await startProject(snowflakeExtended, store, title, folder, undefined, timer);
      await showTheProject(opened, true);
    },
  });

  placeHeading(screen.heading);

  const showTheFirstScreen = (): Promise<void> =>
    show(() => {
      main.replaceChildren(screen.element);
    });

  if ((await store.load()) === undefined) await showTheFirstScreen();
  else
    await showTheProject(await openProject(snowflakeExtended, store, undefined, undefined, timer));

  return {
    settled: () => app?.settled() ?? Promise.resolve(),
    stop: () => {
      keys.abort();
      app?.stop();
      heading?.remove();
      notification?.remove();
    },
  };
};
