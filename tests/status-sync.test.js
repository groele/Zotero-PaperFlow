const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createHostContext } = require('./readonly-host');

function statusFixture(tags, save) {
  const { context, prefs } = createHostContext();
  prefs['extensions.researchflow.syncStatusTags'] = true;
  const item = {
    key: 'TAGS1', isRegularItem: () => true, isEditable: () => true,
    getTags: () => [...tags].map(([tag, type]) => ({ tag, type })),
    removeTag: tag => tags.delete(tag), addTag: (tag, type) => tags.set(tag, type),
    saveTx: save
  };
  return status => context.Zotero.ResearchFlow.syncStatusTagToItem(item, status);
}

test('status sync replaces only known plugin labels and skips unchanged writes', async () => {
  const tags = new Map([['RF/team', 1], ['PaperFlow/notes', 0], ['ResearchFlow/proposal', 1],
    ['RF/01-选题大纲', 0], ['ResearchFlow/03-已正式投稿', 0]]);
  let writes = 0;
  const sync = statusFixture(tags, async () => { writes++; });
  assert.equal(await sync('published'), true);
  assert.deepEqual([...tags], [['RF/team', 1], ['PaperFlow/notes', 0],
    ['ResearchFlow/proposal', 1], ['PaperFlow/07-已正式发表', 0]]);
  assert.equal(await sync('published'), true);
  assert.equal(writes, 1);
  assert.equal(await sync('unknown'), false);
  assert.equal(await sync('constructor'), false);
  assert.equal(writes, 1);
  assert.equal(tags.has('PaperFlow/07-已正式发表'), true);
});

test('failed status sync restores the previous label type without discarding unrelated edits', async () => {
  const tags = new Map([['PaperFlow/01-选题大纲', 1]]);
  const sync = statusFixture(tags, async () => {
    tags.set('concurrent edit', 0);
    throw Error('save failed');
  });
  assert.equal(await sync('submitted'), false);
  assert.equal(tags.get('PaperFlow/01-选题大纲'), 1);
  assert.equal(tags.get('concurrent edit'), 0);
  assert.equal(tags.has('PaperFlow/03-已正式投稿'), false);
});

test('queued status updates recheck the outcome of the preceding write', async () => {
  const tags = new Map();
  let writes = 0, release;
  const blocked = new Promise(resolve => { release = resolve; });
  const sync = statusFixture(tags, async () => {
    if (++writes === 1) { await blocked; throw Error('first write failed'); }
  });
  const first = sync('submitted');
  const retry = sync('submitted');
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(writes, 1);
  release();
  assert.deepEqual(await Promise.all([first, retry]), [false, true]);
  assert.equal(writes, 2);
  assert.deepEqual([...tags], [['PaperFlow/03-已正式投稿', 0]]);
});

function noteFixture() {
  const ctx = createHostContext();
  const item = { id: 1, key: 'ITEM1', libraryID: 1, isRegularItem: () => true, isEditable: () => true,
    getNotes: () => ctx.savedNotes.map((_, i) => i), getAttachments: () => [], getCreators: () => [],
    getField: () => 'Test Paper' };
  ctx.context.Zotero.Items.get = i => ctx.savedNotes[i];
  ctx.context.Zotero.Libraries = {userLibraryID:1,getAll:()=>[{id:1}]};
  ctx.context.Zotero.Items.getByLibraryAndKey = (id,key) => id === item.libraryID && key === item.key ? item : null;
  function child(html, tagged = true) {
    return { isNote: () => true, isEditable: () => true, parentItemID: 1, libraryID: 1,
      hasTag: name => tagged && name === 'ResearchFlow', getNote: () => html,
      setNote: value => { html = value; }, saveTx: async () => {} };
  }
  return { ...ctx, child, item, sync: () => ctx.context.Zotero.ResearchFlow.syncManuscriptToChildNote(item) };
}

test('a mention of PaperFlow in a personal note does not authorize replacing it', async () => {
  const { child, savedNotes, sync } = noteFixture();
  const personal = child('<p>Use Zotero PaperFlow for the report</p>');
  savedNotes.push(personal);
  const generated = await sync();
  assert.ok(generated && generated !== personal);
  assert.equal(personal.getNote(), '<p>Use Zotero PaperFlow for the report</p>');
  const copy = child(generated.getNote(), false);
  const managed = child(generated.getNote());
  savedNotes.splice(0, savedNotes.length, copy, managed);
  assert.equal(await sync(), managed);
  savedNotes.push(child(generated.getNote()));
  assert.equal(await sync(), null);
  assert.equal(savedNotes.length, 3);
});

