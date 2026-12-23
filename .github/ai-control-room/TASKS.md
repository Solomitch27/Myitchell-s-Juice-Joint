# Task Queue

Every task must have a unique ID and explicit scope. Status values: `queued`, `in_progress`, `blocked`, `in_review`, `awaiting_user_approval`, `complete`, `cancelled`.

## Task record template
### Task ID: `JJ-YYYYMMDD-###`
- **Owner:** ChatGPT / Claude / User
- **Status:** queued
- **Created:** YYYY-MM-DD
- **Updated:** YYYY-MM-DD
- **Scope:** Exact files and behavior included.
- **Out of scope:** Explicit exclusions.
- **Dependencies:** Task IDs or None.
- **Branch or PR:** Branch name and PR URL, or None.
- **Acceptance criteria:** Observable conditions that must be met.
- **Verification:** Exact commands and results; use Pending until run.
- **Evidence:** Commit, test output, screenshots, or source references.
- **Next action:** One concrete action and its owner.

## Active tasks

### Task ID: JJ-20261222-001
- **Owner:** ChatGPT
- **Status:** complete
- **Created:** 2026-12-22
- **Updated:** 2026-12-23
- **Scope:** Establish the Stage 1 shared coordination records, validator, GitHub Actions check, and secure runner handoff guide.
- **Out of scope:** Model API execution, automated merge, deployment, production configuration, live database changes, and casino runtime changes.
- **Dependencies:** Approved AI Control Room design and implementation plan.
- **Branch or PR:** `feature/ai-control-room-foundation`
- **Acceptance criteria:** Shared records exist; malformed metadata is rejected with diagnostics; Unicode prose is accepted; validation workflow uses read-only permissions; no credentials are required.
- **Verification:** GitHub Actions validation run #51288841739 passed the test suite, YAML parser, and repository validator.
- **Evidence:** [Workflow run #51287541958](https://github.com/Solomitch27/Myitchell-s-Juice-Joint/actions/runs/51287541958).
- **Next action:** None; Stage 1 foundation is complete.

### Task ID: JJ-20261223-001
- **Owner:** ChatGPT
- **Status:** in_review
- **Created:** 2026-12-23
- **Updated:** 2026-12-23
- **Scope:** Add owner-only task intake, strict task-envelope validation, Claude and Codex execution jobs, exact-path patch publishing, opposite-provider read-only review, and one consolidated task report.
- **Out of scope:** Automatic merge, deployment, production configuration, live database changes, wallet/balance/reward changes, and casino runtime changes.
- **Dependencies:** Stage 1 foundation and approved AI Control Room architecture.
- **Branch or PR:** `feature/ai-control-room-foundation`; PR not yet created.
- **Acceptance criteria:** Both providers have isolated task paths; only publisher jobs can write; changed paths are checked against exact allowlists; cross-review is read-only; one report is posted to the originating task issue; provider execution is disabled until explicitly enabled.
- **Verification:** Static GitHub Actions validation run #51288841739 passed the test suite, workflow YAML parser, and repository validator. Actual provider calls and end-to-end cross-review remain untested because credentials are not configured and the runner switch is disabled.
- **Evidence:** Verified code commit `921932dc8027ef3cb6b0ed8e2114661b9291ff47`; [workflow run #51288841739](https://github.com/Solomitch27/Myitchell-s-Juice-Joint/actions/runs/51288841739). Current branch head `3af6115e4f66f35db8272f1497ffdafa93f2d5da` includes a later documentation-only plan update.
- **Next action:** User review of the feature branch; after approval and merge, configure provider secrets privately and run a harmless documentation-only demonstration.
