import type { FacetView, PieceView } from '../../../application/project/project';

export const fieldsFor = (piece: PieceView): readonly FacetView[] => [
  ...piece.facets,
  ...piece.longFacets,
];
