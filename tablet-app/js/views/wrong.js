// 오답노트 · 복습 일정 · 즐겨찾기
import { list, get, remove, onChange } from '../store.js';
import { attempts, reviewInfo, question, startOfDay, AREAS, AREA, TYPES } from '../engine.js';
import { createSet } from '../sets.js';
import { $, $$, esc, pct, dateStr, stars, toast, dur } from '../ui.js';

export function wrong({ app, header, nav }) {
  let filter = { tab: 'all', area: '', type: '', diff: '' };
  const draw = () => {
    const atts = attempts();
    const info = reviewInfo(atts);
    const favs = list('fav'); const saved = list('saved');
    const today = startOfDay(); const endToday = today + 864e5 - 1;
    let items;
    if (filter.tab === 'fav') items = favs.map((f) => info[f.qid] || { qid: f.qid, type: f.type, area: f.area, fav: true });
    else {
      items = Object.values(info);
      for (const s of saved) if (!info[s.qid]) { const q = question(s.qid); if (q) items.push({ qid: s.qid, type: q.type, area: q.area, diff: q.diff, wrongCount: 0, mastered: true, history: [] }); }
      if (filter.tab === 'due') items = items.filter((r) => !r.mastered && r.due <= endToday);
      if (filter.tab === 'repeat') items = items.filter((r) => r.wrongCount >= 2);
      if (filter.tab === 'active') items = items.filter((r) => !r.mastered);
    }
    items = items.filter((r) => (!filter.area || r.area === filter.area) && (!filter.type || r.type === filter.type) && (!filter.diff || String(r.diff ?? question(r.qid)?.diff) === filter.diff));
    items.sort((a, b) => (a.due ?? Infinity) - (b.due ?? Infinity) || (b.lastAt || 0) - (a.lastAt || 0));
    const allInfo = Object.values(info);
    const counts = { all: allInfo.length, due: allInfo.filter((r) => !r.mastered && r.due <= endToday).length, repeat: allInfo.filter((r) => r.wrongCount >= 2).length, active: allInfo.filter((r) => !r.mastered).length, fav: favs.length };
    const tabs = [['all', '전체 오답'], ['due', '오늘 복습'], ['active', '복습 중'], ['repeat', '반복 오답'], ['fav', '즐겨찾기']];
    const typeOpts = Object.values(TYPES).filter((t) => !filter.area || t.area === filter.area);
    app.innerHTML = `${header('오답노트', '#/')}
    <main class="page">
      <div class="tabs">${tabs.map(([k, n]) => `<button class="${filter.tab === k ? 'on' : ''}" data-tab="${k}">${n} <span class="cnt">${counts[k]}</span></button>`).join('')}</div>
      <div class="filters card">
        <select data-f="area"><option value="">전체 영역</option>${AREAS.map((a) => `<option value="${a.id}" ${filter.area === a.id ? 'selected' : ''}>${a.name}</option>`).join('')}</select>
        <select data-f="type"><option value="">전체 유형</option>${typeOpts.map((t) => `<option value="${t.id}" ${filter.type === t.id ? 'selected' : ''}>${AREA[t.area].short} · ${esc(t.name)}</option>`).join('')}</select>
        <select data-f="diff"><option value="">전체 난이도</option>${[1, 2, 3, 4, 5].map((d) => `<option value="${d}" ${filter.diff === String(d) ? 'selected' : ''}>${'★'.repeat(d)}</option>`).join('')}</select>
        <span class="grow"></span>
        <label class="small"><input type="checkbox" id="studyMode" checked> 학습 모드로 풀기</label>
        <button class="btn primary" id="retrySel" ${items.length ? '' : 'disabled'}>선택한 문제 재풀이</button>
      </div>
      <p class="muted small">복습 일정: 틀린 날 기준 <b>다음 날 → 3일 후 → 7일 후 → 14일 후</b>. 다시 풀어 연속으로 맞히면 다음 단계로, 다시 틀리면 처음부터 시작합니다. 과거 오답 기록은 계속 보존됩니다.</p>
      ${items.length ? `<div class="wrong-list">
        <label class="wl-head"><input type="checkbox" id="checkAll"> 전체 선택 (${items.length})</label>
        ${items.map((r) => {
          const q = question(r.qid); if (!q) return '';
          const fav = !!get('fav', r.qid);
          const dueLabel = r.mastered ? '<span class="pill ok">복습 완료</span>' : r.due ? (r.due <= endToday ? '<span class="pill warn">오늘 복습</span>' : `<span class="pill">${dateStr(r.due)} 복습 (${r.stage})</span>`) : '';
          const hist = (r.history || []).map((h) => `<i class="${h.correct ? 'ok' : 'no'}" data-tip="${dateStr(h.at)} ${h.correct ? '정답' : '오답'} · ${dur(h.ms)}${h.retry ? ' · 재풀이' : ''}"></i>`).join('');
          const plain = q.stem.replace(/<span class="frac"><span>([^<]*)<\/span><span>([^<]*)<\/span><\/span>/g, '$1/$2').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
          return `<div class="wl-item"><input type="checkbox" value="${r.qid}" class="pick">
            <div class="wl-main"><div class="wl-meta">${AREA[q.area].short} · ${esc(TYPES[q.type].name)} ${stars(q.diff)} ${dueLabel} ${r.wrongCount >= 2 ? `<span class="pill no">${r.wrongCount}회 오답</span>` : ''} ${fav ? '<span class="pill">★ 즐겨찾기</span>' : ''}</div>
              <div class="wl-stem">${esc(plain.slice(0, 120))}${plain.length > 120 ? '…' : ''}</div>
              <div class="wl-hist">${hist}<span class="muted small">${r.lastAt ? `마지막 ${dateStr(r.lastAt)} · ${r.lastCorrect ? '재풀이 정답' : '오답'}` : ''}</span></div></div>
            <div class="wl-act"><button class="btn sm ghost" data-one="${r.qid}">다시 풀기</button>${fav ? `<button class="btn sm ghost" data-unfav="${r.qid}">즐겨찾기 해제</button>` : ''}</div></div>`;
        }).join('')}</div>` : '<div class="card empty">해당하는 문제가 없습니다.</div>'}
    </main>`;
  };
  const start = (qids) => {
    const qs = qids.map(question).filter(Boolean);
    if (!qs.length) return;
    const id = createSet({ kind: 'retry', title: `오답 재풀이 ${qs.length}문제`, mode: $('#studyMode', app)?.checked ? 'study' : 'exam', qs, meta: { retry: true } });
    nav(`#/solve/${id}`);
  };
  const onClick = (e) => {
    const t = e.target.closest('[data-tab]'); if (t) { filter.tab = t.dataset.tab; draw(); return; }
    if (e.target.id === 'checkAll') { $$('.pick', app).forEach((c) => { c.checked = e.target.checked; }); return; }
    if (e.target.closest('#retrySel')) { const sel = $$('.pick:checked', app).map((c) => c.value); start(sel.length ? sel : $$('.pick', app).map((c) => c.value)); return; }
    const one = e.target.closest('[data-one]'); if (one) { start([one.dataset.one]); return; }
    const uf = e.target.closest('[data-unfav]'); if (uf) { remove('fav', uf.dataset.unfav); toast('즐겨찾기를 해제했습니다.'); draw(); }
  };
  const onChangeSel = (e) => { const f = e.target.dataset.f; if (!f) return; filter[f] = e.target.value; if (f === 'area') filter.type = ''; draw(); };
  app.addEventListener('click', onClick); app.addEventListener('change', onChangeSel);
  draw();
  const off = onChange((ev) => { if (ev.type === 'remote') draw(); });
  return () => { app.removeEventListener('click', onClick); app.removeEventListener('change', onChangeSel); off(); };
}
