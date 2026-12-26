import type { BackupService, Receipt } from '../../backup/service.js';
import type { LifecycleScope } from '../ui-utils/lifecycle.js';

const prefix = 'researchflow-local-';
export function mountBackups(win: Window, api: BackupService | undefined, scope: LifecycleScope) {
  const doc = win.document;
  const control = (key: string) => doc.getElementById('rf-local-' + key) as HTMLInputElement;
  const history = doc.getElementById('rf-local-history') as HTMLSelectElement;
  const status = control('archive-status');
  if (!api || !history || !status) return;
  let receipt: Receipt | null = null;
  let busy = false;
  let rerender = false;
  const report = (message: string) => {
    if (scope.aborted) return;
    status.dataset.tone = ['failed', 'range'].includes(message) ? 'error' : 'ok';
    status.setAttribute('data-l10n-id', prefix + message);
  };
  function update() {
    if (scope.aborted) return;
    for (const key of ['choose','default','reveal','auto','hours','keep','backup','verify','apply','history','refresh']) {
      control(key).disabled = busy || (!control('auto').checked && ['hours', 'keep'].includes(key)) ||
        (!history.value && ['history', 'apply', 'verify'].includes(key)) ||
        (key === 'apply' && receipt?.id !== history.value);
    }
  }
  async function refresh(message?: string) {
    receipt = null;
    rerender = false;
    const p = api!.settings();
    control('auto').checked = p.auto;
    control('hours').value = String(p.hours);
    control('keep').value = String(p.keep);
    const selected = history.value;
    history.replaceChildren();
    control('destination').textContent = '';
    const directory = await api!.directory();
    if (scope.aborted) return;
    control('destination').textContent = directory;
    const ids = await api!.list();
    if (scope.aborted) return;
    for (const id of ids.length ? ids : ['']) {
      const opt = doc.createElementNS('http://www.w3.org/1999/xhtml', 'option') as HTMLOptionElement;
      opt.value = id;
      if (!id) opt.setAttribute('data-l10n-id', prefix + 'empty');
      else {
        const utc = id.slice(0,16).replace(/^(\d{4})(\d\d)(\d\d)T(\d\d)(\d\d)(\d\d)Z$/, '$1-$2-$3T$4:$5:$6Z');
        opt.textContent = new Date(utc).toLocaleString() + ' · ' + id.slice(-6);
      }
      history.append(opt);
    }
    if (ids.includes(selected) && message !== 'saved') history.value = selected;
    const last = api!.status();
    report(message || (last === 'failed' ? 'failed' : ids.length ? 'ready' : 'empty'));
  }
  async function run(action: () => Promise<void>) {
    if (busy || scope.aborted) return;
    busy = true;
    update();
    try { await action(); }
    catch {
      receipt = null;
      if (!scope.aborted) {
        try {
          const p = api!.settings();
          control('auto').checked = p.auto;
          control('hours').value = String(p.hours);
          control('keep').value = String(p.keep);
        } catch { /* A malformed policy must not silently switch the destination. */ }
        report('failed');
      }
    } finally {
      busy = false;
      if (rerender && !scope.aborted) { rerender = false; void run(() => refresh()); }
      else update();
    }
  }
  function bind(key: string, action: () => Promise<void>, event = 'click') {
    scope.on(control(key), event, () => { if (!control(key).disabled) void run(action); });
  }
  scope.on(history, 'change', () => { receipt = null; report('ready'); update(); });
  for (const key of ['auto', 'hours', 'keep']) bind(key, async () => {
    const p = api.settings();
    if (key !== 'auto' && (!control(key).validity.valid || !Number.isInteger(control(key).valueAsNumber))) {
      await refresh('range');
      return;
    }
    await api.configure({ ...p, auto: control('auto').checked,
      hours: control('hours').valueAsNumber, keep: control('keep').valueAsNumber });
    await refresh();
  }, 'change');
  bind('choose', async () => {
    const host = win as any;
    const picker = host.Cc['@mozilla.org/filepicker;1'].createInstance(host.Ci.nsIFilePicker);
    picker.init(host.browsingContext || host, control('choose').textContent, picker.modeGetFolder);
    const code = await new Promise<number>(resolve => picker.open(resolve));
    if (scope.aborted || code !== picker.returnOK || !picker.file?.path) return;
    await api.configure({ ...api.settings(), root: picker.file.path });
    await refresh();
  });
  bind('default', async () => { await api.configure({ ...api.settings(), root: '' }); await refresh(); });
  bind('reveal', async () => { await api.reveal(); });
  bind('refresh', () => refresh());
  bind('backup', async () => { await api.save(); await refresh('saved'); });
  bind('verify', async () => {
    receipt = null;
    const verified = await api.verify(history.value);
    if (scope.aborted || verified.id !== history.value || rerender) return;
    receipt = verified;
    report(verified.damaged ? 'damaged' : 'verified');
  });
  bind('apply', async () => {
    const selected = receipt;
    if (!selected || selected.id !== history.value) return;
    const label = prefix + 'confirm';
    const prompt = await (doc as any).l10n.formatValue(label, { count: selected.count });
    if (!prompt || prompt === label || scope.aborted || rerender || selected !== receipt) return;
    const done = await api.restore(selected, () => !scope.aborted && !rerender && selected === receipt &&
      win.confirm(prompt + '\n\n' + history.selectedOptions[0]?.textContent));
    if (done) await refresh('restored');
  });
  const sync = () => {
    if (busy) { rerender = true; return; }
    void run(() => refresh());
  };
  sync();
  return sync;
}
