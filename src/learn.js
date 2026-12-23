// Lessons use written letter positions; MIDI numbers are only used for sounding keys.
const Learn=(()=>{
 const {scale,label,chord,marks,note,signatures}=Theory;
 const modes=['Scales','Chords','Read notes','Key signatures','Compare minor','Ear training','Reading course'];
 let course;
 const preferences=read('lessons',{});
 let f=preferences.f??0,minor=!!preferences.minor,bass=!!preferences.bass;
 let form=preferences.form||'natural',down=false;
 let naming=preferences.naming||'en',mode=0,degree=0,size=3,inversion=0;
 let current=[],queue=[],solved=false,mistake=false,score=0,serial=0;
 const pl=()=>I18n.code==='pl';
 const phrase=(en,polish)=>pl()?polish:en;
 const names=(n,oct=false)=>label(n,naming,oct);
 const minors=minorLessons({key:()=>f,register:()=>bass,names,play,phrase,
  openScale:value=>{minor=true;form=value;down=false;mode=0;redraw()}
 });
 const keyName=(f,m)=>{
  const root=names(scale(f,m)[0]);
  return pl()?(m?root.toLowerCase()+'-moll':root+'-dur'):root+' '+T(m?'minor':'major');
 };
 const keyCount=n=>n===0?'0':Math.abs(n)+(n>0?'♯':'♭');
 const button=(id,text,hot=false)=>'<button type="button" class="outline'+(hot?' active':'')+'" id="'+id+'">'+text+'</button>';
 function select(id,title,items,chosen){
  return '<label>'+title+'<select id="'+id+'">'+items.map(([v,t])=>'<option value="'+v+'" '+(String(chosen)===String(v)?'selected':'')+'>'+t+'</option>').join('')+'</select></label>';
 }
 function guide(){
  const intro=phrase(
   'Notes rise one step at a time from line to space. The treble clef curls around G4 on the second line from the bottom. The two bass clef dots surround F3 on the fourth. Middle C (C4) is one ledger line below the treble staff or above the bass staff.',
   'Czytaj od dołu. Każde przejście z linii na pole i z pola na linię to kolejna nazwa dźwięku. Klucz wiolinowy oplata drugą linię (G4), a kropki klucza basowego otaczają czwartą (F3). Środkowe C (C4) leży na pierwszej linii dodanej pod pięciolinią wiolinową lub nad basową.');
  const signs=phrase(
   'A sharp (♯) raises a note one semitone. A flat (♭) lowers it one semitone. A natural (♮) cancels an alteration. Key signatures apply to all octaves. Relative major and minor keys share a signature but have different tonics.',
   'Krzyżyk ♯ podwyższa o półton, bemol ♭ obniża o półton, a kasownik ♮ usuwa zmianę. Znaki przy kluczu obowiązują we wszystkich oktawach. Tonacje równoległe mają te same znaki, ale inny dźwięk centralny, czyli tonikę.');
  const chords=phrase(
   'Build a triad by taking alternate scale notes (1, 3, 5). A seventh chord adds 7. Roman numerals show the scale degree of the root. Uppercase means major, lowercase means minor, ° means diminished, ø means half-diminished and + means augmented. An inversion changes which chord member is lowest.',
   'Aby zbudować trójdźwięk, weź co drugi dźwięk gamy (1, 3, 5). Akord septymowy dodaje jeszcze 7. Cyfry rzymskie wskazują stopień gamy, na którym powstał akord. Wielka litera oznacza trójdźwięk durowy, mała molowy, ° zmniejszony, ø półzmniejszony, a + zwiększony. W przewrocie zmienia się najniższy składnik akordu.');
  const spelling=phrase(
   'Note names can change without moving to another piano key. English B = Polish H, B♭ = Polish B. Fixed Do starts on C. Chord symbols always use English letters. Harmonic minor raises VII both ways. Classical melodic minor raises VI and VII going up only. A double sharp raises a natural pitch by two semitones.',
   'Jeden klawisz może mieć kilka nazw. Angielskie B to polskie H, a B♭ to polskie B. W solmizacji stałej Do oznacza C. Symbole akordów zawsze mają zapis angielski. W moll harmonicznej podwyższamy VII stopień w obie strony. W klasycznej moll melodycznej podwyższamy VI i VII tylko w górę. Podwójny krzyżyk podwyższa dźwięk naturalny o dwa półtony.');
  return '<details class="guide"><summary>'+T('How to read music')+'</summary><p>'+intro+'</p><p>'+signs+'</p><p>'+chords+'</p><p>'+spelling+'</p><small>Open Music Theory · Key signatures, Scales, Triads and seventh chords　/　ZPE · Elementy muzyki</small></details>';
 }
 function staff(key,isBass,notes=[],stack=false,hide=false,focus=-1){
  const training=focus>=0,measured=training&&notes.length>=4;
  const small=!notes.length,w=small?154:650,h=small?92:125,cy=small?46:57;
  const middle=isBass?-6:6,y=d=>cy-(d-middle)*5;
  const glyph=(x,y,char)=>'<text class="musicGlyph" x="'+x+'" y="'+y+'">'+char+'</text>';
  const line=(x,y,end)=>'<path d="M'+x+' '+y+'H'+end+'" stroke="currentColor" stroke-width="1"/>';
  let ink='';
  for(let i=-2;i<=2;i++)ink+=line(2,cy+i*10,w-2);
  ink+=glyph(7,cy+(isBass?-10:10),isBass?'\ue062':'\ue050');
  marks(key,isBass).forEach((d,i)=>ink+=glyph(42+14*i,y(d),key>0?'\ue262':'\ue260'));
  const meter=49+14*Math.abs(key);
  const first=meter+59,spacing=(620-first)/(notes.length===8?7:3);
  if(measured){
   ink+=glyph(meter,cy-10,'\ue084')+glyph(meter,cy+10,'\ue084');
   const bar=x=>'<path d="M'+x+' '+(cy-20)+'v40" stroke="currentColor"/>';
   if(notes.length===8)ink+=bar(first+3.5*spacing);
   ink+=bar(w-3);
  }
  const ledgers=new Set();
  let column=0;
  notes.forEach((n,i)=>{
   const second=stack&&i>0&&n.d-notes[i-1].d===1;
   const x=training?
    (notes.length===1?365:notes.length===2?285+i*145:first+spacing*i):
    stack||notes.length===1?w/2+40+(second?17:0):158+i*64;
   const side=Math.sign(n.d-middle);
   for(let j=6;j<=Math.abs(n.d-middle);j+=2){
    const l=line(x-6,y(middle+side*j),x+23);
    if(!ledgers.has(l)){ink+=l;ledgers.add(l)}
   }
   const changed=n.alt!==note(n.d,key).alt;
   if(changed){
    const symbol=['\ue260','\ue261','\ue262','\ue263'][n.alt+1];
    // Separate accidentals for adjacent notes in an inverted seventh chord.
    const left=stack?w/2+40-22-column++*17:x-19;
    ink+='<g class="alteration">'+glyph(left,y(n.d),symbol)+'</g>';
   }
   const state=!training?'':i===focus?'readingNow':i<focus?'readingDone':'';
   const stemUp=n.d<middle;
   const stem=measured?'<path d="M'+(x+(stemUp?11.2:.6))+' '+y(n.d)+'v'+(stemUp?-33:33)+'" stroke="currentColor" stroke-width="1.2"/>':'';
   const dot=i===focus?'<circle cx="'+(x+7)+'" cy="114" r="3.5"/>':'';
   ink+='<g class="'+state+'" data-sound="'+n.p+'">'+stem+dot+glyph(x,y(n.d),measured?'\ue0a4':'\ue0a2')+
    (stack||hide?'':'<text x="'+(x+8)+'" y="115" text-anchor="middle" class="pitchLabel">'+names(n,true)+'</text>')+'</g>';
  });
  return '<svg class="lessonStaff" role="img" aria-label="'+T(isBass?'Bass clef':'Treble clef')+' · '+keyCount(key)+'" viewBox="0 0 '+w+' '+h+'">'+ink+'</svg>';
 }
 function atlas(){
  const cards=signatures.map(k=>'<div class="sigCard"><div><b>'+keyCount(k)+'</b>'+
   [0,1].map(m=>'<button data-sign="'+k+'" data-minor="'+m+'">'+keyName(k,!!m)+'</button>').join('')+'</div><div>'+
   staff(k,false)+staff(k,true)+'</div></div>').join('');
  return '<p>'+phrase('Treble on the left, bass on the right. Pick a key to explore its scale.','Po lewej klucz wiolinowy, po prawej basowy. Wybierz tonację, aby zobaczyć jej gamę.')+'</p><div class="signatures">'+cards+'</div>';
 }
 function keyboard(){
  const first=bass?36:55,last=bass?64:86;
  const white=[0,2,4,5,7,9,11],whiteCount=Array.from({length:last-first+1},(_,i)=>i+first).filter(p=>white.includes(p%12)).length;
  let index=0,html='';
  for(let p=first;p<=last;p++){
   const black=!white.includes(p%12),selected=current.find(n=>n.p===p);
   const text=mode!==2&&selected?names(selected):p%12===0?(naming==='sol'?'Do':'C')+(p/12-1):'';
   html+='<button class="lessonKey '+(black?'ebony ':'')+(selected&&mode!==2?'marked':'')+'" data-key="'+p+'" aria-label="MIDI '+p+'" style="left:'+((index-(black?.31:0))*100/whiteCount)+'%;width:'+((black?.62:1)*100/whiteCount)+'%">'+text+'</button>';
   if(!black)index++;
  }
  return '<div class="lessonKeys">'+html+'</div>';
 }
 function lesson(){
  const tones=Theory.run(f,minor,bass,form,down);
  const related=keyName(f,!minor);
  let caption=T('Relative key')+' · '+related+'　 /　'+T('Key signatures')+' · '+keyCount(f);
  if(minor&&mode!==2)caption+='　 /　'+minors.hint(form,down);
  let controls='',info='';
  if(mode===0){
   current=tones;
   info=phrase('Play the scale from left to right. The first and last notes have the same name, one octave apart.','Zagraj gamę od lewej do prawej. Pierwsza i ostatnia nuta mają tę samą nazwę i dzieli je oktawa.');
   if(minor&&form==='melodic')info=phrase(
    'Classical melodic minor raises VI and VII going up. Going down it uses natural minor.',
    'W klasycznej moll melodycznej podwyższamy VI i VII w górę. W dół gramy moll naturalną.');
  }else if(mode===1){
   const chords=tones.slice(0,7).map((_,i)=>chord(f,minor,bass,i,size,inversion,form,down)),c=chords[degree];
   current=c.notes;
   controls='<div class="lessonRow">'+
    select('chordSize',T('Chords'),[[3,T('Triads')],[4,T('Seventh chords')]],size)+
    select('voicing',T('Inversion'),['Root position','First inversion','Second inversion','Third inversion'].slice(0,size).map((s,i)=>[i,T(s)]),inversion)+'</div>'+
    '<div class="degrees">'+chords.map((item,i)=>'<button data-degree="'+i+'" class="outline'+(i===degree?' active':'')+'"><small>'+item.roman+'</small>'+item.symbol+'</button>').join('')+'</div>';
   info='<b>'+c.symbol+' · '+T(c.kind)+'</b>　'+current.map(n=>names(n,true)).join('　')+'　·　'+phrase('Symbols use English letters. After / comes the bass note.','Symbole są angielskie. Po / podano najniższy dźwięk.');
  }else{
   if(!queue.length)resetQuiz();
   current=[tones[queue[0]]];
   caption=phrase('Find the written note on the keyboard or play it via MIDI.','Wskaż zapisaną nutę na klawiaturze lub zagraj ją przez MIDI.')+'　'+(9-queue.length)+'/8　✓ '+score;
   info='<span id="quizResult" role="status">'+T(bass?'Bass clef':'Treble clef')+' · '+keyName(f,minor)+'</span>';
  }
  if(naming==='pl')caption+='　·　PL H = EN B　/　PL B = EN B♭';
  const direction=mode===0||minor&&form==='melodic';
  const switcher=direction?'<div class="directions">'+button('goingUp','↑ '+T('Ascending'),!down)+button('goingDown','↓ '+T('Descending'),down)+'</div>':'';
  return '<div class="lessonSummary"><div class="lessonMeta">'+caption+'</div>'+switcher+'</div>'+controls+
   '<div class="paper">'+staff(f,bass,current,mode===1,mode===2)+'</div>'+
   '<div class="lessonInfo">'+info+'</div>'+keyboard()+
   '<div class="lessonActions">'+button('listen','▶　'+T('Listen'))+
   (mode===1?button('broken',T('Arpeggio')):'')+
   (mode!==2?button('saveLesson',T('Add to library')):'')+
   (mode===2?button('reveal',T('Show answer'))+button('advance',T('Next')):'')+'</div>';
 }
 function saveLesson(){
  const tones=mode===0?Theory.roundTrip(f,minor,bass,form):current;
  const h=bass?0:1;
  const events=tones.map((n,t)=>({p:n.p,t,d:.94,h}));
  if(mode===1){
   for(const n of tones)events.push({p:n.p,t:4,d:3.85,h});
  }else events.at(-1).d=1.95;
  const title=keyName(f,minor)+(minor?' · '+minors.title(form):'')+(minor&&form==='melodic'&&mode===1?(down?' ↓':' ↑'):'')+' · '+(mode===0?T('Scales'):chord(f,minor,bass,degree,size,inversion,form,down).symbol);
  keepStudy(title,events);
 }
 function saveReading(tones,label){
  const title=keyName(f,minor)+(minor?' · '+minors.title(form):'')+' · '+label;
  keepStudy(title,tones.map((n,t)=>({p:n.p,t,d:.94,h:bass?0:1})));
 }
 function keepStudy(title,events){
  const study=KSS.normalize({title,author:'Keylith',notes:events,keySignature:{fifths:f,minor:+minor,lessonForm:minor?form:'natural'},tempos:[{t:0,b:60}]});
  study.format='MIDI';
  stop();closeDialog();add(study);resetFilter();choose(study);saveLibrary();
  $('list').querySelector('.selected')?.scrollIntoView({block:'nearest'});
 }
 function resetQuiz(){
  queue=Array.from({length:8},(_,i)=>i);score=0;mistake=solved=false;
  for(let i=7;i>0;i--){const j=Math.floor(Math.random()*(i+1));[queue[i],queue[j]]=[queue[j],queue[i]]}
 }
 function stop(){serial++;A.stop()}
 function glow(p,on){
  document.querySelectorAll('#learnBody [data-key="'+p+'"],#learnBody .paper:not(#readingStaff) [data-sound="'+p+'"]').forEach(el=>el.classList.toggle('lit',on));
 }
 function play(notes,step){
  stop();
  if(!notes.length)return;
  const id=serial,origin=A.init().currentTime+.03;
  document.querySelectorAll('#learnBody .lit').forEach(el=>el.classList.remove('lit'));
  notes.forEach((group,i)=>{
   for(const n of Array.isArray(group)?group:[group]){
   A.voice(n.p,'piano',83,origin+i*step,step||.95);
   setTimeout(()=>{if(serial===id)glow(n.p,true)},i*step*1000+30);
   setTimeout(()=>{if(serial===id)glow(n.p,false)},(i*step+(step||.95))*1000+30);
   }
  });
 }
 function answer(p){
  if(mode===6){course.answer(p);return}
  if(mode>=3)return;
  if(mode!==2||solved){play([{p}],0);return}
  const target=current[0];
  const reveal=p==null;
  if(!reveal)play([{p}],0);
  if(!reveal&&p!==target.p){
   mistake=true;
   $('quizResult').textContent=p<target.p?T('Try higher'):T('Try lower');
   return;
  }
  if(!mistake&&!reveal)score++;
  solved=true;
  const key=document.querySelector('#learnBody [data-key="'+target.p+'"]');
  key.classList.add('marked');
  $('quizResult').textContent=(reveal?'': '✓ ')+names(target,true)+'　·　'+T('First try')+' '+score+'/'+(9-queue.length);
  $('advance').disabled=false;$('reveal').disabled=true;
  if(reveal)play(current,0);
 }
 function redraw(){
  stop();
  store('lessons',{f,minor,bass,naming,form});
  const formOptions=[[0,T('Major')],...minors.forms.map((value,i)=>[i+1,minors.title(value)])];
  const keys=signatures.map(k=>[k,keyName(k,minor)+'　'+keyCount(k)]);
  $('learnBody').innerHTML='<div class="lessonNav">'+modes.map((text,i)=>button('lesson'+i,T(text),mode===i)).join('')+'</div>'+
   '<div class="lessonRow">'+(mode===3?'':(mode===4||mode===5?'':select('lessonMode',T('Mode'),formOptions,minor?1+minors.forms.indexOf(form):0))+
   select('lessonKey',T('Key'),keys,f)+select('lessonClef',T('Clef'),[[0,T('Treble clef')],[1,T('Bass clef')]],+bass))+
   select('naming',T('Note names'),[['en','English · B'],['pl','Polski · H'],['sol','Do Re Mi']],naming)+'</div>'+
   (mode===3?atlas():mode===4?minors.compare():mode===5?minors.ear():mode===6?'<div id="readingRoot"></div>':lesson())+guide();
  modes.forEach((_,i)=>$('lesson'+i).onclick=()=>{mode=i;if(mode===4||mode===5)minor=true;resetQuiz();redraw()});
  $('naming').onchange=e=>{naming=e.target.value;resetQuiz();redraw()};
  if(mode===3){
   document.querySelectorAll('[data-sign]').forEach(el=>el.onclick=()=>{
    f=+el.dataset.sign;minor=!!+el.dataset.minor;form='natural';down=false;mode=0;degree=0;redraw();$('dialog').scrollTop=0;
   });
   return;
  }
  if($('lessonMode'))$('lessonMode').onchange=e=>{
   const value=+e.target.value;minor=value>0;
   form=minors.forms[value-1]||'natural';down=false;degree=0;resetQuiz();redraw();
  };
  $('lessonKey').onchange=e=>{f=+e.target.value;resetQuiz();redraw()};
  $('lessonClef').onchange=e=>{bass=!!+e.target.value;resetQuiz();redraw()};
  if(mode===6){
   current=[];
   course=readingCourse({config:()=>({f,minor,form,bass,keyName:key=>keyName(key,minor)}),
    names,phrase,staff,keyboard,play,stop,setKey:key=>{f=key;redraw()},saveExercise:saveReading});
   course.mount();return;
  }
  if(mode===4){minors.bindCompare();return}
  if(mode===5){minors.bindEar();return}
  if($('goingUp')){
   $('goingUp').onclick=()=>{down=false;resetQuiz();redraw()};
   $('goingDown').onclick=()=>{down=true;resetQuiz();redraw()};
  }
  if(mode!==2)$('saveLesson').onclick=saveLesson;
  $('listen').onclick=()=>play(current,mode===0?.52:0);
  document.querySelectorAll('#learnBody [data-key]').forEach(el=>el.onclick=()=>answer(+el.dataset.key));
  if(mode===1){
   $('chordSize').onchange=e=>{size=+e.target.value;inversion=0;redraw()};
   $('voicing').onchange=e=>{inversion=+e.target.value;redraw()};
   document.querySelectorAll('[data-degree]').forEach(el=>el.onclick=()=>{degree=+el.dataset.degree;redraw();play(current,0)});
   $('broken').onclick=()=>play(current,.4);
  }
  if(mode===2){
   $('advance').disabled=true;
   if(queue.length===1)$('advance').textContent=T('Repeat');
   $('reveal').onclick=()=>answer(null);
   $('advance').onclick=()=>{queue.shift();solved=mistake=false;redraw()};
  }
 }
 $('learn').onclick=()=>{
  pausePlayback();endPractice();down=false;mode=0;degree=inversion=0;size=3;
  dialog('Learn','<section translate="no" id="learnBody"></section>');
  redraw();$('dialog').scrollTop=0;
 };
 $('dialog').addEventListener('close',()=>{if(!$('dialog').open&&$('learnBody'))stop()});
 return {answer};
})();
