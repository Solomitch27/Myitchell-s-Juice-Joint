"use strict";
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const os = require("node:os");
const root = process.env.CONTROL_ROOM_ROOT || process.cwd();
const dir = path.join(root, ".github", "ai-control-room");
const required = ["README.md", "INBOX.md", "TASKS.md", "DECISIONS.md", "REVIEWS.md", "STATUS.md", "HANDOFF.md"];
for (const file of required) {
  const full = path.join(dir, file);
  assert.ok(fs.existsSync(full), "missing control-room template: " + file);
  const content = fs.readFileSync(full, "utf8");
  assert.ok(content.trim().length > 0, file + " must not be blank");
  assert.ok(!/\b(?:sk-[A-Za-z0-9_-]{20,}|sk-ant-[A-Za-z0-9_-]{20,})\b/.test(content), file + " must not contain API credentials");
}
const read = file => fs.readFileSync(path.join(dir, file), "utf8");
assert.match(read("README.md"), /INBOX\.md[\s\S]*TASKS\.md[\s\S]*DECISIONS\.md[\s\S]*REVIEWS\.md[\s\S]*STATUS\.md[\s\S]*HANDOFF\.md/);
assert.match(read("TASKS.md"), /Task ID[\s\S]*Owner[\s\S]*Status[\s\S]*Scope[\s\S]*Acceptance criteria[\s\S]*Next action/i);
assert.match(read("HANDOFF.md"), /Task ID[\s\S]*Sending assistant[\s\S]*Receiving assistant[\s\S]*Branch or PR[\s\S]*Evidence[\s\S]*Next action/i);
const { validateControlRoom } = require("./ai-control-room-check.js");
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
  "DECISIONS.md": "# Decisions\n", "REVIEWS.md": "# Reviews\n", "STATUS.md": "# Status\n", "HANDOFF.md": "# Handoff\n"
};
const goodRoot = fixture(minimal);
assert.deepEqual(validateControlRoom(goodRoot).errors, [], "valid task record should pass");
const malformed = fixture({ ...minimal, "TASKS.md": "# Task Queue\n\n### Task ID: BAD-ID\n- **Owner:** \n- **Status:** unknown\n- **Scope:** \n- **Acceptance criteria:** \n- **Next action:** \n" });
const errors = validateControlRoom(malformed).errors.join("\n");
for (const field of ["TASKS.md", "Task ID", "Owner", "Status", "Scope", "Acceptance criteria", "Next action"]) assert.ok(errors.includes(field), "expected diagnostic for " + field);
const unicodeRoot = fixture({ ...minimal, "TASKS.md": minimal["TASKS.md"].replace("Validate records.", "Keep punctuation, café, and inline code safe — don’t parse prose as commands.") });
assert.deepEqual(validateControlRoom(unicodeRoot).errors, [], "Unicode and punctuation in prose should remain valid");
const missingRoot = fixture({ "README.md": "# AI Control Room\n" });
assert.ok(validateControlRoom(missingRoot).errors.some(error => error.includes("INBOX.md")), "missing required files should be reported");
for (const temp of [goodRoot, malformed, unicodeRoot, missingRoot]) fs.rmSync(temp, { recursive: true, force: true });




