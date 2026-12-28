import { DEFAULT_VERSION } from '../../config.js';
/**
 * Zotero PaperFlow - Workspace Navigation, Modal Lifecycle & Toast Celebrations
 */
import { createLifecycleScope, type LifecycleScope } from '../ui-utils/lifecycle.js';
import { showGlobalToast, showAcceptanceCelebration } from './toast-and-celebration.js';

export { showGlobalToast, showAcceptanceCelebration };

export const RF_OPTIONS_RENDER_VERSION = DEFAULT_VERSION;
export const UI_THEME_OPTIONS = new Set(['system', 'light', 'dark']);

let modalScope: LifecycleScope | null = null;
let workspaceNavScope: LifecycleScope | null = null;

export function getModalLifecycleScope(): LifecycleScope {
  if (!modalScope || modalScope.aborted) {
    modalScope = createLifecycleScope();
    const created = modalScope;
    registerModalCleanup(() => created.abort('modal-closed'));
  }
  return modalScope;
}

export function getModalAbortSignal() {
  return getModalLifecycleScope().signal;
}

const g: any = typeof globalThis !== 'undefined' ? globalThis : window;
if (!('db' in g)) g.db = null;
if (!('currentLanguage' in g)) g.currentLanguage = 'zh';
if (!('selectedProjectId' in g)) g.selectedProjectId = null;
if (!('selectedSubmissionId' in g)) g.selectedSubmissionId = null;
if (!('currentDashboardFilter' in g)) g.currentDashboardFilter = 'all';
if (!('isPipelineExpanded' in g)) g.isPipelineExpanded = false;
if (!('showEmptyKanbanColumns' in g)) g.showEmptyKanbanColumns = true;
if (!('submissionAutoSaveCleanup' in g)) g.submissionAutoSaveCleanup = null;
if (!('pendingSubmissionSaves' in g)) g.pendingSubmissionSaves = 0;
if (!('acceptanceCelebrationCleanup' in g)) g.acceptanceCelebrationCleanup = null;
if (!('previousModalFocus' in g)) g.previousModalFocus = null;
if (!('currentModalCleanup' in g)) g.currentModalCleanup = null;
g.RF_OPTIONS_RENDER_VERSION = RF_OPTIONS_RENDER_VERSION;
g.UI_THEME_OPTIONS = UI_THEME_OPTIONS;
g.getModalLifecycleScope = getModalLifecycleScope;
g.getModalAbortSignal = getModalAbortSignal;

declare var db: any;
declare var selectedSubmissionId: string | null;
declare var submissionAutoSaveCleanup: (() => void) | null;
declare var acceptanceCelebrationCleanup: (() => void) | null;
declare var previousModalFocus: any;
declare var currentModalCleanup: (() => void) | null;
declare function t(key: string): string;
declare function tf(key: string, vars?: any): string;
declare function escapeHTML(value: any): string;
declare function renderDashboard(): void;
declare function renderKanban(): void;
declare function renderSubmissions(opts?: any): void;
declare function renderSubmissionDetails(sub: any): void;
declare function renderSettings(): Promise<void>;

let pendingView: string | undefined;
let loadPhase: 'loading' | 'ready' | 'failed' = 'ready';

export function setWorkspacePhase(phase: typeof loadPhase): void {
  loadPhase = phase;
  const status = document.getElementById('workspace-load-status');
  if (status) {
    status.hidden = phase === 'ready';
    status.setAttribute('role', phase === 'failed' ? 'alert' : 'status');
    status.textContent = status.hidden ? '' : t(phase === 'failed' ? 'workspaceLoadFailed' : 'workspaceLoading');
  }
  document.querySelectorAll<HTMLElement>('.content-view').forEach(view => { view.inert = phase !== 'ready'; });
}

export function resumeWorkspaceNavigation(defaultView: string): void {
  const selected = pendingView || defaultView;
  pendingView = undefined;
  // The initialization pass renders all active views after applying the language.
  if (selected) selectView(selected);
  setWorkspacePhase('ready');
}

function selectView(viewId: string): void {
  document.querySelectorAll('.nav-item').forEach(nav => {
    nav.classList.toggle('active', nav.getAttribute('data-view') === viewId);
  });
  document.querySelectorAll('.content-view').forEach(view => {
    view.classList.toggle('active', view.id === viewId);
  });
}

export function activateWorkspaceView(viewId: string): void {
  const g = typeof window !== 'undefined' ? (window as any) : (globalThis as any);
  if (g.submissionAutoSaveCleanup && g.canLeaveSubmissionEditor?.() === false) return;
  if (viewId !== 'view-submissions') {
    try { g?.submissionAutoSaveCleanup?.(); } catch (_) {}
  }
  selectView(viewId);
  if (!g.db || loadPhase !== 'ready') {
    pendingView = viewId;
    return;
  }

  const dirtyViews = window.RFUI?.getDirtyViewsSet?.();
  dirtyViews?.delete(viewId);
  try {
    if (viewId === 'view-dashboard' && typeof renderDashboard === 'function') renderDashboard();
    else if (viewId === 'view-manuscripts' && typeof renderKanban === 'function') renderKanban();
    else if (viewId === 'view-submissions' && typeof renderSubmissions === 'function') renderSubmissions();
    else if (viewId === 'view-settings' && typeof renderSettings === 'function') renderSettings();
  } catch (err) {
    console.error('[PaperFlow] View render error:', err);
  }
}

