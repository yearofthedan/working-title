export interface DrivenTimer {
  readonly timer: {
    now: () => number;
    after: (ms: number, run: () => void) => () => void;
  };
  fire(): boolean;
}

export const aDrivenTimer = (): DrivenTimer => {
  let at = 0;
  let made = 0;
  const armed = new Map<number, { readonly at: number; readonly run: () => void }>();
  return {
    timer: {
      now: () => at,
      after: (ms, run) => {
        const id = (made += 1);
        armed.set(id, { at: at + ms, run });
        return () => armed.delete(id);
      },
    },
    fire: () => {
      const due = [...armed].sort(([, one], [, other]) => one.at - other.at)[0];
      if (due === undefined) return false;
      armed.delete(due[0]);
      at = Math.max(at, due[1].at);
      due[1].run();
      return true;
    },
  };
};
