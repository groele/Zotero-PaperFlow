/**
 * Zotero PaperFlow Preferences - Button & Diagnostics Actions
 */
import type { LifecycleScope } from '../ui-utils/lifecycle.js';
import { DEFAULT_VERSION } from '../../config.js';

declare var Zotero: any;
declare var Services: any;

type GetPrefFn = (key: string) => any;
type SetPrefFn = (key: string, value: any) => void;

function setImportStatus(doc: Document, message: string, isError = false): void {
  const el = doc.getElementById('rf-import-status');
  if (!el) return;
  el.textContent = message;
  el.classList.toggle('rf-pref-error', isError);
}

function bindClick(
  doc: Document,
  id: string,
  handler: (event: Event) => void | Promise<void>,
  scope?: LifecycleScope
): void {
  const btn = doc.getElementById(id) as HTMLButtonElement | null;
  if (!btn) return;
  const listener = (event: Event) => {
    void handler(event);
  };
  if (scope) {
    scope.on(btn, 'click', listener);
    return;
  }
  if ((btn as any).dataset?.rfBound) return;
  if ((btn as any).dataset) (btn as any).dataset.rfBound = 'true';
  btn.addEventListener('click', listener);
}

function isZhLocale(doc: Document, getPrefValue: GetPrefFn): boolean {
  const hasPrefTracker = typeof Services !== 'undefined' && typeof Services?.prefs?.prefHasUserValue === 'function';
  if (!hasPrefTracker || Services.prefs.prefHasUserValue('extensions.researchflow.language')) {
    const prefLang = String(getPrefValue('language') || '').toLowerCase();
    if (prefLang === 'zh') return true;
    if (prefLang === 'en') return false;
  }
  const zotero = typeof Zotero !== 'undefined' ? Zotero : null;
  const hostLang = String(zotero?.locale || doc.documentElement?.lang || (typeof navigator !== 'undefined' ? navigator.language : '') || '').toLowerCase();
  return !hostLang || hostLang.startsWith('zh');
}

export function bindPreferenceActions(
  doc: Document,
  win: Window,
  getPrefValue: GetPrefFn,
  setPrefValue: SetPrefFn,
  scope?: LifecycleScope
): void {
  const zotero = typeof Zotero !== 'undefined' ? Zotero : (win as any).Zotero;
  const host = zotero?.ResearchFlow || zotero?.PaperFlow;
  const zh = isZhLocale(doc, getPrefValue);

  const pathLabel = doc.getElementById('rf-data-path-label');
  if (pathLabel && typeof host?.getDataFilePath === 'function') {
    try {
      const actualPath = host.getDataFilePath();
      if (actualPath) pathLabel.textContent = actualPath;
    } catch (_) {}
  }

  const importModeSelect = doc.getElementById('rf-import-mode') as HTMLSelectElement | null;
  if (importModeSelect) {
    const savedMode = String(getPrefValue('importMode') || 'merge');
    importModeSelect.value = savedMode === 'overwrite' ? 'overwrite' : 'merge';
    const onModeChange = () => setPrefValue('importMode', importModeSelect.value);
    if (scope) {
      scope.on(importModeSelect, 'change', onModeChange);
    } else if (!(importModeSelect as any).dataset?.rfBound) {
      if ((importModeSelect as any).dataset) (importModeSelect as any).dataset.rfBound = 'true';
      importModeSelect.addEventListener('change', onModeChange);
    }
  }
  const activeImportModeSelect = (doc.getElementById('rf-pref-importMode') as HTMLSelectElement | null) || importModeSelect;

  bindClick(doc, 'rf-btn-open-workspace', () => {
    host?.openResearchFlow?.({}, win, 'tab');
  }, scope);

  bindClick(doc, 'rf-btn-open-subwindow', () => {
    host?.openStandaloneWindow?.({}, win, 'subwindow');
  }, scope);

  bindClick(doc, 'rf-btn-open-window', () => {
    host?.openStandaloneWindow?.({}, win, 'window');
  }, scope);

  bindClick(doc, 'rf-btn-open-cloud-settings', () => {
    host?.openResearchFlow?.({ view: 'view-settings' }, win, 'tab');
  }, scope);

  bindClick(doc, 'rf-btn-conflict-recovery', () => {
    host?.openResearchFlow?.({ view: 'view-settings', hash: '#paperflow-recovery' }, win, 'tab');
  }, scope);

  bindClick(doc, 'rf-btn-export-db', async () => {
    if (typeof host?.exportDatabaseFile !== 'function') return;
    const res = await host.exportDatabaseFile(win);
    if (res?.success) {
      setImportStatus(doc, zh ? `已导出备份：${res.filePath || ''}` : `Exported backup: ${res.filePath || ''}`);
    } else if (res?.error) {
      setImportStatus(doc, (zh ? '导出失败：' : 'Export failed: ') + res.error, true);
    }
  }, scope);

  bindClick(doc, 'rf-btn-import-file', async () => {
    if (typeof host?.importDatabaseFile !== 'function') return;
    const mode = String(activeImportModeSelect?.value || getPrefValue('importMode') || 'merge') === 'overwrite' ? 'overwrite' : 'merge';
    const res = await host.importDatabaseFile(mode, win);
    if (res?.success) {
      setImportStatus(doc, zh ? '数据库已成功导入并同步。' : 'Database imported and synced successfully.');
    } else if (res?.error) {
      setImportStatus(doc, (zh ? '导入失败：' : 'Import failed: ') + res.error, true);
    }
  }, scope);

  bindClick(doc, 'rf-btn-restore-backup', async () => {
    if (typeof host?.restoreBackupDatabase !== 'function') return;
    try {
      const res = await host.restoreBackupDatabase();
      if (res && !res.error) {
        setImportStatus(doc, zh ? '已从最近安全快照恢复数据。' : 'Restored database from latest backup snapshot.');
      } else {
        setImportStatus(doc, res?.error || (zh ? '未找到可用的本地备份快照。' : 'No local backup snapshot available.'), true);
      }
    } catch (err: any) {
      setImportStatus(doc, String(err?.message || err || (zh ? '未找到可用的本地备份快照。' : 'No local backup snapshot available.')), true);
    }
  }, scope);

  bindClick(doc, 'rf-btn-export-diag', async () => {
    if (typeof host?.exportDiagnosticsFile !== 'function') return;
    const report = {
      app: 'Zotero PaperFlow',
      version: host?.version || DEFAULT_VERSION,
      exportedAt: new Date().toISOString(),
      dataFilePath: typeof host?.getDataFilePath === 'function' ? host.getDataFilePath() : null,
      preferences: {
        windowMode: getPrefValue('windowMode'),
        defaultView: getPrefValue('defaultView'),
        language: getPrefValue('language'),
        theme: getPrefValue('theme'),
        autoSync: getPrefValue('autoSync'),
        autoBackupOnSave: getPrefValue('autoBackupOnSave')
      }
    };
    const res = await host.exportDiagnosticsFile(report, win);
    if (res?.success) {
      setImportStatus(doc, zh ? `已导出诊断报告：${res.filePath || ''}` : `Exported diagnostics: ${res.filePath || ''}`);
    } else if (res?.error) {
      setImportStatus(doc, (zh ? '导出失败：' : 'Export failed: ') + res.error, true);
    }
  }, scope);
}
