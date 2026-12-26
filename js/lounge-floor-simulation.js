/* THE MIDNIGHT LOUNGE — HOUSE FLOOR ACTIVITY
   100 fictional house regulars create ambient demo activity.
   They are not live users and never generate real wagers, wins or chat messages. */
(() => {
 "use strict";
 const roster=document.getElementById("jj-floor-roster");
 const chatEvents=document.getElementById("jj-floor-events");
 const homeRosterSelector="#jj-floor-home-roster";
 const homeEventsSelector="#jj-floor-home-events";
 const games=["Couch Lock","Solo's Stash","Christmas Heist","Bio Hazard 1000","Midnight Blackjack"];
 const roots=["Velvet","Lucky","Mellow","Golden","Night","Jade","Copper","Satin","Hazel","Moon","Clover","Blue","Royal","Quiet","Silver","Emerald","Smoky","Cosmic","Maple","Midnight"];
 const tails=["Fox","Ace","Rider","Vibe","Jack","Queen","Ghost","Bear","Spark","Wolf","Duke","Rose","River","Tiger","Scout","Star","Dealer","Comet","King","Leaf"];
 const tiers=["SILVER","GOLD","PLATINUM","OBSIDIAN"];
 const states=["settling in","playing demo rounds","browsing the floor","back at the tables"];
 const players=Array.from({length:100},(_,i)=>({
  name:roots[i%roots.length]+tails[(i*7+Math.floor(i/roots.length))%tails.length]+(i%9+1),
  tier:tiers[i%17===0?3:i%7===0?2:i%3===0?1:0],
  game:games[(i*5+Math.floor(i/4))%games.length],
  state:states[i%states.length]
 }));
 const phrases=[
  p=>p.name+" settled in at "+p.game+".",
  p=>p.name+" is trying a few demo rounds on "+p.game+".",
  p=>p.name+" moved over to "+p.game+".",
  p=>p.name+" is browsing the floor before the next demo round.",
  p=>p.name+" is back on the floor at "+p.game+".",
  p=>p.name+" is checking out the featured games."
 ];
 function node(tag,cls,txt){
  const n=document.createElement(tag);
  if(cls)n.className=cls;
  if(txt!==undefined)n.textContent=txt;
  return n;
 }
 let rosterOffset=0;
 const recentEvents=[];
 function makeEvent(p){
  return {
   name:p.name,
   message:phrases[Math.floor(Math.random()*phrases.length)](p),
   time:new Date()
  };
 }
 function addEvent(p){
  recentEvents.unshift(makeEvent(p));
  if(recentEvents.length>18)recentEvents.length=18;
  renderEvents();
 }
 function playerCard(p,compact){
  const chip=node("div",compact?"jj-home-floor-player":"jj-floor-player");
  const avatar=node("span",compact?"jj-home-floor-avatar":"jj-floor-avatar",p.name.slice(0,1));
  const info=node("span",compact?"jj-home-floor-player-info":"jj-floor-player-info");
  info.append(node("b","",p.name),node("small","",p.tier+" · "+p.state));
  chip.append(avatar,info,node("span",compact?"jj-home-floor-player-game":"jj-floor-player-game",compact?"ON "+p.game:p.game));
  return chip;
 }
 function renderChatRoster(){
  if(!roster)return;
  roster.replaceChildren();
  const title=node("div","jj-floor-roster-title","HOUSE REGULARS");
  title.append(node("span","jj-floor-roster-count","100 CHARACTERS · SIMULATED"));
  roster.append(title);
  for(let i=0;i<12;i++)roster.append(playerCard(players[(rosterOffset+i)%players.length],false));
 }
 function eventRow(item,compact){
  const row=node(compact?"article":"p",compact?"jj-home-floor-event":"jj-floor-event");
  row.append(node("b",compact?"jj-home-floor-event-name":"jj-floor-event-name",item.name));
  row.append(document.createTextNode(" "+item.message.replace(item.name+" ","")));
  row.append(node("small",compact?"jj-home-floor-event-time":"jj-floor-event-time",
   item.time.toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})));
  return row;
 }
 function renderEvents(){
  if(chatEvents){
   chatEvents.replaceChildren();
   recentEvents.slice(0,18).forEach(item=>chatEvents.append(eventRow(item,false)));
  }
  const homeEvents=document.querySelector(homeEventsSelector);
  if(homeEvents){
   homeEvents.replaceChildren();
   recentEvents.slice(0,3).forEach(item=>homeEvents.append(eventRow(item,true)));
  }
 }
 function renderHome(){
  const homeRoster=document.querySelector(homeRosterSelector);
  if(!homeRoster)return;
  homeRoster.replaceChildren();
  for(let i=0;i<6;i++)homeRoster.append(playerCard(players[(rosterOffset+i)%players.length],true));
  renderEvents();
 }
 function render(){
  renderChatRoster();
  renderHome();
  renderEvents();
 }
 function tick(){
  if(document.visibilityState!=="visible")return;
  const p=players[Math.floor(Math.random()*players.length)];
  p.game=games[Math.floor(Math.random()*games.length)];
  p.state=["playing demo rounds","browsing the floor","back at the tables","watching a feature round","switching games","taking a lounge break"][Math.floor(Math.random()*6)];
  addEvent(p);
  if(Math.random()<0.45){
   rosterOffset=(rosterOffset+3+Math.floor(Math.random()*7))%players.length;
   renderChatRoster();
   renderHome();
  }
 }
 render();
 for(let i=0;i<4;i++)addEvent(players[(i*13+4)%players.length]);
 document.addEventListener("jj:homeRendered",renderHome);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick();});
 window.setInterval(tick,6500);
})();
