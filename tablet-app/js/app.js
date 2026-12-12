// 앱 시작점: 로그인 상태 확인, 라우팅, 상단 바(동기화 상태)
import { api, deviceName } from './api.js';
import { openStore, startAuto, onChange, store, sync, wipeLocal } from './store.js';
import { $, esc, toast, initTooltips, modal } from './ui.js';
import { views } from './views/index.js';
import { LOCAL_ONLY } from './config.js';

const LOCAL_USER = { id: 'local', username: '' };
export const BACKUP_KEY = 'ncs-last-backup';
export const daysSinceBackup = () => { const t = Number(localStorage.getItem(BACKUP_KEY) || 0); return t ? Math.floor((Date.now() - t) / 86400000) : null; };

const app = $('#app');
let cleanup = null;
let routeToken = 0;

export const nav = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };

function header(title = '', back = '') {
  return `<header class="topbar">
    ${back ? `<a class="tb-back" href="${back}" aria-label="뒤로">‹</a>` : '<a class="tb-logo" href="#/">NCS·PSAT <b>학습</b></a>'}
    <div class="tb-title">${esc(title)}</div>
    <div class="tb-right">
      <button class="sync-dot" id="syncDot" title="동기화 상태"></button>
      <a class="tb-ico" href="#/settings" aria-label="설정">⚙</a>
    </div>
  </header>`;
}
export function updateSyncDot() {
  const el = $('#syncDot'); if (!el) return;
  if (LOCAL_ONLY) {
    const d = daysSinceBackup();
    const stale = d == null ? store.recs.size > 0 : d >= 7;
    el.className = `sync-dot ${stale ? 'off' : 'ok'}`;
    el.innerHTML = `<i></i><span>${stale ? '백업 필요' : '태블릿 저장'}</span>`;
    el.title = `기록은 이 태블릿에만 저장됩니다.${d == null ? ' 아직 백업한 적이 없습니다.' : ` 마지막 백업 ${d}일 전.`}`;
    el.onclick = () => { location.hash = '#/settings'; };
    return;
  }
  const s = store.status;
  const map = { ok: ['ok', '동기화됨'], syncing: ['busy', '동기화 중…'], offline: ['off', '오프라인 (기기에 임시 저장 중)'], error: ['err', `동기화 오류: ${s.error}`], idle: ['busy', '준비 중'] };
  const [cls, label] = map[s.state] || map.idle;
  el.className = `sync-dot ${cls}`;
  el.innerHTML = `<i></i><span>${s.pending ? `미전송 ${s.pending}` : cls === 'ok' ? '동기화됨' : cls === 'off' ? '오프라인' : cls === 'err' ? '오류' : '동기화'}</span>`;
  el.title = `${label}${s.lastSync ? ` · 마지막 동기화 ${new Date(s.lastSync).toLocaleTimeString('ko-KR')}` : ''}`;
}

async function render() {
  const token = ++routeToken;
  if (cleanup) { try { cleanup(); } catch (e) { console.error(e); } cleanup = null; }
  const hash = location.hash.replace(/^#/, '') || '/';
  const parts = hash.split('/').filter(Boolean);
  const name = parts[0] || 'home';
  const authPages = ['login', 'signup', 'reset'];
  if (LOCAL_ONLY && authPages.includes(name)) { location.hash = '#/'; return; }
  if (!store.user && !authPages.includes(name)) { location.hash = '#/login'; return; }
  if (store.user && authPages.includes(name)) { location.hash = '#/'; return; }
  const view = views[name] || views.home;
  window.scrollTo(0, 0);
  try {
    const res = await view({ app, params: parts.slice(1), header, nav });
    if (token !== routeToken) { if (typeof res === 'function') res(); return; }
    cleanup = typeof res === 'function' ? res : null;
  } catch (e) {
    console.error(e);
    app.innerHTML = `${header('오류', '#/')}<main class="page"><div class="card"><h3>화면을 표시하는 중 오류가 발생했습니다.</h3><p class="muted">${esc(e.message)}</p><a class="btn primary" href="#/">홈으로</a></div></main>`;
  }
  updateSyncDot();
}

export async function enterAs(user) {
  localStorage.setItem('ncs-last-user', JSON.stringify(user));
  await openStore(user);
  startAuto();
}

export async function logout() {
  const u = store.user;
  try { if (store.status.pending) await sync(); } catch { /* 오프라인 */ }
  if (store.status.pending && !(await (await import('./ui.js')).confirmBox(`아직 서버로 전송되지 않은 기록 ${store.status.pending}건이 있습니다. 로그아웃하면 이 기기에 남은 미전송 기록이 삭제됩니다. 계속할까요?`, { ok: '로그아웃', danger: true }))) return;
  try { await api('/api/logout', {}); } catch { /* 무시 */ }
  localStorage.removeItem('ncs-last-user');
  if (u) await wipeLocal(u.id); // 공용 기기에서 다른 사람이 기록을 보지 못하도록 로컬 데이터 삭제
  location.hash = '#/login';
  render();
}

async function boot() {
  initTooltips();
  let user = null;
  if (LOCAL_ONLY) {
    user = LOCAL_USER;
    // 브라우저가 저장 공간 부족 시 기록을 지우지 않도록 영구 저장 요청
    try { await navigator.storage?.persist?.(); } catch { /* 지원 안 함 */ }
  } else try {
    const me = await api('/api/me');
    user = { id: me.user.id, username: me.user.username };
  } catch (e) {
    if (e.offline) {
      // 오프라인: 이 기기에 마지막으로 로그인했던 계정으로 로컬 데이터 사용
      try { user = JSON.parse(localStorage.getItem('ncs-last-user') || 'null'); } catch { user = null; }
      if (user) toast('오프라인 상태입니다. 기록은 기기에 저장되고 연결되면 동기화됩니다.');
    } else {
      localStorage.removeItem('ncs-last-user');
    }
  }
  if (user) {
    if (LOCAL_ONLY) { await openStore(user); startAuto(); } else await enterAs(user);
  }
  onChange((ev) => {
    if (ev.type === 'status') updateSyncDot();
    if (ev.type === 'unauthorized') { toast('로그인이 만료되었습니다. 다시 로그인하세요.', 'err'); logout(); }
    if (ev.type === 'remote' && window.__rerenderOnRemote) window.__rerenderOnRemote();
  });
  window.addEventListener('hashchange', render);
  render();
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}

export { render, deviceName, modal };
boot();
