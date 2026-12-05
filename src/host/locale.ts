/**
 * Zotero PaperFlow - Host Locale Resolution Helper
 */
declare var Zotero: any;
declare var Services: any;

export function isZhHostLocale(host?: any): boolean {
  const hasPrefTracker = typeof Services !== 'undefined' && typeof Services?.prefs?.prefHasUserValue === 'function';
  if (!hasPrefTracker || Services.prefs.prefHasUserValue('extensions.researchflow.language')) {
    const prefLang = String(
      host?.getPref?.('language', '') ||
      (typeof Zotero !== 'undefined' ? Zotero?.Prefs?.get?.('extensions.researchflow.language', true) : '') ||
      ''
    ).toLowerCase();
    if (prefLang === 'en') return false;
    if (prefLang === 'zh') return true;
  }
  const loc = String((typeof Zotero !== 'undefined' && Zotero?.locale) || '').toLowerCase();
  return !loc || loc.startsWith('zh');
}
