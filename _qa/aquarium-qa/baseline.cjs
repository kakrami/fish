// Long-form coverage. Clear explicitly between independent searches.
// The separate workflow tests require edits to preserve queries and scroll position.
const assert=require('node:assert/strict');
const {start,file,fish,local}=require('./fixture.cjs');
module.exports=async function baseline(){
 let a=await start();assert.equal(a.elements.fallback.hidden,true);assert.equal(a.elements['fish-strip'].children.length,8);assert(a.elements.profile.textContent.includes(fish[0].detailBio));
 a.open();
 const groups=app=>app.elements['fish-results'].children.filter(x=>x.tag==='h2').map(x=>x.textContent);
 function verifyMenu(app,selectedCount,expectTotal=141){
  const rows=app.elements['fish-results'].children.filter(x=>x.dataset.id);
  assert.equal(rows.length,expectTotal);
  assert.equal(new Set(rows.map(x=>x.dataset.id)).size,expectTotal);
  assert(rows.slice(0,selectedCount).every(x=>x.children[2].attrs['aria-label'].startsWith('Remove ')));
  assert(rows.slice(selectedCount).every(x=>x.children[2].attrs['aria-label'].startsWith('Add ')));
  if(app.elements['fish-group'].value)assert.deepEqual(groups(app),[...(selectedCount?['Selected']:[]),...(expectTotal>selectedCount?['Available']:[])]);
  else{
   let headers=groups(app),cats=[...new Set(rows.slice(selectedCount).map(r=>fish.find(f=>f.id===r.dataset.id).group))];
   assert.deepEqual(headers,[...(selectedCount?['Selected']:[]),...cats]);
   for(let group of cats){
    let names=rows.slice(selectedCount).map(r=>fish.find(f=>f.id===r.dataset.id)).filter(f=>f.group===group).map(f=>f.name);
    if(!app.elements['fish-search'].value)assert.deepEqual(names,[...names].sort((x,y)=>x.localeCompare(y,'en')))
   }
  }
  return rows;
 }
 assert(file.includes('interactive-widget=resizes-visual'));assert(!file.includes('resizes-content'));
 const vv=a.win.visualViewport,input=a.elements['fish-search'];
 const originalPixels=a.canvas.toBuffer('image/png');
 const initialGeometry=JSON.stringify(a.elements['fish-strip'].children.map(b=>b.style));
 input.focus();
 for(const shrinks of [false,true]){
  for(const h of [671,599,475,420,340,295,396,497,589,708]){
   vv.height=h;vv.offsetTop=h===340?8:0;
   if(shrinks){a.app.clientHeight=h;a.win.emit('resize')}
   vv.emit('resize');vv.emit('scroll');a.flush();
   assert.equal(a.app.style.height,'708px');assert.equal(a.app.style['--visible-height'],h+'px');
   assert.equal(a.app.style['--view-y'],vv.offsetTop+'px');
   assert.equal(a.canvas.height,708);assert.equal(a.canvas.width,390);
   assert.equal(JSON.stringify(a.elements['fish-strip'].children.map(b=>b.style)),initialGeometry);
   assert(a.canvas.toBuffer('image/png').equals(originalPixels));
   a.search(h<420?'nyererei':'ob');assert.equal(a.doc.activeElement,input)
  }
 }
 a.search('');a.app.clientWidth=844;a.app.clientHeight=390;vv.height=390;a.win.emit('resize');a.flush();
 assert.equal(a.canvas.width,844);assert.equal(a.canvas.height,390);
 a.app.clientWidth=390;a.app.clientHeight=708;vv.height=708;a.win.emit('resize');a.flush();
 assert.equal(a.canvas.width,390);assert.equal(a.canvas.height,708);assert.equal(a.app.style.height,'708px');
 console.log('PASS: 20 keyboard steps, visual and layout viewport changes, pixel-stable aquarium, fixed tray geometry, focus and orientation.');
 const initial=verifyMenu(a,8);
 assert.deepEqual(initial.slice(0,8).map(x=>x.dataset.id),fish.slice(0,8).map(f=>f.id));
 const picker=a.elements['fish-group'],reset=a.elements['group-reset'];
 assert(!/<(?:select|option|datalist)\b|type="search"|window\.(?:prompt|alert|confirm)\(/.test(file));
 const grid=a.elements['group-list'],pane=a.elements['group-view'],list=a.elements['catalog-view'],clear=a.elements['search-clear'];
 function enterGrid(){picker.emit('click');a.flush();assert(list.hidden&&!pane.hidden);assert.equal(picker.attrs['aria-expanded'],'true')}
 function choose(option){enterGrid();grid.children.find(b=>b.value===option).emit('click');a.flush();assert(pane.hidden&&!list.hidden);assert.equal(picker.value,option)}
 a.elements['fish-results'].scrollTop=277;enterGrid();
 assert.equal(grid.children.length,18);assert.equal(reset.hidden,true);assert.equal(grid.children[0].attrs['aria-pressed'],'true');
 grid.children[0].emit('keydown',{key:'ArrowDown'});assert.equal(a.doc.activeElement,grid.children[2]);
 grid.children[2].emit('keydown',{key:'End'});assert.equal(a.doc.activeElement,grid.children[17]);
 a.doc.emit('keydown',{key:'Escape'});assert(pane.hidden&&!list.hidden);assert.equal(a.elements['fish-results'].scrollTop,277);assert.equal(a.doc.activeElement,picker);
 a.search('malawi');assert.equal(clear.hidden,false);enterGrid();a.elements['group-back'].emit('click');assert.equal(a.elements['fish-search'].value,'malawi');
 // Returning from Groups leaves Search inactive. Clearing must not reopen the mobile keyboard.
 clear.emit('click');assert(clear.hidden);assert.equal(a.doc.activeElement,picker);verifyMenu(a,8);
 for(let opt of grid.children.slice(1)){
  choose(opt.value);assert.equal(a.elements['active-group'].textContent,opt.value);
  assert.equal(opt.children[0].tag,'canvas')
  const subset=fish.filter(f=>f.group===opt.value),rows=verifyMenu(a,subset.filter(f=>fish.indexOf(f)<8).length,subset.length);
  assert.deepEqual(rows.map(r=>r.dataset.id).sort(),subset.map(f=>f.id).sort());assert(!reset.hidden)
 }
 choose('Tetras');assert.equal(a.search('guppy').length,0);
 a.elements['fish-search'].emit('keydown',{key:'Enter'});assert.equal(a.elements['fish-strip'].children.length,8);
 reset.emit('click');assert(a.row('guppy'));assert(reset.hidden);assert.equal(a.elements['fish-search'].value,'guppy');
 clear.emit('click');choose('Tetras');a.search('Paracheirodon axelrodi');a.click('cardinal-tetra');clear.emit('click');assert.equal(picker.value,'Tetras');verifyMenu(a,1,13);a.click('cardinal-tetra');
 choose('');assert(reset.hidden);assert.equal(a.elements['fish-search'].value,'');enterGrid();
 a.close();a.open();assert(pane.hidden&&!list.hidden);assert.equal(picker.value,'');assert(reset.hidden);verifyMenu(a,8);
 for(const [q,id] of [['L046','zebra-pleco'],['roseline shark','denison-barb'],["Endler's livebearer",'endlers-livebearer'],['peppered corydoras','peppered-cory'],['mbuna','hongi-red-top'],['malawi','star-sapphire'],['CH44','thick-skin-hap'],['Pundamilia nyererei','nyererei']]){a.search(q);assert(a.row(id),q)}
 let count=0;for(const f of fish){assert.equal(a.search(f.name)[0].dataset.id,f.id,f.name);for(const q of f.aliases){a.search(q);assert(a.row(f.id),q);count++}}
 for(const [q,id] of Object.entries({ob:'ob-peacock',os:'oscar',bet:'betta',betta:'betta',yellowlab:'yellow-lab','yelow lab':'yellow-lab','peacok dragon':'dragon-blood',dragonbloodpeacock:'dragon-blood','haplochomis nyereri':'nyererei','P. nyererei':'nyererei','hap nyer':'nyererei',fronotsa:'frontosa','L-046':'zebra-pleco','L 46':'zebra-pleco','blu dolphin':'blue-dolphin','red zebra':'red-zebra','guppies':'guppy','angel fish':'angelfish','fighting fish':'betta','rose line shark':'denison-barb'})){
   assert.deepEqual(a.search(q).map(el=>el.dataset.id),[id],q)
 }
 for(const q of ['goldfish','xxzz','no such fish','L048','qwerty'])assert.equal(a.search(q).length,0,q);
 assert.equal(a.search('tetras').length,13);assert.equal(a.search('peacocks').length,9);assert.equal(a.search('mbuna').length,21);assert.equal(a.search('Malawi haps').length,12);
 a.search('Haplochromis nyererei');assert.equal(a.row('nyererei').children[1].children[1].textContent,'Haplochromis nyererei');
 a.search('');assert.equal(a.row('nyererei').children[1].children[1].textContent,fish.find(f=>f.id==='nyererei').detailOrigin);
 input.focus();a.search('yelow lab');input.emit('keydown',{key:'ArrowDown'});assert.equal(a.doc.activeElement,a.row('yellow-lab').children[2]);a.doc.emit('keydown',{key:'ArrowUp'});assert.equal(a.doc.activeElement,input);
 a.search('peacok dragon');input.emit('keydown',{key:'Enter'});assert.equal(a.elements['fish-strip'].children.length,8);
 console.log('PASS: all 141 common names first and '+count+' aliases found, typo and numeric code ranking, negatives and key navigation.');
 console.log('PASS: All 17 category filters, exact membership, reset, combined search, enter isolation, every name and first alias.');
 let prefixes=new Map();
 for(const f of fish)for(let n=1;n<=f.name.length;n++){
  const prefix=f.name.slice(0,n);if(!prefixes.has(prefix))prefixes.set(prefix,[]);
  prefixes.get(prefix).push(f.id)
 }
 for(const [q,expected] of prefixes){
  const found=new Set(a.search(q).map(row=>row.dataset.id));
  for(const id of expected)assert(found.has(id),q+' failed for '+id)
 }
 console.log('PASS: '+prefixes.size+' partial queries cover all names from the first letter.');
 const matchesByGroup=new Map();for(let f of fish){if(!matchesByGroup.has(f.group))matchesByGroup.set(f.group,[]);matchesByGroup.get(f.group).push(f.id)}
 for(const [label,expected] of matchesByGroup){
  const actual=a.search(label);
  assert.deepEqual(actual.map(x=>x.dataset.id).sort(),expected.slice().sort(),label);
  assert(groups(a).includes(label));verifyMenu(a,actual.filter(x=>x.className.includes('added')).length,expected.length);
 }
 for(const q of ['blu','blue','mbu','mbun','african cichlids','tetra','peacocks','cory','malawi haps','blue peacock','hap','chiclid','catfish']){
  const rows=a.search(q);assert(rows.length>1,q);verifyMenu(a,rows.filter(r=>r.className.includes('added')).length,rows.length)
 }
 assert.equal(a.search('mbu').length,21);assert.equal(a.search('yelo lab')[0].dataset.id,'yellow-lab');
 a.search('blue');assert(a.row('blue-dolphin').children[1].children[1].textContent.includes('Malawi · Haps'));
 assert(a.row('blue-dolphin').children[1].children[0].children.some(el=>el.tag==='mark'));
 let blueHits=a.search('blue').length;const scope=a.elements['fish-results'].children.find(h=>h.tag==='h2'&&h.textContent==='Malawi · Peacocks').children[0];
 scope.emit('click');assert.equal(input.value,'blue');assert.equal(picker.value,'Malawi · Peacocks');assert.equal(a.search('blue').length,2);
 reset.emit('click');assert.equal(a.search('blue').length,blueHits);
 clear.emit('click');choose('Tetras');a.search('guppy');let emptyMsg=a.elements['fish-results'].children[0];assert.equal(emptyMsg.children[0].textContent,'Search all groups');emptyMsg.children[0].emit('click');assert(a.row('guppy'));assert(reset.hidden);
 const undo=a.elements.undo;const initialProfile=a.elements.profile.textContent;
 for(const q of ['neon','oscar','red peacock','osca','cory','pundamilia nyererei']){input.focus();a.search(q);input.emit('keydown',{key:'Enter'});assert.equal(a.elements['fish-strip'].children.length,8);assert.notEqual(a.doc.activeElement,input)}
 input.focus();a.search('oscar');a.row('oscar').emit('click');assert.equal(a.elements['fish-strip'].children.length,8);
 a.click('oscar');assert.equal(a.doc.activeElement,input);assert.equal(a.elements['notice-text'].textContent,'Added Oscar');
 clear.emit('click');for(let letter of 'guppy')a.search(input.value+letter);assert.equal(input.value,'guppy');assert(a.row('guppy'));
 undo.emit('click');a.flush();assert.equal(input.value,'guppy');assert.equal(a.elements.profile.textContent,initialProfile);
 a.search('yellow lab');a.click('yellow-lab');assert.equal(a.elements['fish-strip'].children.length,7);undo.emit('click');a.flush();
 assert.equal(a.elements.profile.textContent,initialProfile);clear.emit('click');assert.deepEqual(verifyMenu(a,8).slice(0,8).map(r=>r.dataset.id),fish.slice(0,8).map(f=>f.id));
 a.close();a.open();input.focus();input.emit('focus');assert(!a.elements['recent-searches'].hidden);a.elements['recent-list'].children[0].emit('click');assert.equal(input.value,'yellow lab');
 clear.emit('click');a.elements['clear-recent'].emit('click');assert(a.elements['recent-searches'].hidden);assert(!local.has('aquarium.queries.v1'));
 console.log('PASS: every category typed, headings and context, drill down, clear scope, safe Search, explicit changes, Undo, consecutive searches, recent recall/clear.');
 const mixed=a.search('peacock');assert(mixed.length>2);verifyMenu(a,2,mixed.length);
 a.search('');a.elements['fish-results'].scrollTop=412;
 a.click('nyererei');assert.equal(a.elements['fish-results'].scrollTop,412);
 assert.equal(verifyMenu(a,9)[8].dataset.id,'nyererei');
 a.click('nyererei');verifyMenu(a,8);
 a.search('afra');assert.deepEqual(groups(a),['Malawi · Mbuna']);
 a.click('afra');clear.emit('click');verifyMenu(a,9);a.search('afra');assert.deepEqual(groups(a),['Selected']);
 a.click('afra');clear.emit('click');verifyMenu(a,8);
 a.search('');verifyMenu(a,8);
 console.log('PASS: Full catalog on opening, collection order, A–Z within groups, mixed search, add/remove, scroll position, clearing filter.');
 
 assert.equal(a.search('demasoni')[0].dataset.id,'demasoni');assert(a.row('demasoni').children[2].attrs['aria-label'].startsWith('Add '));
 a.click('demasoni');assert.equal(a.elements['fish-strip'].children.length,9);assert.equal(a.visible().length,7);assert.equal(a.elements.pages.hidden,false);assert(a.row('demasoni').children[2].attrs['aria-label'].startsWith('Remove '));assert(a.elements.profile.textContent.includes('Demasoni'));
 assert.equal(a.search('Haplochromis nyererei')[0].dataset.id,'nyererei');assert.equal(a.search('Pundamilia nyererei')[0].dataset.id,'nyererei');
 a.search('Chindongo saulosi');assert.equal(a.row('saulosi').children[2].attrs['aria-label'],'Add Saulosi');a.click('saulosi');assert.equal(a.elements['fish-strip'].children.length,10);
 a.search('venzstus');assert(a.row('venustus'),'typo should match');
 a.search('xyz unknown species');assert.equal(a.elements['fish-results'].children.length,1);assert(a.elements['fish-results'].children[0].textContent.includes('No matching fish'));
 a.search('neon tetra');a.click('neon-tetra');assert.equal(a.elements['fish-strip'].children.length,11);assert(a.elements.profile.textContent.includes('Neon Tetra'));
 a.search('neon tetra');assert(a.row('neon-tetra').children[2].attrs['aria-label'].startsWith('Remove '));a.close();
 let saved=JSON.parse(local.get('aquarium.collection.v1'));assert.equal(saved.ids.length,11);assert.equal(saved.selected,'neon-tetra');
 // Browsing the tray does not select another fish, mutate saved selection or hide items.
 let selected=a.elements.profile.textContent;
 a.elements['tray-prev'].emit('click');a.flush();assert.equal(a.visible().length,8);assert.equal(a.elements.hits.scrollLeft,0);assert.equal(a.elements.profile.textContent,selected);
 a.elements['tray-next'].emit('click');a.flush();assert(a.elements.hits.scrollLeft>0);assert.equal(a.elements.profile.textContent,selected);
 assert.equal(JSON.parse(local.get('aquarium.collection.v1')).selected,'neon-tetra');
 // Direct native scroll and actual tile click.
 a.elements.hits.scrollLeft=0;a.elements.hits.emit('scroll');a.flush();assert.equal(a.elements.profile.textContent,selected);
 a.elements['fish-strip'].children[0].emit('click');a.flush();assert(a.elements.profile.textContent.includes('Yellow Lab'));
 a.elements['hero-gesture'].emit('pointerdown',{pointerId:1,clientX:250,clientY:140});a.elements['hero-gesture'].emit('pointerup',{pointerId:1,clientX:110,clientY:140});a.flush();assert(a.elements.profile.textContent.includes('Yellowtail Acei'));
 const swipe=a.elements['hero-gesture'];
 const pos=(x,y=120)=>({pointerId:5,clientX:x,clientY:y});
 const first=a.canvas.toBuffer('image/png');
 swipe.emit('pointerdown',pos(310));swipe.emit('pointermove',pos(198));a.flush();
 assert(!a.canvas.toBuffer('image/png').equals(first));assert(a.elements.profile.textContent.includes('Yellowtail Acei'));
 swipe.emit('pointercancel',pos(195));a.flush();assert(a.canvas.toBuffer('image/png').equals(first));
 swipe.emit('pointerdown',pos(300));swipe.emit('pointermove',pos(180));a.flush();swipe.emit('pointerup',pos(298));a.flush();
 assert(a.elements.profile.textContent.includes('Yellowtail Acei'));
 swipe.emit('pointerdown',pos(90));swipe.emit('pointermove',pos(280));swipe.emit('pointerup',pos(280));a.flush();assert(a.elements.profile.textContent.includes('Yellow Lab'));
 swipe.emit('pointerdown',pos(120));swipe.emit('pointerup',pos(190,280));a.flush();assert(a.elements.profile.textContent.includes('Yellow Lab'));
 const buttons=a.elements['fish-strip'].children;
 buttons[2].emit('click');buttons[7].emit('click');buttons[8].emit('click');a.flush();
 assert(a.elements.profile.textContent.includes('Demasoni'));
 buttons[8].emit('keydown',{key:'ArrowDown'});a.flush();assert(a.elements.profile.textContent.includes('Saulosi'));
 buttons[9].emit('keydown',{key:'ArrowRight'});a.flush();assert(a.elements.profile.textContent.includes('Neon Tetra'));
 buttons[1].emit('click');a.flush();
 console.log('PASS: drag feedback, cancel, reversal, swipe direction, vertical guard, rapid taps, keyboard geometry.');
 // Recreate app from stored collection; no reset to default.
 let b=await start();assert.equal(b.elements['fish-strip'].children.length,11);assert(b.elements.profile.textContent.includes('Yellowtail Acei'));b.open();verifyMenu(b,11);b.search('');b.click('neon-tetra');assert.equal(b.elements['fish-strip'].children.length,10);
 // Remove all fish from current list, then add again.
 while(b.elements['fish-strip'].children.length){b.search('');let item=b.elements['fish-results'].children.find(x=>x.dataset.id);assert(item);b.click(item.dataset.id)}
 verifyMenu(b,0);assert.equal(b.elements.empty.hidden,false);assert.equal(JSON.parse(local.get('aquarium.collection.v1')).ids.length,0);
 b.search('oscar');b.click('oscar');assert.equal(b.elements['fish-strip'].children.length,1);assert.equal(b.elements.empty.hidden,true);b.close();
 // Add every species, switch viewport and pages.
 b.open();for(let f of fish){if(f.id==='oscar')continue;b.search(f.name);assert(b.row(f.id),f.name);b.click(f.id)}
 assert.equal(b.elements['fish-strip'].children.length,fish.length);b.search('');verifyMenu(b,141);b.close();
 b.app.clientWidth=320;b.app.clientHeight=568;b.win.emit('resize');b.flush();assert(b.visible().every(el=>parseFloat(el.style.top)+parseFloat(el.style.height)<=parseFloat(b.elements.hits.style.height)+.1));
 const keep=b.elements.profile.textContent;
 for(let i=0;i<20;i++)b.elements['tray-next'].emit('click');b.flush();
 assert(b.visible().some(x=>x.attrs['aria-label']==='Rainbow Shark'));assert.equal(b.elements.profile.textContent,keep);
 for(let i=0;i<20;i++)b.elements['tray-prev'].emit('click');b.flush();assert.equal(b.elements.hits.scrollLeft,0);assert.equal(b.elements.profile.textContent,keep);
 
 const track=b.elements['rail-track'];track.getBoundingClientRect=()=>({left:55,width:170});
 track.emit('pointerdown',pos(58));track.emit('pointermove',pos(222));track.emit('pointerup',pos(222));b.flush();
 assert.equal(track.attrs['aria-valuenow'],track.attrs['aria-valuemax']);assert.equal(b.elements.profile.textContent,keep);
 track.emit('keydown',{key:'Home'});b.flush();assert.equal(b.elements.hits.scrollLeft,0);
 track.emit('pointerdown',pos(141));track.emit('pointercancel',pos(141));b.flush();
 assert.equal(b.elements.hits.style.scrollSnapType,'');assert.equal(b.elements.profile.textContent,keep);
 console.log('PASS: rail drag, keyboard, cancel, independent selection.');
 // Verify unable-to-save status is honest.
 let d=await start({deny:true,reduce:true});d.open();assert(d.elements['manager-status'].textContent.includes('cannot save'));d.search('betta');d.click('betta');assert.equal(d.elements['fish-strip'].children.length,9);
 d.search('Haplochromis nyererei');d.elements['fish-search'].emit('keydown',{key:'Enter'});d.flush();assert.equal(d.elements['fish-strip'].children.length,9);d.click('nyererei');assert(d.elements.profile.textContent.includes('Nyererei Cichlid'));
 d.elements['fish-search'].emit('keydown',{key:'Enter'});d.flush();assert.equal(d.elements['fish-strip'].children.length,10);
 const old=console.error;let logged=false;console.error=()=>logged=true;
 let fail=await start({storage:new Map(),failArt:true});console.error=old;
 assert(logged&&!fail.elements.fallback.hidden);assert.equal(fail.elements['fallback-name'].textContent,'Yellow Lab');
 fail.elements['fallback-prev'].emit('click');assert.equal(fail.elements['fallback-name'].textContent,'Rainbow Shark');
 fail.elements['fallback-next'].emit('click');assert.equal(fail.elements['fallback-name'].textContent,'Yellow Lab');
 console.log('PASS: custom grid, all groups, Back, Escape, arrows, filter and search resets, fallback arrows');
 console.log('PASS: 141-item offline bundle; search, aliases, typo matching, no-result, add/remove, empty state, storage restore/denial, all 141 added, independent continuous tray, swipe, resizing, reduced motion.');
}
