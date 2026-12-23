const I18n=(()=>{
 const languages={en:'English',pl:'Polski',de:'Deutsch',ru:'Русский','zh-Hans':'简体中文','zh-Hant':'繁體中文',it:'Italiano',es:'Español',pt:'Português'};
 const codes=Object.keys(languages);
 const rows=/*TRANSLATIONS*/[];
 const dictionary=new Map(rows.map(row=>[row[0],row]));
 let index=0;
 function resolve(code){
  const tag=String(code).toLowerCase().split('-');
  if(tag[0]==='zh')return tag.includes('hant')||(!tag.includes('hans')&&tag.some(x=>['tw','hk','mo'].includes(x)))?'zh-Hant':'zh-Hans';
  return codes.includes(tag[0])?tag[0]:'en';
 }
 function translate(key){
  return dictionary.get(key)?.[index]??key;
 }
 // Only show known, translated diagnostics. Exceptions from Web Audio,
 // the browser and third-party workers can arrive in another language.
 function error(e,fallback='Operation failed.'){
  const key=String(e?.message??e??'').replace(/^(?:Error|TypeError|RangeError):\s*/,'');
  if(dictionary.has(key))return translate(key);
  const limit=key.match(/^(?:File exceeds|File size limit is) (\d+) MB\.$/);
  if(limit)return translate('File too large')+' · '+limit[1]+' MB';
  if(key.startsWith('Could not read '))return translate('Could not open file')+' · '+key.slice(15);
  if(e?.name==='NotFoundError')return translate('File not found.');
  if(['NotAllowedError','SecurityError'].includes(e?.name))return translate('Access denied. Check file permissions.');
  if(/out of memory|allocation failed|insufficient memory/i.test(key))return translate('Operation failed.');
  const code=key.match(/\b0x[0-9a-f]{4,8}\b/i)?.[0]||Number(e?.code);
  return translate(fallback)+(code?' ('+code+')':'');
 }
 function count(key,n){
  const code=codes[index];
  if(code==='en'&&n!==1)return n+' '+key;
  const word=translate(key);
  return word[0].toLocaleUpperCase(code)+word.slice(1)+' — '+n;
 }
 function label(value){
  const key=value.trim();
  if(!key)return value;
  const shortcut=key.match(/^(.+) \(([^()]+)\)$/);
  const keys=key.match(/^(\d+) keys$/);
  const translated=dictionary.has(key)?translate(key):shortcut?translate(shortcut[1])+' ('+translate(shortcut[2])+')':
   keys?keys[1]+' '+(codes[index]==='ru'&&keys[1]==='61'?'клавиша':translate('keys')):key==='Search songs…'?translate('Search songs')+'…':key;
  return value.replace(key,()=>translated);
 }
 // Bind only application labels. User titles, file names and device names
 // are never used as translation keys. Keep SVG icons and inputs intact.
 function bind(root){
  const setters=[];
  function walk(el){
   if(el.matches('script,style,svg,[translate=no],.recording-name,button[id^=dev]'))return;
   for(const attr of ['title','placeholder','aria-label']){
    const value=el.getAttribute(attr);
    if(value)setters.push(()=>el.setAttribute(attr,label(value)));
   }
   for(const node of el.childNodes){
    if(node.nodeType===1)walk(node);
    else if(node.nodeType===3&&node.data.trim()){
     const source=node.data;
     if(label(source)!==source||dictionary.has(source.trim())||/keys$|…$|\)$/.test(source.trim()))
      setters.push(()=>node.data=label(source));
    }
   }
  }
  if(root?.matches)walk(root);
  return ()=>setters.forEach(fn=>fn());
 }
 const update=bind(document.body);
 function use(code){
  index=codes.indexOf(resolve(code));
  if(document.documentElement)document.documentElement.lang=codes[index];
  update();
  document.querySelectorAll('[data-i]').forEach(el=>{if(el.title)el.setAttribute('aria-label',el.title)});
 }
 return {languages,translate,count,error,bind,use,resolve,get code(){return codes[index]}};
})();
const T=I18n.translate;