const { parseTaskIssue, validateChangedPaths } = require("./ai-control-room-issue.js");
const issueBody = [
  "<!-- AI_CONTROL_ROOM_TASK -->",
  "Task ID: JJ-20261223-101",
  "Worker: claude",
  "Base Ref: feature/ai-control-room-foundation",
  "Allowed Paths: docs/AI_CONTROL_ROOM_SPEC.md;tools/ai-control-room-issue.js",
  "Scope: Update only the Control Room documentation.",
  "Acceptance Criteria: Add a concise operator guide.",
  "<!-- /AI_CONTROL_ROOM_TASK -->"
].join("\n");
const trustedMeta = { actor: "Solomitch27", repository: "Solomitch27/Myitchell-s-Juice-Joint" };
const validIssue = parseTaskIssue({ title: "JJ-20261223-101: Improve operator guide", body: issueBody, ...trustedMeta });
assert.equal(validIssue.ok, true, "well-formed owner-authored Claude task should validate");
assert.equal(validIssue.task.worker, "claude");
assert.equal(validIssue.task.baseRef, "feature/ai-control-room-foundation");
assert.match(validIssue.task.scope, /Control Room documentation/);
assert.deepEqual(validIssue.task.allowedPaths, ["docs/AI_CONTROL_ROOM_SPEC.md", "tools/ai-control-room-issue.js"]);
const unicodePathIssue = parseTaskIssue({
  title: "JJ-20261223-104: Art asset docs",
  body: issueBody.replace("docs/AI_CONTROL_ROOM_SPEC.md;tools/ai-control-room-issue.js", "assets/Myitchell’s Logo.png"),
  ...trustedMeta
});
assert.equal(unicodePathIssue.ok, true, "safe Unicode and spaced repository paths should be accepted");
assert.equal(validateChangedPaths(validIssue.task.allowedPaths, ["docs/AI_CONTROL_ROOM_SPEC.md"]).ok, true);
assert.deepEqual(validateChangedPaths(validIssue.task.allowedPaths, ["index.html"]).unexpected, ["index.html"]);
const codexIssue = parseTaskIssue({ title: "JJ-20261223-102: Add docs tests", body: issueBody.replaceAll("101", "102").replace("Worker: claude", "Worker: codex"), ...trustedMeta });
assert.equal(codexIssue.ok, true, "Codex task should validate");
assert.equal(codexIssue.task.worker, "codex");
const manualIssue = parseTaskIssue({
  title: "JJ-20261223-105: Free-mode task",
  body: issueBody.replaceAll("101", "105").replace("Worker: claude", "Worker: manual"),
  ...trustedMeta
});
assert.equal(manualIssue.ok, true, "manual task must validate without a provider runner");
assert.equal(manualIssue.task.worker, "manual");
const invalidCases = [
  [{ ...trustedMeta, actor: "random-user" }, "actor"],
  [{ ...trustedMeta, repository: "someone/else" }, "repository"],
  [trustedMeta, "missing task metadata"],
  [trustedMeta, "invalid task ID"],
  [trustedMeta, "unsupported worker"],
  [trustedMeta, "production base ref"],
  [trustedMeta, "unsafe path"],
  [trustedMeta, "oversized body"],
  [trustedMeta, "duplicate metadata"]
];
for (const [meta, kind] of invalidCases) {
  let body = issueBody;
  if (kind === "missing task metadata") body = "Just run this task please.";
  if (kind === "invalid task ID") body = body.replace("JJ-20261223-101", "BAD-ID");
  if (kind === "unsupported worker") body = body.replace("Worker: claude", "Worker: shell");
  if (kind === "production base ref") body = body.replace("feature/ai-control-room-foundation", "main");
  if (kind === "unsafe path") body = body.replace("docs/AI_CONTROL_ROOM_SPEC.md;tools/ai-control-room-issue.js", "../secrets.txt");
  if (kind === "oversized body") body = body + "\n" + "x".repeat(20000);
  if (kind === "duplicate metadata") body = body + "\n" + issueBody;
  const result = parseTaskIssue({ title: "Test task", body, ...meta });
  assert.equal(result.ok, false, kind + " must be rejected");
  assert.ok(result.errors.length > 0, kind + " should return safe diagnostics");
}
const unicodeIssue = parseTaskIssue({
  title: "JJ-20261223-103: Café review",
  body: issueBody.replaceAll("101", "103").replace("Update only the Control Room documentation.", "Document the café workflow — don’t treat prose as commands."),
  ...trustedMeta
});
assert.equal(unicodeIssue.ok, true, "Unicode scope prose should remain valid data");

