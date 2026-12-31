import { helpIcon } from '../../../toolkit/icons/help.dom';
import { html, nothing } from '../../../toolkit/markup/lit';
import { rootOf } from '../../../toolkit/markup/render-template.dom';
import './facet-label.css';

interface LabelledField {
  readonly fieldId: string;
  readonly label: string;
  readonly guidance?: string | undefined;
}

export interface FacetLabel {
  readonly element: HTMLElement;
  describe(field: HTMLElement, described: boolean): void;
  show(shown: boolean): void;
  settle(): void;
  easing(): () => void;
}

const flat: Keyframe = { height: '0px', marginBlock: '0px', paddingBlock: '0px', opacity: '0' };

const shapeOf = (line: HTMLElement): Keyframe => {
  if (line.hidden) return flat;
  const { height, marginBlock, paddingBlock, opacity } = getComputedStyle(line);
  return { height, marginBlock, paddingBlock, opacity };
};

const timingOf = (line: HTMLElement): KeyframeAnimationOptions => {
  const { transitionDuration, transitionTimingFunction } = getComputedStyle(line);
  return {
    duration: Number.parseFloat(transitionDuration) * 1000,
    easing: transitionTimingFunction,
  };
};

const lineShownIn = (line: HTMLElement): Pick<FacetLabel, 'show' | 'settle' | 'easing'> => {
  let shown = !line.hidden;
  let running: Animation | undefined;

  const settle = (): void => {
    running?.cancel();
    running = undefined;
    line.hidden = !shown;
  };

  const easeFrom = (from: Keyframe): void => {
    settle();
    const to = shapeOf(line);
    line.hidden = false;
    const timing = timingOf(line);
    if (from.height === to.height || timing.duration === 0) {
      settle();
      return;
    }
    const animation = line.animate([from, to], timing);
    running = animation;
    animation.finished.then(
      () => {
        if (running === animation) settle();
      },
      () => undefined,
    );
  };

  return {
    show: (next) => {
      if (next === shown) return;
      shown = next;
      settle();
    },
    settle,
    easing: () => {
      const before = { shown, running, shape: shapeOf(line) };
      return () => {
        if (before.shown !== shown || before.running !== running) easeFrom(before.shape);
      };
    },
  };
};

const nothingToShow: Omit<FacetLabel, 'element'> = {
  describe: () => undefined,
  show: () => undefined,
  settle: () => undefined,
  easing: () => () => undefined,
};

export const renderFacetLabel = ({ fieldId, label, guidance }: LabelledField): FacetLabel => {
  const element = rootOf(
    html`<div class="name-line">
      <label for=${fieldId}>${label}</label>
      ${
        guidance === undefined
          ? nothing
          : html`<p class="help" id="${fieldId}-help" hidden>${helpIcon()}${guidance}</p>`
      }
    </div>`,
    HTMLDivElement,
  );
  const line = element.querySelector<HTMLElement>('.help');
  if (line === null) return { ...nothingToShow, element };

  return {
    ...lineShownIn(line),
    element,
    describe: (field, described) => {
      if (described) field.setAttribute('aria-describedby', line.id);
      else field.removeAttribute('aria-describedby');
    },
  };
};
