import { renderHeading, type Heading } from './heading.dom';

export const mountTheHeading = (): Heading => {
  const heading = renderHeading();
  document.body.replaceChildren(heading.element);
  return heading;
};