const { validateIssueEvent, writeTaskOutput } = require("./ai-control-room-dispatch.js");
const validEvent = {
  action: "opened",
  issue: {
    number: 41,
    title: "JJ-20261223-101: Improve operator guide",
    body: issueBody,
    user: { login: "Solomitch27" }
  }
};
const acceptedEvent = validateIssueEvent(validEvent, "Solomitch27/Myitchell-s-Juice-Joint");
assert.equal(acceptedEvent.ok, true, "owner-opened valid issue should be accepted");
assert.equal(acceptedEvent.task.issueNumber, 41);
assert.equal(validateIssueEvent({ ...validEvent, action: "edited" }, "Solomitch27/Myitchell-s-Juice-Joint").ok, false, "edited issue events must not re-dispatch");
assert.equal(validateIssueEvent({ ...validEvent, issue: { ...validEvent.issue, user: { login: "other-user" } } }, "Solomitch27/Myitchell-s-Juice-Joint").ok, false, "non-owner issue must be rejected");

const taskTemplate = fs.readFileSync(path.join(root, ".github", "ISSUE_TEMPLATE", "ai-control-room-task.md"), "utf8");
assert.match(taskTemplate, /Worker:\\s*manual/, "task template should default to the no-cost manual worker");
for (const field of ["Task ID:", "Worker:", "Base Ref:", "Allowed Paths:", "Scope:", "Acceptance Criteria:"]) {
  assert.ok(taskTemplate.includes(field), "task issue template must include " + field);
assert.match(taskTemplate, /Allowed Paths:\s*\n/, "task template must force an explicit file allowlist");
}
const workflowText = fs.readFileSync(path.join(root, ".github", "workflows", "ai-control-room-dispatch.yml"), "utf8");
const guardWorkflowText = fs.readFileSync(path.join(root, ".github", "workflows", "ai-control-room-pr-guard.yml"), "utf8");
const reviewPrompt = fs.readFileSync(path.join(root, ".github", "ai-control-room", "prompts", "review-task.md"), "utf8");
const reviewSchema = JSON.parse(fs.readFileSync(path.join(root, ".github", "ai-control-room", "prompts", "review-report.schema.json"), "utf8"));
assert.match(reviewPrompt, /untrusted data/);
assert.match(reviewPrompt, /Do not modify files/);
assert.deepEqual(reviewSchema.required, ["summary", "findings", "verification", "blockers", "verdict"]);

assert.match(workflowText, /issues:\s*\n\s*types:\s*\[opened\]/);
assert.match(workflowText, /contents:\s*read/);
assert.match(workflowText, /issues:\s*read/);
assert.match(workflowText, /timeout-minutes:\s*5/);
assert.match(workflowText, /issue\.user\.login == 'Solomitch27'/);
assert.doesNotMatch(workflowText, /pull_request_target/i);
assert.match(workflowText, /AI_CONTROL_ROOM_RUNNERS_ENABLED/);
assert.match(workflowText, /manual zero-cost mode/i);
assert.match(workflowText, /no provider secret is needed, and no paid AI plan is required/);
assert.doesNotMatch(workflowText, /Enable the runner only after the matching provider secret/);
assert.ok(workflowText.includes("anthropics/claude-code-action/base-action@bbf0250c9672175517039bce8e01e0ec1dfc7b23"));
assert.ok(workflowText.includes("openai/codex-action@72a8252ca7bc8723ad872daa57b92783c378dc11"));
assert.ok(workflowText.includes("actions/checkout@fbc6f3992d24b796d5a048ff273f7fcc4a7b6c09"));
assert.ok(workflowText.includes("actions/github-script@f28e40c7f34bde8b3046d885e986cb6290c5673b"));
assert.ok(workflowText.includes("actions/upload-artifact@ea165f8d65b6e75b540449e92b4886f43607fa02"));
assert.match(workflowText, /review-claude-with-codex:/);
assert.match(workflowText, /review-codex-with-claude:/);
assert.match(workflowText, /output-schema-file: .github\/ai-control-room\/prompts\/review-report\.schema\.json/);
assert.match(workflowText, /permission-profile: ":read-only"/);
assert.match(workflowText, /--permission-mode plan/);
assert.match(workflowText, /--output-format json/);
assert.match(workflowText, /Post one consolidated task report/);
assert.match(workflowText, /diff_truncated=true/);
assert.match(workflowText, /DIFF_TRUNCATED:/);
assert.match(workflowText, /review-claude-failure:/);
assert.match(workflowText, /review-codex-failure:/);
assert.match(workflowText, /node-version: "24"/);
assert.match(workflowText, /persist-credentials: false/);
assert.match(workflowText, /refusing to overwrite or duplicate it/);
assert.match(workflowText, /gh pr list --repo "\$GITHUB_REPOSITORY"/);
assert.ok(workflowText.includes("actions/download-artifact@d3f86a106a0bac45b974a628896c90dbdf5c8093"));
assert.match(workflowText, /run-claude:/);
assert.match(workflowText, /publish-claude:/);
assert.match(workflowText, /run-codex:/);
assert.match(workflowText, /publish-codex:/);
assert.match(workflowText, /report-claude-failure:/);
assert.match(workflowText, /report-codex-failure:/);
assert.match(workflowText, /permission-profile: ":read-only"/);
assert.match(workflowText, /gh pr create/);
assert.doesNotMatch(workflowText, /gh pr merge|gh workflow run|wrangler deploy/i);
assert.match(guardWorkflowText, /head\.repo\.full_name == github\.repository/);
assert.match(guardWorkflowText, /state: "closed"/);
assert.match(guardWorkflowText, /workflow_run:/);
assert.match(guardWorkflowText, /AI Control Room task intake and routing/);
assert.ok(guardWorkflowText.includes('pr.head.ref.startsWith("ai-control-room/")'));
assert.match(guardWorkflowText, /pulls\.listFiles/);
assert.match(guardWorkflowText, /issues\.listComments/);
assert.match(guardWorkflowText, /AI Control Room blocked task PR/);
assert.match(guardWorkflowText, /taskIssueNumber/);
assert.match(guardWorkflowText, /sourceWorker !== workerMatch\[1\]/);
assert.match(guardWorkflowText, /markerCount !== 1/);
assert.match(guardWorkflowText, /allowedPaths.length > 50/);

