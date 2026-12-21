// Exercise the scripts in the supplied offline app. Emulated DOM and controlled timers.
// Layout, OS Back, soft keyboard and real hit testing require the manual checks.
const fs=require('fs'),assert=require('node:assert/strict'),vm=require('vm'),{createCanvas,loadImage,GlobalFonts}=require('@napi-rs/canvas');
const path=require('node:path');
const artifact=path.resolve(process.argv[2] || path.join(__dirname,'..','..','index.html'));
const file=fs.readFileSync(artifact,'utf8'),scriptMatches=[...file.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)],fish=JSON.parse(scriptMatches[0][2]);
assert.equal(fish.length,141);assert.equal(new Set(fish.map(x=>x.id)).size,fish.length);assert(fish.every(f=>f.crop&&f.detailBio&&f.detailOrigin&&f.aliases.length));
assert(!/≈65|approximately 65 fish|8 varieties|select a fish/i.test(file));
assert(!/<(?:nav|header|footer)\b/i.test(file));assert(!/https?:\/\//.test(file.replace(/data:[^;]+;base64,[A-Za-z0-9+/=]+/g,'')));
for(const m of file.matchAll(/@font-face\{font-family:([^;]+);src:url\("data:font\/ttf;base64,([^"]+)/g)){
 GlobalFonts.register(Buffer.from(m[2],'base64'),m[1])
}
const local=new Map(),decoded=new Map();
class El{
 constructor(doc,tag='div'){this.doc=doc;this.tag=tag;this.events={};this.style={setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}};this.attrs={};this.children=[];this.hidden=false;this.value='';this.textContent='';this.dataset={};this.scrollTop=0;this.scrollLeft=0;this.inert=false;this.disabled=false;const classes=new Set();this.classList={add:x=>classes.add(x),remove:x=>classes.delete(x),contains:x=>classes.has(x)}}
 get textContent(){return this.children?.length?this.children.map(c=>c.textContent).join(''):this._text||''}
 set textContent(v){this._text=v;this.children=[]}
 removeChild(el){const i=this.children.indexOf(el);assert(i>=0);this.children.splice(i,1)}
 insertBefore(el,other){if(this.children.includes(el))this.removeChild(el);if(other===null)this.children.push(el);else this.children.splice(this.children.indexOf(other),0,el)}
 removeAttribute(k){delete this.attrs[k]}setAttribute(k,v){this.attrs[k]=v}addEventListener(e,f){(this.events[e]??=[]).push(f)}append(...args){for(const b of args)this.children.push(...(b.tag==='fragment'?b.children:[b]))}
 replaceChildren(...args){this._text='';this.children=[];this.append(...args)}
 querySelectorAll(){return this.children.flatMap(x=>x.tag==='button'?[x]:x.querySelectorAll())}
 scrollTo({left}){this.scrollLeft=left;this.emit('scroll')}focus(){this.doc.activeElement=this}blur(){if(this.doc.activeElement===this)this.doc.activeElement=null}setPointerCapture(){}
 emit(e,props={}){for(let f of this.events[e]||[])f({target:this,preventDefault(){},...props})}
}
async function start({storage=local,deny=false,reduce=false,failArt=false,navigation=false,rigTest=false}={}){
 let now=1,request=0,frames=new Map,doc=new El(null,'document'),win=new El(doc,'window');doc.doc=doc;doc.activeElement=null;
 let ids=['length-scale','peek-scale','boot','steps','prior','after','reading','preview','peek-art','peek-text','keep-fish','return-list','app','screen','hits','hero-gesture','profile','fallback','fallback-next','fallback-prev','catalog-view','group-view','group-list','group-back','active-group','search-clear','notice','notice-text','undo','recent-searches','recent-list','clear-recent','fallback-name','fallback-origin','fallback-bio','gear','manager','scrim','fish-search','fish-results','manager-status','pages','fish-strip','tray-prev','tray-next','rail-thumb','rail-track','fish-group','group-reset','empty','empty-add'];
 let elements=Object.fromEntries(ids.map(x=>[x,new El(doc)]));for(let id of ['preview','fallback','manager','scrim','pages','empty','notice','undo','recent-searches'])elements[id].hidden=true;
 let app=elements.app,screen=elements.screen;app.clientWidth=390;app.clientHeight=708;let canvas=createCanvas(390,708);
 Object.defineProperties(screen,{width:{get:()=>canvas.width,set:v=>canvas.width=v},height:{get:()=>canvas.height,set:v=>canvas.height=v}});
 screen.getContext=(...a)=>canvas.getContext(...a);
 assert.match(file,/<canvas id="swimmer"[^>]*hidden/);
 const layer=elements.swimmer=createCanvas(390,708);layer.hidden=true;
 for(let m of scriptMatches){let id=m[1].match(/id="([^"]+)"/)?.[1];if(id)elements[id]={textContent:m[2]}}
 doc.getElementById=id=>elements[id];doc.createTextNode=t=>{let el=new El(doc,'text');el.textContent=t;return el};doc.createDocumentFragment=()=>new El(doc,'fragment');
 doc.createElement=tag=>{
  if(tag!=='canvas')return new El(doc,tag);
  // Native canvases are valid drawImage sources as well as DOM thumbnails.
  const cv=createCanvas(1,1);Object.assign(cv,new El(doc,tag));
  cv.setAttribute=El.prototype.setAttribute;cv.querySelectorAll=()=>[];
  return cv
 };
 doc.fonts={load:()=>Promise.resolve()};win.devicePixelRatio=1;win.visualViewport=Object.assign(new El(doc),{height:708,offsetTop:0,scale:1});
 if(navigation){
  for(const key of ['fish-panel','picker-query','group-title','match-status'])elements[key]=new El(doc);
  elements['picker-query'].append(new El(doc,'span'));
  const entries=[null];let at=0;
  win.history={
   get state(){return entries[at]},
   pushState(item){entries.splice(++at,Infinity,item)},
   back(){this.go(-1)},
   go(n){
    if(at+n<0||at+n>=entries.length)throw Error('History boundary crossed');
    queueMicrotask(()=>{at+=n;win.emit('popstate',{state:this.state})})
   }
  }
 }
 let media={matches:reduce,addEventListener(){}};
 const timers=new Map();
 let timerID=0,time=0;
 function tick(ms){
  const until=time+ms;
  for(let count=0;count<1000;count++){
   const next=[...timers].sort((a,b)=>a[1].end-b[1].end)[0];
   if(!next||next[1].end>until){time=until;return}
   timers.delete(next[0]);time=next[1].end;next[1].fn()
  }
  throw Error('Timer loop')
 }
 const context={document:doc,window:win,matchMedia:()=>media,performance:{now:()=>now},requestAnimationFrame:f=>{frames.set(++request,f);return request},cancelAnimationFrame:id=>frames.delete(id),setTimeout:(f,ms)=>{const id=++timerID;timers.set(id,{fn:f,end:time+ms});return id},clearTimeout:id=>timers.delete(id),console,localStorage:{getItem:k=>{if(deny)throw Error('denied');return storage.get(k)||null},removeItem:k=>storage.delete(k),setItem:(k,v)=>{if(deny)throw Error('denied');storage.set(k,v)}}};
 const artIds=[...new Set(fish.map(f=>'art-'+f.photo)),'scene-data'];
 const images=[];
 // The canvas decoder needs a file extension for the embedded image formats.
 const temp=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'aquarium-test-'));
 try{for(const id of artIds){
  if(decoded.has(id)){images.push(decoded.get(id));continue}
  const bytes=Buffer.from(elements[id].textContent.split(',')[1],'base64');
  const name=path.join(temp,images.length+(id==='art-sprite'?'.png':'.webp'));
  fs.writeFileSync(name,bytes);
  const image=await loadImage(name);decoded.set(id,image);images.push(image)
 }}finally{fs.rmSync(temp,{recursive:true,force:true})}
 context.Image=function(){
  return {set src(data){
   const id=artIds.find(k=>elements[k].textContent.trim()===data);
   const source=images[artIds.indexOf(id)];assert(source);
   queueMicrotask(()=>failArt===true||failArt===id?this.onerror(new Error('test fallback')):this.onload({target:source}))
  }}};
 const imagesByKey=Object.fromEntries(artIds.map((key,i)=>[key.slice(4),images[i]]));
 const v=vm.createContext(context);let code=scriptMatches.filter(m=>!m[1].includes('id=')).map(m=>m[2]);assert.equal(code.length,2);
 if(rigTest)code[0]=code[0].replace("root.LensRenderer={","root.LensRenderer={buildRig,articulate,deform,bout,separateFin,landmarks,");
 vm.runInContext(code[0],v);vm.runInContext(code[1],v);await new Promise(r=>setImmediate(r));
 function step(ms=17){now+=ms;const list=[...frames.keys()];for(const id of list){const fn=frames.get(id);if(fn){frames.delete(id);fn(now)}}}
 function flush(){
  // Transitions must settle. Allow exactly one ongoing swim loop on a visible fish.
  for(let loop=0;frames.size&&loop<80;loop++){
   step();
   if(!layer.hidden&&frames.size===1&&[...frames.values()][0].name==='swimTick')return
  }
  assert.equal(frames.size,0)
 }
 function open(){elements.gear.emit('click');flush();assert(!elements.manager.hidden);assert.equal(elements.gear.attrs['aria-expanded'],'true')}
 function close(){elements.gear.emit('click');tick(400);flush();assert(elements.manager.hidden);assert.equal(elements.gear.attrs['aria-expanded'],'false')}
 function search(q){elements['fish-search'].value=q;elements['fish-search'].emit('input');return elements['fish-results'].children.filter(x=>x.dataset.id)}
 function row(id){return elements['fish-results'].children.find(x=>x.dataset?.id===id)}
 function click(id){let b=row(id);assert(b,'missing '+id);b.children[2].emit('click');flush()}
 function visible(){const start=elements.hits.scrollLeft,end=start+parseFloat(elements.hits.style.width);return elements['fish-strip'].children.filter(b=>parseFloat(b.style.left)+parseFloat(b.style.width)>start+.5&&parseFloat(b.style.left)<end-.5)}
 return {renderer:v.LensRenderer,imagesByKey,step,frames,layer,tick,elements,app,canvas,win,doc,flush,open,close,search,row,click,visible}
}

module.exports={start,local,file,fish,artifact};
