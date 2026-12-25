/* Private shared Project Library client. Files upload directly to the Command Center Worker/R2, never to personal downloads. */
(() => {
  const root = document.getElementById("projectLibrary");
  if (!root || root.dataset.ready) return;
  root.dataset.ready = "1";
  const $ = id => document.getElementById(id);
  const status = $("projectFileStatus"), list = $("projectFileList");
  const choose = $("projectFileInput"), category = $("projectFileCategory"), notesInput = $("projectFileNotes");
  const uploadButton = $("projectFileUpload"), refreshButton = $("projectFileRefresh");
  let urls = [];
  function say(message) { status.textContent = message; }
  function credentials() {
    let base = sessionStorage.getItem("scc-war-api") || "";
    while (base.endsWith("/")) base = base.slice(0,-1);
    const token = sessionStorage.getItem("scc-war-token") || "";
    if (!base.startsWith("https://") || token.length < 32) throw new Error("Connect the Command Center API in AI War Room first.");
    return {base,token};
  }
  async function request(path, options = {}) {
    const c = credentials();
    const res = await fetch(c.base + path, { ...options, headers: { Authorization:"Bearer "+c.token, ...(options.headers||{}) }, cache:"no-store" });
    if (!res.ok) { const data = await res.json().catch(()=>({})); throw new Error(data.error || "Project Library request failed ("+res.status+")."); }
    return res;
  }
  function node(tag, cls, text) {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  }
  function size(bytes) {
    if (bytes < 1024) return bytes+" B";
    if (bytes < 1024*1024) return (bytes/1024).toFixed(1)+" KB";
    return (bytes/1024/1024).toFixed(2)+" MB";
  }
  function clearUrls() { urls.forEach(URL.revokeObjectURL); urls = []; }
  async function load() {
    try {
      const response = await request("/api/files");
      const data = await response.json();
      clearUrls(); list.replaceChildren();
      if (!data.files?.length) {
        list.append(node("div","war-empty","The shared Project Library is empty. Upload artwork, references, documents, or ZIP archives here once; the team and connected specialists can then access them."));
        return;
      }
      for (const item of data.files) {
        const card = node("article","project-file-card");
        const head = node("div","project-file-head");
        const identity = node("div","");
        identity.append(node("strong","",item.file_name),node("small","",item.category.toUpperCase()+" · "+size(item.size_bytes)+" · "+new Date(item.created_at).toLocaleString()));
        head.append(identity,node("span","war-status",item.category));
        card.append(head);
        if (["image/png","image/jpeg","image/webp","image/gif"].includes(item.mime_type)) {
          const preview = node("img","project-file-preview");
          preview.alt = "Shared project asset: "+item.file_name;
          try {
            const res = await request("/api/files/"+item.id+"/preview");
            const url = URL.createObjectURL(await res.blob()); urls.push(url); preview.src = url;
            card.append(preview);
          } catch (error) { card.append(node("p","war-help","Preview unavailable: "+error.message)); }
        } else {
          card.append(node("p","project-file-kind",item.mime_type+" · stored privately"));
        }
        const notes = node("textarea","field");
        notes.rows = 2; notes.maxLength = 2000; notes.placeholder = "Team notes: game, screen, intended use, version, or review findings…"; notes.value = item.notes || "";
        card.append(notes);
        if (item.inspection) card.append(node("div","notice",item.inspection));
        const actions = node("div","snip-actions");
        const download = node("button","btn","Download to this device");
        download.type = "button";
        download.addEventListener("click",async()=>{
          download.disabled=true;
          try { const res=await request("/api/files/"+item.id+"/download"); const url=URL.createObjectURL(await res.blob()); urls.push(url); const a=document.createElement("a");a.href=url;a.download=item.file_name;a.click();say("Downloaded "+item.file_name+"."); }
          catch(error){say(error.message);} finally{download.disabled=false;}
        });
        const save = node("button","btn","Save notes"); save.type="button";
        save.addEventListener("click",async()=>{save.disabled=true;try{await request("/api/files/"+item.id,{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify({notes:notes.value})});say("Team notes saved for "+item.file_name+".");}catch(error){say(error.message);}finally{save.disabled=false;}});
        if (["image/png","image/jpeg","image/webp","image/gif"].includes(item.mime_type)) {
          const inspect=node("button","btn primary","Ask QA Sentinel to inspect");inspect.type="button";
          inspect.addEventListener("click",async()=>{inspect.disabled=true;inspect.textContent="Inspecting…";try{const res=await request("/api/files/"+item.id+"/inspect",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({focus:"Review this uploaded project artwork for composition, quality, intended UI use, and any mismatch with its filename or notes."})});const result=await res.json();say("QA Sentinel inspected "+item.file_name+".");await load();}catch(error){say(error.message);inspect.disabled=false;inspect.textContent="Ask QA Sentinel to inspect";}});
          actions.append(inspect);
        }
        const remove=node("button","btn","Delete");remove.type="button";
        remove.addEventListener("click",async()=>{if(!window.confirm("Permanently delete "+item.file_name+" from the private shared Project Library?"))return;remove.disabled=true;try{await request("/api/files/"+item.id,{method:"DELETE"});say("Deleted "+item.file_name+" from shared storage.");await load();}catch(error){say(error.message);remove.disabled=false;}});
        actions.append(download,save,remove);card.append(actions);list.append(card);
      }
    } catch(error) { list.replaceChildren(node("div","war-empty",error.message)); }
  }
  uploadButton.addEventListener("click",async()=>{
    const files=Array.from(choose.files||[]);
    if(!files.length){say("Choose one or more files first.");return;}
    uploadButton.disabled=true;refreshButton.disabled=true;
    let done=0;
    try {
      for(const file of files) {
        if(file.size>25*1024*1024) throw new Error(file.name+" exceeds the 25 MB per-file limit.");
        say("Uploading "+file.name+" ("+(done+1)+"/"+files.length+") to private team storage…");
        await request("/api/files",{method:"POST",headers:{"Content-Type":file.type||"application/octet-stream","X-File-Name":file.name,"X-File-Category":category.value,"X-File-Notes":notesInput.value.trim()},body:file});
        done++;
      }
      choose.value="";notesInput.value="";
      say("Uploaded "+done+" file"+(done===1?"":"s")+" to the shared Project Library. No personal download or local-only copy was created.");
      await load();
    } catch(error) { say("Uploaded "+done+" of "+files.length+". "+error.message); await load(); }
    finally {uploadButton.disabled=false;refreshButton.disabled=false;}
  });
  refreshButton.addEventListener("click",load);
  window.addEventListener("scc-api-connected",load);
  if(sessionStorage.getItem("scc-war-token")) load();
})();