test('note sync rechecks the parent after loading metadata and rolls back a failed note save', async () => {
  const { child, savedNotes, sync, item } = noteFixture();
  const initial = await sync();
  const original = initial.getNote().replace('Test Paper', 'Old Report');
  const managed = child(original);
  savedNotes.splice(0, savedNotes.length, managed);
  let saves = 0;
  managed.saveTx = async () => { saves++; throw Error('save failed'); };
  assert.equal(await sync(), null);
  assert.equal(managed.getNote(), original);
  assert.equal(saves, 1);
  const pending = sync();
  item.deleted = true;
  assert.equal(await pending, null);
  assert.equal(saves, 1);
});

test('sync selects the exact library and key independent of order and rejects stale explicit selections', async () => {
  const { context, item, sync, savedNotes } = noteFixture()
  const host = context.Zotero.ResearchFlow
  const own = {id:'own',zoteroItemKey:item.key,zoteroLibraryID:'1',title:'Right manuscript'}
  const other = {...own,id:'other',zoteroLibraryID:42,title:'Other library'}
  const legacy = {id:'old',zoteroItemKey:item.key,title:'Old manuscript'}
  for (const manuscripts of [[other,legacy,own],[own,other]]) {
    host.loadDatabase = async () => ({manuscripts})
    const note = await sync()
    assert.match(note.getNote(), /Right manuscript/)
    assert.doesNotMatch(note.getNote(), /Other library|Old manuscript/)
    savedNotes.length = 0
    assert.equal(await host.syncManuscriptToChildNote(item,other),null)
  }
  host.loadDatabase = async () => ({manuscripts:[{...own,zoteroLibraryID:42}]})
  assert.equal(await host.syncManuscriptToChildNote(item,own),null)
  assert.equal(savedNotes.length,0)
})

test('sync refuses ambiguous keys, ambiguous DOI, malformed IDs and unbound or foreign DOI matches',async()=>{
  const {context,item,sync,savedNotes}=noteFixture()
  item.getField = field => field === 'DOI' ? '10.1000/Shared' : 'Article'
  const key = {id:'a',zoteroItemKey:item.key,title:'A',zoteroLibraryID:1}
  const doi = {id:'d',doi:'10.1000/shared',title:'DOI'}
  for(const manuscripts of [
    [key,{...key,id:'b'}],[doi,{...doi,id:'d2'}],[{...doi,zoteroLibraryID:2}],
    [{...doi,zoteroUnbound:true}],[{...key,zoteroUnbound:true}],
    ...[0,'NaN',false,'',-1,[]].map(zoteroLibraryID=>[{...key,zoteroLibraryID}])
  ]){
    context.Zotero.ResearchFlow.loadDatabase=async()=>({manuscripts})
    assert.equal(await sync(),null)
  }
  assert.equal(savedNotes.length,0)
  context.Zotero.ResearchFlow.loadDatabase=async()=>({manuscripts:[doi]})
  assert.match((await sync()).getNote(),/DOI/)
})

test('legacy bindings require a unique library match even on a direct item-pane sync',async()=>{
  const {context,item,sync,savedNotes}=noteFixture()
  const group = {...item,libraryID:77}
  context.Zotero.Libraries={userLibraryID:1,getAll:()=>[{id:1},{id:77}]}
  context.Zotero.Items.getByLibraryAndKey=id=>id===1?item:group
  assert.equal(await sync(),null)
  assert.equal(savedNotes.length,0)
  context.Zotero.Items.getByLibraryAndKey=id=>id===1?null:group
  assert.equal(await sync(),null)
  assert.ok(await context.Zotero.ResearchFlow.syncManuscriptToChildNote(group))
})

test('a legacy key needs complete library enumeration and a readable item table',async()=>{
  const {context,sync,savedNotes}=noteFixture()
  const z=context.Zotero
  for(const getAll of [undefined,()=>null,()=>[],()=>{throw Error('busy')}]){
    z.Libraries.getAll=getAll
    assert.equal(await sync(),null)
  }
  z.Libraries.getAll=()=>[{id:1}]
  delete z.Items.getByLibraryAndKey
  assert.equal(await sync(),null)
  assert.equal(savedNotes.length,0)
})
