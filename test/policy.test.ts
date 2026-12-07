import test from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync, type SQLInputValue } from 'node:sqlite';
import { Effect } from 'effect';
import { buildPrompt } from '../src/worker/prompt';
import { defaults } from '../src/shared/conversation';
import { Budget } from '../src/worker/budget';

const opening = { topic: 'Gardens', history: [], turns: 3 };
await test('the opening, alternating speaker and closing instructions are unchanged', async () => {
  const prompt = (history: string[]) => Effect.runPromise(buildPrompt({ ...opening, history }));
  assert.match((await prompt([])).system, /Eve.*Introduce/);
  assert.match((await prompt(['Hello'])).system, /Walle.*previous speaker/);
  assert.match((await prompt(['a', 'b'])).system, /Eve.*Conclude/);
});

await test('the last three replies keep their original speaker labels', async () => {
  const input = { topic: 'Gardens', history: ['old', 'b', 'c', 'd'], turns: 6, settings: null };
  const { prompt } = await Effect.runPromise(buildPrompt(input));
  assert.equal(prompt, 'Topic: Gardens\nWalle: b\nEve: c\nWalle: d\nEve:');
});

await test('malformed turns are rejected before inference', async () => {
  for (const extra of [
    { turns: 11 },
    { turns: 2.5 },
    { topic: ' ' },
    { history: ['a', 'b', 'c'] },
    { history: [{}] },
    { settings: { ...defaults, eve: 'a'.repeat(301) } },
    { history: ['a'.repeat(751)] },
  ]) {
    const rejected = await Effect.runPromise(Effect.flip(buildPrompt({ ...opening, ...extra })));
    assert.equal(rejected.status, 400);
  }
});

await test('budget reservations are atomic and reset on the next UTC date', () => {
  const db = new DatabaseSync(':memory:');
  try {
    const sql = {
      exec(query: string, ...params: SQLInputValue[]) {
        const rows = db.prepare(query).all(...params);
        return { toArray: () => rows };
      },
    };
    const budget = new Budget({ storage: { sql } });
    for (let i = 0; i < 300; i++) assert.equal(budget.fetch().status, 204);
    assert.equal(budget.fetch().status, 429);
    db.exec("UPDATE budget SET day='2000-01-01'");
    assert.equal(budget.fetch().status, 204);
  } finally {
    db.close();
  }
});
