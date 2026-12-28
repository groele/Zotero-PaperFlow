/**
 * Zotero PaperFlow - Bridge Host Navigation Handler
 */
import { createLifecycleScope, type LifecycleScope } from '../ui-utils/lifecycle.js';

let pendingNavigationScope: LifecycleScope | null = null;

function isZhNavigationLocale(): boolean {
  const g = typeof globalThis !== 'undefined' ? (globalThis as any) : (typeof window !== 'undefined' ? window : {});
  const lang = g?.currentLanguage || g?.db?.settings?.profile?.language;
  if (lang === 'zh') return true;
  if (lang === 'en') return false;
  const loc = String(g?.Zotero?.locale || g?.parent?.Zotero?.locale || (typeof navigator !== 'undefined' ? navigator.language : '') || '').toLowerCase();
  return !loc || loc.startsWith('zh');
}

export function handleHostNavigation(this: any, options: any): void {
  if (!options || typeof options !== 'object' || typeof window === 'undefined') return;
  if (!(window as any)._researchflowWorkspaceReady) {
    this._pendingNavigation = options;
    return;
  }

  pendingNavigationScope?.abort('superseded');
  pendingNavigationScope = createLifecycleScope(this._lifecycleScope?.signal);
  const navScope = pendingNavigationScope;

  if (options.view && typeof document !== 'undefined') {
    const navBtn: HTMLElement | null = document.querySelector(`.nav-item[data-view="${options.view}"]`);
    if (navBtn) navBtn.click();
    if (options.hash) {
      const targetId = String(options.hash).replace(/^#/, '');
      navScope.setTimeout(() => {
        const el = targetId ? document.getElementById(targetId) : null;
        el?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
      }, 150);
    }
  }

  if (options.action === 'create_manuscript_from_item' && options.item && typeof document !== 'undefined') {
    const item = options.item;
    const kanbanBtn: HTMLElement | null = document.querySelector('.nav-item[data-view="view-manuscripts"]');
    if (kanbanBtn) kanbanBtn.click();

    navScope.setTimeout(() => {
      if (typeof (window as any).openManuscriptModal === 'function') {
        (window as any).openManuscriptModal(null, {
          title: item.title || '',
          publication: item.publication || '',
          abstract: item.abstract || '',
          authors: item.authors || '',
          doi: item.doi || '',
          articleUrl: item.url || '',
          zoteroItemKey: item.key || '',
          zoteroLibraryID: item.libraryID ?? null,
          zoteroUri: item.zoteroUri || '',
          pdfUri: item.pdfUri || '',
          citekey: item.citekey || '',
          bibtex: item.bibtex || '',
          citationApa: item.citationApa || '',
          relatedItems: item.relatedItems || [],
          collections: item.collections || [],
          tags: item.tags || [],
          status: 'idea'
        });
        if (typeof (window as any).showGlobalToast === 'function') {
          const titleSlice = (item.title || '').slice(0, 18);
          const msg = isZhNavigationLocale()
            ? `已从 Zotero 文献《${titleSlice}…》导入元数据`
            : `Imported metadata from "${titleSlice}..."`;
          (window as any).showGlobalToast(msg, 'success');
        }
      }
    }, 200);
  } else if (options.action === 'link_item_to_manuscript' && options.item && typeof document !== 'undefined') {
    const item = options.item;
    const kanbanBtn: HTMLElement | null = document.querySelector('.nav-item[data-view="view-manuscripts"]');
    if (kanbanBtn) kanbanBtn.click();

    navScope.setTimeout(() => {
      if (typeof (window as any).showLinkManuscriptModal === 'function') {
        (window as any).showLinkManuscriptModal(item);
      }
    }, 200);
  } else if (options.action === 'reader_excerpt' && typeof document !== 'undefined') {
    const kanbanBtn: HTMLElement | null = document.querySelector('.nav-item[data-view="view-manuscripts"]');
    if (kanbanBtn) kanbanBtn.click();

    navScope.setTimeout(() => {
      if (typeof (window as any).openManuscriptModal === 'function') {
        const zh = isZhNavigationLocale();
        const excerptText = options.excerpt
          ? (zh
            ? `【PDF 第 ${options.page || 1} 页原文摘录】\n${options.excerpt}\n\n[📖 在 Zotero 阅读器中查看原文](${options.pdfLink || ''})`
            : `[PDF Page ${options.page || 1} Excerpt]\n${options.excerpt}\n\n[📖 Open in Zotero Reader](${options.pdfLink || ''})`)
          : (options.item?.abstract || '');
        (window as any).openManuscriptModal(null, {
          title: options.item?.title
            ? (zh ? `研读笔记：${options.item.title}` : `Reading Note: ${options.item.title}`)
            : (zh ? 'PDF 摘录笔记' : 'PDF Excerpt Note'),
          publication: options.item?.publication || '',
          abstract: excerptText,
          authors: options.item?.authors || '',
          doi: options.item?.doi || '',
          articleUrl: options.pdfLink || options.item?.url || '',
          zoteroItemKey: options.item?.key || '',
          zoteroLibraryID: options.item?.libraryID ?? null,
          zoteroUri: options.item?.zoteroUri || '',
          pdfUri: options.pdfLink || options.item?.pdfUri || '',
          citekey: options.item?.citekey || '',
          bibtex: options.item?.bibtex || '',
          citationApa: options.item?.citationApa || '',
          relatedItems: options.item?.relatedItems || [],
          status: 'idea'
        });
        if (typeof (window as any).showGlobalToast === 'function') {
          (window as any).showGlobalToast(
            zh
              ? `已从 PDF 第 ${options.page || 1} 页载入摘录内容与文献关联`
              : `Loaded excerpt from PDF page ${options.page || 1}`,
            'success'
          );
        }
      }
    }, 200);
  } else if (options.action === 'create_from_collection' && typeof document !== 'undefined') {
    const kanbanBtn: HTMLElement | null = document.querySelector('.nav-item[data-view="view-manuscripts"]');
    if (kanbanBtn) kanbanBtn.click();

    navScope.setTimeout(() => {
      if (typeof (window as any).openManuscriptModal === 'function') {
        const zh = isZhNavigationLocale();
        const colItems = options.items || [];
        const summary = colItems.slice(0, 5).map((it: any, idx: number) => `${idx + 1}. ${it.title} (${it.authors || ''} ${it.year || ''})`.trim()).join('\n');
        const colName = options.collectionName || (zh ? '文献分类' : 'Collection');
        (window as any).openManuscriptModal(null, {
          title: zh ? `${colName} 论文写作管线` : `${colName} Manuscript Pipeline`,
          publication: '',
          abstract: zh
            ? `基于 Zotero 分类【${colName}】创建。\n共包含文献 ${colItems.length} 篇：\n${summary}${colItems.length > 5 ? '\n…' : ''}`
            : `Created from Zotero collection "${colName}" (${colItems.length} item(s)):\n${summary}${colItems.length > 5 ? '\n...' : ''}`,
          authors: '',
          doi: '',
          zoteroItemKey: colItems[0]?.key || '',
          zoteroLibraryID: colItems[0]?.libraryID ?? null,
          zoteroUri: colItems[0]?.zoteroUri || '',
          pdfUri: colItems[0]?.pdfUri || '',
          status: 'idea'
        });
        if (typeof (window as any).showGlobalToast === 'function') {
          (window as any).showGlobalToast(
            zh
              ? `已基于分类【${options.collectionName || ''}】初始化论文稿件管线`
              : `Initialized manuscript pipeline for "${colName}"`,
            'success'
          );
        }
      }
    }, 200);
  } else if (options.manuscriptId && typeof document !== 'undefined') {
    const kanbanBtn: HTMLElement | null = document.querySelector('.nav-item[data-view="view-manuscripts"]');
    if (kanbanBtn) kanbanBtn.click();
    navScope.setTimeout(() => {
      const card: HTMLElement | null = document.querySelector(`[data-manuscript-id="${options.manuscriptId}"]`) ||
        document.querySelector(`[data-id="${options.manuscriptId}"]`);
      if (card) {
        card.scrollIntoView({ behavior: 'smooth', block: 'center' });
        card.classList.add('highlight-pulse');
        navScope.setTimeout(() => card.classList.remove('highlight-pulse'), 2500);
      }
    }, 300);
  }
}
