const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const K=require('../src/music.js');
const chunk=events=>{
 const bytes=[...events,0,255,47,0];
 return [77,84,114,107,0,0,bytes.length>>8,bytes.length&255,...bytes];
};
const file=(...tracks)=>Uint8Array.from([77,84,104,100,0,0,0,6,0,+(tracks.length>1),0,tracks.length,0,96,...tracks.flatMap(chunk)]);
const key=[0,255,89,2,0,0];
const channels=[0,255,3,4,...Buffer.from('Band'),0,192,33,0,193,52,0,144,36,90,0,43,78,0,145,60,90,0,153,38,95,
 96,137,38,0,96,129,60,0,96,128,36,0,0,43,0];
const input=file([...key,...channels]);
let data=K.midi(input.buffer);
assert.equal(data.parts.length,3);
assert.deepEqual([...data.parts[0].programs],['Electric Bass (finger)']);
assert.equal(K.selectParts(data,new Set([0,1]),2).notes.length,3);
const edited=K.midi(input.buffer,{ids:new Set([1,9]),steps:-2});
const copy=K.midi(edited.buffer);
assert.deepEqual(copy.notes.map(n=>[n.p,n.d]),[[38,1],[58,2]]);
assert.equal(copy.keySignature.fifths,-2);
assert.equal(data.keySignature.fifths,0);
const multi=file([0,255,81,3,6,26,128,0,255,89,2,253,1],[0,192,40,0,144,65,90,96,128,65,0],[0,193,32,0,145,36,80,96,129,36,0]);
const selected=K.midi(K.midi(multi.buffer,{ids:new Set([16]),steps:2}).buffer);
assert.equal(selected.tempos[0].b,150);
assert.equal(selected.keySignature.fifths,-1);
assert.deepEqual(selected.notes.map(n=>n.p),[67]);
assert.throws(()=>K.selectParts(K.midi(file([0,144,127,99,96,128,127,0]).buffer),new Set([0]),1));
assert.equal(K.selectParts(data,new Set([0]),0,new Map([[0,1]])).notes[0].h,1);
console.log('MIDI OK');
