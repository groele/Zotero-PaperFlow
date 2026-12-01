/**
 * Zotero PaperFlow - Host Child Note Cloud Syncing
 */
import { getLiteratureItem } from '../modules/academic-citation.js';
import { RFArchitectureGuard as BuiltinArchitectureGuard } from '../modules/architecture-guard.js';

declare var Zotero: any;
declare var RFArchitectureGuard: any;

export const hostChildNoteMethods = {
  async syncManuscriptToChildNote(this: any, item: any, manuscript = null) {
    const guard = (typeof RFArchitectureGuard !== 'undefined' && RFArchitectureGuard?.syncManuscriptToChildNote)
      ? RFArchitectureGuard
      : BuiltinArchitectureGuard;
    if (guard?.syncManuscriptToChildNote) {
      return guard.syncManuscriptToChildNote(this, item, manuscript);
    }
    const target = getLiteratureItem(item);
    if (!target || target.deleted || (typeof target.isEditable === 'function' && !target.isEditable())) {
      Zotero.logError?.('[PaperFlow] syncManuscriptToChildNote blocked: Item is read-only or in trash');
      return null;
    }
    return null;
  }
};
