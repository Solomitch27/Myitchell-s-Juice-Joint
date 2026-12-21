/* SINGLE SOURCE OF TRUTH — Midnight Lounge game registry */
window.JJ_GAMES = [
 {id:"couch-lock",name:"Couch Lock",category:"Slots",type:"7×7 Cluster Pays",rows:7,cols:7,status:"coming-soon",image:"assets/games/couch-lock.webp",description:"A high-volatility cannabis cluster adventure.",featured:true},
 {id:"solos-stash",name:"Solo's Stash",category:"Slots",type:"Expanding Wilds",status:"coming-soon",image:"assets/games/solos-stash.webp",description:"Unlock the midnight stash vault.",featured:true},
 {id:"christmas-heist",name:"Christmas Heist",category:"Slots",type:"Hold & Win",status:"coming-soon",image:"assets/games/christmas-heist.webp",description:"A cinematic festive vault adventure.",featured:true},
 {id:"bio-hazard-1000",name:"Bio Hazard 1000",category:"Slots",type:"6×5 Scatter Pays",rows:5,cols:6,status:"coming-soon",image:"assets/games/bio-hazard.webp",description:"Tumbling symbols and stacked multipliers.",featured:true},
 {id:"snowball-blitz",name:"Snowball Blitz",category:"Slots",type:"Multiplier Slot",status:"coming-soon",image:"assets/games/snowball-blitz.webp",description:"A winter storm of virtual-credit multipliers.",featured:true},
 {id:"midnight-blackjack",name:"Midnight Blackjack",category:"Table Games",type:"Blackjack",status:"coming-soon",image:"assets/games/midnight-blackjack.webp",description:"Classic blackjack at the Midnight Lounge."},
 {id:"midnight-keno",name:"Midnight Keno",category:"Originals",type:"5-Spot • 40 Number Draw",status:"live",image:"assets/games/midnight-keno.webp",description:"Pick five numbers. Ten are drawn. Published 96.56% theoretical RTP."},
 {id:"midnight-mines",name:"Midnight Mines",category:"Originals",type:"25-Tile Hazard Grid",status:"live",image:"assets/games/midnight-mines.webp",description:"Reveal safe tiles, build the multiplier, and cash out."},
 {id:"midnight-crash",name:"Midnight Crash",category:"Originals",type:"Multiplier Game",status:"live",image:"assets/games/midnight-crash.webp",description:"Ride the multiplier and cash out before the crash."},
 {id:"midnight-plinko",name:"Midnight Plinko",category:"Originals",type:"8-Row Risk Board",status:"live",image:"assets/games/midnight-plinko.webp",description:"Drop a chip through the Midnight multiplier board."},
 {id:"midnight-dice",name:"Midnight Dice",category:"Originals",type:"Over / Under",status:"coming-soon",image:"assets/games/midnight-dice.webp",description:"Set your target and test your luck."},
 {id:"midnight-roulette",name:"Midnight Roulette",category:"Table Games",type:"European Roulette",status:"coming-soon",image:"assets/games/midnight-roulette.webp",description:"A classic single-zero roulette table."}
];
window.JJ_GAME_CATEGORIES=["All Games","Slots","Originals","Table Games","Live Casino","Favorites","Recently Played"];
window.JJ_FEATURED_GAMES=window.JJ_GAMES.filter(g=>g.featured);
console.log("JJ GAME REGISTRY LOADED:",window.JJ_GAMES.length);
