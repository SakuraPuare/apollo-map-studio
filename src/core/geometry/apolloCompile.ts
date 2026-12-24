/**
 * Apollo entity geometry facade.
 *
 * Public imports stay on `@/core/geometry/apolloCompile`; implementation
 * lives in focused modules under `apolloCompile/`.
 */
export { pointsToCurve } from './apolloCompile/conversions';
export { offsetPolylineDeg } from './apolloCompile/offsetPolyline';
export {
  apolloEntityCoords,
  deleteApolloVertex,
  getApolloEditPoints,
  isApolloAreaEntity,
  isApolloPolygonEditPoints,
  moveApolloEntity,
  setAllApolloEditPoints,
  setApolloEditPoint,
} from './apolloCompile/editPoints';
export {
  createApolloEntities,
  createApolloEntity,
  type CreateApolloEntityOptions,
} from './apolloCompile/factory';
export { inferLaneTurn } from './apolloCompile/laneTurn';
export { compileApolloFeatures, hasApolloFeatureRenderer } from './apolloCompile/features';
export { DEFAULT_COLD_FEATURE_STYLE, type ColdFeatureStyle } from './apolloCompile/featureStyle';
