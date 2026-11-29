import type { ProjectsFolder } from '../../../../application/project';

export const thePauseBeforeReading = 250;

export interface TheNameReads {
  readTheName(): Promise<void>;
  readAfterThePause(): void;
  readAtOnce(): Promise<void>;
}

export const theNameReads = (
  folder: ProjectsFolder,
  typed: () => string,
  stillWanted: () => boolean,
  show: (name: string | undefined) => void,
): TheNameReads => {
  let scheduled: NodeJS.Timeout | undefined;
  let reading: Promise<void> | undefined;

  const readTheName = (): Promise<void> => {
    const text = typed();
    const landing = (reading ?? Promise.resolve()).then(async () => {
      if (typed() !== text) return;
      const name = await folder.freeNameFor(text).catch(() => undefined);
      if (stillWanted() && typed() === text) show(name);
    });
    reading = landing;
    void landing.then(() => {
      if (reading === landing) reading = undefined;
    });
    return landing;
  };

  return {
    readTheName,
    readAfterThePause: () => {
      clearTimeout(scheduled);
      scheduled = setTimeout(() => {
        scheduled = undefined;
        void readTheName();
      }, thePauseBeforeReading);
    },
    readAtOnce: () => {
      if (scheduled === undefined) return reading ?? Promise.resolve();
      clearTimeout(scheduled);
      scheduled = undefined;
      return readTheName();
    },
  };
};
