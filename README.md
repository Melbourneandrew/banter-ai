# Banter AI

Give Eve and Walle a topic and watch them take turns. Change each speaker’s personality, the opening and closing instructions, and the conversation length in Settings.

The React client runs on Cloudflare Workers Static Assets. A same-origin Worker calls Workers AI through the Vercel AI SDK and Cloudflare’s model provider. Browser state holds the current conversation. No API key is requested or stored. Application code does not log prompts or replies.

## Development and deployment

Use Node 22.12 or later. Run `npm ci`, `npm test` and `npm run build`. Run `npx wrangler dev --env staging` to serve the built client and API. The AI binding calls a hosted model.

Deploy the PR revision using `npm run stage`, and verify the UI, assets, validation and an actual generated turn. After review and merge, check out the merged commit in a clean worktree, repeat the tests and asset build, then run `npx wrangler deploy --env="" --message="<git revision>"`. Production serves banter.melbourneandrew.com. The staging Worker has separate limits and storage. Record both Worker version IDs. Roll back a later release with `wrangler rollback <prior-version-id> --env=""`; keep the Durable Object class and migrations compatible.

The model is [Gemma 4 26B A4B](https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/). Thinking is disabled for short conversational replies. Review the [Workers AI model catalog](https://developers.cloudflare.com/workers-ai/models/) and [model pricing](https://developers.cloudflare.com/workers-ai/platform/pricing/) when changing it.

A SQLite-backed Durable Object atomically reserves at most 300 inference attempts per deployment per UTC day. Failed generations consume their reservation. It stores a single row containing the day and usage. Cloudflare’s rate limiter also allows 24 turns per IP per minute per edge location. Each turn limits input sizes and history, requests at most 100 generated tokens, and disables SDK retries. Cloudflare infrastructure charges outside model inference are separate.
