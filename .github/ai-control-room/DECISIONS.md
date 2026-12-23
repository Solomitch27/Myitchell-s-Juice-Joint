# Decisions

Record durable project decisions here. Newest decisions should be added at the top.

## Decision record template
### DEC-YYYYMMDD-###
- **Date:** YYYY-MM-DD
- **Decision owner:** User / ChatGPT / Claude
- **Decision:** What was decided.
- **Reason:** Why this direction was selected.
- **Alternatives considered:** Other viable approaches.
- **Scope affected:** Files, workflows, or systems.
- **Approval:** User-approved / Assistant ruling / Pending.
- **Revisit when:** Conditions that would justify reconsideration.

## Decisions
### DEC-20261222-001 — GitHub-backed AI Control Room
- **Date:** 2026-12-22
- **Decision owner:** User
- **Decision:** Use GitHub as the shared source of truth for assistant task routing, handoffs, and reviews.
- **Reason:** Avoid manual copying of conversation text and keep a durable, auditable project record.
- **Alternatives considered:** Manual chat copy/paste; separate coordination service.
- **Scope affected:** `.github/ai-control-room/`, GitHub Actions, future API runners.
- **Approval:** User-approved direction.
- **Revisit when:** GitHub-based coordination proves insufficient or introduces unacceptable friction.
