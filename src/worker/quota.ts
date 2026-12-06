import { Context, Effect, Layer } from 'effect';
import { ServiceUnavailable, TurnLimitReached } from './errors';

export interface QuotaBindings {
  readonly LIMITER: RateLimit;
  readonly BUDGET: DurableObjectNamespace;
}
export class TurnQuota extends Context.Service<
  TurnQuota,
  {
    readonly reserve: (ip: string) => Effect.Effect<void, TurnLimitReached | ServiceUnavailable>;
  }
>()('@banter/TurnQuota') {}

export function quotaLayer(env: QuotaBindings) {
  const unavailable = () =>
    new ServiceUnavailable({ message: 'Conversation limits are temporarily unavailable.' });
  const reserve = Effect.fn('TurnQuota.reserve')(function* (ip: string) {
    const { success } = yield* Effect.tryPromise({
      try: () => env.LIMITER.limit({ key: ip }),
      catch: unavailable,
    });
    if (!success)
      return yield* new TurnLimitReached({ message: 'Too many turns. Try again in a minute.' });
    const reservation = yield* Effect.tryPromise({
      try: () => env.BUDGET.get(env.BUDGET.idFromName('global')).fetch('https://budget/reserve'),
      catch: unavailable,
    });
    if (!reservation.ok)
      return yield* new TurnLimitReached({ message: 'Daily conversation allowance reached.' });
  });
  return Layer.succeed(TurnQuota, { reserve });
}
