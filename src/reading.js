function readingCourse({config,names,phrase,staff,keyboard,play,stop,setKey,saveExercise}){
 const P=phrase,progress=read('reading.v1',{});
 const stages=[
  P('First three notes','Pierwsze trzy nuty'),
  P('The key signature','Znaki przy kluczu'),
  P('One octave','Cała oktawa'),
  P('Intervals','Interwały'),
  P('One measure','Jeden takt'),
  P('Sight-reading','Gra a vista')
 ];
 const review=P('Review mistakes','Powtórz błędy');
 const title=i=>i<0?review:stages[i];
 const button=(id,text,primary=false)=>'<button class="'+(primary?'primary':'outline')+'" id="'+id+'">'+text+'</button>';
 const passed=s=>s?.best>=ReadingPlan.pass;
 let plan,c,screen,storageError=false;
 const session=()=>plan.history.session;
 const current=()=>plan.pitches[plan.target()];
 function persist(){
  storageError=!store('reading.v1',progress);
  if(storageError&&$('readingWarning'))$('readingWarning').textContent=T('Progress could not be saved.');
 }
 function page(html){
  $('readingRoot').innerHTML=html+'<small id="readingWarning" role="alert">'+(storageError?T('Progress could not be saved.'):'')+'</small>';
 }
 function signature(){
  const marks=Theory.marks(c.f);
  const changes=plan.pitches.slice(0,8).filter(n=>Theory.note(n.d,c.f).alt!==n.alt);
  const base=marks.length?marks.map(d=>names(Theory.note(d,c.f))).join(' · '):T('No accidentals');
  const raised=c.form==='melodic'?P('Raised going up','Podwyższone w górę'):P('Raised','Podwyższone');
  return T('Key signatures')+'　'+base+(changes.length?'　 |　'+raised+'　'+changes.map(n=>names(n)).join(' · '):'');
 }
 function mount(){
  c=config();const id=ReadingPlan.profileId(c);
  plan=ReadingPlan.make(c,progress[id]??={});
  overview();
 }
 function overview(){
  screen='map';stop();
  const active=session()?.stage??plan.recommended();
  const count=plan.levels.filter(passed).length;
  const cards=stages.map((text,i)=>{
   const level=plan.levels[i];
   const state=passed(level)?'passed':i===active?'suggested':'';
   const label=plan.pending(i)?P('Resume','Wznów'):level?level.best+'%':i===active?P('Start here','Zacznij tutaj'):'';
   return '<button class="courseCard '+state+'" data-stage="'+i+'"><span>'+(passed(level)?'✓':i+1)+'</span><b>'+text+'</b><small>'+label+'</small></button>';
  }).join('');
  const keyProgress=ReadingPlan.order.map(f=>{
   const profile=progress[ReadingPlan.profileId({...c,f})];
   const n=profile?.levels?.filter(passed).length||0;
   return '<button data-course-key="'+f+'" class="'+(f===c.f?'active':'')+'" title="'+c.keyName(f)+' · '+n+'/6">'+
    c.keyName(f)+'<small>'+n+'/6</small></button>';
  }).join('');
  const instruction=P(
   'Read from left to right. Find the first note, then follow the steps on the staff. Play the blue note on screen or via MIDI.',
   'Czytaj od lewej do prawej. Odszukaj pierwszą nutę i śledź kolejne pozycje na pięciolinii. Graj niebieską nutę na ekranie lub przez MIDI.');
  page('<div class="courseHead"><b>'+signature()+'</b><span>'+T('Progress')+'　'+count+'/6</span></div>'+
   '<div class="paper">'+staff(c.f,c.bass,plan.pitches.slice(0,8))+'</div>'+
   '<div class="courseIntro">'+instruction+' '+P('Aim for 80% on the first try.','Cel to 80% trafień za pierwszym razem.')+'</div>'+
   '<div class="courseCards">'+cards+'</div>'+
   '<div class="lessonActions">'+button('readScale','▶ '+T('Listen'))+
   button('continueCourse',session()?P('Resume','Wznów')+' · '+title(active):title(active)+' →',true)+
   button('courseReview',review+' · '+(plan.pending(-1)?P('Resume','Wznów'):plan.review().length))+'</div>'+
   '<details class="courseMap"><summary>'+P('Your progress in other keys','Twoje wyniki w pozostałych tonacjach')+'</summary><div>'+keyProgress+'</div></details>');
  for(const el of document.querySelectorAll('[data-stage]'))el.onclick=()=>begin(+el.dataset.stage);
  for(const el of document.querySelectorAll('[data-course-key]'))el.onclick=()=>setKey(+el.dataset.courseKey);
  $('readScale').onclick=()=>play(Theory.roundTrip(c.f,c.minor,c.bass,c.form),.39);
  $('continueCourse').onclick=()=>begin(active);
  $('courseReview').disabled=!plan.review().length&&!plan.pending(-1);
  $('courseReview').onclick=()=>begin(-1);
 }
 function begin(stage){
  stop();
  if(session()?.stage!==stage)plan.start(stage);
  if(!session())return;
  screen='play';persist();
  page('<div class="courseHead"><b id="courseName"></b><span id="courseScore"></span></div>'+
    '<progress id="courseMeter"></progress><div id="courseTip"></div>'+
    '<div class="paper" id="readingStaff"></div>'+
    '<div id="readStatus" role="status"></div>'+keyboard()+
    '<div class="lessonActions">'+button('readingBack',P('Course map','Plan kursu'))+
    button('readHint',P('Hint','Podpowiedź'))+button('readReveal',T('Show answer'))+'</div>');
  for(const el of document.querySelectorAll('#readingRoot [data-key]')){
   const p=+el.dataset.key;
   el.onclick=()=>answer(p);
   if(stage===0){
    const n=plan.pitches.slice(0,3).find(n=>n.p===p);
    if(n){el.textContent=names(n,true);el.classList.add('starterKey');el.setAttribute('aria-label',el.textContent)}
   }
  }
  $('readHint').onclick=()=>assist(false);
  $('readReveal').onclick=()=>assist(true);
  $('readingBack').onclick=overview;
  question();
 }
 function location(n){
  const step=n.d-(c.bass?-10:2);
  if(step>=0&&step<=8)return (step%2?P('Space','Pole'):P('Line','Linia'))+' '+(1+Math.floor(step/2))+' '+P('from the bottom','od dołu');
  const distance=step<0?-step:step-8;
  return (distance%2?P('Space','Pole'):P('Ledger line','Linia dodana'))+' '+Math.ceil(distance/2)+' '+
   (step<0?P('below the staff','pod pięciolinią'):P('above the staff','nad pięciolinią'));
 }
 function direction(line,index){
  if(index===0)return location(line[0]);
  const diff=line[index].d-line[index-1].d;
  const interval=[P('Unison','Pryma'),P('Second','Sekunda'),P('Third','Tercja'),P('Fourth','Kwarta'),P('Fifth','Kwinta')][Math.abs(diff)];
  const steps=Math.abs(diff);
  return interval+(diff<0?' ↓':' ↑')+' · '+steps+' '+(steps===1?P('staff step','krok na pięciolinii'):P('staff steps','kroki na pięciolinii'));
 }
 function question(message=''){
  const s=session(),line=s.lines[s.row].map(i=>plan.pitches[i]);
  const done=s.row*line.length+s.col,total=s.lines.length*line.length;
  $('courseMeter').max=total;$('courseMeter').value=done;
  $('courseName').textContent=title(s.stage)+'　·　'+c.keyName(c.f);
  $('courseScore').textContent=(done+1)+' / '+total+'　·　✓ '+s.correct;
  const tip=s.stage===0?plan.pitches.slice(0,3).map(n=>names(n,true)).join(' · ')+'　 /　'+location(current()):
   s.stage===1?signature():s.stage===3?direction(line,s.col):
   s.stage>=4?P('Quarter notes in 4/4. Play at your own pace.','Ćwierćnuty w metrum 4/4. Graj we własnym tempie.'):
   P('Read the blue note. Check the clef and the signature.','Odczytaj niebieską nutę. Sprawdź klucz i znaki przykluczowe.');
  $('courseTip').textContent=tip;
  $('readingStaff').innerHTML=staff(c.f,c.bass,line,false,true,s.col);
  for(const key of document.querySelectorAll('#readingRoot .lessonKey'))key.classList.remove('marked','wrongKey');
  $('readStatus').textContent=message||P('Choose a key on the piano.','Wybierz klawisz pianina.');
  $('readStatus').className=message?'good':'';
 }
 function explain(n){
  const base=Theory.note(n.d,c.f),natural=Theory.note(n.d,0);
  let detail=location(n)+' · '+names(natural,true);
  if(base.alt)detail+=' → '+names(base,true)+' ('+P('key signature','znak przy kluczu')+')';
  if(n.alt!==base.alt)detail+=' → '+names(n,true)+' ('+P('accidental','znak przy nucie')+')';
  return detail;
 }
 function assist(show){
  const n=current();
  plan.respond(null);persist();
  $('readStatus').textContent=explain(n);
  $('readStatus').className='hint';
  if(show){
   play([n],0);
   document.querySelector('#readingRoot [data-key="'+n.p+'"]').classList.add('marked');
  }
 }
 function answer(p){
  if(screen!=='play'||!current())return;
  const n=current();
  play([{p}],0);
  const result=plan.respond(p);
  persist();
  if(result==='complete'){summary();return}
  if(result==='hit'||result==='fixed'){
   question((result==='hit'?'✓ ':'↻ ')+names(n,true));
   return;
  }
  const feedback={
   octaveUp:P('Correct name. Play in a higher octave.','Dobra nazwa. Zagraj w wyższej oktawie.'),
   octaveDown:P('Correct name. Play in a lower octave.','Dobra nazwa. Zagraj w niższej oktawie.'),
   local:P('Check the accidental beside the note.','Sprawdź znak bezpośrednio przy nucie.'),
   signature:P('Remember the key signature.','Uwzględnij znak przy kluczu.'),
   higher:T('Try higher'),lower:T('Try lower')
  };
  $('readStatus').textContent=feedback[result]+'　·　'+location(n);
  $('readStatus').className='hint';
  for(const key of document.querySelectorAll('#readingRoot .wrongKey'))key.classList.remove('wrongKey');
  document.querySelector('#readingRoot [data-key="'+p+'"]')?.classList.add('wrongKey');
 }
 function summary(){
  screen='result';
  const last=plan.history.last,reviewList=plan.review(),allPassed=plan.levels.filter(passed).length===6;
  const next=last.percent<ReadingPlan.pass&&last.stage>=0?last.stage:plan.recommended();
  const nextKey=ReadingPlan.order.find(f=>f!==c.f&&progress[ReadingPlan.profileId({...c,f})]?.levels?.filter(passed).length!==6);
  const move=allPassed&&nextKey!=null;
  const action=move?c.keyName(nextKey)+' →':next===last.stage?T('Repeat'):title(next)+' →';
  page('<div class="courseResult"><span>'+title(last.stage)+' · '+c.keyName(c.f)+'</span><b>'+last.percent+'%</b>'+
   '<p>'+T('First try')+'　'+last.correct+'/'+last.total+'</p><p>'+
   (last.percent>=ReadingPlan.pass?P('Target reached','Cel osiągnięty'):P('Try again without hints.','Spróbuj ponownie bez podpowiedzi.'))+'</p></div>'+
   (reviewList.length?'<div class="lessonInfo">'+review+'　·　'+reviewList.map(i=>names(plan.pitches[i],true)).join('　')+'</div>':'')+
   '<div class="lessonActions">'+button('readingBack',P('Course map','Plan kursu'))+
   (reviewList.length?button('reviewNow',review):'')+button('nextCourse',action,true)+'</div>'+
   (last.stage>=4?'<div class="lessonActions">'+button('hearStudy','▶ '+T('Listen'))+button('keepStudy',T('Add to library'))+'</div>':''));
  $('readingBack').onclick=overview;
  if($('reviewNow'))$('reviewNow').onclick=()=>begin(-1);
  $('nextCourse').onclick=()=>move?setKey(nextKey):begin(next);
  if(last.stage>=4){
   const notes=last.lines.flat().map(i=>plan.pitches[i]);
   $('hearStudy').onclick=()=>play(notes,.6);
   $('keepStudy').onclick=()=>saveExercise(notes,title(last.stage));
  }
 }
 return {mount,answer};
}
