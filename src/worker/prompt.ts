import { Effect, Schema } from 'effect';
import { defaults, type Settings } from '../shared/conversation';
import { RequestRejected } from './errors';

const boundedText = (max: number) =>
  Schema.String.check(Schema.isMaxLength(max), Schema.isPattern(/\S/));
const instruction = boundedText(300);
const settingsSchema = Schema.Struct({
  eve: instruction,
  walle: instruction,
  first: instruction,
  middle: instruction,
  last: instruction,
} satisfies Record<keyof Settings, typeof instruction>);

const turnSchema = Schema.Struct({
  topic: boundedText(240),
  turns: Schema.Number.check(Schema.isInt(), Schema.isBetween({ minimum: 2, maximum: 10 })),
  history: Schema.Array(boundedText(750)).check(Schema.isMaxLength(9)),
  settings: Schema.optionalKey(Schema.NullOr(settingsSchema)),
}).check(Schema.makeFilter((turn) => turn.history.length < turn.turns));
const decodeTurn = Schema.decodeUnknownEffect(turnSchema);

export interface Prompt {
  readonly system: string;
  readonly prompt: string;
}
const speakerAt = (turn: number) => (turn % 2 === 0 ? 'Eve' : 'Walle');

export const buildPrompt = Effect.fn('Banter.buildPrompt')(function* (input: unknown) {
  const {
    topic,
    history,
    turns,
    settings: supplied,
  } = yield* decodeTurn(input).pipe(
    Effect.mapError(
      () =>
        new RequestRejected({ status: 400, message: 'Invalid topic, settings or conversation' }),
    ),
  );
  const settings = supplied ?? defaults;
  const turn = history.length;
  const speaker = speakerAt(turn);
  const instruction =
    turn === 0 ? settings.first : turn === turns - 1 ? settings.last : settings.middle;
  const transcript = history
    .map((reply, i) => `${speakerAt(i)}: ${reply}`)
    .slice(-3)
    .join('\n');
  return {
    system: [
      speaker === 'Eve' ? settings.eve : settings.walle,
      instruction,
      `Reply only as ${speaker} in one or two short sentences.`,
    ].join(' '),
    prompt: `Topic: ${topic}\n${transcript}\n${speaker}:`,
  } satisfies Prompt;
});
