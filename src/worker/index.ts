import { Effect, Layer } from 'effect';
import { errorResponse, json } from './errors';
import { readRequest } from './http';
import { buildPrompt } from './prompt';
import { TurnQuota, quotaLayer, type QuotaBindings } from './quota';
import { Replies, repliesLayer } from './reply';
export { Budget } from './budget';

interface Env extends QuotaBindings {
  readonly AI: Ai;
}

export const handleTurn = Effect.fn('Banter.handleTurn')(function* (request: Request) {
  const input = yield* readRequest(request);
  const prompt = yield* buildPrompt(input);
  const quota = yield* TurnQuota;
  yield* quota.reserve(request.headers.get('CF-Connecting-IP') ?? 'unknown');
  const replies = yield* Replies;
  return yield* replies.generate(prompt);
});

export function runRequest(
  request: Request,
  services: Layer.Layer<TurnQuota | Replies>,
): Promise<Response> {
  return handleTurn(request).pipe(
    Effect.provide(services),
    Effect.match({ onFailure: errorResponse, onSuccess: (text) => json({ text }) }),
    Effect.runPromise,
  );
}

export default {
  fetch(request: Request, env: Env) {
    return runRequest(request, Layer.merge(quotaLayer(env), repliesLayer(env.AI)));
  },
} satisfies ExportedHandler<Env>;
