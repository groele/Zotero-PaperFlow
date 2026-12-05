const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');

const root = path.resolve(__dirname, '..');

test('StorageEngine exposes device sync secret and connection test helpers cleanly', async () => {
  const storageJs = fs.readFileSync(path.join(root, 'chrome/content/scripts/storage.js'), 'utf8');
  const cloudSyncJs = fs.readFileSync(path.join(root, 'chrome/content/scripts/cloud-sync.js'), 'utf8');
  const prefStore = {};
  const fetchCalls = [];
  const context = vm.createContext({
    console,
    setTimeout,
    clearTimeout,
    AbortController,
    AbortSignal,
    TextEncoder,
    TextDecoder,
    Headers,
    URL,
    btoa: (s) => Buffer.from(s, 'binary').toString('base64'),
    atob: (s) => Buffer.from(s, 'base64').toString('binary'),
    fetch: async (url, init) => {
      fetchCalls.push({ url, method: init?.method });
      return { ok: true, status: 207, statusText: 'Multi-Status', json: async () => ({}) };
    },
    window: {
      location: { protocol: 'chrome:', host: 'researchflow' },
      Zotero: {
        Prefs: {
          get: (k) => prefStore[k],
          set: (k, v) => { prefStore[k] = v; },
        },
      },
    },
    globalThis: {},
  });
  context.globalThis = context;
  vm.runInContext(cloudSyncJs, context);
  vm.runInContext(storageJs, context);

  const storage = context.storage;
  await storage.saveDeviceSyncSecrets({
    webdav: { user: 'alice', pass: 's3cr3t' },
    github: { pat: 'ghp_token123' },
  });
  const secrets = await storage.getDeviceSyncSecrets();
  assert.equal(secrets.webdav.username, 'alice');
  assert.equal(secrets.webdav.password, 's3cr3t');
  assert.equal(secrets.github.token, 'ghp_token123');

  const sanitized = storage.sanitizeDatabaseForExternalUse({
    settings: {
      syncProviders: {
        metadata: { provider: 'webdav', config: { url: 'https://dav.example.com', user: 'alice', pass: 's3cr3t' } },
      },
    },
  });
  assert.equal(sanitized.settings.syncProviders.metadata.config.pass, undefined);
  assert.equal(sanitized.settings.syncProviders.metadata.config.user, undefined);

  const davRes = await storage.testWebDAV({ url: 'https://dav.example.com/dav', user: 'alice', pass: 's3cr3t' });
  assert.equal(davRes.success, true);
  assert.equal(fetchCalls[0].method, 'PROPFIND');

  const ghRes = await storage.testGitHub({ pat: 'ghp_token123', repo: 'owner/repo', branch: 'main' });
  assert.equal(ghRes.success, true);
  assert.equal(ghRes.repoName, 'owner/repo');
});

test('host message handler isolates tab vs standalone pending state and blocks unsafe external URLs', async () => {
  const indexSource = fs.readFileSync(path.join(root, 'chrome/content/scripts/index.js'), 'utf8');
  const launchedUrls = [];
  const tabReplies = [];
  const standaloneReplies = [];
  const listeners = {};
  let toolsPopupAppended = 0;
  let staleToolsMenuRemoved = false;
  const tabFrameWin = { postMessage: (msg) => tabReplies.push(msg) };
  const standaloneWin = { _researchflowPending: { view: 'view-settings' }, postMessage: (msg) => standaloneReplies.push(msg) };
  const mockDoc = {
    getElementById: (id) => {
      if (id === 'researchflow-tab-iframe') {
        return { contentWindow: tabFrameWin, _researchflowPending: { view: 'view-manuscripts' } };
      }
      if (id === 'researchflow-tools-menu') {
        return { remove: () => { staleToolsMenuRemoved = true; } };
      }
      if (id === 'zotero-item-toolbar') {
        return { children: [], querySelector: () => null, insertBefore() {}, appendChild() {} };
      }
      if (id === 'menu_ToolsPopup') return { appendChild: () => { toolsPopupAppended++; } };
      return null;
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, setAttribute() {}, addEventListener() {} }),
    createXULElement: () => ({ style: {}, setAttribute() {}, addEventListener() {} }),
    head: { appendChild() {} },
  };
  const mockWin = {
    document: mockDoc,
    ZoteroPane: {},
    addEventListener: (type, fn) => { listeners[type] = fn; },
    removeEventListener() {},
    setTimeout() { return 1; },
    clearTimeout() {},
  };
  const context = vm.createContext({
    console,
    URL,
    ADDON_ID: 'zotero-paperflow@groele.org',
    CHROME_ROOT: 'chrome://researchflow/content/',
    PREF_PREFIX: 'extensions.researchflow.',
    Services: { wm: { getEnumerator: () => ({ hasMoreElements: () => false }) } },
    Zotero: {
      log() {},
      logError() {},
      DataDirectory: { dir: '/fake/data' },
      launchURL: (u) => launchedUrls.push(u),
      Prefs: { get: (_, d) => d, set() {}, registerObserver() {}, unregisterObserver() {} },
    },
    IOUtils: { exists: async () => true, readUTF8: async () => JSON.stringify({ manuscripts: [], submissions: [] }), writeUTF8: async () => {} },
    PathUtils: { join: (...p) => p.join('/') },
  });
  vm.runInContext(indexSource, context);
  context.Zotero.ResearchFlow.addToWindow(mockWin);
  assert.equal(toolsPopupAppended, 0);
  assert.equal(staleToolsMenuRemoved, true);

  listeners.message({ data: { type: 'RESEARCHFLOW_READY' }, source: standaloneWin });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(standaloneReplies[0]?.pending?.view, 'view-settings');
  assert.equal(standaloneWin._researchflowPending, null);

  listeners.message({ data: { type: 'RESEARCHFLOW_READY' }, source: tabFrameWin });
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(tabReplies[0]?.pending?.view, 'view-manuscripts');

  listeners.message({ data: { type: 'RESEARCHFLOW_OPEN_EXTERNAL', url: 'javascript:alert(1)' } });
  listeners.message({ data: { type: 'RESEARCHFLOW_OPEN_EXTERNAL', url: 'https://github.com/groele/Zotero-PaperFlow' } });
  assert.deepEqual(launchedUrls, ['https://github.com/groele/Zotero-PaperFlow']);
});

test('workbench HTML and bootstrap read defaultView, expose toast container, and avoid dead selectors', () => {
  const indexHtml = fs.readFileSync(path.join(root, 'chrome/content/index.html'), 'utf8');
  const bootstrapSrc = fs.readFileSync(path.join(root, 'src/modules/options/bootstrap-and-actions.ts'), 'utf8');
  const syncRoutingSrc = fs.readFileSync(path.join(root, 'src/modules/settings-view/sync-routing.ts'), 'utf8');

  assert.match(indexHtml, /id="toast-container"/);
  assert.match(indexHtml, /id="webdav-status"/);
  assert.match(indexHtml, /id="github-status"/);
  assert.match(indexHtml, /id="btn-sync-cloud-now"/);
  assert.match(indexHtml, /id="btn-save-settings"/);
  assert.ok(bootstrapSrc.includes("ZoteroBridge.getPref('defaultView', 'view-dashboard')"));
  assert.ok(!bootstrapSrc.includes('defaultWorkspaceTab'));
  assert.ok(syncRoutingSrc.includes("'webdav-password'"));
  assert.ok(syncRoutingSrc.includes("'github-token'"));
  assert.ok(syncRoutingSrc.includes("'btn-save-settings'"));
});
