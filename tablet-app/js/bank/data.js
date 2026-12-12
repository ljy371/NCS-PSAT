// 자료해석 문제 생성기: 데이터셋을 만들고 표/그래프로 제시, 진술의 참·거짓을 계산으로 검증
import { buildChoices, fmt, fmtFixed, round, CIRCLED, josa } from './core.js';

const DOMAINS = [
  { title: '지역별 관광객 수', unit: '천 명', items: ['A시', 'B시', 'C시', 'D시', 'E시'], base: [200, 900] },
  { title: '품목별 수출액', unit: '억 달러', items: ['반도체', '자동차', '선박', '석유제품', '철강'], base: [80, 600] },
  { title: '부서별 예산', unit: '억 원', items: ['기획부', '인사부', '재무부', '영업부', '연구부'], base: [50, 400] },
  { title: '연령대별 도서관 이용자 수', unit: '천 명', items: ['10대', '20대', '30대', '40대', '50대 이상'], base: [100, 700] },
  { title: '발전원별 발전량', unit: 'TWh', items: ['원자력', '석탄', 'LNG', '신재생', '기타'], base: [20, 200] },
  { title: '기관별 민원 접수 건수', unit: '건', items: ['갑 기관', '을 기관', '병 기관', '정 기관', '무 기관'], base: [300, 2500] },
];

function makeDataset(r, d, nItems, nYears) {
  const dom = r.pick(DOMAINS);
  const items = dom.items.slice(0, nItems);
  const y0 = 2025 - nYears;
  const years = Array.from({ length: nYears }, (_, i) => y0 + i + 1);
  const vals = items.map(() => {
    let v = r.int(dom.base[0], dom.base[1]);
    return years.map(() => { const cur = v; v = Math.max(5, Math.round(v * (1 + r.int(-15, 22) / 100))); return cur; });
  });
  return { ...dom, items, years, vals };
}
const V = (ds, i, y) => ds.vals[i][ds.years.indexOf(y)];
const total = (ds, y) => ds.items.reduce((s, _, i) => s + V(ds, i, y), 0);
const growth = (a, b) => (b - a) / a * 100;
const u = (ds) => ds.unit;
const nice = (x) => (Math.abs(x) >= 20 ? Math.round(x / 5) * 5 : Math.round(x));

