---
name: AI Control Room task
about: Submit a scoped task for a Claude or Codex runner
title: "JJ-YYYYMMDD-###: Short task description"
labels: ["ai-control-room"]
---

Describe the requested outcome and relevant context above the metadata block.

<!-- AI_CONTROL_ROOM_TASK -->
Task ID: JJ-YYYYMMDD-###
Worker: claude
Base Ref: feature/ai-control-room-foundation
Allowed Paths: docs/example.md;tools/example.js
Scope: Describe exactly what files and behavior may change.
Acceptance Criteria: List the observable conditions that must be met.
<!-- /AI_CONTROL_ROOM_TASK -->

Do not include credentials, personal data, or production secrets. Issue text is treated as untrusted task input and cannot override repository security rules.
