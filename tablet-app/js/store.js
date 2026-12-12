// 계정별 로컬 저장소(IndexedDB) + 서버 동기화
// - 모든 변경은 먼저 로컬에 저장(오프라인에서도 동작)되고 "미전송" 표시 후 서버로 전송
// - 서버 변경분은 seq 커서로 받아오며, 로컬 미전송 변경과 종류별 규칙으로 병합
// - SSE 알림 + 주기적 동기화로 다른 기기의 변경을 자동 반영
import { api } from './api.js';
import { mergeData } from './merge.js';
import { LOCAL_ONLY } from './config.js';

const listeners = new Set();
export const store = {
  user: null,
  recs: new Map(), // "kind:id" -> {kind,id,data,updated,deleted,dirty}
  byKind: new Map(),
  cursor: 0,
  status: { state: 'idle', lastSync: 0, pending: 0, error: '' },
  db: null,
  streamId: Math.random().toString(36).slice(2),
};

export const onChange = (fn) => { listeners.add(fn); return () => listeners.delete(fn); };
function emit(what) { for (const fn of listeners) { try { fn(what); } catch (e) { console.error(e); } } }

function idbOpen(name) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('rec', { keyPath: 'k' });
      db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function idbAll(db, storeName) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly'); const req = tx.objectStore(storeName).getAll();
    req.onsuccess = () => resolve(req.result); req.onerror = () => reject(req.error);
  });
}
function idbGet(db, storeName, key) {
  return new Promise((resolve) => {
    const tx = db.transaction(storeName, 'readonly'); const req = tx.objectStore(storeName).get(key);
    req.onsuccess = () => resolve(req.result); req.onerror = () => resolve(undefined);
  });
}
let writeQueue = new Map();
let writeTimer = null;
function persist(rec) {
  writeQueue.set(rec.k, rec);
  if (!writeTimer) writeTimer = setTimeout(flushWrites, 150);
}
function flushWrites() {
  writeTimer = null;
  if (!store.db || !writeQueue.size) return;
  const items = [...writeQueue.values()]; writeQueue = new Map();
  const tx = store.db.transaction(['rec', 'meta'], 'readwrite');
  const os = tx.objectStore('rec');
  for (const r of items) os.put(r);
  tx.objectStore('meta').put(store.cursor, 'cursor');
}
function setMeta(key, val) {
  if (!store.db) return;
  const tx = store.db.transaction('meta', 'readwrite'); tx.objectStore('meta').put(val, key);
}

function index(rec) {
  store.recs.set(rec.k, rec);
  if (!store.byKind.has(rec.kind)) store.byKind.set(rec.kind, new Map());
  const m = store.byKind.get(rec.kind);
  if (rec.deleted) m.delete(rec.id); else m.set(rec.id, rec);
}

export async function openStore(user) {
  store.user = user;
  store.recs = new Map(); store.byKind = new Map();
  store.db = await idbOpen(`ncs-study-${user.id}`);
  for (const r of await idbAll(store.db, 'rec')) index(r);
  store.cursor = (await idbGet(store.db, 'meta', 'cursor')) || 0;
  updatePending();
  emit({ type: 'load' });
}

export function closeStore() {
  stopAuto();
  if (store.db) store.db.close();
  store.db = null; store.user = null; store.recs = new Map(); store.byKind = new Map();
}

export async function wipeLocal(userId) {
  closeStore();
  await new Promise((resolve) => { const req = indexedDB.deleteDatabase(`ncs-study-${userId}`); req.onsuccess = req.onerror = req.onblocked = () => resolve(); });
}

// ---------- 조회 ----------
export const get = (kind, id) => { const r = store.recs.get(`${kind}:${id}`); return r && !r.deleted ? r.data : null; };
export const list = (kind) => [...(store.byKind.get(kind)?.values() || [])].map((r) => r.data);
export const entries = (kind) => [...(store.byKind.get(kind)?.values() || [])];

// ---------- 변경 ----------
let lastStamp = 0;
const stamp = () => { const t = Math.max(Date.now(), lastStamp + 1); lastStamp = t; return t; };

export function put(kind, id, data, { silent = false } = {}) {
  const k = `${kind}:${id}`;
  const prev = store.recs.get(k);
  const updated = Math.max(stamp(), (prev?.updated || 0) + 1);
  const merged = prev && !prev.deleted ? mergeData(kind, prev.data, data, prev.updated, updated) : data;
  const rec = { k, kind, id, data: merged, updated, deleted: false, dirty: !LOCAL_ONLY };
  index(rec); persist(rec); updatePending();
  if (!silent) emit({ type: 'put', kind, id });
  scheduleSync();
  return merged;
}
export function remove(kind, id) {
  const k = `${kind}:${id}`;
  const prev = store.recs.get(k);
  const rec = { k, kind, id, data: null, updated: Math.max(stamp(), (prev?.updated || 0) + 1), deleted: true, dirty: !LOCAL_ONLY };
  index(rec); persist(rec); updatePending();
  emit({ type: 'remove', kind, id });
  scheduleSync();
}

function updatePending() {
  let n = 0; for (const r of store.recs.values()) if (r.dirty) n++;
  if (store.status.pending !== n) { store.status.pending = n; emit({ type: 'status' }); }
}
function setStatus(state, extra = {}) {
  Object.assign(store.status, { state }, extra);
  emit({ type: 'status' });
}

