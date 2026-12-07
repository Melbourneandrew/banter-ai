import assert from 'node:assert/strict';
import test from 'node:test';
import { Effect } from 'effect';
import { converse } from '../src/client/conversation.ts';
import { requestTurn } from '../src/client/requestTurn.ts';

const conversation = { topic: 'Plan a garden', turns: 2 };

await test('each request includes all previous turns and delivers each reply once', async () => {
  const requests: unknown[] = [];
  const replies: string[] = [];
  const send: typeof fetch = (input, init) => {
    assert.equal(input, '/api/turn');
    assert.equal(init?.method, 'POST');
    assert.equal(typeof init?.body, 'string');
    if (typeof init?.body !== 'string') throw new Error('Expected JSON string');
    requests.push(JSON.parse(init.body));
    return Promise.resolve(Response.json({ text: 'reply ' + requests.length }));
  };
  await Effect.runPromise(converse(conversation, (text) => replies.push(text), send));
  assert.deepEqual(requests, [
    { ...conversation, history: [] },
    { ...conversation, history: ['reply 1'] },
  ]);
  assert.deepEqual(replies, ['reply 1', 'reply 2']);
});

await test('typed failures distinguish server feedback from invalid response bodies', async () => {
  for (const [response, message] of [
    [
      Response.json({ error: 'Daily allowance reached' }, { status: 429 }),
      'Daily allowance reached',
    ],
    [Response.json({ text: 42 }), 'Unable to get a reply.'],
    [new Response('not json'), 'Unable to get a reply.'],
  ] as const) {
    const failure = await Effect.runPromise(
      Effect.flip(requestTurn({ ...conversation, history: [] }, () => Promise.resolve(response))),
    );
    assert.equal(failure._tag, 'TurnFailure');
    assert.equal(failure.message, message);
  }
});

await test('stopping a conversation aborts the pending fetch without starting another turn', async () => {
  const stop = new AbortController();
  let requests = 0;
  let started!: () => void;
  const pending = new Promise<void>((resolve) => {
    started = resolve;
  });
  const send: typeof fetch = (_input, init) =>
    new Promise((_resolve, reject) => {
      requests++;
      const signal = init?.signal;
      assert.ok(signal);
      signal.addEventListener('abort', () => reject(new Error('interrupted')), { once: true });
      started();
    });
  const run = Effect.runPromise(
    converse(conversation, () => assert.fail('unexpected reply'), send),
    { signal: stop.signal },
  );
  await pending;
  stop.abort();
  await assert.rejects(run);
  assert.equal(requests, 1);
});
