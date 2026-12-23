const assert=require('node:assert/strict');
const theory=require('../src/theory.js');
const {make,order,profileId}=require('../src/reading-plan.js');
const ids=new Set();
let seed=2026;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function finish(plan){
 let guard=30;
 while(plan.history.session){
  assert(guard-->0);
  plan.respond(plan.pitches[plan.target()].p);
 }
 return plan.history.last;
}
for(const f of order)for(const form of ['major','natural','harmonic','melodic'])for(const bass of [false,true]){
 const c={f,form,bass,minor:form!=='major'};
 ids.add(profileId(c));
 let plan=make(c,{},random);
 const notes=plan.pitches;
 assert.deepEqual(notes.slice(0,8),theory.scale(f,c.minor,bass,form));
 for(const n of notes)assert(bass?n.p>=36&&n.p<=64:n.p>=55&&n.p<=86);
 for(let stage=0;stage<6;stage++){
  assert.equal(plan.recommended(),stage);
  plan.start(stage);
  const {lines}=plan.history.session;
  assert(lines.every(line=>line.length===[1,1,1,2,4,8][stage]));
  if(stage===2)assert.equal(new Set(lines.flat()).size,notes.length);
  if(stage===3)assert.deepEqual(lines.map(([a,b])=>notes[b].d-notes[a].d).sort((a,b)=>a-b),[-4,-3,-2,-1,1,2,3,4]);
  if(stage>=4&&form==='melodic'){
   assert(lines.some(a=>a.join().includes('5,6,7')));
   assert(lines.some(a=>a.join().includes('7,9,8')));
  }
  for(const line of lines){
   for(let j=0;j<line.length;j+=4){
    const alterations=new Map();
    for(const i of line.slice(j,j+4)){
     const n=notes[i];
     if(alterations.has(n.d))assert.equal(alterations.get(n.d),n.alt);
     alterations.set(n.d,n.alt);
    }
   }
  }
  assert.equal(plan.respond(notes[plan.target()].p),'hit');
  const resume=make(c,JSON.parse(JSON.stringify(plan.history)),random);
  assert.equal(resume.target(),plan.target());
  plan=resume;
  assert.equal(finish(plan).percent,100);
  assert.equal(plan.levels[stage].attempts,1);
 }
 assert.deepEqual(plan.review(),[]);
}
assert.equal(ids.size,120);
const cfg={f:1,minor:false,form:'natural',bass:false};
const history={},plan=make(cfg,history,random);
plan.start(2);
while(plan.target()!==6)plan.respond(plan.pitches[plan.target()].p);
const fis=plan.pitches[6];
assert.equal(theory.label(fis),'F♯');
assert.equal(plan.respond(fis.p-1),'signature');
assert.equal(plan.respond(fis.p-12),'octaveUp');
assert.equal(plan.respond(fis.p+12),'octaveDown');
assert.equal(plan.respond(null),'hint');
assert.equal(history.notes[6].debt,2);
assert.equal(history.notes[6].tries,1);
assert.deepEqual(plan.review(),[6]);
assert.equal(finish(plan).correct,11);
const local=make({f:0,minor:true,form:'harmonic',bass:false},{},random);
local.start(2);
while(local.target()!==6)local.respond(local.pitches[local.target()].p);
assert.equal(local.respond(local.pitches[6].p-1),'local');
finish(local);
history.notes[6].debt=2;
plan.start(-1);
assert.equal(history.session.lines.flat().filter(i=>i===6).length,2);
assert.notEqual(history.session.lines[1][0],6);
assert.equal(finish(plan).correct,4);
assert.deepEqual(plan.review(),[]);
assert.equal(history.levels[2].best,92);
plan.start(5);
plan.respond(plan.pitches[plan.target()].p);
const bar=JSON.stringify(history.session);
plan.start(0);
assert.equal(plan.target(),0);
assert(plan.pending(5));
plan.start(5);
assert.equal(JSON.stringify(history.session),bar);
assert(plan.pending(0));
console.log('Reading course OK: 120 profiles, 720 stage runs, resume, interval directions, error feedback and review');
