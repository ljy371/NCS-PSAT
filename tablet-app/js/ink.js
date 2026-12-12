// 태블릿 필기: 펜/형광펜/지우개(획·부분)/실행취소·다시실행/전체지우기/확대·축소/화면이동
// - 스타일러스(pointerType 'pen')와 손가락(touch)을 구분: 펜이 감지되면 손가락은 화면 이동·확대에만 사용
// - 필기는 문제별로 계정에 자동 저장되며, 획 단위로 병합되어 여러 기기에서 동시에 써도 사라지지 않음
import { get, put, onChange } from './store.js';
import { esc } from './ui.js';

const PEN_COLORS = [['#111111', '검정'], ['#e03131', '빨강'], ['#1c7ed6', '파랑'], ['#2f9e44', '초록']];
const HL_COLORS = [['#ffe066', '노랑'], ['#8ce99a', '연두'], ['#74c0fc', '하늘'], ['#fcc2d7', '분홍'], ['#ffc078', '주황']];
const DEFAULTS = {
  tool: 'pen',
  pen: { color: '#111111', width: 2.5, opacity: 1 },
  hl: { color: '#ffe066', width: 18, opacity: 0.45 },
  eraser: { mode: 'stroke', width: 18 },
  finger: 'auto', // auto | draw | pan
};
const loadTools = () => { try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem('ink-tools') || '{}') }; } catch { return { ...DEFAULTS }; } };
const saveTools = (t) => localStorage.setItem('ink-tools', JSON.stringify(t));
const newId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);

const ICON = {
  pen: '<svg viewBox="0 0 24 24"><path d="M4 20l4-1 11-11-3-3L5 16l-1 4z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  hl: '<svg viewBox="0 0 24 24"><path d="M5 19h6M9 15l-2 2 2 2 2-2M9 15l7-7 3 3-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  eraser: '<svg viewBox="0 0 24 24"><path d="M4 16l8-8 6 6-5 5H8z M13 19h7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>',
  hand: '<svg viewBox="0 0 24 24"><path d="M8 12V6a1.5 1.5 0 013 0v5m0-6a1.5 1.5 0 013 0v6m0-5a1.5 1.5 0 013 0v7c0 4-2.5 6-6 6s-5-2-7-5l-1-2a1.4 1.4 0 012.3-1.5L8 14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  undo: '<svg viewBox="0 0 24 24"><path d="M9 7L4 12l5 5M4 12h11a5 5 0 010 10h-3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
  redo: '<svg viewBox="0 0 24 24"><path d="M15 7l5 5-5 5M20 12H9a5 5 0 000 10h3" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>',
};

