const assert = require('node:assert/strict');
const fs = require('node:fs');
const KSS = require('../src/music.js');
const Views = eval(fs.readFileSync('src/views.js','utf8') + '\nViews');
global.devicePixelRatio = 1;

function render(clientWidth, clientHeight, range='88',fullscreen=false) {
  const labels = [];
  const ctx = new Proxy({
    createLinearGradient:()=>({addColorStop(){}}),
    fillText:(label,x,y)=>{ if(y===clientHeight-18) labels.push(label) }
  }, {get:(obj,key)=>obj[key] ?? (()=>{})});
  const keys = Views.piano({clientWidth,clientHeight,getContext:()=>ctx},{
    song:{lo:48,hi:72,bar:4}, beat:0, range, fullscreen, shift:0, visible:[], names:true, held:[60]
  });
  return {keys,labels};
}
for(const range of ['88','61','49','auto']){
  const normal = render(1056,459,range);
  const large = render(2199,582,range);
  assert.deepEqual(large.labels,normal.labels);
  assert.deepEqual(large.keys.map(k=>[k.p,k.width,k.x]),
                   normal.keys.map(k=>[k.p,k.width,k.x+571]));
  for(const [i,k] of large.keys.entries()){
    assert.ok(Math.abs(k.height-normal.keys[i].height)<0.5);
    assert.equal(k.y,460);
  }
}
const small = render(780,300);
assert.equal(small.keys.length,88);
assert.equal(small.keys[0].x,0);
assert.equal(small.keys[51].x+small.keys[51].width,780);
assert.equal(render(2199,582).labels.length,9);


for(const width of [1366,2262,2560,3840])for(const range of ['88','61','49','auto']){
  const {keys}=render(width,741,range,true);
  const white=keys.filter(k=>!k.b);
  assert.equal(white[0].x,0);
  assert.ok(Math.abs(white.at(-1).x+white.at(-1).width-width)<1e-6);
  assert.equal(white[0].height,122);
  assert.equal(keys.length,render(1056,741,range).keys.length);
}
console.log('Fullscreen keyboard widths and window layout OK');
