// Each journey starts from an isolated collection and search history.
const assert = require('node:assert/strict');
const {start, fish} = require('./fixture.cjs');
const tests = [];
const test = (id, title, run) => tests.push({id, title, run});
const collection = 'aquarium.collection.v1';

async function open(storage = new Map()) {
  const app = await start({storage});
  app.open();
  const {elements: e, doc, flush, tick} = app;
  const q = e['fish-search'], list = e['fish-results'];
  const rows = () => list.children.filter(el => el.dataset.id);
  const ids = () => rows().map(el => el.dataset.id).sort();
  const saved = () => JSON.parse(storage.get(collection));
  const tap = el => {
    assert(el && !el.hidden && !el.disabled, 'Expected an available control');
    el.emit('click', {detail: 1});
    flush();
  };
  function focus() {
    if(doc.activeElement !== q) { q.focus(); q.emit('focus'); flush(); }
  }
  function search(text) { focus(); app.search(text); flush(); return ids(); }
  function group(name) {
    tap(e['fish-group']);
    tap(e['group-list'].children.find(b => b.value === name));
  }
  function restore() {
    assert(!e.notice.hidden, 'Undo is unavailable');
    tap(e.undo);
  }
  return {app, e, q, list, rows, ids, saved, tap, focus, search, group, restore, tick, storage};
}

