import { renderChangedFiles, type ChangedFiles } from './changed-files.dom';

export const mountTheChangedFiles = (): ChangedFiles => {
  const notice = renderChangedFiles();
  document.body.replaceChildren(notice.element);
  return notice;
};
