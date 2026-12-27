/**
 * Zotero PaperFlow - Architecture Guards & Cloud Sync Module
 * Encapsulates read-only & trash protection guards, child note cloud sync,
 * status tag governance, and collection management.
 */

import { RFAcademicCitation } from './academic-citation';

export const escapeHtml = (value: any): string => String(value ?? '')
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export function isHostDisposed(): boolean {
  return typeof Zotero !== 'undefined' && Boolean((Zotero as any).ResearchFlow?._disposed);
}

export function isItemEditableAndActive(item: any): boolean {
  if (!item) return false;
  if (item.deleted) return false;
  if (typeof item.isEditable === 'function' && !item.isEditable()) return false;
  return true;
}

// Serialize status updates and generated notes on the same Zotero item.
// Different items can still sync independently.
const pendingWrites = new WeakMap<object, Promise<unknown>>();

async function enqueueWrite<T>(item: object, run: () => Promise<T>): Promise<T> {
  const previous = pendingWrites.get(item) ?? Promise.resolve();
  const next = previous.then(run, run);
  pendingWrites.set(item, next);
  try { return await next; }
  finally { if (pendingWrites.get(item) === next) pendingWrites.delete(item); }
}

const statusTags = RFAcademicCitation.STATUS_TAG_MAP;
const managedTags = new Set(Object.values(statusTags).flatMap(name =>
  ['PaperFlow/', 'ResearchFlow/', 'RF/'].map(prefix => prefix + name.slice(name.indexOf('/') + 1))));

export async function syncStatusTagToItem(host: any, item: any, status: string): Promise<boolean> {
  if (host?._disposed || isHostDisposed()) return false;
  if (!host?.getPref?.('syncStatusTags', false)) return true;
  const target = host?.getLiteratureItem ? host.getLiteratureItem(item) : (item?.topLevelItem || item);
  if (!target || !Object.hasOwn(statusTags, status)) return false;
  return enqueueWrite(target, async () => {
    if (host?._disposed || isHostDisposed() || !host.getPref('syncStatusTags', false)) return false;
    if (!isItemEditableAndActive(target)) {
      Zotero.logError?.('[PaperFlow] syncStatusTagToItem blocked: Item is read-only or in trash');
      return false;
    }
    const desired = statusTags[status];
    const removed = new Map<string, number>();
    let added = false;
    try {
      const original = new Map<string, number>();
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
      // Revert only our delta, never replace a user's unrelated tag edits.
      try {
        const current = new Set(target.getTags().map((entry: any) => entry.tag ?? String(entry)));
        if (added && current.has(desired)) target.removeTag(desired);
        for (const [name, type] of removed) if (!current.has(name)) target.addTag(name, type);
      } catch (rollback) { Zotero.logError?.(rollback); }
      Zotero.logError?.('[PaperFlow] syncStatusTagToItem error: ' + error);
      return false;
    }
  });
}

export async function addItemToPipelineCollection(host: any, item: any): Promise<any> {
  if (!host?.getPref?.('autoAddToPipelineCollection', true)) {
    return null;
  }
  const target = host?.getLiteratureItem ? host.getLiteratureItem(item) : (item?.topLevelItem || item);
  if (!target) return null;
  if (!isItemEditableAndActive(target)) {
    if (typeof Zotero !== 'undefined') {
      Zotero.logError?.('[PaperFlow] addItemToPipelineCollection blocked: Item is read-only or in trash');
    }
    return null;
  }

  const libraryID = target.libraryID || (typeof Zotero !== 'undefined' ? Zotero.Libraries?.userLibraryID : 1) || 1;
  const collectionName = '🚀 Zotero PaperFlow 论文管线';
  try {
    const collections = (typeof Zotero !== 'undefined' && Zotero.getCollections) ? Zotero.getCollections(libraryID) : [];
    let targetCol = (collections || []).find((c: any) => c.name === collectionName);
    if (!targetCol && typeof Zotero !== 'undefined' && Zotero.Collection) {
      targetCol = new Zotero.Collection();
      targetCol.name = collectionName;
      targetCol.libraryID = libraryID;
      await targetCol.saveTx();
    }

    if (targetCol && typeof target.getCollections === 'function') {
      const itemCols = target.getCollections();
      if (!itemCols.includes(targetCol.id)) {
        target.setCollections([...itemCols, targetCol.id]);
        await target.saveTx();
      }
    }
    return targetCol;
  } catch (e) {
    if (typeof Zotero !== 'undefined') {
      Zotero.logError?.('[PaperFlow] addItemToPipelineCollection error: ' + e);
    }
    return null;
  }
}

export async function syncManuscriptToChildNote(host: any, item: any, manuscript: any = null): Promise<any> {
  if (host?._disposed || isHostDisposed()) return null;
  const target = host?.getLiteratureItem ? host.getLiteratureItem(item) : (item?.topLevelItem || item);
  if (!target) return null;
  if (!isItemEditableAndActive(target)) {
    if (typeof Zotero !== 'undefined') {
      Zotero.logError?.('[PaperFlow] syncManuscriptToChildNote blocked: Item is read-only or in trash');
    }
    return null;
  }

  return enqueueWrite(target, () => writeManuscriptNote(host, target, manuscript));
}

