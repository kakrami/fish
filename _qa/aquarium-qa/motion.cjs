const {start,file}=require('./fixture.cjs');
const {createHash}=require('node:crypto'),assert=require('node:assert/strict');
const pixels=a=>a.layer.toBuffer('image/png');
async function check(){
 console.log('SHA-256',createHash('sha256').update(file).digest('hex'));
 const a=await start({storage:new Map()}),e=a.elements;
 const active=()=>{assert(!a.layer.hidden);assert.equal(a.frames.size,1);const initial=pixels(a);a.step(120);assert(!initial.equals(pixels(a)),'No visible movement')};
 active();const still=a.canvas.toBuffer('image/png');active();
 assert(still.equals(a.canvas.toBuffer('image/png')),'Static content changed while idle');
 console.log('PASS  Visible motion with stable profile and tray');
 const last=pixels(a);a.open();
 assert.equal(a.frames.size,0);a.step(2000);
 assert(!a.layer.hidden&&last.equals(pixels(a)),'Opening the catalog replaced the animated pose with a static sprite');
 a.close();active();
 a.doc.hidden=true;a.doc.emit('visibilitychange');assert.equal(a.frames.size,0);
 a.doc.hidden=false;a.doc.emit('visibilitychange');active();
 console.log('PASS  Menu and background pause and resume without replacing pose');
 for(const i of [3,1,5,2])e['fish-strip'].children[i].emit('click');
 a.flush();active();assert(e.profile.textContent.startsWith('Red Zebra.'));
 const g=e['hero-gesture'],pos=x=>({pointerId:1,clientX:x,clientY:130});
 g.emit('pointerdown',pos(260));g.emit('pointermove',pos(170));a.flush();
 g.emit('pointercancel',pos(170));a.flush();active();assert(e.profile.textContent.startsWith('Red Zebra.'));
 console.log('PASS  Rapid changes and canceled swipe resume one loop on the correct fish');
 const control=await start({storage:new Map()}),tapped=await start({storage:new Map()});
 const tank=tapped.elements['hero-gesture'];
 tank.emit('pointerdown',pos(120));tank.emit('pointerup',pos(120));
 assert(pixels(control).equals(pixels(tapped)));
 control.step(110);tapped.step(110);
 assert(!pixels(control).equals(pixels(tapped)));
 assert.equal(control.elements.profile.textContent,tapped.elements.profile.textContent);
 for(let i=0;i<10;i++){control.step(110);tapped.step(110)}
 assert(pixels(control).equals(pixels(tapped)),'Tap impulse did not settle');
 console.log('PASS  Tap triggers a short burst without selecting another fish');
 const b=await start({storage:new Map(),reduce:true});b.flush();assert(b.layer.hidden);assert.equal(b.frames.size,0);
 b.elements['fish-strip'].children[2].emit('click');b.flush();assert(b.elements.profile.textContent.startsWith('Red Zebra.'));assert.equal(b.frames.size,0);
 console.log('PASS  Reduced motion leaves the guide usable with no idle loop');
}
check().catch(err=>{console.error(err);process.exitCode=1});
