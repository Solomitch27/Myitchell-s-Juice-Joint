const fs=require("node:fs");
const path=require("node:path");
const sharp=require("sharp");
const root=process.cwd();
const files=fs.readdirSync(root).filter(f=>/\.(png|jpe?g)$/i.test(f));
const outDir=path.join(root,"assets","optimized");
fs.mkdirSync(outDir,{recursive:true});
(async()=>{
 for(const file of files){
  const input=path.join(root,file);
  const meta=await sharp(input).metadata();
  const isLogo=/logo/i.test(file);
  const isHero=/welcome/i.test(file);
  const isBackdrop=/lounge/i.test(file);
  const isIconSheet=/icon[\s_-]*grid|casino[\s_-]*icons/i.test(file);
  const width=isLogo?1000:(isHero||isBackdrop?1800:(isIconSheet?600:900));
  const output=path.join(outDir,path.parse(file).name.replace(/[^a-z0-9-]+/gi,"-").replace(/-+/g,"-").toLowerCase()+".webp");
  await sharp(input).rotate().resize({width,height:undefined,fit:"inside",withoutEnlargement:true}).webp({quality:isLogo?84:(isIconSheet?70:78),effort:5,smartSubsample:true}).toFile(output);
  const bytes=fs.statSync(output).size;
  console.log(file,meta.width+"x"+meta.height,"=>",path.relative(root,output),bytes+" bytes");
 }
 const lobbyDir=path.join(root,"assets","lobby");
 fs.mkdirSync(lobbyDir,{recursive:true});
 const lobbyVariants=[
  ["assets/optimized/neon-couch-lock-lounge.webp","couch-lock.webp",480],
  ["assets/games/solo-stash/cover.webp","solos-stash.webp",360],
  ["assets/optimized/neon-christmas-heist-slot-machine-1-.webp","christmas-heist.webp",480],
  ["assets/optimized/neon-biohazard-slot-machine-interface-1-.webp","bio-hazard.webp",480],
  ["assets/optimized/snowball-blitz-frostbound-fortune.webp","snowball-blitz.webp",480],
  ["assets/optimized/midnight-blackjack-emerald-casino-collection.webp","midnight-blackjack.webp",480],
  ["assets/optimized/myitchell-s-juice-joint-logo.webp","brand-logo.webp",320]
 ];
 for(const [source,name,width] of lobbyVariants){
  const input=path.join(root,source);
  if(!fs.existsSync(input))throw new Error("Missing source artwork for lobby variant: "+input);
  const output=path.join(lobbyDir,name);
  await sharp(input).rotate().resize({width,fit:"inside",withoutEnlargement:true}).webp({quality:76,effort:6,smartSubsample:true}).toFile(output);
  console.log("Lobby variant",source,"=>",path.relative(root,output),fs.statSync(output).size+" bytes");
 }
 const lobbySmallVariants=[
  ["assets/optimized/neon-couch-lock-lounge.webp","couch-lock-320.webp"],
  ["assets/games/solo-stash/cover.webp","solos-stash-320.webp"],
  ["assets/optimized/neon-christmas-heist-slot-machine-1-.webp","christmas-heist-320.webp"],
  ["assets/optimized/neon-biohazard-slot-machine-interface-1-.webp","bio-hazard-320.webp"],
  ["assets/optimized/snowball-blitz-frostbound-fortune.webp","snowball-blitz-320.webp"],
  ["assets/optimized/midnight-blackjack-emerald-casino-collection.webp","midnight-blackjack-320.webp"]
 ];
 for(const [source,name] of lobbySmallVariants){
  const input=path.join(root,source);
  if(!fs.existsSync(input))throw new Error("Missing source artwork for responsive lobby variant: "+input);
  const output=path.join(lobbyDir,name);
  await sharp(input).rotate().resize({width:320,fit:"inside",withoutEnlargement:true}).webp({quality:74,effort:6,smartSubsample:true}).toFile(output);
  console.log("Responsive lobby variant",source,"=>",path.relative(root,output),fs.statSync(output).size+" bytes");
 }
 const logo=path.join(lobbyDir,"brand-logo.webp");
 const iconLayer=await sharp(logo).resize({width:56,height:32,fit:"inside",withoutEnlargement:true}).png().toBuffer();
 const favicon=path.join(lobbyDir,"juice-joint-favicon.webp");
 await sharp({create:{width:64,height:64,channels:4,background:"#0d0a0e"}}).composite([{input:iconLayer,gravity:"centre"}]).webp({quality:88,effort:6}).toFile(favicon);
 console.log("Raster favicon",path.relative(root,favicon),fs.statSync(favicon).size+" bytes");
 const chipDir=path.join(lobbyDir,"chips");
 fs.mkdirSync(chipDir,{recursive:true});
 const chipVariants=[
  ["couch-lock.webp","couch-lock.webp"],
  ["solos-stash.webp","solos-stash.webp"],
  ["christmas-heist.webp","christmas-heist.webp"],
  ["bio-hazard.webp","bio-hazard.webp"],
  ["snowball-blitz.webp","snowball-blitz.webp"],
  ["midnight-blackjack.webp","midnight-blackjack.webp"]
 ];
 for(const [source,name] of chipVariants){
  const input=path.join(root,"assets","chips",source);
  if(!fs.existsSync(input))throw new Error("Missing source chip emblem: "+input);
  const output=path.join(chipDir,name);
  await sharp(input).resize({width:96,height:96,fit:"inside",withoutEnlargement:true}).webp({quality:72,effort:6,smartSubsample:true}).toFile(output);
  console.log("Compact chip",source,"=>",path.relative(root,output),fs.statSync(output).size+" bytes");
 }
})().catch(e=>{console.error(e);process.exit(1)});
