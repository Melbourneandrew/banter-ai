export interface TranscriptTurn {
  readonly id: string;
  readonly text: string;
}

interface ConversationState {
  readonly phase: 'initial' | 'running' | 'finished';
  readonly history: readonly TranscriptTurn[];
  readonly error: string;
}

export const initialConversation: ConversationState = { phase: 'initial', history: [], error: '' };

type ConversationEvent =
  | { type: 'started' }
  | { type: 'reply'; turn: TranscriptTurn }
  | { type: 'failed'; message: string }
  | { type: 'finished' };

export function conversationReducer(
  state: ConversationState,
  event: ConversationEvent,
): ConversationState {
  switch (event.type) {
    case 'started':
      return { phase: 'running', history: [], error: '' };
    case 'reply':
      return { ...state, history: [...state.history, event.turn] };
    case 'failed':
      return { ...state, error: event.message };
    case 'finished':
      return { ...state, phase: 'finished' };
  }
}
