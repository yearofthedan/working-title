export const thePageHolds = (): readonly string[] =>
  [...document.body.children].map((child) => child.tagName.toLowerCase());
