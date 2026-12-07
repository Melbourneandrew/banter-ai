import { Effect } from 'effect';
import type { TurnRequest } from '../shared/conversation';
import { requestTurn } from './requestTurn';

type Conversation = Omit<TurnRequest, 'history'>;

export const converse = Effect.fn('Banter.converse')(function* (
  conversation: Conversation,
  onReply: (text: string) => void,
  send: typeof fetch = fetch,
) {
  let history: string[] = [];
  // Each turn needs the previous speaker's reply before it can be requested.
  for (let i = 0; i < conversation.turns; i++) {
    const reply = yield* requestTurn({ ...conversation, history }, send);
    history = [...history, reply];
    onReply(reply);
  }
});

export function runConversation(
  conversation: Conversation,
  onReply: (text: string) => void,
  onError: (message: string) => void,
  signal: AbortSignal,
) {
  const program = converse(conversation, onReply).pipe(
    Effect.catchTag('TurnFailure', (error) => Effect.sync(() => onError(error.message))),
  );
  return Effect.runPromise(program, { signal });
}
