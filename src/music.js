'use strict';
// Times in the score are quarter notes. The transport uses seconds at 100%.
const KSS=(()=>{
const limit=(n,a,b)=>Math.max(a,Math.min(n,b)), bad=msg=>{throw Error(msg)};
const names='C C♯ D D♯ E F F♯ G G♯ A A♯ B'.split(' ');
const name=(n,oct=true)=>names[n%12]+(oct?Math.floor(n/12)-1:'');
function normalize(s){
 if(!Array.isArray(s.notes)||!s.notes.length)bad('No playable notes.');
 if(s.notes.length>60000)bad('Maximum 60,000 notes.');
 if(s.notes.some(n=>!Number.isInteger(n.p)||n.p<0||n.p>127||!Number.isFinite(n.t)||n.t<0||!(n.d>0)||!Number.isFinite(n.d)))bad('Invalid note pitch or timing.');
 const notes=s.notes.map(n=>({p:n.p,t:n.t,d:n.d,h:n.h===0?0:n.h===1?1:+(n.p>=60),v:limit(Number(n.v)||88,1,127)})).sort((a,b)=>a.t-b.t||b.p-a.p);
 let tempos=[{t:0,b:120}];
 for(let m of (s.tempos||[]).slice().sort((x,y)=>x.t-y.t)){
   if(!Number.isFinite(m.b)||m.b<1||m.b>1500||!Number.isFinite(m.t)||m.t<0)bad('Invalid tempo.');
   if(m.t===tempos.at(-1).t)tempos.pop();tempos.push({t:m.t,b:m.b});
 }
 if(tempos.length>20000)bad('Too many tempo changes.');
 let last=tempos[0];for(let m of tempos){m.s=(last.s||0)+(m.t-last.t)*60/last.b;last=m}
 function prev(x,field){let a=0,b=tempos.length;while(b-a>1){let i=(a+b)>>1;if(tempos[i][field]<=x)a=i;else b=i}return tempos[a]}
 const sec=t=>{let m=prev(t,'t');return m.s+(t-m.t)*60/m.b};
 const beat=x=>{let m=prev(x,'s');return m.t+(x-m.s)*m.b/60};
 let end=0,lo=127,hi=0;
 for(let n of notes){n.start=sec(n.t);n.end=sec(n.t+n.d);end=Math.max(end,n.t+n.d);lo=Math.min(lo,n.p);hi=Math.max(hi,n.p)}
 if(sec(end)>10800||end>80000)bad('Song exceeds the duration limit.');
 const num=limit(Math.floor(+s.num||4),1,32),den=[1,2,4,8,16,32].includes(s.den)?s.den:4;
 return {keySignature:s.keySignature,title:String(s.title||'Untitled').slice(0,100),author:String(s.author||'Original song').slice(0,80),notes,tempos,num,den,bar:num*4/den,sec,beat,bpm:x=>prev(x,'s').b,duration:sec(end),end,lo,hi};
}
const gmNames=`Acoustic Grand Piano|Bright Acoustic Piano|Electric Grand Piano|Honky-tonk Piano|Electric Piano 1|Electric Piano 2|Harpsichord|Clavinet
Celesta|Glockenspiel|Music Box|Vibraphone|Marimba|Xylophone|Tubular Bells|Dulcimer
Drawbar Organ|Percussive Organ|Rock Organ|Church Organ|Reed Organ|Accordion|Harmonica|Tango Accordion
Acoustic Guitar (nylon)|Acoustic Guitar (steel)|Electric Guitar (jazz)|Electric Guitar (clean)|Electric Guitar (muted)|Overdriven Guitar|Distortion Guitar|Guitar Harmonics
Acoustic Bass|Electric Bass (finger)|Electric Bass (pick)|Fretless Bass|Slap Bass 1|Slap Bass 2|Synth Bass 1|Synth Bass 2
Violin|Viola|Cello|Contrabass|Tremolo Strings|Pizzicato Strings|Orchestral Harp|Timpani
String Ensemble 1|String Ensemble 2|Synth Strings 1|Synth Strings 2|Choir Aahs|Voice Oohs|Synth Voice|Orchestra Hit
Trumpet|Trombone|Tuba|Muted Trumpet|French Horn|Brass Section|Synth Brass 1|Synth Brass 2
Soprano Sax|Alto Sax|Tenor Sax|Baritone Sax|Oboe|English Horn|Bassoon|Clarinet
Piccolo|Flute|Recorder|Pan Flute|Blown Bottle|Shakuhachi|Whistle|Ocarina
Lead 1 (square)|Lead 2 (sawtooth)|Lead 3 (calliope)|Lead 4 (chiff)|Lead 5 (charang)|Lead 6 (voice)|Lead 7 (fifths)|Lead 8 (bass + lead)
Pad 1 (new age)|Pad 2 (warm)|Pad 3 (polysynth)|Pad 4 (choir)|Pad 5 (bowed)|Pad 6 (metallic)|Pad 7 (halo)|Pad 8 (sweep)
FX 1 (rain)|FX 2 (soundtrack)|FX 3 (crystal)|FX 4 (atmosphere)|FX 5 (brightness)|FX 6 (goblins)|FX 7 (echoes)|FX 8 (sci-fi)
Sitar|Banjo|Shamisen|Koto|Kalimba|Bag Pipe|Fiddle|Shanai
Tinkle Bell|Agogo|Steel Drums|Woodblock|Taiko Drum|Melodic Tom|Synth Drum|Reverse Cymbal
Guitar Fret Noise|Breath Noise|Seashore|Bird Tweet|Telephone Ring|Helicopter|Applause|Gunshot`.split(/[|\r\n]+/);

// Key signature is a signed count of fifths and a major/minor flag.
function shiftKey(key,steps){
 if(steps%12===0)return key;
 let fifths=((key.fifths+steps*7)%12+12)%12;
 if(fifths>6||fifths===6&&key.fifths<0)fifths-=12;
 return {...key,fifths};
}
function midi(buf,edit=null){
 let v=new DataView(buf),i=0,stop=v.byteLength;
 const u=()=>i<stop?v.getUint8(i++):bad('Incomplete MIDI file.'),u16=()=>u()*256+u(),u32=()=>u16()*65536+u16(),text=n=>String.fromCharCode(...Array.from({length:n},u));
 function vl(){let n=0;for(let j=0;j<4;j++){let b=u();n=n*128+(b&127);if(b<128)return n}bad('Invalid MIDI timing.')}
 if(text(4)!=='MThd')bad('Missing MIDI header.');
 let size=u32(),fmt=u16(),tracks=u16(),ppq=u16();
 if(fmt>1||!ppq||ppq>=32768||size<6||tracks>1024)bad('Only MIDI types 0 and 1 with PPQ timing are supported.');
 i=8+size;
 // On save, replay the event stream with explicit status bytes and new deltas.
 // Keep conductor data, controllers, patch changes, SysEx and original PPQ.
 const bytes=new Uint8Array(buf),out=edit?new Uint8Array(buf.byteLength*2+32):null;
 let pos=i;
 if(edit)out.set(bytes.subarray(0,i));
 let notes=[],tempos=[],num,den,keySignature,parts=new Map(),programs=Array.from({length:16},()=>[]);
 for(let k=0;k<tracks;k++){
  stop=v.byteLength;if(text(4)!=='MTrk')bad('Missing MIDI track.');
  let len=u32();stop=i+len;if(stop>v.byteLength)bad('Incomplete MIDI track.');
  let last=0,tick=0,held=new Map(),cnt=0,trackName='',instrument='',previous=0;
  if(edit){out.set(bytes.subarray(i-8,i),pos);pos+=8}
  const start=pos;
  if(edit&&k===0&&edit.initialKey){
   const key=shiftKey(edit.initialKey,edit.steps);
   out.set([0,255,89,2,key.fifths,key.minor],pos);pos+=6;
  }
  function delta(){
   let n=tick-previous;previous=tick;
   if(n>0xfffffff)bad('Invalid MIDI timing.');
   let b=[n&127];while(n>>=7)b.unshift((n&127)|128);
   out.set(b,pos);pos+=b.length;
  }
  while(i<stop){
   tick+=vl();let t=tick/ppq,offset=i,c=u();
   if(c<128){if(!last)bad('Invalid MIDI status.');c=last;i--}
   if(c===255||c===240||c===247){
    let kind=c===255?u():-1,l=vl(),after=i+l;if(after>stop)bad('Invalid metadata.');
    if(kind===3||kind===4){
     const raw=bytes.subarray(i,i+Math.min(l,180));
     let label=new TextDecoder().decode(raw);
     if(label.includes('�'))label=new TextDecoder('windows-1250').decode(raw);
     label=label.replace(/[\x00-\x1f]/g,' ').trim();
     if(kind===3)trackName=label;else instrument=label;
    }
    if(edit){delta();out.set(bytes.subarray(offset,after),pos);pos+=after-offset}
    if(kind===89&&l===2&&Math.abs(v.getInt8(i))<=7&&bytes[i+1]<=1){
     const key={fifths:v.getInt8(i),minor:bytes[i+1],t};
     if(!keySignature||t<keySignature.t)keySignature=key;
     if(edit)out[pos-2]=shiftKey(key,edit.steps).fifths;
    }
    if(kind===81&&l===3)tempos.push({t,b:60000000/(u()*65536+u16())});
    if(kind===88&&l>=2&&!num){num=u();den=2**u()}
    if(c!==255)last=0;
    i=after;if(kind===47)break;continue;
   }
   if(c>=240)bad('Unsupported MIDI event.');
   last=c;let a=c>>4,ch=c&15,p=u(),vel=(a===12||a===13)?0:u(),id=k*16+ch;
   if(p>127||vel>127)bad('Invalid MIDI status.');
   if(edit){
    if(a<=10){
     if(!edit.ids.has(id))continue;
     if(ch!==9)p+=edit.steps;
     if(p<0||p>127)bad('Invalid note pitch or timing.');
    }
    delta();out[pos++]=c;out[pos++]=p;if(a!==12&&a!==13)out[pos++]=vel;
    continue;
   }
   if(a===12){
    if(programs[ch].length>=100000)bad('Too many MIDI events.');
    programs[ch].push({t,k,p,offset});
   }
   if(a!==9&&a!==8)continue;
   const key=ch*128+p;
   if(a===9&&vel){
    if(++cnt>100000)bad('Too many MIDI events.');
    if(!held.has(key))held.set(key,[]);
    held.get(key).push({p,t,v:vel,track:k,id,ch,offset});
   }else if(held.get(key)?.length){
    let n=held.get(key).pop();n.d=Math.max(1/ppq,t-n.t);notes.push(n);
    if(notes.length>60000)bad('Maximum 60,000 notes.');
    if(!parts.has(id))parts.set(id,{id,track:k,ch,trackName,instrument,programs:new Set(),count:0});
    parts.get(id).count++;
   }
  }
  if(edit)new DataView(out.buffer).setUint32(start-4,pos-start);
  i=stop;
 }
 if(edit)return out.slice(0,pos);
 for(const changes of programs)changes.sort((a,b)=>a.t-b.t||a.k-b.k);
 for(const n of notes){
  const changes=programs[n.ch];
  let lo=0,hi=changes.length;
  while(lo<hi){const j=(lo+hi)>>1;const c=changes[j];if(c.t<n.t||c.t===n.t&&c.offset<n.offset)lo=j+1;else hi=j}
  if(lo)parts.get(n.id).programs.add(gmNames[changes[lo-1].p]);
  delete n.offset;
 }
 const list=[...parts.values()].sort((a,b)=>a.id-b.id);
 return {notes,tempos,num,den,keySignature,parts:list};
}
function selectParts(data,ids,steps=0,hands=new Map()){
 const notes=[],groups=new Map();
 for(const n of data.notes){
  if(!ids.has(n.id))continue;
  const p=n.ch===9?n.p:n.p+steps;
  notes.push({...n,p});
  if(n.ch===9)continue;
  let g=groups.get(n.id)||[0,0];g[0]+=p;g[1]++;groups.set(n.id,g);
 }
 if(groups.size===2&&data.parts[0].ch!==undefined){
  let [low,high]=[...groups].sort((a,b)=>a[1][0]/a[1][1]-b[1][0]/b[1][1]);
  for(let n of notes)if(n.ch!==9)n.h=+(n.id===high[0]);
 }
 for(const n of notes)if(hands.has(n.id))n.h=hands.get(n.id);
 return normalize({...data,notes,keySignature:data.keySignature&&shiftKey(data.keySignature,steps)});
}

function toMidi(song,notes,shift=0,rate=1){
 const bytes=[],put=(...x)=>bytes.push(...x),str=s=>{for(let c of s)put(c.charCodeAt(0))},long=n=>put(n>>>24,n>>>16&255,n>>>8&255,n&255);
 const vl=n=>{let b=[n&127];while(n>>=7)b.unshift((n&127)|128);put(...b)};
 const tracks=[[],[],[]],tick=t=>Math.round(t*480);
 str('MThd');long(6);put(0,1,0,3,1,224);
 if(song.keySignature){
  const key=shiftKey(song.keySignature,shift);
  tracks[0].push([0,255,89,2,key.fifths&255,key.minor]);
 }
 tracks[0].push([0,255,88,4,song.num,Math.log2(song.den),24,8]);
 for(let m of song.tempos){let us=limit(Math.round(60000000/m.b/rate),1,16777215);tracks[0].push([tick(m.t),255,81,3,us>>>16,us>>>8&255,us&255])}
 for(const [index,label] of ['Left hand','Right hand'].entries()){
  tracks[index+1].push([0,255,3,label.length,...new TextEncoder().encode(label)]);
 }
 for(let n of notes){
  let on=tick(n.t),off=Math.max(on+1,tick(n.t+n.d)),p=n.p+shift;
  tracks[1+n.h].push([on,144+n.h,p,Math.round(n.v)],[off,128+n.h,p,0]);
 }
 for(let tr of tracks){
  str('MTrk');let pos=bytes.length;long(0);let t=0;
  for(let [at,...event] of tr.sort((a,b)=>a[0]-b[0]||(b[1]===255)-(a[1]===255)||a[1]-b[1])){vl(at-t);put(...event);t=at}
  put(0,255,47,0);let len=bytes.length-pos-4;
  for(let j=0;j<4;j++)bytes[pos+j]=(len>>>(24-j*8))&255;
 }
 return new Uint8Array(bytes);
}
return {normalize,midi,selectParts,toMidi,shiftKey,name,limit};
})();
if(typeof module!=='undefined')module.exports=KSS;
