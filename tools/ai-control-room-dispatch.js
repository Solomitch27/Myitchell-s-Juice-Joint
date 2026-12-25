"use strict";
const fs = require("node:fs");
const { parseTaskIssue } = require("./ai-control-room-issue.js");

function validateIssueEvent(event, repository) {
  const errors = [];
  if (!event || event.action !== "opened" || !event.issue) {
    return { ok: false, errors: ["event: only newly opened issues are accepted"] };
  }
  const actor = event.issue.user && event.issue.user.login;
  const parsed = parseTaskIssue({ title: event.issue.title, body: event.issue.body, actor, repository });
  errors.push(...parsed.errors);
  if (!Number.isInteger(event.issue.number) || event.issue.number < 1) errors.push("issue number: must be a positive integer");
  if (errors.length) return { ok: false, errors };
  return { ok: true, errors: [], task: { ...parsed.task, issueNumber: event.issue.number } };
}

function writeTaskOutput(outputPath, task) {
  if (!outputPath) throw new Error("GITHUB_OUTPUT is required");
  const encoded = Buffer.from(JSON.stringify(task), "utf8").toString("base64");
  const titleEncoded = Buffer.from(task.title, "utf8").toString("base64");
  const lines = [
    "task_json=" + encoded,
    "task_id=" + task.taskId,
    "worker=" + task.worker,
    "base_ref=" + task.baseRef,
    "issue_number=" + task.issueNumber,
    "task_title_b64=" + titleEncoded
  ];
  fs.appendFileSync(outputPath, lines.join("\n") + "\n", { encoding: "utf8", mode: 0o600 });
}

function main(env = process.env) {
  if (!env.GITHUB_EVENT_PATH || !env.GITHUB_OUTPUT) throw new Error("GitHub event and output paths are required");
  const event = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
  const result = validateIssueEvent(event, env.GITHUB_REPOSITORY);
  if (!result.ok) {
    for (const error of result.errors) process.stderr.write("REJECTED " + error + "\n");
    process.exitCode = 1;
    return;
  }
  writeTaskOutput(env.GITHUB_OUTPUT, result.task);
  process.stdout.write("Accepted AI Control Room task " + result.task.taskId + " for " + result.task.worker + " (issue #" + result.task.issueNumber + ").\n");
}

module.exports = { validateIssueEvent, writeTaskOutput };
if (require.main === module) main();
