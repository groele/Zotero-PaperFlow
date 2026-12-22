import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const root = path.resolve(__dirname, '..');

function loadPaperFlowIndex(zoteroOverrides = {}) {
  const code = fs.readFileSync(path.join(root, 'chrome/content/scripts/index.js'), 'utf8');
  const Zotero = {
    platformMajorVersion: 153,
    version: '11.0',
    locale: 'zh-CN',
    log: () => {},
    logError: () => {},
    Prefs: { get: (_k, d) => d, set: () => {}, registerObserver: () => {}, unregisterObserver: () => {} },
    MenuManager: { registerMenu: () => 'menu-id', unregisterMenu: () => {} },
    ItemPaneManager: { registerSection: () => 'pane-id', unregisterSection: () => {} },
    PreferencePanes: { register: async () => 'pref-id', unregister: () => {} },
    Notifier: { registerObserver: () => 'notifier-id', unregisterObserver: () => {} },
    DataDirectory: { dir: 'ZoteroData' },
    getMainWindow: () => null,
    ...zoteroOverrides,
  };
  const ctx = {
    Zotero,
    Services: {
      wm: { getEnumerator: () => ({ hasMoreElements: () => false }), addListener: () => {}, removeListener: () => {} },
      prefs: { prefHasUserValue: () => false },
    },
    Cc: {},
    Ci: {},
    Components: {},
    ChromeUtils: {},
    IOUtils: { exists: async () => false, readUTF8: async () => '{}', writeUTF8: async () => {} },
    PathUtils: { join: (...parts) => parts.join('/') },
    rootURI: 'jar:file:///paperflow.xpi!/',
    addonId: 'zotero-paperflow@groele.org',
    version: '17.0.4',
    console,
    setTimeout,
    clearTimeout,
    URL,
  };
  vm.runInNewContext(code, ctx);
  return { Zotero, host: Zotero.ResearchFlow };
}

test('bootstrap.js uses loadSubScriptWithOptions with allowUnsafeURL for Zotero 11', () => {
  const bootstrap = fs.readFileSync(path.join(root, 'bootstrap.js'), 'utf8');
  assert.match(bootstrap, /loadSubScriptWithOptions\s*\(\s*scriptURL\s*,\s*\{\s*target:\s*ctx\s*,\s*allowUnsafeURL:\s*true/);
  assert.match(bootstrap, /loadSubScript\s*\(\s*scriptURL\s*,\s*ctx\s*\)/);
});

test('menus.ts registers reader menu on main/menubar/edit with enableForTabTypes in Zotero 11', () => {
  const registered = [];
  const { host } = loadPaperFlowIndex({
    platformMajorVersion: 153,
    version: '11.0',
    MenuManager: {
      registerMenu: (opts) => {
        registered.push(opts);
        return opts.menuID;
      },
      unregisterMenu: () => {},
    },
  });
  host.updateReaderContextMenu();
  assert.equal(registered.length, 1);
  assert.equal(registered[0].target, 'main/menubar/edit');
  assert.deepEqual(Array.from(registered[0].enableForTabTypes), ['reader']);
});

test('menus.ts keeps reader/menubar/edit target on Zotero 10', () => {
  const registered = [];
  const { host } = loadPaperFlowIndex({
    platformMajorVersion: 140,
    version: '10.0',
    MenuManager: {
      registerMenu: (opts) => {
        registered.push(opts);
        return opts.menuID;
      },
      unregisterMenu: () => {},
    },
  });
  host.updateReaderContextMenu();
  assert.equal(registered.length, 1);
  assert.equal(registered[0].target, 'reader/menubar/edit');
  assert.equal(registered[0].enableForTabTypes, undefined);
});

test('ensureToolbarButton injects into multiple Zotero 11 library-view toolbars without duplicate IDs', () => {
  const { host } = loadPaperFlowIndex();
  const makeNode = (tagName, id = '') => {
    const attrs = new Map();
    if (id) attrs.set('id', id);
    const node = {
      tagName,
      localName: tagName,
      id,
      children: [],
      style: {},
      parentNode: null,
      nextSibling: null,
      classList: {
        contains: (cls) => String(attrs.get('class') || '').split(/\s+/).includes(cls),
      },
      setAttribute: (k, v) => {
        attrs.set(k, String(v));
        if (k === 'id') node.id = String(v);
      },
      getAttribute: (k) => attrs.get(k) ?? null,
      appendChild: (child) => {
        child.parentNode = node;
        const prev = node.children[node.children.length - 1];
        if (prev) prev.nextSibling = child;
        node.children.push(child);
        return child;
      },
      insertBefore: (child, ref) => {
        child.parentNode = node;
        const idx = node.children.indexOf(ref);
        if (idx >= 0) node.children.splice(idx, 0, child);
        else node.children.push(child);
        node.children.forEach((c, i) => { c.nextSibling = node.children[i + 1] || null; });
        return child;
      },
      querySelector: () => null,
      querySelectorAll: (sel) => {
        if (sel === 'toolbarbutton') return node.children.filter((c) => c.localName === 'toolbarbutton');
        return [];
      },
      addEventListener: () => {},
    };
    return node;
  };

  const tb1 = makeNode('hbox', 'zotero-items-toolbar');
  tb1.setAttribute('class', 'zotero-items-toolbar');
  tb1.appendChild(makeNode('toolbarbutton', 'zotero-tb-add'));
  const tb2 = makeNode('hbox', 'zotero-items-toolbar');
  tb2.setAttribute('class', 'zotero-items-toolbar');
  tb2.appendChild(makeNode('toolbarbutton', 'zotero-tb-add-2'));

  const doc = {
    createXULElement: (tag) => makeNode(tag),
    getElementById: (id) => {
      if (id === 'researchflow-toolbar-button') {
        return [...tb1.children, ...tb2.children].find((c) => c.id === id) || null;
      }
      return null;
    },
    querySelectorAll: (sel) => (sel.includes('zotero-items-toolbar') ? [tb1, tb2] : []),
  };
  const win = {
    document: doc,
    setTimeout,
    clearTimeout,
    getComputedStyle: () => ({ display: 'flex', visibility: 'visible' }),
  };

  host.ensureToolbarButton(win, []);
  const btn1 = tb1.children.find((c) => c.getAttribute('data-researchflow-toolbar-btn') === 'true');
  const btn2 = tb2.children.find((c) => c.getAttribute('data-researchflow-toolbar-btn') === 'true');
  assert.ok(btn1, 'first library-view toolbar should receive button');
  assert.ok(btn2, 'second library-view toolbar should receive button');
  assert.equal(btn1.id, 'researchflow-toolbar-button');
  assert.equal(btn2.id, '');
});

test('databaseError does not throw when getMainWindow returns null', () => {
  const { host } = loadPaperFlowIndex({ getMainWindow: () => null });
  const err = host.databaseError('invalid-backup');
  assert.equal(err?.name, 'Error');
  assert.match(err.message, /invalid-backup/);
});
