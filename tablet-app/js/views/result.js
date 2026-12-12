// 세트 완료 결과 · 풀이시간 표 · 해설 보기
import { put, get } from '../store.js';
import { question, recOf, summarize, groupBy, timeClass, uid } from '../engine.js';
import { getSet, setAttempts, createSet } from '../sets.js';
import { AREA, TYPES, GROUP } from '../taxonomy.js';
import { $, esc, dur, signedDur, secDur, pct, toast, dateTimeStr, stars, qno } from '../ui.js';
import { questionBody, choiceList, explanation, qMeta } from './qrender.js';
import { createInk, hasNote } from '../ink.js';

const typeName = (t) => { const ty = TYPES[t]; const g = GROUP[ty.group]; return g.name === AREA[ty.area].name ? ty.name : `${g.name}·${ty.name}`; };

export function accTable(title, rows) {
  if (!rows.length) return '';
  return `<div class="card"><h3>${title}</h3><table class="acc"><tr><th>구분</th><th>문항</th><th>정답률</th><th class="barcol"></th></tr>${rows.map((r) => `<tr><td>${r.label}</td><td>${r.n}</td><td>${pct(r.acc)}</td><td class="barcol"><div class="bar"><i style="width:${Math.round((r.acc || 0) * 100)}%;background:${(r.acc ?? 0) >= 0.7 ? '#257de0' : (r.acc ?? 0) >= 0.5 ? '#f2a600' : '#ec4647'}"></i></div></td></tr>`).join('')}</table></div>`;
}

