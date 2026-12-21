const enc=new TextEncoder();
const cors={"access-control-allow-origin":"https://solomitch27.github.io","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"authorization,content-type","access-control-allow-credentials":"true","vary":"Origin"};
const out=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{...cors,"content-type":"application/json","cache-control":"no-store"}});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const rand=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",enc.encode(s)));
async function auth(req,e){
 const cookie=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("CF_Authorization="));\n  const token=(req.headers.get("authorization")||"").replace(/^Bearer /i,"")||(cookie?decodeURIComponent(cookie.slice("CF_Authorization=".length)):"");\n  const t=token.split(".");
 if(t.length!==3||!e.ACCESS_TEAM_DOMAIN||!e.ACCESS_AUD)throw Error("AUTH");
 const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0))));
 const h=dec(t[0]),c=dec(t[1]),aud=Array.isArray(c.aud)?c.aud:[c.aud];
 if(h.alg!=="RS256"||!aud.includes(e.ACCESS_AUD)||c.exp*1000<Date.now())throw Error("AUTH");
 const jwks=await fetch("https://"+e.ACCESS_TEAM_DOMAIN+"/cdn-cgi/access/certs").then(r=>r.json()),j=jwks.keys.find(x=>x.kid===h.kid);
 if(!j)throw Error("AUTH");
 const k=await crypto.subtle.importKey("jwk",j,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",k,Uint8Array.from(atob(t[2].replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(t[2].length/4)*4,"=")),c=>c.charCodeAt(0)),enc.encode(t[0]+"."+t[1])))throw Error("AUTH");
 return {id:c.sub,email:(c.email||"").toLowerCase(),admin:(e.ADMIN_EMAILS||"").toLowerCase().split(",").map(x=>x.trim()).includes((c.email||"").toLowerCase())};
}
const read=async r=>{const b=await r.json();if(!b||typeof b!=="object"||Array.isArray(b))throw Error("BAD_BODY");return b;};
const amt=x=>Number.isFinite(+x)&&+x>0&&+x<=1000000?Math.round(+x*100)/100:0;
async function getSession(db,id){
 await db.prepare("INSERT OR IGNORE INTO players(id,credits,created_at) VALUES(?,10000,?)").bind(id,Date.now()).run();
 let s=await db.prepare("SELECT * FROM fair_sessions WHERE player_id=? AND active=1").bind(id).first();
 if(!s){const seed=rand(32),client=rand(16),commit=await hash(seed);await db.prepare("INSERT INTO fair_sessions(player_id,server_seed,server_hash,client_seed,nonce,active,created_at) VALUES(?,?,?,?,0,1,?)").bind(id,seed,commit,client,Date.now()).run();s=await db.prepare("SELECT * FROM fair_sessions WHERE player_id=? AND active=1").bind(id).first();}
 return s;
}
export default {async fetch(req,env){
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(!env.DB)return out({error:"D1_NOT_CONFIGURED"},503);
 let u;try{u=await auth(req,env);}catch{return out({error:"AUTH_REQUIRED"},401);}
 const p=new URL(req.url).pathname.replace(/^\/api/,"");
 try{
  await env.DB.prepare("INSERT OR IGNORE INTO players(id,credits,created_at) VALUES(?,10000,?)").bind(u.id,Date.now()).run();
  if(req.method==="GET"&&p==="/session"){const s=await getSession(env.DB,u.id);return out({clientSeed:s.client_seed,serverSeedHash:s.server_hash,nonce:s.nonce,algorithm:"HMAC-SHA256(serverSeed, clientSeed:nonce)"});}
  if(req.method==="POST"&&p==="/round"){const s=await getSession(env.DB,u.id),key=await crypto.subtle.importKey("raw",enc.encode(s.server_seed),{name:"HMAC",hash:"SHA-256"},false,["sign"]),result=hex(await crypto.subtle.sign("HMAC",key,enc.encode(s.client_seed+":"+s.nonce)));await env.DB.prepare("UPDATE fair_sessions SET nonce=nonce+1 WHERE id=? AND nonce=?").bind(s.id,s.nonce).run();return out({clientSeed:s.client_seed,serverSeedHash:s.server_hash,nonce:s.nonce,result});}
  if(req.method==="POST"&&p==="/seed/rotate"){const s=await getSession(env.DB,u.id);await env.DB.prepare("UPDATE fair_sessions SET active=0,revealed_seed=? WHERE id=?").bind(s.server_seed,s.id).run();const seed=rand(32),client=rand(16),commit=await hash(seed);await env.DB.prepare("INSERT INTO fair_sessions(player_id,server_seed,server_hash,client_seed,nonce,active,created_at) VALUES(?,?,?,?,0,1,?)").bind(u.id,seed,commit,client,Date.now()).run();return out({clientSeed:client,serverSeedHash:commit,revealedPreviousSeed:s.server_seed,previousHash:s.server_hash,previousNonce:s.nonce});}
  if(req.method==="POST"&&p==="/client-seed"){const b=await read(req),v=String(b.clientSeed||"").trim();if(!v||v.length>128)return out({error:"BAD_SEED"},400);const s=await getSession(env.DB,u.id);await env.DB.prepare("UPDATE fair_sessions SET client_seed=? WHERE id=?").bind(v,s.id).run();return out({ok:true,clientSeed:v});}
  if(req.method==="POST"&&p==="/presence"){await env.DB.prepare("UPDATE players SET last_seen=? WHERE id=?").bind(Date.now(),u.id).run();return out({ok:true});}
  if(req.method==="POST"&&p==="/profile"){
   const b=await read(req),name=String(b.displayName||"").trim();
   if(!/^[A-Za-z0-9_]{3,20}$/.test(name))return out({error:"INVALID_DISPLAY_NAME"},400);
   const taken=await env.DB.prepare("SELECT id FROM players WHERE lower(display_name)=lower(?) AND id<>? LIMIT 1").bind(name,u.id).first();
   if(taken)return out({error:"NAME_TAKEN"},409);
   await env.DB.prepare("UPDATE players SET display_name=?,last_seen=? WHERE id=?").bind(name,Date.now(),u.id).run();
   return out({ok:true,displayName:name});
  }
  if(req.method==="GET"&&p==="/players"){
   const q=String(new URL(req.url).searchParams.get("q")||"").trim().slice(0,24);
   const safeQ=q.replace(/[%_]/g,"");
   if(safeQ.length<2)return out({players:[]});
   const r=await env.DB.prepare("SELECT id,display_name,vip_tier FROM players WHERE id<>? AND display_name IS NOT NULL AND lower(display_name) LIKE lower(?) ORDER BY last_seen DESC LIMIT 12").bind(u.id,"%"+safeQ+"%").all();
   return out({players:r.results});
  }
  if(req.method==="GET"&&p==="/rewards"){
   const policy=await env.DB.prepare("SELECT rakeback_rate,weekly_enabled,monthly_enabled FROM vip_reward_policy WHERE id=1").first();
   const pending=await env.DB.prepare("SELECT COUNT(*) AS verified_bets FROM vip_wager_events WHERE player_id=?").bind(u.id).first();
   const totals=await env.DB.prepare("SELECT COALESCE(SUM(amount),0) AS claimed FROM vip_reward_claims WHERE player_id=?").bind(u.id).first();
   return out({active:false,rakebackRate:policy?.rakeback_rate??0.035,weeklyEnabled:!!policy?.weekly_enabled,monthlyEnabled:!!policy?.monthly_enabled,verifiedBets:pending?.verified_bets||0,claimed:totals?.claimed||0,claimable:0,reason:"VERIFIED_SETTLEMENTS_NOT_CONNECTED"});
  }
  if(req.method==="GET"&&p==="/wallet"){const a=await env.DB.prepare("SELECT credits FROM players WHERE id=?").bind(u.id).first(),t=await env.DB.prepare("SELECT kind,amount,note,created_at FROM ledger WHERE player_id=? ORDER BY id DESC LIMIT 30").bind(u.id).all();return out({credits:a.credits,transactions:t.results});}
  if(req.method==="POST"&&p==="/tip"){const b=await read(req),to=String(b.to||""),n=amt(b.amount);if(!to||to===u.id||!n)return out({error:"BAD_TIP"},400);await env.DB.prepare("INSERT OR IGNORE INTO players(id,credits,created_at) VALUES(?,10000,?)").bind(to,Date.now()).run();const a=await env.DB.prepare("UPDATE players SET credits=credits-? WHERE id=? AND credits>=? RETURNING id").bind(n,u.id,n).first();if(!a)return out({error:"INSUFFICIENT_CREDITS"},409);await env.DB.batch([env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=?").bind(n,to),env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) VALUES(?,?,?,?,?)").bind(u.id,"TIP_SENT",-n,"Tip sent",Date.now()),env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) VALUES(?,?,?,?,?)").bind(to,"TIP_RECEIVED",n,"Tip received",Date.now())]);return out({ok:true,amount:n});}
  if(req.method==="POST"&&p==="/chat"){const b=await read(req),m=String(b.message||"").replace(/[\u0000-\u001f]/g,"").trim();if(!m||m.length>240)return out({error:"BAD_MESSAGE"},400);const r=await env.DB.prepare("INSERT INTO chat(player_id,message,created_at) VALUES(?,?,?)").bind(u.id,m,Date.now()).run();return out({ok:true,id:r.meta.last_row_id},201);}
  if(req.method==="GET"&&p==="/chat"){const r=await env.DB.prepare("SELECT c.id,c.message,c.created_at,p.display_name,p.vip_tier FROM chat c JOIN players p ON p.id=c.player_id ORDER BY c.id DESC LIMIT 60").all();return out({messages:r.results.reverse()});}
  if(req.method==="GET"&&p==="/hits"){const r=await env.DB.prepare("SELECT game_id,game_name,multiplier,win,created_at FROM hits ORDER BY id DESC LIMIT 50").all();return out({hits:r.results});}
  if(req.method==="GET"&&p==="/raffle"){const r=await env.DB.prepare("SELECT id,title,description,closes_at FROM raffles WHERE active=1 AND closes_at>? ORDER BY closes_at").bind(Date.now()).all();const t=await env.DB.prepare("SELECT COALESCE(SUM(ticket_count),0) n FROM raffle_tickets WHERE player_id=?").bind(u.id).first();return out({raffles:r.results,myTickets:t.n});}
  if(req.method==="GET"&&p==="/bounties"){const r=await env.DB.prepare("SELECT id,title,game_id,target_multiplier,reward,description,closes_at FROM bounties WHERE active=1 AND closes_at>? ORDER BY closes_at").bind(Date.now()).all();return out({bounties:r.results});}
  if(req.method==="POST"&&p==="/admin/bounty"){if(!u.admin)return out({error:"ADMIN_ONLY"},403);const b=await read(req),title=String(b.title||"").slice(0,80),game=String(b.gameId||"").slice(0,60),mult=+b.targetMultiplier,reward=amt(b.reward),close=+b.closesAt;if(!title||!game||mult<1||mult>15000||!reward||close<=Date.now())return out({error:"BAD_BOUNTY"},400);const r=await env.DB.prepare("INSERT INTO bounties(title,game_id,target_multiplier,reward,description,closes_at,created_by) VALUES(?,?,?,?,?,?,?)").bind(title,game,mult,reward,String(b.description||"").slice(0,240),close,u.id).run();return out({ok:true,id:r.meta.last_row_id},201);}

  if(req.method==="POST"&&p==="/rain"){
   const b=await read(req),n=amt(b.amount),limit=Math.min(50,Math.max(2,Math.floor(+b.recipients||10)));
   if(!n)return out({error:"BAD_RAIN_AMOUNT"},400);
   const debit=await env.DB.prepare("UPDATE players SET credits=credits-? WHERE id=? AND credits>=? RETURNING id").bind(n,u.id,n).first();
   if(!debit)return out({error:"INSUFFICIENT_CREDITS"},409);
   const people=await env.DB.prepare("SELECT id FROM players WHERE id<>? AND last_seen>? ORDER BY RANDOM() LIMIT ?").bind(u.id,Date.now()-5*60*1000,limit).all();
   if(!people.results.length){await env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=?").bind(n,u.id).run();return out({error:"NO_PLAYERS_TO_RAIN_ON"},409);}
   const each=Math.floor(n*100/people.results.length)/100,total=each*people.results.length,ops=[];
   for(const person of people.results){ops.push(env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=?").bind(each,person.id));ops.push(env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) VALUES(?,?,?,?,?)").bind(person.id,"RAIN_RECEIVED",each,"Community rain",Date.now()));}
   ops.push(env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) VALUES(?,?,?,?,?)").bind(u.id,"RAIN_SENT",-total,"Community rain",Date.now()));
   await env.DB.batch(ops);if(total<n)await env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=?").bind(n-total,u.id).run();
   return out({ok:true,recipients:people.results.length,each,total});
  }
  if(req.method==="GET"&&p==="/bonus-codes"){const r=await env.DB.prepare("SELECT id,label,amount,remaining,expires_at FROM bonus_codes WHERE active=1 AND expires_at>? AND remaining>0 ORDER BY id DESC LIMIT 20").bind(Date.now()).all();return out({codes:r.results});}
  if(req.method==="POST"&&p==="/bonus/redeem"){
   const b=await read(req),code=String(b.code||"").trim().toUpperCase();if(!/^[A-Z0-9-]{4,32}$/.test(code))return out({error:"INVALID_CODE"},400);
   const c=await env.DB.prepare("SELECT id,amount FROM bonus_codes WHERE code=? AND active=1 AND expires_at>? AND remaining>0").bind(code,Date.now()).first();if(!c)return out({error:"CODE_UNAVAILABLE"},404);
   try{const claim=await env.DB.prepare("INSERT INTO bonus_claims(code_id,player_id,claimed_at) VALUES(?,?,?)").bind(c.id,u.id,Date.now()).run();if(!claim.meta.changes)return out({error:"ALREADY_CLAIMED"},409);
    const dec=await env.DB.prepare("UPDATE bonus_codes SET remaining=remaining-1 WHERE id=? AND remaining>0").bind(c.id).run();if(!dec.meta.changes){await env.DB.prepare("DELETE FROM bonus_claims WHERE code_id=? AND player_id=?").bind(c.id,u.id).run();return out({error:"CODE_EXHAUSTED"},409);}
    await env.DB.batch([env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=?").bind(c.amount,u.id),env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) VALUES(?,?,?,?,?)").bind(u.id,"BONUS_CODE",c.amount,"Bonus code "+code,Date.now())]);return out({ok:true,amount:c.amount});
   }catch(e){if(String(e.message).includes("UNIQUE"))return out({error:"ALREADY_CLAIMED"},409);throw e;}
  }
  if(req.method==="POST"&&p==="/admin/bonus-code"){
   if(!u.admin)return out({error:"ADMIN_ONLY"},403);const b=await read(req),code=String(b.code||"").trim().toUpperCase(),label=String(b.label||"Bonus Drop").slice(0,80),n=amt(b.amount),remaining=Math.floor(+b.remaining),expires=+b.expiresAt;
   if(!/^[A-Z0-9-]{4,32}$/.test(code)||!n||!Number.isInteger(remaining)||remaining<1||remaining>10000||!Number.isFinite(expires)||expires<=Date.now())return out({error:"INVALID_BONUS_CODE"},400);
   await env.DB.prepare("INSERT INTO bonus_codes(code,label,amount,remaining,expires_at,active,created_by) VALUES(?,?,?,?,?,1,?)").bind(code,label,n,remaining,expires,u.id).run();return out({ok:true,code},201);
  }
  if(req.method==="POST"&&p==="/admin/raffle"){
   if(!u.admin)return out({error:"ADMIN_ONLY"},403);const b=await read(req),title=String(b.title||"").slice(0,80),desc=String(b.description||"").slice(0,240),closes=+b.closesAt;
   if(!title||!Number.isFinite(closes)||closes<=Date.now())return out({error:"INVALID_RAFFLE"},400);
   const r=await env.DB.prepare("INSERT INTO raffles(title,description,closes_at,active,created_by) VALUES(?,?,?,1,?)").bind(title,desc,closes,u.id).run();return out({ok:true,id:r.meta.last_row_id},201);
  }
  return out({error:"NOT_FOUND"},404);
 }catch(e){return out({error:e.message||"SERVER_ERROR"},500);}
}};
