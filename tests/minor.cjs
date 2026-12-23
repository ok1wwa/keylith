const assert=require('node:assert/strict');
const T=require('../src/theory.js'),K=require('../src/music.js');
const examples={
 natural:[['Am','B°','C','Dm','Em','F','G'],['Am7','Bø7','Cmaj7','Dm7','Em7','Fmaj7','G7']],
 harmonic:[['Am','B°','C+','Dm','E','F','G♯°'],['Am(maj7)','Bø7','Cmaj7(♯5)','Dm7','E7','Fmaj7','G♯°7']],
 melodic:[['Am','Bm','C+','D','E','F♯°','G♯°'],['Am(maj7)','Bm7','Cmaj7(♯5)','D7','E7','F♯ø7','G♯ø7']]
};
const intervals={natural:[0,2,3,5,7,8,10,12],harmonic:[0,2,3,5,7,8,11,12],melodic:[0,2,3,5,7,9,11,12]};
let voicings=0;
for(const form of Object.keys(examples))for(let f=-7;f<=7;f++)for(const bass of [false,true]){
 const path=T.roundTrip(f,true,bass,form);
 const descending=form==='melodic'?'natural':form;
 assert.deepEqual(path.map(n=>n.p-path[0].p),[...intervals[form],...intervals[descending].slice(0,7).reverse()]);
 const song=K.normalize({notes:path.map((n,t)=>({p:n.p,t,d:.95})),keySignature:{fifths:f,minor:1,lessonForm:form}});
 const midi=K.midi(K.toMidi(song,song.notes).buffer);
 assert.deepEqual(midi.notes.sort((a,b)=>a.t-b.t).map(n=>n.p),path.map(n=>n.p));
 assert.equal(midi.keySignature.fifths,f);assert.equal(midi.keySignature.minor,1);
 for(const down of [false,true]){
  const type=down?descending:form;
  const scale=T.scale(f,true,bass,form,down);
  for(const n of scale)assert.deepEqual(T.spell(n.p,f,form),n);
  for(let degree=0;degree<7;degree++)for(let size of [3,4])for(let inv=0;inv<size;inv++){
   const chord=T.chord(f,true,bass,degree,size,inv,form,down);
   if(!inv&&f===0)assert.equal(chord.symbol,examples[type][size-3][degree]);
   chord.notes.forEach((n,j)=>{
    assert.ok(n.p>=(bass?36:55)&&n.p<=(bass?64:86));
    assert.deepEqual(T.spell(n.p,f,form),n);
    const step=(degree+2*((inv+j)%size))%7;
    assert.equal(T.label(n),T.label(scale[step]));
    assert.equal(n.p%12,(scale[0].p+intervals[type][step])%12);
    if(j)assert.ok(chord.notes[j-1].p<n.p);
   });
   voicings++;
  }
 }
}
assert.deepEqual(T.scale(7,true,false,'melodic').slice(5,7).map(n=>T.label(n,'pl')),['Fisis','Gisis']);
assert.equal(T.label(T.scale(-5,true,false,'harmonic')[6]),'A');
assert.equal(T.chord(0,true,false,6,4,0,'harmonic').roman,'vii°⁷');
assert.equal(T.chord(0,true,false,6,4,0,'melodic').roman,'viiø⁷');
console.log('PASS minor scales, accidentals, MIDI round trips and '+voicings+' directional chord voicings');

