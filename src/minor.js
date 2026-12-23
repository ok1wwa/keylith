// Shared by the comparison and ear-training tabs. Both use the same eight
// pitches as the scale and chord tabs, in the chosen octave and key.
function minorLessons({key,register,names,play,phrase,openScale}){
 const forms=['natural','harmonic','melodic'];
 const title=form=>T({natural:'Natural minor',harmonic:'Harmonic minor',melodic:'Melodic minor'}[form]);
 const tones=(form,down=false)=>Theory.run(key(),true,register(),form,down);
 const sequence=(form)=>Theory.roundTrip(key(),true,register(),form);
 function hint(form,down=false){
  if(form==='natural')return phrase('VI and VII stay unchanged.','VI i VII pozostają bez zmian.');
  if(form==='melodic'&&down)return phrase('Descending in classical melodic minor, both notes return to natural minor.','W dół w klasycznej moll melodycznej oba dźwięki wracają do moll naturalnej.');
  const base=tones('natural'),changed=tones(form);
  return (form==='harmonic'?[6]:[5,6]).map(i=>(i===5?'VI':'VII')+'　'+names(base[i])+' → '+names(changed[i])).join('　　 ');
 }
 function compare(){
  const instructions=phrase(
   'Compare the same tonic in three forms. Each highlighted note is one semitone higher than in natural minor.',
   'Porównaj trzy odmiany o tej samej tonice. Wyróżnione dźwięki są o półton wyższe niż w moll naturalnej.');
  const reference=tones('natural');
  return '<p>'+instructions+'</p><div class="minorGrid">'+forms.map(form=>{
   const scale=tones(form);
   const v=Theory.chord(key(),true,register(),4,3,0,form);
   const i=Theory.chord(key(),true,register(),0,3,0,form);
   const buttons=scale.map((n,j)=>'<button data-single="'+n.p+'" class="'+(reference[j].p!==n.p?'raised':'')+'"><small>'+(j+1)+'</small>'+names(n)+'</button>').join('');
   return '<section class="minorCard"><div class="minorHeading"><b>'+title(form)+'</b><span>'+hint(form)+'</span></div>'+
    '<div class="compareNotes">'+buttons+'</div><div class="minorControls">'+
    '<button class="outline" data-run="'+form+'">▶ '+T('Up and down')+'</button>'+
    '<button class="outline" data-cadence="'+form+'">▶ '+v.symbol+' → '+i.symbol+'</button>'+
    '<button data-study="'+form+'">'+T('Scales')+' →</button></div></section>';
  }).join('')+'</div><p>'+phrase(
   'Listen to the fifth chord moving to the tonic. Raising VII makes the fifth chord major. In classical melodic minor, VI and VII return to their natural minor pitches on the way down.',
   'Posłuchaj przejścia z V stopnia na I. Podwyższenie VII stopnia zmienia trójdźwięk na V stopniu z molowego na durowy. W klasycznej moll melodycznej w dół VI i VII wracają do postaci naturalnej.')+'</p>';
 }
 function bindCompare(){
  const bind=(attr,fn)=>document.querySelectorAll('#learnBody [data-'+attr+']').forEach(el=>el.onclick=()=>fn(el.dataset[attr]));
  bind('single',p=>play([{p:+p}],0));
  bind('study',openScale);
  bind('run',form=>play(sequence(form),.32));
  bind('cadence',form=>{
   const chord=d=>Theory.chord(key(),true,register(),d,3,0,form).notes;
   play([chord(4),chord(0)],1.05);
  });
 }
 let answer,round,correct,done;
 function ear(){
  round=1;correct=0;
  return '<section class="ear"><b id="earScore"></b><p>'+phrase(
   'Listen to an ascending scale. Which minor form did you hear? Replay as often as you like.',
   'Posłuchaj gamy granej w górę. Którą odmianę moll słyszysz? Możesz odsłuchać ją kilka razy.')+
   '</p><div class="lessonActions"><button class="primary" id="earListen">▶ '+T('Listen')+'</button>'+
   '<button class="outline" id="earSlow">▶ '+T('Slowly')+'</button></div>'+
   '<div class="lessonActions">'+forms.map(form=>'<button class="outline" disabled data-guess="'+form+'">'+title(form)+'</button>').join('')+'</div>'+
   '<div class="earResult" role="status" id="earResult"></div><div class="lessonActions">'+
   '<button id="earReference" class="outline">▶ '+title('natural')+'</button>'+
   '<button id="earNext" disabled class="primary">'+T('Next')+'</button></div></section>';
 }
 function bindEar(){
  const guesses=[...document.querySelectorAll('[data-guess]')];
  function update(){$('earScore').textContent=round+' / 5　 ·　✓ '+correct}
  function begin(){
   play([],0);
   done=false;answer=forms[Math.floor(Math.random()*forms.length)];
   update();$('earResult').textContent='';
   for(const g of guesses){g.disabled=true;g.classList.remove('rightGuess','wrongGuess')}
   $('earNext').disabled=true;$('earNext').textContent=T('Next');
  }
  function listen(speed){
   play(tones(answer),speed);
   if(!done)for(const g of guesses)g.disabled=false;
  }
  $('earListen').onclick=()=>listen(.45);
  $('earSlow').onclick=()=>listen(.78);
  $('earReference').onclick=()=>play(tones('natural'),.45);
  for(const g of guesses)g.onclick=()=>{
   if(done)return;
   done=true;
   const hit=g.dataset.guess===answer;
   if(hit)correct++;
   else g.classList.add('wrongGuess');
   for(const b of guesses){b.disabled=true;if(b.dataset.guess===answer)b.classList.add('rightGuess')}
   $('earResult').textContent=(hit?'✓ ':'× ')+title(answer)+'　·　'+hint(answer);
   update();$('earNext').disabled=false;
   if(round===5)$('earNext').textContent=T('Repeat');
  };
  $('earNext').onclick=()=>{if(round===5){round=1;correct=0}else round++;begin();listen(.45)};
  begin();
 }
 return {forms,title,hint,compare,bindCompare,ear,bindEar};
}