async function writeManuscriptNote(host: any, target: any, manuscript: any) {
  if (host?._disposed || isHostDisposed() || !isItemEditableAndActive(target)) return null;
  try {
    const db = await host.loadDatabase();
    if (host?._disposed || isHostDisposed() || !isItemEditableAndActive(target)) return null;
    let targetMan = manuscript;
    if (!targetMan) {
      const manuscripts = db.manuscripts || [];
      targetMan = manuscripts.find((m: any) => m.zoteroItemKey && m.zoteroItemKey === target.key);
      if (!targetMan) {
        const targetDoi = (target.getField?.('DOI') || '').trim().toLowerCase();
        if (targetDoi) {
          targetMan = manuscripts.find((m: any) =>
            m.zoteroItemKey === undefined &&
            !m.zoteroUnbound &&
            m.doi &&
            String(m.doi).trim().toLowerCase() === targetDoi
          );
        }
      }
    }
    if (!targetMan) return null;

    const meta = (host?.serializeLiteratureItem ? host.serializeLiteratureItem(target) : null)
      || ((typeof RFAcademicCitation !== 'undefined' && RFAcademicCitation.serializeLiteratureItem) ? RFAcademicCitation.serializeLiteratureItem(target) : null)
      || {};
    const statusMap: Record<string, string> = {
      idea: '选题萌芽',
      outline: '大纲规划',
      data_collection: '数据整理',
      figure_preparation: '图表绘制',
      drafting: '初稿撰写中',
      internal_review: '组内评审',
      submitted: '已正式投稿',
      under_review: '期刊同行审稿中',
      revision: '审稿意见修回修订中',
      accepted: '🎉 已正式录用 (Accepted)',
      published: '🚀 正式发表 (Published)'
    };
    const statusText = statusMap[targetMan.status] || targetMan.status || '撰写中';

    const linkedSubmissions = (db.submissions || []).filter((s: any) => s.manuscriptId === targetMan.id);
    const predecessorIds = new Set(linkedSubmissions.map((s: any) => s.previousSubmissionId || s.transferredFromId).filter(Boolean));
    const activeCandidates = linkedSubmissions.filter((s: any) => !predecessorIds.has(s.id));
    const parseSubTime = (v: any) => Date.parse(v || '') || 0;
    const roundOf = (s: any) => Number(s?.round ?? s?.roundIndex) || 1;
    const sub = [...(activeCandidates.length ? activeCandidates : linkedSubmissions)].sort((a, b) =>
      roundOf(b) - roundOf(a)
      || parseSubTime(b.submissionDate || b.submittedAt || b.createdAt) - parseSubTime(a.submissionDate || a.submittedAt || a.createdAt)
      || parseSubTime(b.createdAt) - parseSubTime(a.createdAt)
      || String(a.id || '').localeCompare(String(b.id || ''))
    )[0] || null;

    const targetJournalName = sub?.targetJournal || sub?.journalName || targetMan.targetJournal || targetMan.targetJournals?.[0] || '待定';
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
    noteHtml += `<p><strong>关联文献：</strong>${escapeHtml(meta.title || targetMan.title)} (${escapeHtml(meta.authors || '')} ${escapeHtml(meta.year || '')})</p>`;
    if (meta.citationApa) {
      noteHtml += `<p><strong>标准引用 (APA):</strong> ${escapeHtml(meta.citationApa)}</p>`;
    }
    if (targetMan.abstract) {
      noteHtml += `<h3>📄 稿件摘要 / 研读笔记草稿</h3><blockquote>${escapeHtml(targetMan.abstract).replace(/\n/g, '<br/>')}</blockquote>`;
    }

    if (sub && Array.isArray(sub.timelineNodes) && sub.timelineNodes.length > 0) {
      noteHtml += `<h3>📅 稿件管线里程碑时间轴</h3><ul>`;
      for (const node of sub.timelineNodes) {
        const isCompleted = Boolean(node.completed || node.completeDate || node.status === 'completed' || node.status === 'done');
        const completedMark = isCompleted ? '✅' : '⏳';
        const rawDate = node.completeDate || node.date || node.planDate || node.dueDate || '';
        const dateStr = rawDate ? ` (${escapeHtml(String(rawDate).slice(0, 10))})` : '';
        noteHtml += `<li>${completedMark} <strong>${escapeHtml(node.name)}</strong>${dateStr}</li>`;
      }
      noteHtml += `</ul>`;
    }

    if (sub?.refereeFeedback) {
      noteHtml += `<h3>📝 审稿人总体意见与修回要点</h3>`;
      noteHtml += `<blockquote>${escapeHtml(sub.refereeFeedback).replace(/\n/g, '<br/>')}</blockquote>`;
    }

    const reviewRows = (Array.isArray(sub?.reviewMatrix) && sub.reviewMatrix.length > 0)
      ? sub.reviewMatrix
      : (Array.isArray(sub?.rebuttalMatrix) ? sub.rebuttalMatrix : []);

    if (reviewRows.length > 0) {
      noteHtml += `<h3>📋 审稿人逐条意见与修回回复矩阵 (Response Matrix)</h3>`;
      noteHtml += `<table border="1" cellpadding="6" cellspacing="0" style="border-collapse:collapse; width:100%; font-size:12px; border-color:#cbd5e1;">`;
      noteHtml += `<tr style="background:#f1f5f9; font-weight:600;"><th style="width:45%; text-align:left;">审稿人意见 (Reviewer Comment)</th><th style="width:55%; text-align:left;">作者修回回复 (Author Response)</th></tr>`;
      const statusBadgeMap: Record<string, { text: string; bg: string; color: string }> = {
        addressed: { text: '✔ 已答复', bg: '#dcfce7', color: '#166534' },
        clarified: { text: '💬 已辩明', bg: '#ccfbf1', color: '#115e59' },
        in_progress: { text: '⏳ 处理中', bg: '#fef3c7', color: '#92400e' },
        pending: { text: '⭕ 待处理', bg: '#f1f5f9', color: '#475569' }
      };
      for (let i = 0; i < reviewRows.length; i++) {
        const r = reviewRows[i];
        const cmt = escapeHtml(r.comment || '').replace(/\n/g, '<br/>');
        const resp = escapeHtml(r.response || '').replace(/\n/g, '<br/>');
        const reviewerBadge = r.reviewer ? ` <span style="background:#e0e7ff; color:#3730a3; padding:1px 5px; border-radius:3px; font-size:10px;">${escapeHtml(r.reviewer)}</span>` : '';
        const resolvedStatusKey = r.status || (r.response && String(r.response).trim() ? 'addressed' : 'pending');
        const statusMeta = statusBadgeMap[resolvedStatusKey] || statusBadgeMap.pending;
        const statusBadge = ` <span style="background:${statusMeta.bg}; color:${statusMeta.color}; padding:1px 5px; border-radius:3px; font-size:10px;">${statusMeta.text}</span>`;
        const changesRow = r.changes ? `<div style="margin-top:4px; font-size:11px; color:#0369a1;"><strong>📝 修改说明:</strong> ${escapeHtml(r.changes)}</div>` : '';
        noteHtml += `<tr><td style="vertical-align:top; background:#f8fafc;"><strong>#${i + 1}</strong>${reviewerBadge}${statusBadge}<br/>${cmt || '<em style="color:#94a3b8;">暂无内容</em>'}</td><td style="vertical-align:top;">${resp || '<em style="color:#94a3b8;">待撰写回复</em>'}${changesRow}</td></tr>`;
      }
      noteHtml += `</table>`;
    }

    noteHtml += `<hr/><p style="font-size:11px;color:#94a3b8;">由 Zotero PaperFlow 自动生成并同步至 Zotero 云端笔记 | 更新时间：${new Date().toLocaleString()}</p>`;

    let targetNote: any = null;
    for (const nid of target.getNotes?.() ?? []) {
      const note = Zotero.Items.get(nid);
      if (!note?.isNote?.() || note.deleted || note.libraryID !== target.libraryID ||
          (note.parentItemID ?? note.parentID) !== target.id || !note.hasTag?.('ResearchFlow')) continue;
      // The brand can appear anywhere in a personal note. Require the generated
      // title and footer in addition to the tag and the exact parent.
      const content = note.getNote();
      if (!content.includes('<h1>🚀 [Zotero PaperFlow] 论文稿件与审稿跟踪快报</h1>') ||
          !content.includes('由 Zotero PaperFlow 自动生成并同步至 Zotero 云端笔记 | 更新时间：')) continue;
      if (targetNote || !isItemEditableAndActive(note)) return null;
      targetNote = note;
    }

    if (host?._disposed || isHostDisposed() || !isItemEditableAndActive(target)) return null;
    if (targetNote) {
      const previous = targetNote.getNote();
      targetNote.setNote(noteHtml);
      const pending = targetNote.getNote();
      try { await targetNote.saveTx(); }
      catch (error) {
        if (targetNote.getNote() === pending) targetNote.setNote(previous);
        throw error;
      }
    } else if (typeof Zotero !== 'undefined' && Zotero.Item) {
      const newNote = new Zotero.Item('note');
      newNote.libraryID = target.libraryID;
      newNote.parentID = target.id;
      newNote.setNote(noteHtml);
      newNote.addTag('ResearchFlow');
      await newNote.saveTx();
      targetNote = newNote;
    }

    return targetNote;
  } catch (e) {
    if (typeof Zotero !== 'undefined') {
      Zotero.logError?.('[PaperFlow] syncManuscriptToChildNote error: ' + e);
    }
    return null;
  }
}

export const RFArchitectureGuard = {
  isItemEditableAndActive,
  syncStatusTagToItem,
  syncManuscriptToChildNote,
  addItemToPipelineCollection
};

if (typeof globalThis !== 'undefined') {
  (globalThis as any).RFArchitectureGuard = RFArchitectureGuard;
}
if (typeof window !== 'undefined') {
  (window as any).RFArchitectureGuard = RFArchitectureGuard;
}