// ---- 진술 생성 (want = 원하는 참/거짓) ----
const STMT = {
  inc(r, ds, want) {
    for (let t = 0; t < 30; t++) {
      const i = r.int(0, ds.items.length - 1), y = r.pick(ds.years.slice(1));
      const a = V(ds, i, y - 1), b = V(ds, i, y);
      if (a === b) continue;
      const truth = b > a;
      if (truth === want) return { text: `${y}년 ${ds.items[i]}의 값은 전년 대비 증가하였다.`, truth, why: `${ds.items[i]}: ${y - 1}년 ${fmt(a)} → ${y}년 ${fmt(b)}${u(ds)} (${truth ? '증가' : '감소'})` };
      const truth2 = !truth;
      if (truth2 === want) return { text: `${y}년 ${ds.items[i]}의 값은 전년 대비 감소하였다.`, truth: truth2, why: `${ds.items[i]}: ${y - 1}년 ${fmt(a)} → ${y}년 ${fmt(b)}${u(ds)} (${truth ? '증가' : '감소'})` };
    }
    return null;
  },
  max(r, ds, want) {
    const y = r.pick(ds.years);
    const arr = ds.items.map((_, i) => V(ds, i, y));
    const mi = arr.indexOf(Math.max(...arr));
    const i = want ? mi : r.pick(ds.items.map((_, k) => k).filter((k) => k !== mi));
    return { text: `${y}년 값이 가장 큰 항목은 ${ds.items[i]}이다.`, truth: i === mi, why: `${y}년 최댓값은 ${ds.items[mi]}(${fmt(arr[mi])}${u(ds)})` };
  },
  growth(r, ds, want) {
    const i = r.int(0, ds.items.length - 1); const y1 = ds.years[0], y2 = ds.years[ds.years.length - 1];
    const g = growth(V(ds, i, y1), V(ds, i, y2));
    let p = want ? Math.floor(g) - r.int(1, 4) : Math.ceil(g) + r.int(1, 4);
    p = Math.round(p);
    const dir = p >= 0;
    const text = dir ? `${ds.items[i]}의 ${y1}년 대비 ${y2}년 증가율은 ${p}% 이상이다.` : `${ds.items[i]}의 ${y1}년 대비 ${y2}년 증감률은 ${p}% 이상이다.`;
    return { text, truth: g >= p, why: `증감률 = (${fmt(V(ds, i, y2))} − ${fmt(V(ds, i, y1))}) ÷ ${fmt(V(ds, i, y1))} × 100 ≈ ${fmtFixed(g, 1)}%` };
  },
  share(r, ds, want) {
    const i = r.int(0, ds.items.length - 1), y = r.pick(ds.years);
    const s = V(ds, i, y) / total(ds, y) * 100;
    const p = want ? Math.max(1, Math.floor(s) - r.int(1, 3)) : Math.ceil(s) + r.int(1, 3);
    return { text: `${y}년 전체에서 ${josa(ds.items[i], '이', '가')} 차지하는 비중은 ${p}% 이상이다.`, truth: s >= p, why: `${y}년 합계 ${fmt(total(ds, y))}, ${ds.items[i]} ${fmt(V(ds, i, y))} → 비중 ≈ ${fmtFixed(s, 1)}%` };
  },
  avg(r, ds, want) {
    const i = r.int(0, ds.items.length - 1);
    const a = ds.vals[i].reduce((x, y) => x + y, 0) / ds.years.length;
    const v = want ? Math.floor(a * (1 - r.int(2, 6) / 100)) : Math.ceil(a * (1 + r.int(2, 6) / 100));
    return { text: `조사 기간 ${ds.items[i]}의 연평균 값은 ${fmt(v)}${u(ds)} 이상이다.`, truth: a >= v, why: `${ds.items[i]} 평균 = (${ds.vals[i].map(fmt).join(' + ')}) ÷ ${ds.years.length} ≈ ${fmt(round(a, 1))}${u(ds)}` };
  },
  allinc(r, ds, want) {
    const inc = ds.items.filter((_, i) => ds.vals[i].every((v, k) => k === 0 || v > ds.vals[i][k - 1]));
    const k = want ? inc.length : inc.length + r.pick([1, 2, -1].filter((x) => inc.length + x >= 0));
    return { text: `조사 기간 동안 매년 증가한 항목은 ${k}개이다.`, truth: k === inc.length, why: `매년 증가한 항목: ${inc.length ? inc.join(', ') : '없음'} (${inc.length}개)` };
  },
  times(r, ds, want) {
    for (let t = 0; t < 30; t++) {
      const y = r.pick(ds.years); const i = r.int(0, ds.items.length - 1), j = r.int(0, ds.items.length - 1);
      if (i === j) continue;
      const ratio = V(ds, i, y) / V(ds, j, y);
      const k = r.pick([1.5, 2, 2.5, 3]);
      if ((ratio >= k) === want && Math.abs(ratio - k) > 0.05) return { text: `${y}년 ${ds.items[i]}의 값은 ${ds.items[j]}의 ${k}배 이상이다.`, truth: ratio >= k, why: `${fmt(V(ds, i, y))} ÷ ${fmt(V(ds, j, y))} ≈ ${fmtFixed(ratio, 2)}배` };
    }
    return null;
  },
  totalinc(r, ds, want) {
    for (let t = 0; t < 10; t++) {
      const y = r.pick(ds.years.slice(1)); const a = total(ds, y - 1), b = total(ds, y);
      const truth = b > a;
      if (truth === want) return { text: `${y}년 전체 합계는 전년보다 증가하였다.`, truth, why: `합계: ${y - 1}년 ${fmt(a)} → ${y}년 ${fmt(b)}` };
    }
    return null;
  },
  diff(r, ds, want) {
    const y = r.pick(ds.years); const i = r.int(0, ds.items.length - 1); let j = r.int(0, ds.items.length - 1); if (j === i) j = (i + 1) % ds.items.length;
    const dv = Math.abs(V(ds, i, y) - V(ds, j, y));
    const v = want ? Math.max(1, Math.floor(dv * 0.9)) : Math.ceil(dv * 1.1) + 1;
    return { text: `${y}년 ${ds.items[i]}와(과) ${ds.items[j]}의 차이는 ${fmt(v)}${u(ds)} 이상이다.`, truth: dv >= v, why: `|${fmt(V(ds, i, y))} − ${fmt(V(ds, j, y))}| = ${fmt(dv)}${u(ds)}` };
  },
};

