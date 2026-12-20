// Simulate same-document popstate and coordinate-bearing clicks in addition to the main suite.
const assert=require('node:assert/strict');
const {start,artifact,file}=require('./fixture.cjs');
const {createHash}=require('node:crypto');
async function check(){
 console.log('SHA-256',createHash('sha256').update(file).digest('hex'));
 const storage=new Map([['aquarium.queries.v1','["Oscar","yellow lab"]']]);
 const a=await start({storage,navigation:true}),e=a.elements,q=e['fish-search'];
 const picker=e['fish-group'],results=e['fish-results'],history=a.win.history;
 const click=target=>{assert(target&&!target.hidden);target.emit('click');a.flush()};
 const settle=async()=>{await new Promise(r=>setImmediate(r));a.flush()};
 async function back(){history.back();await settle()}
 const selected=()=>JSON.parse(storage.get('aquarium.collection.v1')).ids;
 a.open();
 assert.equal(history.state.depth,1);
 assert.equal(e['fish-panel'].attrs.role,'dialog');
 results.scrollTop=805;
 click(picker);
 assert.equal(history.state.depth,2);
 await back();
 assert.equal(results.scrollTop,805);
 assert.equal(e['group-view'].hidden,true);
 click(picker);click(e['group-list'].children.find(b=>b.value==='Tetras'));
 click(picker);
 assert.equal(history.state.depth,3);
 await back();
 assert.equal(picker.value,'Tetras');
 await back();
 assert.equal(picker.value,'');
 assert.equal(results.scrollTop,805);
 await back();a.tick(450);
 assert(e.manager.hidden);assert.equal(history.state,null);
 console.log('PASS  Back unwinds picker, scope and menu with saved position');
 a.open();q.focus();q.emit('focus');
 assert.deepEqual(e['recent-list'].children.map(b=>b.textContent),['Oscar','yellow lab']);
 a.search('guppy');click(picker);
 const options=()=>e['group-list'].children.filter(b=>!b.hidden);
 assert.equal(options().length,2);
 click(e['picker-query']);assert.equal(options().length,18);
 click(e['group-back']);await settle();
 assert.equal(q.value,'');
 assert.equal(history.state.depth,1);
 console.log('PASS  Legacy recents load and group search resets within picker');
 const head=results.children[0].children[0];
 results.scrollTop=0;assert.equal(head.attrs['aria-expanded'],'false');click(head);assert(!a.row('yellow-lab').hidden);click(head);
 assert.equal(head.attrs['aria-expanded'],'false');
 assert(a.row('yellow-lab').hidden);
 click(head);assert(!a.row('yellow-lab').hidden);
 console.log('PASS  Collapse and expand Selected');
 a.search('oscar');
 function press(id,x,y){a.row(id).children[2].emit('click',{detail:1,clientX:x,clientY:y});a.flush()}
 press('oscar',340,198);press('oscar',342,200);
 assert(selected().includes('oscar'));
 a.search('Tetras');
 press('neon-tetra',340,198);press('cardinal-tetra',340,256);
 assert(selected().includes('neon-tetra')&&selected().includes('cardinal-tetra'));
 a.tick(9000);a.close();a.open();await settle();
 assert.equal(history.state.depth,1);
 click(e.undo);click(e.undo);click(e.undo);
 assert.equal(selected().length,8);assert(e.undo.hidden);
 console.log('PASS  Same-point repeat blocked, adjacent taps accepted and three edits recoverable after delay and rapid reopen');
 a.search('');click(picker);click(e.scrim);await settle();a.tick(450);
 assert(e.manager.hidden);assert.equal(history.state,null);
 a.open();a.search('blue');
 const vv=a.win.visualViewport;
 results.scrollTop=130;
 for(const height of [340,295,210,184,460,708]){
  vv.height=height;vv.emit('resize');a.flush();
  assert.equal(a.app.style.height,'708px');assert(!a.app.classList.contains('short-view'));
  assert.equal(q.value,'blue');assert.equal(results.scrollTop,130)
 }
 console.log('PASS  Backdrop closes nested picker and portrait keyboard preserves layout mode and results');
}
check().catch(error=>{console.error(error);process.exitCode=1});
