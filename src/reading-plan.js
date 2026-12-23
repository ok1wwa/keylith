// A course is one key, one form and one clef. Only integer indices and
// results are stored; written pitches always come from the theory module.
const ReadingPlan=(()=>{
 const theory=typeof module==='undefined'?Theory:require('./theory.js');
 const order=[0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7];
 const pass=80;
 const profileId=c=>[c.f,c.minor?c.form:'major',c.bass?'bass':'treble'].join('/');
 function make(c,history={},random=Math.random){
  const {f,minor,bass,form}=c;
  const melodic=minor&&form==='melodic';
  const up=theory.scale(f,minor,bass,form),down=theory.scale(f,minor,bass,form,true);
  // 8 and 9 are the unraised sixth and seventh of descending melodic minor.
  const pitches=melodic?[...up,down[5],down[6]]:up;
  const descending=i=>melodic&&(i===5||i===6)?i+3:i;
  const all=pitches.map((_,i)=>i);
  const changed=all.filter(i=>pitches[i].alt||theory.note(pitches[i].d,f).alt);
  const stats=history.notes??={};
  const levels=history.levels??=[];
  const need=i=>stats[i]?.debt||0;
  const pick=a=>a[Math.floor(random()*a.length)];
  function shuffle(list){
   const a=[...list];
   for(let i=a.length-1;i>0;i--){
    const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];
   }
   return a;
  }
  function review(){
   return all.filter(i=>need(i)>0).sort((a,b)=>need(b)-need(a));
  }
  function recommended(){
   const i=Array.from({length:6},(_,j)=>j).find(j=>!(levels[j]?.best>=pass));
   return i??5;
  }
  function cards(pool,count){
   // Cover each note once before filling remaining slots by error weight.
   const bag=shuffle(pool);
   while(bag.length<count){
    const choices=pool.filter(i=>i!==bag.at(-1)||pool.length===1);
    bag.push(pick(choices.flatMap(i=>Array(1+need(i)*3).fill(i))));
   }
   return bag.map(i=>[i]);
  }
  function create(stage){
   if(stage===-1){
    const due=review();
    if(!due.length)return [];
    if(due.length===1){
     const i=due[0],anchors=shuffle([0,2,4,7].filter(n=>n!==i));
     return [[i],[anchors[0]],[i],[anchors[1]]];
    }
    const first=shuffle(due),second=shuffle(due);
    if(first.at(-1)===second[0])second.push(second.shift());
    return [...first,...second].map(i=>[i]);
   }
   if(stage===0){
    const intro=cards([0,1,2],6);
    if(intro[0][0]!==0){
     intro.splice(intro.findIndex(([i])=>i===0),1);
     intro.unshift([0]);
    }
    return intro;
   }
   if(stage===1){
    const pool=changed.length?[...new Set([...changed,0,4])]:[0,1,2,3,4];
    return cards(pool,Math.max(8,pool.length+2));
   }
   if(stage===2)return cards(all,12);
   if(stage===3){
    return shuffle([1,-1,2,-2,3,-3,4,-4]).map(step=>{
     const options=up.map((_,i)=>i).filter(i=>i+step>=0&&i+step<8);
     const a=pick(options),pair=[a,a+step];
     return step>0?pair:pair.map(descending);
    });
   }
   const patterns=stage===4?
    [[0,1,2,3],[4,3,2,1],[4,5,6,7],[7,6,5,4],[0,2,4,7],[4,2,1,0]]:
    [[0,2,1,3,2,4,3,0],[0,1,2,4,3,5,6,7],[7,6,5,4,2,3,1,0],
     [0,2,4,3,4,5,6,7],[7,6,5,3,4,2,1,0],[0,4,3,1,2,3,1,0]];
   const arrange=a=>a[0]>a[1]?a.map(descending):a.slice();
   const phrases=patterns.map(arrange);
   const weight=a=>a.reduce((s,i)=>s+need(i),0);
   const ranked=shuffle(phrases).sort((a,b)=>weight(b)-weight(a));
   // Always include the characteristic ascent and descent of the key.
   const mandatory=stage===4?[phrases[2],phrases[3]]:[phrases[1],phrases[2]];
   return shuffle([...mandatory,...ranked.filter(a=>!mandatory.includes(a)).slice(0,stage===4?2:1)]);
  }
  // Keep the position within a bar even when switching to a review exercise.
  const paused=history.paused??={};
  const pending=stage=>history.session?.stage===stage||!!paused[stage];
  function start(stage){
   if(history.session?.stage===stage)return;
   if(paused[stage]){
    if(history.session)paused[history.session.stage]=history.session;
    history.session=paused[stage];delete paused[stage];return;
   }
   const lines=create(stage);
   if(!lines.length)return;
   if(history.session)paused[history.session.stage]=history.session;
   history.session={stage,lines,row:0,col:0,correct:0,assisted:false};
  }
  function target(){
   const s=history.session;
   return s?.lines[s.row]?.[s.col];
  }
  function respond(p){
   const s=history.session,i=target();
   if(i==null)return;
   const n=pitches[i],result=stats[i]??={tries:0,hits:0,debt:0};
   const first=!s.assisted;
   if(p!==n.p){
    if(first){
     result.debt=Math.min(5,result.debt+2);
     result.tries++;
    }
    s.assisted=true;
    if(p===null)return 'hint';
    if((p-n.p)%12===0)return p<n.p?'octaveUp':'octaveDown';
    if(p===theory.note(n.d,f).p)return 'local';
    if(p===theory.note(n.d,0).p&&theory.note(n.d,f).alt)return 'signature';
    return p<n.p?'higher':'lower';
   }
   if(first){
    result.tries++;result.hits++;s.correct++;
    result.debt=Math.max(0,result.debt-1);
   }
   s.assisted=false;s.col++;
   if(s.col===s.lines[s.row].length){s.col=0;s.row++}
   if(s.row<s.lines.length)return first?'hit':'fixed';
   const total=s.lines.flat().length,percent=Math.round(100*s.correct/total);
   const last={stage:s.stage,correct:s.correct,total,percent,date:Date.now(),lines:s.lines};
   if(s.stage>=0){
    const entry=levels[s.stage]??={best:0,attempts:0};
    entry.best=Math.max(entry.best,percent);entry.attempts++;
   }
   history.last=last;
   delete history.session;
   return 'complete';
  }
  return {pitches,levels,review,pending,recommended,start,respond,target,history};
 }
 return {make,profileId,order,pass};
})();
if(typeof module!=='undefined')module.exports=ReadingPlan;
