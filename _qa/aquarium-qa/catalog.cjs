// Product-level assertions for the reading and discovery flows.
const assert=require('node:assert/strict');
const {start,fish}=require('./fixture.cjs');
const key='aquarium.collection.v1';
(async()=>{
 const storage=new Map(),a=await start({storage,navigation:true}),e=a.elements;
 const listed=q=>a.search(q).map(r=>r.dataset.id);
 const tap=b=>{b.emit('click');a.flush()};
 const wait=async()=>{await new Promise(r=>setImmediate(r));a.flush()};
 const subtitle=id=>a.row(id).children[1].children[1].textContent;
 assert(fish.every(f=>f.cm>0&&f.scientific&&f.regions.length), 'Missing length, classification or region');
 assert(new Set(fish.slice(0,8).map(f=>f.group)).size>=4);
 a.open();
 for(const f of fish)assert.equal(subtitle(f.id),f.detailOrigin,f.name);
 const south=listed('South American cichlid');
 assert(south.includes('oscar')&&!south.includes('flowerhorn')&&!south.includes('salvini-cichlid'));
 assert(!listed('South America').includes('red-wagtail-platy'));
 assert(listed('African').includes('upside-down-catfish'));
 assert(listed('bright yellow').includes('yellow-lab'));
 assert(listed('algae eater').includes('otocinclus'));
 assert(listed('bottom feeders').includes('sterbai-cory'));
 assert(listed('freshwater fish').length===141);
 console.log('PASS  Regions, traits and consistent subtitles across the catalog');
 listed('Astronotus ocellatus');
 const origin=subtitle('oscar');
 e['fish-results'].scrollTop=55;
 tap(a.row('oscar').children[1]);
 assert(!e.preview.hidden&&e['peek-text'].textContent.includes('Oscar'));
 assert(!storage.has(key));assert.equal(a.win.history.state.depth,2);
 a.win.history.back();await wait();
 assert(e.preview.hidden);assert.equal(e['fish-results'].scrollTop,55);
 assert.equal(e['fish-search'].value,'Astronotus ocellatus');
 tap(a.row('oscar').children[1]);tap(e['keep-fish']);await wait();
 assert.equal(subtitle('oscar'),origin);
 const saved=()=>JSON.parse(storage.get(key));assert.equal(saved().ids.length,9);
 tap(a.row('oscar').children[1]);await wait();a.tick(500);
 assert(e.manager.hidden);assert.equal(e.reading.dataset.id,'oscar');
 tap(e.after);assert.equal(saved().selected,'yellow-lab');
 a.open();tap(a.row('oscar').children[1]);await wait();a.tick(500);
 assert.equal(saved().selected,'oscar');assert.equal(saved().ids.length,9);
 console.log('PASS  Preview, browser Back, explicit add, wrap and direct jump');
 for(const [w,h] of [[320,568],[360,640],[390,708],[412,915],[568,320],[640,360],[844,390],[768,1024],[1024,768],[1363,936],[1920,1080]]){
  for(const n of [1,8,9,141]){
   const l=a.renderer.layout(a.canvas.getContext('2d'),w,h,fish.slice(0,n));
   assert(l.tiles[0].labelSize>=11.5&&l.profile.bodySize>=14);
   assert(l.tray.y+l.tray.h<=h&&l.tray.y-l.titleY>95,w+'×'+h);
   assert(l.heroFish.h>=68);
  }
 }
 const broken=await start({storage:new Map(),failArt:'art-sprite'});
 assert(broken.elements.fallback.hidden&&!broken.elements.gear.disabled);
 assert.equal(broken.elements.boot.textContent,'Artwork unavailable');
 broken.open();broken.search('Oscar');broken.click('oscar');broken.close();assert(broken.elements.boot.hidden);
 console.log('PASS  44 layouts and single-sheet failure recovery');
})().catch(err=>{console.error(err);process.exitCode=1});
