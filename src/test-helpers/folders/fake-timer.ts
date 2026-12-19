export interface FakeTimer {
  now(): number;
  after(ms: number, run: () => void): () => void;
  advance(ms: number): void;
  fire(): boolean;
}

export const aFakeTimer = (): FakeTimer => {
  let at = 0;
  let made = 0;
  const armed = new Map<number, { readonly at: number; readonly run: () => void }>();

  const dueBy = (until: number) =>
    [...armed]
      .filter(([, one]) => one.at <= until)
      .sort(([, one], [, other]) => one.at - other.at)
      .at(0);

  const runDue = (
    due: readonly [number, { readonly at: number; readonly run: () => void }],
  ): void => {
    armed.delete(due[0]);
    at = Math.max(at, due[1].at);
    due[1].run();
  };

  return {
    now: () => at,
    after: (ms, run) => {
      const id = (made += 1);
      armed.set(id, { at: at + ms, run });
      return () => armed.delete(id);
    },
    fire: () => {
      const due = dueBy(Number.POSITIVE_INFINITY);
      if (due === undefined) return false;
      runDue(due);
      return true;
    },
    advance: (ms) => {
      const until = at + ms;
      for (let due = dueBy(until); due !== undefined; due = dueBy(until)) runDue(due);
      at = until;
    },
  };
};
