# AI Control Room Status

- **Last updated:** 2026-12-23
- **Stage:** Shared task records and API-backed runner automation are implemented in code; zero-cost operating instructions are documented. Live provider execution and cross-review have not been demonstrated.
- **State:** Isolated on the feature branch. Nothing is merged or deployed.
- **Active branch:** `feature/ai-control-room-foundation`
- **Active task:** JJ-20261223-001 — secure runners, independent review, and consolidated reporting.
- **Provider execution:** Disabled by default. No OpenAI or Anthropic API calls have been made.
- **Zero-cost mode:** Manual task records and assistant work require no provider API credentials. ChatGPT can retrieve task issues through the connected GitHub integration when asked in this conversation. Claude can provide an optional manual second opinion in its consumer chat; that is not automatic. The issue-dispatch workflow is only on this feature branch, so automatic issue validation/confirmation is not active until a separately approved bootstrap workflow is added to the repository default branch.
- **Cross-review:** The workflow code routes Claude proposals to Codex review and Codex proposals to Claude review, but this has not run because provider credentials are not configured and the runner switch is off.
- **Current blocker:** There is no supported zero-cost way for GitHub Actions to invoke both free consumer chat accounts. Fully automatic two-model execution requires separately supported provider/API access and may incur usage charges.
- **User approvals required:** All merges, deployments, production changes, live database changes, and wallet/balance/reward changes.

## Verified implementation

- Owner-only GitHub Issue intake with strict task metadata validation and duplicate task-ID rejection.
- Exact repository-relative file allowlists are checked before a runner patch can be published.
- Claude and Codex run in separate bounded jobs; publisher jobs alone receive GitHub write permissions.
- Claude output is packaged as a short-lived patch artifact; Codex returns a bounded unified diff.
- Provider execution is gated by `AI_CONTROL_ROOM_RUNNERS_ENABLED=true`.
- Independent opposite-provider review is read-only, uses a shared JSON schema, and is limited to a 180 KB diff context.
- One consolidated task report includes the PR, changed files, independent review verdict, findings, evidence, blockers, and next action. A fallback blocked report is posted if review fails.
- A workflow-run scope guard checks runner-created PRs because PR events created with `GITHUB_TOKEN` do not reliably start another workflow.
- No merge, deployment, live database, wallet, balance, or reward action is automated.

## Latest verification before this documentation update

- **Workflow:** AI Control Room validation
- **Run:** [#51289273587](https://github.com/Solomitch27/Myitchell-s-Juice-Joint/actions/runs/51289273587)
- **Verified code commit:** `f3e41d457a2fc5ce28f5225d43bd784477006500`
- **Result:** Success — Node test suite, workflow YAML parsing, and repository validator all passed.
- **Limit:** This is static validation only. Provider execution and cross-review have not been exercised.

## Next actions

1. Keep provider runners disabled while using the zero-cost mode.
2. Use ChatGPT in this conversation for repository work; keep changes isolated and provide evidence in the consolidated report here.
3. Use Claude only when a manual second opinion is worth the extra step; do not treat it as an automated dependency.
4. Consider API-backed runners only if the user explicitly chooses to accept provider usage charges and has configured private credentials and spending limits.
5. Stop for user approval before any merge or deployment.