function statementQuestion(r, d, ds, kinds, header) {
  const askTrue = r.chance(0.5);
  const target = askTrue;
  const pick = (want) => {
    for (let t = 0; t < 40; t++) {
      const s = STMT[r.pick(kinds)](r, ds, want);
      if (s && s.truth === want) return s;
    }
    return null;
  };
  const main = pick(target);
  const others = [];
  const used = new Set([main.text]);
  for (let t = 0; t < 100 && others.length < 4; t++) {
    const s = pick(!target);
    if (s && !used.has(s.text)) { used.add(s.text); others.push(s); }
  }
  const res = buildChoices(r, main.text, others.map((o) => ({ v: o.text, why: `${askTrue ? '옳지 않음' : '옳음'}: ${o.why}` })));
  return {
    ...header,
    stem: `${header.stem || ''}위 자료에 대한 설명으로 ${askTrue ? '옳은' : '옳지 않은'} 것은?`,
    ...res,
    steps: [`정답 진술 검증: ${main.why} → ${main.truth ? '옳음' : '옳지 않음'}`, '나머지 보기는 아래 "선택지별 해설"에서 수치로 확인할 수 있습니다.'],
  };
}

const tableOf = (ds) => ({ caption: `${ds.title} (단위: ${ds.unit})`, head: ['구분', ...ds.years.map((y) => `${y}년`)], rows: ds.items.map((it, i) => [it, ...ds.vals[i].map(fmt)]) });
const lineChart = (ds) => ({ type: 'line', title: `${ds.title} (단위: ${ds.unit})`, labels: ds.years.map((y) => `${y}`), series: ds.items.map((it, i) => ({ name: it, values: ds.vals[i] })), unit: ds.unit });
const barChart = (ds) => ({ type: 'bar', title: `${ds.title} (단위: ${ds.unit})`, labels: ds.items, series: ds.years.map((y) => ({ name: `${y}년`, values: ds.items.map((_, i) => V(ds, i, y)) })), unit: ds.unit });

const G = {};
const ALLK = ['inc', 'max', 'growth', 'share', 'avg', 'allinc', 'times', 'totalinc', 'diff'];

G['data.table'] = (r, d) => { const ds = makeDataset(r, d, d >= 3 ? 5 : 4, d >= 4 ? 4 : 3); return statementQuestion(r, d, ds, ALLK, { table: tableOf(ds) }); };
G['data.graph'] = (r, d) => { const ds = makeDataset(r, d, 3, 4); return statementQuestion(r, d, ds, ['inc', 'max', 'growth', 'avg', 'allinc', 'diff'], { chart: r.chance(0.5) ? lineChart(ds) : barChart(ds) }); };
G['data.bar'] = (r, d) => { const ds = makeDataset(r, d, d >= 3 ? 5 : 4, 2); return statementQuestion(r, d, ds, ['inc', 'max', 'growth', 'times', 'diff', 'share'], { chart: barChart(ds) }); };
G['data.line'] = (r, d) => { const ds = makeDataset(r, d, 3, d >= 3 ? 5 : 4); return statementQuestion(r, d, ds, ['inc', 'max', 'growth', 'allinc', 'avg', 'totalinc'], { chart: lineChart(ds) }); };

G['data.pie'] = (r, d) => {
  const ds = makeDataset(r, d, 5, 1); const y = ds.years[0]; const T = total(ds, y);
  const shares = ds.items.map((_, i) => round(V(ds, i, y) / T * 100, 1));
  const kinds = ['share', 'max', 'times', 'diff'];
  const q = statementQuestion(r, d, ds, kinds, { chart: { type: 'pie', title: `${y}년 ${ds.title} 구성비 (전체 ${fmt(T)}${ds.unit})`, labels: ds.items, values: shares, unit: '%' } });
  q.steps.unshift(`항목 값 = 전체(${fmt(T)}) × 구성비`);
  return q;
};

