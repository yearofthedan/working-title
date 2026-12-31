import { root } from '../../../test-helpers/staging';
import { renderFacetLabel, type FacetLabel } from './facet-label.dom';

const theName = 'Page';
const theGuidance = 'Say it in a page.';

export interface MountedFacetLabel extends Pick<FacetLabel, 'show' | 'settle'> {
  describe(described: boolean): void;
  easeTo(shown: boolean): void;
}

const mounted = (guidance?: string): MountedFacetLabel => {
  const fieldId = 'the-field';
  const facetLabel = renderFacetLabel({ fieldId, label: theName, guidance });
  const field = document.createElement('textarea');
  field.id = fieldId;
  root('main').append(facetLabel.element, field);
  return {
    show: (shown) => facetLabel.show(shown),
    settle: () => facetLabel.settle(),
    describe: (described) => facetLabel.describe(field, described),
    easeTo: (shown) => {
      const ease = facetLabel.easing();
      facetLabel.show(shown);
      ease();
    },
  };
};

export const mountTheFacetLabel = (): MountedFacetLabel => mounted(theGuidance);

export const mountAFacetLabelWithoutGuidance = (): MountedFacetLabel => mounted();
