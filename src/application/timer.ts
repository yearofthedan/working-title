export interface Timer {
  now(): number;
  after(ms: number, run: () => void): () => void;
}

const atTheLatest = 2000;

export const inTime = async <Value>(
  timer: Timer,
  work: Promise<Value>,
): Promise<Value | undefined> => {
  const late = Promise.withResolvers<undefined>();
  const cancel = timer.after(atTheLatest, () => late.resolve(undefined));
  try {
    return await Promise.race([work, late.promise]);
  } finally {
    cancel();
  }
};

export const realTimer: Timer = {
  now: () => performance.now(),
  after: (ms, run) => {
    const id = setTimeout(run, ms);
    return () => clearTimeout(id);
  },
};
