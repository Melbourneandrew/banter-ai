export const defaults = {
  eve: 'You are Eve, a curious robot looking for plant life on Earth.',
  walle: 'You are Walle, a curious robot cleaning up Earth.',
  first: 'Introduce a stance and ask an open-ended question.',
  middle: 'Answer the previous speaker and pose a thoughtful question.',
  last: 'Conclude the conversation without asking a question.',
};
export const MODEL = '@cf/google/gemma-4-26b-a4b-it';

export type Settings = typeof defaults;
export interface TurnRequest {
  topic: string;
  settings?: Settings;
  turns: number;
  history: string[];
}
