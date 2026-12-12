import { list, store, onChange } from '../store.js';
import { todaySummary, abilities, overallLevel, weakTypes, attempts, reviewInfo, latestLevelTest, startOfDay, TYPES, AREA, GROUP, LEVEL_NAMES } from '../engine.js';
import { esc, dur, pct, dateTimeStr } from '../ui.js';
import { LOCAL_ONLY } from '../config.js';
import { daysSinceBackup } from '../app.js';

const typeLabel = (t) => { const ty = TYPES[t]; return `${AREA[ty.area].short} · ${ty.name}`; };

export function home({ app, header }) {
  const draw = () => {
    const today = todaySummary();
    const atts = attempts();
    const ab = abilities(atts);
    const lt = latestLevelTest();
    const lvl = lt || atts.length ? overallLevel(ab) : null;
    const recentTypes = [...new Set(atts.slice().reverse().map((a) => a.type))].slice(0, 5);
    const weak = weakTypes(atts, 4);
    const sets = list('set').sort((a, b) => (b.finished || b.created) - (a.finished || a.created));
    const active = sets.filter((s) => s.status === 'active');
    const recent = sets.filter((s) => s.status === 'done').slice(0, 5);
    const rv = Object.values(reviewInfo(atts)).filter((r) => !r.mastered && r.due <= startOfDay() + 864e5 - 1);
    const menu = [
      ['#/past', '기출문제', 'NCS·PSAT·공기업 실제 기출 (출처 확인 문항)', 'm1'],
      ['#/random', '랜덤 문제', '개수·영역·출제 방식 선택', 'm2'],
      ['#/types', '유형별 학습', `6개 영역 ${Object.keys(TYPES).length}개 세부 유형`, 'm3'],
      ['#/level', '레벨 테스트', lt ? `최근 LEVEL ${lt.overall} · 재진단` : '처음이라면 먼저 진단하세요', 'm4'],
      ['#/wrong', '오답노트', rv.length ? `오늘 복습할 문제 ${rv.length}개` : '오답·즐겨찾기·복습 일정', 'm5'],
      ['#/stats', '성과 분석', '학습량·정답률·취약 유형 히트맵', 'm6'],
    ];
    app.innerHTML = `${header('')}
    <main class="page home">
      ${LOCAL_ONLY && atts.length >= 10 && (daysSinceBackup() ?? 99) >= 7 ? `<div class="notice">기록이 이 태블릿에만 저장되어 있습니다. ${daysSinceBackup() == null ? '아직 백업한 적이 없습니다.' : `마지막 백업이 ${daysSinceBackup()}일 전입니다.`} <a href="#/settings"><b>백업 파일 만들기 ›</b></a></div>` : ''}
      ${!lt ? `<div class="banner"><div><b>${store.user.username ? `${esc(store.user.username)}님, ` : ''}환영합니다!</b><p>현재 실력에 맞는 문제를 출제하려면 레벨 테스트(18문항, 약 25분)를 먼저 진행하세요.</p></div><a class="btn primary" href="#/level">레벨 테스트 시작</a></div>` : ''}
      <section class="today">
        <h2>오늘의 학습</h2>
        <div class="tiles">
          <div class="tile"><span>오늘 공부한 시간</span><b>${dur(today.ms)}</b></div>
          <div class="tile"><span>오늘 푼 문제</span><b>${today.n}문제</b></div>
          <div class="tile"><span>오늘 정답률</span><b>${pct(today.acc)}</b></div>
          <div class="tile lv"><span>현재 실력 레벨</span><b>${lvl ? `LEVEL ${lvl}` : '진단 전'}</b>${lvl ? `<small>${LEVEL_NAMES[lvl]}</small>` : ''}</div>
        </div>
      </section>
      ${active.length ? `<section class="card resume"><h3>이어 풀기</h3>${active.slice(0, 3).map((s) => { const done = Object.values(s.answers || {}).filter((x) => x.v >= 0).length; return `<a class="row-link" href="#/solve/${s.id}"><span>${esc(s.title)}</span><span class="muted">${done}/${s.qids.length} 응답 · ${dateTimeStr(s.created)}</span><span class="go">이어서 ›</span></a>`; }).join('')}</section>` : ''}
      <section class="menu-grid">
        ${menu.map(([href, t, d, c]) => `<a class="menu-card ${c}" href="${href}"><b>${t}</b><span>${d}</span></a>`).join('')}
      </section>
      <section class="menu-sub">
        <a href="#/mock">실전 모의고사</a><a href="#/concepts">개념집</a><a href="#/settings">${LOCAL_ONLY ? '목표시간·백업 설정' : '목표시간·계정 설정'}</a>
      </section>
      <div class="grid2">
        <section class="card"><h3>최근 학습한 유형</h3>${recentTypes.length ? `<div class="chips">${recentTypes.map((t) => `<a class="chip" href="#/types/${t}">${esc(typeLabel(t))}</a>`).join('')}</div>` : '<p class="muted">아직 학습 기록이 없습니다.</p>'}</section>
        <section class="card"><h3>취약 유형</h3>${weak.length ? `<ul class="plain">${weak.map((w) => `<li><a href="#/types/${w.type}">${esc(typeLabel(w.type))}</a><span class="muted"> 최근 정답률 ${pct(w.recentAcc)} · 시간초과 ${w.over}/${w.n}</span></li>`).join('')}</ul>` : '<p class="muted">유형별로 2문제 이상 풀면 분석됩니다.</p>'}</section>
      </div>
      <section class="card"><h3>최근 학습 기록</h3>${recent.length ? `<table class="list"><tr><th>세트</th><th>정답률</th><th>풀이시간</th><th>완료</th></tr>${recent.map((s) => `<tr><td><a href="#/result/${s.id}">${esc(s.title)}</a></td><td>${s.result ? `${s.result.correct}/${s.result.n} (${pct(s.result.acc)})` : '—'}</td><td>${s.result ? dur(s.result.ms) : '—'}</td><td class="muted">${dateTimeStr(s.finished)}</td></tr>`).join('')}</table>` : '<p class="muted">완료한 세트가 없습니다.</p>'}</section>
    </main>`;
  };
  draw();
  const off = onChange((ev) => { if (ev.type === 'remote' || ev.type === 'load') draw(); });
  return off;
}
