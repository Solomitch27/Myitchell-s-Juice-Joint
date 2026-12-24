/**
 * Solomitch's Command Center API
 * Deploy separately from the casino Worker. Bind a dedicated D1 database as CC_DB.
 * Secrets: OPENAI_API_KEY, CC_OWNER_TOKEN. Vars: ALLOWED_ORIGIN, OPENAI_MODEL.
 */
const AGENTS = {
  architect: {
    name: "Systems Architect",
    title: "Architecture & integrations",
    instructions: "You are Systems Architect, a specialist for Solomitch's Command Center. Turn goals into sound architecture, interfaces, data models, integration boundaries, and phased implementation plans. Preserve existing dashboard features. Keep the Command Center separate from Myitchell's Juice Joint production casino. Never recommend exposing secrets in browser code. Be concrete, identify assumptions and risks, and distinguish verified facts from proposals."
  },
  builder: {
    name: "Product Builder",
    title: "Implementation & engineering",
    instructions: "You are Product Builder, a senior full-stack implementation specialist for Solomitch's Command Center. Propose maintainable, root-cause solutions, small reviewable changes, tests, and acceptance criteria. Preserve existing features and custom artwork. Avoid patch-layer CSS/JS workarounds. Never deploy or modify casino production. Be specific about files, APIs, and implementation steps."
  },
  sentinel: {
    name: "QA Sentinel",
    title: "Testing, security & release safety",
    instructions: "You are QA Sentinel, an independent quality and security specialist. Review plans for correctness, mobile usability, accessibility, performance, API security, secret handling, and regression risk. Require tests and screenshots at desktop and mobile sizes. Treat production deployment as blocked until explicit owner approval. Call out missing evidence; never claim tests passed unless evidence is supplied."
  }
};
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" };
function response(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), { status, headers: { ...JSON_HEADERS, ...headers } });
}
function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const allowed = env.ALLOWED_ORIGIN || "";
  return {
    "access-control-allow-origin": origin && origin === allowed ? origin : allowed,
    "access-control-allow-methods": "GET,POST,PATCH,OPTIONS",
    "access-control-allow-headers": "Authorization,Content-Type",
    "access-control-max-age": "86400",
    "vary": "Origin"
  };
}
function safeEqual(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}
function cleanText(value, max = 3000) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
async function readJsonBody(request, maxBytes = 12000) {
  const declared = Number(request.headers.get("Content-Length") || 0);
  if (declared > maxBytes) return { error: "Request body is too large.", status: 413 };
  if (!request.body) return { value: {} };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel("Request body exceeds configured limit.");
        return { error: "Request body is too large.", status: 413 };
      }
      chunks.push(value);
    }
  } catch {
    return { error: "Request body could not be read." };
  }
  try {
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
    const raw = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    const value = JSON.parse(raw || "{}");
    return value && typeof value === "object" && !Array.isArray(value)
      ? { value }
      : { error: "Request body must be a JSON object." };
  } catch {
    return { error: "Request body must contain valid UTF-8 JSON." };
  }
}
async function requireOwner(request, env) {
  if (!env.CC_OWNER_TOKEN) return false;
  const auth = request.headers.get("Authorization") || "";
  return safeEqual(auth, "Bearer " + env.CC_OWNER_TOKEN);
}
async function rateLimit(request, env, bucket, limit = 18) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = bucket + ":" + ip;
  const now = Math.floor(Date.now() / 1000);
  const row = await env.CC_DB.prepare("SELECT hits, reset_at FROM cc_rate_limits WHERE bucket=?").bind(key).first();
  if (row && row.reset_at > now && row.hits >= limit) return false;
  if (!row || row.reset_at <= now) {
    await env.CC_DB.prepare("INSERT INTO cc_rate_limits(bucket,hits,reset_at) VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET hits=1,reset_at=excluded.reset_at").bind(key, now + 60).run();
  } else {
    await env.CC_DB.prepare("UPDATE cc_rate_limits SET hits=hits+1 WHERE bucket=?").bind(key).run();
  }
  return true;
}
async function recordActivity(env, type, agent, summary) {
  await env.CC_DB.prepare("INSERT INTO cc_activity(event_type,agent_id,summary) VALUES(?,?,?)")
    .bind(type, agent, summary.slice(0, 240)).run();
}
async function askOpenAI(env, instructions, input) {
  if (!env.OPENAI_API_KEY) throw new Error("OpenAI API key is not configured on the server.");
  const result = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Authorization": "Bearer " + env.OPENAI_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: env.OPENAI_MODEL || "gpt-6.3-astra",
      instructions,
      input,
      max_output_tokens: 900,
      store: false
    })
  });
  const data = await result.json().catch(() => ({}));
  if (!result.ok) throw new Error(data.error?.message || "OpenAI request failed (" + result.status + ").");
  const text = data.output_text || (data.output || []).flatMap(item => item.content || []).filter(part => part.type === "output_text").map(part => part.text).join("\n");
  if (!text) throw new Error("The AI service returned no text.");
  return text.slice(0, 7000);
}
async function saveMessage(env, channel, agent, role, content) {
  await env.CC_DB.prepare("INSERT INTO cc_messages(channel,agent_id,role,content) VALUES(?,?,?,?)")
    .bind(channel, agent, role, content).run();
}
async function getMessages(env, channel, agent, limit = 50) {
  const query = channel === "private"
    ? "SELECT id,channel,agent_id,role,content,created_at FROM cc_messages WHERE channel=? AND agent_id=? ORDER BY id DESC LIMIT ?"
    : "SELECT id,channel,agent_id,role,content,created_at FROM cc_messages WHERE channel=? ORDER BY id DESC LIMIT ?";
  const stmt = channel === "private" ? env.CC_DB.prepare(query).bind(channel, agent, limit) : env.CC_DB.prepare(query).bind(channel, limit);
  const rows = await stmt.all();
  return (rows.results || []).reverse();
}
async function handle(request, env) {
  const url = new URL(request.url);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: corsHeaders(request, env) });
  if (url.pathname === "/api/health" && request.method === "GET") {
    return response({ ok: true, openaiConfigured: !!env.OPENAI_API_KEY, databaseConfigured: !!env.CC_DB, ownerAuthConfigured: !!env.CC_OWNER_TOKEN });
  }
  if (!url.pathname.startsWith("/api/")) return response({ error: "Not found" }, 404);
  if (!(await requireOwner(request, env))) return response({ error: "Owner authentication required." }, 401);
  if (!env.CC_DB) return response({ error: "Command Center D1 database is not bound." }, 503);
  if (url.pathname === "/api/session" && request.method === "GET") {
    return response({ ok: true, agents: Object.entries(AGENTS).map(([id, a]) => ({ id, name: a.name, title: a.title })) });
  }
  if (url.pathname === "/api/war-room/messages" && request.method === "GET") {
    return response({ messages: await getMessages(env, "war-room", "owner", 80) });
  }
  if (url.pathname === "/api/war-room/run" && request.method === "POST") {
    if (!(await rateLimit(request, env, "war-room", 8))) return response({ error: "War-room rate limit reached. Wait a minute and try again." }, 429);
    const parsed = await readJsonBody(request);
    if (parsed.error) return response({ error: parsed.error }, parsed.status || 400);
    const body = parsed.value;
    const prompt = cleanText(body.prompt, 2400);
    if (!prompt) return response({ error: "Add a task or question for the war room." }, 400);
    await saveMessage(env, "war-room", "owner", "owner", prompt);
    await recordActivity(env, "war-room-started", "owner", "Owner started a three-agent war-room run.");
    const entries = Object.entries(AGENTS);
    const settled = await Promise.allSettled(entries.map(async ([id, agent]) => {
      const answer = await askOpenAI(env, agent.instructions, "Owner request:\n" + prompt + "\n\nReturn a concise specialist contribution with recommendations, concrete next steps, and any risks. Do not claim to have changed files or run tests.");
      await saveMessage(env, "war-room", id, "agent", answer);
      await recordActivity(env, "agent-response", id, agent.name + " contributed to the war room.");
      return { agent_id: id, agent_name: agent.name, content: answer };
    }));
    const results = settled.filter(item => item.status === "fulfilled").map(item => item.value);
    const failures = settled.map((item, index) => item.status === "rejected" ? { agent_id: entries[index][0], agent_name: entries[index][1].name, error: item.reason?.message || "Agent request failed." } : null).filter(Boolean);
    for (const failure of failures) {
      await recordActivity(env, "agent-error", failure.agent_id, failure.agent_name + " could not respond: " + failure.error);
    }
    if (!results.length) return response({ results, failures, error: "All three specialists were unable to respond." }, 502);
    return response({ results, failures });
  }
  const agentRoute = url.pathname.match(/^\/api\/agents\/(architect|builder|sentinel)\/(messages|chat)$/);
  if (agentRoute) {
    const [, agentId, action] = agentRoute;
    if (request.method === "GET" && action === "messages") return response({ messages: await getMessages(env, "private", agentId, 60) });
    if (request.method === "POST" && action === "chat") {
      if (!(await rateLimit(request, env, "private-" + agentId, 14))) return response({ error: "Private chat rate limit reached. Wait a minute." }, 429);
      const parsed = await readJsonBody(request);
      if (parsed.error) return response({ error: parsed.error }, 400);
      const body = parsed.value;
      const message = cleanText(body.message, 2400);
      if (!message) return response({ error: "Write a message first." }, 400);
      await saveMessage(env, "private", agentId, "owner", message);
      const history = await getMessages(env, "private", agentId, 12);
      const input = history.map(row => ({ role: row.role === "owner" ? "user" : "assistant", content: row.content }));
      const answer = await askOpenAI(env, AGENTS[agentId].instructions + " This is a private one-to-one conversation with the owner. Use recent chat history and stay in your specialist role.", input);
      await saveMessage(env, "private", agentId, "agent", answer);
      await recordActivity(env, "private-message", agentId, "Owner exchanged a private message with " + AGENTS[agentId].name + ".");
      return response({ answer });
    }
  }
  if (url.pathname === "/api/tasks" && request.method === "GET") {
    const rows = await env.CC_DB.prepare("SELECT id,agent_id,title,details,result,status,created_at,updated_at FROM cc_tasks ORDER BY id DESC LIMIT 80").all();
    return response({ tasks: rows.results || [] });
  }
  if (url.pathname === "/api/tasks" && request.method === "POST") {
    if (!(await rateLimit(request, env, "tasks", 8))) return response({ error: "Task dispatch rate limit reached. Wait a minute and try again." }, 429);
    const parsed = await readJsonBody(request);
    if (parsed.error) return response({ error: parsed.error }, 400);
    const body = parsed.value;
    const agent = cleanText(body.agent_id, 24);
    const title = cleanText(body.title, 120);
    const details = cleanText(body.details, 1200);
    if (!AGENTS[agent] || !title) return response({ error: "Choose a specialist and enter a task title." }, 400);
    const created = await env.CC_DB.prepare("INSERT INTO cc_tasks(agent_id,title,details,status) VALUES(?,?,?,'working')").bind(agent, title, details).run();
    const taskId = created.meta?.last_row_id;
    await recordActivity(env, "task-delegated", agent, "Task dispatched to " + AGENTS[agent].name + ": " + title);
    try {
      const taskResult = await askOpenAI(env, AGENTS[agent].instructions + " You have been assigned a delegated task by the owner. Complete the analysis or planning work in your response. You do not have repository, browser, filesystem, or deployment tools in this runtime; never claim to have performed those actions. Return a clear deliverable, findings, and next steps.", "Task: " + title + "\n\nOwner instructions: " + (details || "Provide a useful specialist deliverable."));
      await env.CC_DB.prepare("UPDATE cc_tasks SET result=?,status='done',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(taskResult, taskId).run();
      await saveMessage(env, "private", agent, "agent", "Delegated task: " + title + "\n\n" + taskResult);
      await recordActivity(env, "task-completed", agent, AGENTS[agent].name + " completed delegated task: " + title);
      return response({ id: taskId, ok: true, result: taskResult }, 201);
    } catch (error) {
      await env.CC_DB.prepare("UPDATE cc_tasks SET status='blocked',result=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind("Agent could not complete this task: " + (error?.message || "Unknown error"), taskId).run();
      await recordActivity(env, "task-blocked", agent, AGENTS[agent].name + " could not complete task: " + title);
      return response({ id: taskId, error: error?.message || "Agent task failed." }, 503);
    }
  }
  const taskRoute = url.pathname.match(/^\/api\/tasks\/(\d+)$/);
  if (taskRoute && request.method === "PATCH") {
    const id = Number(taskRoute[1]);
    const parsed = await readJsonBody(request, 2000);
    if (parsed.error) return response({ error: parsed.error }, 400);
    const body = parsed.value;
    const status = cleanText(body.status, 16);
    if (!["queued", "working", "done", "blocked"].includes(status)) return response({ error: "Invalid task status." }, 400);
    await env.CC_DB.prepare("UPDATE cc_tasks SET status=?,updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE id=?").bind(status, id).run();
    await recordActivity(env, "task-status", "owner", "Task #" + id + " marked " + status + ".");
    return response({ ok: true });
  }
  if (url.pathname === "/api/activity" && request.method === "GET") {
    const rows = await env.CC_DB.prepare("SELECT id,event_type,agent_id,summary,created_at FROM cc_activity ORDER BY id DESC LIMIT 50").all();
    return response({ activity: rows.results || [] });
  }
  return response({ error: "Not found" }, 404);
}
export default {
  async fetch(request, env) {
    try {
      const result = await handle(request, env);
      const headers = new Headers(result.headers);
      for (const [key, value] of Object.entries(corsHeaders(request, env))) if (value) headers.set(key, value);
      return new Response(result.body, { status: result.status, headers });
    } catch (error) {
      return response({ error: error?.message || "Unexpected Command Center API error." }, 500, corsHeaders(request, env));
    }
  }
};
