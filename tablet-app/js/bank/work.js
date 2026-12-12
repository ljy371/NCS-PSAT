// 문제해결능력 · 상황판단 문제 생성기와 사례형 문항
import { buildChoices, fmt, ALPHA, round } from './core.js';

const G = {};
const tbl = (head, rows) => `<table class="qtable"><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.map((row) => `<tr>${row.map((c, i) => (i === 0 ? `<th>${c}</th>` : `<td>${c}</td>`)).join('')}</tr>`).join('')}</table>`;

/* ---------------- 상황 분석: 회의 시간 잡기 ---------------- */
G['solve.analysis'] = (r, d) => {
  const slots = ['09:00', '10:00', '11:00', '13:00', '14:00', '15:00', '16:00'];
  const ppl = ['팀장', '김 대리', '이 주임', '박 사원', '최 사원'].slice(0, d >= 3 ? 5 : 4);
  for (let t = 0; t < 200; t++) {
    const busy = ppl.map(() => new Set(r.sample(slots.map((_, i) => i), r.int(2, 4))));
    const dur = d >= 4 ? 2 : 1;
    const ok = [];
    for (let i = 0; i + dur <= slots.length; i++) {
      if (dur === 2 && i === 2) continue; // 점심시간(12시) 사이로 연속 불가
      let free = true; for (let k = 0; k < dur; k++) if (busy.some((b) => b.has(i + k))) free = false;
      if (free) ok.push(i);
    }
    if (ok.length !== 1) continue;
    const ans = slots[ok[0]];
    const rows = ppl.map((p, k) => [p, ...slots.map((_, i) => (busy[k].has(i) ? '일정' : ''))]);
    return {
      stem: `다음은 팀원들의 내일 일정표이다. 전원이 참석하는 ${dur}시간짜리 회의를 잡으려 할 때 회의 시작 시각으로 가능한 것은? (12:00~13:00은 점심시간이며 회의 불가)${tbl(['구분', ...slots], rows)}`,
      ...buildChoices(r, ans, slots.filter((s) => s !== ans).map((s) => { const i = slots.indexOf(s); const who = ppl.filter((_, k) => { for (let q = 0; q < dur; q++) if (busy[k].has(i + q)) return true; return false; }); return { v: s, why: who.length ? `${who.join(', ')}의 일정과 겹칩니다.` : '연속된 시간을 확보할 수 없습니다(점심시간 또는 업무 종료).' }; })),
      steps: ['각 시간대별로 일정이 있는 사람을 확인하고 모두 비어 있는 시간대를 찾습니다.', `${ans}부터 ${dur}시간 동안 전원이 비어 있습니다.`],
    };
  }
  return G['solve.cond'](r, d);
};

/* ---------------- 조건 분석: 조건을 모두 만족하는 제품 ---------------- */
G['solve.cond'] = (r, d) => {
  const names = ['A', 'B', 'C', 'D', 'E'].map((x) => `${x} 제품`);
  for (let t = 0; t < 300; t++) {
    const items = names.map(() => ({ price: r.int(60, 140) * 10, weight: round(r.int(10, 25) / 10, 1), bat: r.int(6, 16), score: round(r.int(30, 50) / 10, 1) }));
    const P = r.int(90, 120) * 10, W = round(r.int(14, 20) / 10, 1), B = r.int(9, 12), S = 4.0;
    const conds = [(x) => x.price <= P, (x) => x.weight <= W, (x) => x.bat >= B];
    if (d >= 3) conds.push((x) => x.score >= S);
    const ok = items.map((x) => conds.every((c) => c(x)));
    if (ok.filter(Boolean).length !== 1) continue;
    const ai = ok.indexOf(true);
    const condText = [`가격 ${fmt(P)}천 원 이하`, `무게 ${W}kg 이하`, `배터리 ${B}시간 이상`, ...(d >= 3 ? ['평점 4.0 이상'] : [])];
    return {
      stem: `다음 조건을 모두 만족하는 노트북을 구매하려고 한다. 구매할 제품은?<ul class="conds">${condText.map((c) => `<li>${c}</li>`).join('')}</ul>${tbl(['제품', '가격(천 원)', '무게(kg)', '배터리(시간)', '평점'], items.map((x, i) => [names[i], fmt(x.price), x.weight, x.bat, x.score]))}`,
      ...buildChoices(r, names[ai], names.map((n, i) => ({ n, i })).filter((x) => x.i !== ai).map(({ n, i }) => { const it = items[i]; const fail = []; if (it.price > P) fail.push('가격'); if (it.weight > W) fail.push('무게'); if (it.bat < B) fail.push('배터리'); if (d >= 3 && it.score < S) fail.push('평점'); return { v: n, why: `${fail.join(', ')} 조건을 만족하지 않습니다.` }; })),
      steps: ['각 조건을 하나씩 적용하여 탈락하는 제품을 지웁니다.', `모든 조건을 만족하는 제품은 ${names[ai]}뿐입니다.`],
    };
  }
  return null;
};