const outputPath = path.join(os.tmpdir(), "jj-control-room-output-" + process.pid);
fs.writeFileSync(outputPath, "");
writeTaskOutput(outputPath, acceptedEvent.task);
const outputLines = fs.readFileSync(outputPath, "utf8").trim().split("\n");
assert.match(outputLines[0], /^task_json=[A-Za-z0-9+/=]+$/);
assert.equal(outputLines[1], "task_id=JJ-20261223-101");
assert.equal(outputLines[2], "worker=claude");
assert.equal(outputLines[3], "base_ref=feature/ai-control-room-foundation");
assert.equal(outputLines[4], "issue_number=41");
const decodedTask = JSON.parse(Buffer.from(outputLines[0].slice("task_json=".length), "base64").toString("utf8"));
assert.equal(decodedTask.taskId, acceptedEvent.task.taskId);
assert.equal(decodedTask.issueNumber, 41);
assert.deepEqual(decodedTask.allowedPaths, acceptedEvent.task.allowedPaths);
fs.rmSync(outputPath, { force: true });



const { decodeTaskJson, collectScopedPatch, applyScopedPatch, containsSecretLikeValue } = require("./ai-control-room-runner.js");
const runnerTask = { ...acceptedEvent.task, worker: "claude", allowedPaths: ["allowed.md", "new.md"] };
const encodedRunnerTask = Buffer.from(JSON.stringify(runnerTask), "utf8").toString("base64");
assert.deepEqual(decodeTaskJson(encodedRunnerTask), runnerTask, "runner must decode validated task JSON");
assert.throws(() => decodeTaskJson("not-base64-json"), /task JSON/i, "malformed runner task JSON must be rejected");
assert.throws(() => decodeTaskJson(Buffer.from(JSON.stringify({ ...runnerTask, allowedPaths: ["../secrets.txt"] }), "utf8").toString("base64")), /task JSON/i);
assert.throws(() => decodeTaskJson(Buffer.from(JSON.stringify({ ...runnerTask, issueNumber: 0 }), "utf8").toString("base64")), /task JSON/i);
assert.throws(() => decodeTaskJson(Buffer.from(JSON.stringify({ ...runnerTask, baseRef: "feature/../../main" }), "utf8").toString("base64")), /task JSON/i);
assert.equal(containsSecretLikeValue("sk-123456789012345678901234567890"), true);
assert.equal(containsSecretLikeValue("ghp_123456789012345678901234567890"), true);
assert.equal(containsSecretLikeValue("github_pat_123456789012345678901234567890"), true);
assert.equal(containsSecretLikeValue("AKIA1234567890ABCDEF"), true);
assert.equal(containsSecretLikeValue("ordinary source text and documentation"), false);
const git = require("node:child_process").execFileSync;
function createGitRepo(directory, files) {
  fs.mkdirSync(directory, { recursive: true });
  git("git", ["init"], { cwd: directory, stdio: "ignore" });
  git("git", ["config", "user.email", "control-room-test@example.invalid"], { cwd: directory });
  git("git", ["config", "user.name", "Control Room Test"], { cwd: directory });
  for (const [name, content] of Object.entries(files)) {
    const target = path.join(directory, name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, content);
  }
  git("git", ["add", "-A"], { cwd: directory });
  git("git", ["commit", "-m", "initial"], { cwd: directory, stdio: "ignore" });
}
const gitRoot = fs.mkdtempSync(path.join(os.tmpdir(), "jj-runner-scope-"));
createGitRepo(gitRoot, { "allowed.md": "before\n" });
fs.writeFileSync(path.join(gitRoot, "allowed.md"), "after\n");
fs.writeFileSync(path.join(gitRoot, "new.md"), "new file\n");
const patchPath = path.join(gitRoot, "result.patch");
const metadataPath = path.join(gitRoot, "task.json");
const packageResult = collectScopedPatch({ cwd: gitRoot, task: runnerTask, patchPath, metadataPath });
assert.equal(packageResult.ok, true, "changes inside the exact task allowlist should package");
assert.match(fs.readFileSync(patchPath, "utf8"), /allowed\.md/);
assert.match(fs.readFileSync(patchPath, "utf8"), /new\.md/);

