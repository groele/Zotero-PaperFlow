import { privateKey } from './privacy.js';
import { ADDON_ID, PREF_PREFIX } from '../config.js';
import { backupPaths, ensure } from './location.js';
import { createBackup } from './snapshots.js';

const fileName = 'researchflow-data.json';
const collections = ['researchAreas', 'projects', 'researchRecords', 'manuscripts', 'submissions', 'tasks'];
const forbidden = (k: string) => privateKey.test(k) || /^(settings|syncProviders)$/i.test(k);
const own = (record: object, fields: string[]) =>
  Object.keys(record).length === fields.length && fields.every(field => Object.hasOwn(record, field));

export interface Policy { auto: boolean; root: string; hours: number; keep: number }
export interface Receipt { root: string; id: string; disk: string; payload: string; count: number; damaged: boolean }
type Environment = { Zotero: any; IOUtils: any; PathUtils: any };

function validatePolicy(p: Policy) {
  ensure(typeof p.auto === 'boolean' && typeof p.root === 'string' && p.root === p.root.trim());
  ensure(Number.isInteger(p.hours) && p.hours >= 1 && p.hours <= 168);
  ensure(Number.isInteger(p.keep) && p.keep >= 2 && p.keep <= 100);
}

// Explicitly omit settings, credentials, device identity and transient UI state.
export function archiveData(database: any): string {
  const data: Record<string, unknown> = { schemaVersion: Number(database.schemaVersion ?? 7) };
  for (const key of collections) data[key] = database[key] ?? [];
  data.deletedEntities = Object.fromEntries(collections.map(k => [k, database.deletedEntities?.[k] ?? []]));
  return JSON.stringify(data, (k, v) => forbidden(k) ? undefined : v);
}

export function parseArchive(raw: string, validate: (value: any) => void) {
  const data = JSON.parse(raw, (key, value) => {
    ensure(!forbidden(key));
    return value;
  });
  ensure(own(data, ['schemaVersion', ...collections, 'deletedEntities']));
  ensure(Number.isSafeInteger(data.schemaVersion) && own(data.deletedEntities, collections));
  validate(data);
  return data;
}