/* ---------------- 정보 분류: 코드 체계 ---------------- */
G['solve.classify'] = (r, d) => {
  const regions = { SE: '서울', BS: '부산', DG: '대구', IC: '인천', GJ: '광주' };
  const cats = { A: '사무용품', B: '전산장비', C: '가구', D: '차량' };
  const rk = r.pick(Object.keys(regions)), ck = r.pick(Object.keys(cats)), yy = r.int(21, 25), sn = String(r.int(1, 999)).padStart(3, '0');
  const code = `${rk}${yy}${ck}-${sn}`;
  const rule = `<div class="quote">〈물품 관리 코드 체계〉 [지역 2자리][구매연도 끝 2자리][품목 1자리]-[일련번호 3자리]<br>· 지역: ${Object.entries(regions).map(([k, v]) => `${k}(${v})`).join(', ')}<br>· 품목: ${Object.entries(cats).map(([k, v]) => `${k}(${v})`).join(', ')}</div>`;
  const ok = Object.keys(regions).filter((k) => k !== rk), oc = Object.keys(cats).filter((k) => k !== ck);
  return {
    stem: `다음 코드 체계에 따를 때, 20${yy}년 ${regions[rk]}에서 구매한 ${cats[ck]}의 일련번호 ${sn}번 물품 코드는?${rule}`,
    ...buildChoices(r, code, [
      { v: `${r.pick(ok)}${yy}${ck}-${sn}`, why: '지역 코드가 다릅니다.' },
      { v: `${rk}${yy}${r.pick(oc)}-${sn}`, why: '품목 코드가 다릅니다.' },
      { v: `${rk}${yy + 1}${ck}-${sn}`, why: '구매연도가 다릅니다.' },
      { v: `${rk}${ck}${yy}-${sn}`, why: '연도와 품목의 자리 순서가 바뀌었습니다.' },
      { v: `${rk}20${yy}${ck}-${sn}`, why: '연도는 끝 2자리만 사용합니다.' },
    ]),
    steps: [`지역 ${regions[rk]} → ${rk}`, `연도 20${yy} → ${yy}`, `품목 ${cats[ck]} → ${ck}`, `코드: ${code}`],
  };
};

/* ---------------- 우선순위 결정 / 최적 대안 ---------------- */
function weightedTable(r, d, opts) {
  const names = opts.names; const crit = opts.crit; const w = crit.map(() => r.pick([1, 2, 3]));
  for (let t = 0; t < 200; t++) {
    const sc = names.map(() => crit.map(() => r.int(1, 5)));
    const excl = opts.exclude ? names.map(() => r.chance(0.25)) : names.map(() => false);
    const tot = sc.map((row) => row.reduce((s, v, i) => s + v * w[i], 0));
    const valid = tot.map((v, i) => (excl[i] ? -1 : v));
    const best = Math.max(...valid);
    if (valid.filter((v) => v === best).length !== 1) continue;
    const bi = valid.indexOf(best);
    const rawBest = Math.max(...sc.map((row) => row.reduce((a, b) => a + b, 0)));
    return { names, crit, w, sc, excl, tot, bi, rawBest };
  }
  return null;
}
G['solve.priority'] = (r, d) => {
  const T = weightedTable(r, d, { names: ['보고서 작성', '민원 회신', '예산 집행', '교육 준비', '시스템 점검'], crit: ['긴급성', '중요성', '파급효과'] });
  if (!T) return null;
  const rows = T.names.map((n, i) => [n, ...T.sc[i]]);
  return {
    stem: `다음 기준에 따라 업무별 점수를 가중 합산하여 총점이 가장 높은 업무부터 처리하려 한다. 가장 먼저 처리할 업무는?<div class="quote">가중치 — ${T.crit.map((c, i) => `${c} ×${T.w[i]}`).join(', ')}</div>${tbl(['업무', ...T.crit], rows)}`,
    ...buildChoices(r, T.names[T.bi], T.names.map((n, i) => ({ n, i })).filter((x) => x.i !== T.bi).map(({ n, i }) => ({ v: n, why: `총점 ${T.tot[i]}점으로 ${T.names[T.bi]}(${T.tot[T.bi]}점)보다 낮습니다.` }))),
    steps: T.names.map((n, i) => `${n}: ${T.sc[i].map((v, k) => `${v}×${T.w[k]}`).join(' + ')} = ${T.tot[i]}`).concat([`최고점: ${T.names[T.bi]}`]),
    mistakes: '가중치를 적용하지 않고 단순 합산하면 다른 답이 나올 수 있습니다.',
  };
};
G['solve.best'] = (r, d) => {
  const T = weightedTable(r, d, { names: ['갑 업체', '을 업체', '병 업체', '정 업체', '무 업체'], crit: ['가격', '품질', '납기', '사후관리'], exclude: d >= 3 });
  if (!T) return null;
  const rows = T.names.map((n, i) => [n, ...T.sc[i], ...(d >= 3 ? [T.excl[i] ? '미보유' : '보유'] : [])]);
  return {
    stem: `다음 평가표를 바탕으로 가중 총점이 가장 높은 업체와 계약하려 한다.${d >= 3 ? ' 단, 품질인증을 보유하지 않은 업체는 제외한다.' : ''} 계약할 업체는?<div class="quote">가중치 — ${T.crit.map((c, i) => `${c} ×${T.w[i]}`).join(', ')} (각 항목 5점 만점)</div>${tbl(['업체', ...T.crit, ...(d >= 3 ? ['품질인증'] : [])], rows)}`,
    ...buildChoices(r, T.names[T.bi], T.names.map((n, i) => ({ n, i })).filter((x) => x.i !== T.bi).map(({ n, i }) => ({ v: n, why: T.excl[i] ? '품질인증 미보유로 제외됩니다.' : `총점 ${T.tot[i]}점으로 최고점이 아닙니다.` }))),
    steps: [...(d >= 3 ? [`제외: ${T.names.filter((_, i) => T.excl[i]).join(', ') || '없음'}`] : []), ...T.names.map((n, i) => `${n}: ${T.tot[i]}점${T.excl[i] ? ' (제외)' : ''}`), `선정: ${T.names[T.bi]}`],
  };
};

