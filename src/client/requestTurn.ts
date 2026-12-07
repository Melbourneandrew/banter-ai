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