G['data.combo'] = (r, d) => {
  const ds = makeDataset(r, d, 1, 5); const it = ds.items[0];
  const rates = ds.vals[0].map((v, k) => (k ? round(growth(ds.vals[0][k - 1], v), 1) : null));
  const chart = { type: 'combo', title: `${it} ${ds.title.replace(/^.*별 /, '')} 추이`, labels: ds.years.map(String), bars: { name: `${it} (${ds.unit})`, values: ds.vals[0] }, line: { name: '전년 대비 증감률(%)', values: rates } };
  // 진술: 증감률 관련
  const facts = [];
  for (let k = 1; k < ds.years.length; k++) facts.push({ y: ds.years[k], g: rates[k] });
  const maxG = facts.reduce((a, b) => (b.g > a.g ? b : a));
  const cands = [
    () => { const f = r.pick(facts); const want = r.chance(0.5); const p = want ? Math.floor(f.g) - 1 : Math.ceil(f.g) + 2; return { text: `${f.y}년 전년 대비 증감률은 ${p}% 이상이다.`, truth: f.g >= p, why: `${f.y}년 증감률 ${f.g}%` }; },
    () => { const f = r.pick(facts); return { text: `${f.y}년의 전년 대비 증감률이 조사 기간 중 가장 높다.`, truth: f === maxG, why: `증감률 최대는 ${maxG.y}년(${maxG.g}%)` }; },
    () => { const k = r.int(1, ds.years.length - 1); const truth = ds.vals[0][k] > ds.vals[0][k - 1]; return { text: `${ds.years[k]}년 값은 전년보다 ${r.chance(0.5) ? '증가' : '감소'}하였다.`, truth: null, why: `${ds.years[k - 1]}년 ${fmt(ds.vals[0][k - 1])} → ${ds.years[k]}년 ${fmt(ds.vals[0][k])}`, k, inc: truth }; },
    () => { const a = ds.vals[0].reduce((x, y2) => x + y2, 0) / ds.years.length; const want = r.chance(0.5); const v = want ? Math.floor(a * 0.95) : Math.ceil(a * 1.06); return { text: `조사 기간 연평균 값은 ${fmt(v)}${ds.unit} 이상이다.`, truth: a >= v, why: `평균 ≈ ${fmt(round(a, 1))}` }; },
  ];
  const gen = () => { const s = r.pick(cands)(); if (s.truth === null) { s.truth = s.text.includes('증가') ? s.inc : !s.inc; } return s; };
  const askTrue = r.chance(0.5);
  let main; for (let t = 0; t < 50 && !main; t++) { const s = gen(); if (s.truth === askTrue) main = s; }
  const others = []; const used = new Set([main.text]);
  for (let t = 0; t < 200 && others.length < 4; t++) { const s = gen(); if (s.truth !== askTrue && !used.has(s.text)) { used.add(s.text); others.push(s); } }
  const res = buildChoices(r, main.text, others.map((o) => ({ v: o.text, why: o.why })));
  return { chart, stem: `위 그래프에 대한 설명으로 ${askTrue ? '옳은' : '옳지 않은'} 것은?`, ...res, steps: [`막대(값)와 선(증감률)을 각각 읽습니다.`, `정답 근거: ${main.why}`] };
};