/* ---------------- 의사결정: 기대값 ---------------- */
G['solve.decision'] = (r, d) => {
  for (let t = 0; t < 100; t++) {
    const opts = ['A안', 'B안', 'C안', 'D안'].map(() => { const p = r.pick([20, 30, 40, 50, 60, 70, 80]); const hi = r.int(5, 20) * 10, lo = r.int(-5, 5) * 10; return { p, hi, lo, ev: (p * hi + (100 - p) * lo) / 100 }; });
    const evs = opts.map((o) => o.ev); const mx = Math.max(...evs);
    if (evs.filter((e) => e === mx).length !== 1) continue;
    const bi = evs.indexOf(mx); const names = ['A안', 'B안', 'C안', 'D안'];
    const maxHi = opts.reduce((a, b, i) => (b.hi > opts[a].hi ? i : a), 0);
    return {
      stem: `다음 투자안 중 기대수익이 가장 큰 것을 선택하려 한다. 선택할 투자안은?${tbl(['투자안', '성공 확률', '성공 시 수익(백만 원)', '실패 시 수익(백만 원)'], opts.map((o, i) => [names[i], `${o.p}%`, o.hi, o.lo]))}`,
      ...buildChoices(r, names[bi], names.map((n, i) => ({ n, i })).filter((x) => x.i !== bi).map(({ n, i }) => ({ v: n, why: `기대수익 ${round(opts[i].ev, 1)}백만 원${i === maxHi ? ' (성공 시 수익만 가장 큼)' : ''}` })).concat([{ v: '모든 안의 기대수익이 같다', why: '기대수익이 서로 다릅니다.' }])),
      steps: opts.map((o, i) => `${names[i]}: ${o.p}%×${o.hi} + ${100 - o.p}%×(${o.lo}) = ${round(o.ev, 1)}`).concat([`최대: ${names[bi]}`]),
      mistakes: '성공 시 수익만 보고 판단하면 확률을 무시하게 됩니다.',
    };
  }
  return null;
};

/* ---------------- 자원 배분: 예산 내 효과 최대 ---------------- */
G['solve.resource'] = (r, d) => {
  const names = ['홍보 캠페인', '교육 프로그램', '시설 개선', '시스템 구축', '현장 점검'];
  for (let t = 0; t < 200; t++) {
    const P = names.map(() => ({ c: r.int(2, 9) * 10, e: r.int(10, 60) }));
    const B = r.int(12, 20) * 10;
    let best = null, bestE = -1, cnt = 0;
    for (let m = 1; m < 32; m++) {
      const pick = names.map((_, i) => (m >> i) & 1);
      const c = P.reduce((s, p, i) => s + (pick[i] ? p.c : 0), 0); if (c > B) continue;
      const e = P.reduce((s, p, i) => s + (pick[i] ? p.e : 0), 0);
      if (e > bestE) { bestE = e; best = pick; cnt = 1; } else if (e === bestE) cnt++;
    }
    if (cnt !== 1) continue;
    const label = (pick) => names.filter((_, i) => pick[i]).join(', ');
    const ans = label(best);
    const wrongs = [];
    for (let m = 1; m < 32 && wrongs.length < 8; m++) {
      const pick = names.map((_, i) => (m >> i) & 1); const lb = label(pick); if (lb === ans) continue;
      const c = P.reduce((s, p, i) => s + (pick[i] ? p.c : 0), 0), e = P.reduce((s, p, i) => s + (pick[i] ? p.e : 0), 0);
      if (pick.filter(Boolean).length < 2) continue;
      wrongs.push({ v: lb, why: c > B ? `비용 ${c}백만 원으로 예산(${B})을 초과합니다.` : `효과 합 ${e}로 최대(${bestE})보다 작습니다.` });
    }
    return {
      stem: `예산 ${B}백만 원으로 다음 사업 중 일부를 선택하여 효과 점수의 합을 최대로 하려 한다. 선택할 사업의 조합은? (각 사업은 한 번만 선택 가능)${tbl(['사업', '비용(백만 원)', '효과 점수'], names.map((n, i) => [n, P[i].c, P[i].e]))}`,
      ...buildChoices(r, ans, r.shuffle(wrongs)),
      steps: ['효과 대비 비용(효율)이 높은 사업부터 검토하되, 예산 한도 내 조합을 비교합니다.', `최적 조합: ${ans} (효과 합 ${bestE})`],
      alt: '보기에 제시된 조합만 비용·효과를 계산해 비교하면 빠릅니다.',
    };
  }
  return null;
};

