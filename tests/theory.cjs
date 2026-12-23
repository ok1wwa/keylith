const assert=require('node:assert/strict');
const T=require('../src/theory.js'),K=require('../src/music.js');
const spelled=notes=>notes.map(n=>T.label(n)).join(' ');
const major='C♭ G♭ D♭ A♭ E♭ B♭ F C G D A E B F♯ C♯'.split(' ');
const minor='A♭ E♭ B♭ F C G D A E B F♯ C♯ G♯ D♯ A♯'.split(' ');
assert.equal(K.name(60),'C4');
assert.equal(K.name(21),'A0');
assert.equal(K.name(108),'C8');
assert.equal(T.label(T.note(6,0),'pl'),'H');
assert.equal(T.label(T.note(6,-1),'pl'),'B');
assert.equal(spelled(T.scale(7,false)),'C♯ D♯ E♯ F♯ G♯ A♯ B♯ C♯');
assert.equal(spelled(T.scale(-7,false)),'C♭ D♭ E♭ F♭ G♭ A♭ B♭ C♭');
assert.equal(T.label(T.note(0,-7),'en',true),'C♭4');
assert.equal(T.note(0,-7).p,59);
assert.equal(T.note(6,7).p,72);
assert.equal(T.chord(0,true,false,4).symbol,'Em');
assert.equal(T.chord(0,false,false,4,4,1).symbol,'G7/B');
assert.equal(T.chord(0,true,true,1,4).symbol,'Bø7');
assert.equal(T.chord(-1,false,false,3).symbol,'B♭');
for(const bass of [false,true]){
 for(const sign of [-1,1]){
  const drawn=T.marks(sign*7,bass).map(d=>T.label(T.note(d,0),'en',true)).join(' ');
  const reference=bass?['B2 E3 A2 D3 G2 C3 F2','F3 C3 G3 D3 A2 E3 B2']:['B4 E5 A4 D5 G4 C5 F4','F5 C5 G5 D5 A4 E5 B4'];
  assert.equal(drawn,reference[+(sign>0)]);
 }
 for(let f=-7;f<=7;f++)for(const m of [true,false]){
  const scale=T.scale(f,m,bass),p=scale[0].p;
  assert.equal(T.label(scale[0]),(m?minor:major)[f+7]);
  assert.deepEqual(scale.map(n=>n.p-p),m?[0,2,3,5,7,8,10,12]:[0,2,4,5,7,9,11,12]);
  const check=n=>assert.ok(bass?n.p>=36&&n.p<=64:n.p>=55&&n.p<=86);
  scale.forEach(n=>{check(n);assert.deepEqual(T.spell(n.p,f),n)});
  const types=m?['Minor','Diminished','Major','Minor','Minor','Major','Major']:['Major','Minor','Minor','Major','Major','Minor','Diminished'];
  for(let degree=0;degree<7;degree++)for(let size of [3,4])for(let inv=0;inv<size;inv++){
   const chord=T.chord(f,m,bass,degree,size,inv);
   if(size===3)assert.equal(chord.kind,types[degree]);
   chord.notes.forEach((n,j)=>{
    check(n);
    assert.equal(n.p%12,scale[(degree+2*((inv+j)%size))%7].p%12);
    if(j)assert.ok(chord.notes[j-1].p<n.p);
   });
  }
 }
}
console.log('30 keys, two clefs, note spelling, 2940 chord voicings OK');
