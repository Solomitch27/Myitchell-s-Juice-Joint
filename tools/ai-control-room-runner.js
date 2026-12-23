"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { spawnSync } = require("node:child_process");

const SECRET_PATTERNS = [
  /\\bsk-[A-Za-z0-9_-]{20,}\\b/,
  /\\bgh[pousr]_[A-Za-z0-9]{20,}\\b/,
  /\\bgithub_pat_[A-Za-z0-9_]{20,}\\b/,
  /\\bAKIA[0-9A-Z]{16}\\b/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/
];

function containsSecretLikeValue(value) {
  const text = Buffer.isBuffer(value) ? value.toString("utf8") : String(value || "");
  return SECRET_PATTERNS.some(pattern => pattern.test(text));
}

function decodeTaskJson(encoded) {
  try {
    if (typeof encoded !== "string" || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) throw new Error("invalid base64");
    const task = JSON.parse(Buffer.from(encoded, "base64").toString("utf8"));
    if (!task || !/^JJ-\d{8}-\d{3}$/.test(task.taskId) ||
        !["claude", "codex"].includes(task.worker) ||
        !/^feature\/[A-Za-z0-9._/-]{1,100}$/.test(task.baseRef) ||
        task.baseRef.includes("..") || task.baseRef.includes("//") || task.baseRef.endsWith("/") ||
        !Number.isInteger(task.issueNumber) || task.issueNumber < 1 ||
        typeof task.title !== "string" || task.title.length > 200 ||
        typeof task.scope !== "string" || !task.scope.trim() || task.scope.length > 2000 ||
        typeof task.acceptanceCriteria !== "string" || !task.acceptanceCriteria.trim() || task.acceptanceCriteria.length > 2000 ||
        !Array.isArray(task.allowedPaths) || task.allowedPaths.length < 1 || task.allowedPaths.length > 50 ||
        task.allowedPaths.some(filePath => typeof filePath !== "string" || filePath.length > 240 ||
          filePath.startsWith("/") || filePath.includes("\\") || filePath === ".git" || filePath.startsWith(".git/") ||
          filePath.split("/").some(part => !part || part === "." || part === "..") ||
          Array.from(filePath).some(character => character.charCodeAt(0) < 32 || character.charCodeAt(0) === 127)) ||
        new Set(task.allowedPaths).size !== task.allowedPaths.length) {
      throw new Error("invalid task fields");
    }
    return task;
  } catch {
    throw new Error("task JSON is invalid or incomplete");
  }
}

function runGit(cwd, args, encoding = "utf8") {
  const result = spawnSync("git", args, { cwd, encoding, maxBuffer: 20 * 1024 * 1024 });
  if (result.error || result.status !== 0) throw new Error("git operation failed: " + args[0]);
  return result.stdout;
}

function collectScopedPatch({ cwd, task, patchPath, metadataPath }) {
  if (!cwd || !task || !Array.isArray(task.allowedPaths) || !patchPath || !metadataPath) {
    throw new Error("runner patch arguments are incomplete");
  }
  const tracked = runGit(cwd, ["diff", "--name-only", "-z", "HEAD"]).split("\0").filter(Boolean);
  const untracked = runGit(cwd, ["ls-files", "--others", "--exclude-standard", "-z"]).split("\0").filter(Boolean);
  const changedPaths = [...new Set([...tracked, ...untracked])];
  if (!changedPaths.length) return { ok: false, unexpected: [], reason: "no changes were produced" };

  const allowed = new Set(task.allowedPaths);
  const unexpected = changedPaths.filter(filePath => !allowed.has(filePath));
  if (unexpected.length) return { ok: false, unexpected, reason: "changed files exceed the task allowlist" };

  runGit(cwd, ["add", "-A", "--", ...changedPaths.map(filePath => ":(literal)" + filePath)]);
  const patch = runGit(cwd, ["diff", "--cached", "--binary", "HEAD"], null);
  if (!patch || patch.length === 0) return { ok: false, unexpected: [], reason: "no patch content was produced" };

  fs.mkdirSync(path.dirname(patchPath), { recursive: true });
  fs.writeFileSync(patchPath, patch);
  const metadata = {
    taskId: task.taskId,
    worker: task.worker,
    issueNumber: task.issueNumber,
    baseRef: task.baseRef,
    allowedPaths: task.allowedPaths,
    changedPaths
  };
  fs.mkdirSync(path.dirname(metadataPath), { recursive: true });
  fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2) + "\n", { mode: 0o600 });
  return { ok: true, changedPaths };
}

function applyScopedPatch({ cwd, task, patchPath }) {
  if (!cwd || !task || !Array.isArray(task.allowedPaths) || !patchPath) {
    throw new Error("patch application arguments are incomplete");
  }
  const applied = spawnSync("git", ["apply", "--index", patchPath], { cwd, encoding: "utf8", maxBuffer: 20 * 1024 * 1024 });
  if (applied.error || applied.status !== 0) return { ok: false, unexpected: [], reason: "patch could not be applied cleanly" };
  const changedPaths = runGit(cwd, ["diff", "--cached", "--name-only", "-z", "HEAD"]).split("\0").filter(Boolean);
  const allowed = new Set(task.allowedPaths);
  const unexpected = changedPaths.filter(filePath => !allowed.has(filePath));
  if (unexpected.length) return { ok: false, unexpected, reason: "patch changes files outside the task allowlist" };
  const stagedPatch = runGit(cwd, ["diff", "--cached", "--binary", "HEAD"], null);
  if (containsSecretLikeValue(stagedPatch)) return { ok: false, unexpected: [], reason: "patch contains a credential-like value" };
  return { ok: true, changedPaths };
}

function main(env = process.env) {
  const task = decodeTaskJson(env.TASK_JSON);
  const result = collectScopedPatch({
    cwd: env.GITHUB_WORKSPACE || process.cwd(),
    task,
    patchPath: env.PATCH_PATH || "/tmp/ai-control-room.patch",
    metadataPath: env.METADATA_PATH || "/tmp/ai-control-room-task.json"
  });
  if (!result.ok) {
    process.stderr.write("REJECTED " + result.reason + "\n");
    if (result.unexpected.length) process.stderr.write("Unexpected changed files: " + result.unexpected.length + "\n");
    process.exitCode = 1;
    return;
  }
  process.stdout.write("Scoped patch packaged for task " + task.taskId + " (" + result.changedPaths.length + " files).\n");
}

module.exports = { decodeTaskJson, collectScopedPatch, applyScopedPatch, containsSecretLikeValue };
if (require.main === module) main();
