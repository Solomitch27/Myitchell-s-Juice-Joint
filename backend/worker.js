const enc=new TextEncoder();
const cors={"access-control-allow-origin":"https://solomitch27.github.io","access-control-allow-methods":"GET,POST,OPTIONS","access-control-allow-headers":"authorization,content-type","access-control-allow-credentials":"true","vary":"Origin"};
const out=(v,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{...cors,"content-type":"application/json","cache-control":"no-store"}});
const hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("");
const rand=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const hash=async s=>hex(await crypto.subtle.digest("SHA-256",enc.encode(s)));
async function auth(req,e,db){
 const cookie=(req.headers.get("cookie")||"").split(";").map(x=>x.trim()).find(x=>x.startsWith("CF_Authorization="));
 const token=(req.headers.get("authorization")||"").replace(/^Bearer /i,"")||(cookie?decodeURIComponent(cookie.slice("CF_Authorization=".length)):"");
 const t=token.split(".");
 if(t.length!==3){
  if(!/^[a-f0-9]{64}$/i.test(token))throw Error("AUTH");
  const tokenHash=await hash(token),session=await db.prepare("SELECT s.player_id,p.display_name,p.vip_tier FROM account_sessions s JOIN players p ON p.id=s.player_id WHERE s.token_hash=? AND s.expires_at>?").bind(tokenHash,Date.now()).first();
  if(!session)throw Error("AUTH");
  await db.prepare("UPDATE account_sessions SET last_used=? WHERE token_hash=?").bind(Date.now(),tokenHash).run();
  return {id:session.player_id,email:"",admin:false,account:true,displayName:session.display_name,vipTier:session.vip_tier};
 }
 if(!e.ACCESS_TEAM_DOMAIN||!e.ACCESS_AUD)throw Error("AUTH");
 const dec=s=>JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(s.length/4)*4,"=")),c=>c.charCodeAt(0))));
 const h=dec(t[0]),c=dec(t[1]),aud=Array.isArray(c.aud)?c.aud:[c.aud];
 if(h.alg!=="RS256"||!aud.includes(e.ACCESS_AUD)||c.exp*1000<Date.now())throw Error("AUTH");
 const jwks=await fetch("https://"+e.ACCESS_TEAM_DOMAIN+"/cdn-cgi/access/certs").then(r=>r.json()),j=jwks.keys.find(x=>x.kid===h.kid);
 if(!j)throw Error("AUTH");
 const k=await crypto.subtle.importKey("jwk",j,{name:"RSASSA-PKCS1-v1_5",hash:"SHA-256"},false,["verify"]);
 if(!await crypto.subtle.verify("RSASSA-PKCS1-v1_5",k,Uint8Array.from(atob(t[2].replace(/-/g,"+").replace(/_/g,"/").padEnd(Math.ceil(t[2].length/4)*4,"=")),c=>c.charCodeAt(0)),enc.encode(t[0]+"."+t[1])))throw Error("AUTH");
 return {id:c.sub,email:(c.email||"").toLowerCase(),admin:(e.ADMIN_EMAILS||"").toLowerCase().split(",").map(x=>x.trim()).includes((c.email||"").toLowerCase())};
}
async function streamRole(db,id){const r=await db.prepare("SELECT role FROM stream_roles WHERE player_id=?").bind(id).first();return r?.role||"";}
async function requireStream(db,id){const role=await streamRole(db,id);if(role!=="host"&&role!=="mod")throw Error("STREAM_ROLE_REQUIRED");return role;}
const read=async r=>{const b=await r.json();if(!b||typeof b!=="object"||Array.isArray(b))throw Error("BAD_BODY");return b;};
const amt=x=>Number.isFinite(+x)&&+x>0&&+x<=1000000?Math.round(+x*100)/100:0;
async function getSession(db,id){
 await db.prepare("INSERT OR IGNORE INTO players(id,credits,created_at) VALUES(?,10000,?)").bind(id,Date.now()).run();
 let s=await db.prepare("SELECT * FROM fair_sessions WHERE player_id=? AND active=1").bind(id).first();
 if(!s){const seed=rand(32),client=rand(16),commit=await hash(seed);try{await db.prepare("INSERT INTO fair_sessions(player_id,server_seed,server_hash,client_seed,nonce,active,created_at) VALUES(?,?,?,?,0,1,?)").bind(id,seed,commit,client,Date.now()).run();}catch(error){if(!String(error.message||error).includes("UNIQUE"))throw error;}s=await db.prepare("SELECT * FROM fair_sessions WHERE player_id=? AND active=1").bind(id).first();}
 return s;
}
export default {async fetch(req,env){
 if(req.method==="OPTIONS")return new Response(null,{headers:cors});
 if(!env.DB)return out({error:"D1_NOT_CONFIGURED"},503);
 const p=new URL(req.url).pathname.replace(/^\/api/,"");
 if(req.method==="POST"&&p==="/account/register"){
  try{
   const b=await read(req),tag=String(b.gamerTag||"").trim(),pin=String(b.pin||"");
   if(!/^[A-Za-z0-9_]{3,20}$/.test(tag)||!/^\d{4}$/.test(pin))return out({error:"USE_GAMERTAG_AND_4_DIGIT_PIN"},400);
   const salt=rand(16),key=await crypto.subtle.importKey("raw",enc.encode(pin),"PBKDF2",false,["deriveBits"]),pinHash=hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(salt.match(/../g),x=>parseInt(x,16)),iterations:150000,hash:"SHA-256"},key,256));
   const id="player_"+rand(16),now=Date.now();
   try{await env.DB.batch([env.DB.prepare("INSERT INTO players(id,display_name,credits,created_at,last_seen) VALUES(?,?,10000,?,?)").bind(id,tag,now,now),env.DB.prepare("INSERT INTO account_auth(player_id,pin_salt,pin_hash,created_at,updated_at) VALUES(?,?,?,?,?)").bind(id,salt,pinHash,now,now)]);}catch(e){if(String(e.message).includes("UNIQUE"))return out({error:"GAMERTAG_TAKEN"},409);throw e;}
   const token=rand(32),expires=now+30*86400000;await env.DB.prepare("INSERT INTO account_sessions(token_hash,player_id,expires_at,created_at,last_used) VALUES(?,?,?,?,?)").bind(await hash(token),id,expires,now,now).run();
   return out({ok:true,token,expiresAt:expires,player:{id,gamerTag:tag,credits:10000,vault:0,vipTier:"member"}},201);
  }catch(e){return out({error:e.message||"ACCOUNT_CREATE_FAILED"},400);}
 }
 if(req.method==="POST"&&p==="/account/login"){
  try{
   const b=await read(req),tag=String(b.gamerTag||"").trim(),pin=String(b.pin||"");
   if(!/^[A-Za-z0-9_]{3,20}$/.test(tag)||!/^\d{4}$/.test(pin))return out({error:"INVALID_LOGIN"},400);
   const now=Date.now(),limit=await env.DB.prepare("SELECT failures,locked_until FROM account_login_limits WHERE gamer_tag=?").bind(tag.toLowerCase()).first();
   if(limit&&limit.locked_until>now)return out({error:"LOGIN_TEMPORARILY_LOCKED"},429);
   const row=await env.DB.prepare("SELECT a.player_id,a.pin_salt,a.pin_hash,p.display_name,p.credits,p.vault,p.vip_tier FROM account_auth a JOIN players p ON p.id=a.player_id WHERE lower(p.display_name)=lower(?)").bind(tag).first();
   const salt=row?.pin_salt||"00000000000000000000000000000000",key=await crypto.subtle.importKey("raw",enc.encode(pin),"PBKDF2",false,["deriveBits"]),candidate=hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(salt.match(/../g),x=>parseInt(x,16)),iterations:150000,hash:"SHA-256"},key,256));
   if(!row||candidate!==row.pin_hash){const failures=(limit?.failures||0)+1,locked=failures>=5?now+15*60000:0;await env.DB.prepare("INSERT INTO account_login_limits(gamer_tag,failures,locked_until,updated_at) VALUES(?,?,?,?) ON CONFLICT(gamer_tag) DO UPDATE SET failures=excluded.failures,locked_until=excluded.locked_until,updated_at=excluded.updated_at").bind(tag.toLowerCase(),failures,locked,now).run();return out({error:locked?"LOGIN_TEMPORARILY_LOCKED":"INVALID_LOGIN"},locked?429:401);}
   await env.DB.prepare("DELETE FROM account_login_limits WHERE gamer_tag=?").bind(tag.toLowerCase()).run();
   const token=rand(32),expires=now+30*86400000;await env.DB.prepare("INSERT INTO account_sessions(token_hash,player_id,expires_at,created_at,last_used) VALUES(?,?,?,?,?)").bind(await hash(token),row.player_id,expires,now,now).run();await env.DB.prepare("UPDATE players SET last_seen=? WHERE id=?").bind(now,row.player_id).run();
   return out({ok:true,token,expiresAt:expires,player:{id:row.player_id,gamerTag:row.display_name,credits:row.credits,vault:row.vault||0,vipTier:row.vip_tier}});
  }catch(e){return out({error:e.message||"LOGIN_FAILED"},400);}
 }
 let u;try{u=await auth(req,env,env.DB);}catch{return out({error:"AUTH_REQUIRED"},401);}
 try{
  await env.DB.prepare("INSERT OR IGNORE INTO players(id,credits,created_at) VALUES(?,10000,?)").bind(u.id,Date.now()).run();
  if(req.method==="POST"&&p==="/account/logout"){const token=(req.headers.get("authorization")||"").replace(/^Bearer /i,"");if(/^[a-f0-9]{64}$/i.test(token))await env.DB.prepare("DELETE FROM account_sessions WHERE token_hash=?").bind(await hash(token)).run();return out({ok:true});}
  if(req.method==="POST"&&p==="/account/pin/change"){
   if(!u.account)return out({error:"ACCOUNT_SESSION_REQUIRED"},403);
   const b=await read(req),current=String(b.currentPin||""),next=String(b.newPin||"");
   if(!/^\d{4}$/.test(current)||!/^\d{4}$/.test(next)||current===next)return out({error:"USE_A_DIFFERENT_4_DIGIT_PIN"},400);
   const authRow=await env.DB.prepare("SELECT pin_salt,pin_hash FROM account_auth WHERE player_id=?").bind(u.id).first();
   if(!authRow)return out({error:"ACCOUNT_AUTH_NOT_FOUND"},404);
   const oldKey=await crypto.subtle.importKey("raw",enc.encode(current),"PBKDF2",false,["deriveBits"]);
   const oldHash=hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(authRow.pin_salt.match(/../g),x=>parseInt(x,16)),iterations:150000,hash:"SHA-256"},oldKey,256));
   if(oldHash!==authRow.pin_hash)return out({error:"CURRENT_PIN_INCORRECT"},401);
   const salt=rand(16),newKey=await crypto.subtle.importKey("raw",enc.encode(next),"PBKDF2",false,["deriveBits"]);
   const newHash=hex(await crypto.subtle.deriveBits({name:"PBKDF2",salt:Uint8Array.from(salt.match(/../g),x=>parseInt(x,16)),iterations:150000,hash:"SHA-256"},newKey,256));
   const token=(req.headers.get("authorization")||"").replace(/^Bearer /i,""),tokenHash=await hash(token),now=Date.now();
   await env.DB.batch([
    env.DB.prepare("UPDATE account_auth SET pin_salt=?,pin_hash=?,updated_at=? WHERE player_id=?").bind(salt,newHash,now,u.id),
    env.DB.prepare("DELETE FROM account_sessions WHERE player_id=? AND token_hash<>?").bind(u.id,tokenHash),
    env.DB.prepare("DELETE FROM account_login_limits WHERE gamer_tag=(SELECT lower(display_name) FROM players WHERE id=?)").bind(u.id)
   ]);
   return out({ok:true,revokedOtherSessions:true});
  }
  if(req.method==="GET"&&p==="/session"){const s=await getSession(env.DB,u.id);return out({clientSeed:s.client_seed,serverSeedHash:s.server_hash,nonce:s.nonce,algorithm:"HMAC-SHA256(serverSeed, clientSeed:nonce)"});}
  if(req.method==="POST"&&p==="/round"){const s=await getSession(env.DB,u.id),key=await crypto.subtle.importKey("raw",enc.encode(s.server_seed),{name:"HMAC",hash:"SHA-256"},false,["sign"]),result=hex(await crypto.subtle.sign("HMAC",key,enc.encode(s.client_seed+":"+s.nonce))),advance=await env.DB.prepare("UPDATE fair_sessions SET nonce=nonce+1 WHERE id=? AND nonce=? AND active=1").bind(s.id,s.nonce).run();if(Number(advance.meta?.changes||0)!==1)return out({error:"ROUND_NONCE_CONFLICT",retryable:true},409);return out({clientSeed:s.client_seed,serverSeedHash:s.server_hash,nonce:s.nonce,result});}
  if(req.method==="POST"&&p==="/seed/rotate"){const s=await getSession(env.DB,u.id),retire=await env.DB.prepare("UPDATE fair_sessions SET active=0,revealed_seed=? WHERE id=? AND active=1").bind(s.server_seed,s.id).run();if(Number(retire.meta?.changes||0)!==1)return out({error:"SEED_ROTATION_CONFLICT",retryable:true},409);const seed=rand(32),client=rand(16),commit=await hash(seed);await env.DB.prepare("INSERT INTO fair_sessions(player_id,server_seed,server_hash,client_seed,nonce,active,created_at) VALUES(?,?,?,?,0,1,?)").bind(u.id,seed,commit,client,Date.now()).run();return out({clientSeed:client,serverSeedHash:commit,revealedPreviousSeed:s.server_seed,previousHash:s.server_hash,previousNonce:s.nonce});}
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
  if(req.method==="GET"&&p==="/wallet"){const a=await env.DB.prepare("SELECT credits,vault,vault_lock_until,display_name,vip_tier FROM players WHERE id=?").bind(u.id).first(),t=await env.DB.prepare("SELECT kind,amount,note,created_at FROM ledger WHERE player_id=? ORDER BY id DESC LIMIT 30").bind(u.id).all();return out({credits:a.credits,vault:a.vault||0,vaultLockUntil:a.vault_lock_until||0,gamerTag:a.display_name,vipTier:a.vip_tier,transactions:t.results});}
  if(req.method==="GET"&&p==="/wallet/history"){
   if(!u.account)return out({error:"ACCOUNT_SESSION_REQUIRED"},403);
   const [ops,rounds]=await Promise.all([
    env.DB.prepare("SELECT operation_type,status,amount_cents,balance_after_cents,reference_id,failure_code,created_at,completed_at FROM wallet_operations WHERE player_id=? ORDER BY created_at DESC LIMIT 40").bind(u.id).all(),
    env.DB.prepare("SELECT game_id,wager_cents,payout_cents,nonce,settled_at,outcome_version FROM game_round_settlements WHERE player_id=? ORDER BY settled_at DESC LIMIT 40").bind(u.id).all()
   ]);
   const transactions=[
    ...ops.results.map(x=>({kind:"WALLET",type:x.operation_type,status:x.status,amountCents:x.amount_cents,balanceAfterCents:x.balance_after_cents,referenceId:x.reference_id||"",failureCode:x.failure_code||"",createdAt:x.completed_at||x.created_at})),
    ...rounds.results.map(x=>({kind:"GAME ROUND",type:x.game_id,status:"settled",amountCents:x.payout_cents-x.wager_cents,wagerCents:x.wager_cents,payoutCents:x.payout_cents,nonce:x.nonce,version:x.outcome_version,createdAt:x.settled_at}))
   ].sort((a,b)=>b.createdAt-a.createdAt).slice(0,60);
   return out({transactions,source:"SERVER_LEDGER",gameSettlementActive:rounds.results.length>0});
  }
  if(req.method==="POST"&&p==="/vault/transfer"){
   if(!u.account)return out({error:"ACCOUNT_SESSION_REQUIRED"},403);
   const b=await read(req),amount=amt(b.amount),cents=Math.round(amount*100),direction=String(b.direction||""),requestId=String(b.idempotencyKey||""),now=Date.now();
   if(!cents||!["in","out"].includes(direction)||!/^[A-Za-z0-9_-]{16,80}$/.test(requestId))return out({error:"INVALID_VAULT_TRANSFER"},400);
   const key="vault:"+requestId,requestHash=await hash(u.id+"|"+direction+"|"+cents),claimToken=rand(16),unlockAt=direction==="in"?now+300000:0;
   const condition=direction==="in"?"EXISTS(SELECT 1 FROM players WHERE id=? AND ROUND(credits*100)>=?)":"EXISTS(SELECT 1 FROM players WHERE id=? AND ROUND(vault*100)>=? AND vault_lock_until<=?)";
   const binds=direction==="in"?[u.id,cents]:[u.id,cents,now];
   const update=direction==="in"
    ?env.DB.prepare("UPDATE players SET credits=credits-(?/100.0),vault=vault+(?/100.0),vault_lock_until=? WHERE id=? AND EXISTS(SELECT 1 FROM vault_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(cents,cents,unlockAt,u.id,key,requestHash,claimToken)
    :env.DB.prepare("UPDATE players SET credits=credits+(?/100.0),vault=vault-(?/100.0) WHERE id=? AND EXISTS(SELECT 1 FROM vault_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(cents,cents,u.id,key,requestHash,claimToken);
   const opAmount=direction==="in"?-cents:cents,kind=direction==="in"?"VAULT_IN":"VAULT_OUT",note=direction==="in"?"Hotbox Vault deposit":"Hotbox Vault withdrawal";
   const batch=await env.DB.batch([
    env.DB.prepare("INSERT INTO vault_transfers(idempotency_key,player_id,direction,amount_cents,request_hash,status,created_at,claim_token) SELECT ?,?,?,?,?,'completed',?,? WHERE "+condition+" AND NOT EXISTS(SELECT 1 FROM vault_transfers WHERE idempotency_key=?)").bind(key,u.id,direction,cents,requestHash,now,claimToken,...binds,key),
    update,
    env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,?,?/100.0,?,? WHERE EXISTS(SELECT 1 FROM vault_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(u.id,kind,opAmount,note,now,key,requestHash,claimToken),
    env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,balance_after_cents,reference_id,request_hash,created_at,completed_at) SELECT ?,?,'vault_transfer','completed',?,ROUND(credits*100),?,?,?,? FROM players WHERE id=? AND EXISTS(SELECT 1 FROM vault_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(key+":wallet",u.id,opAmount,direction,requestHash,now,now,u.id,key,requestHash,claimToken)
   ]);
   if(!Number(batch[0]?.meta?.changes||0)){
    const prior=await env.DB.prepare("SELECT request_hash FROM vault_transfers WHERE idempotency_key=? AND player_id=?").bind(key,u.id).first();
    if(prior){if(prior.request_hash!==requestHash)return out({error:"IDEMPOTENCY_KEY_REUSED"},409);const current=await env.DB.prepare("SELECT credits,vault,vault_lock_until FROM players WHERE id=?").bind(u.id).first();return out({ok:true,replayed:true,...current,unlockAt:current?.vault_lock_until||0});}
    return out({error:direction==="in"?"INSUFFICIENT_CREDITS":"VAULT_LOCKED_OR_INSUFFICIENT"},409);
   }
   const current=await env.DB.prepare("SELECT credits,vault,vault_lock_until FROM players WHERE id=?").bind(u.id).first();
   return out({ok:true,replayed:false,...current,unlockAt:current?.vault_lock_until||0});
  }
  if(req.method==="POST"&&p==="/tip"){
   if(!u.account)return out({error:"ACCOUNT_SESSION_REQUIRED"},403);
   const b=await read(req),to=String(b.to||""),n=amt(b.amount),cents=Math.round(n*100),requestId=String(b.idempotencyKey||"");
   if(!to||to===u.id||!cents||!/^[A-Za-z0-9_-]{16,80}$/.test(requestId))return out({error:"BAD_TIP"},400);
   const key="tip:"+requestId,requestHash=await hash(u.id+"|"+to+"|"+cents),claimToken=rand(16),now=Date.now();
   const batch=await env.DB.batch([
    env.DB.prepare("INSERT INTO tip_transfers(idempotency_key,sender_id,recipient_id,amount_cents,request_hash,status,created_at,claim_token) SELECT ?,?,?,?,?,'completed',?,? WHERE EXISTS(SELECT 1 FROM players WHERE id=? AND ROUND(credits*100)>=?) AND EXISTS(SELECT 1 FROM players WHERE id=?) AND NOT EXISTS(SELECT 1 FROM tip_transfers WHERE idempotency_key=?)").bind(key,u.id,to,cents,requestHash,now,claimToken,u.id,cents,to,key),
    env.DB.prepare("UPDATE players SET credits=credits-(?/100.0) WHERE id=? AND EXISTS(SELECT 1 FROM tip_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(cents,u.id,key,requestHash,claimToken),
    env.DB.prepare("UPDATE players SET credits=credits+(?/100.0) WHERE id=? AND EXISTS(SELECT 1 FROM tip_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(cents,to,key,requestHash,claimToken),
    env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,'TIP_SENT',?/100.0,'Tip sent',? WHERE EXISTS(SELECT 1 FROM tip_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(u.id,-cents,now,key,requestHash,claimToken),
    env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,'TIP_RECEIVED',?/100.0,'Tip received',? WHERE EXISTS(SELECT 1 FROM tip_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(to,cents,now,key,requestHash,claimToken),
    env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,balance_after_cents,reference_id,request_hash,created_at,completed_at) SELECT ?,?,'tip','completed',?,ROUND(credits*100),?,?,?,? FROM players WHERE id=? AND EXISTS(SELECT 1 FROM tip_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(key+":sender",u.id,-cents,to,requestHash,now,now,u.id,key,requestHash,claimToken),
    env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,balance_after_cents,reference_id,request_hash,created_at,completed_at) SELECT ?,?,'tip','completed',?,ROUND(credits*100),?,?,?,? FROM players WHERE id=? AND EXISTS(SELECT 1 FROM tip_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(key+":recipient",to,cents,u.id,requestHash,now,now,to,key,requestHash,claimToken)
   ]);
   const inserted=Number(batch[0]?.meta?.changes||0);
   if(!inserted){
    const prior=await env.DB.prepare("SELECT request_hash,status FROM tip_transfers WHERE idempotency_key=?").bind(key).first();
    if(prior){if(prior.request_hash!==requestHash)return out({error:"IDEMPOTENCY_KEY_REUSED"},409);const [sender,recipient]=await Promise.all([env.DB.prepare("SELECT ROUND(credits*100) AS cents FROM players WHERE id=?").bind(u.id).first(),env.DB.prepare("SELECT ROUND(credits*100) AS cents FROM players WHERE id=?").bind(to).first()]);return out({ok:true,replayed:true,amount:cents/100,senderBalanceCents:sender?.cents??null,recipientBalanceCents:recipient?.cents??null});}
    const target=await env.DB.prepare("SELECT id FROM players WHERE id=?").bind(to).first();
    if(!target)return out({error:"RECIPIENT_NOT_FOUND"},404);
    return out({error:"INSUFFICIENT_CREDITS"},409);
   }
   const [sender,recipient]=await Promise.all([env.DB.prepare("SELECT ROUND(credits*100) AS cents FROM players WHERE id=?").bind(u.id).first(),env.DB.prepare("SELECT ROUND(credits*100) AS cents FROM players WHERE id=?").bind(to).first()]);
   return out({ok:true,replayed:false,amount:cents/100,senderBalanceCents:sender?.cents??null,recipientBalanceCents:recipient?.cents??null});
  }
  if(req.method==="POST"&&p==="/chat"){
   const b=await read(req),m=String(b.message||"").replace(/[\u0000-\u001f]/g,"").trim();
   if(!m||m.length>240)return out({error:"BAD_MESSAGE"},400);
   const now=Date.now(),recent=await env.DB.prepare("SELECT COUNT(*) AS n,MAX(created_at) AS latest FROM chat WHERE player_id=? AND created_at>?").bind(u.id,now-30000).first();
   if(Number(recent?.latest||0)>now-1500||Number(recent?.n||0)>=8)return out({error:"CHAT_SLOW_MODE",retryAfterMs:Math.max(1500,Number(recent?.latest||0)+1500-now)},429);
   const r=await env.DB.prepare("INSERT INTO chat(player_id,message,created_at) VALUES(?,?,?)").bind(u.id,m,now).run();
   return out({ok:true,id:r.meta.last_row_id},201);
  }
  if(req.method==="GET"&&p==="/chat"){
   const r=await env.DB.prepare("SELECT c.id,c.message,c.created_at,p.display_name,p.vip_tier,COALESCE(sr.role,'') AS stream_role FROM chat c JOIN players p ON p.id=c.player_id LEFT JOIN stream_roles sr ON sr.player_id=p.id ORDER BY c.id DESC LIMIT 60").all();
   return out({messages:r.results.reverse()});
  }
  if(req.method==="GET"&&p==="/presence"){
   const cutoff=Date.now()-300000;
   const [count,players]=await Promise.all([
    env.DB.prepare("SELECT COUNT(*) AS online FROM players WHERE last_seen>? AND display_name IS NOT NULL").bind(cutoff).first(),
    env.DB.prepare("SELECT display_name,vip_tier FROM players WHERE last_seen>? AND display_name IS NOT NULL ORDER BY last_seen DESC LIMIT 8").bind(cutoff).all()
   ]);
   return out({online:Number(count?.online||0),players:players.results,windowMs:300000});
  }
  if(req.method==="GET"&&p==="/hits"){const r=await env.DB.prepare("SELECT h.id,h.game_id,h.game_name,h.multiplier,h.win,h.created_at,p.display_name AS gamer_tag FROM hits h JOIN players p ON p.id=h.player_id ORDER BY h.id DESC LIMIT 50").all();return out({hits:r.results,source:"SERVER_RECORDED_HITS",replaySnapshotsAvailable:false});}
  if(req.method==="GET"&&p==="/raffle"){
    const now=Date.now();
    const r=await env.DB.prepare("SELECT r.id,r.title,r.description,r.closes_at,CASE WHEN r.closes_at<=? THEN 1 ELSE 0 END AS draw_ready,COALESCE((SELECT SUM(t.ticket_count) FROM raffle_tickets t WHERE t.raffle_id=r.id),0) AS total_tickets,COALESCE((SELECT SUM(t.ticket_count) FROM raffle_tickets t WHERE t.raffle_id=r.id AND t.player_id=?),0) AS my_tickets FROM raffles r WHERE r.active=1 ORDER BY r.closes_at,r.id").bind(now,u.id).all();
    return out({raffles:r.results});
   }
   if(req.method==="GET"&&p==="/bounties"){const r=await env.DB.prepare("SELECT id,title,game_id,target_multiplier,reward,description,closes_at FROM bounties WHERE active=1 AND closes_at>? ORDER BY closes_at").bind(Date.now()).all();return out({bounties:r.results});}
  if(req.method==="POST"&&p==="/admin/bounty"){if(!u.admin)return out({error:"ADMIN_ONLY"},403);const b=await read(req),title=String(b.title||"").slice(0,80),game=String(b.gameId||"").slice(0,60),mult=+b.targetMultiplier,reward=amt(b.reward),close=+b.closesAt;if(!title||!game||mult<1||mult>15000||!reward||close<=Date.now())return out({error:"BAD_BOUNTY"},400);const r=await env.DB.prepare("INSERT INTO bounties(title,game_id,target_multiplier,reward,description,closes_at,created_by) VALUES(?,?,?,?,?,?,?)").bind(title,game,mult,reward,String(b.description||"").slice(0,240),close,u.id).run();return out({ok:true,id:r.meta.last_row_id},201);}

  if(req.method==="POST"&&p==="/rain"){
   if(!u.account)return out({error:"ACCOUNT_SESSION_REQUIRED"},403);
   const b=await read(req),amount=amt(b.amount),cents=Math.round(amount*100),limit=Math.min(50,Math.max(2,Math.floor(+b.recipients||10))),requestId=String(b.idempotencyKey||"");
   if(!cents||!/^[A-Za-z0-9_-]{16,80}$/.test(requestId))return out({error:"BAD_RAIN_REQUEST"},400);
   const key="rain:"+requestId,requestHash=await hash(u.id+"|"+cents+"|"+limit),claimToken=rand(16),now=Date.now();
   const prior=await env.DB.prepare("SELECT request_hash,requested_cents,each_cents,recipient_count,recipient_ids_json,amount_cents FROM rain_transfers WHERE idempotency_key=? AND sender_id=?").bind(key,u.id).first();
   if(prior){
    if(prior.request_hash!==requestHash)return out({error:"IDEMPOTENCY_KEY_REUSED"},409);
    return out({ok:true,replayed:true,recipients:prior.recipient_count,each:prior.each_cents/100,total:prior.amount_cents/100,retained:(prior.requested_cents-prior.amount_cents)/100,recipientIds:JSON.parse(prior.recipient_ids_json)});
   }
   const people=await env.DB.prepare("SELECT id,display_name FROM players WHERE id<>? AND last_seen>? ORDER BY RANDOM() LIMIT ?").bind(u.id,now-5*60*1000,limit).all();
   if(!people.results.length)return out({error:"NO_PLAYERS_TO_RAIN_ON"},409);
   const eachCents=Math.floor(cents/people.results.length),totalCents=eachCents*people.results.length;
   if(eachCents<1)return out({error:"RAIN_AMOUNT_TOO_SMALL"},400);
   const recipientIds=people.results.map(x=>x.id),recipientNames=people.results.map(x=>x.display_name||"Player");
   const batch=[
    env.DB.prepare("INSERT INTO rain_transfers(idempotency_key,sender_id,requested_cents,amount_cents,each_cents,recipient_count,recipient_ids_json,request_hash,claim_token,created_at) SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM players WHERE id=? AND ROUND(credits*100)>=?) AND NOT EXISTS(SELECT 1 FROM rain_transfers WHERE idempotency_key=?)").bind(key,u.id,cents,totalCents,eachCents,people.results.length,JSON.stringify(recipientIds),requestHash,claimToken,now,u.id,totalCents,key),
    env.DB.prepare("UPDATE players SET credits=credits-(?/100.0) WHERE id=? AND EXISTS(SELECT 1 FROM rain_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(totalCents,u.id,key,requestHash,claimToken),
    env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,'RAIN_SENT',?/100.0,'Community rain',? WHERE EXISTS(SELECT 1 FROM rain_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(u.id,-totalCents,now,key,requestHash,claimToken),
    env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,balance_after_cents,reference_id,request_hash,created_at,completed_at) SELECT ?,?,'rain_sent','completed',?,ROUND(credits*100),?,?,?,? FROM players WHERE id=? AND EXISTS(SELECT 1 FROM rain_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(key+":sender",u.id,-totalCents,key,requestHash,now,now,u.id,key,requestHash,claimToken)
   ];
   for(const person of people.results){
    batch.push(env.DB.prepare("UPDATE players SET credits=credits+(?/100.0) WHERE id=? AND EXISTS(SELECT 1 FROM rain_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(eachCents,person.id,key,requestHash,claimToken));
    batch.push(env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,'RAIN_RECEIVED',?/100.0,'Community rain',? WHERE EXISTS(SELECT 1 FROM rain_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(person.id,eachCents,now,key,requestHash,claimToken));
    batch.push(env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,balance_after_cents,reference_id,request_hash,created_at,completed_at) SELECT ?,?,'rain_received','completed',?,ROUND(credits*100),?,?,?,? FROM players WHERE id=? AND EXISTS(SELECT 1 FROM rain_transfers WHERE idempotency_key=? AND request_hash=? AND claim_token=?)").bind(key+":recipient:"+person.id,person.id,eachCents,key,requestHash,now,now,person.id,key,requestHash,claimToken));
   }
   const result=await env.DB.batch(batch);
   if(!Number(result[0]?.meta?.changes||0)){
    const prior=await env.DB.prepare("SELECT request_hash,requested_cents,each_cents,recipient_count,recipient_ids_json,amount_cents FROM rain_transfers WHERE idempotency_key=? AND sender_id=?").bind(key,u.id).first();
    if(prior){
     if(prior.request_hash!==requestHash)return out({error:"IDEMPOTENCY_KEY_REUSED"},409);
     return out({ok:true,replayed:true,recipients:prior.recipient_count,each:prior.each_cents/100,total:prior.amount_cents/100,retained:(prior.requested_cents-prior.amount_cents)/100,recipientIds:JSON.parse(prior.recipient_ids_json)});
    }
    return out({error:"INSUFFICIENT_CREDITS"},409);
   }
   return out({ok:true,replayed:false,recipients:people.results.length,each:eachCents/100,total:totalCents/100,retained:(cents-totalCents)/100,recipientNames});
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
  if(req.method==="GET"&&p==="/stream/access"){return out({role:await streamRole(env.DB,u.id)});}
  if(req.method==="GET"&&p==="/events"){
   const codes=await env.DB.prepare("SELECT id,CASE WHEN reveal_code=1 THEN code ELSE NULL END AS revealed_code,amount,max_claims,claims,expires_at FROM stream_code_drops WHERE active=1 AND expires_at>? AND claims<max_claims ORDER BY id DESC LIMIT 10").bind(Date.now()).all();
   const rain=await env.DB.prepare("SELECT id,amount,max_claims,claims,expires_at FROM stream_rain_drops WHERE active=1 AND expires_at>? AND claims<max_claims ORDER BY id DESC LIMIT 1").bind(Date.now()).first();
   const bounties=await env.DB.prepare("SELECT id,title,game_id,target_multiplier,reward,closes_at,status FROM stream_bounties WHERE status='active' AND closes_at>? ORDER BY id DESC").bind(Date.now()).all();
   return out({codes:codes.results,rain,bounties:bounties.results});
  }
  if(req.method==="POST"&&p==="/events/code"){
   await requireStream(env.DB,u.id);const b=await read(req),amount=amt(b.amount),max=Math.floor(+b.maxClaims),mins=Math.floor(+b.expiresMinutes||30),reveal=b.revealCode?1:0;
   if(!amount||max<1||max>10000||mins<1||mins>1440)return out({error:"INVALID_CODE_DROP"},400);
   const code=String(b.code||("JUICE-"+rand(5).toUpperCase())).toUpperCase();if(!/^[A-Z0-9-]{4,32}$/.test(code))return out({error:"INVALID_CODE"},400);
   const r=await env.DB.prepare("INSERT INTO stream_code_drops(code,amount,max_claims,reveal_code,expires_at,created_by,created_at) VALUES(?,?,?,?,?,?,?)").bind(code,amount,max,reveal,Date.now()+mins*60000,u.id,Date.now()).run();
   return out({ok:true,id:r.meta.last_row_id,code,amount,maxClaims:max},201);
  }
  if(req.method==="POST"&&p==="/events/code/claim"){
   const b=await read(req),code=String(b.code||"").trim().toUpperCase(),now=Date.now(),claimAt=now*1000+Math.floor(Math.random()*1000);if(!/^[A-Z0-9-]{4,32}$/.test(code))return out({error:"INVALID_CODE"},400);
   const d=await env.DB.prepare("SELECT id,amount FROM stream_code_drops WHERE code=? AND active=1 AND expires_at>? AND claims<max_claims").bind(code,now).first();if(!d)return out({error:"CODE_UNAVAILABLE"},404);
   const key="stream-code:"+d.id+":"+u.id,requestHash=await hash("stream-code|"+d.id+"|"+u.id+"|"+d.amount);
   try{
    const results=await env.DB.batch([
     env.DB.prepare("INSERT INTO stream_code_claims(drop_id,player_id,claimed_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM stream_code_drops WHERE id=? AND active=1 AND expires_at>? AND claims<max_claims) AND NOT EXISTS(SELECT 1 FROM stream_code_claims WHERE drop_id=? AND player_id=?)").bind(d.id,u.id,claimAt,d.id,now,d.id,u.id),
     env.DB.prepare("UPDATE stream_code_drops SET claims=claims+1 WHERE id=? AND EXISTS(SELECT 1 FROM stream_code_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(d.id,d.id,u.id,claimAt),
     env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=? AND EXISTS(SELECT 1 FROM stream_code_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(d.amount,u.id,d.id,u.id,claimAt),
     env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM stream_code_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(u.id,"STREAM_CODE",d.amount,"Stream code "+code,now,d.id,u.id,claimAt),
     env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,request_hash,reference_id,created_at,completed_at) SELECT ?,?,'bonus_credit','completed',?,?,?, ?,? WHERE EXISTS(SELECT 1 FROM stream_code_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(key,u.id,Math.round(d.amount*100),requestHash,String(d.id),now,now,d.id,u.id,claimAt)
    ]);
    if(!results[0].meta.changes)return out({error:"ALREADY_CLAIMED_OR_CODE_EXHAUSTED"},409);
    return out({ok:true,amount:d.amount});
   }catch(e){if(String(e.message).includes("UNIQUE"))return out({error:"ALREADY_CLAIMED"},409);throw e;}
  }
  if(req.method==="POST"&&p==="/events/rain"){
   await requireStream(env.DB,u.id);const b=await read(req),amount=amt(b.amount),seconds=Math.min(60,Math.max(1,Math.floor(+b.windowSeconds||60))),max=Math.min(10000,Math.max(1,Math.floor(+b.maxClaims||1000)));
   if(!amount)return out({error:"INVALID_RAIN"},400);
   const expiry=Date.now()+seconds*1000,r=await env.DB.prepare("INSERT INTO stream_rain_drops(amount,max_claims,expires_at,created_by,created_at) VALUES(?,?,?,?,?)").bind(amount,max,expiry,u.id,Date.now()).run();
   return out({ok:true,id:r.meta.last_row_id,amount,expiresAt:expiry},201);
  }
  if(req.method==="POST"&&p==="/events/rain/claim"){
   const now=Date.now(),claimAt=now*1000+Math.floor(Math.random()*1000),drop=await env.DB.prepare("SELECT id,amount FROM stream_rain_drops WHERE active=1 AND expires_at>? AND claims<max_claims ORDER BY id DESC LIMIT 1").bind(now).first();if(!drop)return out({error:"RAIN_CLOSED"},404);
   const key="stream-rain:"+drop.id+":"+u.id,requestHash=await hash("stream-rain|"+drop.id+"|"+u.id+"|"+drop.amount);
   try{
    const results=await env.DB.batch([
     env.DB.prepare("INSERT INTO stream_rain_claims(drop_id,player_id,claimed_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM stream_rain_drops WHERE id=? AND active=1 AND expires_at>? AND claims<max_claims) AND NOT EXISTS(SELECT 1 FROM stream_rain_claims WHERE drop_id=? AND player_id=?)").bind(drop.id,u.id,claimAt,drop.id,now,drop.id,u.id),
     env.DB.prepare("UPDATE stream_rain_drops SET claims=claims+1 WHERE id=? AND EXISTS(SELECT 1 FROM stream_rain_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(drop.id,drop.id,u.id,claimAt),
     env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=? AND EXISTS(SELECT 1 FROM stream_rain_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(drop.amount,u.id,drop.id,u.id,claimAt),
     env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM stream_rain_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(u.id,"STREAM_RAIN",drop.amount,"Make It Rain claim",now,drop.id,u.id,claimAt),
     env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,request_hash,reference_id,created_at,completed_at) SELECT ?,?,'bonus_credit','completed',?,?,?, ?,? WHERE EXISTS(SELECT 1 FROM stream_rain_claims WHERE drop_id=? AND player_id=? AND claimed_at=?)").bind(key,u.id,Math.round(drop.amount*100),requestHash,String(drop.id),now,now,drop.id,u.id,claimAt)
    ]);
    if(!results[0].meta.changes)return out({error:"ALREADY_CLAIMED_OR_RAIN_CLOSED"},409);
    return out({ok:true,amount:drop.amount});
   }catch(e){if(String(e.message).includes("UNIQUE"))return out({error:"ALREADY_CLAIMED"},409);throw e;}
  }
  if(req.method==="POST"&&p==="/events/bounty"){
   await requireStream(env.DB,u.id);const b=await read(req),title=String(b.title||"").trim().slice(0,100),game=String(b.gameId||"").trim().slice(0,60),mult=+b.targetMultiplier,reward=amt(b.reward),mins=Math.min(10080,Math.max(1,Math.floor(+b.durationMinutes||1440)));
   if(!title||!game||!Number.isFinite(mult)||mult<1||mult>15000||!reward)return out({error:"INVALID_BOUNTY"},400);
   const r=await env.DB.prepare("INSERT INTO stream_bounties(title,game_id,target_multiplier,reward,closes_at,created_by,created_at) VALUES(?,?,?,?,?,?,?)").bind(title,game,mult,reward,Date.now()+mins*60000,u.id,Date.now()).run();return out({ok:true,id:r.meta.last_row_id},201);
  }
  if(req.method==="POST"&&p==="/events/bounty/award"){
   await requireStream(env.DB,u.id);const b=await read(req),id=Math.floor(+b.id),tag=String(b.gamerTag||"").trim();if(!id||!tag)return out({error:"INVALID_AWARD"},400);
   const player=await env.DB.prepare("SELECT id,display_name FROM players WHERE lower(display_name)=lower(?)").bind(tag).first();if(!player)return out({error:"PLAYER_NOT_FOUND"},404);
   const now=Date.now(),bo=await env.DB.prepare("UPDATE stream_bounties SET status='claimed',winner_player_id=?,awarded_at=? WHERE id=? AND status='active' AND closes_at>? RETURNING reward,title").bind(player.id,now,id,now).first();if(!bo)return out({error:"BOUNTY_CLOSED_OR_CLAIMED"},409);
   await env.DB.batch([env.DB.prepare("UPDATE players SET credits=credits+? WHERE id=?").bind(bo.reward,player.id),env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) VALUES(?,?,?,?,?)").bind(player.id,"STREAM_BOUNTY",bo.reward,bo.title,now)]);return out({ok:true,gamerTag:player.display_name,amount:bo.reward});
  }
  if(req.method==="POST"&&p==="/events/raffle/draw"){
    await requireStream(env.DB,u.id);
    const b=await read(req),raffleId=Math.floor(+b.raffleId),prize=amt(b.prize),prizeCents=Math.round(prize*100),requestId=String(b.idempotencyKey||"");
    if(!raffleId||!Number.isSafeInteger(prizeCents)||prizeCents<1||prizeCents>100000000||!/^[A-Za-z0-9_-]{16,80}$/.test(requestId))return out({error:"INVALID_RAFFLE_DRAW"},400);
    const key="raffle:"+requestId,requestHash=await hash(u.id+"|"+raffleId+"|"+prizeCents);
    const prior=await env.DB.prepare("SELECT d.request_hash,d.winner_player_id,d.winner_ticket_count,d.total_tickets,d.prize_cents,p.display_name FROM raffle_draws d JOIN players p ON p.id=d.winner_player_id WHERE d.idempotency_key=? AND d.drawn_by=?").bind(key,u.id).first();
    if(prior){
     if(prior.request_hash!==requestHash)return out({error:"IDEMPOTENCY_KEY_REUSED"},409);
     return out({ok:true,replayed:true,gamerTag:prior.display_name,tickets:prior.winner_ticket_count,totalTickets:prior.total_tickets,prize:prior.prize_cents/100});
    }
    const raffle=await env.DB.prepare("SELECT id,title FROM raffles WHERE id=? AND active=1 AND closes_at<=?").bind(raffleId,Date.now()).first();
    if(!raffle)return out({error:"RAFFLE_NOT_CLOSED_OR_UNAVAILABLE"},409);
    const rows=await env.DB.prepare("SELECT t.player_id,SUM(t.ticket_count) tickets,p.display_name FROM raffle_tickets t JOIN players p ON p.id=t.player_id WHERE t.raffle_id=? GROUP BY t.player_id HAVING SUM(t.ticket_count)>0").bind(raffleId).all();
    const total=rows.results.reduce((n,x)=>n+Number(x.tickets||0),0);
    if(!Number.isSafeInteger(total)||total<1||total>0xffffffff)return out({error:"INVALID_SERVER_TICKET_TOTAL"},409);
    const ceiling=Math.floor(0x100000000/total)*total;let random;
    do{random=crypto.getRandomValues(new Uint32Array(1))[0];}while(random>=ceiling);
    const ticketRoll=random%total;let cursor=ticketRoll,winner=rows.results.find(x=>(cursor-=Number(x.tickets))<0);
    if(!winner)return out({error:"DRAW_SELECTION_FAILED"},500);
    const now=Date.now(),claimToken=rand(16);
    let batch;
    try{batch=await env.DB.batch([
     env.DB.prepare("INSERT INTO raffle_draws(raffle_id,winner_player_id,drawn_at,drawn_by,idempotency_key,request_hash,prize_cents,winner_ticket_count,total_tickets,ticket_roll,claim_token) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM raffles WHERE id=? AND active=1 AND closes_at<=?) AND NOT EXISTS(SELECT 1 FROM raffle_draws WHERE raffle_id=? OR idempotency_key=?)").bind(raffleId,winner.player_id,now,u.id,key,requestHash,prizeCents,Number(winner.tickets),total,ticketRoll,claimToken,raffleId,now,raffleId,key),
     env.DB.prepare("UPDATE raffles SET active=0 WHERE id=? AND active=1 AND closes_at<=? AND EXISTS(SELECT 1 FROM raffle_draws WHERE raffle_id=? AND claim_token=?)").bind(raffleId,now,raffleId,claimToken),
     env.DB.prepare("UPDATE players SET credits=credits+(?/100.0) WHERE id=? AND EXISTS(SELECT 1 FROM raffle_draws WHERE raffle_id=? AND claim_token=?)").bind(prizeCents,winner.player_id,raffleId,claimToken),
     env.DB.prepare("INSERT INTO ledger(player_id,kind,amount,note,created_at) SELECT ?,'GOLDEN_TICKET',?/100.0,?,? WHERE EXISTS(SELECT 1 FROM raffle_draws WHERE raffle_id=? AND claim_token=?)").bind(winner.player_id,prizeCents,raffle.title,now,raffleId,claimToken),
     env.DB.prepare("INSERT INTO wallet_operations(idempotency_key,player_id,operation_type,status,amount_cents,balance_after_cents,reference_id,request_hash,created_at,completed_at) SELECT ?,?,'raffle_prize','completed',?,ROUND(credits*100),?,?,?,? FROM players WHERE id=? AND EXISTS(SELECT 1 FROM raffle_draws WHERE raffle_id=? AND claim_token=?)").bind("raffle:"+raffleId+":winner",winner.player_id,prizeCents,String(raffleId),requestHash,now,now,winner.player_id,raffleId,claimToken)
    ]);}catch(e){
     const existing=await env.DB.prepare("SELECT d.idempotency_key,d.request_hash,d.winner_ticket_count,d.total_tickets,d.prize_cents,p.display_name FROM raffle_draws d JOIN players p ON p.id=d.winner_player_id WHERE d.raffle_id=? OR d.idempotency_key=?").bind(raffleId,key).first();
     if(existing){if(existing.idempotency_key===key&&existing.request_hash!==requestHash)return out({error:"IDEMPOTENCY_KEY_REUSED"},409);if(existing.request_hash===requestHash)return out({ok:true,replayed:true,gamerTag:existing.display_name,tickets:existing.winner_ticket_count,totalTickets:existing.total_tickets,prize:existing.prize_cents/100});return out({error:"RAFFLE_ALREADY_DRAWN"},409);}
     return out({error:"RAFFLE_DRAW_TRANSACTION_FAILED"},409);
    }
    if(!Number(batch[0]?.meta?.changes||0)){
     const existing=await env.DB.prepare("SELECT d.request_hash,d.winner_player_id,d.winner_ticket_count,d.total_tickets,d.prize_cents,p.display_name FROM raffle_draws d JOIN players p ON p.id=d.winner_player_id WHERE d.raffle_id=?").bind(raffleId).first();
     if(existing&&existing.request_hash===requestHash)return out({ok:true,replayed:true,gamerTag:existing.display_name,tickets:existing.winner_ticket_count,totalTickets:existing.total_tickets,prize:existing.prize_cents/100});
     return out({error:existing?"RAFFLE_ALREADY_DRAWN":"RAFFLE_NOT_CLOSED_OR_UNAVAILABLE"},409);
    }
    return out({ok:true,replayed:false,gamerTag:winner.display_name,tickets:Number(winner.tickets),totalTickets:total,prize:prizeCents/100,ticketRoll});
   }
   return out({error:"NOT_FOUND"},404);
 }catch(e){return out({error:e.message||"SERVER_ERROR"},500);}
}};