const destinationRoot = fs.mkdtempSync(path.join(os.tmpdir(), "jj-runner-apply-"));
git("git", ["clone", gitRoot, destinationRoot], { stdio: "ignore" });
const appliedResult = applyScopedPatch({ cwd: destinationRoot, task: runnerTask, patchPath });
assert.equal(appliedResult.ok, true, "publisher must apply an allowlisted patch");
assert.equal(fs.readFileSync(path.join(destinationRoot, "allowed.md"), "utf8"), "after\n");

const maliciousRoot = fs.mkdtempSync(path.join(os.tmpdir(), "jj-runner-malicious-"));
createGitRepo(maliciousRoot, { "allowed.md": "base\n" });
const maliciousPatch = path.join(maliciousRoot, "outside.patch");
fs.writeFileSync(maliciousPatch, "diff --git a/outside.md b/outside.md\nnew file mode 100644\n--- /dev/null\n+++ b/outside.md\n@@ -0,0 +1 @@\n+outside\n");
const maliciousResult = applyScopedPatch({
  cwd: maliciousRoot,
  task: { ...runnerTask, allowedPaths: ["allowed.md"] },
  patchPath: maliciousPatch
});
assert.equal(maliciousResult.ok, false, "publisher must reject patches that escape the task allowlist");
assert.deepEqual(maliciousResult.unexpected, ["outside.md"]);

