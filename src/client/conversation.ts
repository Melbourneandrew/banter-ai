import { Data, Effect, Schema } from 'effect';
import type { TurnRequest } from '../shared/conversation';

class TurnFailure extends Data.TaggedError('TurnFailure')<{
  readonly message: string;
}> {}

const isReply = Schema.is(Schema.Struct({ text: Schema.String }));
const isError = Schema.is(Schema.Struct({ error: Schema.String }));

export const requestTurn = Effect.fn('Banter.requestTurn')(function* (
  request: TurnRequest,
  send: typeof fetch = fetch,
) {
  // Keep the fetch and body read under the same cancellation signal.
  const { ok, body } = yield* Effect.tryPromise({
    try: async (signal) => {
      const response = await send('/api/turn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
        signal,
      });
      const body: unknown = await response.json();
      return { ok: response.ok, body };
    },
    catch: () => new TurnFailure({ message: 'Unable to get a reply.' }),
  });

  if (!ok || !isReply(body)) {
    return yield* new TurnFailure({
      message: isError(body) && body.error ? body.error : 'Unable to get a reply.',
    });
  }
  return body.text;
});

type Conversation = Omit<TurnRequest, 'history'>;

export const converse = Effect.fn('Banter.converse')(function* (
  conversation: Conversation,
  onReply: (history: readonly string[]) => void,
  send: typeof fetch = fetch,
) {
  let history: string[] = [];
  // Each turn needs the previous speaker's reply before it can be requested.
  for (let i = 0; i < conversation.turns; i++) {
    const reply = yield* requestTurn({ ...conversation, history }, send);
    history = [...history, reply];
    onReply(history);
  }
});

export function runConversation(
  conversation: Conversation,
  onReply: (history: readonly string[]) => void,
  onError: (message: string) => void,
  signal: AbortSignal,
) {
  const program = converse(conversation, onReply).pipe(
    Effect.catchTag('TurnFailure', (error) => Effect.sync(() => onError(error.message))),
  );
  return Effect.runPromise(program, { signal });
}
