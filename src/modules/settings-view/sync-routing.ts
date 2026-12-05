/**
 * Zotero PaperFlow - Multi-Cloud Sync Routing, Credentials & Interface Settings
 */
import { createLifecycleScope } from '../ui-utils/lifecycle.js';

declare var db: any;
declare var currentLanguage: string;
declare function t(key: string): string;
declare function setText(selector: string, value: any): void;
declare function showGlobalToast(message: string, type?: string): void;
declare function normalizeThemePreference(value: any): string;
declare function applyThemePreference(value: any): string;
declare function applyLanguage(): void;
declare function renderDashboard(): void;
declare function renderKanban(): void;
declare function renderSubmissions(): void;
declare function refreshConflictDrafts(): Promise<void>;

export function getDeviceSyncSecretsFromInputs(): any {
  const webdavPass = (
    (document.getElementById('webdav-password') || document.getElementById('webdav-pass')) as HTMLInputElement | null
  )?.value ?? '';
  const webdavUser = (
    (document.getElementById('webdav-username') || document.getElementById('webdav-user')) as HTMLInputElement | null
  )?.value.trim() ?? '';
  const githubPat = (
    (document.getElementById('github-token') || document.getElementById('github-pat')) as HTMLInputElement | null
  )?.value.trim() ?? '';
  return {
    webdav: { username: webdavUser, password: webdavPass, user: webdavUser, pass: webdavPass },
    github: { token: githubPat, pat: githubPat }
  };
}

export async function renderSettings(): Promise<void> {
  if (!db.settings) db.settings = { syncProviders: {} };
  if (!db.settings.profile) db.settings.profile = {};
  if (!db.settings.syncProviders) db.settings.syncProviders = {};
  const sp = db.settings.syncProviders;
  const secrets = window.storage?.getDeviceSyncSecrets
    ? await window.storage.getDeviceSyncSecrets()
    : { webdav: {}, github: {} };

  const langSelect = (document.getElementById('ui-language') || document.getElementById('settings-language')) as HTMLSelectElement | null;
  if (langSelect) {
    langSelect.value = currentLanguage;
  }
  const themeSelect = (document.getElementById('ui-theme') || document.getElementById('settings-theme')) as HTMLSelectElement | null;
  if (themeSelect) {
    themeSelect.value = normalizeThemePreference(db.settings.profile.theme);
  }

  if (sp.metadata) {
    const routeDb = document.getElementById('route-db') as HTMLSelectElement | null;
    const autoSync = (document.getElementById('auto-cloud-sync') || document.getElementById('settings-auto-sync')) as HTMLInputElement | null;
    if (routeDb) routeDb.value = sp.metadata.provider || 'local';
    if (autoSync) autoSync.checked = sp.metadata.autoSync !== false;
  }

  const webdavConfig = sp.metadata?.provider === 'webdav' ? sp.metadata.config : sp.webdavConfig;
  if (webdavConfig || secrets.webdav?.username || secrets.webdav?.user) {
    const urlInput = document.getElementById('webdav-url') as HTMLInputElement | null;
    const userInput = (document.getElementById('webdav-username') || document.getElementById('webdav-user')) as HTMLInputElement | null;
    if (urlInput && webdavConfig?.url) urlInput.value = webdavConfig.url || '';
    if (userInput) userInput.value = secrets.webdav?.username || secrets.webdav?.user || webdavConfig?.username || webdavConfig?.user || '';
  }
  const webdavPassInput = (document.getElementById('webdav-password') || document.getElementById('webdav-pass')) as HTMLInputElement | null;
  if (webdavPassInput) {
    webdavPassInput.value = secrets.webdav?.password || secrets.webdav?.pass || webdavConfig?.password || webdavConfig?.pass || '';
  }

  const githubConfig = sp.metadata?.provider === 'github' ? sp.metadata.config : sp.githubConfig;
  if (githubConfig) {
    const repoInput = document.getElementById('github-repo') as HTMLInputElement | null;
    const branchInput = document.getElementById('github-branch') as HTMLInputElement | null;
    if (repoInput) repoInput.value = githubConfig.repo || '';
    if (branchInput) branchInput.value = githubConfig.branch || 'main';
  }
  const githubPatInput = (document.getElementById('github-token') || document.getElementById('github-pat')) as HTMLInputElement | null;
  if (githubPatInput) {
    githubPatInput.value = secrets.github?.token || secrets.github?.pat || githubConfig?.token || githubConfig?.pat || '';
  }

  updateSyncRouteNotice();
  if (typeof refreshConflictDrafts === 'function') {
    await refreshConflictDrafts();
  }
}

