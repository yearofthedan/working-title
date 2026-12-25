import { renderHeading, type Heading } from './heading.dom';

export const mountTheHeading = (leave: () => void = () => undefined): Heading => {
  const heading = renderHeading(leave);
  document.body.replaceChildren(heading.element);
  return heading;
};
