export const thePageHolds = (): readonly string[] =>
  [...document.body.children].map(
    (child) => child.getAttribute('role') ?? child.tagName.toLowerCase(),
  );
