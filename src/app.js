'use strict';
const $=id=>document.getElementById(id);
const {limit,name}=KSS, A=AudioEngine;
const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=x=>Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0');
const library=demos(), baseCount=library.length;
let favorites=new Set(),onlyStars=false,toastTimer,serial=0;
function read(key,fallback){try{return JSON.parse(localStorage.getItem('keylith.'+key)??'null')??fallback}catch{return fallback}}
function store(key,val){try{localStorage.setItem('keylith.'+key,JSON.stringify(val));return true}catch{return false}}
function notify(msg){$('toast').hidden=false;$('toast').textContent=T(msg);clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('toast').hidden=true,4600)}
function active(id,yes){$(id).classList.toggle('active',yes);$(id).setAttribute('aria-pressed',String(yes))}
function dialog(title,html){
 if(rhythm)pausePlayback();
 $('heading').textContent=T(title);$('content').innerHTML=html;I18n.bind($('content'))();if(!$('dialog').open)$('dialog').showModal();
}
const closeDialog=()=>$('dialog').close();
$('close').onclick=closeDialog;
$('dialog').onclick=e=>{if(e.target===$('dialog')&&e.target.getBoundingClientRect){let r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog()}};
I18n.use(read('language','en'));
function displayTitle(s){
 return s.id.startsWith('u')?s.title:T(s.title);
}
function authorText(s){
 if(!s.id.startsWith('u'))return T(s.author);
 if(s.author.startsWith('Import · '))return T('Import')+s.author.slice(6);
 if(s.author==='Original song')return T(s.author);
 return s.author;
}
function changeLanguage(code){
 if(code===I18n.code)return;
 I18n.use(code);
 desktop?.postMessage('language:'+I18n.code);
 if(!store('language',I18n.code))notify('Language could not be saved.');
 $('title').textContent=$('title').title=displayTitle(song);
 $('author').textContent=authorText(song);
 refreshLibrary();
 if(practice)promptNote();
}
document.querySelectorAll('[data-i]').forEach(el=>{
 el.insertAdjacentHTML('afterbegin',icon(el.dataset.i));
 if(el.title)el.setAttribute('aria-label',el.title);
});
let song,hands=[true,true],pos=0,rate=1,shift=0,metro=false,playing=false,anchor=0,startClock=0,next=0,clickBeat=0,loop=null;
let notes=[],keys=[],sustain=[],lastBpm,frame=0,lastPaint=-1;
let practice=false,step=0,expected=new Set(),errors=0,results=0,held=new Map(),octave=4;
const now=()=>playing?anchor+Math.max(0,A.now()-startClock)*rate:pos;
const lower=(t)=>{let l=0,h=notes.length;while(l<h){let i=(l+h)>>1;if(notes[i].start<t)l=i+1;else h=i}return l};
function matchesFilter(s,q){
 return (!onlyStars||favorites.has(s.id))&&[s.title,displayTitle(s),s.author,authorText(s),s.format].join(' ').toLowerCase().includes(q);
}
function refreshLibrary(){
 const q=$('search').value.toLowerCase().trim();
 $('list').replaceChildren();let count=0;
 for(let s of library){
  if(!matchesFilter(s,q))continue;
  const btn=document.createElement('button');count++;
  btn.className=s===song?'selected':'';
  const subtitle=!s.format?authorText(s):s.author.startsWith('Import · ')?T('Import')+' · '+s.format:s.format+' · '+authorText(s);
  btn.title=displayTitle(s)+' · '+subtitle;
  btn.innerHTML=artwork(s.art)+'<span class="song"><b>'+escapeText(displayTitle(s))+'</b><small>'+escapeText(subtitle)+'</small></span>'+(s===song?icon('bars'):'')+'<time>'+time(s.duration)+'</time>';
  btn.onclick=()=>choose(s);
  if(s.id.startsWith('u')){
   const row=document.createElement('div'),remove=document.createElement('button');
   row.className='library-entry';
   remove.className='remove-song';
   remove.title=T('Remove from library');
   remove.setAttribute('aria-label',I18n.code==='en'?'Remove '+s.title+(s.format?' ('+s.format+')':'')+' from library':remove.title+' · '+s.title);
   remove.innerHTML=icon('trash');
   remove.onclick=()=>confirmRemoval(s);
   row.appendChild(btn);row.appendChild(remove);$('list').appendChild(row);
  }else $('list').appendChild(btn);
 }
 if(!count){
  const empty=T('No favorites yet. Select the star next to a song to add it.');
  const noMatch=T('No matching songs.');
  $('list').innerHTML='<p>'+(onlyStars&&!q?empty:noMatch)+'</p>';
 }
 $('count').textContent=count;active('star',favorites.has(song.id));active('favorites',onlyStars);
}
function packed(s){
 return {title:s.title,author:s.author,format:s.format,keySignature:s.keySignature,tempos:s.tempos.map(m=>({t:m.t,b:m.b})),num:s.num,den:s.den,id:s.id,art:s.art,notes:s.notes.map(n=>[n.p,n.t,n.d,n.h,n.v])}}
