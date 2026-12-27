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
