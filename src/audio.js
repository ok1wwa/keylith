// The same sample renderer is used for preview and PCM export.
const AudioEngine=(()=>{
 let ctx,gain,level=.72,voices=new Set(),cache=new Map();
 function init(){
  if(!ctx){
   ctx=new AudioContext({latencyHint:'interactive'});
   gain=ctx.createGain();gain.gain.value=level;gain.connect(ctx.destination);
  }
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});
  return ctx;
 }
 function volume(n){level=n;if(gain)gain.gain.setTargetAtTime(n,ctx.currentTime,.015)}
 const embedded=/*SAMPLES*/null;
 const sr=24000, banks=new Map();
 // Measured fundamentals of the recording. MIDI 60 is labeled C4.
 const rootHz={piano:261.3};
 function recording(mode){
  if(embedded){
   const bytes=atob(embedded[mode]);
   return Float32Array.from({length:bytes.length/2},(_,i)=>
    ((bytes.charCodeAt(2*i) | bytes.charCodeAt(2*i+1)<<8)<<16)/2147483648);
  }
  // Node tests read the canonical 44-byte-header WAV files directly.
  const bytes=require('node:fs').readFileSync(__dirname+'/samples/'+mode+'.wav');
  return Float32Array.from({length:(bytes.length-44)/2},(_,i)=>bytes.readInt16LE(44+2*i)/32768);
 }
 // Low-pass before each octave of downsampling to avoid folded harmonics.
 function halfRate(input){
  const out=new Float32Array(Math.floor(input.length/2));
  for(let k=-15;k<=15;k++){
   if(k!==0&&k%2===0)continue;
   const weight=k===0?.5:Math.sin(Math.PI*k/2)/(Math.PI*k)*(.5+.5*Math.cos(Math.PI*k/16));
   for(let j=Math.max(0,Math.ceil(-k/2));j<out.length&&2*j+k<input.length;j++)
    out[j]+=weight*input[2*j+k];
  }
  return out;
 }
 function instrument(p,mode){
  if(!banks.has(mode))banks.set(mode,[recording(mode)]);
  const bank=banks.get(mode);
  let step=440*2**((p-69)/12)/rootHz[mode],oct=0;
  while(step>1.125){
   oct++;step/=2;
   if(!bank[oct])bank[oct]=halfRate(bank[oct-1]);
  }
  const input=bank[oct];
  const a=new Float32Array(Math.min(sr*8,Math.floor((input.length-1)/step)));
  for(let j=0;j<a.length;j++){
   const x=j*step,i=Math.floor(x);
   a[j]=(input[i]+(input[i+1]-input[i])*(x-i))*Math.min(1,(a.length-j)/240);
  }
  return a;
 }
 function click(p){
  const a=new Float32Array(2160),w=2*Math.PI*440*2**((p-69)/12)/sr;
  for(let j=0;j<a.length;j++){
   const x=j*w;
   a[j]=(Math.sin(x)+.36*Math.sin(2*x)+.19*Math.sin(3*x))*Math.exp(-53*j/sr)*Math.min(1,j/10)*.46;
  }
  return a;
 }
 function sample(p,mode){
  const key=p+mode;
  if(cache.has(key))return cache.get(key);
  const a=mode==='click'?click(p):instrument(p,mode);
  if(cache.size>=128)cache.delete(cache.keys().next().value);
  const result={a,sr};cache.set(key,result);return result;
 }
 function trigger(buffer,amp,when,len,offset=0,tail=.14){
  let source=ctx.createBufferSource(),g=ctx.createGain();
  source.buffer=buffer;source.connect(g);g.connect(gain);
  g.gain.setValueAtTime(amp,when);g.gain.setValueAtTime(amp,when+len);g.gain.linearRampToValueAtTime(0,when+len+tail);
  let v={source,g};voices.add(v);source.onended=()=>{voices.delete(v);source.disconnect();g.disconnect()};
  source.start(when,offset);source.stop(when+len+tail+.01);
  return v;
 }
 function voice(p,mode,velocity,when,len){
  const s=sample(p,mode);
  if(!s.buffer){s.buffer=ctx.createBuffer(1,s.a.length,s.sr);s.buffer.copyToChannel(s.a,0)}
  return trigger(s.buffer,velocity/127,when,len);
 }
 function release(v){
  if(!v||!voices.has(v))return;
  let t=ctx.currentTime;v.g.gain.cancelScheduledValues(t);v.g.gain.setTargetAtTime(0,t,.009);v.source.stop(t+.045);
 }
 function stop(){for(let v of voices)release(v)}
 function wav(song,notes,shift,rate,mode='piano'){
  const channels=1;
  let len=Math.ceil((song.duration/rate+.2)*sr);
  if(len>sr*600||notes.length>18000)throw Error('WAV export supports up to 10 minutes and 18,000 notes.');
  let pcm=new Float32Array(len*channels);
  for(let n of notes){
   let start=Math.round(n.start/rate*sr);
   let hold=(n.end-n.start)/rate*sr,a=sample(n.p+shift,mode).a;
   let end=Math.min(len-start,a.length,Math.floor(hold+sr*.14));
   for(let j=0;j<end;j++)pcm[start+j]+=a[j]*n.v/127*Math.min(1,(hold+sr*.14-j)/(sr*.14));
  }
  const bytes=pcm.length*2;
  let raw=new ArrayBuffer(44+bytes),view=new DataView(raw),u=(i,x)=>view.setUint32(i,x,true),w=(i,x)=>view.setUint16(i,x,true);
  u(0,0x46464952);u(4,36+bytes);u(8,0x45564157);u(12,0x20746d66);u(16,16);w(20,1);w(22,channels);u(24,sr);u(28,sr*channels*2);w(32,channels*2);w(34,16);u(36,0x61746164);u(40,bytes);
  let max=.85;for(let x of pcm)max=Math.max(max,Math.abs(x));
  for(let i=0;i<pcm.length;i++)view.setInt16(44+2*i,31000*pcm[i]/max,true);
  return raw;
 }
 return {init,voice,release,stop,volume,wav,now:()=>ctx?.currentTime||0};
})();
if(typeof module!=='undefined')module.exports=AudioEngine;