function saveLibrary(message){if(!store('songs',library.filter(s=>s.id.startsWith('u')).map(packed)))notify(message||'Local storage is full. New songs are available for this session only. Keep the original files.')}
function restore(){
 try{
  favorites=new Set(read('stars',[]));
  for(let stored of read('songs',[])){
   let s=KSS.normalize({...stored,notes:stored.notes.map(([p,t,d,h,v])=>({p,t,d,h,v}))});
   if(!/^u\d+$/.test(stored.id))continue;
   s.format=typeof stored.format==='string'?stored.format:'';
   s.id=stored.id;s.art=Math.abs(Math.floor(stored.art)||0)%6;library.push(s);
  }
 }catch{notify('Some library items could not be loaded.')}
}
function add(s){
 s.id='u'+Date.now()+String(++serial);s.art=(library.length+2)%6;library.splice(baseCount,0,s);
}
function choose(s){
 pausePlayback();endPractice();song=s;pos=0;rate=1;shift=0;loop=null;hands=[true,true];
 $('title').textContent=displayTitle(s);$('author').textContent=authorText(s);$('title').title=displayTitle(s);
 $('cover').innerHTML=artwork(s.art);
 $('meter').textContent=s.num+'/'+s.den;
 $('timeline').setAttribute('aria-valuemax',s.duration);
 document.body.classList.remove('shown');
 refreshLibrary();rebuild();refreshControls();
}
function rebuild(){
 notes=song.notes.filter(n=>hands[n.h]);sustain=[];let max=0;
 for(let n of notes){max=Math.max(max,n.end);sustain.push(max)}
 const limits={49:[36,84],61:[24,84],88:[21,108]}[$('range').value];
 const outside=limits&&notes.some(n=>n.p+shift<limits[0]||n.p+shift>limits[1]);
 $('warning').textContent=(outside?T('Some notes are out of range'):'');
 $('warning').hidden=!$('warning').textContent;
 for(let i=0;i<2;i++){
  const el=$(i?'right':'left');el.setAttribute('aria-pressed',String(hands[i]));
  el.disabled=!song.notes.some(n=>n.h===i);
  if(el.disabled)el.setAttribute('aria-pressed','false');
 }
 paint();
}
function paint(){
 if(!song)return;
 let current=limit(now(),0,song.duration),beat=song.beat(current),bpm=Math.round(song.bpm(current)*rate*10)/10;
 if(bpm!==lastBpm){$('bpm').textContent=bpm+' BPM';lastBpm=bpm}
 let l=lower(Math.max(0,song.sec(Math.max(0,beat-6))-.001)),end=lower(song.sec(beat+35));
 while(l>0&&sustain[l-1]>current)l--;
 let visible=notes.slice(l,end);
 keys=Views.piano($('scene'),{song,beat,visible,shift,...display,fullscreen,range:$('range').value,names:$('names').checked,held:new Set([...held.values()].map(x=>x.p))});
 Views.timeline($('timeline'),current/song.duration,loop?.map(x=>x/song.duration));
 $('timeline').setAttribute('aria-valuenow',current.toFixed(2));$('elapsed').textContent=time(current/rate);
 $('total').textContent=time(song.duration/rate);
}
function refreshControls(){
 $('play').innerHTML=icon(playing?'pause':'play');$('speedVal').textContent=Math.round(rate*100)+'%';
 active('practice',practice);active('loop',!!loop);active('metro',rhythm?rhythm.config.pulse:metro);
}
function pausePlayback(complete=false){
 pos=song?limit(now(),0,song.duration):0;playing=false;cancelAnimationFrame(frame);
 if(rhythm)finishRhythm(complete===true);
 if(!practice)$('waitMsg').hidden=true;
 A.stop();held.clear();refreshControls();paint();
}
function playNote(n,when,from,until){
 const length=(Math.min(n.end,until)-from)/rate;
 A.voice(n.p+shift,'piano',n.v,when,length);
}
function beginAt(x,delay=0){
 pos=anchor=x;startClock=A.now()+delay;next=lower(x-.00001);
 clickBeat=Math.ceil(song.beat(x)*song.den/4-.00001);
 if(rhythm)return;
 for(let i=next-1;i>=0&&sustain[i]>x;i--){
  let n=notes[i];if(n.end>x)playNote(n,startClock,x,loop?.[1]??song.duration);
 }
}
function tick(){
 if(!playing)return;
 if(rhythm&&rhythmTick())return;
 const remaining=startClock-A.now();
 if(remaining>0){
  $('waitMsg').hidden=false;$('waitMsg').textContent=Math.ceil(remaining/countStep);
  frame=requestAnimationFrame(tick);return;
 }
 $('waitMsg').hidden=true;
 let t=now(),until=loop?loop[1]:song.duration;
 if(!rhythm&&t>=until){
  if(loop){
   A.stop();
   if(increment&&rate<1){rate=Math.min(1,+(rate+increment/100).toFixed(2));refreshControls()}
   beginAt(loop[0]);t=now();
  }
  else{pausePlayback();pos=song.duration;paint();return}
 }
 let through=Math.min(t+.105*rate,until);
 if(rhythm?rhythm.config.pulse:metro){
  while(song.sec(clickBeat*4/song.den)<through){
   let x=song.sec(clickBeat*4/song.den);
   if(x>=t-.05*rate)metronomeClick(clickBeat,A.now()+Math.max(0,x-t)/rate);
   clickBeat++;
  }
 }
 while(!rhythm&&next<notes.length&&notes[next].start<through){
  let n=notes[next++];if(n.end<=t)continue;
  let when=startClock+(n.start-anchor)/rate;
  playNote(n,Math.max(when,A.now()),Math.max(n.start,t),until);
 }
 if(A.now()-lastPaint>=1/62||lastPaint<0){paint();lastPaint=A.now()}
 frame=requestAnimationFrame(tick);
}
function start(withCount=false){
 if(playing)return;
 endPractice();
 try{A.init()}catch{notify('Audio could not start.');return}
 if(loop&&(pos<loop[0]||pos>=loop[1]-.001))pos=loop[0];
 if(pos>=song.duration-.001)pos=0;
 const beats=(rhythm||withCount&&countIn)?song.num:0;
 countStep=60/song.bpm(pos)*4/song.den/rate;
 playing=true;beginAt(pos,beats*countStep);
 for(let i=0;i<beats;i++)metronomeClick(i,startClock-(beats-i)*countStep);
 tick();refreshControls();
}
function toggle(){if(playing)pausePlayback();else start(true)}
function seek(x){
 let run=playing&&!rhythm;if(practice)saveAttempt(false);pausePlayback();pos=limit(x,0,song.duration);
 if(loop&&(pos<loop[0]||pos>=loop[1]))loop=null;
 if(practice)resetPractice();else if(run&&pos<song.duration)start();
 refreshControls();paint();
}
function change(fn){
 const run=playing&&!rhythm;if(practice)saveAttempt(false);pausePlayback();fn();rebuild();if(practice)resetPractice();if(run)start();refreshControls();
}
function jump(dir){
 const b=song.beat(now())/song.bar;
 seek(song.sec(Math.max(0,(dir<0?Math.ceil(b-.02)-1:Math.floor(b+.001)+1)*song.bar)));
}
$('play').onclick=toggle;$('home').onclick=()=>seek(loop?.[0]||0);
$('end').onclick=()=>{let run=playing&&!rhythm;choose(library[(library.indexOf(song)+1)%library.length]);if(run)start()};
$('back').onclick=()=>jump(-1);$('forward').onclick=()=>jump(1);
function metronomeClick(index,when){
 const accent=index%song.num===0;
 A.voice(accent?96:89,'click',accent?120:100,when,.09);
}
$('metro').onclick=()=>{
 if(rhythm){rhythm.config.pulse=!rhythm.config.pulse;active('metro',rhythm.config.pulse);return}
 if(!metro){
  try{A.init()}catch{notify('Audio could not start.');return}
 }
 change(()=>metro=!metro);
 if(metro&&!playing)metronomeClick(0,A.now());
 if(metro&&!+$('volume').value)notify('Audio is muted. Turn up the volume to hear the metronome.');
};
// Small windows use a temporary drawer, independent of the desktop preference.
document.body.classList.toggle('collapsed',read('collapsed',false));
const compact=window.matchMedia?.('(max-width:960px)');
compact?.addEventListener('change',()=>document.body.classList.remove('shown'));
function setLibrary(open){
 if(compact?.matches){
  document.body.classList.toggle('shown',open);
 }else{
  document.body.classList.toggle('collapsed',!open);
  store('collapsed',!open);
 }
 $(open?'collapse':'panel').focus();
}
$('panel').onclick=()=>setLibrary(!document.body.classList.contains('shown'));
$('collapse').onclick=()=>setLibrary(false);
$('search').oninput=refreshLibrary;$('favorites').onclick=()=>{onlyStars=!onlyStars;refreshLibrary()};
$('star').onclick=()=>{if(favorites.has(song.id))favorites.delete(song.id);else favorites.add(song.id);store('stars',[...favorites]);refreshLibrary()};
for(let h=0;h<2;h++)$(h?'right':'left').onclick=()=>{
 if(hands[h]&&!song.notes.some(n=>n.h!==h&&hands[n.h])){notify('Keep at least one part enabled.');return}
 change(()=>hands[h]=!hands[h]);
};

