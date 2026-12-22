/**
 * Zotero PaperFlow - Bootstrap Entry
 * Supports Zotero 10 ~ 12 (Gecko 153+ modern bootstrap architecture)
 */

if (typeof Zotero === 'undefined') {
  var Zotero;
}

const {
  Cc: _Cc,
  Ci: _Ci,
  ChromeUtils: _ChromeUtils,
  Services: _Services,
} = globalThis;

var chromeHandle;
var startupGeneration = 0;
var cancelZoteroWait;

async function waitForZotero() {
  if (typeof Zotero !== 'undefined') {
    await Zotero.initializationPromise;
    return;
  }

  const getZotero = (domWindow) => {
    try {
      return domWindow?.Zotero || domWindow?.wrappedJSObject?.Zotero;
    } catch (_) {
      return null;
    }
  };

  const useWindow = (domWindow) => {
    const z = getZotero(domWindow);
    if (!z) return false;
    Zotero = z;
    return true;
  };

  const pendingWindows = [];
  var windows = Services.wm.getEnumerator('navigator:browser');
  while (windows.hasMoreElements()) {
    const domWindow = windows.getNext();
    if (useWindow(domWindow)) {
      await Zotero.initializationPromise;
      return;
    }
    pendingWindows.push(domWindow);
  }

  await new Promise((resolve) => {
    let settled = false;
    const loads = new Map();
    const cleanup = () => {
      Services.wm.removeListener(listener);
      for (const [win, handler] of loads) {
        win.removeEventListener('load', handler, false);
      }
      loads.clear();
      cancelZoteroWait = null;
    };
    cancelZoteroWait = () => {
      settled = true;
      cleanup();
      resolve();
    };
    const finish = (domWindow) => {
      if (settled || !useWindow(domWindow)) return;
      settled = true;
      cleanup();
      resolve();
    };
    const attachLoad = (domWindow) => {
      if (settled || !domWindow?.addEventListener) return;
      const loadHandler = () => {
        domWindow.removeEventListener('load', loadHandler, false);
        finish(domWindow);
      };
      loads.set(domWindow, loadHandler);
      domWindow.addEventListener('load', loadHandler, false);
      finish(domWindow);
    };
    var listener = {
      onOpenWindow: function (aWindow) {
        let domWindow = aWindow
          .QueryInterface(Ci.nsIInterfaceRequestor)
          .getInterface(Ci.nsIDOMWindowInternal || Ci.nsIDOMWindow);
        attachLoad(domWindow);
      },
    };
    pendingWindows.forEach(attachLoad);
    if (!settled) Services.wm.addListener(listener);
  });

  if (Zotero) await Zotero.initializationPromise;
}

function install(data, reason) {}

async function startup({ id, version, resourceURI, rootURI }, reason) {
  const generation = ++startupGeneration;
  try {
    await waitForZotero();
    if (generation !== startupGeneration) return;
    if (
      typeof Services !== 'undefined' &&
      Services?.obs?.notifyObservers &&
      typeof ADDON_UPGRADE !== 'undefined' &&
      (reason === ADDON_UPGRADE || reason === ADDON_INSTALL || reason === ADDON_DOWNGRADE)
    ) {
      try {
        Services.obs.notifyObservers(null, 'startupcache-invalidate', null);
      } catch (_) {}
    }

    if (!rootURI) {
      rootURI = resourceURI.spec;
    }
    if (!rootURI.endsWith('/')) {
      rootURI += '/';
    }
    if (generation !== startupGeneration) return;

    var aomStartup = _Cc['@mozilla.org/addons/addon-manager-startup;1'].getService(
      _Ci.amIAddonManagerStartup
    );
    var manifestURI = Services.io.newURI(rootURI + 'manifest.json');
    chromeHandle = aomStartup.registerChrome(manifestURI, [
      ['content', 'researchflow', rootURI + 'chrome/content/'],
      ['locale', 'researchflow', 'en-US', rootURI + 'locale/en-US/'],
      ['locale', 'researchflow', 'zh-CN', rootURI + 'locale/zh-CN/'],
    ]);

    const mainWindow = Zotero.getMainWindow?.();
    const ctx = {
      rootURI,
      addonId: id,
      version,
      Zotero,
      Services,
      Components,
      ChromeUtils,
      IOUtils: typeof IOUtils !== 'undefined' ? IOUtils : mainWindow?.IOUtils,
      PathUtils: typeof PathUtils !== 'undefined' ? PathUtils : mainWindow?.PathUtils,
      fetch: typeof fetch !== 'undefined' ? fetch : mainWindow?.fetch?.bind(mainWindow),
      setTimeout: typeof setTimeout !== 'undefined' ? setTimeout : mainWindow?.setTimeout?.bind(mainWindow),
      clearTimeout: typeof clearTimeout !== 'undefined' ? clearTimeout : mainWindow?.clearTimeout?.bind(mainWindow),
    };
    if (!ctx.IOUtils || !ctx.PathUtils) throw new Error('Zotero file APIs are unavailable');

    const scriptURL = `${rootURI}chrome/content/scripts/index.js`;
    if (typeof Services.scriptloader.loadSubScriptWithOptions === 'function') {
      Services.scriptloader.loadSubScriptWithOptions(scriptURL, {
        target: ctx,
        allowUnsafeURL: true,
      });
    } else {
      Services.scriptloader.loadSubScript(scriptURL, ctx);
    }
  } catch (error) {
    Zotero?.logError?.('Failed to startup Zotero PaperFlow addon: ' + error);
    if (generation === startupGeneration && chromeHandle) {
      try {
        chromeHandle.destruct();
      } catch (cleanupError) {
        Zotero?.logError?.('Failed to release Zotero PaperFlow chrome handle: ' + cleanupError);
      } finally {
        chromeHandle = null;
      }
    }
  }
}

async function shutdown({ id, version, resourceURI, rootURI }, reason) {
  ++startupGeneration;
  cancelZoteroWait?.();
  if (reason === APP_SHUTDOWN) {
    return;
  }
  try {
    try {
      Services?.obs?.notifyObservers?.(null, 'startupcache-invalidate', null);
    } catch (_) {}
    if (typeof Zotero === 'undefined') {
      Zotero = _Cc['@zotero.org/Zotero;1'].getService(
        _Ci.nsISupports
      ).wrappedJSObject;
    }
    await Zotero?.ResearchFlow?.shutdown?.();
  } catch (error) {
    Zotero?.logError?.('Error during Zotero PaperFlow shutdown: ' + error);
  }
    try {
      const scriptRootURI = rootURI || resourceURI?.spec;
      if (scriptRootURI) {
        ChromeUtils.unload?.(`${scriptRootURI.endsWith('/') ? scriptRootURI : scriptRootURI + '/'}chrome/content/scripts/index.js`);
      }
    } catch (_) {}
  if (chromeHandle) {
    try {
      chromeHandle.destruct();
    } catch (error) {
      Zotero?.logError?.('Failed to release Zotero PaperFlow chrome: ' + error);
    } finally {
      chromeHandle = null;
    }
  }
}

function uninstall(data, reason) {}

async function onMainWindowLoad({ window }) {
  await Zotero?.ResearchFlow?.onMainWindowLoad?.(window);
}

async function onMainWindowUnload({ window }) {
  await Zotero?.ResearchFlow?.onMainWindowUnload?.(window);
}
