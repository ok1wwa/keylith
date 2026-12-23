let rhythm=null,practiceFaults=new Map();
const rhythmLabels={on:'On time',early:'Early',late:'Late',missed:'Missed',extra:'Extra notes'};
const barCount=()=>Math.ceil(song.end/song.bar);
const barNumber=x=>Math.min(barCount(),Math.floor(song.beat(x)/song.bar+1e-7)+1);
const handNames=mask=>['left','right'].filter((_,h)=>mask[h]&&song.notes.some(n=>n.h===h));
const outcome=totals=>Object.values(totals).reduce((a,b)=>a+b,0);
const percent=(c,w)=>c+w?Math.round(100*c/(c+w))+'%':'—';

function trainer(){
 if(rhythm){pausePlayback();return}
 pausePlayback();endPractice();
 const startBar=barNumber(loop?.[0]??pos);
 const lastBar=loop?Math.ceil(song.beat(loop[1])/song.bar-1e-7):Math.min(barCount(),startBar+3);
 const available=handNames([true,true]);
 const field=(id,label,control)=>'<div class="row"><label for="'+id+'">'+label+'</label>'+control+'</div>';
 const selector=(id,choices)=>'<select id="'+id+'">'+choices.map(([val,label])=>'<option value="'+val+'">'+label+'</option>').join('')+'</select>';
 const parts=available.map(id=>[id,id==='left'?'Left hand':'Right hand']);
 if(parts.length===2)parts.unshift(['both','Both hands']);
 const input=(id,n)=>'<input type="number" min="1" max="'+barCount()+'" id="'+id+'" value="'+n+'">';
 dialog('Rhythm training',
  '<p translate="no">'+escapeText(displayTitle(song))+' · '+Math.round(rate*100)+'%</p>'+
  '<p>Play after the count-in. The music keeps moving.</p>'+
  '<div class="row"><label>From '+input('startBar',startBar)+'</label><label>To '+input('lastBar',lastBar)+'</label></div>'+
  field('student','You play',selector('student',parts))+
  field('accompany','Accompany with the other hand','<input id="accompany" type="checkbox">')+
  field('tolerance','Timing tolerance',selector('tolerance',[60,100,160].map(n=>[n,'± '+n+' ms'])))+
  field('pulse','Metronome','<input type="checkbox" id="pulse">')+
  '<p id="err" role="alert"></p><button class="primary" id="beginTraining">Start training</button>');
 const student=$('student');
 student.value=handNames(hands).length===2?'both':handNames(hands)[0];
 $('accompany').checked=read('accompany',true);
 student.onchange=()=>{$('accompany').closest('.row').hidden=student.value==='both'||available.length<2};
 student.onchange();
 $('pulse').checked=read('pulse',true);
 $('tolerance').value=read('tolerance',100);
 $('beginTraining').onclick=()=>{
  const first=+$('startBar').value,last=+$('lastBar').value;
  if(!Number.isInteger(first)||!Number.isInteger(last)||first<1||first>last||last>barCount()){
   $('err').textContent=T('Check the measure range.');return;
  }
  const mask=['left','right'].map(id=>student.value==='both'||student.value===id);
  const backing=$('accompany').checked,pulse=$('pulse').checked,tolerance=+$('tolerance').value;
  store('accompany',backing);store('pulse',pulse);store('tolerance',tolerance);
  launchRhythm({first,last,hands:mask,backing,pulse,tolerance:tolerance/1000,rate,shift});
 };
}
$('trainer').onclick=trainer;

function launchRhythm(config){
 const from=song.sec((config.first-1)*song.bar),to=Math.min(song.duration,song.sec(config.last*song.bar));
 const judge=rhythmJudge(song,{...config,from,to});
 if(!judge.count){
  if($('dialog').open&&$('err'))$('err').textContent=T('No playable notes.');
  else {closeDialog();notify('No playable notes.')}
  return;
 }
 try{A.init()}catch{closeDialog();notify('Audio could not start.');return}
 closeDialog();pausePlayback();endPractice();
 const previous={hands,loop,rate,shift};
 hands=config.hands;loop=[from,to];rate=config.rate;shift=config.shift;pos=from;
 rhythm={judge,config,previous,from,to,index:0};
 rebuild();active('trainer',true);
 $('feedback').hidden=false;
 start(true);
}