test('S1','Natural color search finds the same fish', ({search}) => {
  const plain = search('blue');
  assert(plain.length > 1);
  assert.deepEqual(search('blue fish'), plain);
});
test('S2','Compound group names accept “and”', ({search}) => {
  const bad = [];
  for (const group of new Set(fish.map(f => f.group).filter(name => name.includes('&')))) {
    const expected = fish.filter(f => f.group === group).map(f => f.id).sort();
    if (JSON.stringify(search(group.replaceAll('&','and'))) !== JSON.stringify(expected)) bad.push(group);
  }
  assert.equal(bad.length, 0, 'Missed '+bad.join(', '));
});
test('S3','Alternate spacing works in group names', ({search}) => {
  const expected = search('livebearers');
  assert(expected.length);
  assert.deepEqual(search('live bearers'), expected);
});
test('S4','Enter confirms a lookup without editing the tank', ({search, q, e, storage}) => {
  const before = storage.get(collection);
  assert.deepEqual(search('Haplochromis nyererei'), ['nyererei']);
  q.emit('keydown',{key:'Enter'});
  assert.equal(storage.get(collection), before);
  assert.equal(e['fish-strip'].children.length, 8);
});
test('G1','A filtered picker distinguishes groups with no matches', ({search,tap,e}) => {
  assert.deepEqual(search('guppy'), ['guppy']);
  tap(e['fish-group']);
  const options = e['group-list'].children;
  const live = options.find(b => b.value === 'Livebearers');
  assert(live && !live.hidden && !live.disabled);
  const empty = options.find(b => b.value === 'Tetras');
  assert(!empty || empty.hidden || empty.disabled || empty.attrs['aria-disabled']==='true'
    || /no matches|\b0\b/i.test(empty.textContent), 'Tetras looks selectable for guppy');
});
test('G2','Cancel group selection preserves search and position', ({search, list, tap, e, ids, q}) => {
  const matches = search('blue');
  list.scrollTop = 186;
  tap(e['fish-group']); tap(e['group-back']);
  assert.equal(q.value,'blue');
  assert.deepEqual(ids(),matches);
  assert.equal(list.scrollTop,186);
});
test('G3','Leaving a group returns to the prior browse position', ({list,tap,e,group}) => {
  list.scrollTop = 4500;
  group('Tetras');
  tap(e['group-reset']);
  assert.equal(list.scrollTop,4500);
});
test('G4','Clear search restores the prior browse position', ({list,tap,search,e}) => {
  list.scrollTop = 2100;
  search('oscar');
  tap(e['search-clear']);
  assert.equal(list.scrollTop,2100);
});
test('G5','Broaden a failed search without retyping', ({group,search,ids,tap,list,q}) => {
  group('Tetras');
  assert.equal(search('guppy').length,0);
  tap(list.children[0].children[0]);
  assert.equal(q.value,'guppy');
  assert.deepEqual(ids(),['guppy']);
});
test('E1','Add two fish from a typed category without starting over', ({search,app,ids,saved}) => {
  const scope = search('Tetras');
  assert.equal(scope.length,13);
  app.click('cardinal-tetra');
  assert.equal(ids().length,scope.length,'Typed category changed after the first add');
  assert.deepEqual(ids(),scope);
  app.click('neon-tetra');
  assert.deepEqual(ids(),scope);
  assert(saved().ids.includes('neon-tetra') && saved().ids.includes('cardinal-tetra'));
});
test('E2','Picker category survives consecutive additions', ({group,app,ids,saved}) => {
  group('Tetras');
  const scope = ids();
  assert.equal(scope.length,13);
  for(const id of ['cardinal-tetra','neon-tetra']) {
    app.click(id);
    assert.deepEqual(ids(),scope);
    assert(saved().ids.includes(id));
  }
});
test('E3','Keep the scientific name and group after adding', ({group,search,q,app,ids}) => {
  group('Tetras');
  search('Paracheirodon axelrodi');
  app.click('cardinal-tetra');
  assert.equal(q.value,'Paracheirodon axelrodi');
  assert.deepEqual(ids(),['cardinal-tetra']);
});
test('E4','Removing a match preserves query and list position', ({search,app,list,q,ids}) => {
  const before = search('blue');
  list.scrollTop = 120;
  app.click('electric-blue-hap');
  assert.equal(q.value,'blue');
  assert.deepEqual(ids(),before);
  assert.equal(list.scrollTop,120);
});
test('E5','Repeated first-row activation cannot remove an unrelated fish', ({search,rows,tap,saved,tick}) => {
  const initial = rows().slice(0,8).map(row => row.dataset.id);
  assert.deepEqual(search('oscar'),['oscar']);
  tap(rows()[0].children[2]);
  assert(saved().ids.includes('oscar'));
  tick(95);
  // Reacquire the first action. Reusing the original DOM node masks retargeting.
  const next = rows()[0]?.children[2];
  if(next && !next.hidden && !next.disabled) tap(next);
  assert.deepEqual(initial.filter(id => !saved().ids.includes(id)), []);
});
test('U1','Undo two successive edits in reverse order', ({group,app,restore,saved}) => {
  group('Tetras');
  app.click('neon-tetra');
  app.click('cardinal-tetra');
  restore();
  assert(saved().ids.includes('neon-tetra') && !saved().ids.includes('cardinal-tetra'));
  restore();
  assert.deepEqual(saved().ids,fish.slice(0,8).map(f=>f.id));
});
test('U2','Immediate close and reopen retains recovery', ({search,app,restore,saved}) => {
  search('oscar'); app.click('oscar');
  app.close(); app.open(); restore();
  assert(!saved().ids.includes('oscar'));
});
test('R1','A recent lookup restores its category', ({group,search,q,tap,e,focus,ids}) => {
  group('Malawi · Peacocks');
  const expected = search('blue');
  assert.equal(expected.length,2);
  q.emit('keydown',{key:'Enter'});
  tap(e['search-clear']); tap(e['group-reset']); focus();
  assert(!e['recent-searches'].hidden);
  tap(e['recent-list'].children[0]);
  assert.deepEqual(ids(),expected);
});
test('R2','Recents return after the notice expires without refocusing', ({app,search,q,tick,e}) => {
  search('oscar'); app.click('oscar');
  if (q.value) e['search-clear'].emit('click');
  tick(6000); app.flush();
  assert.equal(app.doc.activeElement,q);
  assert(!e['recent-searches'].hidden,'Recents did not return');
});
test('P1','Reload restores the exact selection and collection', async ({search,app,storage,saved}) => {
  search('oscar'); app.click('oscar'); app.close();
  const expected = saved();
  const fresh = await open(storage);
  assert.equal(expected.selected,'oscar');
  assert(fresh.e.profile.textContent.includes('Oscar'));
  assert.deepEqual(fresh.rows().slice(0,9).map(x=>x.dataset.id), expected.ids);
});
test('P2','Immediate reopen preserves a browse session', ({search,group,list,app,ids,q}) => {
  group('Malawi · Mbuna');
  const expected = search('zebra');
  assert(expected.length);
  app.close(); app.open();
  assert.equal(q.value,'zebra');
  assert.deepEqual(ids(),expected);
});

test('F1','Clearing a submitted query never grabs keyboard focus', ({app,search,q,tap,e}) => {
 search('Oscar');q.emit('keydown',{key:'Enter'});
 assert.notEqual(app.doc.activeElement,q);
 tap(e['search-clear']);assert.equal(q.value,'');assert.notEqual(app.doc.activeElement,q);
});
test('F2','Recent search controls do not reopen an inactive keyboard', ({app,search,q,tap,e,focus}) => {
 search('Oscar');q.emit('keydown',{key:'Enter'});tap(e['search-clear']);q.blur();focus();
 const chip=e['recent-list'].children[0];chip.focus();tap(chip);
 assert.equal(q.value,'Oscar');assert.notEqual(app.doc.activeElement,q);
 tap(e['search-clear']);q.blur();focus();e['clear-recent'].focus();tap(e['clear-recent']);
 assert.notEqual(app.doc.activeElement,q);
});
test('F3','Clearing while typing keeps the active input', ({app,search,q,tap,e}) => {
 search('Oscar');tap(e['search-clear']);assert.equal(q.value,'');assert.equal(app.doc.activeElement,q);
});
module.exports = {open, tests};
