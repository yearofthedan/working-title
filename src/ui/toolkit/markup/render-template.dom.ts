import { render } from './lit';

export const rootOf = <T extends Element>(result: unknown, Constructor: new () => T): T => {
  const fragment = document.createDocumentFragment();
  render(result, fragment);
  const root = fragment.firstElementChild;
  if (root instanceof Constructor) return root;
  throw new Error(
    `${Constructor.name} expected the template's root, which was ${root?.nodeName ?? 'nothing'}`,
  );
};