export function localBackups(db: any, host: Environment) {
  const { Zotero: z, IOUtils: io, PathUtils: paths } = host;
  const options = {
    host, addonId: ADDON_ID, plugin: 'PaperFlow', version: db.version,
    sources: () => [db.getDataFilePath(), db.getBackupFilePath()]
  };
  const core = createBackup(options);
  const { digest, nonce, direct, resolve } = backupPaths(options);
  const key = (k: string) => PREF_PREFIX + 'backup.' + k;
  const get = (k: string) => z.Prefs.get(key(k), true);
  const set = (k: string, v: string) => z.Prefs.set(key(k), v, true);
  const validate = (data: any) => db.validateDatabase(data);
  function settings(): Policy {
    const cfg = JSON.parse(get('policy') || '{}');
    const policy = { root: cfg.root ?? '', hours: cfg.hours ?? 24, keep: cfg.keep ?? 11,
      auto: z.Prefs.get(PREF_PREFIX + 'autoBackupOnSave', true) ?? true };
    validatePolicy(policy);
    return policy;
  }
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let busy: Promise<unknown> | undefined;
  async function run<T>(job: () => Promise<T>) {
    ensure(!busy && !stopped);
    try { const work = job(); busy = work; return await work; }
    finally { busy = undefined; }
  }
  async function configure(value: Policy) {
    return run(async () => {
      validatePolicy(value);
      const { auto, root, hours, keep } = value;
      const changed = root !== settings().root;
      if (changed) await core.validateRoot(root);
      ensure(!stopped);
      if (changed) set('last', '');
      set('policy', JSON.stringify({root, hours, keep}));
      z.Prefs.set(PREF_PREFIX + 'autoBackupOnSave', auto, true);
    });
  }

  async function readCurrent() {
    const file = db.getDataFilePath();
    ensure((await direct(file, 'regular')).size <= 128 * 1024 * 1024);
    const raw = await io.readUTF8(file);
    const disk = (await digest(raw)).sha256;
    let data;
    try { data = JSON.parse(raw); }
    catch { return {raw, disk, data: null}; }
    // A newer schema is not a corruption case. Refuse to overwrite it.
    validate(data);
    return {raw, disk, data};
  }
  async function save(auto = false) {
    return run(async () => {
      const p = settings();
      const time = Date.now();
      const last = Number(get('last'));
      if (auto && (!p.auto || (time >= last && time - last < p.hours * 3600000))) return;
      const { data } = await db.enqueueDatabaseOperation(readCurrent);
      ensure(data && !stopped);
      const payload = archiveData(data);
      parseArchive(payload, validate);
      await core.save(p.root, { [fileName]: payload }, auto ? 'auto' : 'manual', p.keep);
      set('last', String(time));
      set('status', 'saved');
    });
  }
  async function verify(id: string): Promise<Receipt> {
    return run(async () => {
      const root = await resolve(settings().root);
      const raw = (await core.read(root, id))[fileName];
      const data = parseArchive(raw, validate);
      const current = await db.enqueueDatabaseOperation(readCurrent);
      return {root, id, payload: (await digest(raw)).sha256, disk: current.disk, damaged: !current.data,
        count: data.manuscripts.length};
    });
  }

  async function restore(receipt: Receipt, confirm: () => boolean) {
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
        // Preserve the existing import undo slot and all conflict drafts.
        const path = db.getBackupFilePath() + '.before-restore-' + nonce();
        await io.writeUTF8(path, before.raw, {mode: 'create', flush: true});
        ensure(await io.readUTF8(path) === before.raw);
        if (before.data) {
          await core.save(root, { [fileName]: archiveData(before.data) }, 'pre-restore', p.keep);
        }
        const next = { ...before.data, ...incoming };
        next.settings = db.getSyncedSettingsFromPrefs(before.data?.settings ?? {});
        // Reset the revision lineage. Old windows must conflict rather than
        // applying edits based on an obsolete snapshot.
        const rev = Math.max(Number(db._cachedData?.revision) || 0, Number(before.data?.revision) || 0);
        ensure(Number.isSafeInteger(rev) && rev >= 0 && rev < Number.MAX_SAFE_INTEGER);
        next.revision = rev + 1;
        next.lastUpdated = Date.now();
        next.updatedAt = new Date(next.lastUpdated).toISOString();
        validate(next);
        ensure(root === await resolve(settings().root));
        const file = db.getDataFilePath();
        const serialized = JSON.stringify(next, null, 2);
        // Only a fully written, read-back verified temporary file may replace the live one.
        const stage = file + '.restore-' + nonce();
        await io.writeUTF8(stage, serialized, { mode: 'create', flush: true });
        try {
          ensure(await io.readUTF8(stage) === serialized);
          ensure((await readCurrent()).disk === before.disk && !stopped);
          await io.move(stage, file, { noOverwrite: false });
        } catch (error) {
          await io.remove(stage, { ignoreAbsent: true }).catch(() => {});
          throw error;
        }
        db._cachedData = null;
        db._databaseHistory?.clear();
        db._recoveryTokens?.clear();
        ensure(await io.readUTF8(file) === serialized);
        db._cachedData = db.cloneDatabase(next);
        db.rememberDatabaseSnapshot(next);
        db.notifyDataChanged();
        set('status', 'restored');
        set('last', '');
        return true;
      });
    });
  }

  async function tick() {
    try { if (!stopped && !busy) await save(true); }
    catch { if (!stopped) { try { set('status', 'failed'); } catch { z.logError?.('PaperFlow backup unavailable'); } } }
    finally { if (!stopped) timer = setTimeout(() => void tick(), 15 * 60000); }
  }

  return {
    settings, configure, verify, restore, save,
    status: () => get('status'),
    async directory() { return core.directory(await resolve(settings().root)); },
    list: () => core.list(settings().root),
    async reveal() { await z.launchFile(core.directory(await core.validateRoot(settings().root))); },
    start() { if (!stopped && !timer) timer = setTimeout(() => void tick(), 15000); },
    async stop() { stopped = true; clearTimeout(timer); await busy?.catch(() => {}); }
  };
}
export type BackupService = ReturnType<typeof localBackups>;
