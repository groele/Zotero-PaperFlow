/**
 * Zotero PaperFlow - Item Pane Section Registration
 */
import { RFItemPaneSection as BuiltinItemPaneSection } from '../modules/item-pane.js';

declare var RFItemPaneSection: any;

export const hostItemPaneMethods = {
  registerItemPaneSection(this: any) {
    const provider = (typeof RFItemPaneSection !== 'undefined' && RFItemPaneSection?.registerItemPaneSection)
      ? RFItemPaneSection
      : BuiltinItemPaneSection;
    if (provider?.registerItemPaneSection) {
      this.itemPaneSectionID = provider.registerItemPaneSection(this);
    }
  }
};