// During a timed pass, only the complementary part is scheduled by the player.
// The learner's part still drives the visible notes and the expected pitches.
function rhythmTick(){
 const session=rhythm,{judge,config,from,to}=session;
 const elapsed=A.now()-startClock;
 judge.advance(elapsed);
 if(elapsed>=judge.duration){
  pausePlayback(true);pos=to;paint();
  showReport(session);return true;
 }
 while(session.index<judge.backing.length){
  const n=judge.backing[session.index],onset=Math.max(from,n.start);
  const when=startClock+(onset-from)/rate;
  if(when>A.now()+.105)break;
  session.index++;
  const actual=Math.max(onset,from+elapsed*rate);
  if(actual<Math.min(n.end,to))playNote(n,Math.max(when,A.now()),actual,to);
 }
 const {totals,last}=judge;
 const recent=last&&elapsed-last.at<.85;
 const delta=recent&&last.offset!=null?' '+(last.offset>0?'+':'')+last.offset+' ms':'';
 const label=recent?T(rhythmLabels[last.kind])+delta:T('Rhythm training');
 const info=label+'　✓ '+totals.on+'　× '+(outcome(totals)-totals.on);
 if($('feedback').textContent!==info){
  $('feedback').textContent=info;
  $('feedback').dataset.state=recent?last.kind:'';
 }
 if(elapsed>=(to-from)/rate){paint();frame=requestAnimationFrame(tick);return true}
 return false;
}

function finishRhythm(complete){
 const {judge,config,previous,from,to}=rhythm;
 const {totals}=judge;
 if(outcome(totals)){
  remember({date:Date.now(),correct:totals.on,wrong:outcome(totals)-totals.on,
   complete,start:from,end:Math.min(pos,to),parts:handNames(hands),timing:totals,
   faults:difficultBars(judge.faults),config});
 }
 rhythm=null;
 active('trainer',false);$('feedback').hidden=true;
 hands=previous.hands;loop=previous.loop;rate=previous.rate;shift=previous.shift;
 rebuild();
}
function reviewButtons(faults){
 if(!faults?.length)return '';
 return '<div class="review"><b>Review difficult measures</b><div>'+faults.map(([bar,count])=>
  '<button class="outline" data-bar="'+bar+'">'+T('Measure')+' '+bar+' <small>× '+count+'</small></button>').join('')+'</div></div>';
}
function bindReview(entry,root=document){
 root.querySelectorAll('[data-bar]').forEach(button=>button.onclick=()=>{
  const bar=+button.dataset.bar;
  if(entry.timing){
   launchRhythm({...entry.config,first:bar,last:bar});
  }else{
   closeDialog();pausePlayback();endPractice();
   hands=['left','right'].map(id=>entry.parts.includes(id));
   shift=entry.shift??0;
   loop=[song.sec((bar-1)*song.bar),Math.min(song.duration,song.sec(bar*song.bar))];
   pos=loop[0];rebuild();$('practice').click();
  }
 });
}
function showReport({judge,config}){
 const {totals}=judge;
 const score=percent(totals.on,outcome(totals)-totals.on);
 const next=config.last+1;
 dialog('Rhythm training',
  '<div class="summary"><b>'+score+'</b> · '+T('On time')+'　'+Math.round(config.rate*100)+'% · ±'+Math.round(config.tolerance*1000)+' ms</div>'+
  '<div class="breakdown">'+Object.entries(totals).map(([key,n])=>'<div class="row"><span>'+T(rhythmLabels[key])+'</span><b>'+n+'</b></div>').join('')+'</div>'+
  reviewButtons(difficultBars(judge.faults))+
  '<div class="row"><button id="retry" class="primary">Repeat</button>'+
  (next<=barCount()?'<button id="nextPhrase" class="outline">Next section</button>':'')+'</div>');
 bindReview({config,timing:totals});
 $('retry').onclick=()=>launchRhythm(config);
 if($('nextPhrase'))$('nextPhrase').onclick=()=>launchRhythm({...config,first:next,last:Math.min(barCount(),next+config.last-config.first)});
}
