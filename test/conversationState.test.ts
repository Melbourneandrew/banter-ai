import assert from 'node:assert/strict';
import test from 'node:test';
import { conversationReducer as step, initialConversation } from '../src/client/conversationState';

await test('duplicate replies retain separate identities, and a new run clears the old transcript and error', () => {
  const first = { id: 'one', text: 'Hello' };
  const second = { id: 'two', text: 'Hello' };
  const running = step(initialConversation, { type: 'started' });
  const withFirst = step(running, { type: 'reply', turn: first });
  const withBoth = step(withFirst, { type: 'reply', turn: second });
  const failed = step(withBoth, { type: 'failed', message: 'Try again.' });
  const finished = step(failed, { type: 'finished' });
  assert.deepEqual(withFirst.history, [first]);
  assert.deepEqual(finished, { phase: 'finished', history: [first, second], error: 'Try again.' });
  assert.deepEqual(step(finished, { type: 'started' }), running);
});
