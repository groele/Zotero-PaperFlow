const { test } = require('node:test');
const assert = require('node:assert/strict');
const { webcrypto } = require('node:crypto');
const { win32: path } = require('node:path');
const { buildSync } = require('esbuild');

const source = buildSync({
  define: { __buildVersion__: JSON.stringify(require('../package.json').version) },
  stdin: { resolveDir: process.cwd(), contents: [
    "export * from './src/backup/service.ts';",
    "export * from './src/backup/privacy.ts';",
    "export * from './src/host/database-storage.ts';"
  ].join('\n') }, bundle: true, write: false, format: 'cjs', platform: 'node',
}).outputFiles[0].text;

function setup() {
  const disk = new Map(), prefs = new Map();
  const file = 'D:\\Library\\researchflow-data.json';
  const draft = file + '.conflict-56-draft.json';
  const prior = 'D:\\Library\\researchflow-pre-import-backup.json';
  disk.set(file, JSON.stringify({
    schemaVersion: 7, revision: 2, manuscripts: [{ id: 'm', title: 'original' }],
    submissions: [{ id: 's', manuscriptId:'m', nested: { accessToken:'private' } }],
    settings: { syncProviders:{ password:'private' }, theme:'dark' }
  }));
  disk.set(draft, 'conflict-draft');
  disk.set(prior, 'undo-import');
  const z = {
    isWin: true, DataDirectory: {dir:'D:\\Library'}, Profile: {dir:'C:\\Profiles\\Main'},
    getMainWindow: () => ({crypto:webcrypto, Uint8Array, TextEncoder}),
    Prefs: {get: k => prefs.get(k), set: (k,v) => prefs.set(k,v)}
  };
  const io = {
    exists: async p => p === 'D:\\' || disk.has(p),
    getChildren: async p => [...disk.keys()].filter(q => path.dirname(q) === p && q !== p),
    getFile: async p => ({path:p, target:p, fileSize:0, isSymlink:()=>false}),
    stat: async p => {
      assert.ok(disk.has(p),p);
      return {type:disk.get(p) === null ? 'directory' : 'regular',size:Buffer.byteLength(disk.get(p) || '')};
    },
    makeDirectory: async (p,opt) => {
      if (!opt.ignoreExisting) assert.ok(!disk.has(p));
      while (p !== path.dirname(p) && !disk.has(p)) { disk.set(p,null); p=path.dirname(p); }
    },
    writeUTF8: async (p,s,opt) => {
      if (opt.mode === 'create') assert.ok(!disk.has(p));
      if (p === file) assert.ok(opt.tmpPath && opt.flush);
      disk.set(p,s);
    },
    readUTF8: async p => disk.get(p),
    remove: async p => { assert.deepEqual(await io.getChildren(p),[]); disk.delete(p); },
    move: async (p,q,opt) => {
      if (opt.noOverwrite) assert.ok(!disk.has(q));
      for (const f of [...disk.keys()]) if (f === p || f.startsWith(p+'\\')) {
        disk.set(q+f.slice(p.length),disk.get(f));
        disk.delete(f);
      }
    }
  };
  const env = { Zotero:z, IOUtils:io, PathUtils:{
    join:path.join, parent:path.dirname, filename:path.basename, normalize:path.normalize
  }};
  const mod = {};
  Function('module','Zotero','IOUtils',source)(mod,z,io);
  const db = {
    ...mod.exports.hostDatabaseStorageMethods, version: require('../package.json').version,
    getBackupFilePath:()=>prior, getDataFilePath:()=>file,
    getSyncedSettingsFromPrefs:s=>s, notifyDataChanged(){this.notified=true;},
    _databaseHistory:new Map(), _cachedData:JSON.parse(disk.get(file))
  };
  const api = mod.exports.localBackups(db,env);
  const payload = id => [...disk.keys()].find(k=>k.endsWith(id+'\\researchflow-data.json'));
  const change = (title) => {
    const data=JSON.parse(disk.get(file));
    data.manuscripts[0].title=title;
    data.revision++;
    disk.set(file,JSON.stringify(data));
  };
  return { disk, file, draft, prior, payload, z, io, db, api, prefs, change, portable:mod.exports.portableDatabase,parse:mod.exports.parseArchive };
}

test('independent snapshot defaults, credentials exclusion, retention and profile isolation',async()=>{
  const {api,z,disk,payload,prefs,change}=setup();
  assert.deepEqual(api.settings(),{auto:true,hours:24,keep:11,root:''});
  assert.equal(await api.directory(),'D:\\Zotero Flow\\PaperFlow');
  await api.save();
  const [id]=await api.list();
  assert.equal((await api.verify(id)).count,1);
  assert.doesNotMatch(disk.get(payload(id)),/private|settings|accessToken|syncProviders|deviceId/);
  await api.configure({...api.settings(),keep:2});
  for (const title of ['a','b','c','d']) {
    prefs.delete('extensions.researchflow.backup.last');
    change(title);
    await api.save(true);
  }
  assert.equal((await api.list()).length,3);
  assert.ok((await api.list()).includes(id));
  prefs.delete('extensions.researchflow.backup.last');
  await api.save(true);
  assert.equal((await api.list()).length,3);
  z.Profile.dir='C:\\Profiles\\Other';
  assert.deepEqual(await api.list(),[]);
  await assert.rejects(api.verify(id));
});

