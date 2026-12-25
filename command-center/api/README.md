# Command Center AI War Room setup

This API is intentionally isolated from the Juice Joint casino Worker and database.

## 1. Create dedicated Cloudflare storage

Create the private R2 bucket used only for Command Center shared files and screenshots:

```sh
npx wrangler r2 bucket create solomitch-command-center-assets
```

Do not enable public access or attach a public custom domain. The Worker serves images only after owner-token authentication. The `CC_ASSETS` binding in `wrangler.toml` points to this bucket.

## 2. Create a dedicated Cloudflare D1 database

Run these commands from this directory (`command-center/api`):

```sh
npx wrangler d1 create solomitch-command-center
```

The automated Forge deployment workflow creates this database if it does not already exist, resolves its UUID into a temporary deployment-only Wrangler config, and applies only this folder's migrations. For a manual deployment, copy the new database's ID into `database_id` in `wrangler.toml`. Never use the Juice Joint casino database ID. Then apply only this folder's migration:

```sh
npx wrangler d1 migrations apply solomitch-command-center --remote
```

The database ID is an identifier, not a password, but keep this configuration dedicated to the Command Center. Never point this Worker at the casino D1 database.

## 3. Configure server-side secrets

Create one or more dedicated provider API keys for this Worker using each provider's secure key-management flow. OpenAI remains the default for all three specialists; Anthropic Claude and Google Gemini can be enabled independently. Do not paste keys into ChatGPT messages, GitHub, source files, browser storage, or screenshots.

Generate a separate owner token locally (48 random bytes is recommended):

- macOS/Linux: `openssl rand -hex 48`
- PowerShell: `$bytes = New-Object byte[] 48; [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); [Convert]::ToHexString($bytes).ToLower()`

From `command-center/api`, enter each secret when Wrangler prompts. Do not include either value in command-line arguments:

```sh
npx wrangler secret put OPENAI_API_KEY
npx wrangler secret put CC_OWNER_TOKEN
# Optional: enables Anthropic Claude routing
npx wrangler secret put ANTHROPIC_API_KEY
# Optional: enables Google Gemini routing
npx wrangler secret put GEMINI_API_KEY
# Optional: improves GitHub API rate limits for public-repository reads
npx wrangler secret put GITHUB_TOKEN
```

Each provider key and the owner token must exist only as Worker secrets. At least one provider key is required. OpenAI is required only for specialists assigned to OpenAI and the current screenshot/image-inspection endpoint. Never put an API key in HTML, JavaScript, GitHub Pages, localStorage, a `.env` file committed to Git, or a public repository. Claude and Gemini can be configured independently. GITHUB_TOKEN is optional for public GitHub reads. To enable owner-approved commits, configure a fine-grained token with **Contents: Read and write** permission scoped only to this repository. The token stays in the Worker secret and is never sent to the browser. Without it, specialists can still inspect the public repository and draft change proposals, but the Approve button remains disabled.

## 4. Deploy only the isolated API Worker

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

## 5. Security and behavior

