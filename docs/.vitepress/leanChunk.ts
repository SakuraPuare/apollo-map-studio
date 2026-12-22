export interface LeanChunkCandidate {
  type: string;
  isEntry?: boolean;
  facadeModuleId?: string | null;
  fileName: string;
}

export function shouldEmitVitePressLeanChunk(chunk: LeanChunkCandidate): boolean {
  return (
    chunk.type === 'chunk' &&
    chunk.isEntry === true &&
    Boolean(chunk.facadeModuleId?.endsWith('.md')) &&
    chunk.fileName.startsWith('assets/') &&
    chunk.fileName.endsWith('.js') &&
    !chunk.fileName.endsWith('.lean.js')
  );
}
