/**
 * ----------------------------------------------------------------------------------
 * ⚡ AUTO-GENERATED BUNDLE BY ESBUILD - DO NOT EDIT DIRECTLY
 * ----------------------------------------------------------------------------------
 * Source authority: `src/` TypeScript modules (100% strictly <= 360 lines).
 * Target runtime: Gecko 153+ / Firefox 140+ (minify: false for Error Console audit)
 * ----------------------------------------------------------------------------------
 */
"use strict";
(() => {
  // src/config.ts
  var ADDON_ID = "zotero-paperflow@groele.org";
  var CHROME_ROOT = "chrome://researchflow/content/";
  var PREF_PREFIX = "extensions.researchflow.";
  var DEFAULT_VERSION = "17.0.12";

  // src/modules/item-binding.ts
  function libraryNumber(value) {
    if (typeof value !== "number" && !(typeof value === "string" && /^[1-9]\d*$/.test(value))) return null;
    const id = Number(value);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }
  function lookupBoundItem(zotero, key, libraryID) {
    if (!key || typeof zotero?.Items?.getByLibraryAndKey !== "function") return null;
    try {
      const explicit = libraryID != null;
      const ids = /* @__PURE__ */ new Set([libraryNumber(explicit ? libraryID : zotero.Libraries?.userLibraryID ?? 1)]);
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
        if (result || item.key !== key || libraryNumber(item.libraryID) !== id) return null;
        result = item;
      }
      return result;
    } catch {
      return null;
    }
  }
  function hostZotero() {
    if (typeof Zotero !== "undefined") return Zotero;
    return typeof window !== "undefined" ? window.Zotero : void 0;
  }
  var normalized = (value) => typeof value === "string" ? value.trim().toLowerCase() : "";
  function matchManuscripts(records, item) {
    const z = hostZotero();
    const personal = libraryNumber(z?.Libraries?.userLibraryID ?? 1);
    const id = libraryNumber(item?.libraryID);
    const key = item?.key;
    const exact = [], legacy = [], byDoi = [];
    if (!id || !key) return { matches: [], needsLink: true };
    const doi = normalized(item.doi ?? item.getField?.("DOI"));
    for (const m of records) {
      if (!m || m.zoteroUnbound) continue;
      const scoped = m.zoteroLibraryID != null;
      if (scoped && libraryNumber(m.zoteroLibraryID) !== id) continue;
      if (m.zoteroItemKey === key) (scoped ? exact : legacy).push(m);
      else if (m.zoteroItemKey === void 0 && (scoped || id === personal) && doi && normalized(m.doi) === doi) {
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

  // src/modules/academic-citation/formatters.ts
  var extractCiteKey = (target) => {
    if (!target) return "";
    const extra = typeof target.getField === "function" ? target.getField("extra") || "" : "";
    const m = extra.match(/(?:Citation Key|tex\.citationkey|bibtex):\s*([^\s\n\r]+)/i);
    if (m && m[1]) return m[1].trim();
    let firstAuthor = "author";
    try {
      const creators = target.getCreators?.() || [];
      if (creators.length > 0) {
        firstAuthor = (creators[0].lastName || creators[0].name || "author").replace(/[^a-zA-Z]/g, "").toLowerCase();
      }
    } catch (_) {
    }
    const date = typeof target.getField === "function" ? target.getField("date") : "";
    const ym = String(date || "").match(/\b(19|20)\d{2}\b/);
    const year = ym ? ym[0] : "2024";
    const title = (typeof target.getField === "function" ? target.getField("title") : "") || "";
    const firstWord = (title.split(/\s+/)[0] || "").replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    return `${firstAuthor}${year}${firstWord ? firstWord : ""}`;
  };
  var generateBibTeX = (target) => {
    if (!target) return "";
    const citekey = extractCiteKey(target);
    const title = typeof target.getField === "function" ? target.getField("title") || "" : "";
    const journal = typeof target.getField === "function" ? target.getField("publicationTitle") || target.getField("proceedingsTitle") || target.getField("publisher") || "" : "";
    const date = typeof target.getField === "function" ? target.getField("date") : "";
    const ym = String(date || "").match(/\b(19|20)\d{2}\b/);
    const year = ym ? ym[0] : "";
    const doi = typeof target.getField === "function" ? target.getField("DOI") || "" : "";
    const url = typeof target.getField === "function" ? target.getField("url") || "" : "";
    let authorStr = "";
    try {
      const creators = target.getCreators?.() || [];
      authorStr = creators.map((c) => `${c.lastName || ""}, ${c.firstName || ""}`.trim()).filter(Boolean).join(" and ");
    } catch (_) {
    }
    return `@article{${citekey},
  title = {${title}},
  author = {${authorStr}},
  journal = {${journal}},
  year = {${year}}${doi ? `,
  doi = {${doi}}` : ""}${url ? `,
  url = {${url}}` : ""}
}`;
  };
  var generateAPACitation = (target) => {
    if (!target) return "";
    let authors = [];
    try {
      authors = (target.getCreators?.() || []).map((c) => c.lastName ? `${c.lastName}, ${c.firstName ? c.firstName[0] + "." : ""}` : c.name).filter(Boolean);
    } catch (_) {
    }
    const authorStr = authors.length > 0 ? authors.slice(0, 3).join(", ") + (authors.length > 3 ? ", et al." : "") : "Anonymous";
    const date = typeof target.getField === "function" ? target.getField("date") : "";
    const ym = String(date || "").match(/\b(19|20)\d{2}\b/);
    const yearStr = ym ? `(${ym[0]})` : "(n.d.)";
    const title = (typeof target.getField === "function" ? target.getField("title") : "") || "";
    const journal = typeof target.getField === "function" ? target.getField("publicationTitle") || "" : "";
    const doi = typeof target.getField === "function" ? target.getField("DOI") : "";
    return `${authorStr} ${yearStr}. ${title}. ${journal ? journal + "." : ""}${doi ? " https://doi.org/" + doi : ""}`.trim();
  };

  // src/modules/academic-citation/items.ts
  var itemSelectUri = (item) => {
    if (!item) return "";
    const key = item.key || item.id;
    const groupID = typeof Zotero !== "undefined" ? Zotero.Libraries?.get?.(item.libraryID)?.groupID : null;
    return groupID ? `zotero://select/groups/${groupID}/items/${key}` : `zotero://select/library/items/${key}`;
  };
  var getLiteratureItem = (item) => {
    if (!item) return null;
    let target = item;
    try {
      if (target.topLevelItem && typeof target.topLevelItem.isRegularItem === "function" && target.topLevelItem.isRegularItem()) {
        return target.topLevelItem;
      }
    } catch (_) {
    }
    if (typeof target.isAttachment === "function" && target.isAttachment()) {
      if (target.parentItemID && typeof Zotero !== "undefined" && Zotero.Items) {
        target = Zotero.Items.get(target.parentItemID) || target;
      }
    }
    if (typeof target.isNote === "function" && target.isNote()) {
      if (target.parentItemID && typeof Zotero !== "undefined" && Zotero.Items) {
        target = Zotero.Items.get(target.parentItemID) || target;
      }
    }
    try {
      if (target.topLevelItem && typeof target.topLevelItem.isRegularItem === "function" && target.topLevelItem.isRegularItem()) {
        return target.topLevelItem;
      }
    } catch (_) {
    }
    return target && typeof target.isRegularItem === "function" && target.isRegularItem() ? target : null;
  };
  var findItemByKey = (itemKey, libraryID = null) => {
    if (!itemKey || typeof Zotero === "undefined" || !Zotero.Items) return null;
    const key = String(itemKey).trim();
    if (!key) return null;
    return getLiteratureItem(lookupBoundItem(Zotero, key, libraryID));
  };
  var STATUS_TAG_MAP = {
    idea: "PaperFlow/01-选题大纲",
    outline: "PaperFlow/01-选题大纲",
    data_collection: "PaperFlow/01-选题大纲",
    figure_preparation: "PaperFlow/02-图表初稿",
    drafting: "PaperFlow/02-图表初稿",
    internal_review: "PaperFlow/02-组内评审",
    submitted: "PaperFlow/03-已正式投稿",
    under_review: "PaperFlow/04-同行审稿中",
    revision: "PaperFlow/05-修回修订中",
    accepted: "PaperFlow/06-已录用Accepted",
    published: "PaperFlow/07-已正式发表"
  };
  var getLiteratureAnnotations = (item) => {
    const target = getLiteratureItem(item);
    if (!target) return [];
    const annotations = [];
    try {
      const attIds = typeof target.getAttachments === "function" ? target.getAttachments() : [];
      for (const attId of attIds) {
        const att = typeof Zotero !== "undefined" && Zotero.Items ? Zotero.Items.get(attId) : null;
        if (att && (typeof att.isPDFAttachment === "function" && att.isPDFAttachment() || att.contentType === "application/pdf")) {
          const groupID = Zotero.Libraries?.get?.(att.libraryID)?.groupID;
          const pdfBaseUri = groupID ? `zotero://open-pdf/groups/${groupID}/items/${att.key}` : `zotero://open-pdf/library/items/${att.key}`;
          if (typeof att.getAnnotations === "function") {
            const annos = att.getAnnotations();
            for (const a of annos || []) {
              if (a.annotationText || a.annotationComment) {
                let pageIndex = 0;
                try {
                  if (a.annotationPosition) {
                    const pos = typeof a.annotationPosition === "string" ? JSON.parse(a.annotationPosition) : a.annotationPosition;
                    pageIndex = typeof pos.pageIndex === "number" ? pos.pageIndex : 0;
                  }
                } catch (_) {
                }
                const pageNum = a.annotationPageLabel || pageIndex + 1;
                annotations.push({
                  key: a.key,
                  type: a.annotationType || "highlight",
                  text: String(a.annotationText || "").trim(),
                  comment: String(a.annotationComment || "").trim(),
                  color: a.annotationColor || "#ffd400",
                  page: pageNum,
                  pageIndex,
                  date: a.dateModified || a.dateAdded || "",
                  pdfUri: `${pdfBaseUri}?page=${pageIndex + 1}&annotation=${a.key}`
                });
              }
            }
          }
        }
      }
    } catch (err) {
      if (typeof Zotero !== "undefined") Zotero.logError?.("[PaperFlow] getLiteratureAnnotations error: " + err);
    }
    return annotations;
  };
  var getRelatedItems = (item) => {
    const target = getLiteratureItem(item);
    if (!target) return [];
    const related = [];
    try {
      if (typeof target.getRelatedItemIDs === "function") {
        const rIds = target.getRelatedItemIDs();
        for (const rId of (rIds || []).slice(0, 6)) {
          const rItem = typeof Zotero !== "undefined" && Zotero.Items ? Zotero.Items.get(rId) : null;
          const lit = getLiteratureItem(rItem);
          if (lit) {
            const date = typeof lit.getField === "function" ? lit.getField("date") : "";
            const ym = String(date || "").match(/\b(19|20)\d{2}\b/);
            related.push({
              id: lit.id,
              key: lit.key,
              title: (typeof lit.getField === "function" ? lit.getField("title") : "") || "未命名文献",
              year: ym ? ym[0] : "",
              authors: (lit.getCreators?.() || []).map((c) => c.lastName || c.name).filter(Boolean).slice(0, 2).join(", "),
              zoteroUri: itemSelectUri(lit)
            });
          }
        }
      }
    } catch (_) {
    }
    return related;
  };
  var getLiteratureCollections = (item) => {
    const target = getLiteratureItem(item);
    if (!target) return [];
    const collections2 = [];
    try {
      if (typeof target.getCollections === "function") {
        const colIds = target.getCollections();
        for (const cId of colIds || []) {
          const col = typeof Zotero !== "undefined" ? Zotero.Collections?.get?.(cId) : null;
          if (col) {
            let path = col.name;
            let parentID = col.parentID;
            let depth = 0;
            while (parentID && depth < 6) {
              const p = Zotero.Collections?.get?.(parentID);
              if (!p) break;
              path = `${p.name} / ${path}`;
              parentID = p.parentID;
              depth++;
            }
            collections2.push({
              id: col.id,
              key: col.key,
              name: col.name,
              path
            });
          }
        }
      }
    } catch (_) {
    }
    return collections2;
  };
  var getLiteratureNotes = (item) => {
    const target = getLiteratureItem(item);
    if (!target) return [];
    const notes = [];
    try {
      if (typeof target.getNotes === "function") {
        const noteIds = target.getNotes();
        for (const nId of noteIds || []) {
          const nItem = typeof Zotero !== "undefined" ? Zotero.Items?.get?.(nId) : null;
          if (nItem && typeof nItem.isNote === "function" && nItem.isNote()) {
            const rawNote = (typeof nItem.getNote === "function" ? nItem.getNote() : "") || "";
            if (rawNote.includes("[ResearchFlow]") || rawNote.includes("ResearchFlow for Zotero") || rawNote.includes("[PaperFlow]") || rawNote.includes("Zotero PaperFlow")) {
              continue;
            }
            const snippet = rawNote.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
            if (snippet || rawNote) {
              const titleMatch = rawNote.match(/<(?:h[1-6]|p|strong)[^>]*>(.*?)<\/(?:h[1-6]|p|strong)>/i);
              const noteTitle = titleMatch ? titleMatch[1].replace(/<[^>]+>/g, "").trim() : snippet.slice(0, 24) || "Zotero 笔记";
              notes.push({
                id: nItem.id,
                key: nItem.key,
                title: noteTitle,
                rawHtml: rawNote,
                snippet: snippet.slice(0, 300) + (snippet.length > 300 ? "…" : ""),
                date: nItem.dateModified || nItem.dateAdded || "",
                zoteroUri: itemSelectUri(nItem)
              });
            }
          }
        }
      }
    } catch (err) {
      if (typeof Zotero !== "undefined") Zotero.logError?.("[PaperFlow] getLiteratureNotes error: " + err);
    }
    return notes;
  };
  var getLiteratureReadingAssets = (item) => {
    const target = getLiteratureItem(item);
    if (!target) {
      return { annotations: [], notes: [], collections: [], tags: [], relatedItems: [], citekey: "", bibtex: "", citationApa: "" };
    }
    return {
      annotations: getLiteratureAnnotations(target),
      notes: getLiteratureNotes(target),
      collections: getLiteratureCollections(target),
      tags: typeof target.getTags === "function" ? target.getTags().map((t) => t.tag || String(t)).filter(Boolean) : [],
      relatedItems: getRelatedItems(target),
      citekey: extractCiteKey(target),
      bibtex: generateBibTeX(target),
      citationApa: generateAPACitation(target)
    };
  };
  var serializeLiteratureItem = (item) => {
    const target = getLiteratureItem(item);
    if (!target) return null;
    const title = (typeof target.getField === "function" ? target.getField("title") : target.title) || "无标题文献";
    const date = typeof target.getField === "function" ? target.getField("date") : target.date;
    let year = "";
    if (date) {
      const match = String(date).match(/\b(19|20)\d{2}\b/);
      year = match ? match[0] : String(date).slice(0, 4);
    }
    let authors = [];
    try {
      if (typeof target.getCreators === "function") {
        authors = target.getCreators().map((c) => c.lastName || c.name || `${c.firstName || ""} ${c.lastName || ""}`.trim()).filter(Boolean);
      }
    } catch (_) {
    }
    const publication = typeof target.getField === "function" ? target.getField("publicationTitle") || target.getField("proceedingsTitle") || target.getField("publisher") || "" : "";
    const doi = typeof target.getField === "function" ? target.getField("DOI") || "" : "";
    const url = typeof target.getField === "function" ? target.getField("url") || "" : "";
    const abstract = typeof target.getField === "function" ? target.getField("abstractNote") || "" : "";
    let tags = [];
    try {
      if (typeof target.getTags === "function") {
        tags = target.getTags().map((t) => t.tag || String(t)).filter(Boolean);
      }
    } catch (_) {
    }
    let pdfUri = null;
    try {
      if (typeof target.getAttachments === "function") {
        const attIds = target.getAttachments();
        for (const attId of attIds) {
          const att = typeof Zotero !== "undefined" && Zotero.Items ? Zotero.Items.get(attId) : null;
          if (att && (typeof att.isPDFAttachment === "function" && att.isPDFAttachment() || att.contentType === "application/pdf")) {
            const groupID = Zotero.Libraries?.get?.(att.libraryID)?.groupID;
            pdfUri = groupID ? `zotero://open-pdf/groups/${groupID}/items/${att.key}` : `zotero://open-pdf/library/items/${att.key}`;
            break;
          }
        }
      }
    } catch (_) {
    }
    const citekey = extractCiteKey(target);
    const bibtex = generateBibTeX(target);
    const citationApa = generateAPACitation(target);
    const relatedItems = getRelatedItems(target);
    const annotations = getLiteratureAnnotations(target);
    const annotationCount = annotations.length;
    const collections2 = getLiteratureCollections(target);
    const notes = getLiteratureNotes(target);
    const notesCount = notes.length;
    return {
      key: target.key || String(target.id),
      id: target.id,
      libraryID: target.libraryID,
      title,
      authors: authors.slice(0, 3).join(", ") + (authors.length > 3 ? " 等" : ""),
      authorList: authors,
      year,
      publication,
      doi,
      url,
      abstract,
      tags,
      collections: collections2,
      citekey,
      bibtex,
      citationApa,
      annotationCount,
      notesCount,
      relatedItems,
      zoteroUri: itemSelectUri(target),
      pdfUri
    };
  };

  // src/modules/academic-citation.ts
  var RFAcademicCitation = {
    itemSelectUri,
    getLiteratureItem,
    findItemByKey,
    STATUS_TAG_MAP,
    extractCiteKey,
    generateBibTeX,
    generateAPACitation,
    getLiteratureAnnotations,
    getRelatedItems,
    getLiteratureCollections,
    getLiteratureNotes,
    getLiteratureReadingAssets,
    serializeLiteratureItem
  };
  if (typeof globalThis !== "undefined") {
    globalThis.RFAcademicCitation = RFAcademicCitation;
  }
  if (typeof window !== "undefined") {
    window.RFAcademicCitation = RFAcademicCitation;
  }

  // src/modules/architecture-guard.ts
  var escapeHtml = (value) => String(value ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  function isHostDisposed() {
    return typeof Zotero !== "undefined" && Boolean(Zotero.ResearchFlow?._disposed);
  }
  function isItemEditableAndActive(item) {
    if (!item) return false;
    if (item.deleted) return false;
    if (typeof item.isEditable === "function" && !item.isEditable()) return false;
    return true;
  }
  var pendingWrites = /* @__PURE__ */ new WeakMap();
  async function enqueueWrite(item, run) {
    const previous = pendingWrites.get(item) ?? Promise.resolve();
    const next = previous.then(run, run);
    pendingWrites.set(item, next);
    try {
      return await next;
    } finally {
      if (pendingWrites.get(item) === next) pendingWrites.delete(item);
    }
  }
  var statusTags = RFAcademicCitation.STATUS_TAG_MAP;
  var managedTags = new Set(Object.values(statusTags).flatMap((name) => ["PaperFlow/", "ResearchFlow/", "RF/"].map((prefix) => prefix + name.slice(name.indexOf("/") + 1))));
  async function syncStatusTagToItem(host, item, status) {
    if (host?._disposed || isHostDisposed()) return false;
    if (!host?.getPref?.("syncStatusTags", false)) return true;
    const target = host?.getLiteratureItem ? host.getLiteratureItem(item) : item?.topLevelItem || item;
    if (!target || !Object.hasOwn(statusTags, status)) return false;
    return enqueueWrite(target, async () => {
      if (host?._disposed || isHostDisposed() || !host.getPref("syncStatusTags", false)) return false;
      if (!isItemEditableAndActive(target)) {
        Zotero.logError?.("[PaperFlow] syncStatusTagToItem blocked: Item is read-only or in trash");
        return false;
      }
      const desired = statusTags[status];
      const removed = /* @__PURE__ */ new Map();
      let added = false;
      try {
        const original = /* @__PURE__ */ new Map();
        for (const entry of target.getTags()) {
          const name = entry.tag ?? String(entry);
          if (managedTags.has(name)) original.set(name, entry.type ?? 0);
        }
        for (const [name, type] of original) {
          if (name === desired) continue;
          target.removeTag(name);
          removed.set(name, type);
        }
        if (!original.has(desired)) {
          target.addTag(desired, 0);
          added = true;
        }
        if (!added && !removed.size) return true;
        await target.saveTx();
        return true;
      } catch (error) {
        try {
          const current = new Set(target.getTags().map((entry) => entry.tag ?? String(entry)));
          if (added && current.has(desired)) target.removeTag(desired);
          for (const [name, type] of removed) if (!current.has(name)) target.addTag(name, type);
        } catch (rollback) {
          Zotero.logError?.(rollback);
        }
        Zotero.logError?.("[PaperFlow] syncStatusTagToItem error: " + error);
        return false;
      }
    });
  }
  async function addItemToPipelineCollection(host, item) {
    if (!host?.getPref?.("autoAddToPipelineCollection", true)) {
      return null;
    }
    const target = host?.getLiteratureItem ? host.getLiteratureItem(item) : item?.topLevelItem || item;
    if (!target) return null;
    if (!isItemEditableAndActive(target)) {
      if (typeof Zotero !== "undefined") {
        Zotero.logError?.("[PaperFlow] addItemToPipelineCollection blocked: Item is read-only or in trash");
      }
      return null;
    }
    const libraryID = target.libraryID || (typeof Zotero !== "undefined" ? Zotero.Libraries?.userLibraryID : 1) || 1;
    const collectionName = "🚀 Zotero PaperFlow 论文管线";
    try {
      const collections2 = typeof Zotero !== "undefined" && Zotero.getCollections ? Zotero.getCollections(libraryID) : [];
      let targetCol = (collections2 || []).find((c) => c.name === collectionName);
      if (!targetCol && typeof Zotero !== "undefined" && Zotero.Collection) {
        targetCol = new Zotero.Collection();
        targetCol.name = collectionName;
        targetCol.libraryID = libraryID;
        await targetCol.saveTx();
      }
      if (targetCol && typeof target.getCollections === "function") {
        const itemCols = target.getCollections();
        if (!itemCols.includes(targetCol.id)) {
          target.setCollections([...itemCols, targetCol.id]);
          await target.saveTx();
        }
      }
      return targetCol;
    } catch (e) {
      if (typeof Zotero !== "undefined") {
        Zotero.logError?.("[PaperFlow] addItemToPipelineCollection error: " + e);
      }
      return null;
    }
  }
  async function syncManuscriptToChildNote(host, item, manuscript = null) {
    if (host?._disposed || isHostDisposed()) return null;
    const target = host?.getLiteratureItem ? host.getLiteratureItem(item) : item?.topLevelItem || item;
    if (!target) return null;
    if (!isItemEditableAndActive(target)) {
      if (typeof Zotero !== "undefined") {
        Zotero.logError?.("[PaperFlow] syncManuscriptToChildNote blocked: Item is read-only or in trash");
      }
      return null;
    }
    return enqueueWrite(target, () => writeManuscriptNote(host, target, manuscript));
  }
  async function writeManuscriptNote(host, target, manuscript) {
    if (host?._disposed || isHostDisposed() || !isItemEditableAndActive(target)) return null;
    try {
      const db = await host.loadDatabase();
      if (host?._disposed || isHostDisposed() || !isItemEditableAndActive(target)) return null;
      const { matches } = matchManuscripts(db.manuscripts || [], target);
      if (matches.length !== 1) return null;
      const targetMan = matches[0];
      if (manuscript && (!manuscript.id || manuscript.id !== targetMan.id || !matchManuscripts([manuscript], target).matches.length)) return null;
      const meta = (host?.serializeLiteratureItem ? host.serializeLiteratureItem(target) : null) || (typeof RFAcademicCitation !== "undefined" && RFAcademicCitation.serializeLiteratureItem ? RFAcademicCitation.serializeLiteratureItem(target) : null) || {};
      const statusMap = {
        idea: "选题萌芽",
        outline: "大纲规划",
        data_collection: "数据整理",
        figure_preparation: "图表绘制",
        drafting: "初稿撰写中",
        internal_review: "组内评审",
        submitted: "已正式投稿",
        under_review: "期刊同行审稿中",
        revision: "审稿意见修回修订中",
        accepted: "🎉 已正式录用 (Accepted)",
        published: "🚀 正式发表 (Published)"
      };
      const statusText = statusMap[targetMan.status] || targetMan.status || "撰写中";
      const linkedSubmissions = (db.submissions || []).filter((s) => s.manuscriptId === targetMan.id);
      const predecessorIds = new Set(linkedSubmissions.map((s) => s.previousSubmissionId || s.transferredFromId).filter(Boolean));
      const activeCandidates = linkedSubmissions.filter((s) => !predecessorIds.has(s.id));
      const parseSubTime = (v) => Date.parse(v || "") || 0;
      const roundOf = (s) => Number(s?.round ?? s?.roundIndex) || 1;
      const sub = [...activeCandidates.length ? activeCandidates : linkedSubmissions].sort(
        (a, b) => roundOf(b) - roundOf(a) || parseSubTime(b.submissionDate || b.submittedAt || b.createdAt) - parseSubTime(a.submissionDate || a.submittedAt || a.createdAt) || parseSubTime(b.createdAt) - parseSubTime(a.createdAt) || String(a.id || "").localeCompare(String(b.id || ""))
      )[0] || null;
      const targetJournalName = sub?.targetJournal || sub?.journalName || targetMan.targetJournal || targetMan.targetJournals?.[0] || "待定";
      let noteHtml = `<h1>🚀 [Zotero PaperFlow] 论文稿件与审稿跟踪快报</h1>`;
      noteHtml += `<p><strong>稿件标题：</strong>${escapeHtml(targetMan.title)}</p>`;
      noteHtml += `<p><strong>目标期刊：</strong>${escapeHtml(targetJournalName)} | <strong>当前状态：</strong><span style="color:#e11d48; font-weight:700;">${escapeHtml(statusText)}</span></p>`;
      if (sub?.externalManuscriptId) {
        noteHtml += `<p><strong>期刊稿号 (Manuscript ID)：</strong><code>${escapeHtml(sub.externalManuscriptId)}</code></p>`;
      }
      if (targetMan.citekey || meta.citekey) {
        noteHtml += `<p><strong>Citation Key:</strong> <code>[@${escapeHtml(targetMan.citekey || meta.citekey)}]</code></p>`;
      }
      if (targetMan.doi) {
        noteHtml += `<p><strong>DOI:</strong> <a href="https://doi.org/${encodeURIComponent(targetMan.doi)}">${escapeHtml(targetMan.doi)}</a></p>`;
      }
      noteHtml += `<p><strong>关联文献：</strong>${escapeHtml(meta.title || targetMan.title)} (${escapeHtml(meta.authors || "")} ${escapeHtml(meta.year || "")})</p>`;
      if (meta.citationApa) {
        noteHtml += `<p><strong>标准引用 (APA):</strong> ${escapeHtml(meta.citationApa)}</p>`;
      }
      if (targetMan.abstract) {
        noteHtml += `<h3>📄 稿件摘要 / 研读笔记草稿</h3><blockquote>${escapeHtml(targetMan.abstract).replace(/\n/g, "<br/>")}</blockquote>`;
      }
      if (sub && Array.isArray(sub.timelineNodes) && sub.timelineNodes.length > 0) {
        noteHtml += `<h3>📅 稿件管线里程碑时间轴</h3><ul>`;
        for (const node of sub.timelineNodes) {
          const isCompleted = Boolean(node.completed || node.completeDate || node.status === "completed" || node.status === "done");
          const completedMark = isCompleted ? "✅" : "⏳";
          const rawDate = node.completeDate || node.date || node.planDate || node.dueDate || "";
          const dateStr = rawDate ? ` (${escapeHtml(String(rawDate).slice(0, 10))})` : "";
          noteHtml += `<li>${completedMark} <strong>${escapeHtml(node.name)}</strong>${dateStr}</li>`;
        }
        noteHtml += `</ul>`;
      }
      if (sub?.refereeFeedback) {
        noteHtml += `<h3>📝 审稿人总体意见与修回要点</h3>`;
        noteHtml += `<blockquote>${escapeHtml(sub.refereeFeedback).replace(/\n/g, "<br/>")}</blockquote>`;
      }
      const reviewRows = Array.isArray(sub?.reviewMatrix) && sub.reviewMatrix.length > 0 ? sub.reviewMatrix : Array.isArray(sub?.rebuttalMatrix) ? sub.rebuttalMatrix : [];
      if (reviewRows.length > 0) {
        noteHtml += `<h3>📋 审稿人逐条意见与修回回复矩阵 (Response Matrix)</h3>`;
        noteHtml += `<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse; width:100%; font-size:12px; border-color:#cbd5e1;">`;
        noteHtml += `<tr style="background:#f1f5f9; font-weight:600;"><th style="width:45%; text-align:left;">审稿人意见 (Reviewer Comment)</th><th style="width:55%; text-align:left;">作者修回回复 (Author Response)</th></tr>`;
        const statusBadgeMap = {
          addressed: { text: "✔ 已答复", bg: "#dcfce7", color: "#166534" },
          clarified: { text: "💬 已辩明", bg: "#ccfbf1", color: "#115e59" },
          in_progress: { text: "⏳ 处理中", bg: "#fef3c7", color: "#92400e" },
          pending: { text: "⭕ 待处理", bg: "#f1f5f9", color: "#475569" }
        };
        for (let i = 0; i < reviewRows.length; i++) {
          const r = reviewRows[i];
          const cmt = escapeHtml(r.comment || "").replace(/\n/g, "<br/>");
          const resp = escapeHtml(r.response || "").replace(/\n/g, "<br/>");
          const reviewerBadge = r.reviewer ? ` <span style="background:#e0e7ff; color:#3730a3; padding:1px 5px; border-radius:3px; font-size:10px;">${escapeHtml(r.reviewer)}</span>` : "";
          const resolvedStatusKey = r.status || (r.response && String(r.response).trim() ? "addressed" : "pending");
          const statusMeta = statusBadgeMap[resolvedStatusKey] || statusBadgeMap.pending;
          const statusBadge = ` <span style="background:${statusMeta.bg}; color:${statusMeta.color}; padding:1px 5px; border-radius:3px; font-size:10px;">${statusMeta.text}</span>`;
          const changesRow = r.changes ? `<div style="margin-top:4px; font-size:11px; color:#0369a1;"><strong>📝 修改说明:</strong> ${escapeHtml(r.changes)}</div>` : "";
          noteHtml += `<tr><td style="vertical-align:top; background:#f8fafc;"><strong>#${i + 1}</strong>${reviewerBadge}${statusBadge}<br/>${cmt || '<em style="color:#94a3b8;">暂无内容</em>'}</td><td style="vertical-align:top;">${resp || '<em style="color:#94a3b8;">待撰写回复</em>'}${changesRow}</td></tr>`;
        }
        noteHtml += `</table>`;
      }
      noteHtml += `<hr/><p style="font-size:11px;color:#94a3b8;">由 Zotero PaperFlow 自动生成并同步至 Zotero 云端笔记 | 更新时间：${(/* @__PURE__ */ new Date()).toLocaleString()}</p>`;
      let targetNote = null;
      for (const nid of target.getNotes?.() ?? []) {
        const note = Zotero.Items.get(nid);
        if (!note?.isNote?.() || note.deleted || note.libraryID !== target.libraryID || (note.parentItemID ?? note.parentID) !== target.id || !note.hasTag?.("ResearchFlow")) continue;
        const content = note.getNote();
        if (!content.includes("<h1>🚀 [Zotero PaperFlow] 论文稿件与审稿跟踪快报</h1>") || !content.includes("由 Zotero PaperFlow 自动生成并同步至 Zotero 云端笔记 | 更新时间：")) continue;
        if (targetNote || !isItemEditableAndActive(note)) return null;
        targetNote = note;
      }
      if (host?._disposed || isHostDisposed() || !isItemEditableAndActive(target)) return null;
      if (targetNote) {
        const previous = targetNote.getNote();
        targetNote.setNote(noteHtml);
        const pending = targetNote.getNote();
        try {
          await targetNote.saveTx();
        } catch (error) {
          if (targetNote.getNote() === pending) targetNote.setNote(previous);
          throw error;
        }
      } else if (typeof Zotero !== "undefined" && Zotero.Item) {
        const newNote = new Zotero.Item("note");
        newNote.libraryID = target.libraryID;
        newNote.parentID = target.id;
        newNote.setNote(noteHtml);
        newNote.addTag("ResearchFlow");
        await newNote.saveTx();
        targetNote = newNote;
      }
      return targetNote;
    } catch (e) {
      if (typeof Zotero !== "undefined") {
        Zotero.logError?.("[PaperFlow] syncManuscriptToChildNote error: " + e);
      }
      return null;
    }
  }
  var RFArchitectureGuard2 = {
    isItemEditableAndActive,
    syncStatusTagToItem,
    syncManuscriptToChildNote,
    addItemToPipelineCollection
  };
  if (typeof globalThis !== "undefined") {
    globalThis.RFArchitectureGuard = RFArchitectureGuard2;
  }
  if (typeof window !== "undefined") {
    window.RFArchitectureGuard = RFArchitectureGuard2;
  }

  // src/modules/ui-utils/lifecycle.ts
  function createFallbackController() {
    let aborted = false;
    let reason;
    const listeners = /* @__PURE__ */ new Set();
    const signal = {
      get aborted() {
        return aborted;
      },
      get reason() {
        return reason;
      },
      addEventListener(type, listener) {
        if (type !== "abort" || typeof listener !== "function") return;
        if (aborted) {
          try {
            listener({ type: "abort" });
          } catch (_) {
          }
          return;
        }
        listeners.add(listener);
      },
      removeEventListener(type, listener) {
        if (type !== "abort") return;
        listeners.delete(listener);
      }
    };
    return {
      signal,
      abort(nextReason) {
        if (aborted) return;
        aborted = true;
        reason = nextReason;
        const snapshot = Array.from(listeners);
        listeners.clear();
        for (const listener of snapshot) {
          try {
            listener({ type: "abort" });
          } catch (_) {
          }
        }
      }
    };
  }
  function isNativeAbortSignal(signal) {
    return typeof AbortSignal !== "undefined" && signal instanceof AbortSignal;
  }
  function createLifecycleScope(parentSignal) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : createFallbackController();
    const cleanups = /* @__PURE__ */ new Set();
    let localAborted = false;
    const runCleanups = () => {
      const snapshot = Array.from(cleanups);
      cleanups.clear();
      for (const cleanup of snapshot) {
        try {
          cleanup();
        } catch (_) {
        }
      }
    };
    const abort = (reason) => {
      if (localAborted) return;
      localAborted = true;
      try {
        controller.abort(reason);
      } catch (_) {
      }
      runCleanups();
    };
    if (parentSignal) {
      if (parentSignal.aborted) {
        abort(parentSignal.reason);
      } else if (typeof parentSignal.addEventListener === "function") {
        const onParentAbort = () => abort(parentSignal.reason);
        parentSignal.addEventListener("abort", onParentAbort, { once: true });
        cleanups.add(() => {
          try {
            parentSignal.removeEventListener?.("abort", onParentAbort);
          } catch (_) {
          }
        });
      }
    }
    const scope = {
      signal: controller.signal,
      get aborted() {
        return localAborted || Boolean(controller.signal?.aborted);
      },
      abort,
      onAbort(fn) {
        if (typeof fn !== "function") return () => {
        };
        if (scope.aborted) {
          try {
            fn();
          } catch (_) {
          }
          return () => {
          };
        }
        cleanups.add(fn);
        return () => {
          cleanups.delete(fn);
        };
      },
      on(target, type, listener, options) {
        if (!target || typeof target.addEventListener !== "function" || typeof listener !== "function" || scope.aborted) {
          return () => {
          };
        }
        const capture = typeof options === "boolean" ? options : Boolean(options?.capture);
        const baseOpts = typeof options === "boolean" ? { capture: options } : options ? { ...options } : {};
        const listenerOptions = isNativeAbortSignal(controller.signal) ? { ...baseOpts, signal: controller.signal } : typeof options === "boolean" ? options : options || void 0;
        target.addEventListener(type, listener, listenerOptions);
        const detach = () => {
          cleanups.delete(detach);
          if (typeof target.removeEventListener === "function") {
            try {
              target.removeEventListener(type, listener, capture);
            } catch (_) {
            }
          }
        };
        cleanups.add(detach);
        return detach;
      },
      setTimeout(fn, delay = 0) {
        const st = globalThis.setTimeout;
        const ct = globalThis.clearTimeout;
        if (scope.aborted || typeof st !== "function") return 0;
        let timerId = 0;
        const cancel = () => {
          cleanups.delete(cancel);
          if (timerId && typeof ct === "function") {
            ct(timerId);
            timerId = 0;
          }
        };
        cleanups.add(cancel);
        timerId = st(() => {
          cleanups.delete(cancel);
          timerId = 0;
          if (!scope.aborted) fn();
        }, delay);
        return timerId;
      },
      setInterval(fn, delay = 0) {
        const si = globalThis.setInterval;
        const ci = globalThis.clearInterval;
        if (scope.aborted || typeof si !== "function") return 0;
        let timerId = 0;
        const cancel = () => {
          cleanups.delete(cancel);
          if (timerId && typeof ci === "function") {
            ci(timerId);
            timerId = 0;
          }
        };
        cleanups.add(cancel);
        timerId = si(() => {
          if (!scope.aborted) fn();
        }, delay);
        return timerId;
      },
      raf(fn) {
        const req = globalThis.requestAnimationFrame;
        const can = globalThis.cancelAnimationFrame;
        if (scope.aborted) return 0;
        if (typeof req !== "function") {
          return scope.setTimeout(() => fn(Date.now()), 0);
        }
        let rafId = 0;
        const cancel = () => {
          cleanups.delete(cancel);
          if (rafId && typeof can === "function") {
            can(rafId);
            rafId = 0;
          }
        };
        cleanups.add(cancel);
        rafId = req((ts) => {
          cleanups.delete(cancel);
          rafId = 0;
          if (!scope.aborted) fn(ts);
        });
        return rafId;
      },
      child() {
        return createLifecycleScope(controller.signal);
      }
    };
    return scope;
  }

  // src/modules/item-pane.ts
  function isZhHostLocale(host) {
    const hasPrefTracker = typeof Services !== "undefined" && typeof Services?.prefs?.prefHasUserValue === "function";
    if (!hasPrefTracker || Services.prefs.prefHasUserValue("extensions.researchflow.language")) {
      const prefLang = String(host?.getPref?.("language", "") || "").toLowerCase();
      if (prefLang === "en") return false;
      if (prefLang === "zh") return true;
    }
    const loc = String(typeof Zotero !== "undefined" && Zotero.locale || "").toLowerCase();
    return !loc || loc.startsWith("zh");
  }
  function copyToClipboard(text) {
    if (!text) return;
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).catch(() => {
        });
        return;
      }
    } catch (_) {
    }
    try {
      const g = typeof globalThis !== "undefined" ? globalThis : {};
      const comp = typeof Components !== "undefined" ? Components : g.Components;
      const classes = typeof Cc !== "undefined" ? Cc : g.Cc || comp?.["classes"];
      const interfaces = typeof Ci !== "undefined" ? Ci : g.Ci || comp?.["interfaces"];
      const clipboard = classes?.["@mozilla.org/widget/clipboardhelper;1"]?.getService(interfaces?.nsIClipboardHelper);
      if (clipboard) clipboard.copyString(text);
    } catch (_) {
    }
  }
  function registerItemPaneSection(host) {
    if (typeof Zotero === "undefined" || typeof Zotero.ItemPaneManager?.registerSection !== "function") return null;
    try {
      const sectionStates = /* @__PURE__ */ new WeakMap();
      const icon = `${host.CHROME_ROOT || "chrome://researchflow/content/"}icons/researchflow.svg`;
      const ADDON_ID2 = host.addonId || "zotero-paperflow@groele.org";
      const sectionID = Zotero.ItemPaneManager.registerSection({
        paneID: "researchflow-item-pane",
        pluginID: ADDON_ID2,
        header: { l10nID: "researchflow-item-pane-header", icon },
        sidenav: { l10nID: "researchflow-item-pane-sidenav", icon },
        onInit: ({ doc, body, item, refresh }) => {
          const document = doc || body?.ownerDocument;
          if (document) {
            host.ensureLocalization?.(document);
          }
          const target = host.getLiteratureItem?.(item) || item;
          const paneScope = createLifecycleScope();
          const state = {
            itemKey: target?.key || null,
            refresh,
            paneScope,
            renderScope: null,
            onDataChanged: () => {
              if (paneScope.aborted) return;
              Promise.resolve(refresh?.()).catch((err) => {
                if (typeof Zotero !== "undefined") Zotero.logError?.("[PaperFlow] ItemPane refresh failed: " + err);
              });
            }
          };
          host.registerDataListener?.(state.onDataChanged);
          sectionStates.set(body, state);
        },
        onDestroy: ({ body }) => {
          const state = sectionStates.get(body);
          state?.renderScope?.abort("pane-destroy");
          state?.paneScope?.abort("pane-destroy");
          if (state?.onDataChanged) {
            host.unregisterDataListener?.(state.onDataChanged);
          }
          sectionStates.delete(body);
        },
        onItemChange: ({ body, item, setEnabled }) => {
          const target = host.getLiteratureItem?.(item) || item;
          const state = sectionStates.get(body);
          if (state) {
            state.renderScope?.abort("item-changed");
            state.itemKey = target?.key || null;
          }
          setEnabled(Boolean(target));
        },
        onRender: async ({ doc, body, item, setSectionSummary }) => {
          if (!body) return;
          const state = sectionStates.get(body);
          if (state?.paneScope?.aborted) return;
          state?.renderScope?.abort("re-render");
          const renderScope = createLifecycleScope(state?.paneScope?.signal);
          if (state) state.renderScope = renderScope;
          const document = doc || body.ownerDocument;
          body.replaceChildren();
          const target = host.getLiteratureItem?.(item) || item;
          if (!target) return;
          const isReadOnly = Boolean(target.deleted || typeof target.isEditable === "function" && !target.isEditable());
          const db = host._cachedData || await host.loadDatabase();
          if (renderScope.aborted) return;
          const { matches: manuscripts, needsLink } = matchManuscripts(db.manuscripts || [], target);
          const zh = isZhHostLocale(host);
          const count = manuscripts.length;
          setSectionSummary?.(count ? zh ? `${count} 个稿件管线` : `${count} pipeline(s)` : "");
          const wrap = document.createElement("div");
          wrap.style.cssText = 'display:flex; flex-direction:column; gap:8px; padding:6px 2px; font-size:12px; font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif; width:100%; box-sizing:border-box;';
          if (count > 0) {
            manuscripts.forEach((m) => {
              const card = document.createElement("div");
              card.style.cssText = "background:var(--fill-secondary, var(--background-secondary, rgba(127,127,127,0.06))); border:1px solid var(--border-primary, var(--border-color, rgba(127,127,127,0.2))); border-radius:6px; padding:8px 10px; display:flex; flex-direction:column; gap:6px; box-sizing:border-box; color:var(--text-primary, inherit);";
              const header = document.createElement("div");
              header.style.cssText = "display:flex; align-items:center; justify-content:space-between; gap:6px;";
              const titleEl = document.createElement("div");
              titleEl.style.cssText = "font-weight:600; font-size:12px; color:#e11d48; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; flex:1;";
              titleEl.textContent = m.title || (zh ? "未命名稿件" : "Untitled Manuscript");
              const statusStyles = {
                planning: { bg: "rgba(6,182,212,0.12)", color: "#0891b2", label: zh ? "规划中" : "Planning", pct: 15 },
                idea: { bg: "rgba(6,182,212,0.12)", color: "#0891b2", label: zh ? "选题中" : "Idea", pct: 15 },
                in_progress: { bg: "rgba(99,102,241,0.12)", color: "#6366f1", label: zh ? "正在进行" : "In Progress", pct: 40 },
                drafting: { bg: "rgba(99,102,241,0.12)", color: "#6366f1", label: zh ? "初稿撰写" : "Drafting", pct: 40 },
                under_review: { bg: "rgba(99,102,241,0.18)", color: "#4f46e5", label: zh ? "同行审稿" : "Under Review", pct: 65 },
                revision: { bg: "rgba(217,119,6,0.12)", color: "#d97706", label: zh ? "修回修订" : "Revision", pct: 80 },
                accepted: { bg: "rgba(5,150,105,0.12)", color: "#059669", label: zh ? "已录用" : "Accepted", pct: 95 },
                published: { bg: "rgba(225,29,72,0.12)", color: "#e11d48", label: zh ? "已发表" : "Published", pct: 100 }
              };
              const st = statusStyles[m.status] || { bg: "rgba(99,102,241,0.12)", color: "#6366f1", label: m.status || (zh ? "撰写中" : "Drafting"), pct: 50 };
              const badge = document.createElement("span");
              badge.style.cssText = `font-size:10px; padding:2px 7px; border-radius:4px; background:${st.bg}; color:${st.color}; font-weight:600; white-space:nowrap;`;
              badge.textContent = st.label;
              header.append(titleEl, badge);
              const progTrack = document.createElement("div");
              progTrack.style.cssText = "width:100%; height:3px; background:var(--fill-tertiary, rgba(127,127,127,0.15)); border-radius:2px; overflow:hidden;";
              const progFill = document.createElement("div");
              progFill.style.cssText = `width:${st.pct}%; height:100%; background:${st.color}; border-radius:2px; transition:width 0.3s ease;`;
              progTrack.appendChild(progFill);
              const meta = document.createElement("div");
              meta.style.cssText = "font-size:11px; color:var(--text-secondary, #64748b); display:flex; justify-content:space-between;";
              meta.textContent = m.targetJournal ? zh ? `目标期刊: ${m.targetJournal}` : `Target: ${m.targetJournal}` : zh ? "自拟稿件管线" : "Manuscript Pipeline";
              const actionRow = document.createElement("div");
              actionRow.style.cssText = "display:flex; gap:6px; justify-content:flex-end; margin-top:4px; flex-wrap:wrap;";
              const btnView = document.createElement("button");
              btnView.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid #e11d48; background:transparent; color:#e11d48; cursor:pointer; font-weight:500;";
              btnView.textContent = zh ? "🔍 查看" : "🔍 Open";
              btnView.title = zh ? "在 Zotero PaperFlow 工作台中打开该稿件" : "Open manuscript in Zotero PaperFlow workspace";
              renderScope.on(btnView, "click", () => {
                host.triggerResearchFlowOpen?.(document.defaultView, { view: "view-manuscripts", manuscriptId: m.id });
              });
              actionRow.appendChild(btnView);
              const btnSyncNote = document.createElement("button");
              btnSyncNote.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid var(--border-primary, #cbd5e1); background:var(--fill-secondary, rgba(127,127,127,0.08)); color:var(--text-primary, #334155); font-weight:500;";
              const syncLabel = zh ? "📝 同步笔记" : "📝 Sync Note";
              btnSyncNote.textContent = syncLabel;
              if (count > 1) {
                btnSyncNote.disabled = true;
                btnSyncNote.textContent = zh ? "多个稿件关联，请在工作台核对" : "Multiple links. Review in workspace";
              } else if (isReadOnly) {
                btnSyncNote.disabled = true;
                btnSyncNote.style.opacity = "0.5";
                btnSyncNote.style.cursor = "not-allowed";
                btnSyncNote.title = zh ? "条目处于只读库或回收站，不可同步笔记" : "Item is read-only or in trash";
              } else {
                btnSyncNote.style.cursor = "pointer";
                btnSyncNote.title = zh ? "将稿件进展与审稿矩阵同步为文献子笔记" : "Sync manuscript progress & review matrix to child note";
                renderScope.on(btnSyncNote, "click", async () => {
                  btnSyncNote.textContent = zh ? "⏳ 同步中..." : "⏳ Syncing...";
                  const note = await host.syncManuscriptToChildNote?.(target, m);
                  if (renderScope.aborted) return;
                  if (note) {
                    btnSyncNote.textContent = zh ? "✅ 已同步" : "✅ Synced";
                    renderScope.setTimeout(() => {
                      btnSyncNote.textContent = syncLabel;
                    }, 2e3);
                  } else {
                    btnSyncNote.textContent = zh ? "❌ 失败" : "❌ Failed";
                  }
                });
              }
              actionRow.appendChild(btnSyncNote);
              const metaData = host.serializeLiteratureItem?.(target);
              if (metaData?.pdfUri) {
                const btnPdf = document.createElement("button");
                btnPdf.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid #059669; background:transparent; color:#059669; cursor:pointer; font-weight:500;";
                btnPdf.textContent = "📖 PDF";
                btnPdf.title = zh ? "在 Zotero PDF 阅读器中打开" : "Open in Zotero PDF reader";
                renderScope.on(btnPdf, "click", () => {
                  host.openPdfAttachment?.(target);
                });
                actionRow.appendChild(btnPdf);
              }
              const synergyBar = document.createElement("div");
              synergyBar.style.cssText = "display:flex; align-items:center; justify-content:space-between; font-size:11px; color:var(--text-secondary, #475569); background:var(--fill-tertiary, rgba(127,127,127,0.08)); padding:4px 6px; border-radius:4px; margin-top:2px;";
              const citeChip = document.createElement("span");
              citeChip.style.cssText = "cursor:pointer; font-family:monospace; background:rgba(37,99,235,0.08); color:#2563eb; padding:1px 5px; border-radius:3px; font-weight:600;";
              citeChip.textContent = `[@${metaData?.citekey || ""}]`;
              citeChip.title = zh ? "点击复制 Citation Key" : "Copy Citation Key";
              renderScope.on(citeChip, "click", () => {
                copyToClipboard(`[@${metaData?.citekey || ""}]`);
                citeChip.textContent = zh ? "✅ 已复制" : "✅ Copied";
                renderScope.setTimeout(() => {
                  citeChip.textContent = `[@${metaData?.citekey || ""}]`;
                }, 1800);
              });
              const annoInfo = document.createElement("span");
              annoInfo.style.cssText = "font-size:10px; color:var(--text-secondary, #64748b);";
              annoInfo.textContent = metaData?.annotationCount > 0 ? zh ? `📑 ${metaData.annotationCount} 条批注` : `📑 ${metaData.annotationCount} annotation(s)` : zh ? "暂无批注" : "No annotations";
              const notesInfo = document.createElement("span");
              notesInfo.style.cssText = "font-size:10px; color:#2563eb;";
              notesInfo.textContent = metaData?.notesCount > 0 ? zh ? `📝 ${metaData.notesCount} 篇笔记` : `📝 ${metaData.notesCount} note(s)` : "";
              synergyBar.append(citeChip, annoInfo);
              if (metaData?.notesCount > 0) synergyBar.appendChild(notesInfo);
              const btnApa = document.createElement("button");
              btnApa.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid var(--border-primary, #cbd5e1); background:var(--fill-secondary, rgba(127,127,127,0.08)); color:var(--text-secondary, #475569); cursor:pointer; font-weight:500;";
              const apaLabel = zh ? "📋 引用" : "📋 Cite";
              btnApa.textContent = apaLabel;
              btnApa.title = zh ? "复制标准引用 (APA)" : "Copy APA Citation";
              renderScope.on(btnApa, "click", () => {
                copyToClipboard(metaData?.citationApa || "");
                btnApa.textContent = zh ? "✅ 已复制" : "✅ Copied";
                renderScope.setTimeout(() => {
                  btnApa.textContent = apaLabel;
                }, 1800);
              });
              const btnBib = document.createElement("button");
              btnBib.style.cssText = "font-size:11px; padding:3px 8px; border-radius:4px; border:1px solid var(--border-primary, #cbd5e1); background:var(--fill-secondary, rgba(127,127,127,0.08)); color:var(--text-secondary, #475569); cursor:pointer; font-weight:500;";
              btnBib.textContent = "📋 BibTeX";
              btnBib.title = zh ? "复制 BibTeX 引用条目" : "Copy BibTeX Entry";
              renderScope.on(btnBib, "click", () => {
                copyToClipboard(metaData?.bibtex || "");
                btnBib.textContent = zh ? "✅ 已复制" : "✅ Copied";
                renderScope.setTimeout(() => {
                  btnBib.textContent = "📋 BibTeX";
                }, 1800);
              });
              actionRow.insertBefore(btnBib, actionRow.firstChild);
              actionRow.insertBefore(btnApa, actionRow.firstChild);
              card.append(header, progTrack, meta, synergyBar, actionRow);
              wrap.appendChild(card);
            });
          } else {
            const emptyCard = document.createElement("div");
            emptyCard.style.cssText = "background:var(--fill-secondary, var(--background-secondary, rgba(127,127,127,0.04))); border:1px dashed var(--border-primary, var(--border-color, rgba(127,127,127,0.25))); border-radius:6px; padding:14px; text-align:center; display:flex; flex-direction:column; align-items:center; gap:8px;";
            const emptyText = document.createElement("div");
            emptyText.style.cssText = "font-size:11px; color:var(--text-secondary, #64748b);";
            emptyText.textContent = needsLink ? zh ? "无法确认旧关联所属的文库，请选择「关联现有稿件」重新绑定。" : "Library unclear. Choose Link Existing to reconnect the manuscript." : zh ? "此文献尚未关联论文稿件管线" : "No manuscript pipelines linked to this item";
            const btnRow = document.createElement("div");
            btnRow.style.cssText = "display:flex; gap:8px;";
            const createBtn = document.createElement("button");
            createBtn.style.cssText = "font-size:11px; padding:5px 12px; border-radius:5px; background:linear-gradient(135deg, #e11d48, #be123c); color:#fff; border:1px solid #be123c; font-weight:500;";
            createBtn.textContent = zh ? "➕ 新建稿件管线" : "➕ New Pipeline";
            const linkBtn = document.createElement("button");
            linkBtn.style.cssText = "font-size:11px; padding:5px 12px; border-radius:5px; background:var(--fill-secondary, rgba(127,127,127,0.1)); color:var(--text-primary, #334155); border:1px solid var(--border-primary, #cbd5e1); font-weight:500;";
            linkBtn.textContent = zh ? "🔗 关联现有稿件" : "🔗 Link Existing";
            if (isReadOnly) {
              createBtn.disabled = true;
              createBtn.style.opacity = "0.5";
              createBtn.style.cursor = "not-allowed";
              createBtn.title = zh ? "条目处于只读库或回收站，不可创建稿件管线" : "Item is read-only or in trash";
              linkBtn.disabled = true;
              linkBtn.style.opacity = "0.5";
              linkBtn.style.cursor = "not-allowed";
              linkBtn.title = zh ? "条目处于只读库或回收站，不可关联稿件" : "Item is read-only or in trash";
            } else {
              createBtn.style.cursor = "pointer";
              renderScope.on(createBtn, "click", () => {
                const serialized = host.serializeLiteratureItem?.(target);
                host.triggerResearchFlowOpen?.(document.defaultView, { action: "create_manuscript_from_item", item: serialized });
              });
              linkBtn.style.cursor = "pointer";
              renderScope.on(linkBtn, "click", () => {
                const serialized = host.serializeLiteratureItem?.(target);
                host.triggerResearchFlowOpen?.(document.defaultView, { action: "link_item_to_manuscript", item: serialized });
              });
            }
            btnRow.append(createBtn, linkBtn);
            emptyCard.append(emptyText, btnRow);
            wrap.appendChild(emptyCard);
          }
          body.appendChild(wrap);
        }
      });
      return sectionID;
    } catch (err) {
      if (typeof Zotero !== "undefined") Zotero.logError?.("[PaperFlow] registerItemPaneSection error: " + err);
      return null;
    }
  }
  var RFItemPaneSection2 = {
    registerItemPaneSection
  };
  if (typeof globalThis !== "undefined") {
    globalThis.RFItemPaneSection = RFItemPaneSection2;
  }
  if (typeof window !== "undefined") {
    window.RFItemPaneSection = RFItemPaneSection2;
  }

  // src/host/prefs-state.ts
  var hostPrefsStateMethods = {
    ensureLocalization(doc) {
      if (!doc || this.localizedDocs.has(doc)) return;
      const existing = doc.querySelector('link[rel="localization"][href="researchflow.ftl"]');
      if (existing) return;
      try {
        doc.defaultView?.MozXULElement?.insertFTLIfNeeded("researchflow.ftl");
        if (doc.querySelector('link[rel="localization"][href="researchflow.ftl"]')) {
          this.localizedDocs.add(doc);
        }
      } catch (error) {
        Zotero.logError?.("[PaperFlow] Could not load translations: " + error);
      }
    },
    getPref(key, defaultValue) {
      try {
        if (Zotero.Prefs) {
          const val = Zotero.Prefs.get(`${PREF_PREFIX}${key}`, true);
          return val !== void 0 ? val : defaultValue;
        }
      } catch (_) {
      }
      return defaultValue;
    },
    setPref(key, value) {
      try {
        if (Zotero.Prefs) {
          Zotero.Prefs.set(`${PREF_PREFIX}${key}`, value, true);
        }
      } catch (_) {
      }
    },
    getDataFilePath() {
      return PathUtils.join(Zotero.DataDirectory.dir, "researchflow-data.json");
    },
    getSyncedSettingsFromPrefs(existingSettings = {}) {
      const s = { ...existingSettings || {} };
      const get = (k, def) => this.getPref(k, def);
      s.windowMode = get("windowMode", "tab");
      s.defaultView = get("defaultView", "view-dashboard");
      s.language = get("language", "en");
      s.theme = get("theme", "system");
      s.subwindowAlwaysOnTop = Boolean(get("subwindowAlwaysOnTop", false));
      s.subwindowCompactMode = Boolean(get("subwindowCompactMode", true));
      s.enableItemPane = Boolean(get("enableItemPane", false));
      s.showContextMenu = Boolean(get("showContextMenu", false));
      s.enableReaderIntegration = Boolean(get("enableReaderIntegration", true));
      s.syncStatusTags = Boolean(get("syncStatusTags", false));
      s.locateOnManuscriptClick = Boolean(get("locateOnManuscriptClick", true));
      s.autoLinkSelectedPaper = Boolean(get("autoLinkSelectedPaper", true));
      s.showJournalPortals = Boolean(get("showJournalPortals", true));
      s.collapseEmptyKanbanStages = Boolean(get("collapseEmptyKanbanStages", false));
      s.defaultRebuttalExportFormat = get("defaultRebuttalExportFormat", "latex");
      s.autoSync = Boolean(get("autoSync", true));
      s.autoBackupOnSave = Boolean(get("autoBackupOnSave", true));
      s.importMode = get("importMode", "merge");
      s.autoSyncChildNotes = Boolean(get("autoSyncChildNotes", true));
      s.autoAddToPipelineCollection = Boolean(get("autoAddToPipelineCollection", true));
      s.enableAcceptanceCelebration = Boolean(get("enableAcceptanceCelebration", true));
      return s;
    },
    getBackupFilePath() {
      return PathUtils.join(Zotero.DataDirectory.dir, "researchflow-pre-import-backup.json");
    },
    getUiStateFilePath() {
      return PathUtils.join(Zotero.DataDirectory.dir, "researchflow-ui-state.json");
    },
    async loadUiState() {
      if (this._uiState) return this._uiState;
      const filePath = this.getUiStateFilePath();
      if (!await IOUtils.exists(filePath)) return this._uiState = {};
      const parsed = JSON.parse(await IOUtils.readUTF8(filePath));
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Invalid ResearchFlow UI state");
      return this._uiState = parsed;
    },
    async updateUiState(values = {}, removeKeys = []) {
      const operation = async () => {
        const current = await this.loadUiState();
        const next = { ...current, ...values };
        for (const key of removeKeys) delete next[key];
        const filePath = this.getUiStateFilePath();
        await IOUtils.writeUTF8(filePath, JSON.stringify(next), { tmpPath: `${filePath}.tmp` });
        this._uiState = next;
        return next;
      };
      const result = (this._uiStateQueue || Promise.resolve()).catch(() => {
      }).then(operation);
      this._uiStateQueue = result;
      return result;
    },
    registerDataListener(callback) {
      if (typeof callback === "function") {
        this._dataListeners.add(callback);
      }
    },
    unregisterDataListener(callback) {
      this._dataListeners.delete(callback);
    },
    broadcastToClients(msg) {
      return this.broadcastToIframes(msg);
    },
    broadcastToIframes(msg) {
      try {
        const windows = Services.wm.getEnumerator(null);
        while (windows.hasMoreElements()) {
          const win = windows.getNext();
          const iframe = win.document?.getElementById("researchflow-tab-iframe");
          if (iframe?.contentWindow?.postMessage) {
            try {
              iframe.contentWindow.postMessage(msg, "*");
            } catch (_) {
            }
          }
          if (win.name === "ResearchFlow_Window" || win.name === "ResearchFlow_SubWindow" || win.document?.title?.includes("ResearchFlow")) {
            if (typeof win.postMessage === "function") {
              try {
                win.postMessage(msg, "*");
              } catch (_) {
              }
            }
          }
        }
      } catch (_) {
      }
    },
    async syncStatusTagToItem(item, status) {
      const guard = typeof RFArchitectureGuard !== "undefined" && RFArchitectureGuard?.syncStatusTagToItem ? RFArchitectureGuard : RFArchitectureGuard2;
      if (guard?.syncStatusTagToItem) {
        return guard.syncStatusTagToItem(this, item, status);
      }
      if (!this.getPref("syncStatusTags", false)) {
        return true;
      }
      const target = getLiteratureItem(item);
      if (!target || target.deleted || typeof target.isEditable === "function" && !target.isEditable()) {
        Zotero.logError?.("[PaperFlow] syncStatusTagToItem blocked: Item is read-only or in trash");
        return false;
      }
      return false;
    },
    async addItemToPipelineCollection(item) {
      if (!this.getPref("autoAddToPipelineCollection", true)) {
        return null;
      }
      const target = getLiteratureItem(item);
      if (!target) return null;
      if (target.deleted || typeof target.isEditable === "function" && !target.isEditable()) {
        Zotero.logError?.("[PaperFlow] addItemToPipelineCollection blocked: Item is read-only or in trash");
        return null;
      }
      const libraryID = target.libraryID || Zotero.Libraries?.userLibraryID || 1;
      const collectionName = "🚀 Zotero PaperFlow 论文管线";
      try {
        let collection = Zotero.Collections?.getByLibrary?.(libraryID)?.find((c) => !c.deleted && (c.name === collectionName || c.name === "🚀 ResearchFlow 论文管线")) || null;
        if (!collection && Zotero.Collection) {
          collection = new Zotero.Collection();
          collection.libraryID = libraryID;
          collection.name = collectionName;
          await collection.saveTx();
        }
        if (collection) {
          if (typeof target.inCollection === "function" && !target.inCollection(collection.id)) {
            target.addToCollection(collection.id);
            await target.saveTx();
          }
        }
        return collection;
      } catch (e) {
        Zotero.logError?.("[PaperFlow] addItemToPipelineCollection error: " + e);
        return null;
      }
    },
    showToast(title, message, type = 'info', duration = 3500) {
      try {
        if (Zotero.ProgressWindow) {
          const pw = new Zotero.ProgressWindow({ closeOnClick: true });
          pw.changeHeadline(`Zotero PaperFlow · ${title}`);
          const icon = type === "success" ? "chrome://zotero/skin/tick.png" : type === "error" ? "chrome://zotero/skin/cross.png" : type === "warning" ? "chrome://zotero/skin/warning.png" : `${CHROME_ROOT}icons/researchflow.svg`;
          const itemProgress = new pw.ItemProgress(icon, message);
          itemProgress.setProgress(100);
          pw.show();
          pw.startCloseTimer(duration);
        }
      } catch (_) {
      }
    },
    initNotifier() {
      if (!Zotero.Notifier?.registerObserver) return;
      try {
        this.notifierID = Zotero.Notifier.registerObserver({
          notify: async (event, type, ids) => {
            if (type === "item") {
              if (event === "modify" || event === "trash" || event === "delete" || event === "add") {
                this.notifyDataChanged();
                this.broadcastToIframes({
                  type: "RESEARCHFLOW_ITEM_UPDATED",
                  event,
                  ids
                });
              }
            } else if (type === "collection") {
              this.broadcastToIframes({
                type: "RESEARCHFLOW_COLLECTION_UPDATED",
                event,
                ids
              });
            }
          }
        }, ["item", "collection"], ADDON_ID);
      } catch (err) {
        Zotero.logError?.("[PaperFlow] Notifier registration failed: " + err);
      }
    },
    destroyNotifier() {
      if (this.notifierID && Zotero.Notifier?.unregisterObserver) {
        try {
          Zotero.Notifier.unregisterObserver(this.notifierID);
        } catch (_) {
        }
        this.notifierID = null;
      }
    },
    initPrefObserver() {
      if (Zotero.Prefs?.registerObserver) {
        try {
          this._prefObserverSymbol = /* @__PURE__ */ Symbol("ResearchFlowPrefObserver");
          Zotero.Prefs.registerObserver("extensions.researchflow.showContextMenu", () => {
            this.updateItemContextMenu();
          }, this._prefObserverSymbol);
          Zotero.Prefs.registerObserver("extensions.researchflow.enableItemPane", () => {
            this.updateItemPaneSection();
          }, this._prefObserverSymbol);
          Zotero.Prefs.registerObserver("extensions.researchflow.enableReaderIntegration", () => {
            this.updateReaderContextMenu();
          }, this._prefObserverSymbol);
          Zotero.Prefs.registerObserver("extensions.researchflow.", (pref) => {
            const prefix = "extensions.researchflow.";
            const key = pref && pref.startsWith(prefix) ? pref.slice(prefix.length) : pref;
            if (key && !key.startsWith("backup.")) {
              const val = this.getPref(key);
              if (this._cachedData) {
                if (!this._cachedData.settings) this._cachedData.settings = {};
                this._cachedData.settings[key] = val;
              }
              this.broadcastToIframes({
                type: "RESEARCHFLOW_PREF_CHANGED",
                key,
                value: val
              });
            }
          }, this._prefObserverSymbol);
        } catch (_) {
        }
      }
    },
    destroyPrefObserver() {
      if (this._prefObserverSymbol && Zotero.Prefs?.unregisterObserver) {
        try {
          Zotero.Prefs.unregisterObserver(this._prefObserverSymbol);
        } catch (_) {
        }
        this._prefObserverSymbol = null;
      }
    }
  };

  // src/host/locale.ts
  function isZhHostLocale2(host) {
    const hasPrefTracker = typeof Services !== "undefined" && typeof Services?.prefs?.prefHasUserValue === "function";
    if (!hasPrefTracker || Services.prefs.prefHasUserValue("extensions.researchflow.language")) {
      const prefLang = String(
        host?.getPref?.("language", "") || (typeof Zotero !== "undefined" ? Zotero?.Prefs?.get?.("extensions.researchflow.language", true) : "") || ""
      ).toLowerCase();
      if (prefLang === "en") return false;
      if (prefLang === "zh") return true;
    }
    const loc = String(typeof Zotero !== "undefined" && Zotero?.locale || "").toLowerCase();
    return !loc || loc.startsWith("zh");
  }

  // src/host/menus.ts
  var hostMenuMethods = {
    registerMenus() {
      this.updateItemContextMenu();
      this.updateReaderContextMenu();
    },
    updateReaderContextMenu() {
      if (this._menuManagerReader && Zotero.MenuManager?.unregisterMenu) {
        try {
          Zotero.MenuManager.unregisterMenu(this._menuManagerReader);
        } catch (_) {
        }
        this._menuManagerReader = null;
      }
      this.purgeStaleContextMenus();
    },
    updateItemContextMenu() {
      if (this._menuManagerItem && Zotero.MenuManager?.unregisterMenu) {
        try {
          Zotero.MenuManager.unregisterMenu(this._menuManagerItem);
        } catch (_) {
        }
        this._menuManagerItem = null;
      }
      this.purgeStaleContextMenus();
      const showContextMenu = Boolean(this.getPref("showContextMenu", false));
      if (showContextMenu && Zotero.MenuManager && typeof Zotero.MenuManager.registerMenu === "function") {
        const zh = isZhHostLocale2(this);
        try {
          this._menuManagerItem = Zotero.MenuManager.registerMenu({
            menuID: "researchflow-itemmenu-actions",
            pluginID: ADDON_ID,
            target: "main/library/item",
            menus: [
              {
                menuType: "menuitem",
                label: zh ? "新建论文稿件管线" : "New Manuscript Pipeline for Selected Item",
                icon: `${CHROME_ROOT}icons/researchflow.svg`,
                onCommand: () => {
                  if (this._disposed) return;
                  try {
                    this.createManuscriptFromSelection();
                  } catch (err) {
                    Zotero.logError?.("[PaperFlow] MenuManager create error: " + err);
                  }
                }
              },
              {
                menuType: "menuitem",
                label: zh ? "关联到现有稿件" : "Link to Existing Manuscript",
                icon: `${CHROME_ROOT}icons/researchflow.svg`,
                onCommand: () => {
                  if (this._disposed) return;
                  try {
                    this.linkSelectionToManuscript();
                  } catch (err) {
                    Zotero.logError?.("[PaperFlow] MenuManager link error: " + err);
                  }
                }
              }
            ]
          });
        } catch (err) {
          Zotero.logError?.("[PaperFlow] MenuManager register failed: " + err);
        }
      }
    },
    purgeStaleContextMenus(targetWindow) {
      const staleMenuIds = [
        "researchflow-tools-menu",
        "researchflow-tools-preferences",
        "researchflow-reader-context",
        "researchflow-itemmenu-separator",
        "researchflow-itemmenu-create",
        "researchflow-itemmenu-link",
        "researchflow-collectionmenu-separator",
        "researchflow-collectionmenu-create"
      ];
      const windows = targetWindow ? [targetWindow] : (() => {
        const list = [];
        if (typeof Services !== "undefined" && Services.wm?.getEnumerator) {
          try {
            const en = Services.wm.getEnumerator("");
            if (en && en.hasMoreElements()) {
              while (en.hasMoreElements()) list.push(en.getNext());
            } else {
              const enBrowser = Services.wm.getEnumerator("navigator:browser");
              while (enBrowser && enBrowser.hasMoreElements()) list.push(enBrowser.getNext());
            }
          } catch (_) {
          }
        }
        return list;
      })();
      windows.forEach((win) => {
        const doc = win?.document;
        if (!doc) return;
        staleMenuIds.forEach((id) => {
          try {
            doc.getElementById(id)?.remove();
          } catch (_) {
          }
        });
        doc.querySelectorAll?.('[pane-id="researchflow-item-pane"], [data-pane-id="researchflow-item-pane"], #researchflow-item-pane').forEach((el) => {
          try {
            el.remove();
          } catch (_) {
          }
        });
      });
    },
    unregisterMenus() {
      if (this._menuManagerItem && Zotero.MenuManager?.unregisterMenu) {
        try {
          Zotero.MenuManager.unregisterMenu(this._menuManagerItem);
        } catch (_) {
        }
        this._menuManagerItem = null;
      }
      if (this._menuManagerReader && Zotero.MenuManager?.unregisterMenu) {
        try {
          Zotero.MenuManager.unregisterMenu(this._menuManagerReader);
        } catch (_) {
        }
        this._menuManagerReader = null;
      }
      this.purgeStaleContextMenus();
    }
  };

  // src/host/database-recovery.ts
  var hostDatabaseRecoveryMethods = {
    recoveryFile(id) {
      const name = PathUtils.filename(this.getDataFilePath());
      const prefix = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      if (typeof id !== "string" || !new RegExp(`^${prefix}\\.conflict-\\d+-[a-z0-9]+\\.json$`).test(id)) {
        throw this.databaseError("recovery-invalid");
      }
      return PathUtils.join(PathUtils.parent(this.getDataFilePath()), id);
    },
    async readRecoveryJSON(file) {
      const info = await IOUtils.stat(file);
      if (info.type !== "regular" || info.size > 32 * 1024 * 1024) throw this.databaseError("recovery-size");
      const text = await IOUtils.readUTF8(file);
      return { data: JSON.parse(text), fingerprint: Zotero.Utilities.Internal.md5(text) };
    },
    recoveryToken(value) {
      if (!this._recoveryTokens) this._recoveryTokens = /* @__PURE__ */ new Map();
      for (const [key, item] of this._recoveryTokens) {
        if (Date.now() - item.time > 10 * 60 * 1e3) this._recoveryTokens.delete(key);
      }
      if (typeof value === "string") {
        const item = this._recoveryTokens.get(value);
        if (!item) throw this.databaseError("recovery-expired");
        return item;
      }
      while (this._recoveryTokens.size >= 8) this._recoveryTokens.delete(this._recoveryTokens.keys().next().value);
      const token = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      this._recoveryTokens.set(token, { ...value, time: Date.now() });
      return token;
    },
    async readRecoveryState(id) {
      const file = this.recoveryFile(id);
      if (await IOUtils.exists(`${file}.resolved.json`)) throw this.databaseError("recovery-resolved");
      const draft = await this.readRecoveryJSON(file);
      if (draft.data.format !== "zotero-paperflow-conflict-v1") throw this.databaseError("recovery-invalid");
      if (!draft.data.base) throw this.databaseError("recovery-base");
      for (const value of [draft.data.base, draft.data.local, draft.data.current]) this.validateDatabase(value);
      const current = await this.readRecoveryJSON(this.getDataFilePath());
      this.validateDatabase(current.data);
      return { file, draft, current };
    },
    recoveryChanges(before, after) {
      const rows = [];
      const object = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
      const visit = (oldValue, newValue, path, oldExists = true, newExists = true) => {
        if (oldExists === newExists && JSON.stringify(oldValue) === JSON.stringify(newValue)) return;
        if (oldExists && newExists && object(oldValue) && object(newValue)) {
          for (const key of /* @__PURE__ */ new Set([...Object.keys(oldValue), ...Object.keys(newValue)])) {
            if (!path && ["revision", "lastUpdated", "updatedAt", "deviceId"].includes(key)) continue;
            visit(oldValue[key], newValue[key], path ? `${path}.${key}` : key, Object.hasOwn(oldValue, key), Object.hasOwn(newValue, key));
          }
          return;
        }
        const identified = (value) => Array.isArray(value) && value.every((item) => object(item) && Object.hasOwn(item, "id")) && new Set(value.map((item) => String(item.id))).size === value.length;
        if (oldExists && newExists && identified(oldValue) && identified(newValue)) {
          const old = new Map(oldValue.map((item) => [String(item.id), item]));
          const next = new Map(newValue.map((item) => [String(item.id), item]));
          if (JSON.stringify([...old.keys()]) !== JSON.stringify([...next.keys()])) {
            rows.push({ path: `${path}.order`, before: { exists: true, value: [...old.keys()] }, after: { exists: true, value: [...next.keys()] } });
          }
          for (const id of /* @__PURE__ */ new Set([...old.keys(), ...next.keys()])) visit(old.get(id), next.get(id), `${path}[${id}]`, old.has(id), next.has(id));
        } else rows.push({
          path,
          before: oldExists ? { exists: true, value: oldValue } : { exists: false },
          after: newExists ? { exists: true, value: newValue } : { exists: false }
        });
        if (rows.length > 500) throw this.databaseError("recovery-size");
      };
      visit(before, after, "");
      return rows;
    },
    recoveryDisplay(rows) {
      const redact = (value, key = "") => {
        if (/(password|secret|token|api.?key|authorization)/i.test(key)) return "••••••";
        if (Array.isArray(value)) return value.map((item) => redact(item));
        if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, redact(v, k)]));
        return value;
      };
      return rows.map((row) => Object.fromEntries(Object.entries(row).map(([key, value]) => {
        if (!["base", "local", "current", "before", "after"].includes(key)) return [key, value];
        if (!value?.exists) return [key, value];
        const text = JSON.stringify(redact(value.value, row.path), null, 2);
        return [key, { exists: true, text: text.slice(0, 12e3), truncated: text.length > 12e3 }];
      })));
    },
    async databaseConflictRecovery(action, payload = {}) {
      return this.enqueueDatabaseOperation(async () => {
        if (action === "list") {
          const paths = await IOUtils.getChildren(PathUtils.parent(this.getDataFilePath()));
          const entries = [];
          for (const path of paths) {
            const id2 = PathUtils.filename(path);
            try {
              this.recoveryFile(id2);
            } catch (_) {
              continue;
            }
            entries.push({ id: id2, createdAt: Number(id2.match(/\.conflict-(\d+)-/)[1]) });
          }
          entries.sort((a, b) => b.createdAt - a.createdAt || a.id.localeCompare(b.id));
          const visible = entries.slice(0, 100);
          for (const item of visible) item.resolved = await IOUtils.exists(`${this.recoveryFile(item.id)}.resolved.json`);
          return { entries: visible, truncated: entries.length > visible.length };
        }
        if (!["inspect", "preview", "apply"].includes(action)) throw this.databaseError("recovery-invalid");
        const previous = action === "inspect" ? null : this.recoveryToken(payload.token);
        if (previous && previous.stage !== (action === "preview" ? "inspect" : "preview")) throw this.databaseError("recovery-expired");
        const id = previous?.id || payload.id;
        const state = await this.readRecoveryState(id);
        const { draft, current, file } = state;
        if (previous && (previous.draft !== draft.fingerprint || previous.current !== current.fingerprint)) throw this.databaseError("recovery-stale");
        const choices = action === "apply" ? previous.choices : payload.choices;
        const merge = this.mergeDatabaseEdits(draft.data.base, draft.data.local, current.data, { details: true, choices });
        if (merge.details.length > 500) throw this.databaseError("recovery-size");
        const stamp = { id, draft: draft.fingerprint, current: current.fingerprint };
        if (action === "inspect") return {
          id,
          createdAt: draft.data.createdAt,
          revision: current.data.revision,
          rows: this.recoveryDisplay(merge.details),
          token: this.recoveryToken({ ...stamp, stage: "inspect" })
        };
        const keys = merge.details.map((row) => row.key);
        if (!choices || typeof choices !== "object" || Array.isArray(choices) || Object.keys(choices).length !== keys.length || !keys.every((key) => Object.hasOwn(choices, key) && ["base", "local", "current"].includes(choices[key]))) {
          throw this.databaseError("recovery-choice");
        }
        this.validateDatabase(merge.data);
        const changes = this.recoveryChanges(current.data, merge.data);
        if (action === "preview") return {
          revision: current.data.revision,
          changes: this.recoveryDisplay(changes),
          token: this.recoveryToken({ ...stamp, stage: "preview", choices: this.cloneDatabase(choices) })
        };
        if (!changes.length) throw this.databaseError("recovery-empty");
        const backup = `${this.getDataFilePath()}.before-recovery-${Date.now()}-${Math.random().toString(36).slice(2)}.json`;
        await IOUtils.writeUTF8(backup, JSON.stringify(current.data, null, 2), { tmpPath: `${backup}.tmp` });
        const lastRead = await this.readRecoveryJSON(this.getDataFilePath());
        if (lastRead.fingerprint !== current.fingerprint) throw this.databaseError("recovery-stale");
        this._cachedData = this.cloneDatabase(current.data);
        this.rememberDatabaseSnapshot(current.data);
        const saved = await this.writeDatabaseSnapshot(merge.data);
        this._recoveryTokens.delete(payload.token);
        let warning = false;
        try {
          await IOUtils.writeUTF8(`${file}.resolved.json`, JSON.stringify({
            format: "zotero-paperflow-resolution-v1",
            resolvedAt: (/* @__PURE__ */ new Date()).toISOString(),
            revision: saved.revision,
            backup: PathUtils.filename(backup)
          }), { tmpPath: `${file}.resolved.json.tmp` });
        } catch (error) {
          warning = true;
          Zotero.logError?.(error);
        }
        return { data: saved, backup: PathUtils.filename(backup), warning };
      });
    },
    async preserveDatabaseConflict(base, local, current, conflicts) {
      const file = `${this.getDataFilePath()}.conflict-${Date.now()}-${Math.random().toString(36).slice(2)}.json`;
      const draft = {
        format: "zotero-paperflow-conflict-v1",
        createdAt: (/* @__PURE__ */ new Date()).toISOString(),
        conflicts,
        base,
        local,
        current
      };
      try {
        await IOUtils.writeUTF8(file, JSON.stringify(draft, null, 2), { tmpPath: `${file}.tmp` });
      } catch (error) {
        throw this.databaseError("conflict-draft-failed", { reason: String(error?.message || error) });
      }
      return this.databaseError("merge-conflict", { fields: conflicts.slice(0, 3).join(", "), file });
    }
  };

  // src/host/database-merge.ts
  var hostDatabaseMergeMethods = {
    mergeDatabaseEdits(base, local, current, options = {}) {
      const missing = /* @__PURE__ */ Symbol("missing");
      const conflicts = [];
      const details = [];
      const conflict = (before, edited, latest, path, tokens, kind = "value") => {
        const key = JSON.stringify([kind, ...tokens]);
        const box = (value) => value === missing ? { exists: false } : { exists: true, value };
        conflicts.push(path);
        if (options.details) details.push({ key, path, kind, base: box(before), local: box(edited), current: box(latest) });
        const choice = options.choices?.[key];
        return choice === "base" ? before : choice === "local" ? edited : latest;
      };
      const object = (value) => value !== missing && value !== null && typeof value === "object" && !Array.isArray(value);
      const same = (a, b) => {
        if (a === b) return true;
        if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => same(v, b[i]));
        if (object(a) && object(b)) {
          const keys = Object.keys(a);
          return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && same(a[key], b[key]));
        }
        return false;
      };
      const identified = (values) => Array.isArray(values) && values.every((item) => object(item) && (typeof item.id === "string" && item.id.trim() || typeof item.id === "number" && Number.isFinite(item.id))) && new Set(values.map((item) => String(item.id))).size === values.length;
      const merge = (before, edited, latest, path, tokens = []) => {
        if (same(edited, before)) return latest;
        if (same(latest, before) || same(edited, latest)) return edited;
        if (object(edited) && object(latest) && (object(before) || before === missing)) {
          const result = {};
          for (const key of /* @__PURE__ */ new Set([...Object.keys(latest), ...Object.keys(edited), ...Object.keys(before === missing ? {} : before)])) {
            if (["__proto__", "constructor", "prototype"].includes(key)) continue;
            const value = (obj) => obj !== missing && Object.hasOwn(obj, key) ? obj[key] : missing;
            let combined;
            if (!path && ["revision", "lastUpdated", "updatedAt", "deviceId"].includes(key)) combined = value(latest);
            else if (["updatedAt", "deletedAt"].includes(key) && Date.parse(edited[key]) && Date.parse(latest[key])) {
              combined = Date.parse(edited[key]) >= Date.parse(latest[key]) ? edited[key] : latest[key];
            } else combined = merge(value(before), value(edited), value(latest), path ? `${path}.${key}` : key, [...tokens, ["field", key]]);
            if (combined !== missing) result[key] = combined;
          }
          return result;
        }
        if (identified(edited) && identified(latest) && (identified(before) || before === missing)) {
          const map = (values) => new Map((values === missing ? [] : values).map((item) => [String(item.id), item]));
          const old = map(before), ours = map(edited), theirs = map(latest);
          const common = new Set([...old.keys()].filter((id) => ours.has(id) && theirs.has(id)));
          const order = (records) => [...records.keys()].filter((id) => common.has(id));
          const localReordered = !same(order(old), order(ours));
          const latestReordered = !same(order(old), order(theirs));
          let preferred = localReordered && !latestReordered ? ours : theirs;
          if (localReordered && latestReordered && !same(order(ours), order(theirs))) {
            const selected = conflict([...old.keys()], [...ours.keys()], [...theirs.keys()], `${path}.order`, tokens, "order");
            preferred = new Map(selected.map((id) => [id, null]));
          }
          const result = [];
          for (const id of /* @__PURE__ */ new Set([...preferred.keys(), ...theirs.keys(), ...ours.keys(), ...old.keys()])) {
            const entry = (records) => records.has(id) ? records.get(id) : missing;
            const combined = merge(entry(old), entry(ours), entry(theirs), `${path}[${id}]`, [...tokens, ["id", id]]);
            if (combined !== missing) result.push(combined);
          }
          return result;
        }
        return conflict(before, edited, latest, path, tokens);
      };
      const data = merge(base, local, current, "");
      return options.details ? { data, conflicts, details } : { data, conflicts };
    }
  };

  // src/host/database-storage.ts
  var hostDatabaseStorageMethods = {
    async searchLibrary(query, limit2 = 15) {
      const libraryID = arguments[2] ?? null;
      if (!query || typeof query !== "string") return [];
      const q = query.trim();
      if (!q) return [];
      try {
        const results = [];
        const seenKeys = /* @__PURE__ */ new Set();
        if (Zotero.Search) {
          const userLibID = Zotero.Libraries?.userLibraryID || 1;
          const targetLibs = libraryID ? [libraryID] : [userLibID, ...typeof Zotero.Libraries?.getAll === "function" ? Zotero.Libraries.getAll().map((l) => l.libraryID || l.id).filter((id) => id && id !== userLibID) : []];
          for (const targetLib of targetLibs) {
            if (results.length >= limit2) break;
            try {
              const s = new Zotero.Search();
              s.libraryID = targetLib;
              s.addCondition("quicksearch-titleCreatorYear", "contains", q);
              const ids = await s.search() || [];
              for (const id of ids.slice(0, limit2 * 2)) {
                const it = Zotero.Items.get(id);
                const lit = getLiteratureItem(it);
                if (lit && !seenKeys.has(lit.key)) {
                  seenKeys.add(lit.key);
                  results.push(serializeLiteratureItem(lit));
                  if (results.length >= limit2) break;
                }
              }
            } catch (_) {
            }
          }
        }
        return results;
      } catch (err) {
        Zotero.logError?.("[PaperFlow] searchLibrary error: " + err);
        return [];
      }
    },
    notifyDataChanged() {
      for (const listener of this._dataListeners) {
        try {
          listener();
        } catch (_) {
        }
      }
      this.broadcastToIframes({ type: "RESEARCHFLOW_DATA_UPDATED", data: this._cachedData });
    },
    databaseCollections() {
      return ["researchAreas", "projects", "researchRecords", "manuscripts", "submissions", "tasks"];
    },
    databaseError(key, args = {}) {
      if (!this._databaseL10n) {
        const win = Zotero.getMainWindow?.() || (typeof Services !== "undefined" ? Services.wm?.getMostRecentWindow?.("navigator:browser") : null);
        const LocalizationCtor = win?.Localization || (typeof Localization !== "undefined" ? Localization : null);
        if (LocalizationCtor) {
          this._databaseL10n = new LocalizationCtor(["researchflow.ftl"], true);
        }
      }
      const msg = this._databaseL10n?.formatValueSync?.(`researchflow-database-${key}`, args);
      return new Error(msg || `PaperFlow database error: ${key}`);
    },
    validateDatabase(data) {
      const isObject = (value) => value && typeof value === "object" && !Array.isArray(value);
      const collections2 = this.databaseCollections();
      if (!isObject(data) || !collections2.some((key) => Array.isArray(data[key]))) {
        throw this.databaseError("invalid-backup");
      }
      if (data.schemaVersion != null && (!Number.isInteger(Number(data.schemaVersion)) || Number(data.schemaVersion) < 1 || Number(data.schemaVersion) > 7)) {
        throw this.databaseError("unsupported-version");
      }
      const checkRecords = (records, key) => {
        if (!Array.isArray(records)) throw this.databaseError("invalid-collection", { field: key });
        const seen = /* @__PURE__ */ new Set();
        for (const record of records) {
          const id = record?.id;
          if (!isObject(record) || !(typeof id === "string" && id.trim() || typeof id === "number" && Number.isFinite(id))) {
            throw this.databaseError("invalid-id", { field: key });
          }
          if (seen.has(String(id))) throw this.databaseError("duplicate-id", { field: key });
          seen.add(String(id));
        }
      };
      for (const key of collections2) {
        if (key in data) checkRecords(data[key], key);
      }
      if ("settings" in data && !isObject(data.settings)) throw this.databaseError("invalid-settings");
      if ("deletedEntities" in data) {
        if (!isObject(data.deletedEntities)) throw this.databaseError("invalid-deletions");
        for (const key of collections2) {
          if (key in data.deletedEntities) checkRecords(data.deletedEntities[key], `deletedEntities.${key}`);
        }
      }
    },
    cloneDatabase(data) {
      if (typeof structuredClone === "function") {
        try {
          return structuredClone(data);
        } catch (_) {
        }
      }
      return JSON.parse(JSON.stringify(data));
    },
    enqueueDatabaseOperation(operation) {
      if (this._disposed) {
        return Promise.reject(new Error("PaperFlow plugin is shutting down"));
      }
      const result = (this._saveQueue || Promise.resolve()).catch(() => {
      }).then(() => {
        if (this._disposed) {
          throw new Error("PaperFlow plugin is shutting down");
        }
        return operation();
      });
      this._saveQueue = result;
      return result;
    },
    async loadDatabase() {
      if (this._disposed) return Promise.reject(new Error("PaperFlow plugin is shutting down"));
      return this.enqueueDatabaseOperation(() => this.readDatabaseSnapshot());
    },
    rememberDatabaseSnapshot(data) {
      if (!this._databaseHistory) this._databaseHistory = /* @__PURE__ */ new Map();
      const revision = Number(data.revision) || 0;
      this._databaseHistory.set(revision, JSON.stringify(data));
      let size = Array.from(this._databaseHistory.values()).reduce((sum, text) => sum + (text?.length || 0), 0);
      while (this._databaseHistory.size > 12 || size > 4 * 1024 * 1024) {
        const oldest = this._databaseHistory.keys().next().value;
        size -= this._databaseHistory.get(oldest)?.length || 0;
        this._databaseHistory.delete(oldest);
      }
    },
    async readDatabaseSnapshot() {
      if (this._cachedData) return this.cloneDatabase(this._cachedData);
      const filePath = this.getDataFilePath();
      const exists = await IOUtils.exists(filePath);
      if (exists) {
        try {
          const content = await IOUtils.readUTF8(filePath);
          const parsed = JSON.parse(content);
          this.validateDatabase(parsed);
          if (!parsed.settings) parsed.settings = {};
          if (typeof this.getSyncedSettingsFromPrefs === "function") {
            parsed.settings = this.getSyncedSettingsFromPrefs(parsed.settings);
          }
          this._cachedData = parsed;
          this.rememberDatabaseSnapshot(parsed);
          return this.cloneDatabase(parsed);
        } catch (e) {
          Zotero.logError?.("[PaperFlow] Failed to read researchflow-data.json: " + e);
          throw e;
        }
      }
      let preloaded = null;
      try {
        const response = await fetch(`${CHROME_ROOT}data/preloaded_db.json`);
        if (response.ok) preloaded = await response.json();
      } catch (error) {
        Zotero.logError?.("[PaperFlow] Bundled database unavailable: " + error);
      }
      if (preloaded) {
        this.validateDatabase(preloaded);
        return this.writeDatabaseSnapshot(preloaded);
      }
      const initial = {
        schemaVersion: 7,
        lastUpdated: Date.now(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        revision: 1,
        deviceId: "zotero_" + Math.random().toString(36).slice(2),
        researchAreas: [],
        projects: [],
        researchRecords: [],
        manuscripts: [],
        submissions: [],
        tasks: [],
        deletedEntities: { researchAreas: [], projects: [], researchRecords: [], manuscripts: [], submissions: [], tasks: [] },
        settings: {
          syncProviders: { metadata: { provider: "local", config: {}, autoSync: true } },
          profile: { displayName: "", chineseName: "", englishName: "", affiliation: "", orcid: "", language: "zh", theme: "system" }
        }
      };
      return this.writeDatabaseSnapshot(initial);
    },
    async saveDatabase(data, options = {}) {
      if (this._disposed) {
        return Promise.reject(new Error("PaperFlow plugin is shutting down"));
      }
      this.validateDatabase(data);
      let snapshot = this.cloneDatabase(data);
      const expectedRevision = options?.expectedRevision;
      const replace = options?.replace === true;
      return this.enqueueDatabaseOperation(async () => {
        const current = await this.readDatabaseSnapshot();
        if (expectedRevision != null) {
          const actualRevision = Number(current.revision) || 0;
          if (!Number.isInteger(Number(expectedRevision)) || Number(expectedRevision) < 0) {
            throw this.databaseError("revision-conflict", {
              expected: Number(expectedRevision),
              actual: actualRevision
            });
          }
          if (Number(expectedRevision) !== actualRevision) {
            const storedBase = this._databaseHistory?.get(Number(expectedRevision));
            const base = storedBase ? JSON.parse(storedBase) : null;
            const merged = base && !replace ? this.mergeDatabaseEdits(base, snapshot, current) : null;
            if (!merged || merged.conflicts.length) {
              throw await this.preserveDatabaseConflict(
                base,
                snapshot,
                current,
                merged?.conflicts || ["database"]
              );
            }
            snapshot = merged.data;
            this.validateDatabase(snapshot);
          }
        }
        return this.writeDatabaseSnapshot(snapshot);
      });
    },
    async writeDatabaseSnapshot(data, fallbackRevision = 0) {
      if (this._disposed) {
        throw new Error("PaperFlow plugin is shutting down");
      }
      const previousRevision = Number(this._cachedData?.revision) || Number(fallbackRevision) || 0;
      const snapshot = {
        ...data,
        revision: previousRevision + 1,
        lastUpdated: Date.now(),
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      const filePath = this.getDataFilePath();
      try {
        await IOUtils.writeUTF8(filePath, JSON.stringify(snapshot, null, 2), { tmpPath: `${filePath}.tmp` });
        this._cachedData = this.cloneDatabase(snapshot);
        this.rememberDatabaseSnapshot(snapshot);
        if (!this._disposed) this.notifyDataChanged();
        return this.cloneDatabase(snapshot);
      } catch (error) {
        Zotero.logError?.("[PaperFlow] Failed to write researchflow-data.json: " + error);
        throw error;
      }
    },
    mergeDatabaseBackup(current, incoming) {
      const merged = { ...current, ...incoming };
      const mergeObjects = (oldValue, newValue) => {
        const result = { ...oldValue };
        for (const [key, value] of Object.entries(newValue || {})) {
          if (["__proto__", "constructor", "prototype"].includes(key)) continue;
          result[key] = value && typeof value === "object" && !Array.isArray(value) ? mergeObjects(oldValue?.[key], value) : value;
        }
        return result;
      };
      merged.settings = mergeObjects(current.settings, incoming.settings);
      merged.deletedEntities = { ...current.deletedEntities, ...incoming.deletedEntities };
      const timestamp = (item) => Date.parse(item?.deletedAt || item?.updatedAt || item?.createdAt || "") || 0;
      for (const key of this.databaseCollections()) {
        const records = /* @__PURE__ */ new Map();
        for (const item of current[key] || []) records.set(String(item.id), item);
        for (const item of incoming[key] || []) {
          const id = String(item.id);
          records.set(id, { ...records.get(id), ...item });
        }
        const deleted = /* @__PURE__ */ new Map();
        for (const item of [...current.deletedEntities?.[key] || [], ...incoming.deletedEntities?.[key] || []]) {
          const id = String(item.id);
          if (!deleted.has(id) || timestamp(item) >= timestamp(deleted.get(id))) deleted.set(id, item);
        }
        merged.deletedEntities[key] = Array.from(deleted.values());
        merged[key] = Array.from(records.values()).filter((item) => !deleted.has(String(item.id)) || timestamp(item) > timestamp(deleted.get(String(item.id))));
      }
      return merged;
    },
    async importDatabase(importedData, mode = "merge") {
      this.validateDatabase(importedData);
      if (mode !== "merge" && mode !== "overwrite") throw new Error("无效的导入方式");
      const incoming = this.cloneDatabase(importedData);
      return this.enqueueDatabaseOperation(async () => {
        const current = await this.readDatabaseSnapshot();
        const importedSnapshot = mode === "overwrite" ? incoming : this.mergeDatabaseBackup(current, incoming);
        this.validateDatabase(importedSnapshot);
        const backupPath = this.getBackupFilePath();
        await IOUtils.writeUTF8(backupPath, JSON.stringify(current, null, 2), { tmpPath: `${backupPath}.tmp` });
        const saved = await this.writeDatabaseSnapshot(importedSnapshot);
        if (mode === "overwrite") {
          this._databaseHistory = /* @__PURE__ */ new Map();
          this.rememberDatabaseSnapshot(saved);
        }
        return saved;
      });
    },
    async restoreBackupDatabase() {
      return this.enqueueDatabaseOperation(async () => {
        const backupPath = this.getBackupFilePath();
        if (!await IOUtils.exists(backupPath)) throw new Error("未找到前次导入备份文件");
        const restored = JSON.parse(await IOUtils.readUTF8(backupPath));
        this.validateDatabase(restored);
        let fallbackRevision = 0;
        try {
          await this.readDatabaseSnapshot();
        } catch (error) {
          Zotero.logError?.("[PaperFlow] Restoring backup over unreadable database: " + error);
          fallbackRevision = Number(restored.revision) || 0;
        }
        const saved = await this.writeDatabaseSnapshot(restored, fallbackRevision);
        this._databaseHistory = /* @__PURE__ */ new Map();
        this.rememberDatabaseSnapshot(saved);
        return saved;
      });
    }
  };

  // src/backup/privacy.ts
  var privateKey = /^(?:__proto__|constructor|prototype|_github_sha|_webdav_etag|pat|pass|passphrase|credentials?|.*(?:secret|token|password|api[_-]?key|authorization|private[_-]?key))$/i;
  function portableDatabase(source) {
    return JSON.parse(JSON.stringify(source ?? {}, (key, value) => {
      if (privateKey.test(key)) return void 0;
      if (key === "syncProviders" && value && typeof value === "object") {
        return JSON.parse(JSON.stringify(value, (field, property) => {
          if (privateKey.test(field) || /^(?:user|username)$/i.test(field)) return void 0;
          if (/^url$/i.test(field) && typeof property === "string") {
            return property.replace(/^(https?:\/\/)[^/]*@/i, "$1").split(/[?#]/, 1)[0];
          }
          return property;
        }));
      }
      return value;
    }));
  }

  // src/host/file-pickers.ts
  var hostFilePickerMethods = {
    async saveShareImageFile(pngBytes, fileName2, language = "en", window2 = null) {
      if (this._shareImageSavePending) return { success: false, error: "An image save is already in progress." };
      this._shareImageSavePending = true;
      try {
        const bytes = new Uint8Array(pngBytes);
        const signature = [137, 80, 78, 71, 13, 10, 26, 10];
        if (bytes.length < 8 || bytes.length > 64 * 1024 * 1024 || !signature.every((value, index) => bytes[index] === value)) {
          throw new Error("Invalid PNG image.");
        }
        const { FilePicker } = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
        const fp = new FilePicker();
        const win = window2 || Zotero.getMainWindow?.() || Services.wm?.getMostRecentWindow("navigator:browser");
        if (!win?.browsingContext) throw new Error("Zotero window is unavailable.");
        fp.init(win, language === "zh" ? "另存为 Zotero PaperFlow 图片" : "Save Zotero PaperFlow image as", fp.modeSave);
        fp.defaultExtension = "png";
        fp.appendFilter("PNG (*.png)", "*.png");
        const safeName = String(fileName2 || "researchflow-journey.png").replace(/[<>:"/\\|?*\x00-\x1f]/g, "-").slice(0, 140).replace(/[. ]+$/g, "");
        fp.defaultString = /\.png$/i.test(safeName) ? safeName : `${safeName || "researchflow-journey"}.png`;
        const result = await fp.show();
        if (result !== fp.returnOK && result !== fp.returnReplace) return { success: false, cancelled: true };
        const filePath = fp.file;
        if (!filePath) throw new Error("No save path was selected.");
        await IOUtils.write(filePath, bytes);
        return { success: true, filePath };
      } catch (error) {
        Zotero.logError?.("[PaperFlow] saveShareImageFile error: " + error);
        return { success: false, error: String(error?.message || error) };
      } finally {
        this._shareImageSavePending = false;
      }
    },
    async exportDatabaseFile(window2 = null) {
      const zh = isZhHostLocale2(this);
      try {
        const { FilePicker } = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
        const fp = new FilePicker();
        const win = Zotero.getMainWindow?.() || window2 || Services.wm?.getMostRecentWindow("navigator:browser");
        if (!win?.browsingContext) throw new Error(zh ? "Zotero 主窗口不可用" : "Zotero window is unavailable");
        fp.init(win, zh ? "导出 Zotero PaperFlow 数据库" : "Export Zotero PaperFlow Database", fp.modeSave);
        fp.defaultExtension = "json";
        fp.appendFilter("JSON Files (*.json)", "*.json");
        const dateStr = (/* @__PURE__ */ new Date()).toISOString().split("T")[0];
        fp.defaultString = `researchflow-export-${dateStr}.json`;
        const res = await fp.show();
        if (res === fp.returnOK || res === fp.returnReplace) {
          const filePath = fp.file;
          const data = await this.loadDatabase();
          const jsonStr = JSON.stringify(portableDatabase(data), null, 2);
          await IOUtils.writeUTF8(filePath, jsonStr, { tmpPath: filePath + ".tmp", flush: true });
          this.showToast(zh ? "导出成功" : "Export Complete", zh ? `数据库已保存至：${filePath}` : `Database saved to: ${filePath}`, "success");
          return { success: true, filePath };
        }
      } catch (err) {
        Zotero.logError?.("[PaperFlow] exportDatabaseFile error: " + err);
        this.showToast(zh ? "导出失败" : "Export Failed", String(err?.message || err), "error");
        return { success: false, error: err?.message };
      }
      return { success: false, cancelled: true };
    },
    async importDatabaseFile(mode = "merge", window2 = null) {
      const zh = isZhHostLocale2(this);
      try {
        const { FilePicker } = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
        const fp = new FilePicker();
        const win = Zotero.getMainWindow?.() || window2 || Services.wm?.getMostRecentWindow("navigator:browser");
        if (!win?.browsingContext) throw new Error(zh ? "Zotero 主窗口不可用" : "Zotero window is unavailable");
        fp.init(win, zh ? "选择 Zotero PaperFlow JSON 备份文件导入" : "Select Zotero PaperFlow JSON Backup to Import", fp.modeOpen);
        fp.defaultExtension = "json";
        fp.appendFilter("JSON Files (*.json)", "*.json");
        const res = await fp.show();
        if (res === fp.returnOK) {
          const filePath = fp.file;
          const rawText = await IOUtils.readUTF8(filePath);
          let importedJson;
          try {
            importedJson = JSON.parse(rawText);
          } catch (pe) {
            throw new Error(zh ? "所选文件不是合法的 JSON 格式备份" : "Selected file is not valid JSON");
          }
          const saved = await this.importDatabase(importedJson, mode);
          this.showToast(zh ? "导入成功" : "Import Complete", zh ? `已从 ${filePath} 导入数据库` : `Database imported from ${filePath}`, "success");
          return { success: true, data: saved };
        }
      } catch (err) {
        Zotero.logError?.("[PaperFlow] importDatabaseFile error: " + err);
        this.showToast(zh ? "导入失败" : "Import Failed", String(err?.message || err), "error");
        return { success: false, error: err?.message };
      }
      return { success: false, cancelled: true };
    },
    async exportDiagnosticsFile(report = null, window2 = null) {
      const zh = isZhHostLocale2(this);
      try {
        const { FilePicker } = ChromeUtils.importESModule("chrome://zotero/content/modules/filePicker.mjs");
        const fp = new FilePicker();
        const win = Zotero.getMainWindow?.() || window2 || Services.wm?.getMostRecentWindow("navigator:browser");
        if (!win?.browsingContext) throw new Error(zh ? "Zotero 主窗口不可用" : "Zotero window is unavailable");
        fp.init(win, zh ? "导出 Zotero PaperFlow 诊断报告" : "Export Zotero PaperFlow Diagnostics", fp.modeSave);
        fp.defaultExtension = "json";
        fp.appendFilter("JSON Files (*.json)", "*.json");
        const dateStr = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
        fp.defaultString = `researchflow-diagnostics-${dateStr}.json`;
        const res = await fp.show();
        if (res === fp.returnOK || res === fp.returnReplace) {
          const filePath = fp.file;
          const jsonStr = JSON.stringify(report || {}, null, 2);
          await IOUtils.writeUTF8(filePath, jsonStr, { tmpPath: filePath + ".tmp", flush: true });
          this.showToast(zh ? "导出成功" : "Export Complete", zh ? `诊断信息已保存至：${filePath}` : `Diagnostics saved to: ${filePath}`, "success");
          return { success: true, filePath };
        }
      } catch (err) {
        Zotero.logError?.("[PaperFlow] exportDiagnosticsFile error: " + err);
        this.showToast(zh ? "导出失败" : "Export Failed", String(err?.message || err), "error");
        return { success: false, error: err?.message };
      }
      return { success: false, cancelled: true };
    }
  };

  // src/host/child-notes.ts
  var hostChildNoteMethods = {
    async syncManuscriptToChildNote(item, manuscript = null) {
      const guard = typeof RFArchitectureGuard !== "undefined" && RFArchitectureGuard?.syncManuscriptToChildNote ? RFArchitectureGuard : RFArchitectureGuard2;
      if (guard?.syncManuscriptToChildNote) {
        return guard.syncManuscriptToChildNote(this, item, manuscript);
      }
      const target = getLiteratureItem(item);
      if (!target || target.deleted || typeof target.isEditable === "function" && !target.isEditable()) {
        Zotero.logError?.("[PaperFlow] syncManuscriptToChildNote blocked: Item is read-only or in trash");
        return null;
      }
      return null;
    }
  };

  // src/backup/location.ts
  function ensure(condition, message = "Invalid backup data") {
    if (!condition) throw new Error(message);
  }
  var winPath = /^[a-z]:[\\/]/i;
  function compare(path) {
    const clean = path.replaceAll("\\", "/").replace(/\/+$/, "");
    return winPath.test(path) ? clean.toLowerCase() : clean;
  }
  var reserved = /^(?:nul|prn|aux|con|com\d|lpt\d)(?:\.|$)/i;
  function checkPart(name) {
    ensure(name && !/[\\/:*?"<>|\x00-\x1f]|[ .]$/.test(name) && !reserved.test(name), "Unsafe backup path");
  }
  function backupPaths(options) {
    const { plugin, host: { Zotero: z, IOUtils: io, PathUtils: path } } = options;
    const pref = "extensions.researchflow.backup.resolvedDefault";
    function local() {
      const home = path.localProfileDir && compare(path.localProfileDir) !== compare(z.Profile.dir) ? path.localProfileDir : path.parent(z.Profile.dir);
      return path.join(home, "Zotero Flow");
    }
    function defaultPath() {
      const pinned = z.Prefs?.get(pref, true);
      if (typeof pinned === "string" && pinned) return pinned;
      return z.isWin ? "D:\\Zotero Flow" : local();
    }
    function directory(root) {
      return path.join(root.trim() || defaultPath(), plugin);
    }
    async function direct(file, type) {
      const stat = await io.stat(file);
      ensure(stat.type === type, "Wrong backup entry type");
      const entry = await io.getFile(file);
      ensure(!entry.isSymlink(), "Backup links are not allowed");
      if (winPath.test(file)) {
        ensure(Number.isFinite(entry.fileSize) && entry.target === entry.path, "Redirected backup entry");
      }
      return stat;
    }
    async function inspectTree(dir) {
      const chain = [];
      let here = dir;
      while (here && here !== "/" && !/^[a-z]:[\\/]?$/i.test(here)) {
        ensure(chain.length < 100 && !chain.includes(here));
        chain.unshift(here);
        here = path.parent(here);
      }
      for (const part of chain) {
        if (await io.exists(part)) await direct(part, "directory");
        else {
          const parent = path.parent(part);
          if (parent && await io.exists(parent)) {
            const entries = await io.getChildren(parent);
            ensure(!entries.some((child) => compare(child) === compare(part)), "Broken link");
          }
          break;
        }
      }
    }
    async function resolve(root) {
      const pinned = z.Prefs?.get(pref, true);
      let dir = root.trim() || defaultPath();
      if (!root && !pinned && z.isWin && !await io.exists("D:\\")) dir = local();
      ensure(z.isWin ? winPath.test(dir) : /^\/[^/]/.test(dir), "Absolute local folder required");
      const parts = dir.slice(z.isWin ? 3 : 1).replace(/[\\/]+$/, "").split(/[\\/]/);
      parts.forEach(checkPart);
      ensure(!parts.some((p) => /^(?:windows|program files(?: \(x86\))?|storage|snapshots|p-[a-f0-9]{8,32}|(?:meta|bridge|ref|task|atlas|mind|paper|journal|cite|view|tab)flow)$/i.test(p)));
      const canonical = path.normalize(dir);
      for (const test of [dir, canonical]) {
        const dst = compare(test) + "/";
        for (const source of [z.DataDirectory.dir, z.Profile.dir, ...options.sources()]) {
          if (!source) continue;
          const src = compare(path.normalize(source)) + "/";
          ensure(!dst.startsWith(src) && !src.startsWith(dst), "Backup folder overlaps working data");
        }
        await inspectTree(test);
      }
      return canonical;
    }
    async function validateRoot(root) {
      const dir = await resolve(root);
      const target = directory(dir);
      await inspectTree(target);
      await io.makeDirectory(target, { createAncestors: true, ignoreExisting: true, permissions: 448 });
      await inspectTree(target);
      const probe = path.join(target, ".check-" + nonce());
      await io.makeDirectory(probe, { ignoreExisting: false, permissions: 448 });
      await io.remove(probe, { recursive: true });
      if (!root && !z.Prefs?.get(pref, true)) z.Prefs?.set(pref, dir, true);
      return dir;
    }
    const windowForCrypto = () => z.getMainWindow();
    function nonce() {
      const host = windowForCrypto();
      const bytes = host.crypto.getRandomValues(new host.Uint8Array(8));
      return hex(bytes);
    }
    function hex(bytes) {
      return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
    }
    async function digest(text) {
      const host = windowForCrypto();
      const bytes = new host.TextEncoder().encode(text);
      return { bytes: bytes.length, sha256: hex(new Uint8Array(await host.crypto.subtle.digest("SHA-256", bytes))) };
    }
    async function profile() {
      const key = [options.addonId, compare(z.Profile.dir), compare(z.DataDirectory.dir)].join("\n");
      return "p-" + (await digest(key)).sha256.slice(0, 32);
    }
    return { directory, resolve, validateRoot, direct, inspectTree, profile, digest, nonce };
  }

  // src/backup/snapshots.ts
  var legacyId = /^\d{8}T\d{6}Z-[a-f0-9]{16}$/;
  var flatId = /^\d{4}-\d{2}-\d{2}_\d{2}-\d{2}-\d{2}_(手动备份|自动备份|恢复前备份)(?:_[a-f0-9]{16})?$/;
  var labels = { manual: "手动备份", auto: "自动备份", "pre-restore": "恢复前备份" };
  function localName(createdAt, offset, kind) {
    const local = new Date(Date.parse(createdAt) + offset * 6e4);
    return local.toISOString().slice(0, 19).replace("T", "_").replaceAll(":", "-") + "_" + labels[kind];
  }
  var format = "zotero-flow-snapshot";
  var limit = 128 * 1024 * 1024;
  var own = (value, keys) => Object.keys(value).length === keys.length && keys.every((key) => Object.hasOwn(value, key));
  function relatives(names) {
    ensure(names.length && names.length <= 1024);
    const seen = /* @__PURE__ */ new Set();
    for (const name of names) {
      ensure(/^(?:[a-z0-9_-]+\/){0,3}[a-z0-9_-]+\.json$/i.test(name));
      name.split("/").forEach(checkPart);
      ensure(!seen.has(name.toLowerCase()));
      seen.add(name.toLowerCase());
    }
  }
  function createBackup(options) {
    const { host: { IOUtils: io, PathUtils: path }, addonId: addonId2, plugin, version: version2 } = options;
    const locations = backupPaths(options);
    const { directory, validateRoot, direct, inspectTree, digest } = locations;
    const join = (...names) => path.join(...names);
    const child = (dir, name, schema) => schema === 1 ? join(dir, "data", ...name.split("/")) : join(dir, name.replaceAll("/", "+"));
    const legacy = (base, profile) => join(base, "backups", profile, "snapshots");
    const locate = (base, profile, id) => join(legacyId.test(id) ? legacy(base, profile) : base, id);
    const folders = async (root) => {
      const profile = await locations.profile();
      const snapshots = directory(await locations.resolve(root));
      await inspectTree(snapshots);
      return { snapshots, profile };
    };
    async function ids(base, pattern) {
      await inspectTree(base);
      if (!await io.exists(base)) return [];
      const children = await io.getChildren(base);
      return children.map((file) => path.filename(file)).filter((id) => pattern.test(id));
    }
    async function list(root) {
      const { snapshots, profile } = await folders(root);
      const rows = [];
      for (const id of await ids(snapshots, flatId)) {
        const m = await metadata(join(snapshots, id), profile, id).catch(() => void 0);
        if (m) rows.push({ id, time: m.createdAt });
      }
      for (const id of await ids(legacy(snapshots, profile), legacyId)) {
        const m = await metadata(locate(snapshots, profile, id), profile, id).catch(() => void 0);
        rows.push({ id, time: m?.createdAt ?? "" });
      }
      return rows.sort((a, b) => b.time.localeCompare(a.time) || b.id.localeCompare(a.id)).map((row) => row.id);
    }
    async function metadata(dir, profile, id) {
      ensure(typeof id === "string" && (legacyId.test(id) || flatId.test(id)));
      await inspectTree(dir);
      const meta = join(dir, "manifest.json");
      ensure((await direct(meta, "regular")).size <= 512 * 1024);
      const m = JSON.parse(await io.readUTF8(meta));
      ensure(own(m, [...legacyId.test(id) ? [] : ["utcOffset"], "format", "schema", "plugin", "addonId", "pluginVersion", "profile", "snapshot", "createdAt", "kind", "files"]));
      ensure(m.format === format && m.schema === (legacyId.test(id) ? 1 : 2) && m.plugin === plugin && m.addonId === addonId2 && m.profile === profile && m.snapshot === id && Array.isArray(m.files) && ["auto", "manual", "pre-restore"].includes(m.kind) && typeof m.pluginVersion === "string" && typeof m.createdAt === "string" && new Date(m.createdAt).toISOString() === m.createdAt);
      ensure(m.files.length === 1 && m.files[0].path === "researchflow-data.json");
      if (m.schema === 1) {
        ensure(m.createdAt.slice(0, 19).replace(/[-:]/g, "") === id.slice(0, 15));
      } else {
        const offset = m.utcOffset;
        ensure(typeof offset === "number" && Number.isInteger(offset) && Math.abs(offset) <= 840);
        ensure(id.replace(/_[a-f0-9]{16}$/, "") === localName(m.createdAt, offset, m.kind));
        ensure(m.files.every((f) => f.path.toLowerCase() !== "manifest.json"));
      }
      relatives(m.files.map((f) => f.path));
      let total = 0;
      for (const f of m.files) {
        ensure(own(f, ["path", "bytes", "sha256"]) && Number.isSafeInteger(f.bytes) && f.bytes > 0);
        ensure(typeof f.sha256 === "string" && /^[a-f0-9]{64}$/.test(f.sha256));
        total += f.bytes;
        ensure(total <= limit, "Backup too large");
      }
      return m;
    }
    async function inspect(dir, profile, id) {
      const m = await metadata(dir, profile, id);
      await inventory(dir, m);
      const data = {};
      for (const f of m.files) {
        const file = child(dir, f.path, m.schema);
        await inspectTree(path.parent(file));
        ensure((await direct(file, "regular")).size === f.bytes);
        const text = await io.readUTF8(file);
        const info = await digest(text);
        ensure(info.bytes === f.bytes && info.sha256 === f.sha256, "Backup checksum mismatch");
        JSON.parse(text);
        data[f.path] = text;
      }
      return { data, m };
    }
    async function read(root, id) {
      ensure(typeof id === "string" && (legacyId.test(id) || flatId.test(id)));
      const { snapshots, profile } = await folders(root);
      return (await inspect(locate(snapshots, profile, id), profile, id)).data;
    }
    async function inventory(dir, m) {
      const dirs = /* @__PURE__ */ new Set([dir]);
      const files = [join(dir, "manifest.json")];
      for (const f of m.files) {
        const name = child(dir, f.path, m.schema);
        files.push(name);
        let d = path.parent(name);
        while (d !== dir) {
          ensure(d && dirs.size < 4096 && d.length > dir.length);
          dirs.add(d);
          d = path.parent(d);
        }
      }
      const expected = /* @__PURE__ */ new Set([...files, ...dirs]);
      expected.delete(dir);
      for (const d of [...dirs].sort((a, b) => a.length - b.length)) {
        await direct(d, "directory");
        for (const item of await io.getChildren(d)) ensure(expected.delete(item));
      }
      ensure(expected.size === 0);
      return { dirs, files };
    }
    async function prune(dir, m) {
      const { dirs, files } = await inventory(dir, m);
      const current = await metadata(dir, m.profile, m.snapshot);
      ensure(current.kind === "auto" && JSON.stringify(current) === JSON.stringify(m));
      const retiring = join(path.parent(dir), ".retired-" + m.snapshot);
      await io.move(dir, retiring, { noOverwrite: true });
      const relocated = (p) => retiring + p.slice(dir.length);
      for (const file of files) await io.remove(relocated(file));
      for (const folder of [...dirs].sort((a, b) => b.length - a.length)) await io.remove(relocated(folder));
    }
    async function rotate(snapshots, profile, keep) {
      const valid = [];
      const existing = await ids(snapshots, flatId);
      if (existing.length <= keep) return;
      for (const id of existing) {
        const dir = join(snapshots, id);
        let parsed;
        try {
          parsed = await metadata(dir, profile, id);
        } catch {
          continue;
        }
        if (parsed.kind === "auto")
          valid.push({ dir, m: parsed });
      }
      valid.sort((a, b) => b.m.createdAt.localeCompare(a.m.createdAt));
      let verified = 0;
      for (const item of valid) {
        const checked = await inspect(item.dir, profile, item.m.snapshot).catch(() => void 0);
        if (checked?.m.kind === "auto" && ++verified > keep)
          await prune(item.dir, checked.m);
      }
    }
    async function write(root, files, kind, keep) {
      ensure(Number.isInteger(keep) && keep >= 1 && keep <= 1e3);
      const names = Object.keys(files).sort();
      ensure(names.every((name) => name.toLowerCase() !== "manifest.json"));
      relatives(names);
      const signatures = [];
      let total = 0;
      for (const name of names) {
        ensure(typeof files[name] === "string");
        JSON.parse(files[name]);
        const info = await digest(files[name]);
        total += info.bytes;
        ensure(total <= limit);
        signatures.push({ path: name, ...info });
      }
      const effective = await validateRoot(root);
      const { snapshots, profile } = await folders(effective);
      await io.makeDirectory(snapshots, { createAncestors: true, ignoreExisting: true, permissions: 448 });
      await inspectTree(snapshots);
      if (kind === "auto") {
        let newest;
        for (const id2 of await ids(snapshots, flatId)) {
          const m = await metadata(join(snapshots, id2), profile, id2).catch(() => void 0);
          if (m && m.kind !== "pre-restore" && (!newest || newest.createdAt < m.createdAt)) newest = m;
        }
        if (newest && JSON.stringify(newest.files) === JSON.stringify(signatures)) {
          const dir2 = join(snapshots, newest.snapshot);
          const verified = await inspect(dir2, profile, newest.snapshot).catch(() => void 0);
          if (verified && JSON.stringify(verified.m.files) === JSON.stringify(signatures)) return dir2;
        }
      }
      const createdAt = (/* @__PURE__ */ new Date()).toISOString();
      const utcOffset = -new Date(createdAt).getTimezoneOffset();
      const label = localName(createdAt, utcOffset, kind);
      const id = await io.exists(join(snapshots, label)) ? label + "_" + locations.nonce() : label;
      const dir = join(snapshots, ".pending-" + locations.nonce());
      const dest = join(snapshots, id);
      const manifest = {
        format,
        schema: 2,
        utcOffset,
        plugin,
        addonId: addonId2,
        pluginVersion: version2,
        profile,
        snapshot: id,
        createdAt,
        kind,
        files: signatures
      };
      await io.makeDirectory(dir, { ignoreExisting: false, permissions: 448 });
      for (const name of names) {
        const file = child(dir, name, 2);
        await io.makeDirectory(path.parent(file), { createAncestors: true, ignoreExisting: true, permissions: 448 });
        await io.writeUTF8(file, files[name], { mode: "create", flush: true });
      }
      await io.writeUTF8(join(dir, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n", { mode: "create", flush: true });
      await inspect(dir, profile, id);
      await io.move(dir, dest, { noOverwrite: true });
      await inspect(dest, profile, id);
      if (kind === "auto") await rotate(snapshots, profile, Math.max(2, keep));
      return dest;
    }
    let pending = Promise.resolve();
    function save(root, files, kind, keep) {
      const captured = { ...files };
      const result = pending.then(() => write(root, captured, kind, keep));
      pending = result.then(() => {
      }, () => {
      });
      return result;
    }
    return { directory, validateRoot, list, read, save };
  }

  // src/backup/service.ts
  var fileName = "researchflow-data.json";
  var collections = ["researchAreas", "projects", "researchRecords", "manuscripts", "submissions", "tasks"];
  var forbidden = (k) => privateKey.test(k) || /^(settings|syncProviders)$/i.test(k);
  var own2 = (record, fields) => Object.keys(record).length === fields.length && fields.every((field) => Object.hasOwn(record, field));
  function validatePolicy(p) {
    ensure(typeof p.auto === "boolean" && typeof p.root === "string" && p.root === p.root.trim());
    ensure(Number.isInteger(p.hours) && p.hours >= 1 && p.hours <= 168);
    ensure(Number.isInteger(p.keep) && p.keep >= 2 && p.keep <= 100);
  }
  function archiveData(database) {
    const data = { schemaVersion: Number(database.schemaVersion ?? 7) };
    for (const key of collections) data[key] = database[key] ?? [];
    data.deletedEntities = Object.fromEntries(collections.map((k) => [k, database.deletedEntities?.[k] ?? []]));
    return JSON.stringify(data, (k, v) => forbidden(k) ? void 0 : v);
  }
  function parseArchive(raw, validate) {
    const data = JSON.parse(raw, (key, value) => {
      ensure(!forbidden(key));
      return value;
    });
    ensure(own2(data, ["schemaVersion", ...collections, "deletedEntities"]));
    ensure(Number.isSafeInteger(data.schemaVersion) && own2(data.deletedEntities, collections));
    validate(data);
    return data;
  }
  function localBackups(db, host) {
    const { Zotero: z, IOUtils: io, PathUtils: paths } = host;
    const options = {
      host,
      addonId: ADDON_ID,
      plugin: "PaperFlow",
      version: db.version,
      sources: () => [db.getDataFilePath(), db.getBackupFilePath()]
    };
    const core = createBackup(options);
    const { digest, nonce, direct, resolve } = backupPaths(options);
    const key = (k) => PREF_PREFIX + "backup." + k;
    const get = (k) => z.Prefs.get(key(k), true);
    const set = (k, v) => z.Prefs.set(key(k), v, true);
    const validate = (data) => db.validateDatabase(data);
    function settings() {
      const cfg = JSON.parse(get("policy") || "{}");
      const policy = {
        root: cfg.root ?? "",
        hours: cfg.hours ?? 24,
        keep: cfg.keep ?? 11,
        auto: z.Prefs.get(PREF_PREFIX + "autoBackupOnSave", true) ?? true
      };
      validatePolicy(policy);
      return policy;
    }
    let stopped = false;
    let timer;
    let busy;
    async function run(job) {
      ensure(!busy && !stopped);
      try {
        const work = job();
        busy = work;
        return await work;
      } finally {
        busy = void 0;
      }
    }
    async function configure(value) {
      return run(async () => {
        validatePolicy(value);
        const { auto, root, hours, keep } = value;
        const changed = root !== settings().root;
        if (changed) await core.validateRoot(root);
        ensure(!stopped);
        if (changed) set("last", "");
        set("policy", JSON.stringify({ root, hours, keep }));
        z.Prefs.set(PREF_PREFIX + "autoBackupOnSave", auto, true);
      });
    }
    async function readCurrent() {
      const file = db.getDataFilePath();
      ensure((await direct(file, "regular")).size <= 128 * 1024 * 1024);
      const raw = await io.readUTF8(file);
      const disk = (await digest(raw)).sha256;
      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        return { raw, disk, data: null };
      }
      validate(data);
      return { raw, disk, data };
    }
    async function save(auto = false) {
      return run(async () => {
        const p = settings();
        const time = Date.now();
        const last = Number(get("last"));
        if (auto && (!p.auto || time >= last && time - last < p.hours * 36e5)) return;
        const { data } = await db.enqueueDatabaseOperation(readCurrent);
        ensure(data && !stopped);
        const payload = archiveData(data);
        parseArchive(payload, validate);
        await core.save(p.root, { [fileName]: payload }, auto ? "auto" : "manual", p.keep);
        set("last", String(time));
        set("status", "saved");
      });
    }
    async function verify(id) {
      return run(async () => {
        const root = await resolve(settings().root);
        const raw = (await core.read(root, id))[fileName];
        const data = parseArchive(raw, validate);
        const current = await db.enqueueDatabaseOperation(readCurrent);
        return {
          root,
          id,
          payload: (await digest(raw)).sha256,
          disk: current.disk,
          damaged: !current.data,
          count: data.manuscripts.length
        };
      });
    }
    async function restore(receipt, confirm) {
      return run(async () => {
        const p = settings();
        const root = await resolve(p.root);
        ensure(receipt.root === root);
        const raw = (await core.read(root, receipt.id))[fileName];
        ensure((await digest(raw)).sha256 === receipt.payload);
        const incoming = parseArchive(raw, validate);
        if (stopped || !confirm()) return false;
        return db.enqueueDatabaseOperation(async () => {
          const before = await readCurrent();
          ensure(!stopped && before.disk === receipt.disk);
          const path = db.getBackupFilePath() + ".before-restore-" + nonce();
          await io.writeUTF8(path, before.raw, { mode: "create", flush: true });
          ensure(await io.readUTF8(path) === before.raw);
          if (before.data) {
            await core.save(root, { [fileName]: archiveData(before.data) }, "pre-restore", p.keep);
          }
          const next = { ...before.data, ...incoming };
          next.settings = db.getSyncedSettingsFromPrefs(before.data?.settings ?? {});
          const rev = Math.max(Number(db._cachedData?.revision) || 0, Number(before.data?.revision) || 0);
          ensure(Number.isSafeInteger(rev) && rev >= 0 && rev < Number.MAX_SAFE_INTEGER);
          next.revision = rev + 1;
          next.lastUpdated = Date.now();
          next.updatedAt = new Date(next.lastUpdated).toISOString();
          validate(next);
          ensure(root === await resolve(settings().root));
          const file = db.getDataFilePath();
          const serialized = JSON.stringify(next, null, 2);
          const stage = file + ".restore-" + nonce();
          await io.writeUTF8(stage, serialized, { mode: "create", flush: true });
          try {
            ensure(await io.readUTF8(stage) === serialized);
            ensure((await readCurrent()).disk === before.disk && !stopped);
            await io.move(stage, file, { noOverwrite: false });
          } catch (error) {
            await io.remove(stage, { ignoreAbsent: true }).catch(() => {
            });
            throw error;
          }
          db._cachedData = null;
          db._databaseHistory?.clear();
          db._recoveryTokens?.clear();
          ensure(await io.readUTF8(file) === serialized);
          db._cachedData = db.cloneDatabase(next);
          db.rememberDatabaseSnapshot(next);
          db.notifyDataChanged();
          set("status", "restored");
          set("last", "");
          return true;
        });
      });
    }
    async function tick() {
      try {
        if (!stopped && !busy) await save(true);
      } catch {
        if (!stopped) {
          try {
            set("status", "failed");
          } catch {
            z.logError?.("PaperFlow backup unavailable");
          }
        }
      } finally {
        if (!stopped) timer = setTimeout(() => void tick(), 15 * 6e4);
      }
    }
    return {
      settings,
      configure,
      verify,
      restore,
      save,
      status: () => get("status"),
      async directory() {
        return core.directory(await resolve(settings().root));
      },
      list: () => core.list(settings().root),
      async reveal() {
        await z.launchFile(core.directory(await core.validateRoot(settings().root)));
      },
      start() {
        if (!stopped && !timer) timer = setTimeout(() => void tick(), 15e3);
      },
      async stop() {
        stopped = true;
        clearTimeout(timer);
        await busy?.catch(() => {
        });
      }
    };
  }

  // src/host/message-handler.ts
  function createHostMessageHandler(host, window2) {
    return function handleHostMessage(event) {
      try {
        if (host?._disposed) return;
        const data = event.data;
        if (!data || typeof data !== "object") return;
        if (typeof data.type !== "string" || !data.type.startsWith("RESEARCHFLOW_")) return;
        const sourceWin = event.source;
        const iframe = window2.document.getElementById("researchflow-tab-iframe");
        const replyResult = (msgObj) => {
          if (host?._disposed) return;
          try {
            if (sourceWin && typeof sourceWin.postMessage === "function") {
              sourceWin.postMessage(msgObj, "*");
            } else if (iframe?.contentWindow) {
              iframe.contentWindow.postMessage(msgObj, "*");
            }
          } catch (_) {
          }
        };
        if (data.type === "RESEARCHFLOW_CONFLICT_RECOVERY") {
          const knownFrame = iframe?.contentWindow;
          let trusted = Boolean(knownFrame && (!sourceWin || sourceWin === knownFrame));
          try {
            const url = new URL(sourceWin?.location?.href);
            trusted ||= url.protocol === "chrome:" && url.hostname === "researchflow" && ["/content/index.html", "/content/pages/options.html"].includes(url.pathname);
          } catch (_) {
          }
          if (!trusted) return;
          host.databaseConflictRecovery(data.action, data.payload).then((result) => {
            replyResult({ requestId: data.requestId, success: true, data: result });
          }).catch((error) => replyResult({ requestId: data.requestId, success: false, error: String(error?.message || error) }));
          return;
        }
        if (data.type === "RESEARCHFLOW_READY") {
          const isTabFrame = Boolean(iframe?.contentWindow && sourceWin === iframe.contentWindow);
          if (isTabFrame && iframe) iframe._researchflowReady = true;
          host.loadDatabase().then((storedData) => {
            const pending = isTabFrame ? iframe._researchflowPending || null : sourceWin?._researchflowPending || null;
            replyResult({
              type: "RESEARCHFLOW_INIT_DATA",
              data: storedData,
              pending
            });
            if (isTabFrame && iframe) iframe._researchflowPending = null;
            else if (sourceWin && sourceWin._researchflowPending) sourceWin._researchflowPending = null;
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_STORAGE_SET" && data.payload) {
          host.saveDatabase(data.payload, { expectedRevision: data.expectedRevision, replace: data.replace }).then((saved) => {
            if (data.requestId) {
              replyResult({ requestId: data.requestId, success: true, data: saved });
            }
          }).catch((error) => {
            if (data.requestId) replyResult({ requestId: data.requestId, success: false, error: String(error?.message || error) });
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_SELECT_ITEM" && data.itemKey) {
          try {
            const item = findItemByKey(data.itemKey, data.libraryID);
            if (item && window2.ZoteroPane) {
              window2.ZoteroPane.selectItem(item.id);
            }
          } catch (_) {
          }
          return;
        }
        if (data.type === "RESEARCHFLOW_GET_ACTIVE_ITEM") {
          const active = host.getCurrentActiveItem(window2);
          const serialized = active ? serializeLiteratureItem(active) : null;
          replyResult({
            requestId: data.requestId,
            item: serialized
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_OPEN_PDF" && data.itemKey) {
          const item = findItemByKey(data.itemKey, data.libraryID);
          if (item) {
            host.openPdfAttachment(item, data.page);
          }
          return;
        }
        if (data.type === "RESEARCHFLOW_SYNC_NOTE" && data.itemKey) {
          const item = findItemByKey(data.itemKey, data.libraryID);
          if (item) {
            host.syncManuscriptToChildNote(item).then((note) => {
              if (data.requestId) {
                replyResult({ requestId: data.requestId, success: Boolean(note), noteId: note?.id });
              }
            });
          } else if (data.requestId) {
            replyResult({ requestId: data.requestId, success: false });
          }
          return;
        }
        if (data.type === "RESEARCHFLOW_GET_COLLECTIONS") {
          const cols = host.getZoteroCollections(data.libraryID);
          replyResult({
            requestId: data.requestId,
            collections: cols
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_SEARCH_LIBRARY") {
          host.searchLibrary(data.query, data.limit || 15).then((results) => {
            replyResult({
              requestId: data.requestId,
              results: results || []
            });
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_GET_ANNOTATIONS" && data.itemKey) {
          const item = findItemByKey(data.itemKey, data.libraryID);
          const annos = item ? getLiteratureAnnotations(item) : [];
          replyResult({ requestId: data.requestId, annotations: annos });
          return;
        }
        if (data.type === "RESEARCHFLOW_SYNC_STATUS_TAG" && data.itemKey && data.status) {
          const item = findItemByKey(data.itemKey, data.libraryID);
          if (item) {
            host.syncStatusTagToItem(item, data.status).then((success) => {
              replyResult({ requestId: data.requestId, success });
            });
          } else {
            replyResult({ requestId: data.requestId, success: false });
          }
          return;
        }
        if (data.type === "RESEARCHFLOW_ADD_TO_PIPELINE_COLLECTION" && data.itemKey) {
          const item = findItemByKey(data.itemKey, data.libraryID);
          if (item) {
            host.addItemToPipelineCollection(item).then((col) => {
              replyResult({ requestId: data.requestId, success: Boolean(col) });
            });
          } else {
            replyResult({ requestId: data.requestId, success: false });
          }
          return;
        }
        if (data.type === "RESEARCHFLOW_GET_READING_ASSETS" && data.itemKey) {
          const item = findItemByKey(data.itemKey, data.libraryID);
          const assets = item ? getLiteratureReadingAssets(item) : { annotations: [], notes: [], collections: [], tags: [], relatedItems: [] };
          replyResult({ requestId: data.requestId, assets });
          return;
        }
        if (data.type === "RESEARCHFLOW_GET_NOTES" && data.itemKey) {
          const item = findItemByKey(data.itemKey, data.libraryID);
          const notes = item ? getLiteratureNotes(item) : [];
          replyResult({ requestId: data.requestId, notes });
          return;
        }
        if (data.type === "RESEARCHFLOW_GET_ALL_PREFS") {
          replyResult({ requestId: data.requestId, prefs: host.getSyncedSettingsFromPrefs() });
          return;
        }
        if (data.type === "RESEARCHFLOW_GET_PREF") {
          replyResult({ requestId: data.requestId, value: host.getPref(data.key, data.defaultValue) });
          return;
        }
        if (data.type === "RESEARCHFLOW_SET_PREF") {
          host.setPref(data.key, data.value);
          if (host._cachedData) {
            if (!host._cachedData.settings) host._cachedData.settings = {};
            host._cachedData.settings[data.key] = data.value;
          }
          host.broadcastToIframes({
            type: "RESEARCHFLOW_PREF_CHANGED",
            key: data.key,
            value: data.value
          });
          replyResult({ requestId: data.requestId, success: true });
          return;
        }
        if (data.type === "RESEARCHFLOW_SAVE_SHARE_IMAGE") {
          host.saveShareImageFile(data.pngBytes, data.fileName, data.language, window2).then((result) => {
            replyResult({ requestId: data.requestId, ...result });
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_EXPORT_DB") {
          host.exportDatabaseFile(window2).then((result) => {
            replyResult({ requestId: data.requestId, ...result });
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_IMPORT_DB") {
          host.importDatabaseFile(data.mode || "merge", window2).then((result) => {
            replyResult({ requestId: data.requestId, ...result });
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_EXPORT_DIAGNOSTICS") {
          host.exportDiagnosticsFile(data.report, window2).then((result) => {
            replyResult({ requestId: data.requestId, ...result });
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_RESTORE_BACKUP") {
          host.restoreBackupDatabase().then((restored) => {
            replyResult({ requestId: data.requestId, success: true, data: restored });
          }).catch((err) => {
            replyResult({ requestId: data.requestId, success: false, error: err.message });
          });
          return;
        }
        if (data.type === "RESEARCHFLOW_SHOW_TOAST") {
          host.showToast(data.title || "通知", data.message || "", data.toastType || "info");
          return;
        }
        if (data.type === "RESEARCHFLOW_OPEN_PREFS") {
          host.openPreferencesPane(window2);
          return;
        }
        if (data.type === "RESEARCHFLOW_OPEN_EXTERNAL" && data.url) {
          try {
            const parsedUrl = new URL(String(data.url));
            if (!["http:", "https:", "mailto:", "zotero:"].includes(parsedUrl.protocol)) {
              return;
            }
            if (typeof Zotero.launchURL === "function") {
              Zotero.launchURL(parsedUrl.href);
            } else {
              const uri = Services.io.newURI(parsedUrl.href);
              Cc["@mozilla.org/uriloader/external-protocol-service;1"]?.getService(Ci.nsIExternalProtocolService)?.loadURI(uri);
            }
          } catch (_) {
          }
          return;
        }
      } catch (err) {
        Zotero.logError?.("[PaperFlow] handleHostMessage error: " + err);
      }
    };
  }

  // src/host/window-lifecycle.ts
  var injectedElements = /* @__PURE__ */ new Map();
  var pendingWindowLoads = /* @__PURE__ */ new Map();
  var windowScopes = /* @__PURE__ */ new Map();
  var activeWindowListener = null;
  var windowListenerScope = null;
  function clearWindowListener() {
    if (windowListenerScope) {
      windowListenerScope.abort("shutdown");
      windowListenerScope = null;
    }
    pendingWindowLoads.clear();
    if (activeWindowListener && Services.wm?.removeListener) {
      try {
        Services.wm.removeListener(activeWindowListener);
      } catch (_) {
      }
    }
    activeWindowListener = null;
  }
  var hostWindowLifecycleMethods = {
    createXULElement(doc, tagName) {
      if (!doc) return null;
      if (typeof doc.createXULElement === "function") {
        return doc.createXULElement(tagName);
      }
      return doc.createElementNS("http://www.mozilla.org/keymaster/gatekeeper/there.is.only.xul", tagName);
    },
    async init() {
      Zotero.log?.("[PaperFlow] Initializing host runtime...");
      try {
        await this.loadDatabase();
      } catch (error) {
        Zotero.logError?.(error);
      }
      if (!this._disposed && typeof IOUtils !== "undefined" && typeof IOUtils.getFile === "function" && Zotero.Profile?.dir) {
        this.backups = localBackups(this, { Zotero, IOUtils, PathUtils });
        this.backups.start();
      }
      this.initNotifier();
      this.initPrefObserver();
      this.registerMenus();
      this.initWindowListener();
      const winEnum = Services.wm?.getEnumerator ? Services.wm.getEnumerator("") : null;
      const windows = winEnum && winEnum.hasMoreElements() ? winEnum : Services.wm?.getEnumerator?.("navigator:browser");
      while (windows && windows.hasMoreElements()) {
        const win = windows.getNext();
        if (win?.document?.readyState === "complete") {
          this.addToWindow(win);
        } else if (win?.addEventListener) {
          const onLoad = () => {
            win.removeEventListener("load", onLoad, false);
            if (!this._disposed && !win.closed) this.addToWindow(win);
          };
          win.addEventListener("load", onLoad, { once: true });
          this.addToWindow(win);
        }
      }
      if (Zotero.PreferencePanes && typeof Zotero.PreferencePanes.register === "function") {
        try {
          const prefSrc = this.rootURI ? `${this.rootURI}chrome/content/preferences.xhtml` : `${CHROME_ROOT}preferences.xhtml`;
          const prefScript = this.rootURI ? `${this.rootURI}chrome/content/scripts/preferences.js` : `${CHROME_ROOT}scripts/preferences.js`;
          const prefCss = this.rootURI ? `${this.rootURI}chrome/content/assets/preferences.css` : `${CHROME_ROOT}assets/preferences.css`;
          const prefIcon = this.rootURI ? `${this.rootURI}chrome/content/icons/researchflow.svg` : `${CHROME_ROOT}icons/researchflow.svg`;
          this._prefPaneID = await Zotero.PreferencePanes.register({
            pluginID: ADDON_ID,
            id: "researchflow-preferences-pane",
            src: prefSrc,
            label: "Zotero PaperFlow",
            image: prefIcon,
            scripts: [prefScript],
            stylesheets: [prefCss]
          });
        } catch (prefErr) {
          Zotero.log?.("[PaperFlow] PreferencePanes registration note: " + prefErr);
        }
      }
      this.updateItemPaneSection();
      Zotero.log?.("[PaperFlow] Initialized successfully in Zotero");
    },
    updateItemPaneSection() {
      const enabled = Boolean(this.getPref("enableItemPane", false));
      if (enabled) {
        if (!this.itemPaneSectionID) {
          this.registerItemPaneSection();
        }
      } else {
        if (this.itemPaneSectionID && typeof Zotero.ItemPaneManager?.unregisterSection === "function") {
          try {
            Zotero.ItemPaneManager.unregisterSection(this.itemPaneSectionID);
          } catch (_) {
          }
          this.itemPaneSectionID = null;
        }
      }
    },
    initWindowListener() {
      clearWindowListener();
      windowListenerScope = createLifecycleScope();
      activeWindowListener = {
        onOpenWindow: (xulWindow) => {
          if (this._disposed || windowListenerScope?.aborted) return;
          let domWindow;
          try {
            domWindow = xulWindow.QueryInterface(Ci.nsIInterfaceRequestor).getInterface(Ci.nsIDOMWindowInternal || Ci.nsIDOMWindow);
          } catch (_) {
            return;
          }
          const onLoad = () => {
            domWindow.removeEventListener("load", onLoad, false);
            pendingWindowLoads.delete(domWindow);
            if (!this._disposed && !domWindow.closed) Zotero.ResearchFlow?.addToWindow(domWindow);
          };
          pendingWindowLoads.set(domWindow, onLoad);
          windowListenerScope?.on(domWindow, "load", onLoad, { once: true });
          if (domWindow.document?.readyState === "complete") onLoad();
        },
        onCloseWindow: (xulWindow) => {
          try {
            const domWindow = xulWindow.QueryInterface(Ci.nsIInterfaceRequestor).getInterface(Ci.nsIDOMWindowInternal || Ci.nsIDOMWindow);
            const onLoad = pendingWindowLoads.get(domWindow);
            if (onLoad) domWindow.removeEventListener("load", onLoad, false);
            pendingWindowLoads.delete(domWindow);
            Zotero.ResearchFlow?.removeFromWindow(domWindow);
          } catch (_) {
          }
        }
      };
      Services.wm?.addListener?.(activeWindowListener);
    },
    addToWindow(window2) {
      if (this._disposed || !window2 || !window2.document) return;
      const doc = window2.document;
      const winName = String(window2.name || "");
      if (winName === "ResearchFlow_Window" || winName === "ResearchFlow_SubWindow" || winName === "ResearchFlow_Recovery") {
        return;
      }
      this.purgeStaleContextMenus(window2);
      const winType = doc.documentElement?.getAttribute?.("windowtype");
      const isMainBrowserWindow = Boolean(
        winType === "navigator:browser" || doc.getElementById("zotero-item-toolbar") || doc.getElementById("zotero-items-toolbar") || doc.getElementById("zotero-tb") || window2.ZoteroPane
      );
      if (injectedElements.has(window2) && (!isMainBrowserWindow || doc.getElementById("researchflow-toolbar-button"))) {
        return;
      }
      windowScopes.get(window2)?.abort("re-inject");
      const winScope = createLifecycleScope();
      windowScopes.set(window2, winScope);
      const windowElements = [];
      this.ensureLocalization(doc);
      if (isMainBrowserWindow) {
        try {
          if (!doc.getElementById("researchflow-tab-style")) {
            const style = doc.createElementNS("http://www.w3.org/1999/xhtml", "style");
            style.id = "researchflow-tab-style";
            style.textContent = `
          tab[type="researchflow"] .tab-icon,
          .tab[type="researchflow"] .tab-icon {
            list-style-image: url("${CHROME_ROOT}icons/researchflow.svg") !important;
            width: 16px !important;
            height: 16px !important;
            max-width: 16px !important;
            max-height: 16px !important;
          }

          #researchflow-toolbar-button,
          toolbarbutton#researchflow-toolbar-button,
          toolbarbutton.researchflow-toolbar-button {
            width: 28px !important;
            height: 28px !important;
            min-width: 28px !important;
            max-width: 28px !important;
            max-height: 28px !important;
            padding: 0 4px !important;
            margin: 0 4px !important;
            box-sizing: border-box !important;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            overflow: hidden !important;
          }

          #researchflow-toolbar-button .toolbarbutton-icon,
          #researchflow-toolbar-button image,
          #researchflow-toolbar-button img,
          .researchflow-toolbar-button .toolbarbutton-icon,
          .researchflow-toolbar-button image,
          .researchflow-toolbar-button img {
            width: 20px !important;
            height: 20px !important;
            min-width: 20px !important;
            max-width: 20px !important;
            min-height: 20px !important;
            max-height: 20px !important;
            object-fit: contain !important;
            display: block !important;
            margin: 0 auto !important;
          }

        `;
            (doc.head || doc.documentElement).appendChild(style);
            windowElements.push(style);
          }
        } catch (_) {
        }
      }
      const handleGlobalKeyDown = (e) => {
        if ((e.ctrlKey || e.metaKey) && e.altKey && (e.key === "r" || e.key === "R")) {
          e.preventDefault?.();
          e.stopPropagation?.();
          this.triggerResearchFlowOpen(window2);
        } else if ((e.ctrlKey || e.metaKey) && e.shiftKey && (e.key === "r" || e.key === "R")) {
          e.preventDefault?.();
          e.stopPropagation?.();
          const tabs = window2?.Zotero_Tabs || (typeof window2.Zotero_Tabs !== "undefined" ? window2.Zotero_Tabs : null);
          if (tabs && tabs.selectedTab && tabs.selectedTab.type === "reader") {
            if (this.getPref("enableReaderIntegration", true)) {
              this.createRecordFromReader(window2);
            }
          } else {
            this.createManuscriptFromSelection(window2);
          }
        }
      };
      winScope.on(window2, "keydown", handleGlobalKeyDown, true);
      if (isMainBrowserWindow) {
        const handleHostMessage = createHostMessageHandler(this, window2);
        winScope.on(window2, "message", handleHostMessage);
        this.ensureToolbarButton(window2, windowElements, 0, winScope);
        winScope.on(window2, "TabSelect", () => {
          if (!this._disposed && !winScope.aborted) {
            this.ensureToolbarButton(window2, windowElements, 0, winScope);
          }
        });
      }
      injectedElements.set(window2, windowElements);
    },
    onMainWindowLoad(window2) {
      if (!this._disposed && window2) this.addToWindow(window2);
    },
    onMainWindowUnload(window2) {
      if (window2) this.removeFromWindow(window2);
    },
    removeFromWindow(window2) {
      if (!window2) return;
      const winScope = windowScopes.get(window2);
      if (winScope) {
        winScope.abort("removeFromWindow");
        windowScopes.delete(window2);
      }
      if (!injectedElements.has(window2)) return;
      const elements = injectedElements.get(window2);
      elements.forEach((el) => {
        try {
          if (typeof el?.remove === "function") el.remove();
          else if (el?.parentNode) el.parentNode.removeChild(el);
        } catch (_) {
        }
      });
      injectedElements.delete(window2);
    }
  };

  // src/host/window-ui.ts
  var hostWindowUiMethods = {
    ensureToolbarButton(window2, windowElements, retryCount = 0, scope) {
      const winScope = scope || windowScopes.get(window2);
      if (this._disposed || winScope?.aborted || !window2 || !window2.document) return;
      const doc = window2.document;
      const queriedToolbars = Array.from(
        doc.querySelectorAll?.("#zotero-items-toolbar, .zotero-items-toolbar") || []
      );
      const fallbackToolbar = doc.getElementById("zotero-items-toolbar") || doc.getElementById("zotero-item-toolbar") || doc.getElementById("zotero-tb") || doc.getElementById("zotero-toolbar") || doc.getElementById("zotero-pane")?.querySelector?.("toolbar");
      const toolbars = queriedToolbars.length > 0 ? queriedToolbars : fallbackToolbar ? [fallbackToolbar] : [];
      if (toolbars.length === 0) {
        if (retryCount < 20) {
          const retryTimer = window2.setTimeout(() => {
            if (this._disposed || winScope?.aborted) return;
            this.ensureToolbarButton(window2, windowElements, retryCount + 1, winScope);
          }, 300);
          if (winScope) {
            winScope.onAbort(() => window2.clearTimeout?.(retryTimer));
          } else if (windowElements) {
            windowElements.push({ remove: () => window2.clearTimeout?.(retryTimer) });
          }
        }
        return;
      }
      const isResearchFlowButton = (b) => b.id === "researchflow-toolbar-button" || b.getAttribute?.("data-researchflow-toolbar-btn") === "true" || b.classList?.contains("researchflow-toolbar-button") || (b.getAttribute("label") === "Zotero PaperFlow" || b.getAttribute("label") === "ResearchFlow") && String(b.getAttribute("image") || "").includes("researchflow.svg");
      for (const toolbar of toolbars) {
        const existing = Array.from(toolbar.querySelectorAll?.("toolbarbutton") || toolbar.children || []).filter(isResearchFlowButton);
        let btn = existing[0] || null;
        if (existing.length > 1) {
          for (let i = 1; i < existing.length; i++) {
            try {
              existing[i].remove();
            } catch (_) {
            }
          }
        }
        if (!btn) {
          btn = this.createXULElement(doc, "toolbarbutton");
          if (!doc.getElementById("researchflow-toolbar-button")) {
            btn.id = "researchflow-toolbar-button";
          }
          btn.setAttribute("data-researchflow-toolbar-btn", "true");
          btn.setAttribute("data-l10n-id", "researchflow-toolbar-tooltip");
          btn.setAttribute("data-l10n-attrs", "tooltiptext,aria-label");
          const zh = isZhHostLocale2(this);
          btn.setAttribute("tooltiptext", zh ? "打开 Zotero PaperFlow 工作台 (Ctrl+Alt+R)" : "Open Zotero PaperFlow Workspace (Ctrl+Alt+R)");
          btn.setAttribute("image", `${CHROME_ROOT}icons/researchflow.svg`);
          btn.setAttribute("class", "zotero-tb-button toolbarbutton-1 chromeclass-toolbar-additional researchflow-toolbar-button");
          btn.setAttribute(
            "style",
            "cursor: pointer; margin: 0 4px; width: 28px; height: 28px; min-width: 28px; max-width: 28px; max-height: 28px; display: inline-flex; align-items: center; justify-content: center; overflow: hidden;"
          );
          const onToolbarCommand = (e) => {
            if (e) {
              e.preventDefault?.();
              e.stopPropagation?.();
            }
            this.triggerResearchFlowOpen(window2);
          };
          if (winScope) {
            winScope.on(btn, "command", onToolbarCommand);
          } else {
            btn.addEventListener("command", onToolbarCommand);
          }
        }
        btn.setAttribute("label", "");
        btn.setAttribute("aria-label", "Zotero PaperFlow");
        btn.setAttribute("image", `${CHROME_ROOT}icons/researchflow.svg`);
        const constrainIcon = () => {
          if (this._disposed || winScope?.aborted) return;
          try {
            const img = btn?.querySelector(".toolbarbutton-icon") || btn?.querySelector("image") || btn?.querySelector("img");
            if (img) {
              img.style.width = "20px";
              img.style.height = "20px";
              img.style.maxWidth = "20px";
              img.style.maxHeight = "20px";
              img.setAttribute("width", "20");
              img.setAttribute("height", "20");
            }
          } catch (_) {
          }
        };
        constrainIcon();
        const t1 = window2.setTimeout(constrainIcon, 150);
        const t2 = window2.setTimeout(constrainIcon, 800);
        if (winScope) {
          winScope.onAbort(() => {
            window2.clearTimeout?.(t1);
            window2.clearTimeout?.(t2);
          });
        } else if (windowElements) {
          windowElements.push(
            { remove: () => window2.clearTimeout?.(t1) },
            { remove: () => window2.clearTimeout?.(t2) }
          );
        }
        const toolbarChildren = Array.from(toolbar.children || []);
        const flexibleSpacerIndex = toolbarChildren.findIndex((child) => {
          const tag = String(child.localName || child.tagName || "").toLowerCase();
          return tag === "toolbarspring" || tag === "spacer" && Number(child.getAttribute("flex") || 0) > 0 || child.id === "zotero-tb-search" || child.id === "zotero-tb-search-textbox" || child.classList?.contains("zotero-search-box") || child.classList?.contains("search-box");
        });
        const leadingActionItems = flexibleSpacerIndex >= 0 ? toolbarChildren.slice(0, flexibleSpacerIndex) : toolbarChildren;
        const toolbarButtons = leadingActionItems.filter(
          (child) => String(child.localName || child.tagName || "").toLowerCase() === "toolbarbutton" && !isResearchFlowButton(child) && !child.hidden && child.getAttribute("hidden") !== "true" && child.getAttribute("collapsed") !== "true"
        );
        const anchor = toolbarButtons.reverse().find((child) => {
          try {
            const style = window2.getComputedStyle(child);
            return style.display !== "none" && style.visibility !== "collapse";
          } catch (_) {
            return true;
          }
        }) || null;
        if (anchor && anchor.parentNode === toolbar) {
          if (anchor.nextSibling !== btn) {
            anchor.parentNode.insertBefore(btn, anchor.nextSibling);
          }
        } else {
          const searchBox = doc.getElementById("zotero-tb-search-textbox") || doc.getElementById("zotero-tb-search") || toolbar.querySelector("input") || (flexibleSpacerIndex >= 0 ? toolbarChildren[flexibleSpacerIndex] : null);
          if (searchBox && searchBox.parentNode === toolbar) {
            toolbar.insertBefore(btn, searchBox);
          } else {
            toolbar.appendChild(btn);
          }
        }
        if (windowElements && !windowElements.includes(btn)) {
          windowElements.push(btn);
        }
      }
    },
    openStandaloneWindow(options = {}, targetWindow = null, windowType = "window") {
      try {
        const ww = Services.ww;
        let features = "";
        let windowName = "";
        const url = `${CHROME_ROOT}index.html?mode=${encodeURIComponent(windowType)}${options.settingsOnly === true ? "&settingsOnly=1#paperflow-recovery" : ""}`;
        if (windowType === "subwindow") {
          const alwaysRaised = this.getPref("subwindowAlwaysOnTop", false) ? ",alwaysRaised=yes" : "";
          features = `chrome,dialog=no,all,resizable=yes,minimizable=yes,width=480,height=780,top=80,left=80${alwaysRaised}`;
          windowName = "ResearchFlow_SubWindow";
        } else {
          features = "chrome,dialog=no,all,resizable=yes,minimizable=yes,width=1240,height=820,centerscreen";
          windowName = "ResearchFlow_Window";
        }
        if (options.settingsOnly === true) windowName = "ResearchFlow_Recovery";
        const mainWin = targetWindow && targetWindow.Zotero_Tabs ? targetWindow : Zotero.getMainWindow ? Zotero.getMainWindow() : Services.wm.getMostRecentWindow("navigator:browser");
        const win = ww.openWindow(
          mainWin,
          url,
          windowName,
          features,
          { Zotero, options: { ...options, currentWindowType: windowType } }
        );
        if (win) {
          const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
          if (ac) {
            if (!this._windowControllers) this._windowControllers = /* @__PURE__ */ new Map();
            this._windowControllers.set(win, ac);
          }
          const attachHost = () => {
            if (this._disposed || ac?.signal?.aborted) return;
            const page = win.wrappedJSObject || win;
            page.Zotero = Zotero;
            page._researchflowPending = { ...options, currentWindowType: windowType };
          };
          attachHost();
          win.addEventListener("DOMContentLoaded", attachHost, ac ? { once: true, capture: true, signal: ac.signal } : { once: true, capture: true });
          if (!this._standaloneWindows) this._standaloneWindows = /* @__PURE__ */ new Set();
          this._standaloneWindows.add(win);
          win.addEventListener("unload", () => {
            const mainAc = mainWin && this._windowControllers ? this._windowControllers.get(mainWin) : null;
            const timerId = mainWin?.setTimeout?.(() => {
              if (!this._disposed && win.closed) this._standaloneWindows?.delete(win);
            }, 0);
            if (timerId && mainAc?.signal) {
              mainAc.signal.addEventListener("abort", () => mainWin?.clearTimeout?.(timerId), { once: true });
            }
            try {
              ac?.abort("standalone-unload");
            } catch (_) {
            }
            this._windowControllers?.delete(win);
          }, ac ? { once: true, signal: ac.signal } : { once: true });
        }
        if (win && win.focus) win.focus();
      } catch (err) {
        Zotero.logError?.("[PaperFlow] openStandaloneWindow error: " + err);
      }
    },
    openPreferencesPane(window2) {
      try {
        const win = window2 || Zotero.getMainWindow?.();
        if (Zotero.Utilities?.Internal?.openPreferences) {
          Zotero.Utilities.Internal.openPreferences("researchflow-preferences-pane");
        } else if (win?.openPreferences) {
          win.openPreferences("researchflow-preferences-pane");
        } else {
          win?.openDialog?.("chrome://zotero/content/preferences/preferences.xhtml", "Preferences", "chrome,titlebar,toolbar,centerscreen,dialog=yes");
        }
      } catch (e) {
        Zotero.logError?.("[PaperFlow] Could not open preferences: " + e);
      }
    }
  };

  // src/host/navigation.ts
  var hostNavigationMethods = {
    getSelectedRegularItems(window2) {
      const pane = window2?.ZoteroPane || (Zotero.getActiveZoteroPane ? Zotero.getActiveZoteroPane() : null) || (Zotero.getMainWindow ? Zotero.getMainWindow().ZoteroPane : null);
      let rawSelection = [];
      try {
        if (pane?.getSelectedItems) {
          rawSelection = pane.getSelectedItems();
        }
      } catch (_) {
      }
      return rawSelection.map(getLiteratureItem).filter(Boolean);
    },
    getCurrentActiveItem(window2) {
      const win = window2 || Zotero.getMainWindow?.() || Services.wm?.getMostRecentWindow?.("navigator:browser");
      const tabs = win?.Zotero_Tabs || (typeof win?.Zotero_Tabs !== "undefined" ? win.Zotero_Tabs : null);
      if (tabs && tabs.selectedTab && tabs.selectedTab.type === "reader") {
        const reader = Zotero.Reader?.getByTabID?.(tabs.selectedTab.id);
        const itemID = reader?.itemID || tabs.selectedTab.data?.itemID;
        if (itemID) {
          const item = Zotero.Items.get(itemID);
          return getLiteratureItem(item);
        }
      }
      const selected = this.getSelectedRegularItems(win);
      return selected[0] || null;
    },
    getZoteroCollections(libraryID = null) {
      const targetLibID = libraryID || Zotero.Libraries?.userLibraryID || 1;
      const collections2 = Zotero.Collections?.getByLibrary?.(targetLibID) || [];
      return collections2.map((col) => {
        let itemKeys = [];
        try {
          const childIds = typeof col.getChildItems === "function" ? col.getChildItems(true) : [];
          itemKeys = (childIds || []).map((id) => {
            const it = Zotero.Items.get(id);
            return it?.key || null;
          }).filter(Boolean);
        } catch (_) {
        }
        return {
          id: col.id,
          key: col.key,
          name: col.name,
          parentID: col.parentID,
          itemKeys
        };
      });
    },
    openPdfAttachment(item, page = null) {
      const target = getLiteratureItem(item);
      if (!target) return;
      try {
        const attIds = typeof target.getAttachments === "function" ? target.getAttachments() : [];
        for (const attId of attIds) {
          const att = Zotero.Items.get(attId);
          if (att && (typeof att.isPDFAttachment === "function" && att.isPDFAttachment() || att.contentType === "application/pdf")) {
            const win = Zotero.getMainWindow?.() || Services.wm?.getMostRecentWindow?.("navigator:browser");
            const pageIndex = page && Number(page) > 0 ? Math.max(0, Number(page) - 1) : 0;
            if (Zotero.Reader && typeof Zotero.Reader.open === "function") {
              Promise.resolve(Zotero.Reader.open(att.id, { pageIndex })).catch(() => {
                try {
                  Zotero.Reader.open({ itemID: att.id, pageIndex });
                } catch (_) {
                }
              });
              return;
            }
            if (win?.ZoteroPane?.openAttachment) {
              win.ZoteroPane.openAttachment(att.id);
              return;
            }
            break;
          }
        }
      } catch (err) {
        Zotero.logError?.("[PaperFlow] openPdfAttachment error: " + err);
      }
    },
    createManuscriptFromSelection(window2) {
      const items = this.getSelectedRegularItems(window2);
      if (!items || items.length === 0) {
        const zh = isZhHostLocale2(this);
        this.showToast(
          zh ? "未选择文献" : "No Item Selected",
          zh ? "请在 Zotero 文献库中先选中一篇论文条目。" : "Please select an item in your Zotero library first.",
          "warning"
        );
        return;
      }
      const serialized = serializeLiteratureItem(items[0]);
      this.triggerResearchFlowOpen(window2, {
        action: "create_manuscript_from_item",
        item: serialized
      });
    },
    linkSelectionToManuscript(window2) {
      const items = this.getSelectedRegularItems(window2);
      if (!items || items.length === 0) {
        const zh = isZhHostLocale2(this);
        this.showToast(
          zh ? "未选择文献" : "No Item Selected",
          zh ? "请在 Zotero 文献库中先选中一篇论文条目。" : "Please select an item in your Zotero library first.",
          "warning"
        );
        return;
      }
      const serialized = serializeLiteratureItem(items[0]);
      this.triggerResearchFlowOpen(window2, {
        action: "link_item_to_manuscript",
        item: serialized
      });
    },
    async createManuscriptFromCollection(collection, window2 = null) {
      if (!collection) return;
      try {
        const win = window2 || (Zotero.getMainWindow ? Zotero.getMainWindow() : null);
        const childItemIDs = collection.getChildItems ? collection.getChildItems(true) : [];
        const childMetas = [];
        for (const id of childItemIDs.slice(0, 30)) {
          const item = Zotero.Items.get(id);
          const lit = getLiteratureItem(item);
          if (lit) {
            childMetas.push(serializeLiteratureItem(lit));
          }
        }
        this.triggerResearchFlowOpen(win, {
          action: "create_from_collection",
          collectionName: collection.name,
          collectionId: collection.id,
          items: childMetas
        });
      } catch (err) {
        Zotero.logError?.("[PaperFlow] createManuscriptFromCollection error: " + err);
      }
    },
    async createRecordFromReader(window2 = null) {
      const win = window2 || (Zotero.getMainWindow ? Zotero.getMainWindow() : null);
      const tabs = win?.Zotero_Tabs || (typeof win?.Zotero_Tabs !== "undefined" ? win.Zotero_Tabs : null);
      if (!win?.reader && (!tabs || !tabs.selectedTab || tabs.selectedTab.type !== "reader")) {
        const selected = this.getSelectedRegularItems(win);
        if (selected.length > 0) {
          this.createManuscriptFromSelection(win);
        }
        return;
      }
      try {
        const reader = win?.reader || Zotero.Reader?.getByTabID?.(tabs.selectedTab.id);
        const itemID = reader?.itemID || tabs?.selectedTab?.data?.itemID;
        if (!itemID) return;
        const attachmentItem = Zotero.Items.get(itemID);
        const regularItem = getLiteratureItem(attachmentItem);
        if (!regularItem) return;
        const meta = serializeLiteratureItem(regularItem);
        let selectedText = "";
        try {
          if (typeof reader.getSelectedText === "function") {
            selectedText = await reader.getSelectedText();
          }
        } catch (_) {
        }
        if (!selectedText && reader._iframeWindow) {
          try {
            selectedText = reader._iframeWindow.getSelection?.()?.toString() || "";
          } catch (_) {
          }
        }
        selectedText = String(selectedText || "").trim();
        let pageIndex = 0;
        try {
          if (reader.state && typeof reader.state.pageIndex === "number") {
            pageIndex = reader.state.pageIndex;
          } else if (reader._iframeWindow?.PDFViewerApplication?.page) {
            pageIndex = reader._iframeWindow.PDFViewerApplication.page - 1;
          }
        } catch (_) {
        }
        const pageNum = pageIndex + 1;
        const pdfKey = attachmentItem?.key || meta.key;
        const groupID = Zotero.Libraries?.get?.(regularItem.libraryID)?.groupID;
        const pageLink = groupID ? `zotero://open-pdf/groups/${groupID}/items/${pdfKey}?page=${pageNum}` : `zotero://open-pdf/library/items/${pdfKey}?page=${pageNum}`;
        this.triggerResearchFlowOpen(win, {
          action: "reader_excerpt",
          item: meta,
          excerpt: selectedText,
          page: pageNum,
          pdfLink: pageLink
        });
      } catch (err) {
        Zotero.logError?.("[PaperFlow] createRecordFromReader error: " + err);
      }
    },
    triggerResearchFlowOpen(window2, options = {}) {
      const mode = this.getPref("windowMode", "tab");
      if (mode === "subwindow") {
        this.openStandaloneWindow(options, window2, "subwindow");
      } else if (mode === "window") {
        this.openStandaloneWindow(options, window2, "window");
      } else {
        this.openResearchFlow(options, window2, "tab");
      }
    },
    openResearchFlow(options = {}, targetWindow = null, windowType = "tab") {
      try {
        const mainWin = targetWindow && targetWindow.Zotero_Tabs ? targetWindow : Zotero.getMainWindow ? Zotero.getMainWindow() : Services.wm?.getMostRecentWindow?.("navigator:browser");
        if (windowType === "tab" && mainWin && mainWin.Zotero_Tabs) {
          const tabs = mainWin.Zotero_Tabs;
          const existingTab = tabs._tabs?.find?.((t) => t.type === "researchflow") || tabs._tabs?.find?.((t) => t.title && (t.title.includes("Zotero PaperFlow") || t.title.includes("ResearchFlow")));
          if (existingTab) {
            tabs.select(existingTab.id);
            if (mainWin.focus) mainWin.focus();
            const iframe = mainWin.document.getElementById("researchflow-tab-iframe") || existingTab.container && existingTab.container.querySelector("iframe");
            if (iframe) {
              iframe._researchflowPending = options;
              try {
                if (iframe.contentWindow?.postMessage) {
                  iframe.contentWindow.postMessage({ type: "RESEARCHFLOW_NAVIGATE", options }, "*");
                }
              } catch (_) {
              }
            }
            return;
          }
          const tabScope = createLifecycleScope(windowScopes.get(mainWin)?.signal);
          const tabResult = tabs.add({
            type: "researchflow",
            title: "Zotero PaperFlow",
            select: true,
            data: options,
            onClose: () => {
              tabScope.abort("tab-close");
              Zotero.log?.("[PaperFlow] Tab closed");
            }
          });
          const container = tabResult && tabResult.container || tabs.getTabContainer && tabs.getTabContainer(tabResult.id || tabResult) || tabs.getTab && tabs.getTab(tabResult?.id)?.container;
          if (container) {
            const doc = container.ownerDocument || mainWin.document;
            const iframe = doc.createElement("iframe");
            iframe.id = "researchflow-tab-iframe";
            iframe.setAttribute("src", `${CHROME_ROOT}index.html`);
            iframe.setAttribute("style", "width: 100%; height: 100%; border: none; flex: 1; display: block;");
            iframe.setAttribute("flex", "1");
            iframe._researchflowReady = false;
            iframe._researchflowPending = options;
            container.style.display = "flex";
            container.style.flexDirection = "column";
            container.style.width = "100%";
            container.style.height = "100%";
            container.style.overflow = "hidden";
            tabScope.on(iframe, "load", () => {
              if (this._disposed || tabScope.aborted) return;
              try {
                if (iframe.contentWindow) {
                  iframe.contentWindow.Zotero = Zotero;
                  if (!iframe._researchflowReady && iframe._researchflowPending) {
                    const pendingOptions = iframe._researchflowPending;
                    iframe._researchflowPending = null;
                    iframe.contentWindow._researchflowPending = pendingOptions;
                    if (iframe.contentWindow.postMessage) {
                      iframe.contentWindow.postMessage({ type: "RESEARCHFLOW_NAVIGATE", options: pendingOptions }, "*");
                    }
                  }
                }
              } catch (_) {
              }
            });
            container.appendChild(iframe);
          }
          if (mainWin.focus) mainWin.focus();
          return;
        }
      } catch (e) {
        Zotero.logError?.("[PaperFlow] openResearchFlow error: " + e);
      }
      this.openStandaloneWindow(options, targetWindow, "window");
    }
  };

  // src/host/item-pane.ts
  var hostItemPaneMethods = {
    registerItemPaneSection() {
      const provider = typeof RFItemPaneSection !== "undefined" && RFItemPaneSection?.registerItemPaneSection ? RFItemPaneSection : RFItemPaneSection2;
      if (provider?.registerItemPaneSection) {
        this.itemPaneSectionID = provider.registerItemPaneSection(this);
      }
    }
  };

  // src/host/shutdown.ts
  var hostShutdownMethods = {
    async shutdown() {
      this._disposed = true;
      const stoppingBackups = this.backups?.stop();
      for (const win of this._standaloneWindows || []) {
        try {
          win.close();
        } catch (_) {
        }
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
          try {
            ac.abort("shutdown");
          } catch (_) {
          }
        }
        this._windowControllers.clear();
      }
      for (const scope of windowScopes.values()) {
        try {
          scope.abort("shutdown");
        } catch (_) {
        }
      }
      windowScopes.clear();
      for (const [, elements] of injectedElements) {
        elements.forEach((el) => {
          try {
            if (typeof el?.remove === "function") el.remove();
            else if (el?.parentNode) el.parentNode.removeChild(el);
          } catch (_) {
          }
        });
      }
      injectedElements.clear();
      const pendingQueues = [stoppingBackups, this._saveQueue, this._uiStateQueue].filter(Boolean);
      if (pendingQueues.length) {
        try {
          await Promise.allSettled(pendingQueues);
        } catch (_) {
        }
      }
      this._saveQueue = null;
      this._uiStateQueue = null;
      if (this._prefPaneID && Zotero.PreferencePanes?.unregister) {
        try {
          Zotero.PreferencePanes.unregister(this._prefPaneID);
        } catch (_) {
        }
        this._prefPaneID = null;
      }
      if (this.itemPaneSectionID && Zotero.ItemPaneManager?.unregisterSection) {
        try {
          Zotero.ItemPaneManager.unregisterSection(this.itemPaneSectionID);
        } catch (_) {
        }
        this.itemPaneSectionID = null;
      }
      Zotero.log?.("[PaperFlow] Shutdown complete");
    }
  };

  // src/host/index.ts
  var allHostMethods = {
    ...hostPrefsStateMethods,
    ...hostMenuMethods,
    ...hostDatabaseRecoveryMethods,
    ...hostDatabaseMergeMethods,
    ...hostDatabaseStorageMethods,
    ...hostFilePickerMethods,
    ...hostChildNoteMethods,
    ...hostWindowUiMethods,
    ...hostWindowLifecycleMethods,
    ...hostNavigationMethods,
    ...hostItemPaneMethods,
    ...hostShutdownMethods
  };

  // src/index.ts
  (function() {
    if (typeof Zotero === "undefined") {
      return;
    }
    const currentAddonId = typeof addonId !== "undefined" && addonId ? addonId : ADDON_ID;
    const currentVersion = typeof version !== "undefined" && version ? version : DEFAULT_VERSION;
    const baseHost = {
      rootURI: typeof rootURI !== "undefined" ? rootURI : "",
      addonId: currentAddonId,
      version: currentVersion,
      serializeLiteratureItem,
      getLiteratureAnnotations,
      getLiteratureNotes,
      getLiteratureCollections,
      getLiteratureReadingAssets,
      extractCiteKey,
      generateBibTeX,
      generateAPACitation,
      getRelatedItems,
      getLiteratureItem,
      findItemByKey,
      resolveItem: findItemByKey,
      localizedDocs: /* @__PURE__ */ new Set(),
      _cachedData: null,
      _dataListeners: /* @__PURE__ */ new Set(),
      _prefPaneID: null,
      itemPaneSectionID: null,
      notifierID: null,
      _menuManagerItem: null,
      _menuManagerReader: null,
      _shareImageSavePending: false,
      _standaloneWindows: /* @__PURE__ */ new Set(),
      _recoveryTokens: /* @__PURE__ */ new Map()
    };
    Zotero.ResearchFlow = Object.assign(baseHost, allHostMethods);
    Zotero.PaperFlow = Zotero.ResearchFlow;
    if (typeof globalThis !== "undefined") {
      if (!globalThis.RFArchitectureGuard) globalThis.RFArchitectureGuard = RFArchitectureGuard2;
      if (!globalThis.RFItemPaneSection) globalThis.RFItemPaneSection = RFItemPaneSection2;
    }
    Zotero.ResearchFlow.init().catch((err) => {
      Zotero.logError?.("[PaperFlow] init error: " + err);
    });
  })();
})();