/* ---------------- 상황판단: 규정 이해 / 규정 적용 / 업무 우선순위 ---------------- */
G['situ.law'] = (r, d) => {
  const day = r.pick([20000, 25000, 30000]), lodgeS = r.pick([100000, 120000]), lodgeO = r.pick([70000, 80000]), meal = r.pick([20000, 25000]);
  const rule = `<div class="quote">〈출장비 지급 규정〉<br>제1조(일비) 출장 1일당 ${fmt(day)}원을 지급한다. 다만, 공용차량을 이용한 경우 일비의 절반을 지급한다.<br>제2조(숙박비) 실비로 지급하되 1박당 서울 ${fmt(lodgeS)}원, 그 밖의 지역 ${fmt(lodgeO)}원을 상한으로 한다.<br>제3조(식비) 출장 1일당 ${fmt(meal)}원을 지급한다.<br>제4조 당일 출장의 경우 숙박비를 지급하지 않는다.</div>`;
  const cases = [];
  const mk = (want) => {
    const days = r.int(1, 3), seoul = r.chance(0.5), car = r.chance(0.4), actual = r.int(6, 13) * 10000;
    const lodge = days === 1 ? 0 : (days - 1) * Math.min(actual, seoul ? lodgeS : lodgeO);
    const total = days * (car ? day / 2 : day) + lodge + days * meal;
    const shown = want ? total : total + r.pick([-1, 1]) * r.pick([10000, day / 2, meal]);
    return { text: `${seoul ? '서울' : '대전'}으로 ${days === 1 ? '당일' : `${days - 1}박 ${days}일`} 출장(${car ? '공용차량' : '대중교통'} 이용${days > 1 ? `, 숙박 실비 1박 ${fmt(actual)}원` : ''})을 다녀온 경우 총 ${fmt(shown)}원을 받는다.`, truth: shown === total, calc: `일비 ${days}×${fmt(car ? day / 2 : day)} + 숙박 ${fmt(lodge)} + 식비 ${days}×${fmt(meal)} = ${fmt(total)}원` };
  };
  const right = mk(true);
  const wrongs = []; for (let t = 0; t < 20 && wrongs.length < 4; t++) { const c = mk(false); if (!c.truth && !wrongs.some((w) => w.v === c.text)) wrongs.push({ v: c.text, why: `실제 지급액: ${c.calc}` }); }
  return { stem: `다음 규정에 따를 때 옳은 것은?${rule}`, ...buildChoices(r, right.text, wrongs), steps: ['일비(차량 이용 시 절반) + 숙박비(상한과 실비 중 작은 값, 당일 출장 제외) + 식비를 합산합니다.', `정답 계산: ${right.calc}`], mistakes: '숙박비는 "박" 수, 일비·식비는 "일" 수로 계산해야 합니다.' };
};

G['situ.apply'] = (r, d) => {
  const wage = r.int(12, 20) * 1000; const wk = r.int(3, 12), hol = r.int(0, 8), cap = r.pick([12, 15]);
  const wkAdj = Math.min(wk, cap);
  const pay = wage * 1.5 * wkAdj + wage * 2 * hol;
  return {
    stem: `다음 규정에 따라 갑의 이번 달 초과근무수당을 계산하면?<div class="quote">〈초과근무수당 규정〉<br>· 평일 초과근무: 시간당 통상임금의 1.5배를 지급하되, 월 ${cap}시간까지만 인정한다.<br>· 휴일 근무: 시간당 통상임금의 2배를 지급하며, 인정 시간 상한을 두지 않는다.</div><div class="quote">갑의 시간당 통상임금: ${fmt(wage)}원 / 평일 초과근무 ${wk}시간, 휴일 근무 ${hol}시간</div>`,
    ...buildChoices(r, pay, [
      { v: wage * 1.5 * wk + wage * 2 * hol, why: `평일 초과근무 상한(${cap}시간)을 적용하지 않은 값입니다.` },
      { v: wage * 1.5 * (wkAdj + hol), why: '휴일 근무에도 1.5배를 적용한 값입니다.' },
      { v: wage * 2 * (wkAdj + hol), why: '평일 초과근무에도 2배를 적용한 값입니다.' },
      { v: wage * (wkAdj + hol), why: '가산율을 적용하지 않은 값입니다.' },
    ], { fmt: (v) => `${fmt(v)}원` }),
    steps: [`평일: min(${wk}, ${cap}) = ${wkAdj}시간 × ${fmt(wage)} × 1.5 = ${fmt(wage * 1.5 * wkAdj)}원`, `휴일: ${hol}시간 × ${fmt(wage)} × 2 = ${fmt(wage * 2 * hol)}원`, `합계 ${fmt(pay)}원`],
  };
};

