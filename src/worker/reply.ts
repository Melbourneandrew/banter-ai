import { generateText } from 'ai';
import { createAI } from 'agents/models/ai-sdk';
import { Context, Effect, Layer } from 'effect';
import { MODEL } from '../shared/conversation';
import { ServiceUnavailable } from './errors';
import type { Prompt } from './prompt';

export class Replies extends Context.Service<
  Replies,
  {
    readonly generate: (prompt: Prompt) => Effect.Effect<string, ServiceUnavailable>;
  }
>()('@banter/Replies') {}

export function repliesLayer(binding: Ai) {
  const unavailable = () =>
    new ServiceUnavailable({ message: 'The model could not respond. Try again shortly.' });
  const generate = Effect.fn('Replies.generate')(function* (prompt: Prompt) {
    const result = yield* Effect.tryPromise({
      try: (signal) =>
        generateText({
          model: createAI({ binding }).languageModel(MODEL, {
            chatTemplateKwargs: { enable_thinking: false },
          }),
          ...prompt,
          maxOutputTokens: 100,
          maxRetries: 0,
          abortSignal: AbortSignal.any([signal, AbortSignal.timeout(30_000)]),
        }),
      catch: unavailable,
    });
    const reply = result.text.trim();
    if (!reply) return yield* unavailable();
    return reply.slice(0, 750);
  });
  return Layer.succeed(Replies, { generate });
}
