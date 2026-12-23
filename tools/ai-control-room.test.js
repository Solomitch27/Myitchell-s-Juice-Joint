"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = process.env.CONTROL_ROOM_ROOT || process.cwd();
const dir = path.join(root, ".github", "ai-control-room");
const required = ["README.md", "INBOX.md", "TASKS.md", "DECISIONS.md", "REVIEWS.md", "STATUS.md", "HANDOFF.md"];
for (const file of required) {
  const full = path.join(dir, file);
  assert.ok(fs.existsSync(full), \`missing control-room template: \${file}\`);
  const content = fs.readFileSync(full, "utf8");
  assert.ok(content.trim().length > 0, \`\${file} must not be blank\`);
  assert.ok(!/\b(?:sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,})\b/.test(content), \`\${file} must not contain API credentials\`);
}
const read = file => fs.readFileSync(path.join(dir, file), "utf8");
assert.match(read("README.md"), /INBOX\.md[\s\S]*TASKS\.md[\s\S]*DECISIONS\.md[\s\S]*REVIEWS\.md[\s\S]*STATUS\.md[\s\S]*HANDOFF\.md/);
assert.match(read("TASKS.md"), /Task ID[\s\S]*Owner[\s\S]*Status[\s\S]*Scope[\s\S]*Acceptance criteria[\s\S]*Next action/i);
assert.match(read("HANDOFF.md"), /Task ID[\s\S]*Sending assistant[\s\S]*Receiving assistant[\s\S]*Branch or PR[\s\S]*Evidence[\s\S]*Next action/i);
console.log(\`AI Control Room template checks passed (\${required.length} files).\`);


const { validateControlRoom } = require("./ai-control-room-check.js");
const os = require("node:os");
function fixture(records) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "jj-control-room-"));
  const target = path.join(temp, ".github", "ai-control-room");
  fs.mkdirSync(target, { recursive: true });
  for (const [name, body] of Object.entries(records)) fs.writeFileSync(path.join(target, name), body);
  return temp;
}
const minimal = {
  "README.md": "# AI Control Room\n",
  "INBOX.md": "# Inbox\n",
  "TASKS.md": "# Task Queue\n\n### Task ID: JJ-20261222-001\n- **Owner:** ChatGPT\n- **Status:** queued\n- **Scope:** Validate records.\n- **Acceptance criteria:** A valid record passes.\n- **Next action:** Run tests.\n",
  "DECISIONS.md": "# Decisions\n",
  "REVIEWS.md": "# Reviews\n",
  "STATUS.md": "# Status\n",
  "HANDOFF.md": "# Handoff\n"
};
const goodRoot = fixture(minimal);
assert.deepEqual(validateControlRoom(goodRoot).errors, [], "valid task record should pass");
const malformed = fixture({ ...minimal, "TASKS.md": "# Task Queue\n\n### Task ID: BAD-ID\n- **Owner:** \n- **Status:** unknown\n- **Scope:** \n- **Acceptance criteria:** \n- **Next action:** \n" });
const errors = validateControlRoom(malformed).errors.join("\n");
assert.match(errors, /TASKS\.md/);
assert.match(errors, /Task ID/);
assert.match(errors, /Owner/);
assert.match(errors, /Status/);
assert.match(errors, /Scope/);
assert.match(errors, /Acceptance criteria/);
assert.match(errors, /Next action/);
const unicodeRoot = fixture({ ...minimal, "TASKS.md": minimal["TASKS.md"].replace("Validate records.", "Keep punctuation, café, and inline code safe — don’t parse prose as commands.") });
assert.deepEqual(validateControlRoom(unicodeRoot).errors, [], "Unicode and punctuation in prose should remain valid");
const missingRoot = fixture({ "README.md": "# AI Control Room\n" });
assert.ok(validateControlRoom(missingRoot).errors.some(error => error.includes("INBOX.md")), "missing required files should be reported");
for (const temp of [goodRoot, malformed, unicodeRoot, missingRoot]) fs.rmSync(temp, { recursive: true, force: true });