G['situ.task'] = (r, d) => {
  const tasks = r.sample(['예산안 검토', '보도자료 작성', '회의록 정리', '민원 답변', '자료 취합', '현장 점검 보고'], 5);
  for (let t = 0; t < 100; t++) {
    const info = tasks.map((n) => ({ n, due: r.int(1, 4), imp: r.pick(['상', '중', '하']) }));
    const impV = { 상: 3, 중: 2, 하: 1 };
    const sorted = info.slice().sort((a, b) => a.due - b.due || impV[b.imp] - impV[a.imp]);
    // 완전 동률 방지
    let tie = false; for (let i = 1; i < sorted.length; i++) if (sorted[i].due === sorted[i - 1].due && sorted[i].imp === sorted[i - 1].imp) tie = true;
    if (tie) continue;
    const k = r.int(2, 4); const ans = sorted[k - 1].n;
    return {
      stem: `업무 처리 원칙이 "① 마감이 빠른 업무 먼저, ② 마감이 같으면 중요도가 높은 업무 먼저"일 때, ${k}번째로 처리할 업무는?${tbl(['업무', '마감(일 후)', '중요도'], info.map((x) => [x.n, `${x.due}일 후`, x.imp]))}`,
      ...buildChoices(r, ans, info.filter((x) => x.n !== ans).map((x) => ({ v: x.n, why: `${sorted.indexOf(x) + 1}번째로 처리할 업무입니다.` }))),
      steps: [`처리 순서: ${sorted.map((x) => x.n).join(' → ')}`, `${k}번째 = ${ans}`],
    };
  }
  return null;
};

