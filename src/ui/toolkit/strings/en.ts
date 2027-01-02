export const en = {
  yourProjects: {
    appTitle: 'working-title',
    yourProjectsTitle: 'Your projects',
  },

  notification: {
    newVersionIsReady: 'A new version is ready.',
    reload: 'Reload',
    dismiss: 'Dismiss',
  },

  folderConnection: {
    notConnected: (title: string) =>
      `${title}’s folder isn’t connected. Your changes are kept in this browser until you reconnect it.`,
    reconnect: 'Reconnect…',
    browserWillAsk:
      'Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.',
    refused: (title: string) =>
      `Editing ${title}’s folder wasn’t allowed, so your changes are kept in this browser. Close the app and open it again to reconnect.`,
  },

  appActions: {
    actions: 'Actions',
    foldAway: 'Fold away',
    open: 'Open',
    hideHelp: 'Hide help',
    showHelp: 'Show help',
  },

  project: {
    untitledTitle: 'Untitled project',
    yourProjects: 'Your projects',
    holds: '›',
    whereYouAre: 'Where you are',
  },

  projectsFolder: {
    heading: 'Choose where to keep your projects',
    chooseAFolder: 'Choose a folder…',
    whatWorkingTitleIs:
      'working-title is for planning a story and writing it, one piece at a time. Each story is a project.',
    whereProjectsAreKept:
      'Your projects are kept in a folder on your computer. Choose or make a folder for them, such as Documents › Writing. If you’ve used working-title before, choose the folder you used then.',
    chromeWillAsk: 'Chrome will ask you to allow editing files in that folder.',
    ownFolder: (title: string) =>
      `“${title}” is a project's own folder, so it can't hold other projects. Choose the folder it sits in instead.`,
    couldNotOpenTheFolder: 'Couldn’t open that folder. Try another one.',
    noFolders: {
      heading: "This browser can't keep your projects in a folder",
      whereToOpen: 'Open working-title in Chrome or Edge on a computer.',
    },
  },

  projectsConnection: {
    name: 'Your projects folder',
    notConnected: (folder: string) =>
      `${folder} isn’t connected, so only the projects kept in this browser are listed.`,
    couldNotOpen: (folder: string) =>
      `Couldn’t open ${folder}. Only the projects kept in this browser are listed.`,
    noFolder: 'No projects folder. Only the projects kept in this browser are listed.',
    reconnect: 'Reconnect…',
    browserWillAsk:
      'Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.',
    refused: (folder: string) =>
      `Editing ${folder} wasn’t allowed, so only the projects kept in this browser are listed. Close the app and open it again to reconnect.`,
  },

  projectList: {
    inFolder: (folder: string) => `In ${folder}`,
    inThisBrowser: 'In this browser',
    none: 'No projects yet.',
    startAProject: 'Start a project',
    path: (projectsFolder: string, folder: string) => `${projectsFolder} › ${folder}`,
    couldNotOpen: (title: string) =>
      `Couldn’t open ${title}. Check that its folder is still in this one.`,
  },

  openedFromTheFolder: {
    leftOut: (title: string, paths: readonly string[]) =>
      paths.length === 1
        ? `Couldn’t open 1 file in ${title}’s folder: ${paths[0]}. It’s left as it is.`
        : `Couldn’t open ${paths.length} files in ${title}’s folder: ${paths.join(', ')}. They’re left as they are.`,
    rehomed: (name: string, children: number, child: string, lost: string) =>
      `${name} holds ${children} ${child.toLowerCase()} whose ${lost.toLowerCase()}’s file wasn’t in the folder.`,
    dismiss: 'Dismiss',
  },

  startAProject: {
    title: 'Title',
    willMakeAFolder: {
      before: 'A folder named ',
      after: (folder: string) => ` will be made in ${folder}.`,
    },
    madeAFolder: {
      before: 'A folder named ',
      after: (folder: string) => ` was made in ${folder}.`,
    },
    start: 'Start project',
    cancel: 'Cancel',
    couldNotMakeTheFolder: 'Couldn’t make the project’s folder. Try again.',
    couldNotOpenTheProject:
      'The project’s folder was made, but the project couldn’t be opened. Try again.',
  },

  card: {
    openBeside: 'Open beside',
    addA: (label: string) => `Add a ${label.toLowerCase()}`,
    keyHints: {
      write: { keys: ['Enter'], after: ' to write · ' },
      nextRow: { keys: ['Tab'], after: ' for the next row · ' },
      along: { keys: ['←', '→'], after: ' along the row · ' },
      level: { keys: ['↑', '↓'], after: ' a level' },
    },
  },

  graph: {
    storyOverview: 'Story overview',
    namedUnder: (named: string, under: string) => `${named} under ${under}`,
  },

  panel: {
    close: 'Close',
  },

  missingFolder: {
    notice: (projectsFolder: string, folder: string) =>
      `Couldn’t find this project’s folder. Put it back in ${projectsFolder} as “${folder}”.`,
    retry: 'Retry',
  },

  openElsewhere: {
    notice: (title: string) => `${title} is open in another window.`,
    useItHere: 'Use it here',
  },

  changedFile: {
    several: (count: number) => `${count} files in your folder have changed.`,
    heading: (piece: string) => `${piece}’s file in your folder has changed.`,
    compare: 'Compare',
    inYourFolder: 'In your folder',
    keepMine: 'Keep mine',
    useTheFiles: 'Use the file’s',
    cannotUse: 'This file’s layout can’t be used. Copy what you need into the piece.',
    savedAs: (name: string) => `The other version is saved as “${name}”.`,
    failed: {
      mine: 'Failed when keeping your version.',
      file: 'Failed when keeping the file’s version.',
    },
    labels: {
      fromTheFolder: 'from the folder',
      fromWorkingTitle: 'from working-title',
    },
  },
};