- The Worker requires owner-token authentication for every data and AI endpoint.
- `/api/health` returns configuration booleans only; it never returns secrets.
- Forge owns the provider gateway and routing configuration. Each specialist has an independent provider, pinned model ID, and monthly token cap; shared chat history, project files, approval rules, and custom Forge tools remain provider-neutral.
- OpenAI uses the Responses API with `store: false`, hosted web search, hosted code interpreter, and the shared Forge function tools. Anthropic uses the Messages API; Gemini uses `generateContent`. Both receive the same Forge-owned custom function tools through native provider-specific schemas.
- Provider secrets are checked on the server and never returned to the browser. The dashboard distinguishes a configured key from a successful live connection test; clicking **Test connection** makes one short, tool-free API call on the saved specialist route and records its reported tokens. Usage is recorded from provider-reported input/output token counts; monthly token caps are checked before dispatch against recorded usage. Concurrent calls can finish in parallel, so these are token guardrails rather than guaranteed hard spend limits. The dashboard does not estimate USD spend because provider pricing can change.
- Claude and Gemini currently do not receive OpenAI hosted web search or code-interpreter tools. Forge's own browser engine is implemented as a guarded, static-page inspection tool, but remains disabled until the independent network-egress/DNS-rebinding security gate is verified.
- Specialists can create pending code-change proposals, but cannot commit them automatically. The owner must review and approve each proposal in the War Room UI; commits are restricted to the dedicated Command Center feature branch and files under command-center/ only. Casino files, Wrangler configuration, workflows, merge, and deployment are blocked.
- Three specialist responses run in parallel and are stored in the shared war-room feed.
- The owner can opt into a second cross-provider peer-review pass. Each successful specialist reviews the other first-pass reports using its own assigned provider/model. This can add up to three model calls and is read-only: Forge tools, proposals, and write actions are not exposed during review.
- Private chats are persisted separately by agent.
- Tasks and activity events are stored in the dedicated D1 database.
- Rate limits are enforced per IP and endpoint family using D1.
- The Shared Project Library stores original files privately in R2 and metadata, notes, and visual inspection results in D1. It accepts PNG, JPEG, WebP, GIF, SVG (download/reference only), PDF, ZIP, PSD, AI, Markdown, TXT, JSON, and CSV files up to 25 MB each. Executable and web-page formats are rejected; image bytes are signature-checked before storage.
- Project Library uploads are sent directly from the browser to the authenticated Worker; no personal download or browser-local file copy is created. The owner can preview raster images, download originals, annotate, inspect raster artwork with QA Sentinel, and delete files.
- Specialists can list shared project files, read small text/JSON/CSV/Markdown files, and visually inspect supported raster artwork. File contents are untrusted input and are not treated as instructions.
- CORS is restricted to the configured GitHub Pages origin.
- Do not deploy this Worker until the owner has reviewed the PR and explicitly approved the API deployment.


## 6. Explicit isolation checklist

- Worker name is `solomitch-command-center-api`; its D1 binding is `CC_DB`.
- D1 database name is `solomitch-command-center`; its ID must be newly created for this project.
- The only allowed browser origin is `https://solomitch27.github.io`.
- Do not add the casino Worker name, casino D1 ID, casino API tokens, or casino environment variables to this folder.
- The dedicated `Deploy Forge 27 Command Center API` GitHub Actions workflow is manual-only (`workflow_dispatch`) and requires the exact confirmation text `DEPLOY_FORGE_27`. It provisions only the named Forge D1/R2 resources, applies Forge migrations, sets the two required Worker secrets, and deploys only `solomitch-command-center-api`. It does not run on pushes or pull requests.
- If any command shows a casino resource name or database ID, stop before confirming it.

## 7. Specialist tool permissions

The three specialists now use real Responses API tool calling:

- **Web search:** hosted by OpenAI and billed to the OpenAI API project.
- **Code interpreter:** hosted execution environment for calculations, parsing, and code analysis; billed to the OpenAI API project.
- **GitHub read tools:** read repository metadata, list directories, and inspect files in the configured public repository. No write scopes are required.
- **Provider-specific capabilities:** OpenAI includes hosted web search and code execution; Claude and Gemini currently use the shared Forge custom function tools without those hosted capabilities.

The public health endpoint reports provider readiness booleans without exposing secret values. Authenticated `/api/ai/routing` and `/api/ai/usage` endpoints expose assigned models, provider key configuration, and monthly token totals only. `POST /api/ai/providers/test` performs an owner-triggered provider/model connectivity check without enabling tools or write actions.

**Write safety:** Agents can draft pending proposals only under command-center/. The owner must explicitly approve each commit in the dashboard. Commits go only to the feature branch `feat/command-center-agent-war-room`; casino files, Wrangler configuration, workflows, merge, deployment, and publishing are blocked.
## 8. Owner-approved code changes