export function updateSyncRouteNotice(): void {
  const provider = (document.getElementById('route-db') as HTMLSelectElement | null)?.value || db?.settings?.syncProviders?.metadata?.provider || 'local';
  const summaryKey = provider === 'webdav'
    ? 'webdavSyncSummary'
    : (provider === 'github' ? 'githubSyncSummary' : 'localSyncSummary');
  setText('#sync-route-summary', t(summaryKey));
  const forceSyncBtn = (document.getElementById('btn-sync-cloud-now') || document.getElementById('btn-force-sync')) as HTMLButtonElement | null;
  if (forceSyncBtn) {
    forceSyncBtn.disabled = provider === 'local';
  }
  const autoSyncToggle = (document.getElementById('auto-cloud-sync') || document.getElementById('settings-auto-sync')) as HTMLInputElement | null;
  if (autoSyncToggle) {
    autoSyncToggle.disabled = provider === 'local';
  }
  const helpSelector = document.getElementById('auto-cloud-sync-help') ? '#auto-cloud-sync-help' : '#settings-auto-sync-help';
  setText(helpSelector, t(provider === 'local' ? 'autoCloudSyncLocalHelp' : 'autoCloudSyncHelp'));
  const localCard = document.getElementById('settings-local-card');
  const webdavCard = document.getElementById('settings-webdav-card');
  const githubCard = document.getElementById('settings-github-card');
  if (localCard) localCard.hidden = provider !== 'local';
  if (webdavCard) webdavCard.hidden = provider !== 'webdav';
  if (githubCard) githubCard.hidden = provider !== 'github';
}

export async function saveSettingsFromInputs({ showToast = true } = {}): Promise<void> {
  const routeDb = (document.getElementById('route-db') as HTMLSelectElement | null)?.value || 'local';
  const autoSync = ((document.getElementById('auto-cloud-sync') || document.getElementById('settings-auto-sync')) as HTMLInputElement | null)?.checked !== false;
  const languageVal = ((document.getElementById('ui-language') || document.getElementById('settings-language')) as HTMLSelectElement | null)?.value;
  const language = languageVal === 'en' ? 'en' : (languageVal === 'zh' ? 'zh' : (currentLanguage === 'en' ? 'en' : 'zh'));
  const theme = normalizeThemePreference(((document.getElementById('ui-theme') || document.getElementById('settings-theme')) as HTMLSelectElement | null)?.value);

  const webdavConfig = {
    url: (document.getElementById('webdav-url') as HTMLInputElement | null)?.value.trim() || '',
    user: ((document.getElementById('webdav-username') || document.getElementById('webdav-user')) as HTMLInputElement | null)?.value.trim() || ''
  };

  const githubConfig = {
    repo: (document.getElementById('github-repo') as HTMLInputElement | null)?.value.trim() || '',
    branch: (document.getElementById('github-branch') as HTMLInputElement | null)?.value.trim() || 'main'
  };

  if (!db.settings) db.settings = {};
  if (!db.settings.profile) db.settings.profile = {};
  db.settings.profile.language = language;
  db.settings.profile.theme = theme;
  currentLanguage = language;
  applyThemePreference(theme);
  db.settings.syncProviders = {
    webdavConfig,
    githubConfig,
    metadata: {
      provider: routeDb,
      autoSync,
      config: routeDb === 'webdav' ? webdavConfig : (routeDb === 'github' ? githubConfig : {})
    }
  };

  if (window.storage?.saveDeviceSyncSecrets) {
    await window.storage.saveDeviceSyncSecrets(getDeviceSyncSecretsFromInputs());
  }
  await window.storage.saveAll(db);
  applyLanguage();
  const activeView = document.querySelector('.content-view.active')?.id || 'view-dashboard';
  const dirtyViews = window.RFUI?.getDirtyViewsSet?.();
  ['view-dashboard', 'view-manuscripts', 'view-submissions'].forEach((vid) => {
    if (vid !== activeView) dirtyViews?.add(vid);
  });
  if (activeView === 'view-dashboard') renderDashboard();
  else if (activeView === 'view-manuscripts') renderKanban();
  else if (activeView === 'view-submissions') renderSubmissions();
  if (showToast) {
    showGlobalToast(
      currentLanguage === 'zh'
        ? '多云同步配置已保存，将在下次数据写入或手动同步时生效。'
        : 'Cloud sync configuration saved.',
      'success'
    );
  }
}

let routingScope = createLifecycleScope();
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('unload', () => routingScope.abort(), { once: true });
}

