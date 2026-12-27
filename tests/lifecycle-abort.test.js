const { test } = require('node:test');
const assert = require('node:assert/strict');
const { buildSync } = require('esbuild');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..');

function makeEventTarget(id = '') {
  const listeners = new Map();
  return {
    id,
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, v) {
        if (v === undefined) this._set.has(c) ? this._set.delete(c) : this._set.add(c);
        else if (v) this._set.add(c);
        else this._set.delete(c);
      },
      contains(c) { return this._set.has(c); }
    },
    dataset: {},
    style: {},
    attributes: {},
    isConnected: true,
    setAttribute(k, v) { this.attributes[k] = String(v); },
    getAttribute(k) { return this.attributes[k] ?? null; },
    removeAttribute(k) { delete this.attributes[k]; },
    addEventListener(type, fn, opts) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      const entry = { fn, capture: typeof opts === 'boolean' ? opts : Boolean(opts?.capture), signal: opts?.signal };
      listeners.get(type).add(entry);
      if (opts?.signal?.addEventListener) {
        opts.signal.addEventListener('abort', () => listeners.get(type)?.delete(entry), { once: true });
      }
    },
    removeEventListener(type, fn) {
      const set = listeners.get(type);
      if (!set) return;
      for (const entry of set) {
        if (entry.fn === fn) set.delete(entry);
      }
    },
    dispatchEvent(evt) {
      const e = typeof evt === 'string' ? { type: evt, stopPropagation() {}, preventDefault() {} } : evt;
      for (const entry of Array.from(listeners.get(e.type) || [])) {
        if (!entry.signal?.aborted) entry.fn(e);
      }
    },
    listenerCount(type) { return listeners.get(type)?.size || 0; },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    closest() { return null; },
    appendChild(child) { this.children = this.children || []; this.children.push(child); return child; },
    replaceChildren(...items) { this.children = [...items]; },
    remove() { this.isConnected = false; }
  };
}

function makeFakeTimers() {
  let nextId = 1;
  const timers = new Map();
  const intervals = new Map();
  const rafs = new Map();
  return {
    timers,
    intervals,
    rafs,
    setTimeout(fn, delay) { const id = nextId++; timers.set(id, { fn, delay }); return id; },
    clearTimeout(id) { timers.delete(id); },
    setInterval(fn, delay) { const id = nextId++; intervals.set(id, { fn, delay }); return id; },
    clearInterval(id) { intervals.delete(id); },
    requestAnimationFrame(fn) { const id = nextId++; rafs.set(id, fn); return id; },
    cancelAnimationFrame(id) { rafs.delete(id); },
    flushTimers() {
      for (const [id, entry] of Array.from(timers.entries())) {
        timers.delete(id);
        entry.fn();
      }
    }
  };
}

function loadCjsModule(relPath, extraGlobals = {}, external = []) {
  const result = buildSync({
    define: { __buildVersion__: JSON.stringify(require('../package.json').version) },
    entryPoints: [path.join(ROOT, relPath)],
    external,
    bundle: true,
    format: 'cjs',
    write: false,
    platform: 'node'
  });
  const context = {
    module: { exports: {} },
    exports: {},
    console,
    AbortController,
    AbortSignal,
    Date,
    Math,
    Set,
    Map,
    WeakMap,
    JSON,
    Promise,
    ...extraGlobals
  };
  context.globalThis = context;
  if (!context.window) context.window = context;
  vm.runInNewContext(result.outputFiles[0].text, context);
  return { exports: context.module.exports, context };
}

test('LifecycleScope aborts listeners, timers, intervals, animation frames, and child scopes', () => {
  const timers = makeFakeTimers();
  const { exports } = loadCjsModule('src/modules/ui-utils/lifecycle.ts', {
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout,
    setInterval: timers.setInterval,
    clearInterval: timers.clearInterval,
    requestAnimationFrame: timers.requestAnimationFrame,
    cancelAnimationFrame: timers.cancelAnimationFrame
  });
  const target = makeEventTarget('btn');
  let fired = 0;

  const parent = exports.createLifecycleScope();
  const child = parent.child();
  parent.on(target, 'click', () => { fired++; });
  parent.setTimeout(() => { fired++; }, 50);
  parent.setInterval(() => { fired++; }, 100);
  parent.raf(() => { fired++; });
  child.on(target, 'keydown', () => { fired++; });

  assert.equal(target.listenerCount('click'), 1);
  assert.equal(target.listenerCount('keydown'), 1);
  assert.equal(timers.timers.size, 1);
  assert.equal(timers.intervals.size, 1);
  assert.equal(timers.rafs.size, 1);

  parent.abort('teardown');
  assert.equal(parent.aborted, true);
  assert.equal(child.aborted, true);
  assert.equal(target.listenerCount('click'), 0);
  assert.equal(target.listenerCount('keydown'), 0);
  assert.equal(timers.timers.size, 0);
  assert.equal(timers.intervals.size, 0);
  assert.equal(timers.rafs.size, 0);

  target.dispatchEvent('click');
  target.dispatchEvent('keydown');
  timers.flushTimers();
  assert.equal(fired, 0);
});