/* ---------------- 사례형 문항 (직접 작성, AI 생성 연습문제) ---------------- */
// c: [보기, 오답 이유(정답은 null)]
export const STATIC = [
  { type: 'solve.cause', diff: 2, stem: '최근 A센터의 민원 처리 기간이 평균 3일에서 7일로 늘었다. 조사 결과 민원 접수량은 이전과 비슷했으나, 지난달 새 전산시스템 도입 이후 담당자들이 같은 내용을 두 시스템에 이중으로 입력하고 있는 것으로 나타났다. 처리 기간 증가의 근본 원인으로 가장 적절한 것은?', c: [['신·구 시스템 병행으로 인한 이중 입력 업무', null], ['민원 접수량의 급격한 증가', '접수량은 이전과 비슷하다고 했습니다.'], ['담당자의 업무 숙련도 부족', '제시된 자료에서 근거를 찾을 수 없습니다.'], ['민원인의 서류 미비', '언급되지 않은 원인입니다.'], ['센터의 근무 시간 단축', '언급되지 않은 원인입니다.']], steps: ['현상: 처리 기간 증가', '변하지 않은 요인(접수량)은 원인에서 제외', '변화한 요인: 새 시스템 도입 후 이중 입력 → 근본 원인'] },
  { type: 'solve.cause', diff: 3, stem: 'B공사의 고객 만족도 조사에서 "안내 정보 부족" 불만이 크게 늘었다. 같은 기간 홈페이지 개편으로 자주 묻는 질문(FAQ) 메뉴가 3단계 하위 메뉴로 이동하였고, 콜센터 문의 중 FAQ에 이미 답이 있는 문의 비중이 40%에서 65%로 증가하였다. 불만 증가의 원인으로 가장 적절한 것은?', c: [['홈페이지 개편으로 FAQ 접근성이 낮아진 것', null], ['콜센터 상담원의 불친절', '불만 유형은 "안내 정보 부족"입니다.'], ['FAQ 답변 내용의 부정확성', 'FAQ에 이미 답이 있는 문의가 늘었으므로 내용보다 접근성 문제입니다.'], ['고객 수의 감소', '고객 수는 언급되지 않습니다.'], ['요금 인상', '언급되지 않은 요인입니다.']], steps: ['FAQ에 답이 있는데도 문의가 늘었다 → 고객이 FAQ를 찾지 못함', '같은 시기 FAQ가 깊은 메뉴로 이동 → 접근성 저하가 원인'] },
  { type: 'solve.cause', diff: 4, stem: 'C사 물류창고의 출고 오류율이 1%에서 4%로 증가하였다. 오류는 주로 오후 교대 직후 2시간 동안 발생했고, 해당 시간대에는 신규 단기 인력이 집중 투입되었다. 또한 같은 시기 제품 포장 디자인이 비슷한 신제품 3종이 추가되었다. 오류 증가의 원인을 가장 적절하게 분석한 것은?', c: [['유사 포장 신제품 추가와 숙련도가 낮은 신규 인력 투입이 겹친 것', null], ['오전 근무자의 피로 누적', '오류는 오후 교대 직후에 집중되었습니다.'], ['창고 면적 부족', '언급되지 않은 요인입니다.'], ['신규 인력 투입만이 유일한 원인', '포장이 유사한 신제품 추가도 함께 고려해야 합니다.'], ['출고 물량 감소', '언급되지 않은 요인입니다.']], steps: ['시간대 집중(오후 교대 직후) + 해당 시간대 신규 인력 집중', '같은 시기 혼동하기 쉬운 신제품 추가', '두 요인이 결합된 복합 원인'] },
  { type: 'solve.solution', diff: 2, stem: '회의가 자주 예정 시간을 넘기는 원인을 분석한 결과, 안건이 사전에 공유되지 않아 회의 중에 자료를 처음 검토하는 경우가 많았다. 가장 적절한 해결 방안은?', c: [['회의 하루 전까지 안건과 자료를 참석자에게 공유한다.', null], ['회의 참석자 수를 늘린다.', '원인(사전 공유 부족)과 무관하며 시간이 더 늘 수 있습니다.'], ['회의 장소를 더 넓은 곳으로 옮긴다.', '원인과 무관합니다.'], ['회의 횟수를 늘린다.', '근본 원인을 해결하지 못합니다.'], ['회의록 작성을 생략한다.', '원인과 무관하며 기록 관리에 문제가 생깁니다.']], steps: ['원인: 안건·자료 사전 미공유', '대응: 사전 공유 → 회의 중 검토 시간 감소'] },
  { type: 'solve.solution', diff: 3, stem: 'D기관은 신입 직원의 1년 내 퇴사율이 높아 원인을 조사하였다. 퇴사자 면담 결과 "업무 범위를 알려 주는 사람이 없었다", "질문할 선임이 정해져 있지 않았다"는 응답이 가장 많았다. 가장 적절한 해결 방안은?', c: [['신입 직원마다 담당 멘토를 지정하고 업무 안내서를 제공한다.', null], ['신입 직원의 초봉을 인상한다.', '면담에서 드러난 원인(안내·질문 창구 부재)과 직접 관련이 없습니다.'], ['채용 인원을 늘린다.', '퇴사 원인을 해결하지 못합니다.'], ['퇴사 시 위약금을 부과한다.', '원인 해결이 아니며 부작용이 큽니다.'], ['신입 직원의 업무량을 늘린다.', '문제를 악화시킬 수 있습니다.']], steps: ['원인: 업무 안내 부재, 질문 창구 부재', '대응: 멘토 지정(질문 창구) + 업무 안내서(업무 범위)'] },
  { type: 'solve.solution', diff: 4, stem: 'E시의 공공자전거 이용률이 낮다. 조사 결과 대여소가 주거지역에 몰려 있고 지하철역 주변에는 거의 없으며, 이용자의 70%가 "지하철역까지 이동"을 주된 이용 목적으로 꼽았다. 예산이 한정되어 있을 때 가장 효과적인 방안은?', c: [['주거지역 일부 대여소를 지하철역 주변으로 재배치한다.', null], ['자전거 수를 두 배로 늘린다.', '대여소 위치 문제를 해결하지 못하고 예산 부담이 큽니다.'], ['이용 요금을 무료로 전환한다.', '위치 불일치라는 원인을 해결하지 못합니다.'], ['자전거 디자인을 교체한다.', '원인과 무관합니다.'], ['주거지역에 대여소를 추가 설치한다.', '이미 몰려 있는 곳에 더하는 것은 비효율적입니다.']], steps: ['원인: 수요(지하철역 이동)와 공급(주거지역 집중)의 불일치', '한정된 예산 → 신규 설치보다 재배치가 효율적'] },
  { type: 'situ.case', diff: 2, stem: 'F공단 직원 갑은 거래 업체 대표로부터 명절 선물로 상품권 30만 원을 받았다. 공단 행동강령은 "직무 관련자로부터 금품을 받아서는 안 되며, 받은 경우 즉시 반환하고 감사부서에 신고해야 한다"고 규정한다. 갑의 행동으로 가장 적절한 것은?', c: [['상품권을 즉시 반환하고 감사부서에 신고한다.', null], ['팀원들과 나누어 사용한다.', '금품 수수 금지 규정 위반입니다.'], ['금액이 크지 않으므로 보관한다.', '금액과 무관하게 수수가 금지됩니다.'], ['반환만 하고 신고는 하지 않는다.', '신고 의무를 이행하지 않았습니다.'], ['다음 계약 시 업체에 혜택을 주어 보답한다.', '부정한 직무 수행입니다.']], steps: ['요건: 직무 관련자로부터 금품 수령', '의무: 즉시 반환 + 감사부서 신고'] },
  { type: 'situ.case', diff: 3, stem: '〈개인정보 처리 지침〉 ① 개인정보는 수집 목적 범위에서만 이용한다. ② 목적 외 이용은 정보주체의 별도 동의가 있는 경우에만 가능하다. — 민원 처리 목적으로 수집한 연락처를 이용하여 기관 행사 홍보 문자를 보내려 한다. 가장 적절한 판단은?', c: [['홍보 문자 발송 전에 정보주체의 별도 동의를 받아야 한다.', null], ['기관이 보유한 정보이므로 자유롭게 이용할 수 있다.', '목적 외 이용 제한 규정에 반합니다.'], ['홍보는 공익 목적이므로 동의가 필요 없다.', '지침에 공익 예외 규정은 없습니다.'], ['문자 대신 전화로 연락하면 문제가 없다.', '이용 수단과 무관하게 목적 외 이용입니다.'], ['민원이 종결되었다면 이용할 수 있다.', '종결 여부와 무관하게 목적 외 이용입니다.']], steps: ['수집 목적: 민원 처리', '이용 목적: 행사 홍보 → 목적 외 이용', '②에 따라 별도 동의 필요'] },
  { type: 'situ.case', diff: 4, stem: '〈물품 구매 규정〉 추정가격 2천만 원 이하는 수의계약, 2천만 원 초과는 경쟁입찰로 한다. 동일 목적의 물품을 나누어 계약하는 분할 계약은 금지한다. — 갑 팀장은 3천만 원 상당의 사무용 의자를 구매하면서 1,500만 원씩 두 번 수의계약하려 한다. 가장 적절한 판단은?', c: [['동일 목적 물품의 분할 계약에 해당하므로 경쟁입찰로 진행해야 한다.', null], ['각 계약이 2천만 원 이하이므로 수의계약이 가능하다.', '분할 계약 금지 규정을 회피하는 것입니다.'], ['두 업체와 각각 계약하면 문제가 없다.', '업체 수와 무관하게 분할 계약입니다.'], ['구매 시기를 한 달 간격으로 나누면 가능하다.', '시기를 나눠도 동일 목적이면 분할 계약입니다.'], ['3천만 원이므로 구매 자체가 금지된다.', '경쟁입찰로 구매할 수 있습니다.']], steps: ['총액 3천만 원 → 경쟁입찰 대상', '1,500만 원 × 2회는 분할 계약 금지 위반'] },
  { type: 'situ.org', diff: 2, stem: '부서 회의에서 새 업무 처리 방식 도입을 논의하던 중, 팀원 간 찬반 의견이 팽팽하게 나뉘었다. 팀장으로서 가장 적절한 의사결정 방법은?', c: [['각 방식의 장단점과 근거 자료를 정리해 공유하고, 기준을 정해 결정한다.', null], ['목소리가 큰 쪽의 의견을 따른다.', '근거가 아닌 영향력에 따른 결정입니다.'], ['결정을 무기한 미룬다.', '업무 개선 기회를 놓칩니다.'], ['팀장 혼자 결정하고 이유는 설명하지 않는다.', '팀원의 수용성이 떨어집니다.'], ['반대 의견을 낸 팀원을 회의에서 배제한다.', '조직 내 소통을 해칩니다.']], steps: ['근거 기반 비교 → 합의된 기준 → 결정과 공유'] },
  { type: 'situ.org', diff: 3, stem: 'G기관은 예산 절감을 위해 부서별 사업 중 하나를 축소해야 한다. 기관의 올해 핵심 목표는 "대국민 서비스 품질 향상"이다. 다음 중 축소 대상으로 가장 적절한 것은?', c: [['내부 직원 대상 친목 행사', null], ['민원 응대 인력 교육', '핵심 목표(서비스 품질)와 직결된 사업입니다.'], ['온라인 민원 시스템 개선', '핵심 목표와 직결된 사업입니다.'], ['고객 만족도 조사', '서비스 품질 관리의 기초 자료입니다.'], ['취약계층 방문 상담', '대국민 서비스 품질과 직결됩니다.']], steps: ['판단 기준: 조직 핵심 목표와의 관련성', '목표와 관련성이 가장 낮은 사업을 축소'] },
  { type: 'situ.org', diff: 4, stem: 'H공사는 신규 사업 추진 여부를 결정해야 한다. 담당 부서는 찬성하지만, 해당 사업이 인근 주민의 생활에 영향을 줄 수 있다는 지적이 있다. 의사결정 절차로 가장 적절한 것은?', c: [['주민 의견 수렴과 영향 분석을 거친 뒤, 결과를 반영하여 결정한다.', null], ['담당 부서가 찬성하므로 즉시 추진한다.', '이해관계자 영향 검토를 생략했습니다.'], ['반대 의견이 있으므로 사업을 무조건 폐기한다.', '검토 없이 폐기하는 것은 성급합니다.'], ['주민에게 알리지 않고 추진한다.', '투명성과 신뢰를 해칩니다.'], ['결정을 다른 기관에 위임한다.', '책임 있는 의사결정이 아닙니다.']], steps: ['이해관계자 확인 → 의견 수렴 → 영향 분석 → 반영하여 결정'] },
  { type: 'situ.judge', diff: 2, stem: '갑은 오늘까지 제출해야 하는 보고서를 작성하던 중, 자료의 일부 수치가 원자료와 다르다는 것을 발견했다. 원자료 확인에는 반나절이 걸린다. 가장 적절한 행동은?', c: [['상사에게 상황을 보고하고 제출 일정과 처리 방법을 협의한다.', null], ['기한이 중요하므로 그대로 제출한다.', '오류를 알면서 제출하면 신뢰 문제가 생깁니다.'], ['수치를 임의로 맞추어 수정한다.', '근거 없는 수정은 더 큰 오류를 낳습니다.'], ['아무에게도 알리지 않고 제출을 미룬다.', '보고 없이 기한을 어기는 것은 부적절합니다.'], ['동료에게 대신 제출하도록 부탁한다.', '문제 해결이 아닙니다.']], steps: ['정확성과 기한이 충돌 → 혼자 판단하지 않고 보고·협의'] },
  { type: 'situ.judge', diff: 3, stem: '을은 상사로부터 업무 지시를 받았는데, 그 방식이 최근 개정된 내부 규정에 어긋난다는 것을 알게 되었다. 가장 적절한 행동은?', c: [['개정된 규정 내용을 근거로 상사에게 정중히 보고하고 지시 내용을 확인한다.', null], ['상사의 지시이므로 그대로 따른다.', '규정 위반의 책임이 발생할 수 있습니다.'], ['지시를 무시하고 자신의 방식대로 처리한다.', '보고 없이 임의 처리하는 것은 부적절합니다.'], ['다른 부서에 상사를 신고한다.', '먼저 확인·보고 절차를 거쳐야 합니다.'], ['업무를 동료에게 넘긴다.', '책임 회피입니다.']], steps: ['규정 준수 + 보고 체계 존중 → 근거 제시 후 확인'] },
  { type: 'situ.judge', diff: 4, stem: '병은 협력 업체와의 계약 실무를 맡고 있는데, 그 업체의 대표가 병의 대학 동기라는 사실을 알게 되었다. 내부 규정은 사적 이해관계가 있는 경우 신고하도록 하고 있다. 가장 적절한 행동은?', c: [['사적 이해관계를 신고하고 업무 배제나 조정 여부에 대한 판단을 받는다.', null], ['공정하게 처리할 자신이 있으므로 그대로 진행한다.', '신고 의무를 이행하지 않았습니다.'], ['업체에 계약을 포기하라고 요청한다.', '부당한 개입입니다.'], ['동기에게 유리한 조건을 제시한다.', '이해충돌 행위입니다.'], ['계약이 끝난 뒤에 신고한다.', '사전 신고가 원칙입니다.']], steps: ['이해충돌 발견 → 즉시 신고 → 기관 판단에 따름'] },
  { type: 'situ.response', diff: 2, stem: '민원인이 창구에서 처리 지연에 대해 큰 소리로 항의하고 있다. 확인해 보니 내부 착오로 처리가 늦어진 것이었다. 가장 적절한 대응은?', c: [['불편에 대해 사과하고 지연 사유와 처리 예정 시점을 구체적으로 안내한다.', null], ['큰 소리를 내면 응대할 수 없다고 말하고 자리를 뜬다.', '감정을 악화시키고 문제를 해결하지 못합니다.'], ['다른 부서의 잘못이라고 설명한다.', '책임 전가입니다.'], ['규정상 처리 기한 내라며 설명을 거부한다.', '내부 착오가 확인되었으므로 부적절합니다.'], ['나중에 다시 오라고 안내한다.', '구체적인 해결책이 없습니다.']], steps: ['공감·사과 → 사실 설명 → 구체적 해결 일정 안내'] },
  { type: 'situ.response', diff: 3, stem: '팀 프로젝트 중 동료 정이 맡은 부분이 계속 늦어져 전체 일정에 차질이 생기고 있다. 가장 적절한 대응은?', c: [['정과 직접 대화해 지연 원인을 확인하고, 필요하면 업무 조정을 함께 논의한다.', null], ['팀장에게 정의 태도를 바로 비판한다.', '원인 확인 없이 비난하는 것은 부적절합니다.'], ['정의 업무를 말없이 대신 처리한다.', '근본 원인이 해결되지 않고 갈등이 생길 수 있습니다.'], ['일정 차질을 모른 척한다.', '프로젝트 전체에 피해가 갑니다.'], ['다른 팀원들과 정에 대한 불만을 공유한다.', '갈등을 키웁니다.']], steps: ['직접 소통 → 원인 파악 → 함께 해결책 모색'] },
  { type: 'situ.response', diff: 4, stem: '무는 외부 기관과의 협의에서 상대 담당자가 회의마다 기존 합의 내용을 번복하여 일정이 계속 지연되고 있다. 가장 적절한 대응은?', c: [['합의 사항을 회의록으로 작성해 양측이 확인·서명하고, 변경 시 절차를 정한다.', null], ['상대 기관에 협의 중단을 통보한다.', '문제 해결이 아니라 관계를 단절합니다.'], ['상대 담당자를 공개적으로 비난한다.', '협력 관계를 해칩니다.'], ['번복된 내용을 모두 그대로 수용한다.', '일정 지연이 반복됩니다.'], ['협의 내용을 기록하지 않고 구두로만 진행한다.', '번복 문제가 계속됩니다.']], steps: ['원인: 합의 내용의 불명확한 기록', '대응: 문서화·상호 확인 + 변경 절차 마련'] },
];

export default G;