G['data.multi'] = (r, d) => {
  const ds = makeDataset(r, d, 4, 3);
  const y = ds.years[ds.years.length - 1];
  const T = total(ds, y);
  const sub = ['국내', '해외'];
  const domPct = ds.items.map(() => r.int(30, 80));
  const askTrue = r.chance(0.5);
  const facts = [];
  ds.items.forEach((it, i) => {
    const dv = round(V(ds, i, y) * domPct[i] / 100, 1);
    facts.push({ v: dv, it, i });
  });
  const gen = (want) => {
    const f = r.pick(facts);
    const kind = r.int(0, 2);
    if (kind === 0) { const v = want ? Math.floor(f.v * 0.95) : Math.ceil(f.v * 1.08); return { text: `${y}년 ${f.it}의 국내 값은 ${fmt(v)}${ds.unit} 이상이다.`, truth: f.v >= v, why: `${fmt(V(ds, f.i, y))} × ${domPct[f.i]}% = ${fmt(f.v)}` }; }
    if (kind === 1) { const mx = facts.reduce((a, b) => (b.v > a.v ? b : a)); const g2 = want ? mx : r.pick(facts.filter((x) => x !== mx)); return { text: `${y}년 국내 값이 가장 큰 항목은 ${g2.it}이다.`, truth: g2 === mx, why: `국내 값 최대: ${mx.it}(${fmt(mx.v)})` }; }
    const s = STMT.growth(r, ds, want); return s;
  };
  let main; for (let t = 0; t < 50 && !main; t++) { const s = gen(askTrue); if (s && s.truth === askTrue) main = s; }
  const others = []; const used = new Set([main.text]);
  for (let t = 0; t < 200 && others.length < 4; t++) { const s = gen(!askTrue); if (s && s.truth !== askTrue && !used.has(s.text)) { used.add(s.text); others.push(s); } }
  return {
    table: tableOf(ds),
    chart: { type: 'stack100', title: `${y}년 항목별 국내·해외 구성비 (%)`, labels: ds.items, series: [{ name: sub[0], values: domPct }, { name: sub[1], values: domPct.map((p) => 100 - p) }] },
    stem: `〈표〉와 〈그림〉에 대한 설명으로 ${askTrue ? '옳은' : '옳지 않은'} 것은?`,
    ...buildChoices(r, main.text, others.map((o) => ({ v: o.text, why: o.why }))),
    steps: ['표의 값 × 그림의 구성비 = 세부 값', `정답 근거: ${main.why}`],
  };
};

G['data.compare'] = (r, d) => { const ds = makeDataset(r, d, 5, 3); return statementQuestion(r, d, ds, ['times', 'diff', 'max', 'inc'], { table: tableOf(ds) }); };

G['data.avgsum'] = (r, d) => {
  const ds = makeDataset(r, d, 4, d >= 3 ? 5 : 4); const i = r.int(0, ds.items.length - 1);
  const s = ds.vals[i].reduce((a, b) => a + b, 0); const avg = round(s / ds.years.length, 1);
  const asksAvg = r.chance(0.6);
  const ans = asksAvg ? avg : s;
  return {
    table: tableOf(ds),
    stem: `위 표에서 조사 기간 ${ds.items[i]}의 ${asksAvg ? '연평균 값' : '합계'}은? ${asksAvg ? '(소수 첫째 자리까지)' : ''}`,
    ...buildChoices(r, ans, [
      { v: asksAvg ? round(s / (ds.years.length - 1), 1) : s - ds.vals[i][0], why: asksAvg ? '연도 수를 하나 적게 나눈 값입니다.' : '첫 해를 빠뜨린 값입니다.' },
      { v: asksAvg ? round((ds.vals[i][0] + ds.vals[i][ds.years.length - 1]) / 2, 1) : s + ds.vals[i][1], why: asksAvg ? '첫 해와 마지막 해만 평균한 값입니다.' : '한 해를 중복으로 더한 값입니다.' },
      { v: asksAvg ? round(avg * 1.05, 1) : s + 10, why: '덧셈 오류입니다.' },
      { v: asksAvg ? round(avg * 0.96, 1) : s - 10, why: '덧셈 오류입니다.' },
    ], { fmt: (v) => `${fmt(v)}${ds.unit}` }),
    steps: [`합계 = ${ds.vals[i].map(fmt).join(' + ')} = ${fmt(s)}`, asksAvg ? `평균 = ${fmt(s)} ÷ ${ds.years.length} = ${fmt(avg)}` : ''].filter(Boolean),
  };
};

