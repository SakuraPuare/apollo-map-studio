/**
 * Compatibility facade for the Apollo map import/export controller.
 *
 * Store, dialog and task-progress orchestration lives in `@/application/mapIO`
 * so `io/` stays free of store/UI dependencies. Existing callers and tests keep
 * importing this module unchanged.
 */
export {
  createMapIO,
  pickAndImportApollo,
  importFile,
  isSupportedImportFileName,
  exportApolloBin,
  exportApolloText,
  exportApolloRoutingText,
  exportApolloSimBin,
  exportApolloRoutingBin,
} from '@/application/mapIO';
export type { MapIO, MapIODeps, OpenDriveImportPort } from '@/application/mapIO';
