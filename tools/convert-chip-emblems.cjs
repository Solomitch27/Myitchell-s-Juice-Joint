"use strict";
const fs=require("node:fs");
const path=require("node:path");
const sharp=require("sharp");

const chips=[
  "couch-lock",
  "solos-stash",
  "christmas-heist",
  "bio-hazard",
  "snowball-blitz",
  "midnight-blackjack"
];

(async()=>{
  for(const id of chips){
    const file=path.join("assets","chips",id+".webp");
    if(!fs.existsSync(file))throw new Error("Missing raster chip emblem: "+file);
    const meta=await sharp(file).metadata();
    if(meta.format!=="webp"||!meta.width||!meta.height)throw new Error("Invalid raster chip emblem: "+file);
    console.log("Verified",file,meta.width+"x"+meta.height,meta.format);
  }
})().catch(error=>{console.error(error);process.exit(1);});
