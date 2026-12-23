function demos(){
 const collection=[];
 function add(title,author,b,notes,num=4){collection.push(KSS.normalize({title,author,notes,tempos:[{t:0,b}],num}))}
 // Original study in A minor, two independent hands.
 let notes=[];
 const progression=[
 [45,52,57,60,64,69,72,76,71],[41,48,53,60,65,69,72,76,69],
 [48,55,60,64,67,72,76,79,74],[43,50,55,59,62,67,71,74,67]
 ];
 for(let m=0;m<24;m++){
  let a=progression[m%4],t=m*4,phrase=Math.floor(m/4)%3;
  const left=[0,1,2,1],right=[
   [[5,1],[6,.5],[7,.5],[8,1],[5,.5],[4,.5]],
   [[4,.5],[5,.5],[6,1],[5,.5],[4,.5],[3,1]],
   [[6,1.5],[5,.5],[4,1],[6,.5],[5,.5]]
  ][(phrase+m)%3];
  left.forEach((v,i)=>notes.push({p:a[v],t:t+i,d:.94,h:0,v:i?62:78}));
  for(let [k,d] of right){notes.push({p:a[k],t,d:d*.96,v:d>=1?96:81,h:1});t+=d}
 }
 for(let p of [45,52,60,64,69])notes.push({p,t:96,d:3.85,h:+(p>=60),v:70});
 add('Midnight Drive','Keylith',92,notes);
 notes=[];
 const melody=[64,64,65,67,67,65,64,62,60,60,62,64,64,62,62,null,64,64,65,67,67,65,64,62,60,60,62,64,62,60,60,null,62,62,64,60,62,64,65,64,60,62,64,65,64,62,60,62,64,64,65,67,67,65,64,62,60,60,62,64,62,60,60,null];
 melody.forEach((p,t)=>{if(p)notes.push({p,t,d:melody[t+1]===null?1.88:.9,h:1});if(t%2===0)notes.push({t,p:[48,55,55,48,48,55,55,55,48,55,55,48,48,55,55,48,55,48,55,48,55,48,53,55,48,55,55,48,48,55,55,48][t/2],d:1.9,v:60,h:0})});
 add('Ode to Joy','L. van Beethoven',104,notes);
 notes=[];
 const patterns=[[48,52,55,60,64],[48,50,57,62,65],[47,50,55,62,65],[48,52,55,60,64],[48,52,57,64,69],[48,50,54,57,62],[47,50,55,62,67],[47,48,52,55,60],[45,48,52,55,60],[38,45,50,54,60],[43,47,50,55,59],[43,46,52,55,61]];
 patterns.forEach((a,m)=>{for(let j=0;j<16;j++){let k=[0,1,2,3,4,2,3,4][j%8];notes.push({p:a[k],t:m*4+j*.25,d:k===0?1.98:k===1?1.71:.24,h:+(k>1),v:k<2?70:84})}});
 add('Prelude in C Major','J.S. Bach · excerpt',72,notes);
 notes=[];
 for(let m=0;m<16;m++){
  let p=[[50,57,62,66,69,74],[45,52,57,61,64,69],[47,54,59,62,66,71],[43,50,55,59,62,67]][m%4];
  [0,2,3,4,5,4,3,2].forEach((j,i)=>notes.push({p:p[j],t:m*4+i/2,d:j===0?3.9:.48,h:+(j>=3),v:85-i*2}));
 }
 add('First Light','Keylith',112,notes);
 notes=[];
 [[60,64,67,72,76,79],[57,60,64,69,72,76],[53,57,60,65,69,72],[55,59,62,67,71,74]].forEach((a,k)=>{for(let m=0;m<4;m++){
 let t=k*12+m*3;
 notes.push({p:a[0]-12,t,d:2.9,h:0,v:66});
 [2,3,4,5,4,3].forEach((j,i)=>notes.push({p:a[m%2?7-j:j],t:t+i*.5,d:.46,h:1}));
 }});
 add('Riverside Waltz','Keylith',86,notes,3);
 notes=[];[60,62,64,65,67,69,71,72,71,69,67,65,64,62,60].forEach((p,t)=>notes.push({p,t,d:t===14?2:.9,h:1}));
 add('C Major Scale','Exercise · right hand',66,notes);
 collection.forEach((s,i)=>{s.art=i;s.id='demo'+i});return collection;
}
