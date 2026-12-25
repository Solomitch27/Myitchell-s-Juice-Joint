"use strict";
const fs = require("node:fs");
const path = require("node:path");
const REQUIRED_FILES = ["README.md","INBOX.md","TASKS.md","DECISIONS.md","REVIEWS.md","STATUS.md","HANDOFF.md"];
const TASK_FIELDS = [
  ["Owner", /^\s*-\s*\*\*Owner:\*\*\s*(.+?)\s*$/i],
  ["Status", /^\s*-\s*\*\*Status:\*\*\s*(.+?)\s*$/i],
  ["Scope", /^\s*-\s*\*\*Scope:\*\*\s*(.+?)\s*$/i],
  ["Acceptance criteria", /^\s*-\s*\*\*Acceptance criteria:\*\*\s*(.+?)\s*$/i],
  ["Next action", /^\s*-\s*\*\*Next action:\*\*\s*(.+?)\s*$/i]
];
const VALID_STATUSES = new Set(["queued","in_progress","blocked","in_review","awaiting_user_approval","complete","cancelled"]);
function validateControlRoom(rootDir) {
  const directory = path.join(rootDir, ".github", "ai-control-room");
  const errors = [];
  const contents = new Map();
  for (const name of REQUIRED_FILES) {
    const fullPath = path.join(directory, name);
    if (!fs.existsSync(fullPath)) { errors.push(name + ": required control-room file is missing"); continue; }
    let content;
    try { content = fs.readFileSync(fullPath, "utf8"); }
    catch (error) { errors.push(name + ": could not read file (" + error.message + ")"); continue; }
    if (!content.trim()) errors.push(name + ": file must not be blank");
    if (/\b(?:sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,})\b/.test(content)) {
      errors.push(name + ": possible API credential detected; remove it and rotate the credential");
    }
    contents.set(name, content);
  }
  const tasks = contents.get("TASKS.md");
  if (tasks !== undefined) {
    const lines = tasks.split(/\r?\n/);
    const headers = [];
    for (let index = 0; index < lines.length; index++) {
      const match = lines[index].match(/^\s*###\s+Task ID:\s*(.*?)\s*$/i);
      if (match) { const id = match[1].replace(/^`|`$/g, ""); if (id !== "JJ-YYYYMMDD-###") headers.push({ line: index + 1, id, start: index + 1 }); }
    }
    const seen = new Set();
    for (let i = 0; i < headers.length; i++) {
      const task = headers[i];
      const end = i + 1 < headers.length ? headers[i + 1].start - 1 : lines.length;
      const block = lines.slice(task.start, end);
      const prefix = "TASKS.md:" + task.line;
      if (!/^JJ-\d{8}-\d{3}$/.test(task.id)) errors.push(prefix + ": Task ID must match JJ-YYYYMMDD-###");
      else if (seen.has(task.id)) errors.push(prefix + ": duplicate Task ID " + task.id);
      else seen.add(task.id);
      for (const [field, pattern] of TASK_FIELDS) {
        const found = block.find(line => pattern.test(line));
        if (!found) { errors.push(prefix + ": missing " + field); continue; }
        const value = found.match(pattern)?.[1]?.trim();
        if (!value || value === "—" || value === "TBD") errors.push(prefix + ": " + field + " must have a value");
        if (field === "Status" && value && !VALID_STATUSES.has(value)) {
          errors.push(prefix + ": Status must be one of " + [...VALID_STATUSES].join(", "));
        }
      }
    }
  }
  return { errors };
}
module.exports = { validateControlRoom, REQUIRED_FILES };
if (require.main === module) {
  const result = validateControlRoom(process.cwd());
  if (result.errors.length) {
    for (const error of result.errors) process.stderr.write("ERROR " + error + "\n");
    process.exitCode = 1;
  } else process.stdout.write("AI Control Room records are valid.\n");
}