$('full').onclick=()=>{document.body.classList.remove('shown');let focus=document.body.classList.toggle('focus');$('full').innerHTML=icon(focus?'shrink':'collapse');paint()};
function resetFilter(){onlyStars=false;$('search').value=''}


let previous=72;
$('volume').oninput=()=>{let n=+$('volume').value;A.volume(n/100);$('speaker').innerHTML=icon(n?'volume':'mute');if(n)previous=n};
$('speaker').onclick=()=>{$('volume').value=+$('volume').value?0:previous;$('volume').oninput()};
function scrub(e){let rect=$('timeline').getBoundingClientRect();seek((e.clientX-rect.left)/rect.width*song.duration)}
let resumeAfterScrub=false;
$('timeline').onpointerdown=e=>{resumeAfterScrub=playing&&!rhythm;if(playing)pausePlayback();$('timeline').setPointerCapture(e.pointerId);scrub(e)};
$('timeline').onlostpointercapture=()=>{if(resumeAfterScrub&&pos<song.duration)start();resumeAfterScrub=false};
$('timeline').onpointermove=e=>{if($('timeline').hasPointerCapture(e.pointerId))scrub(e)};
$('speed').onclick=()=>{
 dialog('Playback speed','<div class="row"><span>Speed</span><b id="pct"></b></div><input id="tempo" type="range" min="25" max="200" step="5" aria-label="Playback speed"><div class="row">'+[50,75,100,125,150].map(n=>'<button class="outline" data-rate="'+n+'">'+n+'%</button>').join('')+'</div>');
 let el=$('tempo');el.value=Math.round(rate*100);$('pct').textContent=el.value+'%';
 el.oninput=()=>{$('pct').textContent=el.value+'%'};
 el.onchange=()=>{el.oninput();change(()=>rate=el.value/100)};
 document.querySelectorAll('[data-rate]').forEach(b=>b.onclick=()=>{el.value=b.dataset.rate;el.onchange();closeDialog()});
};
$('loop').onclick=()=>{
 let max=Math.ceil(song.end/song.bar),first=Math.min(max,1+Math.floor(song.beat(loop?.[0]??now())/song.bar+.00001));
 let last=loop?Math.ceil(song.beat(loop[1])/song.bar-.00001):Math.min(max,first+3);
 dialog('A–B loop','<p>Select the first and last measures.</p><p>'+T('measures')+' · '+max+'</p><div class="row"><label>From <input type="number" id="from" min="1" max="'+max+'" value="'+first+'"></label><label>To <input type="number" id="to" min="1" max="'+max+'" value="'+last+'"></label></div><div class="row"><label for="increment">Speed increase per loop (up to 100%)</label><select id="increment"><option value="0">0%</option><option value="2">+2%</option><option value="5">+5%</option><option value="10">+10%</option></select></div><p id="err"></p><div class="row"><button id="unloop" class="outline">Disable loop</button><button id="setLoop" class="primary">Set loop</button></div>');
 $('increment').value=increment;
 $('unloop').onclick=()=>{loop=null;refreshControls();paint();closeDialog()};
 $('setLoop').onclick=()=>{let a=+$('from').value,b=+$('to').value;if(!(Number.isInteger(a)&&Number.isInteger(b)&&a>=1&&b>=a&&b<=max)){$('err').textContent=T('Check the measure range.');return}
 increment=+$('increment').value;loop=[song.sec((a-1)*song.bar),Math.min(song.duration,song.sec(b*song.bar))];closeDialog();seek(loop[0])};
};
function endPractice(complete=false){
 if(practice)saveAttempt(complete);
 practice=false;expected.clear();$('waitMsg').hidden=true;active('practice',false);
}
function nextGroup(){
 if(step>=notes.length||loop&&notes[step].start>=loop[1]-.000001){
  if(!results&&!errors){endPractice();notify('No playable notes.');return}
  notify(T('Practice complete')+' · ✓ '+results+' × '+errors);endPractice(true);
  pos=loop?.[0]||0;paint();return;
 }
 pos=notes[step].start;expected.clear();
 while(step<notes.length&&(!loop||notes[step].start<loop[1])&&Math.abs(notes[step].start-pos)<.012)expected.add(notes[step++].p+shift);
 promptNote();paint();
}
function songName(p){
 if(!song.keySignature)return name(p);
 return Theory.label(Theory.spell(p,KSS.shiftKey(song.keySignature,shift).fifths,song.keySignature.lessonForm),'en',true);
}
function promptNote(wrong){
 $('waitMsg').hidden=false;
 $('waitMsg').textContent=(wrong?T('Try again')+' · ':T('Play')+' ')+[...expected].map(songName).join(' + ')+'   |   ✓ '+results+'   × '+errors;
}
function resetPractice(){
 if(pos>=song.duration-.001)pos=0;
 let i=lower(pos-.001);step=i===notes.length||loop&&notes[i].start>=loop[1]?lower(loop?.[0]||0):i;
 attemptStart=pos;practiceFaults.clear();results=errors=0;nextGroup();
}
$('practice').onclick=()=>{pausePlayback();if(practice)endPractice();else{practice=true;resetPractice()}refreshControls()};
function press(id,p,v=95){
 if($('dialog').open){if($('learnBody')&&id.startsWith('m'))Learn.answer(p);return}
 if(held.has(id)||p<0||p>127)return;
 if(rhythm)rhythm.judge.hit(p,A.now()-startClock);
 A.init();let voice=A.voice(p,'piano',v,A.now(),5.8);held.set(id,{p,voice});
 if(practice){
  if(expected.delete(p)){results++;if(!expected.size)nextGroup();else promptNote()}
  else{
   const bar=barNumber(pos);
   practiceFaults.set(bar,(practiceFaults.get(bar)||0)+1);
   errors++;promptNote(true);
  }
 }
 paint();
}
function release(id){let note=held.get(id);if(note){A.release(note.voice);held.delete(id);paint()}}
$('scene').onpointerdown=e=>{
 const rect=$('scene').getBoundingClientRect(),x=e.clientX-rect.left,y=e.clientY-rect.top;
 let k=keys.slice().reverse().find(k=>x>=k.x&&x<=k.x+k.width&&y>=k.y&&y<=k.y+k.height);
 if(k){$('scene').setPointerCapture(e.pointerId);press('p'+e.pointerId,k.p)}
};
$('scene').onlostpointercapture=e=>release('p'+e.pointerId);
const keyMap='awsedftgyhujkolp;';
document.addEventListener('keydown',e=>{
 if(e.key==='F11'){e.preventDefault();if(!e.repeat)$('screen').click();return}
 if(e.key==='Escape'&&rhythm&&!$('dialog').open){pausePlayback();return}
 if(e.key==='Escape'&&fullscreen&&!$('dialog').open){$('screen').click();return}
 if(e.key==='Escape'&&!$('dialog').open&&document.body.classList.contains('shown')){
  setLibrary(false);return;
 }
 if(e.ctrlKey||e.altKey||e.metaKey||e.repeat||$('dialog').open||e.target.matches('input:not([type=checkbox],[type=range]),select,textarea'))return;
 let key=e.key.toLowerCase(),i=keyMap.indexOf(key);
 if(e.target.matches('input[type=range]')&&key.startsWith('arrow'))return;
 if(i>=0&&key.length===1){e.preventDefault();press('k'+key,12*(octave+1)+i);return}
 let fn={r:trainer,' ':toggle,arrowleft:()=>jump(-1),arrowright:()=>jump(1),home:()=>$('home').click(),m:()=>$('metro').click(),f2:()=>$('full').click(),escape:()=>{if(practice)endPractice();else if(document.body.classList.contains('focus'))$('full').click()},z:()=>moveOct(-1),x:()=>moveOct(1)}[key];
 if(fn){e.preventDefault();fn()}
});
function moveOct(d){octave=limit(octave+d,0,8);notify(T('Computer keyboard')+' · A = C'+octave)}
document.addEventListener('keyup',e=>release('k'+e.key.toLowerCase()));
window.addEventListener('pagehide',()=>{if(rhythm)pausePlayback();if(practice)saveAttempt(false)});
window.addEventListener('blur',()=>{for(let k of [...held.keys()])release(k)});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pausePlayback()});
let midiAccess=null,device=null;
function connect(port){
 if(device)device.onmidimessage=null;
 for(let k of [...held.keys()])if(k.startsWith('m'))release(k);
 device=port;$('port').textContent=port?.name||'MIDI';$('midi').classList.toggle('connected',!!device);
 if(port)port.onmidimessage=e=>{let [cmd,p,v]=e.data,ch=cmd&15,id='m'+ch+'-'+p;
  if((cmd>>4)===9&&v)press(id,p,v);else if([8,9].includes(cmd>>4))release(id)};
}
function pickDevice(devices){
  dialog('MIDI input','<p>'+(devices.length?'Select a keyboard to play or practice.':'No inputs found. Connect a USB MIDI instrument and reopen this window.')+'</p>'+devices.map((d,i)=>'<button class="outline" id="dev'+i+'">'+escapeText(d.name)+'</button>').join('')+'<button id="disconnect" class="outline">Disconnect MIDI</button>');
  devices.forEach((d,i)=>$('dev'+i).onclick=()=>{if(desktop)desktop.postMessage('midi:'+i);connect(d);closeDialog()});$('disconnect').onclick=()=>{if(desktop)desktop.postMessage('midi:-1');connect(null);closeDialog()};
}
$('midi').onclick=async()=>{
 if(desktop){A.init();desktop.postMessage('midi-list');return}
 if(!navigator.requestMIDIAccess){notify('Web MIDI unavailable. Check MIDI permissions or try Edge or Chrome.');return}
 try{
  A.init();midiAccess=midiAccess||await navigator.requestMIDIAccess({sysex:false});
  midiAccess.onstatechange=()=>{if(device?.state==='disconnected')connect(null)};
  let devices=[...midiAccess.inputs.values()];
  pickDevice(devices);
 }catch{notify('MIDI access denied. Check your permissions.')}
};
function transposeControls(){
 return '<div class="row"><label for="midiKey">Source key</label><select id="midiKey"><option value="">Unspecified</option></select></div>'+
  '<div class="row"><label for="midiShift">Transpose in semitones</label><select id="midiShift"></select></div>';
}
function bindTranspose(source,steps,refresh,locked=false){
 const key=$('midiKey'),step=$('midiShift');
 const keyName=key=>(key.minor?'A♭m E♭m B♭m Fm Cm Gm Dm Am Em Bm F♯m C♯m G♯m D♯m A♯m':
  'C♭ G♭ D♭ A♭ E♭ B♭ F C G D A E B F♯ C♯').split(' ')[key.fifths+7];
 const keys=Array.from({length:30},(_,i)=>({minor:+(i>=15),fifths:i%15-7}));
 keys.forEach((k,i)=>key.add(new Option(keyName(k),String(i))));
 key.disabled=locked;
 if(source)key.value=String(source.fifths+7+15*source.minor);
 const sourceKey=()=>key.value===''?null:keys[+key.value];
 function updateKeys(steps){
  const k=sourceKey();
  step.replaceChildren();
  for(let n=-12;n<=12;n++){
   const label=(n>0?'+':'')+n+(k?'  →  '+keyName(KSS.shiftKey(k,n)):'');
   step.add(new Option(label,String(n)));
  }
  step.value=String(steps);refresh();
 }
 key.onchange=()=>updateKeys(+step.value);step.onchange=refresh;
 updateKeys(steps);
}
function initialKey(){
 const k=$('midiKey').value;
 return k===''?null:{fifths:k%15-7,minor:+(k>=15)};
}
function playClip(clip,stop){
   const ctx=A.init(),origin=ctx.currentTime+.06-clip.notes[0].start;
   let next=0;
   function schedule(){
    const now=ctx.currentTime-origin;
    while(next<clip.notes.length&&clip.notes[next].start<now+.18){
     const n=clip.notes[next++],start=Math.max(now,n.start);
     if(n.end>start)A.voice(n.p,'piano',n.v,origin+start,n.end-start);
    }
    if(now>clip.duration+.15)stop();
   }
   schedule();return setInterval(schedule,45);
}
function editParts(data,file,buffer){

 if(!data.parts.length)throw Error('No playable notes.');
 data.title=file.replace(/\.[^.]*$/,'');data.author='Import · MIDI';
 const source=data.keySignature;
 const rows=data.parts.map(part=>{
  const drums=part.ch===9;
  const labels=[...new Set([part.trackName,part.instrument,...part.programs].filter(Boolean))];
  if(drums)labels.unshift(T('Drums'));
  const text=escapeText(labels.join(' · ')||T('Instrument unspecified'));
  return '<div class="midiRow"><label><input type="checkbox" value="'+part.id+'" '+(drums?'':'checked')+'>'+
   '<span translate="no"><b>'+text+'</b><small>#'+(part.track+1)+' · '+(T('Channel')+' '+(part.ch+1))+' · '+I18n.count('notes',part.count)+'</small></span></label>'+
   '<select aria-label="Hand"><option value="">Auto</option><option value="0">Left hand</option><option value="1">Right hand</option></select><button class="outline" aria-label="Solo '+text+'">▶ Solo</button></div>';
 }).join('');
 dialog('MIDI tracks','<p class="recording-name">'+escapeText(file)+'</p>'+
  '<div class="row"><label><input type="checkbox" id="midiAll"> '+T('All tracks')+'</label><span id="partCount"></span></div>'+
  '<div id="midiParts">'+rows+'</div>'+
  (data.parts.some(p=>p.ch===9)?'<small>Drums keep their MIDI numbers. Conversion uses them as notes.</small>':'')+
  transposeControls()+'<div class="row"><button id="midiHear" class="outline"></button><span id="midiInfo" role="status"></span></div>'+
  '<div class="row"><button class="outline" id="midiSave">Save MIDI copy</button><button class="primary" id="midiConvert">Add to library</button></div>');
 const all=$('midiAll'),checks=[...$('midiParts').querySelectorAll('input')],solo=[...$('midiParts').querySelectorAll('button')];
 const assignments=[...$('midiParts').querySelectorAll('select')];
 const step=$('midiShift'),hear=$('midiHear'),info=$('midiInfo'),save=$('midiSave'),convert=$('midiConvert');
 let result,ids,timer,activeButton,committed=null;
 function stop(){
  clearInterval(timer);
  if(activeButton){A.stop();activeButton.classList.remove('active');activeButton.textContent='▶ Solo';activeButton=null}
  hear.textContent='▶ '+T('Preview')+' · '+T('Piano');
 }
 function refresh(){
  stop();
  ids=new Set(checks.filter(c=>c.checked).map(c=>+c.value));
  all.checked=ids.size===checks.length;all.indeterminate=ids.size>0&&!all.checked;
  $('partCount').textContent=ids.size+' / '+checks.length;
  const steps=+step.value;
  result=null;
  info.textContent=T('Select at least one track.');
  if(ids.size){
   try{
    const assigned=new Map();
    assignments.forEach((s,i)=>{if(s.value!=='')assigned.set(+checks[i].value,+s.value)});
    result=KSS.selectParts({...data,keySignature:initialKey()},ids,steps,assigned);
    info.textContent=I18n.count('notes',result.notes.length)+' · '+time(result.duration);
   }catch(e){info.textContent=e.message==='Invalid note pitch or timing.'?T('Outside MIDI range'):I18n.error(e)}
  }
  save.disabled=hear.disabled=convert.disabled=!result;
 }
 function preview(btn,id){
  const wasPlaying=activeButton===btn;
  refresh();
  if(wasPlaying)return;
  try{
   const clip=btn===hear?result:KSS.selectParts(data,new Set([id]),+step.value);
   timer=playClip(clip,stop);
   activeButton=btn;btn.classList.add('active');btn.textContent='■ '+T('Stop preview');
  }catch(e){stop();info.textContent=e.message==='Invalid note pitch or timing.'?T('Outside MIDI range'):I18n.error(e)}
 }
 checks.forEach((c,i)=>{assignments[i].onchange=c.onchange=refresh;solo[i].onclick=()=>preview(solo[i],+c.value)});
 all.onchange=()=>{for(const c of checks)c.checked=all.checked;refresh()};
 hear.onclick=()=>preview(hear);
 save.onclick=()=>{
  stop();
  try{
   const output=KSS.midi(buffer,{ids,steps:+step.value,initialKey:source?null:initialKey()});
   download(output,'mid','audio/midi',data.title+' - MIDI');
  }catch(e){info.textContent=I18n.error(e)}
 };
 convert.onclick=()=>{committed=result;closeDialog()};
 bindTranspose(source,0,refresh,!!source);
 return new Promise(resolve=>{
  function closed(){
   // A previous dialog can still have a close event queued when this one opens.
   if($('dialog').open&&$('midiConvert')===convert)return;
   $('dialog').removeEventListener('close',closed);
   stop();resolve(committed);
  }
  $('dialog').addEventListener('close',closed);
 });
}

