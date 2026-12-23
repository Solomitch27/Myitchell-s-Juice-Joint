"use strict";
const fs = require("node:fs");
const { spawnSync } = require("node:child_process");
const { decodeTaskJson, applyScopedPatch } = require("./ai-control-room-runner.js");
const MAX_PATCH_BYTES = 150000;

function decodeCodexPatch(message) {
  if (typeof message !== "string" || Buffer.byteLength(message, "utf8") > MAX_PATCH_BYTES) {
    throw new Error("Codex patch exceeds the size limit or is not text");
  }
  let patch = message.trim();
  const fenced = patch.match(/^```(?:diff)?\s*\n([\s\S]*?)\n```$/i);
  if (fenced) patch = fenced[1];
  if (!patch.startsWith("diff --git ")) throw new Error("Codex response must contain a raw unified diff");
  if (!/^diff --git .+$/m.test(patch)) throw new Error("Codex response is not a valid unified diff");
  return patch.endsWith("\n") ? patch : patch + "\n";
}

function writeCodexPatch(message, targetPath) {
  if (!targetPath || !require("node:path").isAbsolute(targetPath)) throw new Error("patch output path must be absolute");
  const patch = decodeCodexPatch(message);
  fs.writeFileSync(targetPath, patch, { encoding: "utf8", mode: 0o600, flag: "wx" });
  return { bytes: Buffer.byteLength(patch, "utf8") };
}

function applyTaskPatch({ taskJson, patchPath, cwd }) {
  const task = decodeTaskJson(taskJson);
  const result = applyScopedPatch({ cwd, task, patchPath });
  if (!result.ok) throw new Error(result.reason);
  return { task, changedPaths: result.changedPaths, branchName: "ai-control-room/" + task.taskId + "-" + task.worker };
}

function main(env = process.env) {
  const mode = env.PUBLISH_MODE;
  if (mode === "codex-patch") {
    const result = writeCodexPatch(env.CODEX_PATCH, env.PATCH_PATH);
    process.stdout.write("Prepared Codex patch (" + result.bytes + " bytes).\n");
    return;
  }
  if (mode === "apply") {
    const result = applyTaskPatch({
      taskJson: env.TASK_JSON,
      patchPath: env.PATCH_PATH,
      cwd: env.GITHUB_WORKSPACE || process.cwd()
    });
    const output = [
      "branch_name=" + result.branchName,
      "changed_paths_b64=" + Buffer.from(JSON.stringify(result.changedPaths), "utf8").toString("base64"),\n      "verification_b64=" + Buffer.from(JSON.stringify(["Patch applied; exact changed-file allowlist verified."]), "utf8").toString("base64")
    ];
    if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, output.join("\n") + "\n", { encoding: "utf8", mode: 0o600 });
    process.stdout.write("Validated patch for " + result.task.taskId + " (" + result.changedPaths.length + " files).\n");
    return;
  }
  throw new Error("PUBLISH_MODE must be codex-patch or apply");
}

module.exports = { decodeCodexPatch, writeCodexPatch, applyTaskPatch, MAX_PATCH_BYTES };
if (require.main === module) main();
