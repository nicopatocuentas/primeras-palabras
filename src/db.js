// Todo se guarda SOLO en este dispositivo (IndexedDB). Nada se sube a internet.
const NAME = 'primeras-palabras';
let _db;

function open() {
  if (_db) return _db;
  _db = new Promise((resolve, reject) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('kv');
      d.createObjectStore('blobs');
      d.createObjectStore('log', { keyPath: 'id', autoIncrement: true });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
  return _db;
}

function run(store, mode, fn) {
  return open().then(db => new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const rq = fn(t.objectStore(store));
    t.oncomplete = () => resolve(rq ? rq.result : undefined);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  }));
}

export const kvGet = k => run('kv', 'readonly', s => s.get(k));
export const kvSet = (k, v) => run('kv', 'readwrite', s => s.put(v, k));

export const blobPut = (key, value) => run('blobs', 'readwrite', s => s.put(value, key));
export const blobGet = key => run('blobs', 'readonly', s => s.get(key));
export const blobDel = key => run('blobs', 'readwrite', s => s.delete(key));
export const blobKeys = (prefix = '') => run('blobs', 'readonly', s =>
  s.getAllKeys(IDBKeyRange.bound(prefix, prefix + '\uffff')));

export const logAdd = e => run('log', 'readwrite', s => s.add(e));
export const logAll = () => run('log', 'readonly', s => s.getAll());
export const logDel = id => run('log', 'readwrite', s => s.delete(id));
export const logClear = () => run('log', 'readwrite', s => s.clear());

export async function wipeAll() {
  await run('kv', 'readwrite', s => s.clear());
  await run('blobs', 'readwrite', s => s.clear());
  await run('log', 'readwrite', s => s.clear());
}

export async function askPersistent() {
  try { if (navigator.storage && navigator.storage.persist) return await navigator.storage.persist(); } catch (e) { /* nada */ }
  return false;
}

export const DEFAULTS = {
  childName: '',
  petName: '',
  voices: [{ id: 'papa', name: 'Papá' }, { id: 'mama', name: 'Mamá' }],
  voiceMode: 'mix',   // 'mix' | id de voz
  sessionMin: 10,     // 0 = sin límite
  tips: true,
  focus: [],          // palabras de esta semana
  setupDone: false
};

let _settings;
export async function getSettings() {
  if (_settings) return _settings;
  const s = await kvGet('settings');
  _settings = { ...DEFAULTS, ...(s || {}) };
  return _settings;
}
export async function saveSettings(patch) {
  const cur = await getSettings();
  _settings = { ...cur, ...patch };
  await kvSet('settings', _settings);
  return _settings;
}
