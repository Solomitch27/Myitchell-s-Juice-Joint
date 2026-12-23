/* THE MIDNIGHT LOUNGE — HOUSE FLOOR ACTIVITY
   100 fictional house regulars create ambient demo activity. This is not live-user presence. */
(() => {
 "use strict";
 const feed=document.getElementById("jj-ai-chat");
 if(!feed)return;
 const roster=document.getElementById("jj-floor-roster");
 const events=document.getElementById("jj-floor-events");
 const games=["Couch Lock","Solo's Stash","Christmas Heist","Bio Hazard 1000","Snowball Blitz","Midnight Blackjack"];
 const roots=["Velvet","Lucky","Mellow","Golden","Night","Jade","Copper","Satin","Hazel","Moon","Clover","Blue","Royal","Quiet","Silver","Emerald","Smoky","Cosmic","Maple","Midnight"];
 const tails=["Fox","Ace","Rider","Vibe","Jack","Queen","Ghost","Bear","Spark","Wolf","Duke","Rose","River","Tiger","Scout","Star","Dealer","Comet","King","Leaf"];
 const tiers=["SILVER","GOLD","PLATINUM","OBSIDIAN"];
 const players=Array.from({length:100},(_,i)=>({
  name:roots[i%roots.length]+tails[(i*7+Math.floor(i/roots.length))%tails.length]+(i%9+1),
  tier:tiers[i%17===0?3:i%7===0?2:i%3===0?1:0],
  game:games[(i*5+Math.floor(i/4))%games.length],
  state:["settling in","playing demo rounds","browsing the floor","back at the tables"][i%4]
 }));
 function node(tag,cls,txt){const n=document.createElement(tag);if(cls)n.className=cls;if(txt!==undefined)n.textContent=txt;return n;}
 let rosterOffset=0;
 function renderRoster(){
  if(!roster)return;
  roster.replaceChildren();
  const title=node("div","jj-floor-roster-title","HOUSE REGULARS");
  const count=node("span","jj-floor-roster-count","100 HOUSE CHARACTERS");
  title.append(count);roster.append(title);
  const visible=Array.from({length:12},(_,i)=>players[(rosterOffset+i)%players.length]);
  visible.forEach((p,i)=>{
   const chip=node("div","jj-floor-player");
   const avatar=node("span","jj-floor-avatar",""+p.name.slice(0,1));
   const info=node("span","jj-floor-player-info");
   info.append(node("b","",p.name),node("small","",p.tier+" · "+p.state));
   const game=node("span","jj-floor-player-game",p.game);
   chip.append(avatar,info,game);roster.append(chip);
  });
 }
 const phrases=[
  p=>p.name+" settled in at "+p.game+".",
  p=>p.name+" is trying a few demo rounds on "+p.game+".",
  p=>p.name+" moved over to "+p.game+".",
  p=>p.name+" is browsing the floor before the next demo round.",
  p=>p.name+" is back on the floor at "+p.game+".",
  p=>p.name+" is checking out the featured games."
 ];
 function addEvent(p){
  if(!events)return;
  const row=node("p","jj-floor-event");
  row.append(node("b","jj-floor-event-name",p.name),document.createTextNode(" "+phrases[Math.floor(Math.random()*phrases.length)](p)));
  row.append(node("small","jj-floor-event-time",new Date().toLocaleTimeString([],{hour:"numeric",minute:"2-digit"})));
  events.prepend(row);
  while(events.children.length>18)events.lastElementChild.remove();
 }
 function tick(){
  const p=players[Math.floor(Math.random()*players.length)];
  p.game=games[Math.floor(Math.random()*games.length)];
  p.state=["playing demo rounds","browsing the floor","back at the tables","watching a feature round","switching games","taking a lounge break"][Math.floor(Math.random()*6)];
  addEvent(p);
  if(Math.random()<0.45){rosterOffset=(rosterOffset+3+Math.floor(Math.random()*7))%players.length;renderRoster();}
 }
 renderRoster();
 for(let i=0;i<7;i++)addEvent(players[(i*13+4)%players.length]);
 window.setInterval(()=>{if(document.visibilityState==="visible")tick();},6500);
 document.addEventListener("visibilitychange",()=>{if(!document.hidden)tick();});
})();
