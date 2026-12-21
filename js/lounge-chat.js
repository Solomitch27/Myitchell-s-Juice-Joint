/* MIDNIGHT LOUNGE — authenticated shared chat
   Polling transport keeps the existing chat panel and tabs intact.
*/
(() => {
 "use strict";
 const $=s=>document.querySelector(s);
 let busy=false,lastSignature="";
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
   name.className=vip==="obsidian"||vip==="platinum"?"jj-chat-user jj-chat-vip":"jj-chat-user";
   const displayName=String(message.display_name||"LOUNGE PLAYER").slice(0,32);
   name.textContent=displayName;
   const serverRole=String(message.stream_role||"").toLowerCase();
   if(serverRole==="host"||serverRole==="mod"){const tag=document.createElement("span");tag.className="jj-role-badge "+serverRole;tag.textContent=serverRole==="host"?"[HOST]":"[MOD]";name.appendChild(tag);}
   const currentName=(()=>{try{return JSON.parse(localStorage.getItem("jj_local_profile")||"null")?.username||"";}catch{return "";}})();
   const localBadge=window.JJ_CONTROL?.getBadge?.();
   if(localBadge&&currentName&&displayName.toLowerCase()===currentName.toLowerCase()){const tag=document.createElement("span");tag.className="jj-role-badge "+localBadge.cls;tag.textContent="["+localBadge.text+"]";name.appendChild(tag);}
   body.textContent=" "+String(message.message||"").slice(0,240);
   time.className="jj-chat-time";time.textContent=formatTime(message.created_at);
   row.append(name,body,time);fragment.appendChild(row);
  }
  feed.replaceChildren(fragment);feed.scrollTop=feed.scrollHeight;document.dispatchEvent(new CustomEvent("jj:chatRendered"));
 }
 async function refresh(){
  if(busy||!window.JJ_API?.configured||!$("#jj-live-chat"))return;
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
  if(!window.JJ_API?.configured){status.textContent="LOCAL PREVIEW · shared messaging activates when the protected server is configured.";return;}
  const feed=$("#jj-live-chat");
  if(feed){const note=document.createElement("p");note.className="jj-chat-welcome";note.textContent="Connecting to the shared lounge floor…";feed.replaceChildren(note);}
  refresh();window.setInterval(refresh,6000);
  window.addEventListener("jj:chatRefresh",refresh);
  document.addEventListener("jj:roleChange",()=>{lastSignature="";refresh();});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",start,{once:true});else start();
})();
