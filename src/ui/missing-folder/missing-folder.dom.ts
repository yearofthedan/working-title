import { html } from '../markup/lit';
import { rootOf } from '../markup/render-template.dom';
import { strings } from '../strings/strings';

export interface MissingFolder {
  readonly projectsFolder: string;
  readonly folder: string;
  readonly retry: () => void;
}

export const renderMissingFolder = ({
  projectsFolder,
  folder,
  retry,
}: MissingFolder): HTMLElement => {
  const { name, notice, retry: again } = strings.missingFolder;
  const element = rootOf(
    html`<p role="status" aria-label=${name}>
      ${notice(projectsFolder, folder)} <button type="button">${again}</button>
    </p>`,
    HTMLParagraphElement,
  );
  element.querySelector('button')!.addEventListener('click', () => retry());
  return element;
};
