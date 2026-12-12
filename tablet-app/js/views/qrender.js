// 문제·해설 렌더링 (풀이 화면과 해설 화면 공용)
import { esc, stars, secDur, qno } from '../ui.js';
import { renderQChart, renderTable } from '../charts.js';
import { AREA, TYPES, GROUP } from '../taxonomy.js';
import { recOf } from '../engine.js';
import { CIRCLED } from '../bank/core.js';

export function qMeta(q, i) {
  const t = TYPES[q.type];
  const groupName = GROUP[t.group].name;
  const area = AREA[q.area].name;
  const typeLabel = groupName === area || groupName === AREA[q.area].name ? t.name : `${groupName} · ${t.name}`;
  return `<span class="qno">문제 ${qno(i)}</span><span class="sep">|</span><span>${esc(area)} · ${esc(typeLabel)}</span><span class="sep">|</span>${stars(q.diff)}<span class="rec">권장 ${secDur(recOf(q))}</span>`;
}

export function sourceBadge(q) {
  return q.source?.kind === 'real'
    ? `<span class="badge real" title="출처가 확인된 실제 기출문제">${esc(q.source.label)}</span>`
    : '<span class="badge ai" title="실제 시험 문제가 아닌 AI 생성 연습문제입니다">AI 생성 연습문제</span>';
}

export function questionBody(q) {
  return `<div class="qbody">
    <div class="qsrc">${sourceBadge(q)}</div>
    ${q.passage || ''}
    ${renderTable(q.table)}
    ${renderQChart(q.chart)}
    <div class="stem">${q.stem}</div>
  </div>`;
}

/** state: { selected, reveal(bool) } */
export function choiceList(q, { selected = -1, reveal = false, disabled = false } = {}) {
  return `<ol class="choices ${q.choiceClass || ''}">${q.choices.map((c, i) => {
    let cls = '';
    if (selected === i) cls += ' sel';
    if (reveal && i === q.answer) cls += ' correct';
    if (reveal && selected === i && i !== q.answer) cls += ' wrong';
    return `<li><button class="choice${cls}" data-choice="${i}" ${disabled ? 'disabled' : ''} aria-pressed="${selected === i}"><span class="cn">${CIRCLED[i]}</span><span class="ct">${c}</span>${reveal && i === q.answer ? '<span class="tag ok">정답</span>' : ''}${reveal && selected === i && i !== q.answer ? '<span class="tag no">내 답</span>' : ''}</button></li>`;
  }).join('')}</ol>`;
}

export function explanation(q, selected) {
  const e = q.expl;
  const sec = (title, body, cls = '') => (body ? `<section class="ex-sec ${cls}"><h4>${title}</h4><div>${body}</div></section>` : '');
  const correct = selected === q.answer;
  const head = selected == null ? '' : `<div class="verdict ${correct ? 'ok' : 'no'}">${correct ? '정답입니다' : selected < 0 ? '미응답' : '오답입니다'} · 정답 ${CIRCLED[q.answer]}${selected >= 0 && !correct ? ` (내 답 ${CIRCLED[selected]})` : ''}</div>`;
  const evidence = e.evidence ? `<blockquote class="evidence">${esc(e.evidence)}</blockquote>` : '';
  const area = q.area;
  const stepTitle = area === 'logic' ? '단계별 풀이 (조건 정리 → 결론)' : area === 'data' ? '단계별 풀이 (수치와 판단 근거)' : area === 'lang' ? '단계별 풀이 (지문 근거)' : '단계별 풀이';
  return `<div class="explain">
    ${head}
    <div class="ex-answer">정답 <b>${CIRCLED[q.answer]}</b> <span class="ct">${q.choices[q.answer]}</span></div>
    ${sec(stepTitle, `${evidence}<ol class="steps">${e.steps.map((s) => `<li>${s}</li>`).join('')}</ol>`)}
    ${sec('선택지별 해설', `<ul class="why">${q.choices.map((c, i) => `<li class="${i === q.answer ? 'ok' : ''}"><b>${CIRCLED[i]}</b> ${i === q.answer ? '<span class="tag ok">정답</span> 조건을 모두 만족합니다.' : esc(e.wrong[i] || '근거가 없는 선택지입니다.')}</li>`).join('')}</ul>`)}
    <div class="ex-grid">
      ${sec('핵심 개념', esc(e.concept))}
      ${sec('사용 공식', esc(e.formula), 'mono')}
      ${sec('빠른 풀이 방법', esc(e.quick))}
      ${sec('시간 단축 팁', esc(e.tip))}
      ${sec('자주 하는 실수', esc(e.mistakes), 'warn')}
      ${sec('다른 풀이 방법', esc(e.alt))}
    </div>
  </div>`;
}
