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
_No active tasks._