export function getModalFocusableElements(): HTMLElement[] {
  const modal = document.getElementById('modal-overlay');
  const modalContent = document.getElementById('modal-body');
  if (!modal || !modal.classList.contains('active') || !modalContent) return [];
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])'
  ].join(', ');
  return Array.from(modalContent.querySelectorAll(selector)).filter((el: any) => (
    el instanceof HTMLElement && !el.hidden && el.offsetParent !== null
  )) as HTMLElement[];
}

export function openModal(htmlContent: string): void {
  const modal = document.getElementById('modal-overlay');
  const modalContent = document.getElementById('modal-body');
  if (!modal || !modalContent) return;
  modalScope?.abort('open-modal');
  modalScope = null;
  if (typeof currentModalCleanup === 'function') {
    const cleanup = currentModalCleanup;
    currentModalCleanup = null;
    cleanup();
  }
  const activeScope = createLifecycleScope();
  modalScope = activeScope;
  previousModalFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  window.RFUI.setHTML(modalContent, htmlContent);
  modal.inert = false;
  modal.classList.add('active');
  modal.setAttribute('aria-hidden', 'false');
  activeScope.on(document.getElementById('btn-close-modal'), 'click', closeModal);
  activeScope.setTimeout(() => {
    const firstFocusable = getModalFocusableElements()[0] || modalContent;
    firstFocusable?.focus?.({ preventScroll: true });
  }, 0);
}

export function registerModalCleanup(fn: () => void): void {
  const prev = currentModalCleanup;
  currentModalCleanup = () => {
    try { if (typeof prev === 'function') prev(); } catch (_) {}
    try { if (typeof fn === 'function') fn(); } catch (_) {}
  };
}

export function closeModal(): void {
  const modal = document.getElementById('modal-overlay');
  const modalContent = document.getElementById('modal-body');
  const activeScope = modalScope;
  modalScope = null;
  activeScope?.abort('close-modal');
  if (typeof currentModalCleanup === 'function') {
    const cleanup = currentModalCleanup;
    currentModalCleanup = null;
    cleanup();
  }
  if (!modal || !modalContent) return;
  modal.classList.remove('active');
  modal.inert = true;
  modal.setAttribute('aria-hidden', 'true');
  window.RFUI.setHTML(modalContent, '');
  if (previousModalFocus && typeof previousModalFocus.focus === 'function' && previousModalFocus.isConnected) {
    previousModalFocus.focus({ preventScroll: true });
  }
  previousModalFocus = null;
}

export function bindModalAndNavListeners(): void {
  workspaceNavScope?.abort('rebind');
  const navScope = createLifecycleScope();
  workspaceNavScope = navScope;
  if (typeof window !== 'undefined') {
    navScope.on(window, 'unload', () => {
      modalScope?.abort('unload');
      try { g?.acceptanceCelebrationCleanup?.(); } catch (_) {}
      try { g?.submissionAutoSaveCleanup?.(); } catch (_) {}
      navScope.abort('unload');
    }, { once: true });
  }

  const bindNav = () => {
    const navItems = document.querySelectorAll?.('.nav-item') || [];
    navItems.forEach((item: any) => {
      if (item && !item.dataset.navBound) {
        item.dataset.navBound = 'true';
        navScope.on(item, 'click', (e: Event) => {
          e.preventDefault();
          const targetId = item.getAttribute('data-view');
          if (targetId) activateWorkspaceView(targetId);
        });
      }
    });
  };

  bindNav();
  if (typeof document !== 'undefined' && document.readyState === 'loading') {
    navScope.on(document, 'DOMContentLoaded', bindNav, { once: true });
  }

  const modal = document.getElementById('modal-overlay');
  if (typeof modal?.addEventListener === 'function' && !modal.dataset.modalBound) {
    modal.dataset.modalBound = 'true';
    navScope.on(modal, 'click', (e: any) => {
      if (e.target === modal) closeModal();
    });
  }

  if (typeof document?.addEventListener === 'function' && !(document as any)._pfKeydownBound) {
    (document as any)._pfKeydownBound = true;
    navScope.on(document, 'keydown', (event: KeyboardEvent) => {
    const modalEl = document.getElementById('modal-overlay');
    if (!modalEl || !modalEl.classList.contains('active')) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      closeModal();
      return;
    }
    if (event.key !== 'Tab') return;
    const focusables = getModalFocusableElements();
    if (focusables.length === 0) {
      event.preventDefault();
      document.getElementById('modal-body')?.focus?.({ preventScroll: true });
      return;
    }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || !modalEl.contains(document.activeElement))) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
    });
  }
}
