# AI Control Room Runner Operations

**Current state:** Provider runner workflows are implemented on the isolated feature branch but remain disabled. The current zero-cost mode does not call either model through GitHub Actions. No provider API calls have been made.

## Zero-cost mode (current recommendation)

- Keep `AI_CONTROL_ROOM_RUNNERS_ENABLED` unset or set to `false`.
- Create task issues with `Worker: manual` (the feature-branch issue template defaults to this). The issue is the durable task record and can be retrieved by ChatGPT through the connected GitHub integration; no API key, provider secret, or paid AI plan is needed for this manual path. Automatic issue validation/confirmation is **not active yet**: GitHub requires the `issues` workflow to exist on the repository default branch, while this implementation remains on the feature branch. Do not describe the intake smoke test as passed.
- Do not add `OPENAI_API_KEY` or `ANTHROPIC_API_KEY` for this mode.
- ChatGPT can work against the shared GitHub repository through its connected GitHub integration and report results in the existing ChatGPT conversation.
- Claude's free consumer chat can be used as an optional manual second opinion, but it is not callable by GitHub Actions and is not part of an automatic cross-review loop.
- Do not automate browser sessions or reuse consumer login cookies as a substitute for a supported API. That would be fragile and could expose account sessions.

This is the only honest no-extra-provider-cost operating mode currently available. It preserves the shared task records and repository safeguards without claiming that two free chat accounts are automatically connected.

## Credentials and billing (future API-backed mode only)

- Store credentials only as GitHub Actions repository or environment secrets.
- Secret names: `OPENAI_API_KEY` and `ANTHROPIC_API_KEY`.
- Never paste secret values into ChatGPT, Claude, issues, task records, commits, workflow logs, or artifacts.
- Add credentials privately in GitHub → Settings → Secrets and variables → Actions.
- OpenAI API and Anthropic API usage may be billed separately from ChatGPT and Claude consumer subscriptions. Configure provider-side spending limits before enabling runners.
- Do not grant runners access to repository secrets on untrusted pull-request workflows.

## Enablement switch

The provider jobs run only when the repository Actions variable `AI_CONTROL_ROOM_RUNNERS_ENABLED` is exactly `true`.

1. Review and merge the Control Room feature branch only after reviewing its pull request.
2. Add only the provider secret(s) required for the selected runner and its reviewer.
3. Set provider spending limits and review GitHub Actions permissions/minute usage.
4. Set repository variable `AI_CONTROL_ROOM_RUNNERS_ENABLED=true` only when ready to activate.
5. Set it back to `false` or remove it to disable provider execution immediately.

If the switch is off, a valid task issue receives a waiting-state comment and no model API is called. The workflow is not a free proxy to either consumer chat product.

## Task execution boundaries

- New task issues must be authored by the repository owner and contain one valid metadata block.
- Each task must include a unique ID, selected worker, non-production feature base ref, explicit exact-file allowlist, scope, and acceptance criteria.
- Duplicate task IDs are rejected before any provider secret is made available.
- Claude runs in an isolated workspace with no GitHub write token, packages only allowlisted changes, and uploads a short-lived patch artifact. A separate publisher job applies it only after exact-path validation, then opens a reviewable PR.
- Codex runs read-only and returns a bounded unified patch. A separate publisher job applies the patch only after exact-path validation, then opens a reviewable PR.
- Only publisher jobs receive GitHub write permissions; provider API keys are confined to their respective execution jobs.
- The pull-request scope guard checks direct PR events and also runs after the task workflow completes, because PRs created with GitHub's short-lived workflow token do not reliably trigger a second workflow directly. It resolves the source task issue and closes a runner PR if any changed file falls outside the exact allowlist.
- Both providers use the same normalized report format: task ID, model identity, state, branch/PR, changed files, verification, blockers, and next action. Secret-like strings are redacted before the report is written.
- No runner can merge, deploy, publish, or change live database, wallet, balance, or reward behavior.

## Review and approval

- Every Claude proposal is independently reviewed by Codex; every Codex proposal is independently reviewed by Claude. The reviewer runs read-only and cannot change the proposed branch.
- Review context includes the validated task envelope and PR diff, capped at 180 KB. A truncated diff must produce a blocked verdict rather than a false approval.
- Both reviewers return a shared structured review schema. The system posts one consolidated task report to the originating task issue, including the PR, changed files, reviewer verdict, findings, verification evidence, blockers, and next action. If review execution fails, a fallback blocked report is posted.
- The receiving assistant reviews the task handoff and proposed diff independently.
- Findings must be recorded with severity, file/line evidence, and a recommended correction.
- Corrections return to the task owner; the reviewer must not silently modify the owner's branch.
- User approval is mandatory before merging, deploying, publishing, changing production configuration, applying live database migrations, or changing wallet/balance/reward behavior.
- The first live demonstration must use a harmless documentation-only task and stop before merge.

## Emergency disable

Set `AI_CONTROL_ROOM_RUNNERS_ENABLED` to `false` or remove the variable. This prevents future Claude and Codex execution jobs from starting. Any already-running job must be cancelled from GitHub Actions; changing the variable does not terminate a job already in progress.
