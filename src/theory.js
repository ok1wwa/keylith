// Written pitches retain their letter and octave even at B sharp and C flat.
// A diatonic step of 0 means written middle C, with 7 steps per octave.
const Theory=(()=>{
 const mod=(n,d)=>(n%d+d)%d;
 const naturals=[0,2,4,5,7,9,11];
 const sharps=[10,7,11,8,5,9,6],flats=[6,9,5,8,4,7,3];
 const signatures=[0,1,2,3,4,5,6,7,-1,-2,-3,-4,-5,-6,-7];
 function marks(f,bass=false){
  return (f<0?flats:sharps).slice(0,Math.abs(f)).map(d=>d-(bass?14:0));
 }
 function note(d,f){
  const letter=mod(d,7),oct=4+Math.floor(d/7);
  const alt=marks(f).some(x=>mod(x,7)===letter)?Math.sign(f):0;
  return {d,letter,oct,alt,p:12*(oct+1)+naturals[letter]+alt};
 }
 function label(n,system='en',octave=false){
  const {letter,alt,oct}=n;
  const stem=system==='sol'?['Do','Re','Mi','Fa','Sol','La','Si'][letter]:'CDEFGAB'[letter];
  const pl=[['Ces','Des','Es','Fes','Ges','As','B'],[...'CDEFGAH'],['Cis','Dis','Eis','Fis','Gis','Ais','His'],['Cisis','Disis','Eisis','Fisis','Gisis','Aisis','Hisis']];
  const text=system==='pl'?pl[alt+1][letter]:stem+['♭','','♯','♯♯'][alt+1];
  return text+(octave?oct:'');
 }
 // Keep the key signature unchanged. Raised degrees are local accidentals.
 function tone(d,f,start,form,down){
  const n=note(d,f),degree=mod(d-start,7)+1;
  const raise=form==='harmonic'?degree===7:form==='melodic'&&!down&&degree>=6;
  return raise?{...n,p:n.p+1,alt:n.alt+1}:n;
 }
 // Index by scale degree even when using the descending pitch collection.
 function scale(f,minor,bass=false,form='natural',down=false){
  const low=bass?-13:-1;
  const start=low+mod(4*f+(minor?5:0)-low,7);
  return Array.from({length:8},(_,i)=>tone(start+i,f,start,minor?form:'natural',down));
 }
 function run(f,minor,bass,form,down=false){
  const notes=scale(f,minor,bass,form,down);
  return down?notes.reverse():notes;
 }
 function roundTrip(f,minor,bass,form){
  return [...run(f,minor,bass,form),...run(f,minor,bass,form,true).slice(1)];
 }
 const quality={'4,8':['+','Augmented'],'4,7':['','Major'],'3,7':['m','Minor'],'3,6':['°','Diminished'],
  '3,7,11':['m(maj7)','Minor major seventh'],'4,8,11':['maj7(♯5)','Augmented major seventh'],
  '3,6,9':['°7','Diminished seventh'],'4,7,11':['maj7','Major seventh'],'3,7,10':['m7','Minor seventh'],
  '4,7,10':['7','Dominant seventh'],'3,6,10':['ø7','Half-diminished seventh']};
 function chord(f,minor,bass,i,count=3,inversion=0,form='natural',down=false){
  const start=scale(f,minor,bass)[0].d;
  const member=d=>tone(d,f,start,minor?form:'natural',down);
  const root=member(start+i);
  const stack=Array.from({length:count},(_,j)=>member(root.d+2*j));
  const intervals=stack.slice(1).map(n=>n.p-root.p);
  const [suffix,kind]=quality[intervals.join(',')];
  let roman=['I','II','III','IV','V','VI','VII'][i];
  if(intervals[0]===3)roman=roman.toLowerCase();
  if(intervals[1]===8)roman+='+';
  if(intervals[1]===6)roman+=intervals[2]===10?'ø':'°';
  if(count===4)roman+=['⁷','⁶₅','⁴₃','⁴₂'][inversion];
  else roman+=['','⁶','⁶₄'][inversion];
  // Fit each voicing near the middle of the selected staff.
  for(let j=0;j<inversion;j++)stack.push(member(stack.shift().d+7));
  const center=bass?-6:6;
  const adjust=Math.round((center-(stack[0].d+stack.at(-1).d)/2)/7)*7;
  const notes=stack.map(n=>member(n.d+adjust));
  const symbol=label(root)+suffix+(inversion?'/'+label(notes[0]):'');
  return {notes,kind,symbol,roman,root};
 }
 // Prefer diatonic spellings before choosing an accidental for chromatic pitches.
 const cache=new Map();
 function spell(p,f,form='natural'){
  const key=f+':'+form;
  if(!cache.has(key)){
   const pitches=[];
   for(let d=-36;d<=41;d++){
    const n=note(d,f);
    if(n.p>=0&&n.p<=127)pitches[n.p]=n;
   }
   // Both the raised tones on the way up and unaltered tones on the way
   // down must survive saving a lesson and reopening it in the MIDI player.
   if(form==='harmonic'||form==='melodic'){
    const start=scale(f,true)[0].d;
    for(let d=-36;d<=41;d++){
     const n=tone(d,f,start,form,false);
     if(n.p>=0&&n.p<=127)pitches[n.p]=n;
    }
   }
   for(let midi=0;midi<128;midi++)if(!pitches[midi]){
    const pc=midi%12;
    const letter=(f<0?[0,1,1,2,2,3,4,4,5,5,6,6]:[0,0,1,1,2,3,3,4,4,5,5,6])[pc];
    const n=note((Math.floor(midi/12)-5)*7+letter,0);
    pitches[midi]={...n,alt:midi-n.p,p:midi};
   }
   cache.set(key,pitches);
  }
  return cache.get(key)[p];
 }
 return {marks,note,label,scale,run,roundTrip,chord,signatures,spell};
})();
if(typeof module!=='undefined')module.exports=Theory;
