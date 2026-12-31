// No network or accounts. The registry is a review list, not proof of play.
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import routes from "./lula-routes.json";
import { BUCKETS } from "../lib/lula/buckets";
import { GAMES } from "../lib/lula/catalog";
import { LITTLE } from "../lib/lula/little/games";
import { DECK_GAMES } from "../lib/lula/little/deck/deck";
import { CLASSES } from "../lib/lula/little/classes";
import { SHEETS, COLORING, TOGETHER, subjects } from "../lib/lula/little/activities";
import { SYNC_TASKS } from "../lib/lula/little/sync-learning";
import { LIBRARY, STORY_GAME } from "../lib/lula/little/library";

const actual = readdirSync("app/lula",{recursive:true,encoding:"utf8"})
  .map(p=>p.replaceAll("\\","/")).filter(p=>/(^|\/)page\.tsx$/.test(p))
  .map(p=>p.replace(/\/?page\.tsx$/,"")||".").sort();
assert.deepEqual(Object.values(routes).flat().sort(), actual, "Review new LULA routes in scripts/lula-routes.json");
const source = (p:string)=>readFileSync("components/lula/"+p+".tsx","utf8");
const hooks: Record<string,RegExp> = {
  "little/workbook": /<CheckWork\b/, "little/color-in": /<CheckWork\b/,
  "little/sync/trip": /<TaskNotice\b/, "center/center": /arcadeFinish\(/,
  "little/book-player": /finishReading\(/, "game-stage": /award\(info.bucket/,
};
for(const component of Object.keys(routes)) {
  if(component!=="other") assert.match(source(component),hooks[component]??/\baward\(/,component+" needs a finish handler");
}
function subject(id:string, value:string, skill:string) {
  assert(BUCKETS.some(b=>b.id===value) && skill?.trim(),id+" needs a subject and skill");
}
for (const group of [GAMES,LITTLE,DECK_GAMES,CLASSES,TOGETHER,COLORING,SHEETS,LIBRARY]){
  const ids=group.map(x=>x.id);
  assert.equal(new Set(ids).size,ids.length,"Duplicate content ID in "+ids[0]);
  for (const x of group) {
    assert(x.id);
    if("bucket" in x) subject(x.id,x.bucket,"skill" in x ? x.skill : x.name);
  }
}
for(const c of ["outpost/outpost","outpost/briefing","center/closer","little/cool-game"]) assert.match(source(c),/award\(/);
const stage=source("game-stage");
const deckFiles=readdirSync("components/lula/little/deck").filter(f=>f.endsWith(".tsx"))
  .map(f=>source("little/deck/"+f.slice(0,-4)));
for(const g of DECK_GAMES){
  const file=deckFiles.find(s=>s.includes('useLevel("'+g.id+'"'));
  assert(file && /\bl\.win\(/.test(file),g.id+" needs a Sky Deck win handler");
}
for(const g of LITTLE) if(g.id!==STORY_GAME) assert(source("little/play").includes('"'+g.id+'"'),g.id+" missing from LittlePlay");
for(const id of ["bank-shot","eyes-on","food-web","grid-race","launch-window","on-beat","say-it-straight","signal-split"]){
  assert.match(source("games/"+id),/onDone\(\{\s*check:/,id+" lost its scored check");
}
assert.match(source("little/deck/book-reader"),/right, of:c\.asks/);
assert.match(source("little/check-work"),/\bsubjects\[id\]/);
for(const g of GAMES) {
  assert(stage.includes('"'+g.id+'":')||stage.includes("  "+g.id+":"),"Game missing from GameStage: "+g.id);
  assert.equal(!!g.fun,g.skill==="Just for fun",g.id+" must separate recreation from learning");
}
for(const s of SHEETS) {
  assert(s.bands.length && subjects[s.id],"Missing worksheet mapping "+s.id);
  const [bucket,skill] = subjects[s.id];
  subject(s.id,bucket,skill);
  assert(source("little/sheet-art").includes(s.id),"Missing worksheet artwork "+s.id);
}
subject("color",...subjects.color);
assert.match(source("little/check-work"),/award\(subject,/);
assert.match(stage,/arcadeFinish\(info.name\)/);
const sync=(name:string)=>source("little/sync/"+name);
for(const [id,[bucket,title,skill]] of Object.entries(SYNC_TASKS)) {
  subject(title,bucket,skill);
  const component=["warm","fan","teach","ask","five"].includes(id)?"together":id==="repair"?"wires":id;
  const hasHook=(s:string)=>s.includes('finishSyncTask("'+id+'"') || (s.includes('task="'+id+'"')&&s.includes('finishSyncTask(task,'));
  assert(hasHook(sync(component)),title+" lacks completion");
  if(["wires","cloud","robot","copycat"].includes(id)) assert(hasHook(sync("flat-toys")),title+" lacks flat completion");
}
for(const view of ["family/kid","teach/student","my-page"])assert.match(source(view),/<LearningReport\b/);
console.log("LULA coverage", {routes:actual.length,games:GAMES.length,little:LITTLE.length,deck:DECK_GAMES.length,
  classes:CLASSES.length,books:LIBRARY.length,fullSync:Object.keys(SYNC_TASKS).length,
  sheets:SHEETS.reduce((n,s)=>n+s.bands.length,0),coloring:COLORING.length,together:TOGETHER.length});
