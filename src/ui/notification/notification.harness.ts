import { renderNotification, type NewVersion } from './notification.dom';

export const mountTheNotification = (newVersion: NewVersion): HTMLElement => {
  const element = renderNotification(newVersion);
  document.body.replaceChildren(element);
  return element;
};