const unexpectedRoot = fs.mkdtempSync(path.join(os.tmpdir(), "jj-runner-out-of-scope-"));
createGitRepo(unexpectedRoot, { "allowed.md": "base\n" });
fs.writeFileSync(path.join(unexpectedRoot, "outside.md"), "not allowed\n");
const rejectedPackage = collectScopedPatch({
  cwd: unexpectedRoot,
  task: { ...runnerTask, allowedPaths: ["allowed.md"] },
  patchPath: path.join(unexpectedRoot, "rejected.patch"),
  metadataPath: path.join(unexpectedRoot, "rejected.json")
});
assert.equal(rejectedPackage.ok, false, "out-of-scope changes must fail closed");
assert.deepEqual(rejectedPackage.unexpected, ["outside.md"]);
assert.equal(fs.existsSync(path.join(unexpectedRoot, "rejected.patch")), false, "rejected changes must not produce a patch");
const secretSource = fs.mkdtempSync(path.join(os.tmpdir(), "jj-runner-secret-source-"));
createGitRepo(secretSource, { "allowed.md": "base\n" });
fs.writeFileSync(path.join(secretSource, "allowed.md"), "sk-123456789012345678901234567890\n");
git("git", ["add", "allowed.md"], { cwd: secretSource });
const secretPatchText = git("git", ["diff", "--cached", "--binary", "HEAD"], { cwd: secretSource, encoding: "utf8" });
const secretTarget = fs.mkdtempSync(path.join(os.tmpdir(), "jj-runner-secret-target-"));
createGitRepo(secretTarget, { "allowed.md": "base\n" });
const secretPatch = path.join(secretTarget, "secret.patch");
fs.writeFileSync(secretPatch, secretPatchText);
const secretResult = applyScopedPatch({
  cwd: secretTarget,
  task: { ...runnerTask, allowedPaths: ["allowed.md"] },
  patchPath: secretPatch
});
assert.equal(secretResult.ok, false, "publisher must reject credential-like content even inside allowlisted files");
assert.match(secretResult.reason, /credential-like/);
for (const directory of [gitRoot, destinationRoot, maliciousRoot, unexpectedRoot, secretSource, secretTarget]) {
  fs.rmSync(directory, { recursive: true, force: true });
}


const { writeRunnerContext } = require("./ai-control-room-runner-context.js");
const contextPath = path.join(os.tmpdir(), "jj-runner-context-" + process.pid + ".json");
const contextResult = writeRunnerContext(encodedRunnerTask, contextPath);
assert.equal(contextResult.taskId, runnerTask.taskId);
assert.deepEqual(JSON.parse(fs.readFileSync(contextPath, "utf8")), runnerTask);
assert.equal(fs.statSync(contextPath).mode & 0o777, 0o600, "runner context must be private to the runner user");
assert.throws(() => writeRunnerContext(encodedRunnerTask, "relative-task.json"), /absolute/i);
assert.throws(() => writeRunnerContext(encodedRunnerTask, contextPath), /exist/i, "runner context must not overwrite an existing file");
fs.rmSync(contextPath, { force: true });
const runnerPrompt = fs.readFileSync(path.join(root, ".github", "ai-control-room", "prompts", "execute-task.md"), "utf8");
assert.match(runnerPrompt, /exact repository-relative file paths listed in `allowedPaths`/);
assert.match(runnerPrompt, /Do not merge, deploy, or change production systems/);
const codexPrompt = fs.readFileSync(path.join(root, ".github", "ai-control-room", "prompts", "codex-patch.md"), "utf8");
assert.match(codexPrompt, /ONLY a raw unified diff/);
assert.match(codexPrompt, /read-only mode/);


const { decodeCodexPatch, writeCodexPatch } = require("./ai-control-room-publish.js");
const rawDiff = "diff --git a/allowed.md b/allowed.md\n--- a/allowed.md\n+++ b/allowed.md\n@@ -1 +1 @@\n-before\n+after\n";
assert.equal(decodeCodexPatch(rawDiff), rawDiff, "raw Codex unified diff should be accepted");
assert.equal(decodeCodexPatch("```diff\n" + rawDiff + "```"), rawDiff, "fenced Codex diff should be normalized");
assert.throws(() => decodeCodexPatch("I made the requested changes."), /unified diff/i);
assert.throws(() => decodeCodexPatch("diff --git " + "x".repeat(160000)), /size limit/i);
const codexPatchPath = path.join(os.tmpdir(), "jj-codex-patch-" + process.pid + ".patch");
writeCodexPatch(rawDiff, codexPatchPath);
assert.equal(fs.readFileSync(codexPatchPath, "utf8"), rawDiff);
assert.equal(fs.statSync(codexPatchPath).mode & 0o777, 0o600);
fs.rmSync(codexPatchPath, { force: true });