test('pipeline card interactions and dashboard filters avoid listener multiplication and dispose on eviction', () => {
  let navCalls = 0;
  const btnOpen = makeEventTarget('c1-open');
  const card = makeEventTarget('c1');
  card.querySelectorAll = (sel) => (sel.includes('.btn-pipeline-open') ? [btnOpen] : []);

  const cardAccepted = makeEventTarget('card-filter-accepted');
  const cardActive = makeEventTarget('card-filter-active');
  const cardAll = makeEventTarget('card-filter-all');
  const byId = {
    'card-filter-accepted': cardAccepted,
    'card-filter-active': cardActive,
    'card-filter-all': cardAll
  };
  const win = makeEventTarget('win');
  const { exports } = loadCjsModule('src/modules/dashboard-view/card-interactions.ts', {
    document: { getElementById: (id) => byId[id] || null },
    window: win,
    navigateToSubmissionDetails: () => { navCalls++; },
    renderDashboard: () => {},
    t: (k) => k
  });
  const cacheMod = loadCjsModule('src/modules/dashboard-view/card-cache.ts', {
    disposePipelineCardInteractions: exports.disposePipelineCardInteractions
  });

  const container = { children: [], replaceChildren(...els) { this.children = els; } };
  cacheMod.exports.reconcilePipelineCards(container, [{
    key: 'k1', signature: 's1',
    create: () => { exports.bindPipelineCardInteractions(card, { id: 'sub-1' }); return card; }
  }]);
  assert.equal(btnOpen.listenerCount('click'), 1);

  cacheMod.exports.reconcilePipelineCards(container, []);
  assert.equal(btnOpen.listenerCount('click'), 0);
  btnOpen.dispatchEvent('click');
  assert.equal(navCalls, 0);

  for (let i = 0; i < 4; i++) exports.setupDashboardFilterListeners();
  assert.equal(cardAccepted.listenerCount('click'), 1);
  assert.equal(cardActive.listenerCount('click'), 1);
  assert.equal(cardAll.listenerCount('click'), 1);
  assert.equal(win.listenerCount('unload'), 1);
});

test('modal teardown cancels 60ms active-item timer in Zotero modal binder', () => {
  const timers = makeFakeTimers();
  const modalCleanups = [];
  let activeLookupCalls = 0;
  const elements = new Map([
    ['btn-zotero-toggle-search', makeEventTarget('btn-zotero-toggle-search')],
    ['btn-zotero-fetch-active', makeEventTarget('btn-zotero-fetch-active')],
    ['zotero-bind-status', makeEventTarget('zotero-bind-status')]
  ]);
  const { exports } = loadCjsModule('src/modules/kanban-view/zotero-modal-binder.ts', {
    setTimeout: timers.setTimeout,
    clearTimeout: timers.clearTimeout,
    document: { getElementById: (id) => elements.get(id) || null },
    ZoteroBridge: {
      isZotero: true,
      getPref: (_k, def) => def,
      async getActiveItem() { activeLookupCalls++; return { key: 'K1', title: 'Paper' }; }
    },
    registerModalCleanup(fn) { modalCleanups.push(fn); },
    t: (k) => k
  });

  exports.setupZoteroModalBindings({});
  assert.equal(timers.timers.size, 1);
  assert.equal(elements.get('btn-zotero-toggle-search').listenerCount('click'), 1);
  assert.equal(elements.get('btn-zotero-fetch-active').listenerCount('click'), 1);

  modalCleanups.forEach((fn) => fn());
  assert.equal(timers.timers.size, 0);
  assert.equal(elements.get('btn-zotero-toggle-search').listenerCount('click'), 0);
  assert.equal(elements.get('btn-zotero-fetch-active').listenerCount('click'), 0);
  timers.flushTimers();
  assert.equal(activeLookupCalls, 0);
});

