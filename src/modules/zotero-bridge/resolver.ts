import { libraryNumber, lookupBoundItem } from '../item-binding.js';
/**
 * Zotero PaperFlow - Bridge Item Resolver
 */

export function resolveZoteroItem(zotero: any, itemKey: any, libraryID: any = null): any {
  if (!zotero || !itemKey) return null;
  const key = String(itemKey).trim();
  if (!key) return null;

  if (typeof zotero.ResearchFlow?.findItemByKey !== 'function') return lookupBoundItem(zotero, key, libraryID);
  try {
    const item = zotero.ResearchFlow.findItemByKey(key, libraryID);
    if (!item || item.key !== key) return null;
    if (libraryID != null && (!libraryNumber(libraryID) || libraryNumber(item.libraryID) !== libraryNumber(libraryID))) return null;
    return item;
  } catch {
    return null;
  }
}
