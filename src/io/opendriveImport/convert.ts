import { parseOpenDrive } from '@/io/opendrive/parse';
import { convertOpenDriveToApolloEntities } from '@/io/opendrive/toApollo';
import type { OpenDriveImportResult } from './protocol';

/**
 * Parse OpenDRIVE XML and convert it to Apollo map entities. Runs inside the
 * import worker in the browser and inline when no Worker runtime is available.
 */
export function convertOpenDriveText(text: string, projString?: string): OpenDriveImportResult {
  const document = parseOpenDrive(text);
  const conversion = convertOpenDriveToApolloEntities(document, { projString });
  return {
    document,
    entities: conversion.entities,
    bounds: conversion.bounds,
    projString: conversion.projString,
    diagnostics: conversion.diagnostics,
  };
}