export function result({ app, params, header, nav }) {
  const id = params[0];
  const set = getSet(id);
  if (!set) { app.innerHTML = `${header('결과', '#/')}<main class="page"><div class="card">결과를 찾을 수 없습니다.</div></main>`; return; }
  const atts = setAttempts(id);
  // 같은 문제를 학습모드에서 여러 번 확인한 경우 마지막 기록 사용
  const byQ = {}; for (const a of atts) byQ[a.qid] = a;
  const rows = set.qids.map((qid, i) => ({ i, qid, a: byQ[qid], q: question(qid) })).filter((r) => r.a && r.q);
  const list = rows.map((r) => r.a);
  const s = summarize(list);
  const recTotal = rows.reduce((t, r) => t + r.a.rec, 0);
  const overRows = rows.filter((r) => r.a.ms / 1000 > r.a.rec);
  const inRows = rows.filter((r) => r.a.ms / 1000 <= r.a.rec);
  const longest = rows.slice().sort((a, b) => b.a.ms - a.a.ms)[0];
  const fastest = rows.slice().sort((a, b) => a.a.ms - b.a.ms)[0];
  const inAcc = inRows.length ? inRows.filter((r) => r.a.correct).length / inRows.length : null;
  const overAcc = overRows.length ? overRows.filter((r) => r.a.correct).length / overRows.length : null;
  const byArea = Object.entries(groupBy(list, 'area')).map(([k, v]) => ({ label: AREA[k].name, ...summarize(v) }));
  const byType = Object.entries(groupBy(list, 'type')).map(([k, v]) => ({ label: typeName(k), key: k, ...summarize(v) })).sort((a, b) => a.acc - b.acc);
  const byDiff = Object.entries(groupBy(list, 'diff')).sort((a, b) => a[0] - b[0]).map(([k, v]) => ({ label: stars(Number(k)), ...summarize(v) }));
  const weakest = byType.find((t) => t.acc < 1);

  const tcls = { in: 't-in', over: 't-over', far: 't-far' };
  const tlabel = { in: '권장 이내', over: '초과(150% 이하)', far: '초과(150% 초과)' };
  const table = `<table class="ttable">
    <thead><tr><th>문제 번호</th><th>실제 풀이시간</th><th>권장 풀이시간</th><th>시간 차이</th><th>정답 여부</th></tr></thead>
    <tbody>${rows.map((r) => {
      const c = timeClass(r.a.ms, r.a.rec);
      return `<tr>
        <td><a href="#/review/${id}/${r.i}" class="qlink" title="문제와 해설 보기">${r.i + 1}번</a></td>
        <td class="num ${tcls[c]}" title="${tlabel[c]}">${dur(r.a.ms)}</td>
        <td class="num">${secDur(r.a.rec)}</td>
        <td class="num ${tcls[c]}">${signedDur(r.a.ms - r.a.rec * 1000)}</td>
        <td class="${r.a.correct ? 'ans-ok' : 'ans-no'}">${r.a.correct ? '정답' : r.a.choice < 0 ? '오답(미응답)' : '오답'}</td>
      </tr>`;
    }).join('')}</tbody></table>
    <div class="t-legend"><span><i class="t-in"></i>권장 시간 이내</span><span><i class="t-over"></i>권장 초과 ~ 150% 이하</span><span><i class="t-far"></i>150% 초과</span></div>`;

  const stat = (k, v) => `<div class="kv"><span>${k}</span><b>${v}</b></div>`;
  const wrongIds = rows.filter((r) => !r.a.correct).map((r) => r.qid);
  const overIds = overRows.map((r) => r.qid);

  app.innerHTML = `${header('세트 결과', '#/')}
  <main class="page">
    <div class="page-head"><h2>${esc(set.title)}</h2><span class="muted">${dateTimeStr(set.finished || set.created)} · ${set.mode === 'study' ? '학습 모드' : '시험 모드'}</span></div>
    <div class="tiles">
      <div class="tile"><span>총 문제 수</span><b>${s.n}</b></div>
      <div class="tile"><span>정답 수</span><b class="ok">${s.correct}</b></div>
      <div class="tile"><span>오답 수</span><b class="no">${s.n - s.correct}</b></div>
      <div class="tile"><span>정답률</span><b>${pct(s.acc)}</b></div>
      <div class="tile"><span>총 풀이시간</span><b>${dur(s.ms)}</b></div>
      <div class="tile"><span>평균 풀이시간</span><b>${dur(s.avgMs)}</b></div>
    </div>
    <div class="card"><h3>문제별 풀이시간</h3><p class="muted small">문제 번호를 누르면 해당 문제와 해설로 이동합니다.</p>${table}
      <div class="kvs">
        ${stat('총 풀이시간', dur(s.ms))}${stat('총 권장 풀이시간', secDur(recTotal))}${stat('평균 풀이시간', dur(s.avgMs))}
        ${stat('시간 초과 문제 수', `${overRows.length}개`)}${stat('시간 이내 문제 수', `${inRows.length}개`)}
        ${stat('가장 오래 걸린 문제', longest ? `${longest.i + 1}번 (${dur(longest.a.ms)})` : '—')}
        ${stat('가장 빠르게 푼 문제', fastest ? `${fastest.i + 1}번 (${dur(fastest.a.ms)})` : '—')}
        ${stat('시간 대비 정답률', `시간 이내 ${pct(inAcc)} · 시간 초과 ${pct(overAcc)}`)}
      </div>
    </div>
    <div class="grid2">
      ${accTable('영역별 정답률', byArea)}
      ${accTable('난이도별 정답률', byDiff)}
    </div>
    ${accTable('유형별 정답률', byType)}
    <div class="card"><h3>시간 초과 문제 · 가장 취약한 유형</h3>
      <p>${overRows.length ? overRows.map((r) => `<a class="chip" href="#/review/${id}/${r.i}">${r.i + 1}번 ${signedDur(r.a.ms - r.a.rec * 1000)}</a>`).join(' ') : '<span class="muted">시간 초과 문제가 없습니다.</span>'}</p>
      <p>${weakest ? `가장 취약한 유형: <b>${esc(weakest.label)}</b> (정답률 ${pct(weakest.acc)})` : '<span class="muted">모든 유형을 맞혔습니다.</span>'}</p>
    </div>
    <div class="actions-grid">
      <button class="btn primary" data-retry="wrong" ${wrongIds.length ? '' : 'disabled'}>틀린 문제만 다시 풀기 (${wrongIds.length})</button>
      <button class="btn" data-retry="over" ${overIds.length ? '' : 'disabled'}>시간 초과 문제만 다시 풀기 (${overIds.length})</button>
      <button class="btn" data-retry="all">전체 문제 다시 풀기</button>
      <a class="btn" href="#/review/${id}/0">해설 보기</a>
      <button class="btn" id="saveWrong" ${wrongIds.length ? '' : 'disabled'}>오답노트 저장</button>
      <a class="btn ghost" href="#/">홈으로 돌아가기</a>
    </div>
  </main>`;

  const onClick = async (e) => {
    const b = e.target.closest('[data-retry]');
    if (b) {
      const kind = b.dataset.retry;
      const ids = kind === 'wrong' ? wrongIds : kind === 'over' ? overIds : set.qids;
      const qs = ids.map(question).filter(Boolean);
      const sid = createSet({ kind: 'retry', title: `${set.title} · ${kind === 'wrong' ? '틀린 문제' : kind === 'over' ? '시간 초과 문제' : '전체'} 다시 풀기`, mode: set.mode, qs, meta: { retry: true, from: id } });
      nav(`#/solve/${sid}`);
    }
    if (e.target.closest('#saveWrong')) {
      for (const qid of wrongIds) put('saved', qid, { qid, at: Date.now(), from: id });
      toast(`오답 ${wrongIds.length}문항을 오답노트에 저장했습니다.`);
    }
  };
  app.addEventListener('click', onClick);
  return () => app.removeEventListener('click', onClick);
}

