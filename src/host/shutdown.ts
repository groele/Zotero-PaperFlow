/**
 * Zotero PaperFlow - Extension Shutdown & Lifecycle Teardown
 */
import { injectedElements, windowScopes, clearWindowListener } from './window-lifecycle.js';

declare var Zotero: any;

export const hostShutdownMethods = {
  async shutdown(this: any) {
    this._disposed = true;
    const stoppingBackups = this.backups?.stop();
    for (const win of this._standaloneWindows || []) {
      try { win.close(); } catch (_) {}
    }
    this._standaloneWindows?.clear();
    this._recoveryTokens?.clear();
    this._dataListeners?.clear();
    this.destroyNotifier();
    this.destroyPrefObserver();
    this.unregisterMenus();
    clearWindowListener();

    if (this._windowControllers) {
      for (const ac of this._windowControllers.values()) {
        try { ac.abort('shutdown'); } catch (_) {}
      }
      this._windowControllers.clear();
    }
    for (const scope of windowScopes.values()) {
      try { scope.abort('shutdown'); } catch (_) {}
    }
    windowScopes.clear();
    for (const [, elements] of injectedElements) {
      elements.forEach((el: any) => {
        try {
          if (typeof el?.remove === 'function') el.remove();
          else if (el?.parentNode) el.parentNode.removeChild(el);
        } catch (_) {}
      });
    }
    injectedElements.clear();

    const pendingQueues = [stoppingBackups, this._saveQueue, this._uiStateQueue].filter(Boolean);
    if (pendingQueues.length) {
      try {
        await Promise.allSettled(pendingQueues);
      } catch (_) {}
    }
    this._saveQueue = null;
    this._uiStateQueue = null;

    if (this._prefPaneID && Zotero.PreferencePanes?.unregister) {
      try {
        Zotero.PreferencePanes.unregister(this._prefPaneID);
      } catch (_) {}
      this._prefPaneID = null;
    }

    if (this.itemPaneSectionID && Zotero.ItemPaneManager?.unregisterSection) {
      try {
        Zotero.ItemPaneManager.unregisterSection(this.itemPaneSectionID);
      } catch (_) {}
      this.itemPaneSectionID = null;
    }

    Zotero.log?.('[PaperFlow] Shutdown complete');
  }
};
