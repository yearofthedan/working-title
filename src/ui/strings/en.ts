export const en = {
  yourProjects: {
    appTitle: 'working-title',
    yourProjectsTitle: 'Your projects',
  },

  notification: {
    newVersionIsReady: 'A new version is ready.',
    reload: 'Reload',
  },

  folderConnection: {
    name: 'Your folder',
    notConnected: (title: string) =>
      `${title}’s folder isn’t connected. Your changes are kept in this browser until you reconnect it.`,
    reconnect: 'Reconnect…',
    browserWillAsk:
      'Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.',
    refused: (title: string) =>
      `You didn’t allow working-title to edit ${title}’s folder, so your changes are kept in this browser. Close working-title and open it again to reconnect.`,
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
    chromeWillAsk: 'Chrome will ask you to let working-title edit files in that folder.',
    ownFolder: (title: string) =>
      `“${title}” is a project's own folder, so it can't hold other projects. Choose the folder it sits in instead.`,
    couldNotOpenTheFolder: "working-title couldn't open that folder. Try another one.",
    noFolderPicker:
      "This browser can't keep your projects in a folder. Open working-title in Chrome or Edge on a computer.",
  },

  projectsConnection: {
    name: 'Your projects folder',
    notConnected: (folder: string) =>
      `${folder} isn’t connected, so only the projects kept in this browser are listed.`,
    couldNotOpen: (folder: string) =>
      `working-title couldn’t open ${folder}, so only the projects kept in this browser are listed.`,
    noFolder:
      'working-title has no projects folder, so only the projects kept in this browser are listed.',
    reconnect: 'Reconnect…',
    browserWillAsk:
      'Your browser will ask. If it offers to allow this on every visit, choose that so you aren’t asked again.',
    refused: (folder: string) =>
      `You didn’t allow working-title to edit ${folder}, so only the projects kept in this browser are listed. Close working-title and open it again to reconnect.`,
  },

  projectList: {
    inFolder: (folder: string) => `In ${folder}`,
    inThisBrowser: 'In this browser',
    none: 'No projects yet.',
    startAProject: 'Start a project',
    couldNotOpen: (title: string) =>
      `working-title couldn’t open ${title}. Check that its folder is still in this one.`,
  },

  openedFromTheFolder: {
    name: 'Opened from your folder',
    leftOut: (title: string, paths: readonly string[]) =>
      paths.length === 1
        ? `working-title couldn’t open 1 file in ${title}’s folder: ${paths[0]}. It’s left as it is.`
        : `working-title couldn’t open ${paths.length} files in ${title}’s folder: ${paths.join(', ')}. They’re left as they are.`,
    rehomed: (name: string, children: number, child: string, lost: string) =>
      `${name} holds ${children} ${child.toLowerCase()} whose ${lost.toLowerCase()}’s file wasn’t in the folder.`,
  },

  startAProject: {
    title: 'Title',
    willMakeAFolder: {
      before: 'working-title will make a folder named ',
      after: (folder: string) => ` in ${folder}.`,
    },
    madeAFolder: {
      before: 'working-title made a folder named ',
      after: (folder: string) => ` in ${folder}.`,
    },
    start: 'Start project',
    cancel: 'Cancel',
    couldNotMakeTheFolder: "working-title couldn't make the project's folder. Try again.",
    couldNotOpenTheProject:
      "working-title made the project's folder but couldn't open the project. Try again.",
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
    namedUnder: (named: string, under: string) => `${named} under ${under}`,
  },

  panel: {
    close: 'Close',
  },

  changedFile: {
    heading: (piece: string) => `${piece}’s file in your folder has changed.`,
    compare: 'Compare',
    inYourFolder: 'In your folder',
    keepMine: 'Keep mine',
    useTheFiles: 'Use the file’s',
    cannotUse:
      'working-title can’t use this file as it’s laid out. Copy what you need into the piece.',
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
