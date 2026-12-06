import { Effect } from 'effect';
import { RequestRejected } from './errors';
import { MAX_BODY_BYTES } from './limits';

const invalidJson = () => new RequestRejected({ status: 400, message: 'Invalid JSON' });
const tooLarge = () => new RequestRejected({ status: 413, message: 'Payload too large' });

export const readRequest = Effect.fn('Banter.readRequest')(function* (request: Request) {
  const url = new URL(request.url);
  if (url.pathname !== '/api/turn')
    return yield* new RequestRejected({ status: 404, message: 'Unknown endpoint' });
  if (request.method !== 'POST')
    return yield* new RequestRejected({ status: 405, message: 'POST required' });
  if (request.headers.get('Origin') !== url.origin)
    return yield* new RequestRejected({ status: 403, message: 'Origin mismatch' });
  if (request.headers.get('Content-Type')?.split(';')[0] !== 'application/json')
    return yield* new RequestRejected({ status: 415, message: 'JSON required' });
  if (Number(request.headers.get('Content-Length')) > MAX_BODY_BYTES) return yield* tooLarge();
  if (!request.body) return yield* invalidJson();

  const body = request.body;
  return yield* Effect.acquireUseRelease(
    Effect.try({ try: () => body.getReader(), catch: invalidJson }),
    (reader) =>
      Effect.gen(function* () {
        const decoder = new TextDecoder();
        let bytes = 0;
        let text = '';
        while (true) {
          const chunk = yield* Effect.tryPromise({ try: () => reader.read(), catch: invalidJson });
          if (chunk.done) break;
          const value: unknown = chunk.value;
          if (!(value instanceof Uint8Array)) return yield* invalidJson();
          bytes += value.byteLength;
          if (bytes > MAX_BODY_BYTES) {
            yield* Effect.tryPromise({ try: () => reader.cancel(), catch: tooLarge });
            return yield* tooLarge();
          }
          text += decoder.decode(value, { stream: true });
        }
        return yield* Effect.try({
          try: (): unknown => JSON.parse(text + decoder.decode()),
          catch: invalidJson,
        });
      }),
    (reader) => Effect.sync(() => reader.releaseLock()),
  );
});
