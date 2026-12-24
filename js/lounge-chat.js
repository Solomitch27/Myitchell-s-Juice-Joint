/* MIDNIGHT LOUNGE — authenticated shared chat
   Polling transport keeps the existing chat panel and tabs intact.
*/
(() => {
 "use strict";
 const $=s=>document.querySelector(s);
 let busy=false,lastSignature="",presenceBusy=false;
 function statusNode(){
  let n=$("#jj-chat-status");
  if(!n){n=document.createElement("p");n.id="jj-chat-status";n.className="jj-chat-status";n.setAttribute("role","status");const form=$("#jj-chat-compose");if(form)form.before(n);}
  return n;
 }
 function formatTime(value){
  const date=new Date(Number(value)||value);
  return Number.isNaN(date.getTime())?"":date.toLocaleTimeString([], {hour:"numeric",minute:"2-digit"});
 }
 function render(messages){
  const feed=$("#jj-live-chat");if(!feed)return;
  const signature=messages.map(m=>m.id).join(",");
  if(signature===lastSignature)return;
  lastSignature=signature;
  const fragment=document.createDocumentFragment();
  if(!messages.length){const empty=document.createElement("p");empty.className="jj-chat-welcome";empty.textContent="The floor is quiet. Start the conversation.";fragment.appendChild(empty);}
  for(const message of messages){
   const row=document.createElement("p"),name=document.createElement("b"),body=document.createElement("span"),time=document.createElement("small");
   const vip=String(message.vip_tier||"").toLowerCase();
   name.className="jj-chat-user"+(["obsidian","platinum","gold","silver"].includes(vip)?" jj-chat-vip jj-chat-vip-"+vip:"");
   const displayName=String(message.display_name||"LOUNGE PLAYER").slice(0,32);
   name.textContent=displayName;
   if(["obsidian","platinum","gold","silver"].includes(vip)){const tier=document.createElement("span");tier.className="jj-chat-tier "+vip;tier.textContent=vip.toUpperCase();name.appendChild(tier);}
   const serverRole=String(message.stream_role||"").toLowerCase();
   if(serverRole==="host"||serverRole==="mod"){const tag=document.createElement("span");tag.className="jj-role-badge "+serverRole;tag.textContent=serverRole==="host"?"[HOST]":"[MOD]";name.appendChild(tag);}
   body.textContent=" "+String(message.message||"").slice(0,240);
   time.className="jj-chat-time";time.textContent=formatTime(message.created_at);
   row.append(name,body,time);fragment.appendChild(row);
  }
  feed.replaceChildren(fragment);feed.scrollTop=feed.scrollHeight;document.dispatchEvent(new CustomEvent("jj:chatRendered"));
 }
 function presenceNode(){
  let n=$("#jj-chat-presence");
  if(!n){n=document.createElement("div");n.id="jj-chat-presence";n.className="jj-chat-presence";n.innerHTML='<span class="jj-presence-led"></span><strong>FLOOR PRESENCE</strong><span class="jj-presence-count">— ONLINE</span><div class="jj-presence-people" aria-label="Players currently online"></div>';const tabs=$("#jj-chat-panel .jj-chat-tabs");if(tabs)tabs.before(n);}
  return n;
 }
 async function refreshPresence(){
  if(presenceBusy||document.visibilityState!=="visible"||!window.JJ_API?.configured)return;
  presenceBusy=true;
  try{
   await window.JJ_API.presence();
   const data=await window.JJ_API.chatPresence(),node=presenceNode(),count=node.querySelector(".jj-presence-count"),people=node.querySelector(".jj-presence-people");
   if(count)count.textContent=Number(data.online||0)+" ONLINE";
   if(people){people.replaceChildren();(data.players||[]).slice(0,8).forEach(player=>{const chip=document.createElement("span"),tier=String(player.vip_tier||"").toLowerCase();chip.className="jj-presence-player"+(["obsidian","platinum","gold","silver"].includes(tier)?" "+tier:"");chip.textContent=String(player.display_name||"PLAYER").slice(0,20);chip.title=tier?tier.toUpperCase()+" VIP":"Lounge player";people.appendChild(chip);});if(!people.children.length){const empty=document.createElement("span");empty.className="jj-presence-empty";empty.textContent="Be the first on the floor";people.appendChild(empty);}}
   node.dataset.state="connected";
  }catch(error){const node=presenceNode();node.dataset.state="offline";const count=node.querySelector(".jj-presence-count");if(count)count.textContent="PRESENCE UNAVAILABLE";}
  finally{presenceBusy=false;}
 }
 async function refresh(){
  if(busy||document.visibilityState!=="visible"||!window.JJ_API?.configured||!$("#jj-live-chat"))return;
  busy=true;
  try{
   const data=await window.JJ_API.chat();
   render(Array.isArray(data.messages)?data.messages:[]);
   const status=statusNode();status.textContent="CONNECTED · SHARED LOUNGE CHAT";
   status.dataset.state="connected";
  }catch(error){
   const status=statusNode();status.textContent=error.message==="BACKEND_NOT_CONFIGURED"?"Shared chat is not configured.":"Chat connection unavailable — sign in through the lounge access portal.";
   status.dataset.state="offline";
  }finally{busy=false;}
 }
 function start(){
  if(!$("#jj-chat-compose"))return;
  const status=statusNode();
  if(!window.JJ_API?.configured){
   status.textContent="LIVE CHAT OFFLINE · local preview messages stay in this browser and are not shared with viewers.";
   status.dataset.state="offline";
   const tab=$("[data-chat-tab=live]");if(tab)tab.textContent="LOCAL PREVIEW";
   const feed=$("#jj-live-chat");
   if(feed){const note=document.createElement("p");note.className="jj-chat-welcome";note.textContent="Shared lounge chat is not connected yet. Messages you enter below are local previews only.";feed.replaceChildren(note);}
   const input=$("#jj-chat-compose textarea");if(input)input.placeholder="Local preview message — not shared";
   return;
  }
  const tab=$("[data-chat-tab=live]");if(tab)tab.textContent="LIVE CHAT";
  const feed=$("#jj-live-chat");
  if(feed){const note=document.createElement("p");note.className="jj-chat-welcome";note.textContent="Connecting to the shared lounge floor…";feed.replaceChildren(note);}
  refresh();refreshPresence();window.setInterval(refresh,6000);window.setInterval(()=>{if(document.visibilityState==="visible")refreshPresence();},30000);
  window.addEventListener("jj:chatRefresh",refresh);
  document.addEventListener("jj:roleChange",()=>{lastSignature="";refresh();refreshPresence();});
  window.addEventListener("focus",refreshPresence);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden){refresh();refreshPresence();}});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
