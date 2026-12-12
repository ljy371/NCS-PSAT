// 화면 공통 유틸
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function stars(n) { return `<span class="stars" aria-label="난이도 ${n}">${'★'.repeat(n)}<span class="off">${'★'.repeat(5 - n)}</span></span>`; }
export function dur(ms, { short = false } = {}) {
  const s = Math.round(ms / 1000);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  if (h) return `${h}시간 ${m}분`;
  if (!m) return `${r}초`;
  return short || !r ? `${m}분${r && short ? ` ${r}초` : ''}` : `${m}분 ${r}초`;
}
export const secDur = (sec) => dur(sec * 1000);
export function signedDur(ms) { const sign = ms > 0 ? '+' : ms < 0 ? '−' : '±'; return `${sign}${dur(Math.abs(ms))}`; }
export const clock = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); const m = Math.floor(s / 60); return `${String(m).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
export const pct = (x, d = 0) => (x == null ? '—' : `${(x * 100).toFixed(d)}%`);
export const dateStr = (t) => { const d = new Date(t); return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, '0')}.${String(d.getDate()).padStart(2, '0')}`; };
export const dateTimeStr = (t) => { const d = new Date(t); return `${dateStr(t)} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
export const qno = (i) => String(i + 1).padStart(2, '0');

export function toast(msg, kind = '') {
  const el = document.createElement('div');
  el.className = `toast ${kind}`; el.textContent = msg;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 300); }, 2600);
}

export function modal(html, { onMount, wide = false } = {}) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'modal-wrap';
    wrap.innerHTML = `<div class="modal ${wide ? 'wide' : ''}" role="dialog" aria-modal="true">${html}</div>`;
    document.body.appendChild(wrap);
    const close = (v) => { wrap.remove(); resolve(v); };
    wrap.addEventListener('click', (e) => {
      if (e.target === wrap) close(null);
      const b = e.target.closest('[data-close]');
      if (b) close(b.dataset.close === 'true' ? true : b.dataset.close === 'false' ? false : b.dataset.close);
    });
    onMount?.(wrap.firstElementChild, close);
  });
}
export function confirmBox(msg, { ok = '확인', cancel = '취소', danger = false } = {}) {
  return modal(`<div class="modal-body"><p>${msg}</p></div><div class="modal-actions"><button class="btn ghost" data-close="false">${cancel}</button><button class="btn ${danger ? 'danger' : 'primary'}" data-close="true">${ok}</button></div>`);
}

// 차트/표 공용 툴팁: data-tip 속성을 가진 요소에 마우스를 올리거나 탭하면 표시
let tipEl = null;
export function initTooltips() {
  tipEl = document.createElement('div'); tipEl.className = 'tip'; document.body.appendChild(tipEl);
  const show = (e) => {
    const t = e.target.closest?.('[data-tip]');
    if (!t) { tipEl.style.opacity = 0; return; }
    tipEl.innerHTML = t.dataset.tip;
    const x = e.clientX ?? t.getBoundingClientRect().left, y = e.clientY ?? t.getBoundingClientRect().top;
    const w = tipEl.offsetWidth, hgt = tipEl.offsetHeight;
    tipEl.style.left = `${Math.min(window.innerWidth - w - 8, Math.max(8, x - w / 2))}px`;
    tipEl.style.top = `${Math.max(8, y - hgt - 14)}px`;
    tipEl.style.opacity = 1;
  };
  document.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') show(e); });
  document.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') show(e); });
  document.addEventListener('scroll', () => { tipEl.style.opacity = 0; }, true);
}

export function download(filename, text, type = 'application/json') {
  const blob = new Blob([text], { type });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
}
