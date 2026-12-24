import type { ChangedPiece } from '../../../../application/project';
import { html } from '../../../markup/lit';
import { rootOf } from '../../../markup/render-template.dom';
import { strings } from '../../../strings/strings';

export type ChangedFileChoice = 'mine' | 'file';

export interface ChangedFileHooks {
  readonly choose: (choice: ChangedFileChoice) => Promise<string | undefined>;
  readonly afterChoosing: () => void;
}

export interface ChangedFile {
  readonly element: HTMLElement;
  show(change: ChangedPiece): void;
}

export const renderChangedFile = (hooks: ChangedFileHooks): ChangedFile => {
  const element = rootOf(
    html`<div class="changed-file">
      <h3 id="changed-file">${strings.changedFile.inYourFolder}</h3>
      <div class="changed-file-text" role="group" aria-labelledby="changed-file" tabindex="0"></div>
      <div class="changed-file-actions"></div>
      <p role="status"></p>
    </div>`,
    HTMLDivElement,
  );
  const text = element.querySelector('.changed-file-text')!;
  const actions = element.querySelector('.changed-file-actions')!;
  const message = element.querySelector('p')!;

  const say = (said: string, urgent: boolean): void => {
    message.setAttribute('role', urgent ? 'alert' : 'status');
    message.textContent = said;
  };

  const aButton = (label: string, which: ChangedFileChoice): HTMLButtonElement => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => void chosen(which));
    return button;
  };

  const chosen = async (which: ChangedFileChoice): Promise<void> => {
    let saved: string | undefined;
    let failed = false;
    try {
      saved = await hooks.choose(which);
    } catch {
      failed = true;
    }
    if (failed) {
      say(strings.changedFile.couldNotSave, true);
      return;
    }
    if (saved === undefined) {
      actions.querySelector('button')?.focus();
      return;
    }
    say(strings.changedFile.savedAs(saved), false);
    actions.replaceChildren();
    hooks.afterChoosing();
  };

  return {
    element,

    show: (change) => {
      text.textContent = change.text;
      actions.replaceChildren(
        aButton(strings.changedFile.keepMine, 'mine'),
        ...(change.usable ? [aButton(strings.changedFile.useTheFiles, 'file')] : []),
      );
      say(change.usable ? '' : strings.changedFile.cannotUse, false);
    },
  };
};
