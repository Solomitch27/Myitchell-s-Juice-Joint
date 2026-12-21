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
  const width=isLogo?1000:(isHero||isBackdrop?1800:900);
  const output=path.join(outDir,path.parse(file).name.replace(/[^a-z0-9-]+/gi,"-").replace(/-+/g,"-").toLowerCase()+".webp");
  await sharp(input).rotate().resize({width,height:undefined,fit:"inside",withoutEnlargement:true}).webp({quality:isLogo?84:78,effort:5,smartSubsample:true}).toFile(output);
  const bytes=fs.statSync(output).size;
  console.log(file,meta.width+"x"+meta.height,"=>",path.relative(root,output),bytes+" bytes");
 }
})().catch(e=>{console.error(e);process.exit(1)});
