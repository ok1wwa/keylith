// Compare note onsets in wall-clock seconds after the count-in.
// Each physical key press can satisfy only one target, even in a fast trill.
function rhythmJudge(song,config){
 const {from,to,rate,shift,hands,tolerance}=config;
 const targets=[],backing=[],seen=new Map(),faults=new Map();
 const windowSec=Math.max(.24,tolerance*1.6);
 const barAt=t=>Math.floor(t/song.bar+1e-7)+1;
 const totals={on:0,early:0,late:0,missed:0,extra:0};
 for(const n of song.notes){
  if(n.start>=to-1e-7)break;
  if(!hands[n.h]){
   if(config.backing&&n.end>from)backing.push(n);
   continue;
  }
  if(n.start<from-1e-7)continue;
  const pitch=n.p+shift,at=Math.max(0,(n.start-from)/rate);
  if(seen.has(pitch)&&at-seen.get(pitch)<.008)continue;
  seen.set(pitch,at);
  targets.push({at,pitch,bar:barAt(n.t),done:false});
 }
 let cursor=0,last=null;
 function mark(kind,bar,at,offset){
  totals[kind]++;
  if(kind!=='on')faults.set(bar,(faults.get(bar)||0)+1);
  last={kind,bar,at,offset};
 }
 function advance(at){
  while(cursor<targets.length){
   const target=targets[cursor];
   if(!target.done&&target.at+windowSec>=at)break;
   if(!target.done)mark('missed',target.bar,at);
   cursor++;
  }
 }
 function hit(pitch,at){
  if(at< -windowSec)return;
  advance(at);
  let best=null,delta=Infinity;
  for(let i=cursor;i<targets.length;i++){
   const target=targets[i];
   if(target.at>at+windowSec)break;
   if(target.done||target.pitch!==pitch)continue;
   if(Math.abs(at-target.at)<Math.abs(delta)){
    best=target;delta=at-target.at;
   }
  }
  if(!best){
   const time=Math.max(from,Math.min(to-1e-6,from+at*rate));
   mark('extra',barAt(song.beat(time)),at);
   return;
  }
  best.done=true;
  const kind=Math.abs(delta)<=tolerance+1e-7?'on':delta<0?'early':'late';
  mark(kind,best.bar,at,Math.round(delta*1000));
 }
 return {advance,hit,totals,faults,backing,count:targets.length,get last(){return last},
  duration:Math.max((to-from)/rate,(targets.at(-1)?.at||0)+windowSec+.001)};
}
function difficultBars(faults){
 return [...faults].sort((a,b)=>b[1]-a[1]||a[0]-b[0]).slice(0,5);
}
if(typeof module!=='undefined')module.exports={rhythmJudge,difficultBars};