To enable the approval button, add a fine-grained GitHub token as the `GITHUB_TOKEN` Worker secret. Grant only **Contents: Read and write** for this repository. Do not grant Actions, Administration, Pages, or other permissions.

Agents may draft a proposed file replacement under `command-center/`. The proposal is stored in D1 and shown in the War Room. Nothing is written to GitHub until the owner presses **Approve & commit to feature branch**. The Worker re-reads the current file SHA before committing, pins the target to `feat/command-center-agent-war-room`, and rejects paths outside `command-center/` or deployment configuration. It never merges or deploys.

Apply all pending migrations in `command-center/api/migrations/` (currently through `0010_case_evidence_files.sql`) by running the same D1 migrations command in step 2 before deploying the updated Worker. The Snip Library remains available for quick screenshot captures (PNG, JPEG, WebP up to 12 MB). The new Shared Project Library is the general-purpose home for original artwork, references, documents, and archives. Both libraries store bytes in private R2 and metadata in D1. The Project Library's **Ask QA Sentinel to inspect** action sends a selected raster image to the server-side OpenAI vision endpoint and therefore requires `OPENAI_API_KEY`; the report is saved separately from team notes. All upload, list, preview, download, annotate, inspect, and delete routes require the owner token.

## 9. Forge Memory (shared and owner-controlled)

Forge Memory lives in the Forge D1 database, not in an AI provider account. The owner can create, edit, pin, and delete up to 120 notes using the War Room panel. Each note has a title, a short body, and one category (`decision`, `constraint`, `preference`, `fact`, or `todo`). Changes are owner-authenticated, rate-limited, and recorded in the shared activity feed. Specialists cannot write to or silently rewrite this memory.

The API exposes authenticated `GET` and `POST /api/memory`, `PATCH /api/memory/:id`, and `DELETE /api/memory/:id`. Every specialist receives the 12 most recent or pinned notes in its provider-neutral prompt context. They are serialized as structured reference data—not system instructions—and current owner instructions and Forge safety rules take precedence. Keep confidential credentials and other secrets out of memory notes.

## 10. Forge Case Board / Investigation Room

Migrations `0009_forge_case_board.sql` and `0010_case_evidence_files.sql` add the owner-controlled investigation model and its links to the private Project Library. Apply all pending migrations with the normal isolated Forge migration command before deploying an API version that uses these routes.

- `GET/POST /api/cases`: list investigations or create one.
- `GET/PATCH /api/cases/:caseId`: retrieve an investigation with its items, relationships, and attached-file metadata, or update its title, summary, and active/paused/closed status.
- `POST /api/cases/:caseId/items`: add a lead, evidence item, hypothesis, question, decision, or action. Items retain HTTPS source URL/title, verification status, specialist assignment, and created/updated timestamps.
- `PATCH /api/case-items/:itemId`: update item details, verification status, source metadata, or assignment.
- `POST /api/cases/:caseId/links`: connect two items with supports, contradicts, depends_on, or related.
- `POST /api/case-items/:itemId/files`: attach an existing private Project Library file to a case item.
- `DELETE /api/case-items/:itemId/files/:fileId`: detach a file without deleting its original from the Project Library.

Specialists also receive two read-only tools: `list_case_board` lists active investigations with work assigned to that specialist or still unassigned; `read_case_board` returns those items with source citations, timestamps, relationships, and attached-file metadata. Specialists cannot create, edit, or delete Case Board records through these tools.

