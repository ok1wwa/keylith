const fs=require('node:fs');
const source=file=>fs.readFileSync('src/'+file,'utf8');
const base64=(file,start=0)=>fs.readFileSync('src/'+file).subarray(start).toString('base64');
const rows=source('strings.txt').trim().split(/\r?\n/).map(line=>line.split('|'));
if(rows.some(r=>r.length!==9||r.includes(''))||new Set(rows.map(r=>r[0])).size!==rows.length)throw Error('Invalid translations');
const scripts=['i18n','music','theory','demos','audio','art','views','rhythm','app','trainer','options','minor','reading-plan','reading','learn'].map(n=>source(n+'.js')).join('\n')
 .replace('/*TRANSLATIONS*/[]',()=>JSON.stringify(rows))
 .replace('/*SAMPLES*/null',()=>JSON.stringify({piano:base64('samples/piano.wav',44)}));
new Function(scripts);
const fonts=[400,700].map(w=>'@font-face{font-family:InterLocal;font-weight:'+w+';src:url(data:font/woff;base64,'+base64('inter-'+w+'.woff')+') format("woff")}').join('\n');
const css="@font-face{font-family:Bravura;src:url(data:font/otf;base64,"+base64('Bravura.otf')+") format('opentype')}\n"+source('learn.css')+'\n'+source('style.css').replace('/*FONTS*/',fonts).replace('/*COVERS*/',base64('covers.webp'));
const html=source('index.html').replace('/*FAVICON*/',base64('icon.png')).replace('/*STYLE*/',()=>css)
 .replace('/*JS*/',()=>'(()=>{\n'+scripts+'\n})();');
fs.writeFileSync('Keylith.html',html+'\n<!-- Inter Font\n'+(source('OFL.txt')+'\n'+source('Bravura-LICENSE.txt')).replaceAll('--','- -')+'\n-->\n');