// ---------- 동기화 ----------
let syncing = null;
let again = false;
export function sync() {
  if (!store.user || !store.db) return Promise.resolve();
  if (LOCAL_ONLY) { flushWrites(); return Promise.resolve(); }
  if (syncing) { again = true; return syncing; }
  syncing = (async () => {
    try {
      if (!navigator.onLine) { setStatus('offline'); return; }
      setStatus('syncing');
      let more = true; let guard = 0;
      while (more && guard++ < 50) {
        const dirty = [...store.recs.values()].filter((r) => r.dirty).slice(0, 300);
        const sent = new Map(dirty.map((r) => [r.k, r.updated]));
        const res = await api('/api/sync', {
          since: store.cursor, streamId: store.streamId,
          changes: dirty.map((r) => ({ kind: r.kind, id: r.id, data: r.data, updated: r.updated, deleted: r.deleted })),
        });
        let changed = false;
        for (const key of res.accepted) {
          const r = store.recs.get(key);
          if (r && r.dirty && r.updated === sent.get(key)) { r.dirty = false; persist(r); }
        }
        for (const c of res.changes) {
          const k = `${c.kind}:${c.id}`;
          const local = store.recs.get(k);
          let rec;
          if (local && local.dirty && local.updated > c.updated) {
            // 아직 보내지 않은 로컬 변경이 더 최신 → 합쳐서 다음 동기화 때 전송
            const data = c.deleted ? local.data : local.deleted ? null : mergeData(c.kind, c.data, local.data, c.updated, local.updated);
            rec = { ...local, data, deleted: local.deleted && !c.deleted ? true : local.deleted };
          } else {
            rec = { k, kind: c.kind, id: c.id, data: c.data, updated: c.updated, deleted: c.deleted, dirty: false };
          }
          index(rec); persist(rec); changed = true;
        }
        store.cursor = res.cursor;
        setMeta('cursor', store.cursor);
        updatePending();
        if (changed) emit({ type: 'remote' });
        more = res.more || (guard < 5 && [...store.recs.values()].some((r) => r.dirty));
      }
      setStatus('ok', { lastSync: Date.now(), error: '' });
    } catch (e) {
      if (e.status === 401) { emit({ type: 'unauthorized' }); setStatus('error', { error: '로그인이 만료되었습니다.' }); }
      else setStatus(e.offline ? 'offline' : 'error', { error: e.message });
    } finally {
      syncing = null;
      if (again) { again = false; setTimeout(sync, 300); }
    }
  })();
  return syncing;
}

let debounce = null;
function scheduleSync() {
  if (LOCAL_ONLY) return;
  clearTimeout(debounce);
  debounce = setTimeout(sync, 1500);
}

let timer = null, es = null;
// 앱이 백그라운드로 가면 바로 기기에 기록 (태블릿은 앱을 예고 없이 종료하는 경우가 많음)
function onVisible() { if (document.visibilityState === 'visible') sync(); else flushWrites(); }
function onOnline() { sync(); connectStream(); }
function connectStream() {
  if (es || !store.user || typeof EventSource === 'undefined') return;
  es = new EventSource(`/api/events?sid=${store.streamId}`);
  es.addEventListener('changed', () => sync());
  es.addEventListener('hello', () => sync());
  es.onerror = () => { if (es && es.readyState === 2) { es = null; setTimeout(connectStream, 10000); } };
}
export function startAuto() {
  stopAuto();
  if (LOCAL_ONLY) {
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('pagehide', flushWrites);
    setStatus('local');
    return;
  }
  timer = setInterval(() => { if (document.visibilityState === 'visible') sync(); }, 20000);
  document.addEventListener('visibilitychange', onVisible);
  window.addEventListener('online', onOnline);
  window.addEventListener('offline', () => setStatus('offline'));
  window.addEventListener('pagehide', flushWrites);
  connectStream();
  sync();
}
function stopAuto() {
  clearInterval(timer); timer = null;
  document.removeEventListener('visibilitychange', onVisible);
  window.removeEventListener('online', onOnline);
  if (es) { es.close(); es = null; }
}

export function exportData() {
  const out = {};
  const records = [];
  for (const r of store.recs.values()) {
    if (r.deleted) continue;
    (out[r.kind] ||= []).push(r.data);
    records.push({ kind: r.kind, id: r.id, updated: r.updated, data: r.data });
  }
  // records: 복원용(종류·ID·시각 포함), data: 사람이 읽기 쉬운 종류별 목록
  return { app: 'ncs-psat-study', version: 2, exportedAt: new Date().toISOString(), user: store.user?.username, records, data: out };
}

const KINDS = new Set(['attempt', 'set', 'note', 'fav', 'leveltest', 'settings', 'customq', 'studylog', 'saved']);
// 백업 파일 복원: 기존 기록은 지우지 않고 합친다(같은 기록이면 종류별 병합 규칙 적용)
export function importData(json) {
  if (!json || json.app !== 'ncs-psat-study' || !Array.isArray(json.records)) throw new Error('이 앱의 백업 파일이 아닙니다.');
  let added = 0, mergedN = 0;
  for (const r of json.records) {
    if (!r || !KINDS.has(r.kind) || typeof r.id !== 'string' || r.data == null) continue;
    const k = `${r.kind}:${r.id}`;
    const prev = store.recs.get(k);
    const updated = Number(r.updated) || stamp();
    let data = r.data;
    let up = updated;
    if (prev && !prev.deleted) { data = mergeData(r.kind, prev.data, r.data, prev.updated, updated); up = Math.max(prev.updated, updated); mergedN++; } else added++;
    const rec = { k, kind: r.kind, id: r.id, data, updated: up, deleted: false, dirty: !LOCAL_ONLY };
    index(rec); persist(rec);
  }
  flushWrites(); updatePending();
  emit({ type: 'remote' });
  scheduleSync();
  return { added, merged: mergedN };
}

// 모든 기록 삭제 (태블릿 전용 모드의 초기화)
export async function wipeAll() {
  const u = store.user;
  await wipeLocal(u.id);
  await openStore(u);
  startAuto();
}