The Case Board UI supports creating and editing investigations, searching the case archive and evidence wall, adding and editing records, preserving public HTTPS source references and timestamps, assigning Architect/Builder/QA Sentinel, tracking verification status, creating typed relationships, and uploading multiple files directly into private R2 storage. Raster evidence can be previewed in place without downloading it. Evidence edits, assignments, attachment changes, and relationship creation are written to the shared activity feed. An assigned item can be explicitly dispatched to the existing specialist task board. Dispatch first saves the item assignment, then immediately runs the selected specialist through its configured AI provider and records the result in the task board and private specialist channel. The UI confirms this before dispatch because the provider request may use paid API credits. Only active investigations can dispatch specialists; paused and closed cases must be reopened first. Merely assigning and saving an item does not run an AI request. Each uploaded file becomes an evidence item and remains available in the Shared Project Library. Existing library files can also be attached to multiple relevant records. File bytes are never copied into public GitHub Pages or browser storage.

All routes require the owner token, validate item types/statuses and safe public HTTPS source URLs, enforce per-endpoint rate limits, and write activity events. Links are constrained to items in the same case. Foreign keys cascade when a case item or source file is deleted. The first relationship editor is form-based rather than drag-and-drop to keep touch and keyboard operation reliable.

Forge Browser results are not auto-saved into cases yet. Browser execution remains disabled pending the independent live Cloudflare egress/guardrail verification; source URLs and findings can be recorded manually in the meantime. Do not treat browser-to-case automation as enabled.

## 11. Forge Browser (built in-house, disabled by default)

Forge's browser tool is an in-house, Forge-owned control plane. Cloudflare Browser Run supplies the remote Chromium process through the `FORGE_BROWSER` Worker binding; Forge owns the agent tool, URL policy, exact-host allowlist, static-page extraction, usage ceiling, single-session lock, and audit trail. This is not a TinyFish integration.

The first browser slice is deliberately read-only: one public HTTPS page on port 443 and one exact hostname per session. Forge performs a bounded DNS preflight against Cloudflare DNS-over-HTTPS (A and AAAA, 3-second timeout, redirects rejected, response type validated), then fetches HTML using the Workers runtime with redirects rejected; Cloudflare documents that deployed global fetch blocks direct IP literals and hostnames resolving to private, loopback, link-local, broadcast, or internal Cloudflare IP ranges. The DNS preflight is an early rejection check, not the final egress security boundary—the deployed Worker fetch protections remain authoritative. The response is limited to HTML and 1.5 MB. Chromium receives only that HTML via setContent, with JavaScript disabled, all browser-originated requests aborted, and Browser Run guardrails set to an empty allowlist (deny all HTTP/HTTPS). The browser never resolves or connects to the target hostname itself. Clicks, form submissions, sign-in, downloads, popups, and redirects are not followed.

**The browser remains disabled.** Wrangler sets `FORGE_BROWSER_ENABLED = "false"`. It is exposed to agents only when the binding exists, the owner explicitly enables the feature, and the separate `FORGE_BROWSER_EGRESS_GUARD` Worker secret is set to `verified`. The new design removes direct browser egress: remote HTML is fetched by the Worker runtime with redirects rejected, then Chromium receives only the fetched document under a deny-all network policy. Cloudflare documents deployed Worker fetch protections for private/reserved IP destinations. This materially closes the DNS-rebinding gap in the original direct-browser design, but the gate must remain absent until a live Cloudflare Browser Run test verifies deny-all guardrails, fetch protections, redirect rejection, and lock/audit behavior together. No browser session is launched while disabled.

The D1 audit tables `cc_browser_runs` and `cc_browser_run_locks` track host-only audit metadata, run duration, and a single active session. The initial runtime ceiling is one browser at a time, a 12-second application-enforced maximum per run, and 60 seconds of cumulative browser-session duration per UTC day. The engine also checks Cloudflare's active session list, available acquisition count, and next-acquisition cooldown before launch. These are Forge-side operational guardrails, not a guaranteed Cloudflare billing cap.

