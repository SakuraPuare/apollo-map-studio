/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_REACT_SCAN?: string;
  readonly VITE_WHY_DID_YOU_RENDER?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