export function review({ app, params, header }) {
  const [id, iStr] = params;
  const set = getSet(id);
  if (!set) { app.innerHTML = `${header('해설', '#/')}<main class="page"><div class="card">세트를 찾을 수 없습니다.</div></main>`; return; }
  const i = Math.max(0, Math.min(set.qids.length - 1, Number(iStr) || 0));
  const q = question(set.qids[i]);
  const atts = setAttempts(id).filter((a) => a.qid === q.id);
  const a = atts[atts.length - 1];
  const sel = a ? a.choice : set.answers[q.id]?.v ?? -1;
  app.innerHTML = `${header('문제 해설', set.status === 'done' ? `#/result/${id}` : '#/')}
  <main class="page review">
    <div class="review-nav">
      <a class="btn ghost sm ${i === 0 ? 'disabled' : ''}" href="#/review/${id}/${i - 1}">‹ 이전</a>
      <div class="qmeta">${qMeta(q, i)}</div>
      <a class="btn ghost sm ${i >= set.qids.length - 1 ? 'disabled' : ''}" href="#/review/${id}/${i + 1}">다음 ›</a>
    </div>
    ${a ? `<div class="review-time">실제 풀이시간 <b class="${{ in: 't-in', over: 't-over', far: 't-far' }[timeClass(a.ms, a.rec)]}">${dur(a.ms)}</b> · 권장 ${secDur(a.rec)}</div>` : ''}
    <div class="review-body">
      <div class="card">${questionBody(q)}${choiceList(q, { selected: sel, reveal: true, disabled: true })}</div>
      <div class="card">${explanation(q, a ? sel : null)}</div>
      <details class="card" ${hasNote(q.id) ? 'open' : ''}><summary>내 필기 ${hasNote(q.id) ? '' : '(없음)'}</summary><div class="review-ink" id="reviewInk"></div></details>
    </div>
  </main>`;
  let ink = null;
  const det = $('details', app);
  const mount = () => { if (det.open && !ink) ink = createInk($('#reviewInk', app), { qid: q.id }); };
  det.addEventListener('toggle', mount); mount();
  return () => ink?.destroy();
}
