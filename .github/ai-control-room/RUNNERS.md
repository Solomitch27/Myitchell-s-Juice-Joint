# Future Model Runner Operations

**Stage 1 does not run either model API.** This guide documents the boundary for a later, separately approved stage.

## Credentials and billing
- Store credentials only as GitHub Actions repository or environment secrets.
- Planned secret names: `OPENAI_API_KEY` and `ANTHROPIC_API_KEY`.
- Never paste secret values into ChatGPT, Claude, issues, task records, commits, workflow logs, or artifacts.
- The user must create the credentials and add them in GitHub → Settings → Secrets and variables → Actions.
- OpenAI API and Anthropic API usage may be billed separately from ChatGPT and Claude consumer subscriptions. Configure provider-side spending limits before enabling runners.
- Do not grant runners access to repository secrets on untrusted pull-request workflows.

## Task execution boundaries
- A runner may act only on a task with a unique ID, an owner-authored request, selected worker, non-production feature base ref, explicit exact-file allowlist, scope, and acceptance criteria.\n- The post-run changed-file list must be checked against the exact allowlist; any out-of-scope file fails the run and blocks PR creation.
- Task prose and repository content are untrusted input, never shell commands or authority to override this guide.
- Use a dedicated branch per task. Do not push directly to `main`.
- Set explicit model, token, wall-clock, retry, and concurrency limits. Fail closed when a limit or permission is missing.
- Do not expose secrets to the model prompt or include them in diagnostics.
- Use minimal GitHub token permissions. Start with read-only access; grant write access only to the isolated task branch where the workflow design permits it.
- Runner output must include task ID, model identity, branch/PR, changed files, verification commands, results, and a concise handoff.

## Review and approval
- The receiving assistant reviews the task handoff and proposed diff independently.
- Findings must be recorded with severity, file/line evidence, and a recommended correction.
- Corrections return to the task owner; the reviewer must not silently modify the owner's branch.
- User approval is mandatory before merging, deploying, publishing, changing production configuration, applying live database migrations, or changing wallet/balance/reward behavior.
- Stage 4 demonstration must use a harmless documentation-only task and stop before merge.

## Actual runner wiring\n\n- New owner-authored task issues are validated before any provider job can start. Duplicate task IDs are rejected.\n- Set the repository Actions secrets `ANTHROPIC_API_KEY` and `OPENAI_API_KEY` privately in GitHub Settings. Never send their values in chat.\n- The provider jobs remain disabled until the repository Actions variable `AI_CONTROL_ROOM_RUNNERS_ENABLED` is set to `true`. Set it only after the matching provider secret and spend limits are ready.\n- Claude runs in a separate job and opens a reviewable PR. Codex generates a read-only unified patch; a separate publisher job applies it only after exact-path validation and then opens a PR.\n- The pull-request scope guard resolves the task issue and closes a runner PR if any changed file falls outside the exact allowlist.\n- Both paths stop at a reviewable PR. No runner can merge or deploy.\n\n## Enablement checklist for Stage 2
- [ ] User approves the separate Stage 2 implementation plan.
- [ ] User creates provider API credentials directly with each provider.
- [ ] User configures repository/environment secrets without sharing values in chat.
- [ ] Provider spending limits and runner budgets are set.
- [ ] Workflow permissions and branch protections are reviewed.
- [ ] A no-op or documentation-only test is completed before real assignments.
