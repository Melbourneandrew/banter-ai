import test from 'node:test';
import assert from 'node:assert/strict';
import { Effect, Layer } from 'effect';
import { runRequest } from '../src/worker/index';
import { TurnQuota } from '../src/worker/quota';
import { Replies } from '../src/worker/reply';
import { ServiceUnavailable, TurnLimitReached } from '../src/worker/errors';

const origin = 'https://banter.example';
const url = origin + '/api/turn';
const valid = { topic: 'Robots', turns: 2, history: [] };
const headers = { 'content-type': 'application/json', origin };
function request(payload: unknown, extraHeaders: Record<string, string> = {}) {
  return new Request(url, {
    method: 'POST',
    headers: { ...headers, ...extraHeaders },
    body: JSON.stringify(payload),
  });
}
function fixtures(denied = false, unavailable = false) {
  const calls: string[] = [];
  const quota = Layer.succeed(TurnQuota, {
    reserve: (ip: string) => {
      calls.push('reserve ' + ip);
      return denied
        ? Effect.fail(new TurnLimitReached({ message: 'Daily conversation allowance reached.' }))
        : Effect.void;
    },
  });
  const replies = Layer.succeed(Replies, {
    generate: (prompt) => {
      calls.push('generate ' + prompt.prompt);
      return unavailable
        ? Effect.fail(
            new ServiceUnavailable({ message: 'The model could not respond. Try again shortly.' }),
          )
        : Effect.succeed('A reply');
    },
  });
  const services = Layer.merge(quota, replies);
  return { calls, run: (req: Request) => runRequest(req, services) };
}
await test('request guards return JSON and do not consume quota or invoke the model', async () => {
  const { calls, run } = fixtures();
  const cases: [Request, number, string][] = [
    [new Request(origin + '/elsewhere'), 404, 'Unknown endpoint'],
    [new Request(url), 405, 'POST required'],
    [request(valid, { origin: 'https://elsewhere.example' }), 403, 'Origin mismatch'],
    [request(valid, { 'content-type': 'text/plain' }), 415, 'JSON required'],
    [request(valid, { 'content-length': '16385' }), 413, 'Payload too large'],
    [
      new Request(url, { method: 'POST', headers, body: ' '.repeat(16385) }),
      413,
      'Payload too large',
    ],
    [new Request(url, { method: 'POST', headers, body: '{' }), 400, 'Invalid JSON'],
    [request({}), 400, 'Invalid topic, settings or conversation'],
  ];
  for (const [input, status, error] of cases) {
    const response = await run(input);
    assert.equal(response.status, status);
    assert.deepEqual(await response.json(), { error });
    assert.equal(response.headers.get('cache-control'), 'no-store');
  }
  assert.deepEqual(calls, []);
});
await test('valid requests reserve quota before generating a reply', async () => {
  const { calls, run } = fixtures();
  const response = await run(request(valid, { 'CF-Connecting-IP': '192.0.2.1' }));
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { text: 'A reply' });
  assert.deepEqual(calls, ['reserve 192.0.2.1', 'generate Topic: Robots\n\nEve:']);
});
await test('exhausted budget never reaches the model and a model failure does not repeat a reservation', async () => {
  const full = fixtures(true);
  assert.equal((await full.run(request(valid))).status, 429);
  assert.deepEqual(full.calls, ['reserve unknown']);
  const failed = fixtures(false, true);
  const response = await failed.run(request(valid));
  assert.equal(response.status, 503);
  assert.deepEqual(await response.json(), {
    error: 'The model could not respond. Try again shortly.',
  });
  assert.equal(failed.calls.length, 2);
});