G['data.rate'] = (r, d) => {
  const ds = makeDataset(r, d, 4, 4); const i = r.int(0, ds.items.length - 1); const y1 = ds.years[r.int(0, 1)], y2 = ds.years[3];
  const a = V(ds, i, y1), b = V(ds, i, y2); const g = round(growth(a, b), 1);
  return {
    chart: lineChart(ds),
    stem: `${ds.items[i]}의 ${y1}년 대비 ${y2}년 증감률은? (소수 첫째 자리까지)`,
    ...buildChoices(r, g, [{ v: round(growth(b, a), 1), why: `기준을 ${y2}년으로 잘못 잡은 값입니다.` }, { v: round(b / a * 100, 1), why: '증감률이 아니라 비율(지수)입니다.' }, { v: round(g + 2.3, 1), why: '계산 오차입니다.' }, { v: round(-g, 1), why: '증감 방향을 반대로 적용한 값입니다.' }], { fmt: (v) => `${v > 0 ? '+' : ''}${v}%` }),
    steps: [`${y1}년 ${fmt(a)}, ${y2}년 ${fmt(b)}`, `(${fmt(b)} − ${fmt(a)}) ÷ ${fmt(a)} × 100 ≈ ${g}%`],
  };
};

G['data.share'] = (r, d) => {
  const ds = makeDataset(r, d, 5, 2); const i = r.int(0, 4), y = r.pick(ds.years); const T = total(ds, y); const s = round(V(ds, i, y) / T * 100, 1);
  return {
    table: tableOf(ds),
    stem: `${y}년 전체 합계에서 ${josa(ds.items[i], '이', '가')} 차지하는 비중은? (소수 첫째 자리까지)`,
    ...buildChoices(r, s, [{ v: round(V(ds, i, y) / (T - V(ds, i, y)) * 100, 1), why: '분모에서 해당 항목을 뺀 값입니다.' }, { v: round(V(ds, i, y) / total(ds, ds.years.find((x) => x !== y)) * 100, 1), why: '다른 연도의 합계를 분모로 사용한 값입니다.' }, { v: round(s + 1.8, 1), why: '계산 오차입니다.' }, { v: round(s - 2.2, 1), why: '계산 오차입니다.' }], { fmt: (v) => `${v}%` }),
    steps: [`${y}년 합계 = ${fmt(T)}`, `${fmt(V(ds, i, y))} ÷ ${fmt(T)} × 100 ≈ ${s}%`],
  };
};

G['data.stats'] = (r, d) => {
  const ds = makeDataset(r, d, 5, 2); const y = r.pick(ds.years);
  const arr = ds.items.map((_, i) => V(ds, i, y)); const sorted = arr.slice().sort((a, b) => a - b);
  const askMedian = r.chance(0.5);
  const ans = askMedian ? sorted[2] : sorted[4] - sorted[0];
  const mean = round(arr.reduce((a, b) => a + b, 0) / 5, 1);
  return {
    table: tableOf(ds),
    stem: `${y}년 5개 항목 값의 ${askMedian ? '중앙값' : '범위(최댓값 − 최솟값)'}은?`,
    ...buildChoices(r, ans, askMedian
      ? [{ v: mean, why: '평균값입니다.' }, { v: arr[2], why: '정렬하지 않고 가운데 위치의 값을 고른 것입니다.' }, { v: sorted[1], why: '두 번째로 작은 값입니다.' }, { v: sorted[3], why: '두 번째로 큰 값입니다.' }]
      : [{ v: sorted[4], why: '최댓값입니다.' }, { v: sorted[4] - sorted[1], why: '최솟값을 잘못 찾은 값입니다.' }, { v: sorted[3] - sorted[0], why: '최댓값을 잘못 찾은 값입니다.' }, { v: Math.round(mean), why: '평균값입니다.' }], { fmt: (v) => `${fmt(v)}${ds.unit}` }),
    steps: [`크기순 정렬: ${sorted.map(fmt).join(' < ')}`, askMedian ? `가운데(3번째) 값 = ${fmt(sorted[2])}` : `${fmt(sorted[4])} − ${fmt(sorted[0])} = ${fmt(ans)}`],
  };
};