export function createInk(container, { qid, title = '필기' }) {
  const tools = loadTools();
  let note = normalize(get('note', qid));
  const undoStack = [], redoStack = [];
  let view = { x: 0, y: 0, s: 1 };
  let penSeen = localStorage.getItem('ink-pen-seen') === '1';

  container.innerHTML = `
  <div class="ink">
    <div class="ink-bar" role="toolbar" aria-label="필기 도구">
      <div class="ink-group">
        <button class="ib" data-tool="pen" title="펜">${ICON.pen}<span>펜</span></button>
        <button class="ib" data-tool="hl" title="형광펜">${ICON.hl}<span>형광</span></button>
        <button class="ib" data-tool="eraser" title="지우개">${ICON.eraser}<span>지우개</span></button>
        <button class="ib" data-tool="hand" title="화면 이동">${ICON.hand}<span>이동</span></button>
      </div>
      <div class="ink-group">
        <button class="ib" data-act="undo" title="실행 취소">${ICON.undo}</button>
        <button class="ib" data-act="redo" title="다시 실행">${ICON.redo}</button>
        <button class="ib txt" data-act="zoomout" title="축소">−</button>
        <button class="ib txt zoomv" data-act="reset" title="원래 크기">100%</button>
        <button class="ib txt" data-act="zoomin" title="확대">+</button>
        <button class="ib txt danger" data-act="clear" title="전체 지우기">전체 지우기</button>
      </div>
    </div>
    <div class="ink-opts"></div>
    <div class="ink-stage"><canvas aria-label="${esc(title)} 캔버스"></canvas><div class="ink-hint"></div></div>
  </div>`;
  const root = container.firstElementChild;
  const canvas = root.querySelector('canvas');
  const stage = root.querySelector('.ink-stage');
  const ctx = canvas.getContext('2d');
  const opts = root.querySelector('.ink-opts');
  const hint = root.querySelector('.ink-hint');
  let dpr = 1;

  // ---------- 데이터 ----------
  function normalize(n) { return { qid, s: { ...(n?.s || {}) }, r: { ...(n?.r || {}) } }; }
  const strokes = () => Object.values(note.s).sort((a, b) => a.t - b.t);
  let saveTimer = null;
  function save() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => { put('note', qid, { qid, s: note.s, r: note.r, updatedAt: Date.now() }, { silent: true }); }, 500);
  }
  function applyOp(op) {
    for (const s of op.remove) { delete note.s[s.id]; note.r[s.id] = 1; }
    for (const s of op.add) { note.s[s.id] = s; }
    return { add: op.remove.map((s) => ({ ...s, id: newId() })), remove: op.add };
  }
  function commit(op) {
    if (!op.add.length && !op.remove.length) return;
    undoStack.push(applyOp(op)); redoStack.length = 0; save(); redraw(); updateBar();
  }
  function undo() { const op = undoStack.pop(); if (!op) return; redoStack.push(applyOp(op)); save(); redraw(); updateBar(); }
  function redo() { const op = redoStack.pop(); if (!op) return; undoStack.push(applyOp(op)); save(); redraw(); updateBar(); }

  // ---------- 그리기 ----------
  function resize() {
    const r = stage.getBoundingClientRect();
    dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(r.width * dpr)); canvas.height = Math.max(1, Math.round(r.height * dpr));
    canvas.style.width = `${r.width}px`; canvas.style.height = `${r.height}px`;
    redraw();
  }
  // 화면 테마: 다크 모드에서는 어두운 종이에 그리되, 저장된 획 색은 바꾸지 않고 표시할 때만 보정
  let theme = readTheme();
  function readTheme() {
    const cs = getComputedStyle(document.documentElement);
    return { dark: document.documentElement.dataset.theme === 'dark', paper: cs.getPropertyValue('--paper').trim() || '#fff', grid: cs.getPropertyValue('--paper-grid').trim() || '#eef0f3' };
  }
  const shown = (c) => (theme.dark && luminance(c) < 0.12 ? '#e7e9ec' : c);
  function grid() {
    const w = canvas.width / dpr, h = canvas.height / dpr; const gap = 32 * view.s;
    if (gap < 8) return;
    ctx.save(); ctx.strokeStyle = theme.grid; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = ((view.x % gap) + gap) % gap; x < w; x += gap) { ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, h); }
    for (let y = ((view.y % gap) + gap) % gap; y < h; y += gap) { ctx.moveTo(0, Math.round(y) + 0.5); ctx.lineTo(w, Math.round(y) + 0.5); }
    ctx.stroke(); ctx.restore();
  }
  function drawStroke(s) {
    const p = s.p; if (!p || p.length < 3) return;
    ctx.save();
    ctx.translate(view.x, view.y); ctx.scale(view.s, view.s);
    ctx.lineCap = s.k === 'hl' ? 'butt' : 'round'; ctx.lineJoin = 'round';
    const col = shown(s.c); const alpha = s.k === 'hl' && theme.dark ? Math.min(0.75, s.o * 1.25) : s.o;
    ctx.strokeStyle = col; ctx.fillStyle = col;
    if (s.k === 'hl' && !theme.dark) ctx.globalCompositeOperation = 'multiply';
    if (p.length === 3) { ctx.globalAlpha = alpha; ctx.beginPath(); ctx.arc(p[0], p[1], s.w / 2, 0, Math.PI * 2); ctx.fill(); ctx.restore(); return; }
    const pressure = s.k === 'pen' && s.o >= 0.99 && p.some((v, i) => i % 3 === 2 && v !== 0.5);
    ctx.globalAlpha = alpha;
    if (pressure) {
      for (let i = 3; i < p.length; i += 3) {
        ctx.beginPath(); ctx.lineWidth = s.w * (0.45 + p[i + 2] * 1.1);
        ctx.moveTo(p[i - 3], p[i - 2]); ctx.lineTo(p[i], p[i + 1]); ctx.stroke();
      }
    } else {
      ctx.lineWidth = s.w; ctx.beginPath(); ctx.moveTo(p[0], p[1]);
      for (let i = 3; i < p.length - 3; i += 3) { const mx = (p[i] + p[i + 3]) / 2, my = (p[i + 1] + p[i + 4]) / 2; ctx.quadraticCurveTo(p[i], p[i + 1], mx, my); }
      ctx.lineTo(p[p.length - 3], p[p.length - 2]); ctx.stroke();
    }
    ctx.restore();
  }
  function redraw() {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = theme.paper; ctx.fillRect(0, 0, canvas.width, canvas.height);
    grid();
    for (const s of strokes()) drawStroke(s);
    if (live) drawStroke(live);
    root.querySelector('.zoomv').textContent = `${Math.round(view.s * 100)}%`;
    hint.textContent = strokes().length || live ? '' : '여기에 풀이를 적어 보세요';
  }

  // ---------- 입력 ----------
  const pointers = new Map(); let live = null; let gesture = null; let erase = null;
  const toWorld = (e) => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left - view.x) / view.s, (e.clientY - r.top - view.y) / view.s]; };
  const fingerPans = () => tools.finger === 'pan' || (tools.finger === 'auto' && penSeen);
  // 펜 옆 버튼(S펜 사이드 버튼 등 = 보조 버튼), 펜 뒤쪽 지우개, 마우스 오른쪽 버튼을 누른 채 그으면 지우개로 동작
  const eraserButton = (e) => e.pointerType !== 'touch' && ((e.buttons & 2) !== 0 || (e.buttons & 32) !== 0 || e.button === 2 || e.button === 5);
  // 와콤 드라이버 등은 옆 버튼을 "누르는 순간 오른쪽 클릭 한 번"으로만 보내고, 긋는 동안 버튼 상태는 알려 주지 않는다.
  // 그래서 그런 신호가 오면 지금 긋는 획(또는 곧 시작할 획) 하나를 지우개로 처리하고, 펜을 떼면 원래 도구로 돌아온다.
  let armed = 0; let armTimer = null; let lastTempErase = 0;
  const showEraser = () => root.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === 'eraser'));
  function disarm() { armed = 0; clearTimeout(armTimer); if (!erase) updateBar(); }
  function arm() {
    if (erase && erase.temp && !erase.side) return; // 이미 버튼으로 지우는 중
    if (live) { // 긋는 도중 신호: 그리던 획을 버리고 그 펜으로 계속 지우기
      const p = live.p; const owner = live.owner; live = null;
      startErase(p[p.length - 3], p[p.length - 2], true, owner);
      for (let i = 0; i < p.length; i += 3) eraseAt(p[i], p[i + 1]);
      redraw(); return;
    }
    armed = Date.now(); showEraser();
    clearTimeout(armTimer); armTimer = setTimeout(disarm, 2500);
  }
  function startErase(x, y, temp, owner) {
    erase = { removed: new Map(), added: new Map(), last: [x, y], temp, owner, t0: Date.now(), dist: 0 };
    if (temp) showEraser();
    eraseAt(x, y);
  }

  function startGesture() {
    const pts = [...pointers.values()];
    if (pts.length === 1) gesture = { mode: 'pan', sx: pts[0].x, sy: pts[0].y, vx: view.x, vy: view.y };
    else if (pts.length >= 2) {
      const [a, b] = pts; const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const r = canvas.getBoundingClientRect();
      gesture = { mode: 'pinch', d0: dist, s0: view.s, mx: (a.x + b.x) / 2 - r.left, my: (a.y + b.y) / 2 - r.top, vx: view.x, vy: view.y };
    }
  }
  function onDown(e) {
    if (e.pointerType === 'pen' && !penSeen) { penSeen = true; localStorage.setItem('ink-pen-seen', '1'); renderOpts(); }
    try { canvas.setPointerCapture(e.pointerId); } catch { /* 이미 끝난 포인터 */ }
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, type: e.pointerType });
    const touchCount = [...pointers.values()].filter((p) => p.type === 'touch').length;
    const isGesture = tools.tool === 'hand' || e.button === 1 || (e.pointerType === 'touch' && (fingerPans() || touchCount >= 2));
    if (isGesture) {
      if (live && e.pointerType === 'touch') { live = null; } // 두 손가락이 되면 그리던 획 취소
      erase = null; startGesture(); e.preventDefault(); return;
    }
    if (gesture) return;
    const [x, y] = toWorld(e);
    const pr = e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5;
    if (eraserButton(e)) {
      if (live || (erase && erase.owner !== e.pointerId)) { arm(); e.preventDefault(); return; } // 다른 포인터로 들어온 버튼 신호
      startErase(x, y, true, e.pointerId); erase.side = (e.buttons & 2) !== 0 || e.button === 2;
    }
    else if (erase) return; // 지우는 중에 들어온 다른 포인터는 무시
    else if (armed) { armed = 0; clearTimeout(armTimer); startErase(x, y, true, e.pointerId); }
    else if (tools.tool === 'eraser') startErase(x, y, false, e.pointerId);
    else {
      if (live) return;
      const t = tools[tools.tool];
      live = { id: newId(), owner: e.pointerId, k: tools.tool, c: t.color, w: t.width, o: t.opacity, t: Date.now(), p: [round1(x), round1(y), round2(pr)] };
    }
    e.preventDefault();
  }
  function onMove(e) {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { ...pointers.get(e.pointerId), x: e.clientX, y: e.clientY });
    if (gesture) {
      const pts = [...pointers.values()];
      if (gesture.mode === 'pan' && pts.length === 1) { view.x = gesture.vx + pts[0].x - gesture.sx; view.y = gesture.vy + pts[0].y - gesture.sy; }
      else if (pts.length >= 2) {
        if (gesture.mode !== 'pinch') startGesture();
        const [a, b] = pts; const r = canvas.getBoundingClientRect();
        const s = clamp(gesture.s0 * Math.hypot(a.x - b.x, a.y - b.y) / gesture.d0, 0.5, 4);
        const mx = (a.x + b.x) / 2 - r.left, my = (a.y + b.y) / 2 - r.top;
        const wx = (gesture.mx - gesture.vx) / gesture.s0, wy = (gesture.my - gesture.vy) / gesture.s0;
        view.s = s; view.x = mx - wx * s; view.y = my - wy * s;
      }
      redraw(); return;
    }
    // 긋는 도중에 옆 버튼을 누르면 그리던 획을 버리고 지우개로 전환
    if (live && eraserButton(e)) arm();
    const own = (erase && erase.owner === e.pointerId) || (live && live.owner === e.pointerId);
    if (!own) return;
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    for (const ev of evs.length ? evs : [e]) {
      const [x, y] = toWorld(ev);
      if (erase) {
        // 빠르게 움직여도 지우개 경로 사이를 빠짐없이 지나가도록 보간
        const [lx, ly] = erase.last; const step = Math.max(1, tools.eraser.width / 3 / view.s);
        const n = Math.min(200, Math.ceil(Math.hypot(x - lx, y - ly) / step));
        for (let k = 1; k <= n; k++) eraseAt(lx + (x - lx) * k / n, ly + (y - ly) * k / n);
        erase.dist += Math.hypot(x - lx, y - ly) * view.s;
        erase.last = [x, y];
      }
      else if (live) {
        const p = live.p; const lx = p[p.length - 3], ly = p[p.length - 2];
        if (Math.hypot(x - lx, y - ly) * view.s < 0.8) continue;
        p.push(round1(x), round1(y), round2(ev.pointerType === 'pen' ? (ev.pressure || 0.5) : 0.5));
      }
    }
    redraw();
  }
  function onUp(e) {
    pointers.delete(e.pointerId);
    if (gesture) { if (!pointers.size) gesture = null; else startGesture(); return; }
    if (live && live.owner === e.pointerId) { const s = live; live = null; commit({ add: [s], remove: [] }); }
    if (erase && erase.owner === e.pointerId) {
      // 옆 버튼 신호가 "짧은 클릭"으로만 온 경우: 다음 획을 지우개로
      const tap = erase.side && Date.now() - erase.t0 < 350 && erase.dist < 6 && !erase.removed.size && !erase.added.size;
      if (tap) { erase = null; arm(); return; }
      if (erase.temp) lastTempErase = Date.now();
      const removedOrig = [...erase.removed.values()].filter((s) => !erase.added.has(s.id));
      const added = [...erase.added.values()].filter((s) => note.s[s.id]);
      // 미리 적용했던 변경을 되돌린 뒤 하나의 작업으로 커밋 (실행 취소 단위)
      for (const s of added) delete note.s[s.id];
      for (const s of removedOrig) { note.s[s.id] = s; delete note.r[s.id]; }
      erase = null;
      commit({ add: added, remove: removedOrig });
      updateBar(); // 옆 버튼으로 잠깐 지운 경우 원래 도구 표시로 복귀
    }
  }
  function eraseAt(x, y) {
    const rad = tools.eraser.width / 2 / view.s;
    const partial = tools.eraser.mode === 'partial';
    for (const s of Object.values(note.s)) {
      const p = s.p; const lim = rad + (partial ? 0 : s.w / 2); let hit = false;
      if (p.length === 3) hit = Math.hypot(p[0] - x, p[1] - y) <= lim;
      for (let i = 3; i < p.length && !hit; i += 3) if (segDist(x, y, p[i - 3], p[i - 2], p[i], p[i + 1]) <= lim) hit = true;
      if (!hit) continue;
      if (!erase.added.has(s.id)) erase.removed.set(s.id, s); else erase.added.delete(s.id);
      delete note.s[s.id];
      if (partial) {
        // 점 간격이 넓은 획도 정확히 잘리도록 촘촘하게 다시 표본화한 뒤 지우개 원 안의 점만 제거
        const q = resample(p, Math.max(1, rad / 3));
        let seg = [];
        const flush = () => { if (seg.length >= 6) { const ns = { ...s, id: newId(), p: seg, t: s.t }; note.s[ns.id] = ns; erase.added.set(ns.id, ns); } seg = []; };
        for (let i = 0; i < q.length; i += 3) {
          if (Math.hypot(q[i] - x, q[i + 1] - y) <= rad) flush(); else seg.push(q[i], q[i + 1], q[i + 2]);
        }
        flush();
      }
    }
  }
  function onWheel(e) {
    e.preventDefault();
    const r = canvas.getBoundingClientRect();
    if (e.ctrlKey || e.metaKey) zoomAt(view.s * (e.deltaY < 0 ? 1.1 : 1 / 1.1), e.clientX - r.left, e.clientY - r.top);
    else { view.x -= e.deltaX; view.y -= e.deltaY; redraw(); }
  }
  function zoomAt(s, mx, my) {
    s = clamp(s, 0.5, 4); const wx = (mx - view.x) / view.s, wy = (my - view.y) / view.s;
    view.s = s; view.x = mx - wx * s; view.y = my - wy * s; redraw();
  }

  // ---------- 도구 막대 ----------
  function renderOpts() {
    const t = tools.tool;
    if (t === 'hand') { opts.innerHTML = '<span class="muted">한 손가락(또는 마우스)으로 화면을 이동하고, 두 손가락으로 확대·축소합니다.</span>'; return; }
    if (t === 'eraser') {
      opts.innerHTML = `<div class="seg"><button data-emode="stroke" class="${tools.eraser.mode === 'stroke' ? 'on' : ''}">획 지우개</button><button data-emode="partial" class="${tools.eraser.mode === 'partial' ? 'on' : ''}">부분 지우개</button></div>
      <label class="rng">크기 <input type="range" min="6" max="60" step="1" data-k="ewidth" value="${tools.eraser.width}"></label>${fingerOpt()}`;
      return;
    }
    const conf = tools[t]; const colors = t === 'pen' ? PEN_COLORS : HL_COLORS;
    const custom = !colors.some(([c]) => c === conf.color);
    opts.innerHTML = `<div class="swatches">${colors.map(([c, n]) => `<button class="sw ${conf.color === c ? 'on' : ''}" style="--c:${c}" data-color="${c}" title="${n}" aria-label="${n}"></button>`).join('')}
      <label class="sw custom ${custom ? 'on' : ''}" title="사용자 지정 색상" style="--c:${conf.color}"><input type="color" value="${conf.color}" data-k="color" aria-label="사용자 지정 색상"></label></div>
      <label class="rng">굵기 <input type="range" min="${t === 'pen' ? 1 : 6}" max="${t === 'pen' ? 14 : 40}" step="0.5" data-k="width" value="${conf.width}"><b>${conf.width}</b></label>
      <label class="rng">투명도 <input type="range" min="0.1" max="1" step="0.05" data-k="opacity" value="${conf.opacity}"><b>${Math.round(conf.opacity * 100)}%</b></label>${fingerOpt()}`;
  }
  function fingerOpt() {
    const label = { auto: penSeen ? '자동(펜 감지됨: 손가락=이동)' : '자동(펜 감지 전: 손가락=필기)', draw: '손가락으로 필기', pan: '손가락은 이동만' }[tools.finger];
    return `<label class="rng finger">손가락 입력 <select data-k="finger"><option value="auto" ${tools.finger === 'auto' ? 'selected' : ''}>자동</option><option value="draw" ${tools.finger === 'draw' ? 'selected' : ''}>필기</option><option value="pan" ${tools.finger === 'pan' ? 'selected' : ''}>이동만</option></select><span class="muted">${label}</span></label>`;
  }
  function updateBar() {
    root.querySelectorAll('[data-tool]').forEach((b) => b.classList.toggle('on', b.dataset.tool === tools.tool));
    root.querySelector('[data-act="undo"]').disabled = !undoStack.length;
    root.querySelector('[data-act="redo"]').disabled = !redoStack.length;
  }
  root.querySelector('.ink-bar').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.tool) { tools.tool = b.dataset.tool; saveTools(tools); renderOpts(); updateBar(); return; }
    const a = b.dataset.act; const r = canvas.getBoundingClientRect();
    if (a === 'undo') undo(); else if (a === 'redo') redo();
    else if (a === 'zoomin') zoomAt(view.s * 1.25, r.width / 2, r.height / 2);
    else if (a === 'zoomout') zoomAt(view.s / 1.25, r.width / 2, r.height / 2);
    else if (a === 'reset') { view = { x: 0, y: 0, s: 1 }; redraw(); }
    else if (a === 'clear') { const all = strokes(); if (all.length) commit({ add: [], remove: all }); }
  });
  opts.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.color) { tools[tools.tool].color = b.dataset.color; }
    if (b.dataset.emode) tools.eraser.mode = b.dataset.emode;
    saveTools(tools); renderOpts();
  });
  opts.addEventListener('input', (e) => {
    const k = e.target.dataset.k; if (!k) return;
    if (k === 'ewidth') tools.eraser.width = Number(e.target.value);
    else if (k === 'finger') tools.finger = e.target.value;
    else if (k === 'color') tools[tools.tool].color = e.target.value;
    else tools[tools.tool][k] = Number(e.target.value);
    saveTools(tools);
    if (k !== 'color') { const bEl = e.target.parentElement.querySelector('b'); if (bEl) bEl.textContent = k === 'opacity' ? `${Math.round(e.target.value * 100)}%` : e.target.value; }
    if (k === 'finger' || k === 'color') renderOpts();
  });

  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);
  canvas.addEventListener('wheel', onWheel, { passive: false });
  // 펜 드라이버가 옆 버튼을 오른쪽 클릭(contextmenu)으로만 보내는 경우: 직전에 지우기를 끝낸 게 아니면 지우개 준비
  canvas.addEventListener('contextmenu', (e) => { e.preventDefault(); if (Date.now() - lastTempErase > 600) arm(); });
  const ro = new ResizeObserver(resize); ro.observe(stage);
  const onTheme = () => { theme = readTheme(); redraw(); };
  window.addEventListener('themechange', onTheme);
  const off = onChange((ev) => {
    if (ev.type !== 'remote' || live || erase) return;
    const fresh = get('note', qid);
    if (fresh) { const merged = normalize(fresh); for (const id of Object.keys(note.r)) { merged.r[id] = 1; delete merged.s[id]; } for (const [id, s] of Object.entries(note.s)) if (!merged.r[id]) merged.s[id] = s; note = merged; redraw(); }
  });
  renderOpts(); updateBar(); resize();

  return {
    destroy() {
      clearTimeout(saveTimer);
      if (saveTimer) put('note', qid, { qid, s: note.s, r: note.r, updatedAt: Date.now() }, { silent: true });
      ro.disconnect(); off(); window.removeEventListener('themechange', onTheme);
    },
    resize,
    hasInk: () => strokes().length > 0,
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const round1 = (v) => Math.round(v * 10) / 10;
const round2 = (v) => Math.round(v * 100) / 100;
function luminance(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '')); if (!m) return 1;
  const n = parseInt(m[1], 16); const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}
function segDist(px, py, ax, ay, bx, by) {
  const dx = bx - ax, dy = by - ay; const L = dx * dx + dy * dy;
  const t = L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}
function resample(p, step) {
  const out = [p[0], p[1], p[2]];
  for (let i = 3; i < p.length; i += 3) {
    const ax = p[i - 3], ay = p[i - 2], bx = p[i], by = p[i + 1];
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / step);
    for (let k = 1; k <= n; k++) { const t = k / n; out.push(round1(ax + (bx - ax) * t), round1(ay + (by - ay) * t), p[i + 2]); }
  }
  return out;
}

export function hasNote(qid) { const n = get('note', qid); return !!n && Object.keys(n.s || {}).length > 0; }
