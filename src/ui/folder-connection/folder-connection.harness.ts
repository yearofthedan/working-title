import { renderFolderConnection, type FolderConnection } from './folder-connection.dom';

export const mountTheFolderConnection = (connection: FolderConnection): HTMLElement => {
  const element = renderFolderConnection(connection);
  document.body.replaceChildren(element);
  return element;
};
