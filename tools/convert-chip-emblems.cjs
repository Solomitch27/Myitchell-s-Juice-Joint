"use strict";
const fs=require("node:fs");
const path=require("node:path");
const sharp=require("sharp");

const chips=[
  ["couch-lock","assets/chips/couch-lock.svg"],
  ["solos-stash","assets/chips/solos-stash.svg"],
  ["christmas-heist","assets/chips/christmas-heist.svg"],
  ["bio-hazard","assets/chips/bio-hazard.svg"],
  ["snowball-blitz","assets/chips/snowball-blitz.svg"],
  ["midnight-blackjack","assets/chips/midnight-blackjack.svg"]
];

(async()=>{
  for(const [id,input] of chips){
    if(!fs.existsSync(input))throw new Error("Missing original chip source: "+input);
    const output=path.join("assets","chips",id+".webp");
    await sharp(input,{density:480})
      .resize(320,320,{fit:"contain",background:{r:0,g:0,b:0,alpha:0}})
      .webp({quality:92,effort:6,alphaQuality:100})
      .toFile(output);
    const meta=await sharp(output).metadata();
    if(meta.width!==320||meta.height!==320)throw new Error("Unexpected chip dimensions for "+id);
    console.log("Converted",input,"->",output,meta.width+"x"+meta.height);
  }
})().catch(error=>{console.error(error);process.exit(1);});
