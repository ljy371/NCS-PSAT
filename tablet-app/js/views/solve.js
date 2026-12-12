// 문제 풀이 화면: 좌(문제)·우(필기) 분할, 풀이시간 측정(일시정지 제외), 시험/학습/모의고사 모드
import { put, get, remove, onChange } from '../store.js';
import { question, recOf } from '../engine.js';
import { getSet, setAnswer, checkOne, finishSet } from '../sets.js';
import { createInk } from '../ink.js';
import { $, $$, esc, clock, confirmBox, toast, qno, secDur } from '../ui.js';
import { qMeta, questionBody, choiceList, explanation } from './qrender.js';
import { AREA } from '../taxonomy.js';

export function solve({ app, params, header, nav }) {
  const id = params[0];
  let set = getSet(id);
  if (!set) { app.innerHTML = `${header('문제 풀이', '#/')}<main class="page"><div class="card">세트를 찾을 수 없습니다. 다른 기기에서 만든 세트라면 잠시 후 동기화되면 열 수 있습니다.</div></main>`; return; }
  if (set.status === 'done') { nav(set.kind === 'level' && set.levelId ? `#/level/${set.levelId}` : `#/result/${id}`); return; }
  const qs = set.qids.map(question);
  if (qs.some((q) => !q)) { app.innerHTML = `${header('문제 풀이', '#/')}<main class="page"><div class="card">일부 문제를 불러올 수 없습니다.</div></main>`; return; }
  const isStudy = set.mode === 'study';
  const mock = set.mock;
  let idx = Math.min(set.cur || 0, qs.length - 1);
  let paused = false, activeStart = null, ink = null, lastSave = Date.now(), finishing = false;
  if (mock) idx = Math.max(idx, mock.secs[mock.cur || 0].start);

  const modeLabel = set.kind === 'level' ? '레벨 테스트' : mock ? '실전 모의고사' : isStudy ? '학습 모드' : '시험 모드';
  app.innerHTML = `
  <div class="solve">
    <div class="solve-head">
      <a class="tb-back" href="#/" aria-label="나가기(자동 저장)" title="나가기 — 진행 상황은 자동 저장되어 이어 풀 수 있습니다">‹</a>
      <div class="qmeta" id="qmeta"></div>
      <div class="head-right">
        <span class="mode-chip">${modeLabel}</span>
        <div class="timer" id="timer" title="이 문제의 실제 풀이시간">00:00</div>
        <button class="btn sm ghost" id="pauseBtn">일시정지</button>
        <button class="icon-btn" id="favBtn" title="즐겨찾기" aria-label="즐겨찾기">☆</button>
      </div>
    </div>
    ${mock ? '<div class="mockbar" id="mockbar"></div>' : ''}
    <div class="mtabs"><button class="on" data-pane="q">문제</button><button data-pane="ink">필기</button></div>
    <div class="solve-body" id="body">
      <div class="pane pane-q" id="paneQ"></div>
      <div class="divider" id="divider" role="separator" aria-label="영역 크기 조절" tabindex="0"></div>
      <div class="pane pane-ink" id="paneInk"></div>
    </div>
    <div class="solve-foot" id="foot"></div>
  </div>`;
  const body = $('#body', app);
  const ratio = Number(localStorage.getItem('split-ratio') || 0.55);
  body.style.setProperty('--split', `${ratio * 100}%`);

  const q = () => qs[idx];
  const baseMs = (qid) => set.timing[qid]?.ms || 0;
  const liveMs = (qid) => baseMs(qid) + (activeStart != null && qid === q().id ? performance.now() - activeStart : 0);
  const isChecked = (qid) => !!set.checked[qid];

  function startClock() {
    if (paused || finishing || document.visibilityState !== 'visible' || activeStart != null) return;
    if (isStudy && isChecked(q().id)) return;
    activeStart = performance.now();
  }
  function stopClock() {
    if (activeStart == null) return;
    const add = performance.now() - activeStart; activeStart = null;
    const qid = q().id;
    set.timing = { ...set.timing, [qid]: { ms: baseMs(qid) + add, t: Date.now() } };
  }
  function save() { set = put('set', id, { ...set, cur: idx }); lastSave = Date.now(); }

  // ---------- 렌더 ----------
  function renderQ() {
    const cq = q();
    $('#qmeta', app).innerHTML = qMeta(cq, idx);
    const sel = set.answers[cq.id]?.v ?? -1;
    const checked = isStudy && isChecked(cq.id);
    $('#paneQ', app).innerHTML = `
      ${questionBody(cq)}
      ${choiceList(cq, { selected: sel, reveal: checked, disabled: checked })}
      ${isStudy ? `<div class="study-actions">${checked ? '' : `<button class="btn primary" id="checkBtn" ${sel < 0 ? 'disabled' : ''}>정답 확인</button>`}</div>${checked ? explanation(cq, sel) : ''}` : ''}
      <div class="pause-cover ${paused ? 'show' : ''}"><div><b>일시정지됨</b><p>일시정지한 시간은 풀이시간에서 제외됩니다.</p><button class="btn primary" id="resumeBtn">계속 풀기</button></div></div>`;
    $('#favBtn', app).textContent = get('fav', cq.id) ? '★' : '☆';
    $('#favBtn', app).classList.toggle('on', !!get('fav', cq.id));
    renderFoot();
    if (ink) ink.destroy();
    ink = createInk($('#paneInk', app), { qid: cq.id, title: `문제 ${qno(idx)} 필기` });
    $('#paneQ', app).scrollTop = 0;
  }
  function sectionOf(i) { return mock ? mock.secs.findIndex((s) => i >= s.start && i < s.end) : -1; }
  function renderFoot() {
    const lo = mock ? mock.secs[mock.cur || 0].start : 0, hi = mock ? mock.secs[mock.cur || 0].end - 1 : qs.length - 1;
    const palette = qs.map((qq, i) => {
      if (i < lo || i > hi) return '';
      const ans = set.answers[qq.id]?.v >= 0;
      const st = isStudy && isChecked(qq.id) ? (set.checked[qq.id].correct ? 'ok' : 'no') : ans ? 'done' : '';
      return `<button class="pal ${st} ${i === idx ? 'cur' : ''}" data-go="${i}" aria-label="${i + 1}번">${i + 1}</button>`;
    }).join('');
    const last = idx === hi;
    const lastSection = !mock || (mock.cur || 0) === mock.secs.length - 1;
    $('#foot', app).innerHTML = `
      <button class="btn ghost" data-nav="-1" ${idx <= lo ? 'disabled' : ''}>‹ 이전</button>
      <div class="palette">${palette}</div>
      ${last ? '' : `<button class="btn ${isStudy && !isChecked(q().id) ? 'ghost' : 'primary'}" data-nav="1">다음 ›</button>`}
      ${mock && !lastSection ? '<button class="btn" id="nextSec">다음 영역 ›</button>' : ''}
      ${last && lastSection || !isStudy ? `<button class="btn ${last ? 'primary' : 'outline'}" id="finishBtn">${isStudy ? '세트 종료' : '제출하기'}</button>` : ''}`;
  }
  function renderMockBar() {
    if (!mock) return;
    const s = mock.secs[mock.cur || 0];
    const used = qs.slice(s.start, s.end).reduce((a, qq) => a + liveMs(qq.id), 0);
    const totalUsed = qs.reduce((a, qq) => a + liveMs(qq.id), 0);
    const secLeft = s.sec * 1000 - used, totLeft = mock.total * 1000 - totalUsed;
    $('#mockbar', app).innerHTML = `<span>영역 ${(mock.cur || 0) + 1}/${mock.secs.length} · <b>${esc(AREA[s.area].name)}</b></span><span class="${secLeft < 60000 ? 'warn' : ''}">영역 남은 시간 <b>${clock(secLeft)}</b></span><span class="${totLeft < 300000 ? 'warn' : ''}">전체 남은 시간 <b>${clock(totLeft)}</b></span>`;
    if (totLeft <= 0) { toast('시험 시간이 종료되어 자동 제출합니다.'); finish(true); }
    else if (secLeft <= 0) {
      if ((mock.cur || 0) < mock.secs.length - 1) { toast(`${AREA[s.area].name} 영역 시간이 종료되어 다음 영역으로 이동합니다.`); goSection((mock.cur || 0) + 1); }
      else { toast('시험 시간이 종료되어 자동 제출합니다.'); finish(true); }
    }
  }
  function goSection(k) {
    stopClock();
    mock.cur = k; set.mock = { ...mock };
    idx = mock.secs[k].start; save(); renderQ(); startClock();
  }
  function go(i) {
    if (i === idx || i < 0 || i >= qs.length) return;
    if (mock && sectionOf(i) !== (mock.cur || 0)) return;
    stopClock(); idx = i; save(); renderQ(); startClock();
  }
  async function finish(force = false) {
    if (finishing) return;
    if (!force) {
      const unanswered = qs.filter((qq) => !(set.answers[qq.id]?.v >= 0)).length;
      const unchecked = isStudy ? qs.filter((qq) => !isChecked(qq.id)).length : 0;
      const msg = isStudy
        ? (unchecked ? `확인하지 않은 문제 ${unchecked}개는 기록되지 않습니다. 세트를 종료할까요?` : '세트를 종료하고 결과를 볼까요?')
        : (unanswered ? `답하지 않은 문제가 ${unanswered}개 있습니다. 미응답은 오답 처리됩니다. 제출할까요?` : '모든 문제를 제출하고 채점할까요?');
      stopClock();
      if (!(await confirmBox(msg, { ok: isStudy ? '종료' : '제출' }))) { startClock(); return; }
    }
    finishing = true; stopClock();
    set = put('set', id, { ...set, cur: idx });
    const done = finishSet(set);
    nav(done.kind === 'level' && done.levelId ? `#/level/${done.levelId}` : `#/result/${id}`);
  }

  // ---------- 이벤트 ----------
  app.addEventListener('click', onClick);
  async function onClick(e) {
    const t = e.target;
    const ch = t.closest('[data-choice]');
    if (ch && !paused) {
      const cq = q(); if (isStudy && isChecked(cq.id)) return;
      const v = Number(ch.dataset.choice);
      const cur = set.answers[cq.id]?.v;
      set = setAnswer(set, cq.id, cur === v && !isStudy ? -1 : v);
      $$('.choice', app).forEach((b) => { const on = Number(b.dataset.choice) === set.answers[cq.id].v; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); });
      const cb = $('#checkBtn', app); if (cb) cb.disabled = !(set.answers[cq.id].v >= 0);
      renderFoot(); return;
    }
    if (t.closest('#checkBtn')) { stopClock(); set = checkOne(set, q()); renderQ(); return; }
    const nv = t.closest('[data-nav]'); if (nv) { go(idx + Number(nv.dataset.nav)); return; }
    const pg = t.closest('[data-go]'); if (pg) { go(Number(pg.dataset.go)); return; }
    if (t.closest('#finishBtn')) { finish(); return; }
    if (t.closest('#nextSec')) {
      stopClock();
      if (await confirmBox('현재 영역을 마치고 다음 영역으로 넘어갈까요? 이전 영역으로는 돌아올 수 없습니다.', { ok: '다음 영역' })) goSection((mock.cur || 0) + 1); else startClock();
      return;
    }
    if (t.closest('#pauseBtn') || t.closest('#resumeBtn')) { togglePause(); return; }
    if (t.closest('#favBtn')) {
      const cq = q();
      if (get('fav', cq.id)) { remove('fav', cq.id); toast('즐겨찾기에서 해제했습니다.'); }
      else { put('fav', cq.id, { qid: cq.id, at: Date.now(), type: cq.type, area: cq.area }); toast('즐겨찾기에 추가했습니다.'); }
      $('#favBtn', app).textContent = get('fav', cq.id) ? '★' : '☆';
      return;
    }
    const tab = t.closest('.mtabs [data-pane]');
    if (tab) {
      $$('.mtabs button', app).forEach((b) => b.classList.toggle('on', b === tab));
      body.classList.toggle('show-ink', tab.dataset.pane === 'ink');
      ink?.resize();
    }
  }
  function togglePause() {
    paused = !paused;
    if (paused) { stopClock(); save(); } else startClock();
    $('#pauseBtn', app).textContent = paused ? '계속' : '일시정지';
    $('.pause-cover', app)?.classList.toggle('show', paused);
  }
  function onKey(e) {
    if (e.target.closest('input,textarea,select') || paused) return;
    if (e.key >= '1' && e.key <= '5') $(`[data-choice="${Number(e.key) - 1}"]`, app)?.click();
    else if (e.key === 'ArrowRight') go(idx + 1);
    else if (e.key === 'ArrowLeft') go(idx - 1);
    else if (e.key === 'Enter') $('#checkBtn', app)?.click();
  }
  document.addEventListener('keydown', onKey);
  function onVis() { if (document.visibilityState === 'visible') startClock(); else { stopClock(); save(); } }
  document.addEventListener('visibilitychange', onVis);

  // 분할선 드래그
  const divider = $('#divider', app);
  divider.addEventListener('pointerdown', (e) => {
    divider.setPointerCapture(e.pointerId);
    const r = body.getBoundingClientRect();
    const move = (ev) => { const v = Math.min(0.8, Math.max(0.25, (ev.clientX - r.left) / r.width)); body.style.setProperty('--split', `${v * 100}%`); localStorage.setItem('split-ratio', v.toFixed(3)); };
    const up = () => { divider.removeEventListener('pointermove', move); divider.removeEventListener('pointerup', up); ink?.resize(); };
    divider.addEventListener('pointermove', move); divider.addEventListener('pointerup', up);
  });
  divider.addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const cur = parseFloat(body.style.getPropertyValue('--split')) / 100 || 0.55;
    const v = Math.min(0.8, Math.max(0.25, cur + (e.key === 'ArrowLeft' ? -0.03 : 0.03)));
    body.style.setProperty('--split', `${v * 100}%`); localStorage.setItem('split-ratio', v.toFixed(3)); ink?.resize();
  });

  // 다른 기기에서 같은 세트를 진행한 경우 반영
  const off = onChange((ev) => {
    if (ev.type !== 'remote') return;
    const fresh = getSet(id); if (!fresh) return;
    if (fresh.status === 'done' && !finishing) { toast('다른 기기에서 이 세트를 완료했습니다.'); finishing = true; nav(`#/result/${id}`); return; }
    const keepTiming = set.timing; set = fresh; set.timing = { ...fresh.timing };
    for (const [k, v] of Object.entries(keepTiming)) if (!set.timing[k] || set.timing[k].t < v.t) set.timing[k] = v;
  });

  const tick = setInterval(() => {
    $('#timer', app).textContent = clock(liveMs(q().id));
    const rec = recOf(q()) * 1000; const ms = liveMs(q().id);
    $('#timer', app).className = `timer ${ms > rec * 1.5 ? 'far' : ms > rec ? 'over' : ''}`;
    renderMockBar();
    if (Date.now() - lastSave > 5000) { stopClock(); save(); startClock(); }
  }, 250);

  renderQ(); renderMockBar(); startClock();
  if (set.kind === 'level' && !set.timing[q().id]) toast(`레벨 테스트 ${qs.length}문항 · 정답률과 풀이시간을 함께 평가합니다.`);

  return () => {
    clearInterval(tick); stopClock(); if (!finishing) save();
    ink?.destroy(); off();
    app.removeEventListener('click', onClick);
    document.removeEventListener('keydown', onKey);
    document.removeEventListener('visibilitychange', onVis);
  };
}
