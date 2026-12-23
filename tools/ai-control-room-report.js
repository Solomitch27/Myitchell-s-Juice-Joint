"use strict";

const VALID_STATES = new Set(["queued", "running", "blocked", "in_review", "complete", "failed"]);

function safeText(value, maxLength = 500) {
  return String(value == null ? "" : value)
    .replace(/\b(?:sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "[REDACTED]")
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength)
    .replace(/`/g, "\\`");
}

function list(items, render = safeText) {
  if (!Array.isArray(items) || items.length === 0) return "- None recorded.";
  return items.slice(0, 50).map(item => "- " + render(item)).join("\n");
}

function buildTaskReport(input = {}) {
  const taskId = /^JJ-\d{8}-\d{3}$/.test(input.taskId || "") ? input.taskId : "Unknown task";
  const worker = ["claude", "codex"].includes(input.worker) ? input.worker : "unknown";
  const state = VALID_STATES.has(input.state) ? input.state : "failed";
  const branch = safeText(input.branch || "—", 200);
  const prUrl = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+$/.test(input.prUrl || "")
    ? input.prUrl
    : "No pull request created.";
  const changed = Array.isArray(input.changedPaths) ? input.changedPaths.slice(0, 50).map(value => "`" + safeText(value, 240) + "`") : [];
  const verification = Array.isArray(input.verification) ? input.verification : [];
  const blockers = Array.isArray(input.blockers) ? input.blockers : [];

  return [
    "## AI Control Room task report",
    "",
    "- **Task:** `" + taskId + "`",
    "- **Worker:** " + worker,
    "- **State:** " + state,
    "- **Branch:** " + branch,
    "- **Pull request:** " + (prUrl === "No pull request created." ? prUrl : "<" + prUrl + ">"),
    "",
    "### Changed files",
    list(changed, value => value),
    "",
    "### Verification",
    list(verification),
    "",
    "### Blockers",
    list(blockers),
    "",
    "### Next action",
    safeText(input.nextAction || "Await user review.", 1000)
  ].join("\n");
}

module.exports = { buildTaskReport, safeText, VALID_STATES };
