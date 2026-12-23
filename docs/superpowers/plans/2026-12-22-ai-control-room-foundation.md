# AI Control Room Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Establish a GitHub-backed shared coordination workspace that lets ChatGPT and Claude exchange task-scoped work and review notes without requiring API credentials.

**Architecture:** Store human-readable coordination records under `.github/ai-control-room/` and validate their required headings and task metadata in a small Node.js check. Add a dedicated GitHub Actions workflow that runs the validator on relevant pull requests and pushes; do not invoke model APIs in this stage.

**Tech Stack:** Markdown, Node.js, GitHub Actions, existing repository test conventions.

**Spec:** `docs/AI_CONTROL_ROOM_SPEC.md`

## Global Constraints

- `main` and the live casino remain untouched; all work stays on the feature branch until separately approved.
- Stage 1 must work with no Claude or OpenAI API credentials configured.
- No automatic merges, deployments, production configuration changes, or live database changes.
- Never commit credentials, tokens, private conversation transcripts, or personal data.
- Do not change casino runtime files, wallet logic, game logic, or existing visual assets.
- Use task IDs and explicit acceptance criteria for every actionable task.

## Review Focus

- Malformed or incomplete task entries must fail validation with a useful file-and-line diagnostic.
- Empty coordination files must remain valid starter templates, while non-empty records must follow the documented format.
- Markdown containing punctuation, code spans, or Unicode names must not be misparsed by the validator.
- Pull requests that do not touch control-room files must not trigger unnecessary validation work.
- Untrusted task text must never be interpreted as workflow commands or shell input.

---

### Task 1: Define the shared coordination record templates

**Files:**
- Create: `.github/ai-control-room/README.md`
- Create: `.github/ai-control-room/INBOX.md`
- Create: `.github/ai-control-room/TASKS.md`
- Create: `.github/ai-control-room/DECISIONS.md`
- Create: `.github/ai-control-room/REVIEWS.md`
- Create: `.github/ai-control-room/STATUS.md`
- Create: `.github/ai-control-room/HANDOFF.md`

**Interfaces:**
- Consumes: `docs/AI_CONTROL_ROOM_SPEC.md`.
- Produces: stable Markdown headings and entry fields for the validator in Task 2 and future model runners.

- [ ] **Step 1: Write the record-format checks** in `tools/ai-control-room.test.js` for required template headings, task metadata fields, and safe empty starter states.
- [ ] **Step 2: Run the new checks** and confirm they fail because the control-room templates do not exist yet.
- [ ] **Step 3: Create the seven Markdown templates** with the exact fields documented in the spec: task ID, owner, status, scope, acceptance criteria, branch/PR, evidence, next action, and timestamps where applicable.
- [ ] **Step 4: Run the record-format checks** and confirm all template checks pass.
- [ ] **Step 5: Commit** the templates and tests.

### Task 2: Add a deterministic control-room validator

**Files:**
- Create: `tools/ai-control-room-check.js`
- Modify: `tools/ai-control-room.test.js`

**Interfaces:**
- Consumes: the seven Markdown files from Task 1.
- Produces: a Node.js command that exits 0 when records are valid and non-zero with actionable diagnostics when invalid.

- [ ] **Step 1: Add failing tests** for missing required files, malformed task IDs, missing owner/status/scope/acceptance criteria, and valid Unicode/punctuation in prose.
- [ ] **Step 2: Run the tests** and confirm the validator is not yet implemented.
- [ ] **Step 3: Implement** `validateControlRoom(rootDir: string): { errors: string[] }` in `tools/ai-control-room-check.js`; parse only the documented headings and metadata, and never execute or interpolate record content.
- [ ] **Step 4: Add a CLI entry point** that prints each diagnostic and exits non-zero on errors.
- [ ] **Step 5: Run the full validator test file** and confirm all tests pass.
- [ ] **Step 6: Commit** the validator and tests.

### Task 3: Wire validation into GitHub Actions

**Files:**
- Create: `.github/workflows/ai-control-room-check.yml`
- Modify: `tools/ai-control-room.test.js` only if workflow contract tests are supported by the existing test style.

**Interfaces:**
- Consumes: `node tools/ai-control-room-check.js`.
- Produces: a pull-request and branch-push check limited to control-room/spec/validator paths.

- [ ] **Step 1: Define workflow expectations** in a test or static assertion: read-only permissions, relevant path filters, Node runtime setup, and validator invocation.
- [ ] **Step 2: Run the expectation check** and confirm the workflow file is absent.
- [ ] **Step 3: Create** `.github/workflows/ai-control-room-check.yml` with least-privilege read-only permissions, path filters for control-room files and validator code, and a single validator step. Do not configure secrets or API calls.
- [ ] **Step 4: Run all AI Control Room tests and the validator CLI** locally or in the available execution environment; record exactly which commands ran and their results.
- [ ] **Step 5: Commit** the workflow and checks.

### Task 4: Document the secure runner handoff boundary

**Files:**
- Create: `.github/ai-control-room/RUNNERS.md`
- Modify: `.github/ai-control-room/README.md`

**Interfaces:**
- Consumes: the coordination templates and the Stage 2/3 architecture in `docs/AI_CONTROL_ROOM_SPEC.md`.
- Produces: an operator guide for future Claude/OpenAI runners, secret names, permission boundaries, and manual enablement. This task does not implement or invoke runners.

- [ ] **Step 1: Add failing documentation assertions** for no-secret-in-chat guidance, GitHub Actions secret storage, API cost warning, task scoping, and user approval gates.
- [ ] **Step 2: Run the assertions** and confirm the runner guide is absent.
- [ ] **Step 3: Write** `RUNNERS.md` describing future secret setup without including actual secret values, separate API billing, branch isolation, bounded retries/timeouts, review handoffs, and prohibited automatic actions.
- [ ] **Step 4: Link the guide** from the control-room README.
- [ ] **Step 5: Run the documentation assertions** and confirm they pass.
- [ ] **Step 6: Commit** the runner boundary documentation.

## Completion Gate

Stage 1 is complete only when the control-room records exist, the validator and tests pass, the GitHub Actions workflow is present and has a successful run, and the branch diff contains no casino runtime or production changes. Do not merge or deploy. Stage 2 requires a separate implementation plan and explicit user review before API runner work begins.
