/* Solomitch's Command Center — AI War Room client.
 * Auth token and API URL are tab-session only; provider API keys never reach this browser.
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
  const providerTestStatus = {};
  const dirtyRoutes = new Set();
  let editingMemoryId = null;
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
  const providerDefaults = {
    openai: "gpt-6.3-astra",
    anthropic: "claude-sonnet-5-6",
    gemini: "gemini-helium"
  };
  async function loadRouting() {
    const data = await api("/api/ai/routing");
    const routes = data.routing || [];
    const providers = data.providers || [];
    const status = $("warProviderStatus");
    status.replaceChildren();
    const browserStatus = $("warBrowserStatus");
    if (browserStatus) {
      const browserSeconds = Math.ceil((Number(data.browser?.today_ms) || 0) / 1000);
      const browserLimit = Math.floor((Number(data.browser?.daily_limit_ms) || 60000) / 1000);
      const browserBudget = " Daily browser-time budget: " + browserSeconds + " / " + browserLimit + " seconds used.";
      browserStatus.textContent = data.browser?.enabled
        ? "Forge Browser: enabled for guarded, read-only static-page inspection. Cross-host navigation and interactive actions remain blocked." + browserBudget
        : "Forge Browser: disabled. It will not launch browser sessions until the separate network-egress protection has been independently verified." + browserBudget;
    }
    for (const provider of providers) {
      const test = providerTestStatus[provider.id];
      const state = test === "reachable" ? " · reachable" : test === "failed" ? " · test failed" : provider.configured ? " · key configured · not tested" : " · key missing";
      const chip = node("span", "war-provider-chip " + (provider.configured ? "ready" : "missing"),
        (provider.configured ? "● " : "○ ") + provider.label + state);
      status.append(chip);
      status.append(document.createTextNode("   "));
    }
    const target = $("warRoutingList");
    if (dirtyRoutes.size) {
      await loadUsage();
      return;
    }
    target.replaceChildren();
    for (const route of routes) {
      const agent = agents[route.agent_id];
      const row = node("div", "war-route-row");
      const identity = node("div", "war-route-agent");
      identity.append(node("strong", "", agent?.name || route.agent_id), node("small", "", agent?.role || "Specialist"));
      row.append(identity);

      const providerLabel = node("label", "", "Provider");
      const providerSelect = document.createElement("select");
      providerSelect.className = "war-field";
      for (const provider of providers) {
        const option = document.createElement("option");
        option.value = provider.id;
        option.textContent = provider.label + (provider.configured ? "" : " · key missing");
        option.disabled = !provider.configured;
        providerSelect.append(option);
      }
      providerSelect.value = route.provider;
      providerLabel.append(providerSelect);
      row.append(providerLabel);

      const modelLabel = node("label", "", "Model ID");
      const modelInput = document.createElement("input");
      modelInput.className = "war-field";
      modelInput.type = "text";
      modelInput.maxLength = 100;
      modelInput.autocomplete = "off";
      modelInput.spellcheck = false;
      modelInput.value = route.model;
      modelInput.placeholder = providerDefaults[route.provider] || "Provider model ID";
      modelLabel.append(modelInput);
      row.append(modelLabel);

      const budgetLabel = node("label", "", "Monthly token cap · 0 = unlimited");
      const budgetInput = document.createElement("input");
      budgetInput.className = "war-field";
      budgetInput.type = "number";
      budgetInput.min = "0";
      budgetInput.max = "1000000000";
      budgetInput.step = "1000";
      budgetInput.value = String(route.monthly_token_limit || 0);
      budgetLabel.append(budgetInput);
      row.append(budgetLabel);

      const actions = node("div", "war-route-actions");
      providerSelect.addEventListener("change", () => {
        modelInput.placeholder = providerDefaults[providerSelect.value] || "Provider model ID";
        modelInput.value = providerDefaults[providerSelect.value] || "";
        dirtyRoutes.add(route.agent_id);
        test.disabled = true;
        test.title = "Save the new provider assignment before testing it.";
      });
      modelInput.addEventListener("input", () => { dirtyRoutes.add(route.agent_id); test.disabled = true; test.title = "Save the updated model ID before testing it."; });
      budgetInput.addEventListener("input", () => { dirtyRoutes.add(route.agent_id); test.disabled = true; test.title = "Save route settings before testing the saved assignment."; });
      const save = node("button", "btn primary war-route-save", "Save route");
      save.type = "button";
      save.addEventListener("click", async () => {
        save.disabled = true;
        save.textContent = "Saving…";
        try {
          await api("/api/ai/routing/" + route.agent_id, {
            method: "PATCH",
            body: JSON.stringify({
              provider: providerSelect.value,
              model: modelInput.value.trim() || providerDefaults[providerSelect.value],
              monthly_token_limit: Number(budgetInput.value)
            })
          });
          dirtyRoutes.delete(route.agent_id);
          await loadRouting();
        } catch (error) {
          alert(error.message);
          save.disabled = false;
          save.textContent = "Save route";
        }
      });
      const test = node("button", "btn war-route-test", "Test connection");
      test.type = "button";
      test.disabled = !providers.find(provider => provider.id === route.provider)?.configured || dirtyRoutes.has(route.agent_id);
      test.addEventListener("click", async () => {
        test.disabled = true;
        test.textContent = "Testing…";
        try {
          const result = await api("/api/ai/providers/test", {
            method: "POST",
            body: JSON.stringify({ agent_id: route.agent_id })
          });
          providerTestStatus[result.provider] = "reachable";
          await loadRouting();
          alert((agents[result.agent_id]?.name || result.agent_id) + " provider responded: " + result.provider + " · " + result.model + ". " + result.reply);
        } catch (error) {
          providerTestStatus[providerSelect.value] = "failed";
          await loadRouting().catch(() => {});
          alert(error.message);
        }
      });
      actions.append(save, test);
      row.append(actions);
      target.append(row);
    }
    await loadUsage();
  }
  async function loadUsage() {
    const data = await api("/api/ai/usage");
    const target = $("warUsageSummary");
    target.replaceChildren();
    const usage = data.usage || [];
    if (!usage.length) {
      target.append(node("div", "war-empty", "No provider usage recorded for " + (data.month || "this month") + "."));
      return;
    }
    for (const item of usage) {
      const card = node("div", "war-usage-item");
      const agentName = agents[item.agent_id]?.name || item.agent_id;
      const total = (Number(item.input_tokens) || 0) + (Number(item.output_tokens) || 0);
      card.append(
        node("strong", "", agentName + " · " + item.provider),
        node("small", "", Number(item.requests || 0).toLocaleString() + " requests · " + total.toLocaleString() + " tokens")
      );
      target.append(card);
    }
  }
  function resetMemoryForm() {
    editingMemoryId = null;
    $("warMemoryForm").reset();
    $("warMemorySave").textContent = "Save memory";
    $("warMemoryCancel").hidden = true;
  }
  async function loadMemory() {
    const data = await api("/api/memory");
    const entries = data.memory || [];
    $("warMemoryCount").textContent = entries.length.toLocaleString() + " / 120 notes";
    const target = $("warMemoryList");
    target.replaceChildren();
    if (!entries.length) {
      target.append(node("div", "war-empty", "No shared memory yet. Add a decision, project constraint, preference, fact, or to-do for all specialists."));
      return;
    }
    for (const item of entries) {
      const card = node("article", "war-memory-item");
      const head = node("div", "war-memory-item-head");
      const title = node("strong", "", item.title);
      const metadata = node("div", "war-memory-meta",
        item.category.toUpperCase() + (item.pinned ? " · PINNED" : "") + " · UPDATED " + safeDate(item.updated_at));
      head.append(title, metadata);
      card.append(head, node("p", "war-memory-item-body", item.body));
      const actions = node("div", "war-memory-item-actions");
      const pin = node("button", "btn war-memory-action", item.pinned ? "Unpin" : "Pin");
      pin.type = "button";
      pin.addEventListener("click", async () => {
        pin.disabled = true;
        try {
          await api("/api/memory/" + item.id, { method: "PATCH", body: JSON.stringify({ pinned: !item.pinned }) });
          await loadMemory();
        } catch (error) {
          alert(error.message);
          pin.disabled = false;
        }
      });
      const edit = node("button", "btn war-memory-action", "Edit");
      edit.type = "button";
      edit.addEventListener("click", () => {
        editingMemoryId = item.id;
        $("warMemoryTitle").value = item.title;
        $("warMemoryBody").value = item.body;
        $("warMemoryCategory").value = item.category;
        $("warMemoryPinned").checked = !!item.pinned;
        $("warMemorySave").textContent = "Update memory";
        $("warMemoryCancel").hidden = false;
        $("warMemoryTitle").focus();
      });
      const remove = node("button", "btn war-memory-action danger", "Delete");
      remove.type = "button";
      remove.addEventListener("click", async () => {
        if (!window.confirm("Delete this Forge Memory note? All specialists will stop receiving it.")) return;
        remove.disabled = true;
        try {
          await api("/api/memory/" + item.id, { method: "DELETE" });
          if (editingMemoryId === item.id) resetMemoryForm();
          await loadMemory();
        } catch (error) {
          alert(error.message);
          remove.disabled = false;
        }
      });
      actions.append(pin, edit, remove);
      card.append(actions);
      target.append(card);
    }
  }
  let activeCaseId = null;
  let activeCaseData = null;
  let caseFiles = [];
  let casePreviewUrls = [];
  function caseMessage(message) {
    const target = $("caseAlert");
    target.textContent = message;
    target.classList.add("show");
  }
  function caseClearMessage() { $("caseAlert").classList.remove("show"); }
  function filterCaseList() {
    const query=$("caseSearch").value.trim().toLowerCase();
    for(const button of $("caseList").querySelectorAll(".case-list-item"))button.hidden=!!query&&!button.textContent.toLowerCase().includes(query);
  }
  function filterCaseItems() {
    const query=$("caseItemSearch").value.trim().toLowerCase();
    for(const card of $("caseItems").querySelectorAll(".case-item-card"))card.hidden=!!query&&!card.textContent.toLowerCase().includes(query);
  }
  async function loadCaseBoard() {
    const [caseResult, fileResult] = await Promise.all([api("/api/cases"), api("/api/files")]);
    caseFiles = fileResult.files || [];
    const cases = caseResult.cases || [];
    if (!activeCaseId || !cases.some(item => item.id === activeCaseId)) activeCaseId = cases[0]?.id || null;
    const list = $("caseList");
    list.replaceChildren();
    if (!cases.length) list.append(node("div","war-empty","No investigations yet. Create one to start your evidence wall."));
    for (const item of cases) {
      const button = node("button","case-list-item" + (item.id === activeCaseId ? " active" : ""));
      button.type = "button";
      button.setAttribute("aria-pressed",String(item.id === activeCaseId));
      const top = node("span","case-list-top");
      top.append(node("strong","",item.title),node("small","",String(item.item_count || 0)+" items"));
      button.append(top,node("span","case-list-meta",item.status.toUpperCase()+" · UPDATED "+safeDate(item.updated_at)));
      button.addEventListener("click",async()=>{activeCaseId=item.id;await loadCaseBoard();});
      list.append(button);
    }
    filterCaseList();
    if (!activeCaseId) {
      activeCaseData = null;
      $("caseDetail").hidden = true;
      $("caseEmpty").hidden = false;
      $("caseEvidenceStatus").textContent = "Select a case before uploading evidence.";
      return;
    }
    const data = await api("/api/cases/"+activeCaseId);
    activeCaseData = data;
    $("caseDetail").hidden = false;
    $("caseEmpty").hidden = true;
    $("caseDetailTitle").textContent = data.case.title;
    $("caseDetailSummary").textContent = data.case.summary || "No investigation summary yet.";
    $("caseDetailTitleInput").value = data.case.title;
    $("caseDetailSummaryInput").value = data.case.summary || "";
    $("caseDetailStatus").value = data.case.status;
    $("caseDetailCount").textContent = (data.items?.length || 0)+" items · "+(data.links?.length || 0)+" links";
    $("caseEvidenceStatus").textContent = "Uploads will be attached to “"+data.case.title+"” and retained in the Shared Project Library.";
    renderCaseItems(data.items || [],data.attachments || []);
    renderCaseLinks(data.links || [],data.items || []);
  }
  function editorToggleHandler(button,editor) {
    button.addEventListener("click",()=>{editor.hidden=!editor.hidden;button.textContent=editor.hidden?"Edit details":"Close editor";button.setAttribute("aria-expanded",String(!editor.hidden));if(!editor.hidden)editor.querySelector("input")?.focus();});
  }
  function renderCaseItems(items,attachments) {
    casePreviewUrls.forEach(url=>URL.revokeObjectURL(url));casePreviewUrls=[];
    const target=$("caseItems"); target.replaceChildren();
    const attachedByItem=new Map();
    for(const file of attachments){if(!attachedByItem.has(file.item_id))attachedByItem.set(file.item_id,[]);attachedByItem.get(file.item_id).push(file);}
    if(!items.length)target.append(node("div","war-empty","This investigation has no records yet. Add a lead, source, hypothesis, question, decision, action, or upload evidence."));
    for(const item of items){
      const card=node("article","case-item-card");
      const head=node("div","case-item-head");
      const identity=node("div","");
      identity.append(node("span","case-item-type",item.item_type.toUpperCase()),node("h4","",item.title));
      const status=node("span","war-status "+(item.status==="verified"||item.status==="resolved"?"done":item.status==="disputed"?"blocked":""),item.status);
      head.append(identity,status); card.append(head);
      if(item.body)card.append(node("p","case-item-body",item.body));
      const meta=node("div","case-item-meta");
      meta.textContent="Added "+safeDate(item.created_at)+" · Updated "+safeDate(item.updated_at)+(item.assigned_agent?" · Assigned: "+(agents[item.assigned_agent]?.name||item.assigned_agent):" · Unassigned");
      card.append(meta);
      if(item.source_url){
        const source=node("a","case-source",item.source_title||"Open source ↗");
        source.href=item.source_url;source.target="_blank";source.rel="noopener noreferrer";card.append(source);
      } else if(item.source_title) card.append(node("div","case-source-label",item.source_title));
      const detailsToggle=node("button","btn case-item-detail-toggle","Edit details");detailsToggle.type="button";
      const editor=node("div","case-item-editor");editor.id="case-editor-"+item.id;editor.hidden=true;detailsToggle.setAttribute("aria-expanded","false");detailsToggle.setAttribute("aria-controls",editor.id);
      const editTitle=document.createElement("input");editTitle.className="war-field";editTitle.maxLength=180;editTitle.value=item.title;editTitle.setAttribute("aria-label","Evidence title");
      const editBody=document.createElement("textarea");editBody.className="war-input";editBody.maxLength=5000;editBody.rows=3;editBody.value=item.body||"";editBody.setAttribute("aria-label","Evidence findings and notes");
      const editSourceTitle=document.createElement("input");editSourceTitle.className="war-field";editSourceTitle.maxLength=300;editSourceTitle.value=item.source_title||"";editSourceTitle.placeholder="Source title";editSourceTitle.setAttribute("aria-label","Source title");
      const editSourceUrl=document.createElement("input");editSourceUrl.className="war-field";editSourceUrl.type="url";editSourceUrl.maxLength=2048;editSourceUrl.value=item.source_url||"";editSourceUrl.placeholder="https://…";editSourceUrl.setAttribute("aria-label","Source URL");
      const editorActions=node("div","case-item-editor-actions");
      const editorSave=node("button","btn primary","Save evidence details");editorSave.type="button";
      const editorCancel=node("button","btn","Cancel");editorCancel.type="button";
      editorToggleHandler(detailsToggle,editor);
      editorCancel.addEventListener("click",()=>{editTitle.value=item.title;editBody.value=item.body||"";editSourceTitle.value=item.source_title||"";editSourceUrl.value=item.source_url||"";editor.hidden=true;detailsToggle.textContent="Edit details";detailsToggle.setAttribute("aria-expanded","false");});
      editorSave.addEventListener("click",async()=>{if(!editTitle.value.trim())return caseMessage("An evidence item needs a title.");editorSave.disabled=true;try{await api("/api/case-items/"+item.id,{method:"PATCH",body:JSON.stringify({title:editTitle.value.trim(),body:editBody.value.trim(),source_title:editSourceTitle.value.trim(),source_url:editSourceUrl.value.trim()})});await loadCaseBoard();await loadActivity();caseMessage("Evidence details saved.");}catch(error){caseMessage(error.message);}finally{editorSave.disabled=false;}});
      const editorTitleLabel=node("label","eyebrow","Item title");editorTitleLabel.append(editTitle);
      const editorBodyLabel=node("label","eyebrow","Findings / notes");editorBodyLabel.append(editBody);
      const editorSourceGrid=node("div","case-form-grid");
      const editorSourceTitleLabel=node("label","eyebrow","Source title");editorSourceTitleLabel.append(editSourceTitle);
      const editorSourceUrlLabel=node("label","eyebrow","Source URL");editorSourceUrlLabel.append(editSourceUrl);
      editorSourceGrid.append(editorSourceTitleLabel,editorSourceUrlLabel);
      editorActions.append(editorSave,editorCancel);
      editor.append(editorTitleLabel,editorBodyLabel,editorSourceGrid,editorActions);
      card.append(detailsToggle,editor);
      const controls=node("div","case-item-controls");
      const statusSelect=document.createElement("select");statusSelect.className="war-field";statusSelect.setAttribute("aria-label","Verification status for "+item.title);
      for(const value of ["unverified","researching","verified","disputed","resolved"]){const option=document.createElement("option");option.value=value;option.textContent=value;statusSelect.append(option);}
      statusSelect.value=item.status;
      const agentSelect=document.createElement("select");agentSelect.className="war-field";agentSelect.setAttribute("aria-label","Assigned specialist for "+item.title);
      for(const [value,label] of [["","Unassigned"],["architect","Systems Architect"],["builder","Product Builder"],["sentinel","QA Sentinel"]]){const option=document.createElement("option");option.value=value;option.textContent=label;agentSelect.append(option);}
      agentSelect.value=item.assigned_agent||"";
      const save=node("button","btn","Save");save.type="button";
      save.addEventListener("click",async()=>{save.disabled=true;try{await api("/api/case-items/"+item.id,{method:"PATCH",body:JSON.stringify({status:statusSelect.value,assigned_agent:agentSelect.value})});await loadCaseBoard();await loadActivity();}catch(error){caseMessage(error.message);save.disabled=false;}});
      const delegate=node("button","btn","Dispatch to specialist");delegate.type="button";delegate.disabled=!agentSelect.value||activeCaseData.case.status!=="active";delegate.title=activeCaseData.case.status==="active"?"Runs the selected specialist immediately.":"Reopen this investigation before dispatching a specialist.";agentSelect.addEventListener("change",()=>{delegate.disabled=!agentSelect.value||activeCaseData.case.status!=="active";});
      delegate.addEventListener("click",async()=>{const agentId=agentSelect.value;if(!agentId)return caseMessage("Assign a specialist before dispatching.");if(activeCaseData.case.status!=="active")return caseMessage("Reopen this paused or closed investigation before dispatching a specialist.");if(!window.confirm("Dispatch this investigation item to "+(agents[agentId]?.name||agentId)+" now? This immediately runs the specialist's configured AI provider and may use API credits."))return;delegate.disabled=true;try{await api("/api/case-items/"+item.id,{method:"PATCH",body:JSON.stringify({status:statusSelect.value,assigned_agent:agentId})});const details=("Investigation: "+activeCaseData.case.title+" · Item type: "+item.item_type+" · Current status: "+statusSelect.value+" · Findings: "+item.body+" · Source: "+(item.source_url||"Not supplied")+" · Review the attached evidence in the Case Board and report findings to the owner.").slice(0,1200);await api("/api/tasks",{method:"POST",body:JSON.stringify({agent_id:agentId,title:"Case: "+item.title,details})});caseMessage("Dispatched to "+(agents[agentId]?.name||agentId)+". The specialist ran and the response was recorded on the War Room task board.");await Promise.all([loadCaseBoard(),loadTasks(),loadActivity()]);}catch(error){caseMessage(error.message);}finally{delegate.disabled=false;}});
      controls.append(statusSelect,agentSelect,save,delegate);card.append(controls);
      const files=attachedByItem.get(item.id)||[];
      if(files.length){
        const fileList=node("div","case-attachment-list");
        fileList.append(node("strong","","Attached files"));
        for(const file of files){
          const row=node("div","case-attachment");
          row.append(node("span","",file.file_name+" · "+(Number(file.size_bytes)/1024/1024).toFixed(2)+" MB"));
          const download=node("button","btn","Download");download.type="button";download.setAttribute("aria-label","Download "+file.file_name);
          download.addEventListener("click",async()=>{download.disabled=true;try{const response=await fetch(baseUrl()+"/api/files/"+file.file_id+"/download",{headers:{Authorization:"Bearer "+token},cache:"no-store"});if(!response.ok)throw new Error("Could not retrieve this private file.");const blob=await response.blob(),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=file.file_name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);}catch(error){caseMessage(error.message);}finally{download.disabled=false;}});
          row.append(download);
          if(["image/png","image/jpeg","image/webp","image/gif"].includes(file.mime_type)){
            const preview=node("button","btn","Preview");preview.type="button";preview.setAttribute("aria-label","Preview "+file.file_name);
            const image=node("img","case-attachment-preview");image.alt="Evidence preview: "+file.file_name;image.hidden=true;
            preview.addEventListener("click",async()=>{preview.disabled=true;preview.textContent="Loading…";try{const response=await fetch(baseUrl()+"/api/files/"+file.file_id+"/preview",{headers:{Authorization:"Bearer "+token},cache:"no-store"});if(!response.ok)throw new Error("Could not retrieve the private evidence preview.");if(image.dataset.objectUrl){URL.revokeObjectURL(image.dataset.objectUrl);casePreviewUrls=casePreviewUrls.filter(url=>url!==image.dataset.objectUrl);}const objectUrl=URL.createObjectURL(await response.blob());image.dataset.objectUrl=objectUrl;casePreviewUrls.push(objectUrl);image.src=objectUrl;image.hidden=false;preview.textContent="Reload preview";}catch(error){caseMessage(error.message);preview.textContent="Preview";}finally{preview.disabled=false;}});
            row.append(preview);fileList.append(row,image);
          } else fileList.append(row);
          const detach=node("button","btn","Detach");detach.type="button";detach.setAttribute("aria-label","Detach "+file.file_name+" from this case item");
          detach.addEventListener("click",async()=>{detach.disabled=true;try{await api("/api/case-items/"+item.id+"/files/"+file.file_id,{method:"DELETE"});await loadCaseBoard();}catch(error){caseMessage(error.message);detach.disabled=false;}});
          row.append(detach);
        }
        card.append(fileList);
      }
      if(caseFiles.length){
        const attach=node("div","case-attach-existing");
        const select=document.createElement("select");select.className="war-field";select.setAttribute("aria-label","Choose an existing Project Library file to attach");
        const placeholder=document.createElement("option");placeholder.value="";placeholder.textContent="Attach an existing Project Library file…";select.append(placeholder);
        for(const file of caseFiles){const option=document.createElement("option");option.value=String(file.id);option.textContent=file.file_name;select.append(option);}
        const add=node("button","btn","Attach");add.type="button";
        add.addEventListener("click",async()=>{if(!select.value)return;add.disabled=true;try{await api("/api/case-items/"+item.id+"/files",{method:"POST",body:JSON.stringify({file_id:Number(select.value)})});await loadCaseBoard();await loadActivity();}catch(error){caseMessage(error.message);add.disabled=false;}});
        attach.append(select,add);card.append(attach);
      }
      target.append(card);
    }
    filterCaseItems();
    const from=$("caseLinkFrom"),to=$("caseLinkTo");
    for(const select of [from,to]){select.replaceChildren();for(const item of items){const option=document.createElement("option");option.value=item.id;option.textContent=item.title;select.append(option);}}
    if(items.length>1)to.value=items[1].id;
    if(items.length<2){$("caseLinkForm").querySelector("button").disabled=true;}else{$("caseLinkForm").querySelector("button").disabled=false;}
  }
  function renderCaseLinks(links,items) {
    const target=$("caseLinks");target.replaceChildren();
    const names=new Map(items.map(item=>[item.id,item.title]));
    if(!links.length){target.append(node("div","war-empty","No relationships yet. Connect two findings to show how they support, contradict, or depend on each other."));return;}
    for(const link of links){
      const row=node("div","case-link-row");
      row.append(node("strong","",names.get(link.from_item_id)||"Unknown item"),node("span","case-link-type",link.relationship.replace("_"," ")),node("strong","",names.get(link.to_item_id)||"Unknown item"),node("small","",safeDate(link.created_at)));
      target.append(row);
    }
  }
  async function createCase(event) {
    event.preventDefault();caseClearMessage();
    const title=$("caseCreateTitle").value.trim();if(!title)return;
    const button=$("caseCreateForm").querySelector("button");button.disabled=true;
    try{const result=await api("/api/cases",{method:"POST",body:JSON.stringify({title,summary:$("caseCreateSummary").value.trim()})});activeCaseId=result.case.id;$("caseCreateForm").reset();await loadCaseBoard();await loadActivity();}
    catch(error){caseMessage(error.message);}finally{button.disabled=false;}
  }
  async function addCaseItem(event) {
    event.preventDefault();caseClearMessage();if(!activeCaseId)return;
    const button=$("caseItemSubmit");button.disabled=true;
    try{
      await api("/api/cases/"+activeCaseId+"/items",{method:"POST",body:JSON.stringify({
        item_type:$("caseItemType").value,title:$("caseItemTitle").value.trim(),body:$("caseItemBody").value.trim(),
        source_title:$("caseSourceTitle").value.trim(),source_url:$("caseSourceUrl").value.trim(),
        status:$("caseItemStatus").value,assigned_agent:$("caseAssignedAgent").value
      })});
      $("caseItemForm").reset();await loadCaseBoard();await loadActivity();
    }catch(error){caseMessage(error.message);}finally{button.disabled=false;}
  }
  async function uploadCaseEvidence() {
    caseClearMessage();const files=Array.from($("caseEvidenceFiles").files||[]);
    if(!activeCaseId)return caseMessage("Create or select a case before uploading evidence.");
    if(!files.length)return caseMessage("Choose one or more files first.");
    const button=$("caseEvidenceUpload");button.disabled=true;let uploaded=0,attached=0;
    try{
      for(const file of files){
        if(file.size>25*1024*1024)throw new Error(file.name+" exceeds the 25 MB per-file limit.");
        $("caseEvidenceStatus").textContent="Uploading "+file.name+" ("+(uploaded+1)+"/"+files.length+") to private storage…";
        const stored=await api("/api/files",{method:"POST",headers:{"Content-Type":file.type||"application/octet-stream","X-File-Name":file.name,"X-File-Category":$("caseEvidenceCategory").value,"X-File-Notes":$("caseEvidenceNotes").value.trim()},body:file});
        uploaded++;
        const item=await api("/api/cases/"+activeCaseId+"/items",{method:"POST",body:JSON.stringify({item_type:"evidence",title:file.name,body:$("caseEvidenceNotes").value.trim(),source_title:"Private Project Library · "+file.name,status:"unverified"})});
        await api("/api/case-items/"+item.item.id+"/files",{method:"POST",body:JSON.stringify({file_id:stored.id})});
        attached++;
      }
      $("caseEvidenceFiles").value="";$("caseEvidenceNotes").value="";
      $("caseEvidenceStatus").textContent="Uploaded and attached "+attached+" evidence file"+(attached===1?"":"s")+" to this case. Originals remain in the Shared Project Library.";
      await loadCaseBoard();await loadActivity();
    }catch(error){$("caseEvidenceStatus").textContent="Uploaded "+uploaded+" file(s); attached "+attached+". "+error.message;caseMessage(error.message);await loadCaseBoard().catch(()=>{});}
    finally{button.disabled=false;}
  }
  async function saveCaseDetails(event) {
    event?.preventDefault();
    if(!activeCaseId)return;
    const button=$("caseSaveDetails");button.disabled=true;
    try{await api("/api/cases/"+activeCaseId,{method:"PATCH",body:JSON.stringify({title:$("caseDetailTitleInput").value.trim(),summary:$("caseDetailSummaryInput").value.trim(),status:$("caseDetailStatus").value})});await loadCaseBoard();await loadActivity();caseMessage("Investigation details saved.");}
    catch(error){caseMessage(error.message);}finally{button.disabled=false;}
  }
  async function connectCaseItems(event) {
    event.preventDefault();if(!activeCaseId)return;
    const button=$("caseLinkForm").querySelector("button");button.disabled=true;
    try{await api("/api/cases/"+activeCaseId+"/links",{method:"POST",body:JSON.stringify({from_item_id:$("caseLinkFrom").value,to_item_id:$("caseLinkTo").value,relationship:$("caseLinkType").value})});await loadCaseBoard();await loadActivity();}
    catch(error){caseMessage(error.message);}finally{button.disabled=false;}
  }
  async function refreshAll() {
    await Promise.all([loadWarRoom(), loadTasks(), loadActivity(), loadPrivate(), loadProposals(), loadRouting(), loadMemory()]);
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
      if(document.getElementById("cases")?.classList.contains("active")) await loadCaseBoard();
      window.dispatchEvent(new Event("scc-api-connected"));
      setStatus("CONNECTED · FORGE AI GATEWAY", true);
      $("warConnectionHelp").textContent = "Connected to Forge. Provider API keys remain server-side. Forge Memory is owner-managed in Forge D1 and shared across specialists. OpenAI exposes hosted web search and code execution; Claude and Gemini receive the shared Forge function tools. Forge Browser is implemented but stays disabled pending independent network-egress verification. " + (writeEnabled ? "Owner-approved GitHub commits are enabled." : "Agents can draft proposals, but commits require a GitHub Contents-write token.") + (health.projectLibraryStorageConfigured && health.databaseConfigured ? " Private Project Library storage is configured." : " Shared Project Library storage is not fully configured.") + " The owner token stays in this tab session only.";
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
  $("warMemoryForm").addEventListener("submit", async event => {
    event.preventDefault();
    clearAlert();
    const title = $("warMemoryTitle").value.trim();
    const body = $("warMemoryBody").value.trim();
    if (!title || !body) return;
    const button = $("warMemorySave");
    button.disabled = true;
    const priorText = button.textContent;
    button.textContent = editingMemoryId ? "Updating…" : "Saving…";
    try {
      const payload = {
        title,
        body,
        category: $("warMemoryCategory").value,
        pinned: $("warMemoryPinned").checked
      };
      await api(editingMemoryId ? "/api/memory/" + editingMemoryId : "/api/memory", {
        method: editingMemoryId ? "PATCH" : "POST",
        body: JSON.stringify(payload)
      });
      resetMemoryForm();
      await Promise.all([loadMemory(), loadActivity()]);
    } catch (error) {
      alert(error.message);
      button.textContent = priorText;
    } finally {
      button.disabled = false;
    }
  });
  $("warMemoryCancel").addEventListener("click", resetMemoryForm);
  document.querySelector('[data-view="cases"]')?.addEventListener("click",()=>{if(token)loadCaseBoard().catch(error=>caseMessage(error.message));});
  $("caseSearch").addEventListener("input",filterCaseList);
  $("caseItemSearch").addEventListener("input",filterCaseItems);
  $("caseCreateForm").addEventListener("submit",createCase);
  $("caseItemForm").addEventListener("submit",addCaseItem);
  $("caseEvidenceUpload").addEventListener("click",uploadCaseEvidence);
  $("caseDetailsForm").addEventListener("submit",saveCaseDetails);
  $("caseLinkForm").addEventListener("submit",connectCaseItems);
  $("caseRefresh").addEventListener("click",()=>loadCaseBoard().catch(error=>caseMessage(error.message)));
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
    const crossReview = $("warCrossReview").checked;
    button.disabled = true;
    button.textContent = crossReview ? "Three agents + peer review working…" : "Three agents working…";
    try {
      const result = await api("/api/war-room/run", { method: "POST", body: JSON.stringify({ prompt, cross_review: crossReview }) });
      $("warPrompt").value = "";
      await refreshAll();
      if (crossReview && result.peer_review_failures?.length) {
        alert("Peer review completed with " + result.peer_review_failures.length + " specialist failure(s): " + result.peer_review_failures.map(item => item.agent_name).join(", ") + ".");
      } else if (crossReview && !result.peer_reviews?.length) {
        alert("Peer review could not run because fewer than two specialists responded.");
      } else if (crossReview) {
        alert("Read-only peer review completed: " + result.peer_reviews.length + " specialists reviewed their teammates' reports.");
      }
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
