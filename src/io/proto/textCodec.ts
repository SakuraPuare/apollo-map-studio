import { getGraphType, getMapType } from './loader';
import { decodeMessage, type DecodeMessageDiagnostics } from './textCodec/decoder';
import { encodeMessage } from './textCodec/encoder';

const MAX_LISTED_FIELDS = 6;

function formatFieldList(fields: readonly string[]): string {
  const unique = Array.from(new Set(fields));
  const listed = unique.slice(0, MAX_LISTED_FIELDS).join(', ');
  const remaining = unique.length - MAX_LISTED_FIELDS;
  const suffix = remaining > 0 ? `, +${remaining} more` : '';
  return `${listed}${suffix}`;
}

/**
 * Reject text that parsed successfully only because every field was skipped
 * (routing Graph / Landmark / routing response files, or garbage). Apollo's
 * text decoder silently ignores unknown fields, which previously imported such
 * files as an empty Map and replaced the user's current map.
 */
function assertDecodedMap(diagnostics: DecodeMessageDiagnostics): void {
  const { knownFields, unknownFields, headerKnownFields, headerUnknownFields } = diagnostics;
  if (knownFields.length === 0) {
    if (unknownFields.length > 0) {
      const plural = new Set(unknownFields).size === 1 ? 'field' : 'fields';
      throw new Error(
        `Not an Apollo HD Map text proto: unknown top-level ${plural} (${formatFieldList(unknownFields)}). ` +
          'Expected an apollo.hdmap.Map (header, lane, road, ...); routing Graph, Landmark and routing-request files are not maps.',
      );
    }
    throw new Error('Not an Apollo HD Map text proto: the file contains no fields.');
  }
  const headerOnly = knownFields.every((field) => field === 'header');
  if (headerOnly && headerKnownFields.length === 0 && headerUnknownFields.length > 0) {
    throw new Error(
      `Not an Apollo HD Map text proto: header has no Apollo Map header fields (unknown: ${formatFieldList(headerUnknownFields)}).`,
    );
  }
}

export async function decodeMapText(text: string): Promise<Record<string, unknown>> {
  const Map = await getMapType();
  const diagnostics: DecodeMessageDiagnostics = {
    knownFields: [],
    unknownFields: [],
    headerKnownFields: [],
    headerUnknownFields: [],
  };
  const decoded = decodeMessage(Map, text, diagnostics);
  assertDecodedMap(diagnostics);
  return decoded;
}

export async function encodeMapText(obj: Record<string, unknown>): Promise<string> {
  const Map = await getMapType();
  return encodeMessage(Map, obj);
}

/**
 * Encode an `apollo.routing.Graph` object as text proto (`routing_map.txt`).
 * Accepts the object shape produced by `buildRoutingGraph`.
 */
export async function encodeRoutingGraphText(graph: unknown): Promise<string> {
  const Graph = await getGraphType();
  return encodeMessage(Graph, graph);
}
