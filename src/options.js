let fullscreen=false,increment=0,countStep=0,attemptStart=0;
const display={colors:['#327df8','#2cdec8'],span:8,dark:false,score:false,fit169:true,...read('display',{})};
let countIn=read('countIn',false);
$('range').value=read('range','88');
$('names').checked=read('names',true);
$('names').onchange=()=>{store('names',$('names').checked);paint()};
$('range').onchange=()=>{store('range',$('range').value);rebuild()};
function fitScreen(){
 document.body.classList.toggle('fit169',fullscreen&&display.fit169);
}
function showDisplay(){
 fitScreen();
 active('roll',!display.score);active('score',display.score);
 document.body.style.setProperty('--left',display.colors[0]);
 document.body.style.setProperty('--right',display.colors[1]);
 paint();
}
showDisplay();
for(const id of ['roll','score'])$(id).onclick=()=>{
 display.score=id==='score';store('display',display);showDisplay();
};
function setScreen(on){
 fullscreen=on;
 fitScreen();
 active('screen',on);
 $('screen').innerHTML=icon(on?'shrink':'expand');
 paint();
}
$('screen').onclick=async()=>{
 if(!fullscreen&&document.body.classList.contains('focus'))$('full').click();
 if(desktop){desktop.postMessage('fullscreen');return}
 try{
  if(document.fullscreenElement)await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
 }catch{notify('Operation failed.')}
};
document.addEventListener('fullscreenchange',()=>setScreen(!!document.fullscreenElement));
function appearanceOptions(){
 const row=(id,label,html)=>'<div class="row"><label for="'+id+'">'+label+'</label>'+html+'</div>';
 const check=(id,label,value)=>row(id,label,'<input type="checkbox" id="'+id+'" '+(value?'checked':'')+'>');
 return check('countIn','Count in one measure',countIn)+
  check('dark','Dark keys',display.dark)+
  check('fit169','Full screen in 16:9',display.fit169)+
  row('span','Visible beats','<select id="span">'+[4,6,8,12,16].map(n=>'<option '+(display.span===n?'selected':'')+'>'+n+'</option>').join('')+'</select>')+
  display.colors.map((c,i)=>row('color'+i,i?'Right hand':'Left hand','<input type="color" id="color'+i+'" value="'+escapeText(c)+'">')).join('');
}
function applyOptions(){
 display.fit169=$('fit169').checked;
 display.span=+$('span').value;display.dark=$('dark').checked;
 display.colors=[$('color0').value,$('color1').value];
 countIn=$('countIn').checked;
 store('countIn',countIn);store('display',display);showDisplay();
}
const attempts=read('progress',{});
function remember(entry){
 const list=attempts[song.id]??=[];
 list.unshift(entry);
 list.length=Math.min(50,list.length);
 if(!store('progress',attempts))notify('Progress could not be saved.');
}
function saveAttempt(complete){
 if(!results&&!errors)return;
 remember({date:Date.now(),correct:results,wrong:errors,complete,start:attemptStart,
  end:complete?(loop?.[1]??song.duration):pos,parts:handNames(hands),shift,
  faults:difficultBars(practiceFaults)});
 results=errors=0;
}
$('stats').onclick=()=>{
 if(rhythm)pausePlayback();
 const list=attempts[song.id]||[];
 const title='<p translate="no">'+escapeText(displayTitle(song))+'</p>';
 function summary(timed){
  const entries=list.filter(t=>!!t.timing===timed);
  if(!entries.length)return '';
  const correct=entries.reduce((a,t)=>a+t.correct,0),wrong=entries.reduce((a,t)=>a+t.wrong,0);
  return '<div class="summary">'+T(timed?'Rhythm':'Practice')+' · '+T(timed?'On time':'Accuracy')+
   ' · <b>'+percent(correct,wrong)+'</b><br>✓ '+correct+'　× '+wrong+'　·　'+T('Attempts')+' '+entries.length+'</div>';
 }
 const rows=list.map((t,i)=>{
  const details=t.timing?'<small>'+Math.round(t.config.rate*100)+'% · ±'+Math.round(t.config.tolerance*1000)+' ms</small>':'';
  return '<div class="attempt"><span>'+T(t.timing?'Rhythm':'Practice')+' · '+new Date(t.date).toLocaleString(I18n.code)+' '+(t.complete?'✓':'…')+
   '</span><b>'+percent(t.correct,t.wrong)+'</b><small>'+time(t.start)+' – '+time(t.end)+' · '+
   t.parts.map(p=>T(p==='left'?'Left hand':'Right hand')).join(' + ')+'</small><small>✓ '+t.correct+'　× '+t.wrong+'</small>'+details+'</div>'+
   (t.faults?.length?'<div data-entry="'+i+'">'+reviewButtons(t.faults)+'</div>':'');
 }).join('');
 dialog('Progress',title+(list.length?summary(false)+summary(true)+rows:'<p>Finish a practice session to see your progress.</p>'));
 document.querySelectorAll('[data-entry]').forEach(row=>bindReview(list[+row.dataset.entry],row));
};

restore();choose(library[0]);document.fonts.ready.then(paint);
