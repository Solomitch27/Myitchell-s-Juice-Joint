"use strict";

const OWNER_LOGIN = "Solomitch27";
const REPOSITORY = "Solomitch27/Myitchell-s-Juice-Joint";
const MAX_BODY_LENGTH = 12000;
const START = "<!-- AI_CONTROL_ROOM_TASK -->";
const END = "<!-- /AI_CONTROL_ROOM_TASK -->";
const REQUIRED = ["Task ID", "Worker", "Base Ref", "Allowed Paths", "Scope", "Acceptance Criteria"];

function parseTaskIssue({ title = "", body = "", actor = "", repository = "" } = {}) {
  const errors = [];
  if (actor !== OWNER_LOGIN) errors.push("actor: issue must be authored by the repository owner");
  if (repository !== REPOSITORY) errors.push("repository: task came from an unexpected repository");
  if (typeof title !== "string" || title.length > 200) errors.push("title: must be a string no longer than 200 characters");
  if (typeof body !== "string") errors.push("body: must be a string");
  else if (body.length > MAX_BODY_LENGTH) errors.push("body: exceeds the 12000-character task limit");
  if (errors.length) return { ok: false, errors };

  const startCount = body.split(START).length - 1;
  const endCount = body.split(END).length - 1;
  if (startCount !== 1 || endCount !== 1) return { ok: false, errors: ["metadata: include exactly one AI_CONTROL_ROOM_TASK block"] };
  const start = body.indexOf(START) + START.length;
  const end = body.indexOf(END);
  if (end <= start) return { ok: false, errors: ["metadata: task block markers are out of order"] };

  const values = new Map();
  for (const line of body.slice(start, end).trim().split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Za-z ]+):\s*(.*?)\s*$/);
    if (!match) {
      if (line.trim()) errors.push("metadata: malformed field line");
      continue;
    }
    const key = match[1].trim();
    if (!REQUIRED.includes(key)) errors.push("metadata: unsupported field " + key);
    else if (values.has(key)) errors.push("metadata: duplicate field " + key);
    else values.set(key, match[2]);
  }
  for (const key of REQUIRED) if (!values.has(key) || !values.get(key).trim()) errors.push("metadata: missing or blank " + key);

  const taskId = values.get("Task ID") || "";
  const worker = values.get("Worker") || "";
  const baseRef = values.get("Base Ref") || "";
  const allowedPathsRaw = values.get("Allowed Paths") || "";
  const allowedPaths = allowedPathsRaw.split(";").map(value => value.trim()).filter(Boolean);
  const scope = values.get("Scope") || "";
  const acceptanceCriteria = values.get("Acceptance Criteria") || "";

  if (taskId && !/^JJ-\d{8}-\d{3}$/.test(taskId)) errors.push("Task ID: must match JJ-YYYYMMDD-###");
  if (worker && !["manual", "claude", "codex"].includes(worker)) errors.push("Worker: must be manual, claude, or codex");
  if (baseRef && (!/^feature\/[A-Za-z0-9._/-]{1,100}$/.test(baseRef) || baseRef.includes("..") || baseRef.endsWith("/") || baseRef.includes("//"))) {
    errors.push("Base Ref: must be a safe feature/* branch; production refs are not allowed");
  }
  if (allowedPaths.length > 50) errors.push("Allowed Paths: no more than 50 exact paths may be listed");
  if (!allowedPaths.length) errors.push("Allowed Paths: provide at least one exact repository-relative file path");
  for (const filePath of allowedPaths) {
    if (filePath.length > 240 || filePath.startsWith("/") || filePath.includes("\\") ||
        filePath.split("/").some(part => !part || part === "." || part === "..") ||
        Array.from(filePath).some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127) ||
        filePath === ".git" || filePath.startsWith(".git/")) {
      errors.push("Allowed Paths: contains an unsafe repository-relative path");
    }
  }
  if (new Set(allowedPaths).size !== allowedPaths.length) errors.push("Allowed Paths: duplicate paths are not allowed");
  if (scope.length > 2000) errors.push("Scope: must be 2000 characters or fewer");
  if (acceptanceCriteria.length > 2000) errors.push("Acceptance Criteria: must be 2000 characters or fewer");
  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    errors: [],
    task: { taskId, worker, scope, allowedPaths, acceptanceCriteria, baseRef, title: title.trim(), issueNumber: null }
  };
}

function validateChangedPaths(allowedPaths, changedPaths) {
  const allowed = new Set(allowedPaths);
  const unexpected = changedPaths.filter(filePath => !allowed.has(filePath));
  return { ok: unexpected.length === 0, unexpected };
}

module.exports = { parseTaskIssue, validateChangedPaths, MAX_BODY_LENGTH, OWNER_LOGIN, REPOSITORY };
