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
- **Status:** in_review
- **Created:** 2026-12-22
- **Updated:** 2026-12-23
- **Scope:** Establish the Stage 1 shared coordination records, validator, GitHub Actions check, and secure runner handoff guide.
- **Out of scope:** Model API execution, automated merge, deployment, production configuration, live database changes, and casino runtime changes.
- **Dependencies:** Approved AI Control Room design and implementation plan.
- **Branch or PR:** feature/ai-control-room-foundation
- **Acceptance criteria:** All seven shared records exist; malformed task metadata is rejected with file/line diagnostics; Unicode prose is accepted; workflow uses read-only permissions and no secrets; runner guide documents safe credential handling and user approval gates.
- **Verification:** Pending final GitHub Actions run.
- **Evidence:** Commits on feature/ai-control-room-foundation; workflow .github/workflows/ai-control-room-check.yml.
- **Next action:** Review the final workflow run and prepare a reviewable handoff for the user.
