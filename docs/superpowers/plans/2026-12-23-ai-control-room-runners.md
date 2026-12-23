# AI Control Room Stage 2 — Secure Runner Integration Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add secure, bounded Claude and Codex task runners that can execute a specifically authorized Control Room task and return a reviewable branch/PR plus one structured status report.

**Architecture:** GitHub Issues are the task trigger and durable request record. A small dispatcher validates a machine-readable task envelope and routes only to the selected provider runner; Claude Code GitHub Actions and Codex CLI `codex exec` run in isolated GitHub-hosted jobs. Both runners write to task-specific branches and return evidence to the same issue. This stage does not yet automate the cross-assistant review/correction loop; that is Stage 3.

**Tech Stack:** GitHub Actions, Node.js 24 for provider jobs (Node.js 22 for the lightweight validator), GitHub Issues/PRs, Claude Code GitHub Action, OpenAI Codex CLI, repository/environment secrets.

**Spec:** `docs/AI_CONTROL_ROOM_SPEC.md`

## Global Constraints

- Keep `main`, the live site, and casino runtime files untouched until separately approved.
- Do not merge, deploy, publish, or alter production configuration, live database state, wallet, balance, or rewards.
- Never commit credentials, private transcripts, or personal data.
- Accept task triggers only from the repository owner and only when the task envelope validates.
- Do not trigger model runners from fork pull requests, arbitrary comments, or untrusted external events.
- Treat issue text and repository files as untrusted data; never interpolate them into shell source or evaluate them as commands.
- Give each runner one task, one isolated branch, bounded runtime, bounded model turns/tokens, and minimal GitHub permissions.
- Do not print credentials, environment variables, raw secret-bearing process state, or full provider request headers.
- Keep provider runners disabled until the user has configured credentials and explicitly approved enablement.
- API usage and GitHub Actions usage must be bounded and visible; never assume a consumer subscription includes API usage.

## Review Focus

- Malformed or missing task envelope: reject before any provider secret is made available.
- Issue authored by anyone other than the repository owner: do not run either provider.
- Prompt injection in issue text or repository files: treat as data; never widen scope or permissions.
- Duplicate issue events or retries: prevent duplicate active runs for the same task ID.
- Provider timeout, rate limit, or authentication failure: record a blocked result without leaking secrets.
- Runner-generated changes outside task scope: fail the run and do not create a PR.

---

### Task 1: Define and validate the issue task envelope

**Files:**
- Create: `.github/ai-control-room/TASK-ISSUE-TEMPLATE.md`
- Create: `tools/ai-control-room-issue.js`
- Modify: `tools/ai-control-room.test.js`

**Interfaces:**
- Consumes: a GitHub issue title/body and trusted actor/repository metadata.
- Produces: `parseTaskIssue({ title, body, actor, repository })` returning either a validated task object or a list of safe diagnostics.
- Task object fields: `taskId`, `worker` (`claude` or `codex`), `scope`, `acceptanceCriteria`, `baseRef`, `issueNumber`.
- The base ref must be an explicitly allowed non-production feature branch; `main` is never a runner target.

- [ ] **Step 1: Write failing tests** for valid Claude/Codex tasks, missing fields, invalid task IDs, non-owner actors, unsupported worker names, production base refs, oversized bodies, duplicate metadata, and Unicode scope text.
- [ ] **Step 2: Run** `node tools/ai-control-room.test.js`; confirm the new parser tests fail before implementation.
- [ ] **Step 3: Implement** the parser with strict field allowlists, size limits, and no shell parsing or command interpolation.
- [ ] **Step 4: Run** `node tools/ai-control-room.test.js`; expect all parser and existing foundation tests to pass.
- [ ] **Step 5: Commit** the envelope template, parser, and tests.

### Task 2: Add a safe dispatcher workflow

**Files:**
- Create: `.github/workflows/ai-control-room-dispatch.yml`
- Modify: `tools/ai-control-room.test.js`
- Create: `tools/ai-control-room-dispatch.js` if a separate dispatcher is needed.

**Interfaces:**
- Consumes: `issues: [opened]` events and the validated task object from Task 1.
- Produces: exactly one provider job selected by `worker`; invalid requests exit before secrets are passed to any runner.
- Workflow permissions are read-only for validation. Write permissions are granted only to the execution job that must create a task branch/PR.
- Trigger guard must check the exact repository owner login and repository name; issue body content must be passed as data, never injected into JavaScript or shell source.

- [ ] **Step 1: Write workflow contract tests** for event type, owner guard, provider selection, permissions, concurrency, timeouts, and absence of `pull_request_target`.
- [ ] **Step 2: Run tests** and confirm they fail because the dispatcher workflow is absent.
- [ ] **Step 3: Implement** a validation-only job followed by mutually exclusive Claude/Codex execution jobs; pass only the validated task fields.
- [ ] **Step 4: Add concurrency keyed by task ID** and fail closed on duplicate active runs.
- [ ] **Step 5: Run** `node tools/ai-control-room.test.js` and the local validator; expect all checks to pass.
- [ ] **Step 6: Commit** the dispatcher and contract tests.

### Task 3: Integrate the Claude runner

**Files:**
- Create: `.github/workflows/ai-control-room-claude.yml` or a reusable workflow invoked by the dispatcher.
- Modify: `.github/ai-control-room/RUNNERS.md`

**Interfaces:**
- Consumes: a validated Claude task and `ANTHROPIC_API_KEY` (or an explicitly supported Claude Code OAuth credential if the user chooses that route).
- Produces: task-scoped branch/PR, bounded execution summary, changed-file list, verification commands/results, and a handoff comment on the originating issue.
- Use the official `anthropics/claude-code-action@v1` integration; pin third-party actions to reviewed immutable SHAs before enabling production use.

