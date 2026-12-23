"use strict";
const fs = require("node:fs");
const path = require("node:path");
const { decodeTaskJson } = require("./ai-control-room-runner.js");

function writeRunnerContext(encodedTask, targetPath) {
  const task = decodeTaskJson(encodedTask);
  if (!targetPath || !path.isAbsolute(targetPath)) throw new Error("runner context path must be absolute");
  fs.writeFileSync(targetPath, JSON.stringify(task, null, 2) + "\n", { encoding: "utf8", mode: 0o600, flag: "wx" });
  return { taskId: task.taskId, worker: task.worker, allowedPathCount: task.allowedPaths.length };
}

function main(env = process.env) {
  if (!env.TASK_JSON || !env.TASK_CONTEXT_PATH) throw new Error("TASK_JSON and TASK_CONTEXT_PATH are required");
  const result = writeRunnerContext(env.TASK_JSON, env.TASK_CONTEXT_PATH);
  process.stdout.write("Prepared isolated task context for " + result.taskId + " (" + result.worker + ").\n");
}

module.exports = { writeRunnerContext };
if (require.main === module) main();
