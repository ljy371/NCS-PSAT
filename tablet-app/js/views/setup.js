// 출제 설정 화면: 랜덤 문제, 유형별 학습, 기출문제, 실전 모의고사
import { list, put } from '../store.js';
import { buildRandomSet, buildTypeSet, buildMock, typeStats, attempts, abilities, levelOf, question, uid, AREAS, AREA, GROUPS, TYPES, LEVEL_NAMES } from '../engine.js';
import { makeCustom } from '../bank/index.js';
import { hasGenerator, staticCount } from '../bank/index.js';
import { createSet } from '../sets.js';
import { $, $$, esc, pct, toast, stars, dur } from '../ui.js';

const modePicker = (def = 'exam') => `<div class="field"><label>풀이 방식</label><div class="seg big" data-name="mode">
  <button type="button" data-v="exam" class="${def === 'exam' ? 'on' : ''}"><b>시험 모드</b><small>모두 푼 뒤 채점 · 풀이 중 정답 비공개 · 이전 문제 이동 가능</small></button>
  <button type="button" data-v="study" class="${def === 'study' ? 'on' : ''}"><b>학습 모드</b><small>한 문제씩 제출 즉시 정답·상세 해설 확인</small></button></div></div>`;
function bindSegs(root) {
  root.addEventListener('click', (e) => {
    const b = e.target.closest('.seg button'); if (!b) return;
    const seg = b.closest('.seg');
    if (seg.dataset.multi) { b.classList.toggle('on'); if (b.dataset.v === 'all') { $$('button', seg).forEach((x) => x.classList.toggle('on', x === b)); } else seg.querySelector('[data-v="all"]')?.classList.remove('on'); if (!$('button.on', seg)) seg.querySelector('[data-v="all"]')?.classList.add('on'); }
    else $$('button', seg).forEach((x) => x.classList.toggle('on', x === b));
    root.dispatchEvent(new Event('segchange'));
  });
}
const segVal = (root, name) => $(`.seg[data-name="${name}"] button.on`, root)?.dataset.v;
const segVals = (root, name) => $$(`.seg[data-name="${name}"] button.on`, root).map((b) => b.dataset.v);

export function random({ app, header, nav }) {
  const ab = abilities();
  app.innerHTML = `${header('랜덤 문제', '#/')}
  <main class="page narrow">
    <div class="card form-card">
      <div class="field"><label>문제 개수</label><div class="seg" data-name="count">${[5, 10, 15, 20, 30].map((n) => `<button type="button" data-v="${n}" class="${n === 10 ? 'on' : ''}">${n}개</button>`).join('')}<button type="button" data-v="custom">직접 입력</button></div>
        <input type="number" id="customCount" min="1" max="100" placeholder="1~100" class="hidden"></div>
      <div class="field"><label>출제 영역 <span class="muted small">복수 선택 가능</span></label><div class="seg wrap" data-name="areas" data-multi="1"><button type="button" data-v="all" class="on">전체</button>${AREAS.map((a) => `<button type="button" data-v="${a.id}">${a.name}</button>`).join('')}</div></div>
      <div class="field"><label>출제 방식</label><div class="seg col" data-name="how">
        ${[['random', '완전 랜덤', '유형·난이도 모두 무작위'], ['adaptive', '내 실력 수준에 맞춘 출제', '정답률·풀이시간·난이도별 성취도로 자동 조절'], ['weak', '취약 유형 집중 출제', '최근 정답률이 낮거나 시간이 부족한 유형'], ['wrongtype', '오답 유형 중심 출제', '오답이 많은 유형의 새 문제'], ['diff', '특정 난이도 집중 출제', '선택한 난이도만'], ['mixed', '전체 영역 혼합 출제', '선택 영역을 고르게 섞어 출제']].map(([v, t, d], i) => `<button type="button" data-v="${v}" class="${i === 1 ? 'on' : ''}"><b>${t}</b><small>${d}</small></button>`).join('')}</div></div>
      <div class="field hidden" id="diffField"><label>난이도</label><div class="seg" data-name="diff">${[1, 2, 3, 4, 5].map((d) => `<button type="button" data-v="${d}" class="${d === 3 ? 'on' : ''}">${stars(d)}</button>`).join('')}</div></div>
      ${modePicker()}
      <p class="muted small">현재 추정 실력: ${AREAS.map((a) => `${a.short} LV${levelOf(ab[a.id])}`).join(' · ')}</p>
      <button class="btn primary block" id="go">문제 풀기 시작</button>
    </div>
  </main>`;
  const root = $('.form-card', app); bindSegs(root);
  root.addEventListener('segchange', () => {
    $('#customCount', app).classList.toggle('hidden', segVal(root, 'count') !== 'custom');
    $('#diffField', app).classList.toggle('hidden', segVal(root, 'how') !== 'diff');
  });
  $('#go', app).addEventListener('click', () => {
    let count = segVal(root, 'count');
    count = count === 'custom' ? Number($('#customCount', app).value) : Number(count);
    if (!(count >= 1 && count <= 100)) { toast('문제 개수를 1~100 사이로 입력하세요.', 'err'); return; }
    const areas = segVals(root, 'areas').filter((v) => v !== 'all');
    const how = segVal(root, 'how');
    const qs = buildRandomSet({ count, areas, mode: how, diff: Number(segVal(root, 'diff')) });
    const howName = { random: '완전 랜덤', adaptive: '실력 맞춤', weak: '취약 유형', wrongtype: '오답 유형', diff: `난이도 ${segVal(root, 'diff')}`, mixed: '전체 혼합' }[how];
    const id = createSet({ kind: 'random', title: `랜덤 ${qs.length}문제 · ${howName}${areas.length ? ` · ${areas.map((a) => AREA[a].short).join('/')}` : ''}`, mode: segVal(root, 'mode'), qs });
    nav(`#/solve/${id}`);
  });
}

