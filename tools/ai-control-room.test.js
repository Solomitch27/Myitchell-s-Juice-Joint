"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = process.env.CONTROL_ROOM_ROOT || process.cwd();
const dir = path.join(root, ".github", "ai-control-room");
const required = ["README.md", "INBOX.md", "TASKS.md", "DECISIONS.md", "REVIEWS.md", "STATUS.md", "HANDOFF.md"];
for (const file of required) {
  const full = path.join(dir, file);
  assert.ok(fs.existsSync(full), `missing control-room template: ${file}`);
  const content = fs.readFileSync(full, "utf8");
  assert.ok(content.trim().length > 0, `${file} must not be blank`);
  assert.ok(!/\\b(?:sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,})\\b/.test(content), `${file} must not contain API credentials`);
}
const read = file => fs.readFileSync(path.join(dir, file), "utf8");
assert.match(read("README.md"), /INBOX\\.md[\\s\\S]*TASKS\\.md[\\s\\S]*DECISIONS\\.md[\\s\\S]*REVIEWS\\.md[\\s\\S]*STATUS\\.md[\\s\\S]*HANDOFF\\.md/);
assert.match(read("TASKS.md"), /Task ID[\\s\\S]*Owner[\\s\\S]*Status[\\s\\S]*Scope[\\s\\S]*Acceptance criteria[\\s\\S]*Next action/i);
assert.match(read("HANDOFF.md"), /Task ID[\\s\\S]*Sending assistant[\\s\\S]*Receiving assistant[\\s\\S]*Branch or PR[\\s\\S]*Evidence[\\s\\S]*Next action/i);
console.log(`AI Control Room template checks passed (${required.length} files).`);
