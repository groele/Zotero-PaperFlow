const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../chrome/content/scripts/options.js'), 'utf8');

function workspace() {
  const events = new Map(), renders = [], errors = [], saves = [];
  const target = () => ({
    dataset: {}, addEventListener(type, fn) {
      const previous = events.get(type);
      events.set(type, previous ? (...args) => { previous(...args); return fn(...args); } : fn);
    },
    removeEventListener() {}, setAttribute(key, value) { this[key] = value; }
  });
  const status = target();
  const views = ['view-dashboard','view-manuscripts','view-submissions'].map(id => ({
    id, classList: { toggle(key, on) { if (key === 'active') this.active = on; } }
  }));
  const active = () => views.find(v => v.classList.active)?.id;
  const document = {
    ...target(), readyState:'interactive',
    getElementById: id => id === 'workspace-load-status' ? status : null,
    querySelectorAll: selector => selector === '.content-view' ? views : [],
    querySelector: () => null
  };
  let resolve, reject;
  const loading = new Promise((yes,no) => { resolve = yes; reject = no; });
  const context = {
    ...target(), document, console: {error: (...args) => errors.push(args)},
    storage: {loadAll: () => loading, saveAll: async db => saves.push(db)},
    resolvePreferredLanguage: () => 'en', t: key => key, applyThemePreference() {}, applyLanguage() {},
    normalizeSubmissionStatuses: () => false, clearUnacceptedPublicationLinks: () => false,
    syncManuscriptStatusesFromSubmissions: () => false,
    setupSubmissionSearch() {}, setupJournalPortalListeners() {},
    ZoteroBridge: {getPref: () => 'view-manuscripts'},
    renderDashboard() {},
    renderKanban() { if (active() === 'view-manuscripts') renders.push(context.db.manuscripts); },
    renderSubmissions() { if (active() === 'view-submissions') renders.push(context.db.submissions); },
    async renderSettings() {}
  };
  context.window = context;
  vm.runInNewContext(source, context);
  const ready = events.get('DOMContentLoaded')();
  return {context, views, active, renders, errors, saves, status, resolve, reject, ready, events};
}

test('slow load remembers the last selected view and paints the loaded data once', async () => {
  const w = workspace();
  assert.equal(w.status.textContent,'workspaceLoading');
  assert.ok(w.views.every(v => v.inert));
  w.context.activateWorkspaceView('view-manuscripts');
  w.context.activateWorkspaceView('view-submissions');
  assert.deepEqual(w.renders,[]);
  const data = {manuscripts:[],submissions:[{id:'saved'}]};
  w.resolve(data);
  await w.ready;
  assert.equal(w.active(),'view-submissions');
  assert.deepEqual(w.renders,[data.submissions]);
  assert.ok(w.views.every(v => !v.inert));
  assert.equal(w.status.hidden,true);
  assert.deepEqual(w.errors,[]);
  assert.deepEqual(w.saves,[]);
});

test('an initialized empty library respects the default view and does not need a write', async () => {
  const w = workspace();
  w.resolve({manuscripts:[],submissions:[]});
  await w.ready;
  assert.equal(w.active(),'view-manuscripts');
  assert.deepEqual(w.renders,[[]]);
  assert.deepEqual(w.saves,[]);
  assert.deepEqual(w.errors,[]);
});

test('a failed or incomplete load leaves a visible error and never synthesizes empty data',async()=>{
  for(const failure of [new Error('read failed'),null,{}]){
    const w=workspace();
    if(failure instanceof Error) w.reject(failure);
    else w.resolve(failure);
    await w.ready;
    w.context.activateWorkspaceView('view-submissions');
    assert.equal(w.status.role,'alert');
    assert.equal(w.status.hidden,false);
    assert.equal(w.status.textContent,'workspaceLoadFailed');
    assert.ok(w.views.every(v=>v.inert));
    assert.equal(w.context.db,null);
    assert.deepEqual(w.renders,[]);
    assert.deepEqual(w.saves,[]);
    assert.equal(w.errors.length,1);
    if(failure instanceof Error) assert.equal(w.errors[0][1],failure);
  }
});

test('a closed workspace does not render a late load',async()=>{
  const w=workspace();
  w.events.get('unload')();
  w.resolve({manuscripts:[],submissions:[]});
  await w.ready;
  assert.equal(w.context.db,null);
  assert.deepEqual(w.renders,[]);
  assert.deepEqual(w.saves,[]);
});
