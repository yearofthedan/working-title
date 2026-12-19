export interface FakeTimer {
  now(): number;
  after(ms: number, run: () => void): () => void;
  advance(ms: number): void;
}

export const aFakeTimer = (): FakeTimer => {
  let at = 0;
  let made = 0;
  const armed = new Map<number, { readonly at: number; readonly run: () => void }>();
  return {
    now: () => at,
    after: (ms, run) => {
      const id = (made += 1);
      armed.set(id, { at: at + ms, run });
      return () => armed.delete(id);
    },
    advance: (ms) => {
      const until = at + ms;
      for (;;) {
        const due = [...armed]
          .filter(([, one]) => one.at <= until)
          .sort(([, one], [, other]) => one.at - other.at)[0];
        if (due === undefined) break;
        armed.delete(due[0]);
        at = due[1].at;
        due[1].run();
      }
      at = until;
    },
  };
};