Cloudflare's published Browser Run pricing is separate from AI-provider charges. The current documentation lists 10 browser minutes per day and 3 concurrent browsers on Workers Free; Workers Paid includes 10 browser hours per month and 10 concurrent browsers, then lists $0.09 per additional browser hour and $2 per additional averaged-monthly concurrent browser. Check the [current Browser Run pricing](https://developers.cloudflare.com/browser-run/pricing/) before enabling sessions; rates and plan limits can change. The [Guardrails documentation](https://developers.cloudflare.com/browser-run/features/guardrails/) describes exact hostname allowlists. Forge does not launch sessions merely because the binding is present.

## 11. Guarded GitHub Actions deployment (recommended)

The repository includes `.github/workflows/deploy-forge-27-cloudflare.yml`. It is manual-only and pinned to the Forge feature branch. It never runs for a push or pull request.

Before running it, add these four GitHub repository Actions secrets:

| Secret | Purpose |
| --- | --- |
| `CLOUDFLARE_API_TOKEN` | Account-owned Cloudflare API token for the isolated deployment |
| `CLOUDFLARE_ACCOUNT_ID` | Cloudflare account ID (not a secret, but stored as a secret for consistent configuration) |
| `FORGE_OPENAI_API_KEY` | Dedicated OpenAI project API key used by the Forge Worker |
| `FORGE_CC_OWNER_TOKEN` | Random, high-entropy owner bearer token used by the Forge UI |

Create a dedicated **account-owned API token** for this workflow. Use these account-scoped product permissions:

- **Workers: Admin** — required because this workflow creates `solomitch-command-center-api` if it does not already exist. Cloudflare requires product-level Admin to create a new Worker. This is the broadest permission in this token; keep it limited to the Workers product and this Cloudflare account.
- **D1: Edit** — required to list and create the dedicated Forge database and apply its migrations.
- **Workers R2 Storage: Edit** — required to check and create the private Forge bucket.

Do not grant Developer Platform Admin, account-wide administrator access, DNS, Pages, billing, or zone permissions. Cloudflare's current granular Wrangler authorization requires an account-owned token; API tokens do not support the platform-level Developer Platform roles. Once the Worker and both storage resources exist, a future deploy-only workflow could use a narrower Worker-level Editor token and omit the D1/R2 provisioning permissions, but this bootstrap workflow intentionally provisions those isolated resources itself.

Generate `FORGE_CC_OWNER_TOKEN` locally using a cryptographically secure random generator (at least 48 random bytes). Never paste it into chat, commit it, or add it to a source file. Create `FORGE_OPENAI_API_KEY` as a dedicated project key through OpenAI's secure key-management flow.

The workflow file must first be merged into the repository's default branch before GitHub exposes its `workflow_dispatch` entry in the Actions UI. The workflow itself always checks out `feat/command-center-agent-war-room`; merging the PR does not deploy the Worker or publish the Pages site. Deployment still requires the separate manual confirmation below.

To deploy: open **GitHub → Actions → Deploy Forge 27 Command Center API → Run workflow**, and enter exactly `DEPLOY_FORGE_27` in the confirmation field. The workflow checks the four required bootstrap secrets before provisioning anything. It installs the pinned `@cloudflare/puppeteer` runtime used by Forge Browser but leaves `FORGE_BROWSER_ENABLED=false` and does not set the egress-verification secret. Optional Claude and Gemini repository secrets are uploaded when present; they can also be added afterward as Worker secrets using Wrangler. It creates or reuses only the exact Forge database and private R2 bucket names, writes the D1 UUID into a temporary untracked Wrangler config, applies migrations, uploads configured provider keys and the owner token as Worker secrets, and deploys the Forge API.

The optional `FORGE_ANTHROPIC_API_KEY` and `FORGE_GEMINI_API_KEY` secrets are uploaded when present. The workflow refuses to proceed if the Wrangler config contains casino resource names or if the expected Forge resource names/bindings have changed. It never deploys the casino Worker, changes GitHub Pages, or modifies casino D1/R2 resources. The D1 ID is not committed back into the repository; the deployment config is generated on the ephemeral GitHub runner.