let busy=false;
async function importFiles(files){
 if(busy||!files.length)return;
 pausePlayback();endPractice();busy=true;
 let imported=[],failures=[];
 try{
  for(let f of Array.from(files).slice(0,12)){
   try{
    if(!/\.midi?$/i.test(f.name))throw Error('Choose a supported file type.');
    if(f.size>16000000)throw Error('File size limit is 16 MB.');
    const buffer=await f.arrayBuffer();
    let track=await editParts(KSS.midi(buffer),f.name,buffer);
    if(!track)continue;
    track.format='MIDI';
    add(track);imported.push(track);
   }catch(e){failures.push(f.name+' — '+I18n.error(e,'Could not open file'))}
  }
  if(files.length>12)failures.push(T('Open up to 12 scores at once.'));
  if(imported.length){resetFilter();choose(imported[0]);saveLibrary();$('list').querySelector('.selected')?.scrollIntoView({block:'nearest'})}
  if(failures.length)dialog('Import report','<p>'+T('Songs added')+' · '+imported.length+'</p>'+failures.map(s=>'<p style="overflow-wrap:anywhere">'+escapeText(s)+'</p>').join(''));
 }finally{busy=false;$('file').value=''}
}
const desktop=window.chrome?.webview;
const openButton=$('import');
const browserTypes=[['MIDI',['.mid','.midi']]];
const extensions=browserTypes.flatMap(([,ext])=>ext);
$('file').accept=extensions.join(',');
if(desktop){
 desktop.postMessage('language:'+I18n.code);
 desktop.addEventListener('message',async({data})=>{

  if(data?.midiPorts){pickDevice(data.midiPorts.map(name=>({name})));return}
  if(data?.midi!=null){
   const msg=data.midi;
   device?.onmidimessage?.({data:[msg&255,(msg>>8)&127,(msg>>16)&127]});return;
  }
  if(data==='midi-error'){connect(null);notify('MIDI access denied. Check your permissions.');return}
  if(typeof data?.fullscreen==='boolean'){setScreen(data.fullscreen);return}
  if(data!=='picker-closed'&&!data?.files)return;
  try{
   if(data.files){
    const files=[];
    for(const entry of data.files){
     const response=await fetch(entry.url);
     if(!response.ok)throw Error('Could not read '+entry.name);
     const mime='audio/midi';
     files.push(new File([await response.blob()],entry.name,{type:mime}));
    }
    await importFiles(files);
   }
  }catch(e){notify(I18n.error(e,'Could not open file'))}
  finally{
   if(data.files)desktop.postMessage('files-read');
   openButton.disabled=false;$('openLabel').textContent=T('Open MIDI');
  }
 });
}
openButton.onclick=async()=>{
 if(busy||openButton.disabled)return;
 if(desktop){openButton.disabled=true;desktop.postMessage('open-file');return}
 if(!window.showOpenFilePicker){$('file').click();return}
 try{
  const types=browserTypes.map(([description,ext])=>({
   description:T(description),accept:{'application/octet-stream':ext}
  }));
  const handles=await window.showOpenFilePicker({types,multiple:true,excludeAcceptAllOption:true});
  await importFiles(await Promise.all(handles.map(h=>h.getFile())));
 }catch(e){
  if(e.name==='AbortError')return;
  if(e.name==='SecurityError'||e.name==='TypeError')$('file').click();
  else notify(I18n.error(e,'Could not open file'));
 }
};
$('file').onchange=e=>importFiles(Array.from(e.target.files));
document.addEventListener('dragover',e=>{e.preventDefault();$('drop').hidden=false});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)$('drop').hidden=true});
document.addEventListener('drop',e=>{e.preventDefault();$('drop').hidden=true;if(!$('dialog').open&&!openButton.disabled)importFiles(Array.from(e.dataTransfer.files))});
function download(data,ext,mime,title=song.title){
 let url=URL.createObjectURL(new Blob([data],{type:mime})),el=document.createElement('a');
 el.href=url;el.download=title.replace(/[^\p{L}\p{N} _-]/gu,'_')+'.'+ext;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),20000);
}
$('export').onclick=()=>{
 pausePlayback();endPractice();
 const sound=T('Piano')+' · '+T('mono');
 dialog('Export song','<p>'+T('Active parts')+' · '+T('Transpose in semitones')+' '+shift+' · '+T('Speed')+' '+Math.round(rate*100)+'%</p>'+
  '<button class="option outline" id="midOut">MIDI <small>Separate tracks for each hand</small></button>'+
  '<button class="option outline" id="wavOut">WAV <small>'+sound+', 24 kHz, '+T('16-bit')+'</small></button>'+
  '<p id="err"></p>');
 $('midOut').onclick=()=>{download(KSS.toMidi(song,notes,shift,rate),'mid','audio/midi');closeDialog()};
 $('wavOut').onclick=()=>{try{download(A.wav(song,notes,shift,rate),'wav','audio/wav');closeDialog()}catch(e){$('err').textContent=I18n.error(e,'Export failed.')}};
};
$('settings').onclick=()=>{
 const choices=Object.entries(I18n.languages).map(([code,label])=>'<option lang="'+code+'" value="'+code+'">'+label+'</option>').join('');
 dialog('Settings','<div class="row"><label for="language">Language</label><select id="language" translate="no">'+choices+'</select></div><div class="row"><label for="shift">Transpose in semitones</label><select id="shift">'+Array.from({length:25},(_,i)=>i-12).filter(n=>song.lo+n>=0&&song.hi+n<=127).map(n=>'<option value="'+n+'">'+(n>0?'+':'')+n+'</option>').join('')+'</select></div><div class="row"><label for="octave">Computer keyboard A key</label><select id="octave">'+Array.from({length:9},(_,i)=>i).map(i=>'<option value="'+i+'">C'+i+'</option>').join('')+'</select></div>'+appearanceOptions()+'<p><b>Details</b><br>'+I18n.count('notes',song.notes.length)+' · '+I18n.count('measures',Math.ceil(song.end/song.bar))+' · '+I18n.count('tempo events',song.tempos.length)+'<br>'+T('Original range')+' · '+name(song.lo)+' – '+name(song.hi)+'</p>'+(song.id.startsWith('u')?'<button class="outline" id="remove">Remove song from library…</button>':'')+'<button class="primary" id="apply">Apply</button>');
 $('language').value=I18n.code;$('shift').value=shift;$('octave').value=octave;
 $('apply').onclick=()=>{changeLanguage($('language').value);applyOptions();
  if(shift!==+$('shift').value||octave!==+$('octave').value)
   change(()=>{shift=+$('shift').value;octave=+$('octave').value});
  else rebuild();
  closeDialog()};
 if($('remove'))$('remove').onclick=()=>confirmRemoval(song);
};
function confirmRemoval(target){
 if(!target.id.startsWith('u'))return;
 const label=target.title+(target.format?' · '+target.format:'');
 dialog('Remove song?','<p><b translate="no">'+escapeText(label)+'</b></p><p>The original file stays on disk.</p><div class="row"><button id="cancelRemoval" class="outline">Cancel</button><button id="confirm">Remove from library</button></div>');
 $('cancelRemoval').onclick=closeDialog;
 $('confirm').onclick=()=>{
  const index=library.indexOf(target);
  closeDialog();
  if(index<0)return;
  library.splice(index,1);
  favorites.delete(target.id);
  store('stars',[...favorites]);

  if(song===target){
   const q=$('search').value.toLowerCase().trim();
   const next=library.slice(index).concat(library.slice(0,index)).find(s=>matchesFilter(s,q));
   if(!next)resetFilter();
   choose(next||library[0]);
  }else refreshLibrary();
  delete attempts[target.id];store('progress',attempts);
  saveLibrary('Could not save this change. The song may return after restarting Keylith.');
 };
}

$('help').onclick=()=>{
  const section=(title,body)=>'<p><b>'+T(title)+'</b><br>'+body+'</p>';
  dialog('Keylith',section('Open MIDI','MID · MIDI · 16 MB')+section('Full screen','F11 · Esc')+
   section('Rhythm training','R · '+T('Play after the count-in. The music keeps moving.')+' '+T('Review difficult measures')+' → '+T('Progress'))+
   section('Practice',T('C Major Scale')+' · '+T('Select Practice and play the highlighted notes. You can play chord notes one at a time.'))+
   section('Computer keyboard','A S D F G H J K → C D E F G A B C<br>W E T Y U → '+T('Black keys')+'<br>Z / X → '+T('Octave down / up'))+
   section('Library',T('Use the trash icon to remove a song. The original file stays on disk.'))+
   section('Help and shortcuts',T('Space')+' · '+T('Play or pause')+'<br>← → · '+T('measures')+' · Home · '+T('Go to start')+'<br>M · '+T('Metronome')+' · F2 · '+T('Focus mode')+' · Esc · '+T('Close')));
};
const resize=new ResizeObserver(()=>paint());
resize.observe($('scene'));
resize.observe($('timeline'));