function submissionFixture(save) {
  const timers = makeFakeTimers();
  const win = makeEventTarget('win');
  const doc = makeEventTarget('doc');
  function MockInput() {}
  const title = Object.assign(new MockInput(), makeEventTarget('sub-edit-title'), { value: 'Original' });
  const status = makeEventTarget('status');
  const panel = makeEventTarget('submission-entry-editor-panel');
  panel.querySelector = sel => sel === '[data-submission-autosave-status]' ? status : null;
  doc.getElementById = id => id === panel.id ? panel : id === title.id ? title : null;
  win.RFUI = { buildSubmissionEditSyncPlan: values => ({ ok: !!values.title, error: 'missing title' }) };
  const errors = [];
  const { exports: editor } = loadCjsModule('src/modules/submissions-view/autosave-and-editor.ts', {
    window: win, document: doc, HTMLInputElement: MockInput, HTMLTextAreaElement: class {}, HTMLSelectElement: class {},
    setTimeout: timers.setTimeout, clearTimeout: timers.clearTimeout, t: key => key,
    showGlobalToast: text => errors.push(text),
    require: name => {
      assert.equal(name, './editor-sync');
      return { saveSubmissionEditFromValues: (sub, prefix, opts) => save(sub.id, opts.values.title) };
    }
  }, ['./editor-sync']);
  const bind = id => editor.setupSubmissionAutoSave({ id });
  const edit = (value, type = 'input') => {
    title.value = value;
    panel.dispatchEvent({ type, target: title });
  };
  return { win, doc, panel, status, title, bind, edit, timers, editor, errors };
}

const drainSaves = () => new Promise(resolve => setImmediate(resolve));

test('leaving a submission flushes its last debounced edit once, without reading the next editor', async () => {
  const calls = [];
  const f = submissionFixture(async (id, title) => { calls.push([id, title]); return true; });
  f.bind('A');
  f.edit('First');
  f.edit('Final A');
  f.editor.openSubmissionForEditing({ id: 'B' });
  f.panel.isConnected = false;
  f.title.value = 'Unrelated B';
  f.timers.flushTimers();
  await drainSaves();
  assert.deepEqual(calls, [['A', 'Final A']]);
  assert.equal(f.win.pendingSubmissionSaves, 0);
  assert.equal(f.win.listenerCount('pagehide'), 0);
});

test('save queue spans editor changes, skips duplicate blur and cannot update the new editor status', async () => {
  const calls = [];
  let release;
  const pending = new Promise(resolve => { release = resolve; });
  const f = submissionFixture(async (id, title) => {
    calls.push([id, title]);
    if (id === 'A') await pending;
    return true;
  });
  f.bind('A');
  f.edit('A1', 'change');
  await drainSaves();
  f.edit('A2', 'change');
  f.edit('A2', 'change');
  f.win.submissionAutoSaveCleanup();
  f.title.value = 'Original B';
  f.bind('B');
  assert.equal(f.panel.listenerCount('input'), 1);
  assert.equal(f.win.listenerCount('pagehide'), 1);
  assert.equal(f.doc.listenerCount('visibilitychange'), 1);
  assert.equal(f.timers.timers.size, 0);
  f.edit('B1', 'change');
  f.win.submissionAutoSaveCleanup();
  f.status.dataset.state = 'new-editor';
  await drainSaves();
  assert.deepEqual(calls, [['A', 'A1']]);
  release();
  await drainSaves();
  assert.deepEqual(calls, [['A', 'A1'], ['A', 'A2'], ['B', 'B1']]);
  assert.equal(f.status.dataset.state, 'new-editor');
  assert.equal(f.win.pendingSubmissionSaves, 0);
});

test('disposed PaperFlow host never receives a queued submission', async () => {
  const f = submissionFixture(() => assert.fail('disposed host'));
  f.bind('A');
  f.edit('A1', 'change');
  f.win.Zotero = { ResearchFlow: { _disposed: true } };
  f.win.submissionAutoSaveCleanup();
  await drainSaves();
  assert.equal(f.win.pendingSubmissionSaves, 0);
  assert.deepEqual(f.errors, []);
});

test('switching workspace views keeps invalid submission data in its editor', () => {
  const f = submissionFixture(() => assert.fail('invalid write'));
  const { exports: navigation } = loadCjsModule('src/modules/options/navigation-and-modal.ts', {
    window: f.win, document: f.doc
  });
  f.win.canLeaveSubmissionEditor = f.editor.canLeaveSubmissionEditor;
  f.title.focus = () => {};
  f.bind('A');
  f.edit('');
  navigation.activateWorkspaceView('view-dashboard');
  assert.deepEqual(f.errors, ['missing title']);
  assert.equal(f.panel.listenerCount('input'), 1);
  assert.equal(f.timers.timers.size, 1);
});

test('flushing a submission before teardown does not lose its final undo', async () => {
  const calls = [];
  const f = submissionFixture(async (id, title) => { calls.push(title); return true; });
  f.bind('A');
  f.edit('Temporary', 'change');
  f.edit('Original');
  f.win.dispatchEvent('pagehide');
  f.win.submissionAutoSaveCleanup();
  await drainSaves();
  assert.deepEqual(calls, ['Temporary', 'Original']);
  assert.equal(f.win.pendingSubmissionSaves, 0);
});
