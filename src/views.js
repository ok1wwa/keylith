const Views=(()=>{
const {limit,name}=KSS;
const defaults=['#327df8','#2cdec8'];
const font=(ctx,n,b=400)=>ctx.font=b+' '+n+'px InterLocal, sans-serif';
function setup(el){
 let w=el.clientWidth,h=el.clientHeight,r=Math.min(devicePixelRatio||1,2),ctx=el.getContext('2d');
 if(el.width!==Math.round(w*r)||el.height!==Math.round(h*r)){el.width=Math.round(w*r);el.height=Math.round(h*r)}
 ctx.setTransform(r,0,0,r,0,0);ctx.clearRect(0,0,w,h);ctx.textBaseline='middle';ctx.textAlign='center';
 return {ctx,w,h};
}
function box(g,x,y,w,h,r,fill){
 if(w<=0||h<=0)return;
 g.fillStyle=fill;g.beginPath();g.roundRect(x,y,w,h,r);g.fill();
}
function gradient(g,y,h,...colors){
 let a=g.createLinearGradient(0,y,0,y+h);
 colors.forEach((v,i)=>a.addColorStop(i/(colors.length-1),v));return a;
}
function keyboard(range,lo,hi,w){
 const black=p=>[1,3,6,8,10].includes(p%12);
 let a=21,b=108;
 if(range==='auto'){
  a=limit(Math.floor((lo-1)/12)*12,0,84);b=limit(Math.ceil((hi+1)/12)*12,0,127);
  if(b-a<36){if(a>=12)a-=12;b=Math.min(127,a+36)}
  if(lo>=21&&hi<=108){a=Math.max(21,a);b=Math.min(108,b)}
 }else if(+range<88){a=+range===49?36:24;b=a+Number(range)-1}
 const keys=[],map={};let count=0;
 for(let p=a;p<=b;p++){keys.push({p,b:black(p),x:count});if(!black(p))count++}
 const white=w/count;
 for(let k of keys){k.width=white*(k.b?.62:1);k.x=k.x*white-(k.b?k.width/2:0);map[k.p]=k}
 return {keys:keys.sort((l,r)=>+l.b- +r.b),map,white};
}
function grid(g,w,y,step,from,to,bar,horizontal,labels){
 let every=step*bar<18?Math.ceil(18/(step*bar)):1;
 let first=Math.floor(from/bar),last=Math.ceil(to/bar);
 for(let m=Math.max(0,first);m<=last;m+=every){
  let x=horizontal?y+m*bar*step:y-m*bar*step;
  g.fillStyle='#314664';if(horizontal)g.fillRect(x,0,1,w);else g.fillRect(0,x,w,1);
  if(step>14&&every===1){
   g.fillStyle='#17263b';
   for(let q=1;q<bar;q++){if(horizontal)g.fillRect(x+step*q,0,1,w);else g.fillRect(0,x-step*q,w,1)}
  }
  g.fillStyle='#b8c9df';font(g,12);
  if(horizontal)g.fillText(labels?.[m]?.num??(labels?'':m+1),x+13,14);else g.fillText(m+1,19,x-12);
 }
}
function piano(el,z){
 let {ctx:g,w,h}=setup(el),{song,beat,range,shift,visible,names,held}=z;
 if(w<5||h<5)return [];
 // Note lanes, keys and pointer hit boxes all use the same stage width.
 const left=z.fullscreen?0:Math.max(0,Math.floor((w-1056)/2));
 if(!z.fullscreen)w=Math.min(w,1056);
 g.save();g.translate(left,0);
 let kh=limit(h*.265,Math.min(83,h*.36),122),y=h-kh;
 let {keys,map,white}=keyboard(range,song.lo+shift,song.hi+shift,w);
 const form=song.keySignature?.lessonForm;
 const fifths=song.keySignature?KSS.shiftKey(song.keySignature,shift).fifths:0;
 const {colors=defaults,span=8,dark=false,score=false}=z,step=y/span;
 const bright=colors.map(c=>'#'+c.slice(1).match(/../g).map(hex=>Math.round(95+parseInt(hex,16)*.627).toString(16)).join(''));
 let active={};
 g.fillStyle=gradient(g,0,y,'#08111f','#0a1422');g.fillRect(0,0,w,y);
 if(score){
  staff(g,w,y,beat,span,song.bar,visible,shift,colors,fifths,form);
  for(const n of visible)if(n.t<=beat+.0001&&n.t+n.d>beat)active[n.p+shift]=colors[n.h];
 }else{
 for(let k of keys)if(!k.b){
  if([0,5].includes(k.p%12)){g.fillStyle='#ffffff04';g.fillRect(k.x,0,white,y)}
  g.fillStyle=k.p%12===0?'#203550':'#13253b';g.fillRect(k.x,0,1,y);
 }
 g.save();g.beginPath();g.rect(0,0,w,y);g.clip();
 grid(g,w,y+beat*step,step,beat,beat+span,song.bar,false);
 for(let n of visible){
  const k=map[n.p+shift];if(!k||n.t+n.d<=beat||n.t>beat+span)continue;
  const bottom=y-(n.t-beat)*step,hh=Math.max(6,n.d*step-3),top=bottom-hh,x=k.x+1,nw=k.width-2;
  let on=n.t<=beat+.0001;
  if(on)active[k.p]=colors[n.h];
  if(on||visible.length<100){g.shadowColor=colors[n.h]+'99';g.shadowBlur=on?14:6}
  box(g,x,top,nw,hh,Math.min(6,nw/4,hh/3),gradient(g,top,hh,bright[n.h],colors[n.h]));
  g.shadowBlur=0;box(g,x+2,top+1,nw-4,2,1,'#ffffff50');
  if(names&&nw>10&&hh>11){
   font(g,limit(Math.min(hh*.57,nw*.6),9,14),700);g.fillStyle='#061322';g.strokeStyle='#ffffffaa';g.lineWidth=2;
   let ty=Math.min(bottom-Math.min(13,hh/2),y-13);
   if(ty>=top+5){
    const text=Theory.label(Theory.spell(k.p,fifths,form));
    g.strokeText(text,x+nw/2,ty,nw-1);g.fillText(text,x+nw/2,ty,nw-1);
   }
  }
 }
 g.fillStyle=gradient(g,0,y*.11,'#08111f9a','#08111f00');g.fillRect(0,0,w,y*.11);
 g.restore();
 }
 g.save();
 for(let p of held)active[p]='#65ffe4';
 for(let p in active){let k=map[p];if(!k)continue;g.fillStyle=gradient(g,y-68,68,active[p]+'00',active[p]+'55');g.fillRect(k.x,y-68,k.width,68)}
 g.restore();
 g.fillStyle='#050a12';g.fillRect(0,y,w,kh);
 g.fillStyle='#6382a3';g.fillRect(0,y-1,w,1.5);
 const iv=dark?gradient(g,y,kh,'#27354c','#425777','#526787'):gradient(g,y,kh,'#cdd7e6','#f5f8ff','#ffffff'),eb=gradient(g,y,kh*.64,'#070c14','#1c2531','#060910');
 for(let k of keys){
  let press=active[k.p],height=k.b?kh*.62:kh,kw=k.width,x=k.x;
  k.y=y;k.height=height;
  box(g,x+.6,y+1,kw-1.2,height-1,Math.min(4,kw*.12),k.b?'#06060a':'#a8b6ca');
  box(g,x+.7,y+1,kw-1.4,height-5,Math.min(4,kw*.12),press?gradient(g,y,height,press,'#f3ffff',press):(k.b?eb:iv));
  if(k.b&&!press)box(g,x+2,y+height-10,kw-4,2,1,'#374253');
  if(press){
   g.shadowBlur=16;g.shadowColor=press;
   box(g,x+1,y+1,kw-2,height-5,2,press+'60');
   box(g,x,y-2,kw,4,2,'#fff');g.shadowBlur=0;
  }
  if(!k.b&&kw>12&&(k.p===21||k.p%12===0||names&&kw>24)){
   let c=k.p===21||k.p%12===0;g.fillStyle=press?'#082346':dark?'#f0f7ff':c?'#142031':'#708094';font(g,c?11:10,c?700:400);
   g.fillText(name(k.p,c),x+kw/2,h-18,kw-2);
  }
 }
 g.restore();
 // Pointer coordinates are relative to the entire canvas.
 for(const k of keys)k.x+=left;
 return keys;
}

// Moving grand staff. Vertical coordinates are diatonic half-spaces from middle C.
function staff(g,w,h,beat,span,bar,visible,shift,colors,fifths,form){
 const gap=Math.min(13,h/32),mid=h/2;
 const margin=18+gap*(3.8+1.35*Math.abs(fifths)),x0=margin+(w-margin)*.17,unit=(w-margin-10)/span;
 const line=(x,y,x2,y2,c,width=1)=>{
  g.strokeStyle=c;g.lineWidth=width;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
 };
 const ink='#c6d9ef';
 for(const side of [-1,1]){
  const cy=mid+side*gap*4;
  for(let i=-2;i<=2;i++)line(8,cy+i*gap,w-8,cy+i*gap,'#71869d');
  g.save();g.fillStyle=ink;g.textAlign='left';g.textBaseline='alphabetic';g.font=(gap*4)+'px Bravura';
  g.fillText(side<0?'\ue050':'\ue062',12,cy-side*gap);
  Theory.marks(fifths,side>0).forEach((d,i)=>{
   g.fillText(fifths<0?'\ue260':'\ue262',12+gap*(3.6+1.35*i),cy-(d+side*6)*gap/2);
  });
  g.restore();
 }
 line(8,mid-gap*6,8,mid+gap*6,ink,2);
 g.save();g.beginPath();g.rect(margin,0,w-margin,h);g.clip();
 for(let m=Math.max(0,Math.floor((beat-span)/bar));m*bar<beat+span;m+=Math.max(1,Math.ceil(25/(bar*unit)))){
  let x=x0+(m*bar-beat)*unit;
  line(x,mid-6*gap,x,mid+6*gap,'#597085');font(g,11);g.fillStyle=ink;g.fillText(m+1,x+6,mid-8*gap);
 }
 line(x0,0,x0,h,'#f9fcff99',2);
 const changes=new Map();
 for(const n of visible){
  const pitch=n.p+shift,x=x0+(n.t-beat)*unit;
  const written=Theory.spell(pitch,fifths,form),degree=written.d;
  const position=Math.floor(n.t/bar)+'/'+degree;
  const previous=changes.get(position)??Theory.note(degree,fifths).alt;
  changes.set(position,written.alt);
  if(x<margin-10||x>w+10)continue;
  const high=degree>=0,base=high?-4:4,offset=(high?-1:1)-degree/2;
  const y=mid+gap*offset,r=gap*.56,dir=offset>=base?-1:1;
  for(let s of [-1,1])for(let i=3;i<=(offset-base)*s;i++){
   let yy=mid+(base+i*s)*gap;line(x-gap,yy,x+gap,yy,ink);
  }
  const c=n.t<=beat+.001&&beat<n.t+n.d?'#ffffff':colors[n.h];
  if(previous!==written.alt||written.alt!==Theory.note(degree,fifths).alt){
   g.save();g.fillStyle=c;g.textBaseline='alphabetic';g.font=(gap*4)+'px Bravura';
   g.fillText(['\ue260','\ue261','\ue262','\ue263'][written.alt+1],x-gap*1.35,y);g.restore();
  }
  g.beginPath();g.ellipse(x,y,r*1.2,r*.81,-.32,0,Math.PI*2);
  g.fillStyle=n.d>=1.65?'#091422':c;g.fill();g.strokeStyle=c;g.lineWidth=1.6;g.stroke();
  if(n.d<3.6){
   let sx=x-dir*r,sy=y+dir*gap*3;
   line(sx,y,sx,sy,c,1.6);
   for(let j=0;j<3&&n.d<.72/2**j;j++){
    const fy=sy-dir*j*gap*.62;
    line(sx,fy,sx+gap*.78,fy-dir*gap*.82,c,2);
   }
  }
  if([.375,.75,1.5,3].some(d=>Math.abs(n.d/d-1)<.1)){
   g.beginPath();g.arc(x+gap,y-gap*.24,1.7,0,Math.PI*2);g.fillStyle=c;g.fill();
  }
 }
 g.restore();
}

function timeline(el,progress,loop){
 const {ctx:g,w,h}=setup(el);
 if(w<14||h<6)return;
 const x=progress*w,mid=h/2;
 if(loop){
  box(g,w*loop[0],2,w*(loop[1]-loop[0]),h-4,4,'#2cdec82a');
  for(const p of loop)box(g,p*w-1,2,2,h-4,1,'#64f8e6');
 }
 box(g,0,mid-3,w,6,3,'#41526b');
 box(g,0,mid-3,x,6,3,'#249aff');
 g.beginPath();g.arc(limit(x,7,w-7),mid,7,0,Math.PI*2);g.fillStyle='#f6fbff';g.fill();
}
return {piano,timeline,keyboard};
})();
