// 레벨 테스트: 안내·이력, 결과
import { list, get } from '../store.js';
import { buildLevelTest, recommendations, AREAS, AREA, TYPES, LEVEL_NAMES } from '../engine.js';
import { createSet } from '../sets.js';
import { esc, dur, pct, dateStr, dateTimeStr, stars } from '../ui.js';
import { lineChart, barChart } from '../charts.js';
import { accTable } from './result.js';

export function level({ app, params, header, nav }) {
  if (params[0]) return levelResult({ app, id: params[0], header });
  const hist = list('leveltest').sort((a, b) => a.at - b.at);
  const active = list('set').find((s) => s.kind === 'level' && s.status === 'active');
  app.innerHTML = `${header('레벨 테스트', '#/')}
  <main class="page">
    <div class="card hero">
      <h2>레벨 테스트</h2>
      <p>수리능력 · 자료해석 · 언어·독해 · 논리·추론 · 문제해결 · 상황판단 6개 영역에서 <b>영역별 3문항(난이도 ★2·★3·★4), 총 18문항</b>을 풉니다.</p>
      <ul class="plain small"><li>정답률과 풀이시간을 함께 분석해 LEVEL 1(기초) ~ LEVEL 5(고급)로 진단합니다.</li><li>시험 모드로 진행되며 모두 제출한 뒤 결과와 해설을 볼 수 있습니다.</li><li>결과는 날짜별로 보존되어 실력 변화를 비교할 수 있습니다. 언제든 재시험할 수 있습니다.</li></ul>
      ${active ? `<a class="btn primary" href="#/solve/${active.id}">진행 중인 테스트 이어 풀기</a>` : ''}
      <button class="btn ${active ? '' : 'primary'}" id="startLt">${hist.length ? '재시험 보기' : '레벨 테스트 시작'}</button>
      ${!hist.length ? '<a class="btn ghost" href="#/">나중에 하기</a>' : ''}
    </div>
    ${hist.length ? `<div class="card"><h3>레벨 변화</h3>
      ${lineChart({ labels: hist.map((h) => dateStr(h.at).slice(5)), series: [{ name: '종합', values: hist.map((h) => h.overall) }, ...AREAS.map((a) => ({ name: a.short, values: hist.map((h) => h.areas[a.id]?.level ?? null), color: a.color }))], yMin: 1, yMax: 5, unit: '' })}
      <table class="list"><tr><th>응시일</th><th>종합</th>${AREAS.map((a) => `<th>${a.short}</th>`).join('')}<th>정답률</th><th></th></tr>
      ${hist.slice().reverse().map((h) => `<tr><td>${dateTimeStr(h.at)}</td><td><b>LV ${h.overall}</b></td>${AREAS.map((a) => `<td>${h.areas[a.id]?.level ?? '—'}</td>`).join('')}<td>${pct(h.acc)}</td><td><a href="#/level/${h.id}">결과 보기</a></td></tr>`).join('')}</table></div>` : ''}
  </main>`;
  app.querySelector('#startLt').addEventListener('click', () => {
    const qs = buildLevelTest();
    const id = createSet({ kind: 'level', title: `레벨 테스트 (${dateStr(Date.now())})`, mode: 'exam', qs });
    nav(`#/solve/${id}`);
  });
}

function levelResult({ app, id, header }) {
  const r = get('leveltest', id);
  if (!r) { app.innerHTML = `${header('레벨 테스트 결과', '#/level')}<main class="page"><div class="card">결과를 찾을 수 없습니다.</div></main>`; return; }
  const hist = list('leveltest').sort((a, b) => a.at - b.at);
  const prev = hist.filter((h) => h.at < r.at).pop();
  const recs = recommendations(r);
  const areaRows = AREAS.filter((a) => r.areas[a.id]);
  app.innerHTML = `${header('레벨 테스트 결과', '#/level')}
  <main class="page">
    <div class="card level-hero">
      <div class="lv-badge lv${r.overall}"><small>종합</small>LEVEL ${r.overall}<span>${LEVEL_NAMES[r.overall]}</span></div>
      <div>
        <h2>종합 레벨 ${r.overall} · ${LEVEL_NAMES[r.overall]}</h2>
        <p class="muted">${dateTimeStr(r.at)} · 정답률 ${pct(r.acc)} · 평균 풀이시간 ${dur(r.avgMs)}</p>
        ${prev ? `<p>직전 테스트(${dateStr(prev.at)}) 대비 <b>${r.overall - prev.overall > 0 ? `${r.overall - prev.overall}단계 상승` : r.overall === prev.overall ? '동일' : `${prev.overall - r.overall}단계 하락`}</b></p>` : ''}
        <div class="row-actions"><a class="btn" href="#/review/${r.setId}/0">문제·해설 보기</a><a class="btn" href="#/result/${r.setId}">풀이시간 표</a><a class="btn primary" href="#/random">맞춤 문제 풀기</a></div>
      </div>
    </div>
    <div class="card"><h3>영역별 레벨</h3>
      ${barChart({ labels: areaRows.map((a) => a.short), series: [{ name: '레벨', values: areaRows.map((a) => r.areas[a.id].level), color: '#257de0' }], h: 200, yFmt: (v) => (v ? `LV ${v}` : ''), fixedTicks: [0, 1, 2, 3, 4, 5] })}
      <table class="list"><tr><th>영역</th><th>레벨</th><th>정답률</th><th>평균 풀이시간</th>${prev ? '<th>직전 대비</th>' : ''}</tr>
      ${areaRows.map((a) => { const x = r.areas[a.id]; const p = prev?.areas?.[a.id]; return `<tr><td>${a.name}</td><td><b>LV ${x.level}</b> ${LEVEL_NAMES[x.level]}</td><td>${pct(x.acc)}</td><td>${dur(x.avgMs)}</td>${prev ? `<td>${p ? (x.level - p.level > 0 ? `▲${x.level - p.level}` : x.level === p.level ? '—' : `▼${p.level - x.level}`) : ''}</td>` : ''}</tr>`; }).join('')}</table>
    </div>
    <div class="grid2">
      ${accTable('난이도별 성취도', Object.entries(r.byDiff).map(([d, acc]) => ({ label: stars(Number(d)), n: r.nDiff?.[d] ?? '', acc })))}
      <div class="card"><h3>강점과 취약점</h3>
        <p><b class="ok">강점</b> ${r.strengths.length ? r.strengths.map((a) => AREA[a].name).join(', ') : '아직 뚜렷한 강점 영역이 없습니다.'}</p>
        <p><b class="no">취약점</b> ${r.weaknesses.map((a) => AREA[a].name).join(', ')}</p>
      </div>
    </div>
    ${accTable('유형별 정답률', Object.entries(r.byType).map(([t, acc]) => ({ label: `${AREA[TYPES[t].area].short} · ${TYPES[t].name}`, n: r.nType?.[t] ?? '', acc })).sort((a, b) => a.acc - b.acc))}
    <div class="card"><h3>추천 학습 방향</h3><ul class="plain">${recs.map((x) => `<li>${x.area ? `<b>${AREA[x.area].name}</b> — ` : ''}${esc(x.text)}</li>`).join('')}</ul>
      <p class="muted small">이후 "랜덤 문제 → 내 실력 수준에 맞춘 출제"를 선택하면 이 결과를 기준으로 난이도가 자동 조절됩니다.</p></div>
  </main>`;
}
