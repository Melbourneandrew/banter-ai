// End-to-end check. A successful run consumes two inference turns.
import assert from 'node:assert/strict';
import { Effect, Schema } from 'effect';

const base = process.argv[2];
if (!base || !URL.canParse(base) || new URL(base).protocol !== 'https:') {
  throw new Error('Usage: npm run smoke -- https://<staging-or-production-host>');
}
const { origin } = new URL(base);

const request = Effect.fn('Smoke.request')(function* (
  path: string,
  status: number,
  body?: unknown,
  requestOrigin: string = origin,
) {
  const response = yield* Effect.tryPromise((signal) =>
    fetch(new URL(path, origin), {
      method: body === undefined ? 'GET' : 'POST',
      signal,
      headers: {
        'User-Agent': 'Banter-deployment-check/2',
        'Content-Type': 'application/json',
        Origin: requestOrigin,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    }),
  );
  assert.equal(response.status, status, path);
  return yield* Effect.tryPromise(() => response.text());
});

const check = Effect.gen(function* () {
  const html = yield* request('/', 200);
  assert.ok(html.includes('<title>Banter AI</title>'));
  const assets = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]);
  assert.ok(assets.some((asset) => asset.endsWith('.js')));
  assert.ok(assets.some((asset) => asset.endsWith('.css')));
  for (const path of [...assets, '/assets/wallepfp.jpeg', '/assets/evepfp.png']) {
    assert.ok((yield* request(path, 200)).length > 100, path);
  }
  yield* request('/api/turn', 405);
  yield* request('/api/turn', 400, {});
  yield* request('/api/turn', 403, {}, 'https://wrong.example');
  const reply = Schema.fromJsonString(Schema.Struct({ text: Schema.String }));
  const history: string[] = [];
  for (let turn = 0; turn < 2; turn++) {
    const raw = yield* request('/api/turn', 200, {
      topic: 'How can robots grow a garden?',
      turns: 2,
      history,
    });
    const { text } = yield* Schema.decodeUnknownEffect(reply)(raw);
    assert.ok(text.length > 0 && text.length <= 750);
    history.push(text);
  }
});
await Effect.runPromise(check.pipe(Effect.timeout('2 minutes')));
console.log(`Verified ${origin}: assets, API validation and two generated turns.`);