G['data.estimate'] = (r, d) => {
  const ds = makeDataset(r, d, 5, 3); const i = r.int(0, 4), yi = r.int(0, 2); const y = ds.years[yi];
  const T = total(ds, y); const missing = ds.vals[i][yi];
  const t = tableOf(ds); t.rows = t.rows.map((row, k) => (k === i ? row.map((c, j) => (j === yi + 1 ? '(  ㉠  )' : c)) : row));
  t.rows.push(['합계', ...ds.years.map((yy) => fmt(total(ds, yy)))]);
  return {
    table: t,
    stem: `위 표의 ㉠에 들어갈 값은?`,
    ...buildChoices(r, missing, [{ v: missing + 10, why: '뺄셈 과정의 받아내림 오류입니다.' }, { v: missing - 10, why: '덧셈 과정의 받아올림 오류입니다.' }, { v: T - missing > 0 ? Math.round((T - missing) / 4) : missing + 20, why: '나머지 항목의 평균입니다.' }, { v: V(ds, i, ds.years[(yi + 1) % 3]), why: '다른 연도의 값입니다.' }], { fmt: (v) => `${fmt(v)}` }),
    steps: [`${y}년 합계 ${fmt(T)}에서 나머지 항목의 합 ${fmt(T - missing)}을 뺍니다.`, `㉠ = ${fmt(T)} − ${fmt(T - missing)} = ${fmt(missing)}`],
  };
};

G['data.error'] = (r, d) => {
  const ds = makeDataset(r, d, 4, 3);
  const askFalse = true;
  const kinds = ['inc', 'max', 'growth', 'share', 'totalinc', 'diff'];
  let wrong; for (let t = 0; t < 50 && !wrong; t++) { const s = STMT[r.pick(kinds)](r, ds, false); if (s && !s.truth) wrong = s; }
  const rights = []; const used = new Set([wrong.text]);
  for (let t = 0; t < 200 && rights.length < 4; t++) { const s = STMT[r.pick(kinds)](r, ds, true); if (s && s.truth && !used.has(s.text)) { used.add(s.text); rights.push(s); } }
  const all = r.shuffle([wrong, ...rights]);
  const report = all.map((s, k) => `${CIRCLED[k]} ${s.text}`).join(' ');
  return {
    table: tableOf(ds),
    stem: `다음은 위 표를 바탕으로 작성한 보고서이다. 밑줄 친 ①~⑤ 중 자료와 일치하지 않는 것은?<div class="report">〈보고서〉 ${report}</div>`,
    choices: all.map((_, k) => CIRCLED[k]),
    answer: all.indexOf(wrong),
    wrong: all.map((s) => (s === wrong ? null : `자료와 일치: ${s.why}`)),
    steps: [`${CIRCLED[all.indexOf(wrong)]}: ${wrong.why} → 보고서 내용과 다릅니다.`],
    askFalse,
  };
};

G['data.infer'] = (r, d) => {
  const ds = makeDataset(r, d, 3, 4); const i = r.int(0, 2);
  const a = ds.vals[i][2], b = ds.vals[i][3]; const g = (b - a) / a;
  const next = Math.round(b * (1 + g));
  return {
    chart: lineChart(ds),
    stem: `${ds.items[i]}의 ${ds.years[3] + 1}년 증감률이 ${ds.years[3]}년의 전년 대비 증감률과 같다고 가정할 때, ${ds.years[3] + 1}년 ${ds.items[i]}의 값으로 가장 가까운 것은?`,
    ...buildChoices(r, next, [{ v: Math.round(b + (b - a)), why: '증감률이 아니라 증감량이 같다고 가정한 값입니다.' }, { v: Math.round(b * (1 - g)), why: '증감 방향을 반대로 적용한 값입니다.' }, { v: Math.round(next * 1.06), why: '계산 오차가 큰 값입니다.' }, { v: b, why: '변화가 없다고 가정한 값입니다.' }], { fmt: (v) => `${fmt(v)}${ds.unit}` }),
    steps: [`${ds.years[3]}년 증감률 = (${fmt(b)} − ${fmt(a)}) ÷ ${fmt(a)} ≈ ${fmtFixed(g * 100, 1)}%`, `${ds.years[3] + 1}년 ≈ ${fmt(b)} × (1 + ${fmtFixed(g, 3)}) ≈ ${fmt(next)}`],
  };
};

export default G;
