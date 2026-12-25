/* Solomitch's Command Center — AI War Room client.
 * Auth token and API URL are tab-session only; the OpenAI key never reaches this browser.
 */
(() => {
  const root = document.getElementById("warroom");
  if (!root) return;
  const $ = (id) => document.getElementById(id);
  const agents = {
    architect: { name: "Systems Architect", role: "Architecture & integrations", icon: "⌘" },
    builder: { name: "Product Builder", role: "Implementation & engineering", icon: "⚙" },
    sentinel: { name: "QA Sentinel", role: "Testing, security & release safety", icon: "◈" }
  };
  let activeAgent = "architect";
  let apiBase = sessionStorage.getItem("scc-war-api") || "";
  let token = sessionStorage.getItem("scc-war-token") || "";
  let writeEnabled = false;
  let refreshTimer = null;
  const safeDate = (value) => value ? new Date(value).toLocaleString() : "just now";
  function node(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function alert(message) {
    const el = $("warAlert");
    el.textContent = message;
    el.classList.add("show");
  }
  function clearAlert() { $("warAlert").classList.remove("show"); }
  function setStatus(text, good = false) {
    $("warConnectionStatus").textContent = text;
    $("warConnectionStatus").className = good ? "tag" : "tag warn";
  }
  function baseUrl() {
    const value = apiBase.replace(/\/+$/, "");
    if (!/^https:\/\//i.test(value)) throw new Error("Enter your HTTPS Command Center Worker URL.");
    return value;
  }
  async function api(path, options = {}) {
    if (!token) throw new Error("Connect with your Command Center owner token first.");
    const response = await fetch(baseUrl() + path, {
      ...options,
      headers: { "Content-Type": "application/json", "Authorization": "Bearer " + token, ...(options.headers || {}) },
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || "Command Center API error (" + response.status + ").");
    return data;
  }
  function renderMessages(target, messages, emptyText) {
    target.replaceChildren();
    if (!messages?.length) { target.append(node("div", "war-empty", emptyText)); return; }
    for (const message of messages) {
      const card = node("article", "war-message " + (message.role === "owner" ? "owner" : "agent"));
      const meta = node("div", "war-meta");
      const label = message.role === "owner" ? "YOU" : (agents[message.agent_id]?.name || message.agent_id);
      meta.append(node("strong", "", label), node("span", "", safeDate(message.created_at)));
      card.append(meta, node("p", "", message.content));
      target.append(card);
    }
    target.scrollTop = target.scrollHeight;
  }
  async function loadWarRoom() {
    const data = await api("/api/war-room/messages");
    renderMessages($("warRoomFeed"), data.messages, "The war room is quiet. Send a mission brief to get all three specialists working.");
  }
  async function loadPrivate() {
    const data = await api("/api/agents/" + activeAgent + "/messages");
    renderMessages($("warPrivateFeed"), data.messages, "Private channel with " + agents[activeAgent].name + ". Only this specialist's conversation appears here.");
    $("warPrivateTitle").textContent = "Private chat · " + agents[activeAgent].name;
  }
  async function loadTasks() {
    const data = await api("/api/tasks");
    const target = $("warTasks");
    target.replaceChildren();
    if (!data.tasks?.length) { target.append(node("div", "war-empty", "No delegated tasks yet. Assign a task to one of the three specialists.")); return; }
    for (const task of data.tasks) {
      const card = node("article", "war-task");
      const top = node("div", "war-task-top");
      const title = node("strong", "", task.title);
      const status = node("span", "war-status " + task.status, task.status);
      top.append(title, status);
      card.append(top, node("div", "war-help", "Assigned to " + (agents[task.agent_id]?.name || task.agent_id)), node("p", "", task.details || "No additional instructions."));
      if (task.result) card.append(node("p", "war-task-result", task.result));
      const actions = node("div", "war-task-actions");
      for (const [label, value] of [["Start", "working"], ["Complete", "done"], ["Block", "blocked"]]) {
        const button = node("button", "btn", label);
        button.type = "button";
        button.disabled = task.status === value;
        button.addEventListener("click", async () => {
          button.disabled = true;
          try { await api("/api/tasks/" + task.id, { method: "PATCH", body: JSON.stringify({ status: value }) }); await refreshAll(); }
          catch (error) { alert(error.message); button.disabled = false; }
        });
        actions.append(button);
      }
      card.append(actions);
      target.append(card);
    }
  }
  async function loadActivity() {
    const data = await api("/api/activity");
    const target = $("warActivity");
    target.replaceChildren();
    if (!data.activity?.length) { target.append(node("div", "war-empty", "Activity will appear here as agents respond and tasks move.")); return; }
    for (const event of data.activity) {
      const line = node("div", "war-event");
      const detail = node("div", "");
      detail.append(node("div", "", event.summary), node("small", "", safeDate(event.created_at)));
      line.append(detail);
      target.append(line);
    }
  }
  async function loadProposals() {
    const data = await api("/api/proposals");
    const target = $("warProposals");
    target.replaceChildren();
    if (!data.proposals?.length) { target.append(node("div", "war-empty", "No code proposals yet. Ask Product Builder to prepare a specific Command Center change.")); return; }
    for (const proposal of data.proposals) {
      const card = node("article", "war-proposal");
      const head = node("div", "war-proposal-head");
      const title = node("strong", "", proposal.title);
      const status = node("span", "war-status " + (proposal.status === "applied" ? "done" : proposal.status === "failed" ? "blocked" : ""), proposal.status);
      head.append(title, status);
      card.append(head, node("div", "war-help", proposal.path + " · " + (agents[proposal.agent_id]?.name || proposal.agent_id) + " · " + proposal.branch));
      if (proposal.content) {
        const preview = node("pre", "");
        preview.textContent = proposal.content;
        card.append(preview);
      }
      if (proposal.error) card.append(node("p", "war-help", "Commit error: " + proposal.error));
      if (proposal.github_url) {
        const link = node("a", "", "View committed file ↗");
        link.href = proposal.github_url; link.target = "_blank"; link.rel = "noopener";
        card.append(link);
      }
      if (proposal.status === "pending") {
        const actions = node("div", "war-proposal-actions");
        const approve = node("button", "btn primary", "Approve & commit to feature branch");
        const reject = node("button", "btn", "Reject");
        approve.type = reject.type = "button";
        approve.disabled = !writeEnabled;
        if (!writeEnabled) approve.textContent = "GitHub write token required";
        approve.addEventListener("click", async () => {
          if (!window.confirm("Commit this exact proposal to the Command Center feature branch? The casino and production deployment will not be touched.")) return;
          approve.disabled = reject.disabled = true;
          try { await api("/api/proposals/" + proposal.id + "/approve", { method: "POST", body: "{}" }); await refreshAll(); }
          catch (error) { alert(error.message); approve.disabled = reject.disabled = false; }
        });
        reject.addEventListener("click", async () => {
          reject.disabled = approve.disabled = true;
          try { await api("/api/proposals/" + proposal.id + "/reject", { method: "POST", body: "{}" }); await refreshAll(); }
          catch (error) { alert(error.message); reject.disabled = approve.disabled = false; }
        });
        actions.append(approve, reject);
        card.append(actions);
      }
      target.append(card);
    }
  }
  async function refreshAll() {
    await Promise.all([loadWarRoom(), loadTasks(), loadActivity(), loadPrivate(), loadProposals()]);
  }
  function renderAgents() {
    const target = $("warAgents");
    target.replaceChildren();
    for (const [id, agent] of Object.entries(agents)) {
      const button = node("button", "war-agent");
      button.type = "button";
      button.setAttribute("aria-pressed", String(id === activeAgent));
      button.append(node("span", "war-avatar", agent.icon));
      const labels = node("span", "");
      labels.append(node("strong", "", agent.name), node("small", "", agent.role));
      button.append(labels);
      button.addEventListener("click", async () => {
        activeAgent = id;
        renderAgents();
        clearAlert();
        try { await loadPrivate(); } catch (error) { alert(error.message); }
      });
      target.append(button);
    }
  }
  async function connect() {
    clearAlert();
    apiBase = $("warApiUrl").value.trim();
    token = $("warOwnerToken").value.trim();
    try {
      baseUrl();
      if (token.length < 32) throw new Error("Use the long random owner token configured as the Worker secret (at least 32 characters).");
      sessionStorage.setItem("scc-war-api", apiBase);
      sessionStorage.setItem("scc-war-token", token);
      const healthResponse = await fetch(baseUrl() + "/api/health", { cache: "no-store" });
      if (!healthResponse.ok) throw new Error("Could not verify Command Center API health.");
      const health = await healthResponse.json();
      writeEnabled = !!health.githubWriteConfigured;
      await api("/api/session");
      await refreshAll();
      window.dispatchEvent(new Event("scc-api-connected"));
      setStatus("CONNECTED · GITHUB + WEB + CODE" + (health.browserAutomationConfigured ? " + BROWSER" : ""), true);
      $("warConnectionHelp").textContent = "Connected. GitHub repository reads, OpenAI web search, and hosted code execution are enabled. " + (health.browserAutomationConfigured ? "TinyFish live browser is configured. " : "TinyFish live browser is optional and not configured yet. ") + (writeEnabled ? "Owner-approved GitHub commits are enabled." : "Agents can draft proposals, but committing them requires a GitHub token with Contents write access.") + (health.projectLibraryStorageConfigured && health.databaseConfigured ? " Private Shared Project Library storage is configured." : " Shared Project Library uploads need the dedicated private R2 bucket and D1 database configured.") + " Owner token is held in this tab's sessionStorage only.";
      $("warOwnerToken").value = "";
      if (refreshTimer) clearInterval(refreshTimer);
      refreshTimer = setInterval(() => refreshAll().catch(error => setStatus(error.message)), 25000);
    } catch (error) {
      sessionStorage.removeItem("scc-war-token");
      token = "";
      setStatus("NOT CONNECTED");
      alert(error.message);
    }
  }
  $("warApiUrl").value = apiBase;
  renderAgents();
  $("warConnect").addEventListener("click", connect);
  $("warDisconnect").addEventListener("click", () => {
    sessionStorage.removeItem("scc-war-token");
    sessionStorage.removeItem("scc-war-api");
    token = ""; apiBase = ""; writeEnabled = false;
    if (refreshTimer) clearInterval(refreshTimer);
    $("warApiUrl").value = ""; $("warOwnerToken").value = "";
    setStatus("DISCONNECTED");
    $("warConnectionHelp").textContent = "Credentials cleared from this tab.";
  });
  $("warRun").addEventListener("click", async () => {
    clearAlert();
    const prompt = $("warPrompt").value.trim();
    if (!prompt) return alert("Write a mission brief first.");
    const button = $("warRun");
    button.disabled = true; button.textContent = "Three agents working…";
    try {
      await api("/api/war-room/run", { method: "POST", body: JSON.stringify({ prompt }) });
      $("warPrompt").value = "";
      await refreshAll();
    } catch (error) { alert(error.message); }
    finally { button.disabled = false; button.textContent = "Dispatch to all 3 agents"; }
  });
  $("warPrivateSend").addEventListener("click", async () => {
    clearAlert();
    const message = $("warPrivateInput").value.trim();
    if (!message) return;
    const button = $("warPrivateSend");
    button.disabled = true;
    try {
      await api("/api/agents/" + activeAgent + "/chat", { method: "POST", body: JSON.stringify({ message }) });
      $("warPrivateInput").value = "";
      await Promise.all([loadPrivate(), loadActivity()]);
    } catch (error) { alert(error.message); }
    finally { button.disabled = false; }
  });
  $("warPrivateInput").addEventListener("keydown", event => {
    if (event.key === "Enter" && !event.shiftKey && window.matchMedia("(min-width:761px)").matches) {
      event.preventDefault(); $("warPrivateSend").click();
    }
  });
  $("warTaskForm").addEventListener("submit", async event => {
    event.preventDefault();
    clearAlert();
    const title = $("warTaskTitle").value.trim();
    if (!title) return;
    const button = $("warTaskSubmit");
    button.disabled = true;
    try {
      await api("/api/tasks", { method: "POST", body: JSON.stringify({ agent_id: $("warTaskAgent").value, title, details: $("warTaskDetails").value.trim() }) });
      $("warTaskForm").reset();
      await Promise.all([loadTasks(), loadActivity()]);
    } catch (error) { alert(error.message); }
    finally { button.disabled = false; }
  });
  $("warRefresh").addEventListener("click", () => refreshAll().catch(error => alert(error.message)));
  $("warProposalRefresh").addEventListener("click", () => loadProposals().catch(error => alert(error.message)));
  $("warPrivateInput").addEventListener("input", () => { if ($("warPrivateInput").value.length > 2400) $("warPrivateInput").value = $("warPrivateInput").value.slice(0, 2400); });
  if (token && apiBase) {
    $("warApiUrl").value = apiBase;
    setStatus("SESSION SAVED · RECONNECT TO VERIFY");
  }
})();
