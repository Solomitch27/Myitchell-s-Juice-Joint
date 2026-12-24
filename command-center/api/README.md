# Command Center AI War Room setup

This API is intentionally isolated from the Juice Joint casino Worker and database.

## 1. Create a dedicated Cloudflare D1 database

Create a database named `solomitch-command-center`, copy its database ID into `wrangler.toml`, then apply the migration:

```sh
npx wrangler d1 create solomitch-command-center
npx wrangler d1 migrations apply solomitch-command-center --remote
```

Keep the returned database ID private in your deployment configuration; do not put credentials in the repository.

## 2. Configure server-side secrets

From `command-center/api`:

```sh
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put CC_OWNER_TOKEN
```

Use a long random owner token (at least 32 random bytes). The OpenAI key and owner token must only exist as Worker secrets. Never put an OpenAI key in HTML, JavaScript, GitHub Pages, localStorage, or a public repository.

## 3. Deploy only the API Worker

```sh
npx wrangler deploy
```

This does not deploy GitHub Pages or change the casino. Configure the resulting Worker URL in the Command Center's War Room connection panel. The static UI stores the owner token in sessionStorage only and clears it when the browser tab session ends.

## 4. Security and behavior

- The Worker requires owner-token authentication for every data and AI endpoint.
- `/api/health` returns configuration booleans only; it never returns secrets.
- OpenAI requests use the Responses API with `store: false`.
- Three specialist responses run in parallel and are stored in the shared war-room feed.
- Private chats are persisted separately by agent.
- Tasks and activity events are stored in the dedicated D1 database.
- Rate limits are enforced per IP and endpoint family using D1.
- CORS is restricted to the configured GitHub Pages origin.
- Do not deploy this Worker until the owner has reviewed the PR and explicitly approved the API deployment.