export function types({ app, params, header, nav }) {
  const ts = typeStats(attempts());
  const pre = params[0];
  const cell = (t) => { const s = ts[t.id]; const st = staticCount(t.id); return `<label class="type-item"><input type="checkbox" value="${t.id}" ${pre === t.id ? 'checked' : ''}><span class="tn">${esc(t.name)}</span><span class="ts">${s ? `${s.n}문제 · ${pct(s.acc)}` : '미학습'}${!hasGenerator(t.id) ? ` · 사례 ${st}문항` : ''}</span></label>`; };
  app.innerHTML = `${header('유형별 학습', '#/')}
  <main class="page">
    <p class="muted">학습할 유형을 하나 이상 선택하세요. 각 영역은 독립적으로 학습할 수 있습니다. 계산·자료·논리 유형은 문제가 무제한으로 새로 생성됩니다.</p>
    <div class="type-areas">
    ${AREAS.map((a) => `<section class="card"><div class="area-head"><h3 style="--ac:${a.color}">${a.name}</h3><button class="btn sm ghost" data-all="${a.id}">전체 선택</button></div>
      ${GROUPS.filter((g) => g.area === a.id).map((g) => `${g.name !== a.name ? `<h4>${g.name} <button class="link sm" data-allg="${g.id}">선택</button></h4>` : ''}<div class="type-list" data-g="${g.id}">${g.types.map((t) => cell(TYPES[t.id])).join('')}</div>`).join('')}
    </section>`).join('')}
    </div>
    <div class="sticky-bar card">
      <span id="selInfo">0개 유형 선택</span>
      <select id="tcount">${[5, 10, 15, 20, 30].map((n) => `<option value="${n}" ${n === 10 ? 'selected' : ''}>${n}문제</option>`).join('')}</select>
      <select id="tdiff"><option value="auto">난이도 자동(내 실력)</option>${[1, 2, 3, 4, 5].map((d) => `<option value="${d}">난이도 ${d}</option>`).join('')}</select>
      <select id="tmode"><option value="study">학습 모드</option><option value="exam">시험 모드</option></select>
      <button class="btn primary" id="go">시작</button>
    </div>
  </main>`;
  const upd = () => { $('#selInfo', app).textContent = `${$$('.type-item input:checked', app).length}개 유형 선택`; };
  app.querySelector('main').addEventListener('click', (e) => {
    const a = e.target.closest('[data-all]'); if (a) { const boxes = $$('input', a.closest('section')); const on = boxes.some((b) => !b.checked); boxes.forEach((b) => { b.checked = on; }); upd(); }
    const g = e.target.closest('[data-allg]'); if (g) { const boxes = $$(`[data-g="${g.dataset.allg}"] input`, app); const on = boxes.some((b) => !b.checked); boxes.forEach((b) => { b.checked = on; }); upd(); }
  });
  app.querySelector('main').addEventListener('change', upd); upd();
  if (pre) setTimeout(() => $(`input[value="${pre}"]`, app)?.scrollIntoView({ block: 'center' }), 50);
  $('#go', app).addEventListener('click', () => {
    const sel = $$('.type-item input:checked', app).map((b) => b.value);
    if (!sel.length) { toast('유형을 선택하세요.', 'err'); return; }
    const qs = buildTypeSet(sel, Number($('#tcount', app).value), $('#tdiff', app).value);
    const title = sel.length === 1 ? `유형별 · ${AREA[TYPES[sel[0]].area].short} ${TYPES[sel[0]].name}` : `유형별 · ${sel.length}개 유형`;
    const id = createSet({ kind: 'type', title, mode: $('#tmode', app).value, qs });
    nav(`#/solve/${id}`);
  });
}