export function bindSettingsRoutingListeners(): void {
  routingScope.abort();
  routingScope = createLifecycleScope();

  routingScope.on(document.getElementById('route-db'), 'change', () => {
    updateSyncRouteNotice();
  });

  routingScope.on(document.getElementById('auto-cloud-sync') || document.getElementById('settings-auto-sync'), 'change', async () => {
    await saveSettingsFromInputs({ showToast: false });
  });

  routingScope.on(document.getElementById('btn-save-settings') || document.getElementById('btn-save-mappings'), 'click', async () => {
    await saveSettingsFromInputs({ showToast: true });
  });

  routingScope.on(document.getElementById('btn-test-webdav'), 'click', async () => {
    const url = (document.getElementById('webdav-url') as HTMLInputElement | null)?.value.trim() || '';
    const user = ((document.getElementById('webdav-username') || document.getElementById('webdav-user')) as HTMLInputElement | null)?.value.trim() || '';
    const pass = ((document.getElementById('webdav-password') || document.getElementById('webdav-pass')) as HTMLInputElement | null)?.value.trim() || '';
    const statusEl = document.getElementById('webdav-status');

    if (!url || !user || !pass) {
      const msg = currentLanguage === 'zh' ? '请填写完整的 WebDAV 服务器地址、用户名与应用密码。' : 'Please fill in all WebDAV fields.';
      if (statusEl) { statusEl.textContent = `❌ ${msg}`; statusEl.style.color = 'hsl(var(--status-danger))'; }
      showGlobalToast(msg, 'warning');
      return;
    }

    if (statusEl) {
      statusEl.textContent = currentLanguage === 'zh' ? '⏳ 正在测试 WebDAV 连接...' : '⏳ Testing connection to WebDAV...';
      statusEl.style.color = 'hsl(var(--text-secondary))';
    }

    const res = await window.storage.testWebDAV({ url, user, pass });
    if (res.success) {
      const msg = currentLanguage === 'zh' ? 'WebDAV 连接测试成功！' : 'Connected successfully!';
      if (statusEl) { statusEl.textContent = `✅ ${msg}`; statusEl.style.color = 'hsl(var(--status-success))'; }
      await saveSettingsFromInputs({ showToast: false });
      showGlobalToast(msg, 'success');
    } else {
      const msg = currentLanguage === 'zh' ? `连接失败: ${res.message}` : `Failed: ${res.message}`;
      if (statusEl) { statusEl.textContent = `❌ ${msg}`; statusEl.style.color = 'hsl(var(--status-danger))'; }
      showGlobalToast(msg, 'error');
    }
  });

  routingScope.on(document.getElementById('btn-test-github'), 'click', async () => {
    const pat = ((document.getElementById('github-token') || document.getElementById('github-pat')) as HTMLInputElement | null)?.value.trim() || '';
    const repo = (document.getElementById('github-repo') as HTMLInputElement | null)?.value.trim() || '';
    const branch = (document.getElementById('github-branch') as HTMLInputElement | null)?.value.trim() || 'main';
    const statusEl = document.getElementById('github-status');

    if (!pat || !repo) {
      const msg = currentLanguage === 'zh' ? '请填写 GitHub PAT 与仓库名称 (owner/repo)。' : 'Please provide PAT and Repo.';
      if (statusEl) { statusEl.textContent = `❌ ${msg}`; statusEl.style.color = 'hsl(var(--status-danger))'; }
      showGlobalToast(msg, 'warning');
      return;
    }

    if (statusEl) {
      statusEl.textContent = currentLanguage === 'zh' ? '⏳ 正在验证 GitHub 仓库权限...' : '⏳ Verifying GitHub repository...';
      statusEl.style.color = 'hsl(var(--text-secondary))';
    }

    const res = await window.storage.testGitHub({ pat, repo, branch });
    if (res.success) {
      const msg = currentLanguage === 'zh' ? `仓库 "${res.repoName}" 验证成功！` : `Repository "${res.repoName}" Verified!`;
      if (statusEl) { statusEl.textContent = `✅ ${msg}`; statusEl.style.color = 'hsl(var(--status-success))'; }
      await saveSettingsFromInputs({ showToast: false });
      showGlobalToast(msg, 'success');
    } else {
      const msg = currentLanguage === 'zh' ? `验证失败: ${res.message}` : `Failed: ${res.message}`;
      if (statusEl) { statusEl.textContent = `❌ ${msg}`; statusEl.style.color = 'hsl(var(--status-danger))'; }
      showGlobalToast(msg, 'error');
    }
  });
}
