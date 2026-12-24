# Command Center AI War Room setup

This API is intentionally isolated from the Juice Joint casino Worker and database.

## 1. Create a dedicated Cloudflare D1 database

Run these commands from this directory (`command-center/api`):

```sh
npx wrangler d1 create solomitch-command-center
```

Copy the new database's ID from the command output into the `database_id` field in `wrangler.toml`. Do not use the Juice Joint casino database ID. Then apply only this folder's migration:

```sh
npx wrangler d1 migrations apply solomitch-command-center --remote
```

The database ID is an identifier, not a password, but keep this configuration dedicated to the Command Center. Never point this Worker at the casino D1 database.

## 2. Configure server-side secrets

Create a dedicated OpenAI **project API key** for this Worker using the secure OpenAI key setup flow. Do not paste the key into ChatGPT messages, GitHub, source files, or screenshots.

Generate a separate owner token locally (48 random bytes is recommended):

- macOS/Linux: `openssl rand -hex 48`
- PowerShell: `$bytes = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); [Convert]::ToHexString($bytes).ToLower()`

From `command-center/api`, enter each secret when Wrangler prompts. Do not include either value in command-line arguments:

```sh
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put CC_OWNER_TOKEN
# Optional: enables real TinyFish browser sessions for the specialists
npx wrangler secret put TINYFISH_API_KEY
# Optional: improves GitHub API rate limits for public-repository reads
npx wrangler secret put GITHUB_TOKEN
```

The OpenAI key and owner token must exist only as Worker secrets. Never put an OpenAI key in HTML, JavaScript, GitHub Pages, localStorage, a `.env` file committed to Git, or a public repository. TINYFISH_API_KEY is optional and enables the live browser-agent tool; it must be a TinyFish API key and browser runs consume the TinyFish wallet. GITHUB_TOKEN is optional and should be a fine-grained read-only token scoped only to this public repository if you choose to use one. Public GitHub reads work without it.

## 3. Deploy only the isolated API Worker

After the D1 binding and both secrets are configured, deploy from this directory:

```sh
npx wrangler deploy
```

This deploys only `solomitch-command-center-api`. It does not deploy GitHub Pages, touch the casino Worker, or modify the casino database. Configure the resulting Worker URL in the Command Center's War Room connection panel. The static UI stores the owner token in sessionStorage only and clears it when the browser tab session ends.

Before connecting the UI, verify the public health endpoint. It returns configuration booleans only:

```sh
curl https://YOUR-WORKER-URL/api/health
```

Expected: `ok`, `openaiConfigured`, `databaseConfigured`, and `ownerAuthConfigured` are all `true`. Do not share the owner token or API key in a support request.

## 4. Security and behavior

- The Worker requires owner-token authentication for every data and AI endpoint.
- `/api/health` returns configuration booleans only; it never returns secrets.
- OpenAI requests use the Responses API with `store: false` and a bounded function-tool loop.
- Specialists have real hosted web search and code-interpreter tools, plus read-only GitHub repository metadata, directory listing, and file reading tools.
- When `TINYFISH_API_KEY` is configured, specialists can launch a real TinyFish browser run for public HTTPS sites. Browser goals are constrained to read-only inspection; no login, posting, purchases, deletion, deployment, or publishing.
- No tool can commit or modify GitHub files yet. Repository writes require a separate owner-approval workflow and are intentionally disabled until that is built and tested.
- Three specialist responses run in parallel and are stored in the shared war-room feed.
- Private chats are persisted separately by agent.
- Tasks and activity events are stored in the dedicated D1 database.
- Rate limits are enforced per IP and endpoint family using D1.
- CORS is restricted to the configured GitHub Pages origin.
- Do not deploy this Worker until the owner has reviewed the PR and explicitly approved the API deployment.


## 5. Explicit isolation checklist

- Worker name is `solomitch-command-center-api`; its D1 binding is `CC_DB`.
- D1 database name is `solomitch-command-center`; its ID must be newly created for this project.
- The only allowed browser origin is `https://solomitch27.github.io`.
- Do not add the casino Worker name, casino D1 ID, casino API tokens, or casino environment variables to this folder.
- No GitHub Actions workflow deploys this Worker automatically. Deployment is a deliberate local Wrangler command after review.
- If any command shows a casino resource name or database ID, stop before confirming it.

## 6. Specialist tool permissions

The three specialists now use real Responses API tool calling:

- **Web search:** hosted by OpenAI and billed to the OpenAI API project.
- **Code interpreter:** hosted execution environment for calculations, parsing, and code analysis; billed to the OpenAI API project.
- **GitHub read tools:** read repository metadata, list directories, and inspect files in the configured public repository. No write scopes are required.
- **TinyFish browser:** optional real browser automation for public HTTPS inspection. Configure `TINYFISH_API_KEY` as a Worker secret; usage draws from the separate TinyFish wallet. This is not paid for by OpenAI API credits.

The health endpoint reports readiness booleans for web search, code execution, GitHub reads, and optional TinyFish browser configuration. It never returns secret values.

**Write safety:** Agent tools are read-only. They can recommend and draft changes, but cannot commit, merge, deploy, publish, or modify the casino. A separately reviewed owner-approval workflow is required before enabling repository writes.