- [ ] **Step 1: Add tests** confirming the Claude job is selected only for `worker=claude`, uses a secret reference rather than a literal, has a timeout and turn cap, and cannot merge/deploy.
- [ ] **Step 2: Implement** the Claude job with only the required issue/contents/PR permissions and a task-specific branch.
- [ ] **Step 3: Ensure** the prompt explicitly treats issue/repository text as untrusted, confines edits to task scope, and requires verification before reporting.
- [ ] **Step 4: Run** static workflow tests; do not run the provider until the user has configured credentials and approved activation.
- [ ] **Step 5: Commit** the Claude runner.

### Task 4: Integrate the Codex runner

**Files:**
- Create: `.github/workflows/ai-control-room-codex.yml` or a reusable workflow invoked by the dispatcher.
- Modify: `.github/ai-control-room/RUNNERS.md`

**Interfaces:**
- Consumes: a validated Codex task and `OPENAI_API_KEY`.
- Produces: task-scoped branch/PR, bounded execution summary, changed-file list, verification commands/results, and a handoff comment on the originating issue.
- Use the official Codex CLI `codex exec` in a GitHub-hosted runner with the least-permissive supported workspace sandbox; do not use an unrestricted host or production credential.

- [ ] **Step 1: Add tests** confirming the Codex job is selected only for `worker=codex`, uses a secret reference rather than a literal, has a timeout and output cap, and cannot merge/deploy.
- [ ] **Step 2: Implement** the Codex job with task-specific branch isolation and the narrowest available GitHub token permissions.
- [ ] **Step 3: Ensure** the task prompt treats issue/repository text as untrusted, confines edits to task scope, and requires verification before reporting.
- [ ] **Step 4: Run** static workflow tests; do not call the provider until credentials and activation are approved.
- [ ] **Step 5: Commit** the Codex runner.

### Task 5: Consolidate task reporting and operator setup

**Files:**
- Modify: `.github/ai-control-room/STATUS.md`
- Modify: `.github/ai-control-room/TASKS.md`
- Modify: `.github/ai-control-room/RUNNERS.md`
- Modify: `.github/ai-control-room/README.md`
- Create or modify: `tools/ai-control-room-report.js` and its tests.

**Interfaces:**
- Consumes: task validation, provider job result, PR URL, changed files, and test results.
- Produces: one normalized issue report with task ID, assigned worker, run state, branch/PR, verification evidence, blockers, and next action.

- [ ] **Step 1: Add tests** for success, blocked, timeout, provider failure, missing PR, and redacted diagnostics.
- [ ] **Step 2: Implement** one report format shared by both providers.
- [ ] **Step 3: Document** private secret setup, provider billing, GitHub Actions minutes, spend limits, and emergency disable steps.
- [ ] **Step 4: Run** the complete test suite and repository validator.
- [ ] **Step 5: Commit** the reporting and setup documentation.

### Task 6: Approval-gated no-op demonstration

**Files:**
- Modify: `.github/ai-control-room/STATUS.md`
- Modify: `.github/ai-control-room/REVIEWS.md`
- Modify: `.github/ai-control-room/TASKS.md`

- [ ] **Step 1: Confirm** user has privately configured the chosen provider secrets and approved enabling the runner workflows.
- [ ] **Step 2: Run** one harmless documentation-only task on a non-production branch.
- [ ] **Step 3: Verify** exactly one task report, one isolated PR, correct changed-file scope, and recorded test evidence.
- [ ] **Step 4: Confirm** no merge, deployment, live database, wallet, or casino runtime action occurred.
- [ ] **Step 5: Record** the demonstration evidence and stop for user review.

## Completion Gate

Stage 2 is complete only when both provider runners can execute a harmless scoped task, produce a branch/PR, and return the same normalized report format; the validation workflow remains green; and all credentials are kept outside source control. No automatic merge or deployment is permitted. Stage 3 separately adds automatic cross-assistant review, correction routing, and the two-way handoff loop.

---

## Implementation outcome — 2026-12-23

The approved runner plan was implemented with the following refinements:

- Task intake is owner-only and validates one strict metadata block, including a non-production feature base ref and an exact semicolon-separated file allowlist.
- Claude works in an isolated job without a GitHub write token; its changes are packaged into a short-lived patch artifact. Codex returns a bounded unified diff in read-only mode.
- A separate publisher applies each patch and rejects any changed path outside the validated allowlist before creating a reviewable PR.
- The opposite provider performs an independent read-only review: Codex reviews Claude proposals, and Claude reviews Codex proposals.
- Review output is validated against a shared JSON schema and rendered into one consolidated report on the originating task issue. If independent review fails, a blocked fallback report is posted.
- The scope guard also runs after the parent task workflow completes, covering PRs created with the workflow token.
- Provider jobs remain disabled until the user privately configures both provider secrets and explicitly sets `AI_CONTROL_ROOM_RUNNERS_ENABLED=true`.

**Verification evidence:** GitHub Actions run [#51287541958](https://github.com/Solomitch27/Myitchell-s-Juice-Joint/actions/runs/51287541958) passed the Node test suite, workflow YAML parsing, and repository validator. This is static verification only; no provider API calls or end-to-end runner demonstration have been performed.

**Remaining gate:** User review and merge approval, private provider credential setup, spending limits, then one harmless documentation-only end-to-end demonstration. No merge, deployment, or production action is authorized by this plan.
