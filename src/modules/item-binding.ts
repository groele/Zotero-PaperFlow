/** Keep item keys scoped to a library. A key without a library is a legacy reference. */
export function libraryNumber(value: unknown): number | null {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^[1-9]\d*$/.test(value))) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function lookupBoundItem(zotero: any, key: string, libraryID?: unknown): any {
  if (!key || typeof zotero?.Items?.getByLibraryAndKey !== 'function') return null;
  try {
    const explicit = libraryID != null;
    const ids = new Set([libraryNumber(explicit ? libraryID : zotero.Libraries?.userLibraryID ?? 1)]);
    if (!explicit) {
      const libraries = zotero.Libraries?.getAll?.();
      if (!Array.isArray(libraries) || !libraries.length) return null;
      for (const library of libraries) {
        ids.add(libraryNumber(library?.libraryID ?? library?.id));
      }
    }
    let result = null;
    for (const id of ids) {
      if (!id) return null;
      const item = zotero.Items.getByLibraryAndKey(id, key);
      if (!item) continue;
      // Even a trashed duplicate makes the original owner of a legacy key uncertain.
      if (result || item.key !== key || libraryNumber(item.libraryID) !== id) return null;
      result = item;
    }
    return result;
  } catch {
    // A partially searched set of libraries cannot establish uniqueness.
    return null;
  }
}

function hostZotero(): any {
  if (typeof Zotero !== 'undefined') return Zotero;
  return typeof window !== 'undefined' ? window.Zotero : undefined;
}

const normalized = (value: unknown) => typeof value === 'string' ? value.trim().toLowerCase() : '';

/** Ranked association, shared by the pane, submission shortcuts and queued note writes. */
export function matchManuscripts(records: any[], item: any) {
  const z = hostZotero();
  const personal = libraryNumber(z?.Libraries?.userLibraryID ?? 1);
  const id = libraryNumber(item?.libraryID);
  const key = item?.key;
  const exact: any[] = [], legacy: any[] = [], byDoi: any[] = [];
  if (!id || !key) return { matches: [], needsLink: true };
  const doi = normalized(item.doi ?? item.getField?.('DOI'));
  for (const m of records) {
    if (!m || m.zoteroUnbound) continue;
    const scoped = m.zoteroLibraryID != null;
    if (scoped && libraryNumber(m.zoteroLibraryID) !== id) continue;
    if (m.zoteroItemKey === key) (scoped ? exact : legacy).push(m);
    else if (m.zoteroItemKey === undefined && (scoped || id === personal) && doi && normalized(m.doi) === doi) {
      byDoi.push(m);
    }
  }
  if (exact.length) return { matches: exact, needsLink: false };
  if (legacy.length) {
    const unique = libraryNumber(lookupBoundItem(z, key)?.libraryID) === id;
    return { matches: unique ? legacy : [], needsLink: !unique };
  }
  return { matches: byDoi, needsLink: false };
}
