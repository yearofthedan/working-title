import type { ChangedPiece } from '../../../../application/project/project';
import { renderChangedFile, type ChangedFile, type ChangedFileChoice } from './changed-file.dom';

export const aChangedFile: ChangedPiece = {
  id: 'beat-2',
  name: 'Beat 2',
  text: '---\nid: "id-2"\ndefinition: "beat"\nparent: "id-1"\norder: 1\n---\n## One-sentence summary\n<b>Maren burns the log</b>\n## Paragraph\n## Page\n',
  usable: true,
};

export interface ChangedFileHooks {
  readonly choose?: (choice: ChangedFileChoice) => Promise<string | undefined>;
  readonly afterChoosing?: () => void;
}

export const mountTheChangedFile = (
  change: ChangedPiece = aChangedFile,
  hooks: ChangedFileHooks = {},
): ChangedFile => {
  const block = renderChangedFile({
    choose: hooks.choose ?? (() => Promise.resolve(undefined)),
    afterChoosing: hooks.afterChoosing ?? (() => undefined),
  });
  document.body.replaceChildren(block.element);
  block.show(change);
  return block;
};
