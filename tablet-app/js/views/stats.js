// 성과 분석 대시보드
import { list, onChange } from '../store.js';
import { attempts, summarize, groupBy, studyByDay, startOfDay, abilities, levelOf, reviewInfo, DAY, AREAS, AREA, GROUPS, TYPES } from '../engine.js';
import { lineChart, barChart, heatmap } from '../charts.js';
import { $, esc, dur, pct, dateStr, stars } from '../ui.js';

const H = 3600000;
export function stats({ app, header }) {
  let period = 'day';
  const draw = () => {
    const atts = attempts();
    const byDay = studyByDay(atts);
    const now = Date.now(); const t0 = startOfDay();
    const sumRange = (from) => atts.filter((a) => a.at >= from).reduce((s, a) => s + a.ms, 0);
    const weekStart = t0 - ((new Date(t0).getDay() + 6) % 7) * DAY;
    const monthStart = new Date(new Date(t0).getFullYear(), new Date(t0).getMonth(), 1).getTime();
    const total = summarize(atts);
    const days = byDay.size;
    // 기간별 시리즈
    let labels = [], timeV = [], accV = [], cntV = [];
    if (period === 'day') {
      for (let i = 13; i >= 0; i--) { const d = t0 - i * DAY; const v = byDay.get(d); labels.push(dateStr(d).slice(5)); timeV.push(v ? +(v.ms / 60000).toFixed(1) : 0); accV.push(v ? +(v.c / v.n * 100).toFixed(1) : null); cntV.push(v ? v.n : 0); }
    } else if (period === 'week') {
      for (let i = 11; i >= 0; i--) { const s = weekStart - i * 7 * DAY, e = s + 7 * DAY; const arr = atts.filter((a) => a.at >= s && a.at < e); const sm = summarize(arr); labels.push(dateStr(s).slice(5)); timeV.push(+(sm.ms / 60000).toFixed(1)); accV.push(sm.acc == null ? null : +(sm.acc * 100).toFixed(1)); cntV.push(sm.n); }
    } else {
      const base = new Date(t0);
      for (let i = 11; i >= 0; i--) { const s = new Date(base.getFullYear(), base.getMonth() - i, 1).getTime(), e = new Date(base.getFullYear(), base.getMonth() - i + 1, 1).getTime(); const arr = atts.filter((a) => a.at >= s && a.at < e); const sm = summarize(arr); labels.push(`${new Date(s).getMonth() + 1}월`); timeV.push(+(sm.ms / 60000).toFixed(1)); accV.push(sm.acc == null ? null : +(sm.acc * 100).toFixed(1)); cntV.push(sm.n); }
    }
    const areaRows = AREAS.map((a) => ({ a, ...summarize(atts.filter((x) => x.area === a.id)) }));
    const diffRows = [1, 2, 3, 4, 5].map((d) => ({ d, ...summarize(atts.filter((x) => x.diff === d)) }));
    const tByType = groupBy(atts, 'type');
    const heatRows = GROUPS.flatMap((g) => g.types.map((t) => TYPES[t.id])).filter((t) => tByType[t.id]).map((t) => {
      const arr = tByType[t.id];
      return { label: `${AREA[t.area].short} · ${t.name}`, cells: [1, 2, 3, 4, 5].map((d) => { const s = summarize(arr.filter((a) => a.diff === d)); return { v: s.acc, tip: s.n ? `${esc(t.name)} ★${d}<br>정답률 <b>${pct(s.acc)}</b> (${s.correct}/${s.n})` : '' }; }).concat([{ v: summarize(arr).acc, tip: `${esc(t.name)} 전체<br>정답률 <b>${pct(summarize(arr).acc)}</b> (${arr.length}문제)` }]) };
    });
    const repeat = Object.values(reviewInfo(atts)).filter((r) => r.wrongCount >= 2).sort((a, b) => b.wrongCount - a.wrongCount).slice(0, 8);
    const lts = list('leveltest').sort((a, b) => a.at - b.at);
    const ab = abilities(atts);
    const inT = atts.filter((a) => a.ms / 1000 <= a.rec), outT = atts.filter((a) => a.ms / 1000 > a.rec);

    app.innerHTML = `${header('성과 분석', '#/')}
    <main class="page">
      <h3 class="sec-title">학습량</h3>
      <div class="tiles">
        <div class="tile"><span>오늘 공부시간</span><b>${dur(sumRange(t0))}</b></div>
        <div class="tile"><span>이번 주 공부시간</span><b>${dur(sumRange(weekStart))}</b></div>
        <div class="tile"><span>이번 달 공부시간</span><b>${dur(sumRange(monthStart))}</b></div>
        <div class="tile"><span>누적 공부시간</span><b>${dur(total.ms)}</b></div>
        <div class="tile"><span>평균 공부시간(학습일)</span><b>${dur(days ? total.ms / days : 0)}</b></div>
        <div class="tile"><span>총 풀이 문제 수</span><b>${total.n}</b></div>
      </div>
      <h3 class="sec-title">실력</h3>
      <div class="tiles">
        <div class="tile"><span>전체 정답률</span><b>${pct(total.acc)}</b></div>
        <div class="tile"><span>평균 풀이시간</span><b>${dur(total.avgMs)}</b></div>
        <div class="tile"><span>시간 이내 정답률</span><b>${pct(summarize(inT).acc)}</b></div>
        <div class="tile"><span>시간 초과 정답률</span><b>${pct(summarize(outT).acc)}</b></div>
        <div class="tile"><span>반복 오답 문제</span><b>${Object.values(reviewInfo(atts)).filter((r) => r.wrongCount >= 2).length}</b></div>
        <div class="tile"><span>현재 추정 레벨</span><b>${atts.length || lts.length ? `LV ${levelOf(Object.values(ab).reduce((a, b) => a + b, 0) / 6)}` : '—'}</b></div>
      </div>
      <div class="card">
        <div class="card-head"><h3>기간별 추이</h3><div class="seg sm" id="period">${[['day', '일별'], ['week', '주별'], ['month', '월별']].map(([k, n]) => `<button class="${period === k ? 'on' : ''}" data-p="${k}">${n}</button>`).join('')}</div></div>
        <div class="grid2">
          ${barChart({ labels, series: [{ name: '공부시간(분)', values: timeV }], unit: '분', title: '공부시간(분)', h: 220 })}
          ${lineChart({ labels, series: [{ name: '정답률', values: accV }], unit: '%', title: '정답률(%)', yMin: 0, yMax: 100, h: 220 })}
        </div>
        ${barChart({ labels, series: [{ name: '풀이 문제 수', values: cntV, color: '#00b894' }], unit: '문제', title: '풀이 문제 수', h: 180 })}
      </div>
      <div class="grid2">
        <div class="card"><h3>영역별 정답률</h3>${barChart({ labels: areaRows.map((r) => r.a.short), series: [{ name: '정답률', values: areaRows.map((r) => (r.acc == null ? null : +(r.acc * 100).toFixed(1))) }], unit: '%', h: 210, fixedTicks: [0, 20, 40, 60, 80, 100] })}
          <table class="list small"><tr><th>영역</th><th>문제</th><th>정답률</th><th>평균 시간</th><th>추정 레벨</th></tr>${areaRows.map((r) => `<tr><td>${r.a.name}</td><td>${r.n}</td><td>${pct(r.acc)}</td><td>${r.n ? dur(r.avgMs) : '—'}</td><td>LV ${levelOf(ab[r.a.id])}</td></tr>`).join('')}</table></div>
        <div class="card"><h3>난이도별 정답률</h3>${barChart({ labels: diffRows.map((r) => `★${r.d}`), series: [{ name: '정답률', values: diffRows.map((r) => (r.acc == null ? null : +(r.acc * 100).toFixed(1))), color: '#6a4ce2' }], unit: '%', h: 210, fixedTicks: [0, 20, 40, 60, 80, 100] })}
          <table class="list small"><tr><th>난이도</th><th>문제</th><th>정답률</th><th>평균 시간</th></tr>${diffRows.map((r) => `<tr><td>${stars(r.d)}</td><td>${r.n}</td><td>${pct(r.acc)}</td><td>${r.n ? dur(r.avgMs) : '—'}</td></tr>`).join('')}</table></div>
      </div>
      <div class="card"><h3>유형별 취약점 히트맵</h3><p class="muted small">칸의 숫자는 정답률(%)입니다. 붉을수록 취약, 푸를수록 강한 유형입니다. 칸에 마우스를 올리거나 탭하면 문항 수를 볼 수 있습니다.</p>
        ${heatRows.length ? heatmap({ rows: heatRows, cols: ['★1', '★2', '★3', '★4', '★5', '전체'] }) : '<p class="muted">문제를 풀면 유형별 히트맵이 표시됩니다.</p>'}</div>
      <div class="grid2">
        <div class="card"><h3>레벨 변화</h3>${lts.length ? lineChart({ labels: lts.map((l) => dateStr(l.at).slice(5)), series: [{ name: '종합 레벨', values: lts.map((l) => l.overall) }], yMin: 1, yMax: 5, h: 200 }) : '<p class="muted">레벨 테스트를 보면 표시됩니다.</p>'}<a class="btn sm" href="#/level">레벨 테스트 이력</a></div>
        <div class="card"><h3>반복 오답</h3>${repeat.length ? `<ul class="plain">${repeat.map((r) => `<li>${AREA[r.area].short} · ${esc(TYPES[r.type].name)} <span class="pill no">${r.wrongCount}회</span> <span class="muted small">${r.mastered ? '복습 완료' : `다음 복습 ${dateStr(r.due)}`}</span></li>`).join('')}</ul>` : '<p class="muted">반복해서 틀린 문제가 없습니다.</p>'}<a class="btn sm" href="#/wrong">오답노트</a></div>
      </div>
    </main>`;
    $('#period', app).addEventListener('click', (e) => { const b = e.target.closest('[data-p]'); if (b) { period = b.dataset.p; draw(); } });
  };
  draw();
  return onChange((ev) => { if (ev.type === 'remote') draw(); });
}