test('verified recovery keeps local settings, prior import and conflicts; creates safety copy',async()=>{
  const {api,file,disk,db,draft,prior,change}=setup();
  await api.save();
  change('newer');
  const receipt=await api.verify((await api.list())[0]);
  assert.equal(await api.restore(receipt,()=>false),false);
  assert.equal(await api.restore(receipt,()=>true),true);
  const result=JSON.parse(disk.get(file));
  assert.equal(result.manuscripts[0].title,'original');
  assert.equal(result.settings.theme,'dark');
  assert.equal(result.revision,4);
  assert.equal(disk.get(prior),'undo-import');
  assert.equal(disk.get(draft),'conflict-draft');
  assert.equal(db.notified,true);
  assert.equal((await api.list()).length,2);
  await assert.rejects(api.restore(receipt,()=>true));
});

test('abort if database or source changes after verification, including during pre-restore backup',async()=>{
  const {api,file,disk,io,payload,change}=setup();
  await api.save();
  const [id]=await api.list();
  const stale=await api.verify(id);
  change('updated');
  await assert.rejects(api.restore(stale,()=>true));
  const current=await api.verify(id);
  const write=io.writeUTF8;
  io.writeUTF8=async(p,...args)=>{
    if (p.includes('.before-restore-')) change('concurrent');
    return write(p,...args);
  };
  await assert.rejects(api.restore(current,()=>true));
  assert.equal(JSON.parse(disk.get(file)).manuscripts[0].title,'concurrent');
  const verified=await api.verify(id);
  disk.set(payload(id),disk.get(payload(id)).replace('original','tampered'));
  await assert.rejects(api.verify(id));
  await assert.rejects(api.restore(verified,()=>true));
  assert.equal(JSON.parse(disk.get(file)).manuscripts[0].title,'concurrent');
});

test('damaged current JSON is preserved byte-for-byte on recovery; newer schemas block replacement', async()=>{
  const {api,file,disk}=setup();
  await api.save();
  const [id]=await api.list();
  disk.set(file,'{"schemaVersion":99,"manuscripts":[]}');
  await assert.rejects(api.verify(id));
  disk.set(file,'{broken');
  await assert.rejects(api.save());
  const receipt=await api.verify(id);
  assert.equal(receipt.damaged,true);
  await api.restore(receipt,()=>true);
  assert.ok([...disk.entries()].some(([p,v])=>p.includes('.before-restore-')&&v==='{broken'));
  assert.equal(JSON.parse(disk.get(file)).manuscripts[0].title,'original');
});

test('reject nested plugin folders, invalid policy, timestamps and credential-bearing payloads',async()=>{
  const {api,disk,payload,parse,db}=setup();
  for (const key of ['JournalFlow','PaperFlow','AtlasFlow','TaskFlow','BridgeFlow','MetaFlow','RefFlow']) {
    await assert.rejects(api.configure({...api.settings(),root:'D:\\Zotero Flow\\'+key}));
  }
  for (const opts of [{hours:0},{hours:169},{keep:1},{keep:101}]) {
    await assert.rejects(api.configure({...api.settings(),...opts}));
  }
  await api.configure({...api.settings(),auto:false});
  await api.save(true);
  assert.deepEqual(await api.list(),[]);
  await api.save();
  const [id]=await api.list();
  const body=JSON.parse(disk.get(payload(id)));
  body.manuscripts[0].password='bad';
  assert.throws(()=>parse(JSON.stringify(body),v=>db.validateDatabase(v)));
  const meta=[...disk.keys()].find(k=>k.endsWith('\\manifest.json'));
  disk.set(meta,JSON.stringify({...JSON.parse(disk.get(meta)),createdAt:'2020-01-01T00:00:00.000Z'}));
  await assert.rejects(api.verify(id));
});

test('failed safety write prevents recovery and leaves the existing file intact',async()=>{
  const {api,io,disk,file,change}=setup();
  await api.save();
  change('preserve');
  const receipt=await api.verify((await api.list())[0]);
  io.writeUTF8=async()=>{throw Error('disk full');};
  await assert.rejects(api.restore(receipt,()=>true));
  assert.equal(JSON.parse(disk.get(file)).manuscripts[0].title,'preserve');
  await api.stop();
  await assert.rejects(api.save());
});


test('portable exports strip authentication and URL credentials but retain submission data',()=>{
  const {portable}=setup();
  const source={settings:{syncProviders:{metadata:{config:{url:'https://me:private@example.com/dir?key=private',
    user:'private',pat:'private',pass:'private',password:'private',token:'private',apiKey:'private'}}}},
    manuscripts:[{id:'m',title:'sample'}],_github_sha:'private'};
  const safe=portable(source);
  assert.equal(safe.settings.syncProviders.metadata.config.url,'https://example.com/dir');
  assert.equal(safe.manuscripts[0].title,'sample');
  assert.ok(!JSON.stringify(safe).includes('private'));
  assert.equal(source.settings.syncProviders.metadata.config.pass,'private');
});

test('failed read-back of a staged file never replaces the active database',async()=>{
  const {api,io,disk,file,change}=setup();
  await api.save();
  change('keep');
  const receipt=await api.verify((await api.list())[0]);
  const read=io.readUTF8;
  io.readUTF8=async p=>p.startsWith(file+'.restore-')?'broken':read(p);
  await assert.rejects(api.restore(receipt,()=>true));
  assert.equal(JSON.parse(disk.get(file)).manuscripts[0].title,'keep');
  assert.ok(![...disk.keys()].some(k=>k.startsWith(file+'.restore-')));
});