const { buildTaskReport } = require("./ai-control-room-report.js");
const successReport = buildTaskReport({
  taskId: "JJ-20261223-101",
  worker: "codex",
  state: "in_review",
  branch: "ai-control-room/JJ-20261223-101-codex",
  prUrl: "https://github.com/Solomitch27/Myitchell-s-Juice-Joint/pull/42",
  changedPaths: ["docs/AI_CONTROL_ROOM_SPEC.md"],
  verification: ["node tools/ai-control-room.test.js — passed"],
  blockers: [],
  nextAction: "User review of the pull request."
});
assert.match(successReport, /JJ-20261223-101/);
assert.match(successReport, /in_review/);
assert.match(successReport, /pull\/42/);
assert.match(successReport, /docs\/AI_CONTROL_ROOM_SPEC\.md/);
const blockedReport = buildTaskReport({
  taskId: "JJ-20261223-102",
  worker: "claude",
  state: "blocked",
  branch: "",
  prUrl: "",
  changedPaths: [],
  verification: [],
  blockers: ["Provider credentials are not configured."],
  nextAction: "Configure the provider secret privately."
});
assert.match(blockedReport, /No pull request created/);
assert.match(blockedReport, /Provider credentials are not configured/);
const redactedReport = buildTaskReport({
  taskId: "JJ-20261223-103",
  worker: "codex",
  state: "failed",
  verification: ["key sk-123456789012345678901234567890 was not printed"],
  blockers: ["token ghp_123456789012345678901234567890"],
  nextAction: "Rotate if exposed."
});
assert.doesNotMatch(redactedReport, /sk-123456789012345678901234567890|ghp_123456789012345678901234567890/);
assert.match(redactedReport, /\[REDACTED\]/);


const { parseReview, buildReviewReport } = require("./ai-control-room-review-report.js");
const validReviewJson = JSON.stringify({
  summary: "The proposal meets the task scope.",
  findings: [],
  verification: ["Reviewed the supplied diff only; no tests were executed."],
  blockers: [],
  verdict: "approve"
});
assert.equal(parseReview(validReviewJson).verdict, "approve");
const consolidated = buildReviewReport({
  taskId: "JJ-20261223-101",
  worker: "claude",
  reviewer: "codex",
  prUrl: "https://github.com/Solomitch27/Myitchell-s-Juice-Joint/pull/42",
  changedPaths: ["docs/AI_CONTROL_ROOM_SPEC.md"],
  review: validReviewJson
});
assert.match(consolidated, /consolidated task report/);
assert.match(consolidated, /Independent reviewer:\*\* codex/);
assert.match(consolidated, /Review verdict:\*\* \*\*APPROVE/);
const truncatedReport = buildReviewReport({
  taskId: "JJ-20261223-101",
  worker: "claude",
  reviewer: "codex",
  prUrl: "https://github.com/Solomitch27/Myitchell-s-Juice-Joint/pull/42",
  changedPaths: [],
  review: validReviewJson,
  diffTruncated: true
});
assert.match(truncatedReport, /Review verdict:\*\* \*\*BLOCKED/);
assert.match(truncatedReport, /diff exceeded the review context limit/);
assert.throws(() => parseReview("{not-json}"), /valid JSON/);
assert.throws(() => buildReviewReport({
  taskId: "JJ-20261223-101", worker: "claude", reviewer: "claude",
  prUrl: "https://github.com/Solomitch27/Myitchell-s-Juice-Joint/pull/42",
  review: validReviewJson
}), /different providers/);
const redactedReview = buildReviewReport({
  taskId: "JJ-20261223-101", worker: "codex", reviewer: "claude",
  prUrl: "https://github.com/Solomitch27/Myitchell-s-Juice-Joint/pull/43",
  review: JSON.stringify({
    summary: "Token sk-123456789012345678901234567890 must not leak.",
    findings: [], verification: [], blockers: [], verdict: "blocked"
  })
});
assert.doesNotMatch(redactedReview, /sk-123456789012345678901234567890/);
assert.match(redactedReview, /\[REDACTED\]/);

console.log("AI Control Room tests passed.");