// ---------- 기출문제 ----------
const EXAMS = ['NCS', 'PSAT', '공기업·공공기관'];
export function past({ app, header, nav }) {
  const recs = list('customq');
  const years = [...new Set(recs.map((r) => r.year))].sort((a, b) => b - a);
  const names = [...new Set(recs.map((r) => r.examName).filter(Boolean))];
  const orgs = [...new Set(recs.map((r) => r.org).filter(Boolean))];
  const opt = (arr, all = '전체') => `<option value="">${all}</option>${arr.map((v) => `<option>${esc(v)}</option>`).join('')}`;
  app.innerHTML = `${header('기출문제', '#/')}
  <main class="page narrow">
    <div class="notice"><b>실제 기출문제와 AI 생성 연습문제를 구분합니다.</b> 이 앱은 출처가 확인되지 않은 문제를 기출로 표시하지 않습니다. 실제 기출은 직접 확인한 출처(시험명·연도·기관·문항 번호·출처 링크)와 함께 아래 "기출문제 등록"으로 추가한 문항만 사용하며, 등록한 계정에서만 보입니다.</div>
    <div class="card form-card">
      <div class="field"><label>시험</label><div class="seg" data-name="exam" data-multi="1"><button type="button" data-v="all" class="on">전체</button>${EXAMS.map((e) => `<button type="button" data-v="${e}">${e}</button>`).join('')}</div></div>
      <div class="grid3">
        <div class="field"><label>연도</label><select id="fYear">${opt(years)}</select></div>
        <div class="field"><label>시험명</label><select id="fName">${opt(names)}</select></div>
        <div class="field"><label>기관명</label><select id="fOrg">${opt(orgs)}</select></div>
        <div class="field"><label>영역</label><select id="fArea">${opt([])}${AREAS.map((a) => `<option value="${a.id}">${a.name}</option>`).join('')}</select></div>
        <div class="field"><label>세부 유형</label><select id="fType"><option value="">전체</option></select></div>
        <div class="field"><label>난이도</label><select id="fDiff"><option value="">전체</option>${[1, 2, 3, 4, 5].map((d) => `<option value="${d}">${'★'.repeat(d)}</option>`).join('')}</select></div>
        <div class="field"><label>문제 수</label><input type="number" id="fCount" value="10" min="1" max="100"></div>
      </div>
      ${modePicker()}
      <p id="matchInfo" class="match"></p>
      <button class="btn primary block" id="goReal">실제 기출 풀기</button>
      <button class="btn block" id="goAi">같은 조건의 AI 생성 연습문제 풀기 <span class="badge ai">AI 생성</span></button>
    </div>
    <div class="card"><h3>기출문제 등록</h3>
      <p class="muted small">직접 확보한 기출문항을 JSON으로 등록합니다(출처 필수). 시험명, 연도, 문항 번호, 출처를 입력하지 않은 문항은 거부됩니다. 저작권이 있는 자료는 개인 학습 범위에서만 사용하세요.</p>
      <details><summary>JSON 형식 보기</summary><pre class="code">[{
  "exam": "PSAT",            // NCS | PSAT | 공기업·공공기관
  "examName": "5급 공채 1차", "year": 2023, "org": "인사혁신처", "number": 12,
  "sourceUrl": "https://… (출처)",
  "type": "data.table",      // 세부 유형 ID (설정 > 유형 ID 목록)
  "diff": 3, "stem": "문제", "passage": "지문(선택)",
  "choices": ["①", "②", "③", "④", "⑤"], "answer": 2,  // 0부터 시작
  "explanation": "해설(선택)"
}]</pre></details>
      <input type="file" id="importFile" accept=".json,application/json">
      <p class="muted small">등록된 실제 기출: <b>${recs.length}</b>문항</p>
    </div>
  </main>`;
  const root = $('.form-card', app); bindSegs(root);
  const fArea = $('#fArea', app), fType = $('#fType', app);
  fArea.addEventListener('change', () => { fType.innerHTML = `<option value="">전체</option>${Object.values(TYPES).filter((t) => t.area === fArea.value).map((t) => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}`; refresh(); });
  const filter = () => {
    const ex = segVals(root, 'exam').filter((v) => v !== 'all');
    return recs.filter((r) => (!ex.length || ex.includes(r.exam)) && (!$('#fYear', app).value || String(r.year) === $('#fYear', app).value) && (!$('#fName', app).value || r.examName === $('#fName', app).value) && (!$('#fOrg', app).value || r.org === $('#fOrg', app).value) && (!fArea.value || TYPES[r.type]?.area === fArea.value) && (!fType.value || r.type === fType.value) && (!$('#fDiff', app).value || String(r.diff) === $('#fDiff', app).value));
  };
  const refresh = () => { const n = filter().length; $('#matchInfo', app).innerHTML = n ? `조건에 맞는 실제 기출 <b>${n}</b>문항` : '조건에 맞는 실제 기출문항이 없습니다. 기출을 등록하거나, 같은 조건의 <b>AI 생성 연습문제</b>로 풀 수 있습니다.'; $('#goReal', app).disabled = !n; };
  root.addEventListener('change', refresh); root.addEventListener('segchange', refresh); refresh();
  $('#goReal', app).addEventListener('click', () => {
    const pool = filter().sort(() => Math.random() - 0.5).slice(0, Number($('#fCount', app).value) || 10);
    const qs = pool.map((r) => makeCustom(r));
    const id = createSet({ kind: 'past', title: `실제 기출 ${qs.length}문제`, mode: segVal(root, 'mode'), qs });
    nav(`#/solve/${id}`);
  });
  $('#goAi', app).addEventListener('click', () => {
    const count = Number($('#fCount', app).value) || 10;
    const typesSel = fType.value ? [fType.value] : null;
    const qs = buildRandomSet({ count, areas: fArea.value ? [fArea.value] : [], mode: $('#fDiff', app).value ? 'diff' : 'adaptive', diff: Number($('#fDiff', app).value), types: typesSel });
    const id = createSet({ kind: 'random', title: `AI 생성 연습문제 ${qs.length}문제`, mode: segVal(root, 'mode'), qs });
    nav(`#/solve/${id}`);
  });
  $('#importFile', app).addEventListener('change', async (e) => {
    const f = e.target.files[0]; if (!f) return;
    try {
      const arr = JSON.parse(await f.text()); if (!Array.isArray(arr)) throw new Error('배열 형식이어야 합니다.');
      let ok = 0; const errs = [];
      arr.forEach((it, i) => {
        const miss = ['exam', 'year', 'sourceUrl', 'stem', 'choices', 'answer', 'type'].filter((k) => it[k] === undefined || it[k] === '');
        if (miss.length) { errs.push(`${i + 1}번째: ${miss.join(', ')} 누락`); return; }
        if (!EXAMS.includes(it.exam)) { errs.push(`${i + 1}번째: exam 값 오류`); return; }
        if (!TYPES[it.type]) { errs.push(`${i + 1}번째: type ID 오류`); return; }
        if (!Array.isArray(it.choices) || it.choices.length < 2 || !(it.answer >= 0 && it.answer < it.choices.length)) { errs.push(`${i + 1}번째: 선택지/정답 오류`); return; }
        const id = uid();
        put('customq', id, { id, exam: it.exam, examName: it.examName || '', year: Number(it.year), org: it.org || '', number: it.number || '', sourceUrl: String(it.sourceUrl), type: it.type, diff: Math.min(5, Math.max(1, Number(it.diff) || 3)), stem: String(it.stem), passage: it.passage ? String(it.passage) : '', choices: it.choices.map(String), answer: Number(it.answer), explanation: it.explanation ? String(it.explanation) : '' });
        ok++;
      });
      toast(`${ok}문항 등록${errs.length ? `, ${errs.length}문항 거부` : ''}`);
      if (errs.length) console.warn(errs);
      past({ app, header, nav });
    } catch (ex) { toast(`가져오기 실패: ${ex.message}`, 'err'); }
  });
}

