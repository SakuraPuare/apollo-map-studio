import { createContext, use } from 'react';
import type { ActorRefFrom } from 'xstate';
import type { editorMachine } from '@/core/fsm/editorMachine';

type EditorActorRef = ActorRefFrom<typeof editorMachine>;

const EditorContext = createContext<EditorActorRef | null>(null);

export function EditorProvider({
  actorRef,
  children,
}: {
  actorRef: EditorActorRef;
  children: React.ReactNode;
}) {
  return <EditorContext.Provider value={actorRef}>{children}</EditorContext.Provider>;
}

/** Reads the editor actor when rendered under EditorProvider; `null` otherwise. */
export function useOptionalEditorActor(): EditorActorRef | null {
  return use(EditorContext);
}

export function useEditorActor(): EditorActorRef {
  const actorRef = useOptionalEditorActor();
  if (!actorRef) {
    throw new Error('useEditorActor must be used within EditorProvider');
  }
  return actorRef;
}
