/* PLAYER STATE — browser-local favorites and recent-game history */
(()=>{"use strict";
const F="jj_favorites_v1",R="jj_recent_v1";
function read(k,fallback){try{const v=JSON.parse(localStorage.getItem(k)||"null");return Array.isArray(v)?v:fallback}catch(_){return fallback}}
let favorites=new Set(read(F,[])),recent=read(R,[]);
const save=()=>{try{localStorage.setItem(F,JSON.stringify([...favorites]));localStorage.setItem(R,JSON.stringify(recent))}catch(_){}};
window.JJ_FAVORITES={has:id=>favorites.has(id),toggle(id){favorites.has(id)?favorites.delete(id):favorites.add(id);save();document.dispatchEvent(new CustomEvent("jj:favoritesUpdate"));return favorites.has(id)},get:()=>[...favorites]};
window.JJ_RECENT={get:()=>recent.slice(),add(id){recent=[id,...recent.filter(x=>x!==id)].slice(0,12);save();document.dispatchEvent(new CustomEvent("jj:recentUpdate",{detail:{gameId:id}}))}};
})();