// ---------- 실전 모의고사 ----------
export function mock({ app, header, nav }) {
  const defs = { num: [10, 15], data: [10, 20], lang: [10, 15], logic: [5, 8], solve: [5, 10], situ: [5, 8] };
  app.innerHTML = `${header('실전 모의고사', '#/')}
  <main class="page narrow">
    <div class="card form-card">
      <p class="muted">영역별 문제 수와 시간을 정하면 영역 순서대로 진행됩니다. 영역 시간이 끝나면 다음 영역으로 자동 이동하고, 전체 시험 시간이 끝나면 자동 제출됩니다.</p>
      <table class="list mock-table"><tr><th>포함</th><th>영역</th><th>문제 수</th><th>영역 시간(분)</th></tr>
      ${AREAS.map((a) => `<tr><td><input type="checkbox" data-a="${a.id}" checked></td><td>${a.name}</td><td><input type="number" min="1" max="40" value="${defs[a.id][0]}" data-c="${a.id}"></td><td><input type="number" min="1" max="120" value="${defs[a.id][1]}" data-m="${a.id}"></td></tr>`).join('')}</table>
      <div class="field"><label>전체 시험시간(분)</label><input type="number" id="total" min="5" max="300"><span class="muted small" id="totInfo"></span></div>
      <button class="btn primary block" id="go">모의고사 시작</button>
    </div>
    <div class="card"><h3>지난 모의고사</h3>${list('set').filter((s) => s.kind === 'mock' && s.status === 'done').sort((a, b) => b.finished - a.finished).slice(0, 10).map((s) => `<a class="row-link" href="#/result/${s.id}"><span>${esc(s.title)}</span><span class="muted">${s.result ? `${s.result.correct}/${s.result.n} · ${pct(s.result.acc)} · ${dur(s.result.ms)}` : ''}</span><span class="go">성적 분석 ›</span></a>`).join('') || '<p class="muted">기록이 없습니다.</p>'}</div>
  </main>`;
  const calc = () => {
    let m = 0; AREAS.forEach((a) => { if ($(`[data-a="${a.id}"]`, app).checked) m += Number($(`[data-m="${a.id}"]`, app).value) || 0; });
    if (!$('#total', app).dataset.touched) $('#total', app).value = m;
    $('#totInfo', app).textContent = ` 영역 시간 합계 ${m}분`;
  };
  app.querySelector('.form-card').addEventListener('input', (e) => { if (e.target.id === 'total') e.target.dataset.touched = '1'; calc(); });
  calc();
  $('#go', app).addEventListener('click', () => {
    const sections = AREAS.filter((a) => $(`[data-a="${a.id}"]`, app).checked).map((a) => ({ area: a.id, count: Number($(`[data-c="${a.id}"]`, app).value) || 1, minutes: Number($(`[data-m="${a.id}"]`, app).value) || 1 }));
    if (!sections.length) { toast('영역을 하나 이상 선택하세요.', 'err'); return; }
    const total = Number($('#total', app).value) || sections.reduce((s, x) => s + x.minutes, 0);
    const { qs, secs } = buildMock({ sections });
    const n = qs.length;
    const id = createSet({ kind: 'mock', title: `실전 모의고사 ${n}문항 · ${total}분`, mode: 'exam', qs, mock: { secs, total: total * 60, cur: 0 } });
    nav(`#/solve/${id}`);
  });
}
