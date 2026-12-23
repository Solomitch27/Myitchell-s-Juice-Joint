"use strict";
const tick = String.fromCharCode(96);
const SEVERITIES = new Set(["critical", "high", "medium", "low", "info"]);
const VERDICTS = new Set(["approve", "changes_requested", "blocked"]);
function safe(value, limit = 1200) {
  return String(value == null ? "" : value)
    .replace(/\b(?:sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/g, "[REDACTED]")
    .replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, limit)
    .replace(new RegExp(tick, "g"), "\\" + tick);
}
function parseReview(raw) {
  if (typeof raw !== "string" || raw.length > 50000) throw new Error("review output is missing or too large");
  let value;
  try { value = JSON.parse(raw.trim()); } catch { throw new Error("review output is not valid JSON"); }
  if (!value || typeof value.summary !== "string" || !Array.isArray(value.findings) ||
      !Array.isArray(value.verification) || !Array.isArray(value.blockers) || !VERDICTS.has(value.verdict) ||
      value.findings.length > 50 || value.verification.length > 50 || value.blockers.length > 50) {
    throw new Error("review output does not match the required schema");
  }
  for (const finding of value.findings) {
    if (!finding || !SEVERITIES.has(finding.severity) || typeof finding.file !== "string" ||
        !(finding.line === null || (Number.isInteger(finding.line) && finding.line >= 1)) ||
        typeof finding.finding !== "string" || typeof finding.recommendation !== "string") {
      throw new Error("review finding is malformed");
    }
  }
  if (value.verification.some(item => typeof item !== "string") || value.blockers.some(item => typeof item !== "string")) {
    throw new Error("review lists must contain text only");
  }
  return value;
}
function buildReviewReport({ taskId, worker, reviewer, prUrl, changedPaths = [], review, diffTruncated = false }) {
  if (!/^JJ-\d{8}-\d{3}$/.test(taskId || "")) throw new Error("task ID is invalid");
  if (!["claude", "codex"].includes(worker) || !["claude", "codex"].includes(reviewer) || worker === reviewer) {
    throw new Error("worker and independent reviewer must be different providers");
  }
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/pull\/\d+$/.test(prUrl || "")) {
    throw new Error("pull request URL is invalid");
  }
  const parsedInput = typeof review === "string" ? parseReview(review) : review;
  const parsed = diffTruncated
    ? { ...parsedInput, verdict: "blocked", blockers: [...parsedInput.blockers, "The pull-request diff exceeded the review context limit and was truncated."] }
    : parsedInput;
  const files = Array.isArray(changedPaths) ? changedPaths.slice(0, 50).map(file => "- " + tick + safe(file, 240) + tick).join("\n") : "";
  const findings = parsed.findings.length
    ? parsed.findings.map((item, index) => {
        const line = item.line == null ? "" : ":" + item.line;
        return (index + 1) + ". **" + item.severity.toUpperCase() + "** — " + tick + safe(item.file, 240) + line + tick +
          "\n   " + safe(item.finding) + "\n   Recommendation: " + safe(item.recommendation);
      }).join("\n")
    : "No actionable findings recorded.";
  const list = values => values.length ? values.map(value => "- " + safe(value)).join("\n") : "- None recorded.";
  return [
    "## AI Control Room — consolidated task report", "",
    "- **Task:** " + tick + taskId + tick,
    "- **Implementer:** " + worker,
    "- **Independent reviewer:** " + reviewer,
    "- **Review verdict:** **" + parsed.verdict.replaceAll("_", " ").toUpperCase() + "**",
    "- **Pull request:** <" + prUrl + ">", "",
    "### Changed files", files || "- None recorded.", "",
    "### Reviewer summary", safe(parsed.summary), "",
    "### Findings", findings, "",
    "### Verification evidence", list(parsed.verification), "",
    "### Blockers", list(parsed.blockers), "",
    "### Next action",
    parsed.verdict === "approve"
      ? "The proposal is ready for user review. It has not been merged or deployed."
      : parsed.verdict === "changes_requested"
        ? "Address the findings on a new task/branch, then request another independent review. Nothing was merged or deployed."
        : "Resolve the blockers and rerun the independent review. Nothing was merged or deployed."
  ].join("\n");
}
function main(env = process.env) {
  const decode = value => value ? JSON.parse(Buffer.from(value, "base64").toString("utf8")) : [];
  const report = buildReviewReport({
    taskId: env.TASK_ID, worker: env.WORKER, reviewer: env.REVIEWER, prUrl: env.PR_URL,
    changedPaths: decode(env.CHANGED_PATHS_B64), review: env.REVIEW_JSON,
    diffTruncated: env.DIFF_TRUNCATED === "true"
  });
  process.stdout.write(report);
}
module.exports = { safe, parseReview, buildReviewReport };
if (require.main === module) main();
