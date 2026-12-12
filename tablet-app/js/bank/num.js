// 수리능력 문제 생성기 (기본연산·비교연산·비율연산·경우의 수와 확률·응용수리)
import { buildChoices, numFiller, fmt, fmtFixed, fracHtml, fracKey, frac, gcd, lcm, nPr, nCr, fact, round, neg } from './core.js';

const G = {};
const pickN = (r, d, ranges) => r.int(...ranges[Math.min(d, ranges.length) - 1]);
const sum = (a) => a.reduce((x, y) => x + y, 0);

/* ------------------------- 기본연산 ------------------------- */
G['basic.arith'] = (r, d) => {
  let a, b, op, ans, steps, wrongs;
  if (d <= 2) {
    a = r.int(d === 1 ? 23 : 234, d === 1 ? 98 : 987); b = r.int(d === 1 ? 12 : 123, d === 1 ? 89 : 899);
    op = r.pick(['+', '−']);
    if (op === '−' && b > a) [a, b] = [b, a];
    ans = op === '+' ? a + b : a - b;
    steps = [`${fmt(a)} ${op} ${fmt(b)} = ${fmt(ans)}`, '일의 자리부터 받아올림/받아내림을 정확히 처리합니다.'];
    wrongs = [{ v: ans + 10, why: '받아올림(받아내림)을 한 번 잘못 처리한 값입니다.' }, { v: ans - 10, why: '십의 자리 계산을 잘못한 값입니다.' }, { v: ans + 100, why: '백의 자리 받아올림 오류입니다.' }, { v: ans - 1, why: '일의 자리 계산 오류입니다.' }];
  } else if (d <= 4) {
    a = r.int(d === 3 ? 12 : 112, d === 3 ? 99 : 999); b = r.int(12, 99);
    op = '×'; ans = a * b;
    const t = Math.floor(b / 10) * 10, u = b % 10;
    steps = [`${fmt(a)} × ${b} = ${fmt(a)} × ${t} + ${fmt(a)} × ${u}`, `= ${fmt(a * t)} + ${fmt(a * u)} = ${fmt(ans)}`];
    wrongs = [{ v: a * t + a, why: `일의 자리 곱(${fmt(a)}×${u})을 잘못 더한 값입니다.` }, { v: ans + a, why: `${fmt(a)}를 한 번 더 더한 값입니다.` }, { v: ans - a, why: `${fmt(a)}를 한 번 덜 더한 값입니다.` }, { v: ans + 10 * a, why: '자릿수를 한 칸 잘못 맞춘 값입니다.' }];
  } else {
    b = r.int(13, 47); ans = r.int(21, 199); a = b * ans; op = '÷';
    steps = [`${fmt(a)} ÷ ${b}: ${b} × ${ans} = ${fmt(a)} 이므로`, `몫은 ${ans}입니다.`];
    wrongs = [{ v: ans + 1, why: '나눗셈 검산(몫×제수)을 하지 않아 1 차이가 난 값입니다.' }, { v: ans - 1, why: '몫을 1 작게 잡은 값입니다.' }, { v: ans + 10, why: '몫의 십의 자리를 잘못 구한 값입니다.' }, { v: ans - 10, why: '몫의 십의 자리를 잘못 구한 값입니다.' }];
  }
  return { stem: `다음 식을 계산하면?<div class="expr">${fmt(a)} ${op} ${fmt(b)}</div>`, ...buildChoices(r, ans, wrongs, { filler: numFiller(r, ans) }), steps, quick: '보기의 끝자리가 모두 다르면 일의 자리만 계산해서 정답을 고를 수 있습니다.' };
};

G['basic.frac'] = (r, d) => {
  const dens = d <= 2 ? [2, 3, 4, 5, 6] : d <= 4 ? [3, 4, 5, 6, 7, 8, 9, 12] : [6, 7, 8, 9, 11, 12, 13, 15];
  const b = r.pick(dens); let dd = r.pick(dens); if (dd === b) dd = b + 1;
  const a = r.int(1, b - 1), c = r.int(1, dd - 1);
  const op = d >= 3 ? r.pick(['+', '−', '×']) : r.pick(['+', '−']);
  let n, m;
  if (op === '+') { n = a * dd + c * b; m = b * dd; }
  else if (op === '−') { n = a * dd - c * b; m = b * dd; }
  else { n = a * c; m = b * dd; }
  const L = lcm(b, dd);
  const steps = op === '×'
    ? [`분자끼리, 분모끼리 곱합니다: (${a}×${c}) / (${b}×${dd}) = ${n}/${m}`, `약분하면 ${fracHtml(n, m)}`]
    : [`분모 ${b}와 ${dd}의 최소공배수 ${L}로 통분합니다.`, `${fracHtml(a * L / b, L, false)} ${op} ${fracHtml(c * L / dd, L, false)} = ${fracHtml(op === '+' ? a * L / b + c * L / dd : a * L / b - c * L / dd, L, false)}`, `약분하면 ${fracHtml(n, m)}`];
  const wrongs = [
    { v: [a + (op === '−' ? -c : c), b + dd], why: '분자끼리, 분모끼리 그대로 더하거나 뺀 잘못된 계산입니다.' },
    { v: op === '×' ? [a * dd, b * c] : [a * dd - (op === '+' ? -1 : 1) * c * b * -1, m], why: op === '×' ? '곱셈을 나눗셈처럼 역수로 계산한 값입니다.' : '부호를 반대로 적용한 값입니다.' },
    { v: [n + 1, m], why: '통분 후 분자 계산을 잘못한 값입니다.' },
    { v: [n, m + L], why: '분모 처리를 잘못한 값입니다.' },
    { v: [n - 1, m], why: '통분 후 분자 계산을 잘못한 값입니다.' },
  ];
  // 두 번째 오답: +/− 반대 계산
  if (op !== '×') wrongs[1].v = [op === '+' ? a * dd - c * b : a * dd + c * b, m];
  const f = (v) => fracHtml(v[0], v[1]);
  return {
    stem: `다음을 계산하면?<div class="expr">${fracHtml(a, b, false)} ${op} ${fracHtml(c, dd, false)}</div>`,
    ...buildChoices(r, [n, m], wrongs.filter((w) => w.v[1] !== 0), { fmt: f, key: (v) => fracKey(v[0], v[1]), filler: (i) => ({ v: [n + i + 1, m], why: '계산 과정의 오류로 나온 값입니다.' }) }),
    steps,
  };
};

G['basic.dec'] = (r, d) => {
  const da = d <= 2 ? 1 : 2, db = d <= 3 ? 1 : 2;
  const A = r.int(d <= 2 ? 11 : 101, d <= 2 ? 99 : 999), B = r.int(11, d >= 5 ? 999 : 99);
  const a = A / 10 ** da, b = B / 10 ** db;
  const op = d === 1 ? r.pick(['+', '−']) : '×';
  let ans, steps, dp;
  if (op === '+') { ans = round(a + b, 3); dp = Math.max(da, db); steps = ['소수점의 위치를 맞추어 더합니다.', `${a} + ${b} = ${ans}`]; }
  else if (op === '−') { ans = round(a - b, 3); dp = Math.max(da, db); steps = ['소수점의 위치를 맞추어 뺍니다.', `${a} − ${b} = ${ans}`]; }
  else { ans = round(a * b, da + db); dp = da + db; steps = [`소수점을 무시하고 ${A} × ${B} = ${fmt(A * B)}`, `소수점 아래 자릿수 ${da} + ${db} = ${da + db}자리 → ${ans}`]; }
  const wrongs = [{ v: round(ans * 10, 4), why: '소수점 위치를 한 자리 잘못 찍은 값입니다.' }, { v: round(ans / 10, 6), why: '소수점 위치를 한 자리 잘못 찍은 값입니다.' }, { v: round(ans + 10 ** -dp * 10, dp), why: '받아올림 오류가 있는 값입니다.' }, { v: round(ans - 10 ** -dp, dp), why: '끝자리 계산 오류가 있는 값입니다.' }];
  return { stem: `다음을 계산하면?<div class="expr">${a} ${op} ${b}</div>`, ...buildChoices(r, ans, wrongs, { fmt: (v) => String(v) }), steps };
};

G['basic.int'] = (r, d) => {
  const a = -r.int(3, d * 6 + 5), b = r.int(2, d + 6), c = r.int(-30 * d, 30 * d), e = -r.int(2, 9);
  let ans, expr, steps, wrongs;
  if (d <= 2) {
    ans = a * b + c; expr = `${neg(a)} × ${b} + ${neg(c)}`;
    steps = [`${neg(a)} × ${b} = ${a * b} (음수×양수 = 음수)`, `${a * b} + ${neg(c)} = ${ans}`];
    wrongs = [{ v: -a * b + c, why: '곱의 부호를 양수로 처리한 값입니다.' }, { v: a * b - c, why: '덧셈 부호를 잘못 처리한 값입니다.' }, { v: a * (b + c), why: '덧셈을 먼저 계산한 값입니다.' }, { v: -ans, why: '최종 부호를 반대로 처리한 값입니다.' }];
  } else {
    ans = a * e - b * c; expr = `${neg(a)} × ${neg(e)} − ${b} × ${neg(c)}`;
    steps = [`${neg(a)} × ${neg(e)} = ${a * e} (음수×음수 = 양수)`, `${b} × ${neg(c)} = ${b * c}`, `${a * e} − ${neg(b * c)} = ${ans}`];
    wrongs = [{ v: -a * e - b * c, why: '음수×음수를 음수로 처리한 값입니다.' }, { v: a * e + b * c, why: '빼기 부호를 놓친 값입니다.' }, { v: -ans, why: '최종 부호를 반대로 처리한 값입니다.' }, { v: a * e - b * Math.abs(c), why: '괄호 안 음수의 부호를 놓친 값입니다.' }];
  }
  return { stem: `다음을 계산하면?<div class="expr">${expr}</div>`, ...buildChoices(r, ans, wrongs, { filler: numFiller(r, ans, 2) }), steps };
};

G['basic.mixed'] = (r, d) => {
  const e = r.int(2, 9), q = r.int(2, 5 + d * 3), dd = e * q;
  const a = r.int(10, 40 * d), b = r.int(2, 9 + d * 2), c = r.int(3, 12 + d * 2);
  const ans = a + b * c - dd / e;
  const leftToRight = ((a + b) * c - dd) / e;
  return {
    stem: `다음을 계산하면?<div class="expr">${a} + ${b} × ${c} − ${dd} ÷ ${e}</div>`,
    ...buildChoices(r, ans, [
      { v: Math.round(leftToRight * 100) / 100, why: '왼쪽부터 차례로 계산하여 곱셈·나눗셈 우선 규칙을 어긴 값입니다.' },
      { v: a + b * c - dd * e, why: '나눗셈을 곱셈으로 잘못 계산한 값입니다.' },
      { v: a + b * c + q, why: '뺄셈을 덧셈으로 처리한 값입니다.' },
      { v: (a + b) * c - q, why: '덧셈을 곱셈보다 먼저 계산한 값입니다.' },
    ], { filler: numFiller(r, ans, 3) }),
    steps: [`곱셈·나눗셈 먼저: ${b} × ${c} = ${b * c}, ${dd} ÷ ${e} = ${q}`, `${a} + ${b * c} − ${q} = ${ans}`],
  };
};

G['basic.paren'] = (r, d) => {
  const a = r.int(2, 9), b = r.int(3, 10 + d * 3), c = r.int(2, 9 + d * 2), dd = r.int(10, 30), e = r.int(2, 9), f = r.int(2, 6);
  const ans = a * (b + c) - (dd - e) * f;
  return {
    stem: `다음을 계산하면?<div class="expr">${a} × (${b} + ${c}) − (${dd} − ${e}) × ${f}</div>`,
    ...buildChoices(r, ans, [
      { v: a * b + c - (dd - e) * f, why: `괄호를 무시하고 ${a}×${b}만 곱한 값입니다.` },
      { v: a * (b + c) - dd - e * f, why: '두 번째 괄호를 풀 때 분배를 잘못한 값입니다.' },
      { v: a * (b + c) - (dd + e) * f, why: '괄호 안 뺄셈을 덧셈으로 처리한 값입니다.' },
      { v: a * (b + c) + (dd - e) * f, why: '괄호 앞 부호(−)를 놓친 값입니다.' },
    ], { filler: numFiller(r, ans, 5) }),
    steps: [`(${b} + ${c}) = ${b + c}, (${dd} − ${e}) = ${dd - e}`, `${a} × ${b + c} = ${a * (b + c)}, ${dd - e} × ${f} = ${(dd - e) * f}`, `${a * (b + c)} − ${(dd - e) * f} = ${ans}`],
  };
};

G['basic.order'] = (r, d) => {
  const a = r.int(10, 50), b = r.int(2, 4 + d), c = r.int(2, 6), e = r.int(2, 5), q = r.int(2, 6), dd = q * e;
  const ans = a - b * b * c + dd / e;
  return {
    stem: `다음 식의 값은? (계산 순서에 유의)<div class="expr">${a} − ${b}² × ${c} + ${dd} ÷ ${e}</div>`,
    ...buildChoices(r, ans, [
      { v: a - (b * c) ** 2 + q, why: '곱셈을 거듭제곱보다 먼저 계산한 값입니다.' },
      { v: (a - b * b) * c + q, why: '뺄셈을 곱셈보다 먼저 계산한 값입니다.' },
      { v: a - b * 2 * c + q, why: '거듭제곱을 ×2로 잘못 계산한 값입니다.' },
      { v: (a - b * b * c + dd) / e, why: '덧셈을 나눗셈보다 먼저 계산한 값입니다.' },
    ], { filler: numFiller(r, ans, 4) }),
    steps: [`거듭제곱: ${b}² = ${b * b}`, `곱셈·나눗셈: ${b * b} × ${c} = ${b * b * c}, ${dd} ÷ ${e} = ${q}`, `덧셈·뺄셈: ${a} − ${b * b * c} + ${q} = ${ans}`],
  };
};

G['basic.mental'] = (r, d) => {
  const kind = r.int(0, 3);
  let expr, ans, steps;
  if (kind === 0) { const a = r.int(12, 99 * d); ans = a * 99; expr = `${a} × 99`; steps = [`${a} × 99 = ${a} × 100 − ${a}`, `= ${fmt(a * 100)} − ${a} = ${fmt(ans)}`]; }
  else if (kind === 1) { const a = r.int(4, 40 * d) * 4; ans = a * 25; expr = `${a} × 25`; steps = [`${a} × 25 = ${a} ÷ 4 × 100`, `= ${a / 4} × 100 = ${fmt(ans)}`]; }
  else if (kind === 2) { const m = r.int(3, 9) * 10 + (d >= 4 ? 5 : 0), k = r.int(1, 4); ans = (m - k) * (m + k); expr = `${m - k} × ${m + k}`; steps = [`합차 공식: (${m}−${k})(${m}+${k}) = ${m}² − ${k}²`, `= ${fmt(m * m)} − ${k * k} = ${fmt(ans)}`]; }
  else { const a = r.int(101, 999), b = r.int(2, 9) * 100 - r.int(1, 3); ans = a + b; expr = `${a} + ${b}`; const k = Math.ceil(b / 100) * 100 - b; steps = [`${b} = ${b + k} − ${k}`, `${a} + ${b + k} − ${k} = ${fmt(ans)}`]; }
  return {
    stem: `다음을 암산하면?<div class="expr">${expr}</div>`,
    ...buildChoices(r, ans, [{ v: ans + 100, why: '보정값을 반대로 적용한 값입니다.' }, { v: ans - 10, why: '보정 과정에서 자릿수를 착각한 값입니다.' }, { v: ans + 1, why: '끝자리 보정 오류입니다.' }, { v: ans - 100, why: '백의 자리 계산 오류입니다.' }]),
    steps, quick: '99·101·25·합차공식처럼 계산하기 쉬운 수로 바꾸는 습관을 들이세요.',
  };
};

/* ------------------------- 비교연산 ------------------------- */
function pickMaxQuestion(r, items, title, findMin = false) {
  // items: [{label(html), val, explain}]
  const target = findMin ? Math.min(...items.map((x) => x.val)) : Math.max(...items.map((x) => x.val));
  const correct = items.find((x) => x.val === target);
  const others = items.filter((x) => x !== correct);
  const res = buildChoices(r, correct.label, others.map((o) => ({ v: o.label, why: `${o.explain} → ${findMin ? '더 큰' : '더 작은'} 값입니다.` })));
  return { stem: title, ...res, steps: [...items.map((x) => `${x.label}: ${x.explain}`), `따라서 ${findMin ? '가장 작은' : '가장 큰'} 것은 ${correct.label}입니다.`] };
}
const distinct = (vals, eps) => vals.every((v, i) => vals.every((w, j) => i === j || Math.abs(v - w) > eps));

G['compare.size'] = (r, d) => {
  let items;
  for (let t = 0; t < 50; t++) {
    const base = r.int(30, 70) / 100;
    const spread = 0.12 / d;
    const vals = Array.from({ length: 5 }, () => round(base + (r.next() - 0.5) * spread * 2, 4));
    if (!distinct(vals, 0.004)) continue;
    items = vals.map((v, i) => {
      const k = i % 3;
      if (k === 0) { const den = r.int(7, 19); const num = Math.round(v * den); return { label: fracHtml(num, den, false), val: num / den, explain: `${num}/${den} ≈ ${fmtFixed(num / den, 3)}` }; }
      if (k === 1) { const p = round(v * 100, 1); return { label: `${p}%`, val: p / 100, explain: `${p}% = ${fmtFixed(p / 100, 3)}` }; }
      const dv = round(v, 3); return { label: String(dv), val: dv, explain: `${dv}` };
    });
    if (distinct(items.map((x) => x.val), 0.002)) break;
  }
  const findMin = r.chance(0.4);
  return pickMaxQuestion(r, items, `다음 중 ${findMin ? '가장 작은' : '가장 큰'} 수는?`, findMin);
};

G['compare.frac'] = (r, d) => {
  let items;
  for (let t = 0; t < 80; t++) {
    const base = r.int(25, 75) / 100;
    items = Array.from({ length: 5 }, () => {
      const den = r.int(d <= 2 ? 5 : 11, d <= 2 ? 15 : 10 + d * 12);
      const num = Math.max(1, Math.round(den * (base + (r.next() - 0.5) * 0.2 / d)));
      return { label: fracHtml(num, den, false), val: num / den, explain: `${num}/${den} ≈ ${fmtFixed(num / den, 3)}` };
    });
    if (distinct(items.map((x) => x.val), 0.003)) break;
  }
  const findMin = r.chance(0.4);
  const q = pickMaxQuestion(r, items, `다음 분수 중 ${findMin ? '가장 작은' : '가장 큰'} 것은?`, findMin);
  q.quick = '기준값(예: 1/2)과 비교해 먼저 걸러내고, 남은 분수끼리는 교차곱으로 비교합니다.';
  return q;
};

G['compare.dec'] = (r, d) => {
  let items;
  for (let t = 0; t < 50; t++) {
    const base = r.int(100, 900) / 1000;
    items = Array.from({ length: 5 }, () => {
      const v = round(base + (r.next() - 0.5) * 0.05, d >= 3 ? 4 : 3);
      return { label: String(v), val: v, explain: `${v}` };
    });
    if (distinct(items.map((x) => x.val), 0.0005)) break;
  }
  const findMin = r.chance(0.5);
  return pickMaxQuestion(r, items, `다음 소수 중 ${findMin ? '가장 작은' : '가장 큰'} 것은?`, findMin);
};

G['compare.ratio'] = (r, d) => {
  const names = ['A반', 'B반', 'C반', 'D반', 'E반'];
  let items;
  for (let t = 0; t < 60; t++) {
    const base = r.int(40, 80) / 100;
    items = names.map((nm) => {
      const tot = r.int(d <= 2 ? 20 : 40, d <= 2 ? 50 : 80 + d * 40);
      const part = Math.round(tot * (base + (r.next() - 0.5) * 0.16 / Math.sqrt(d)));
      return { label: `${nm} (합격 ${part}명 / 응시 ${tot}명)`, val: part / tot, explain: `${part}/${tot} ≈ ${fmtFixed(part / tot * 100, 1)}%` };
    });
    if (distinct(items.map((x) => x.val), 0.004)) break;
  }
  return pickMaxQuestion(r, items, '다음 중 합격률(합격자 ÷ 응시자)이 가장 높은 반은?');
};

G['compare.calc'] = (r, d) => {
  const s = r.int(8, 20 + d * 10) * 2;
  const offs = r.sample([0, 1, 2, 3, 4, 5, 6, 7], 5);
  const items = offs.map((k) => {
    const a = s / 2 - k, b = s / 2 + k;
    return { label: `${a} × ${b}`, val: a * b, explain: `${a} × ${b} = ${fmt(a * b)}` };
  });
  const q = pickMaxQuestion(r, items, '다음 계산 결과 중 가장 큰 것은?');
  q.quick = '두 수의 합이 비슷할 때는 두 수의 차가 작을수록 곱이 큽니다.';
  return q;
};

G['compare.value'] = (r, d) => {
  const sys = r.pick([
    { units: [['km', 1000], ['m', 1], ['cm', 0.01]], name: '길이' },
    { units: [['kg', 1000], ['g', 1]], name: '무게' },
    { units: [['분', 60], ['초', 1]], name: '시간' },
  ]);
  let items;
  for (let t = 0; t < 60; t++) {
    const base = sys.name === '무게' ? r.int(1500, 4000) : sys.name === '시간' ? r.int(300, 900) : r.int(1200, 5000);
    items = Array.from({ length: 5 }, (_, i) => {
      const [u, f] = sys.units[i % 2];
      const raw = base * (1 + (r.next() - 0.5) * 0.3 / d);
      const v = round(raw / f, f >= 1000 ? 3 : 0);
      return { label: `${fmt(v)}${u}`, val: v * f, explain: `${fmt(v)}${u} = ${fmt(round(v * f, 3))}${sys.units[1][0]}` };
    });
    if (distinct(items.map((x) => x.val), 1)) break;
  }
  return pickMaxQuestion(r, items, `다음 중 ${sys.name === '시간' ? '가장 긴' : sys.name === '무게' ? '가장 무거운' : '가장 긴'} 것은?`);
};

/* ------------------------- 비율연산 ------------------------- */
G['ratio.ratio'] = (r, d) => {
  const a = r.int(2, 7), b = r.int(a + 1, 11); const g = gcd(a, b);
  const A = a / g, B = b / g; const k = r.int(5, 20 * d); const total = (A + B) * k;
  const ans = B * k;
  return {
    stem: `A와 B의 비가 ${A} : ${B}이고 A와 B의 합이 ${fmt(total)}일 때, B의 값은?`,
    ...buildChoices(r, ans, [{ v: A * k, why: 'A의 값을 구한 것입니다.' }, { v: Math.round(total * A / B), why: '비를 거꾸로 적용한 값입니다.' }, { v: ans + k, why: '비의 한 칸 값을 한 번 더 더한 값입니다.' }, { v: total - k, why: '비율 배분을 잘못한 값입니다.' }]),
    steps: [`비의 합 = ${A} + ${B} = ${A + B}`, `한 칸의 값 = ${fmt(total)} ÷ ${A + B} = ${k}`, `B = ${B} × ${k} = ${fmt(ans)}`],
  };
};

G['ratio.pct'] = (r, d) => {
  if (r.chance(0.5)) {
    const base = r.int(12, 99) * (d >= 3 ? 100 : 10); const p = d <= 2 ? r.pick([5, 10, 15, 20, 25, 30, 40]) : r.int(3, 47) + (d >= 5 ? 0.5 : 0);
    const ans = round(base * p / 100, 1);
    return {
      stem: `${fmt(base)}의 ${p}%는?`,
      ...buildChoices(r, ans, [{ v: round(base * p / 1000, 2), why: '자릿수를 한 자리 잘못 옮긴 값입니다.' }, { v: round(base * (100 - p) / 100, 1), why: `${100 - p}%를 구한 값입니다.` }, { v: round(ans * 10, 1), why: '자릿수 오류입니다.' }, { v: round(base * (p + 1) / 100, 1), why: '백분율을 1%p 크게 적용한 값입니다.' }]),
      steps: [`${fmt(base)} × ${p}/100`, `10% = ${fmt(base / 10)}, 1% = ${fmt(base / 100)} 를 조합하면 ${fmt(ans)}`],
    };
  }
  const whole = r.int(20, 80) * 10; const part = Math.round(whole * r.int(5, 95) / 100);
  const ans = round(part / whole * 100, 1);
  return {
    stem: `${fmt(part)}은(는) ${fmt(whole)}의 몇 %인가? (소수 첫째 자리까지)`,
    ...buildChoices(r, ans, [{ v: round(whole / part * 100, 1), why: '기준량과 비교하는 양을 바꿔 계산한 값입니다.' }, { v: round(100 - ans, 1), why: '나머지 부분의 비율입니다.' }, { v: round(ans + 2.5, 1), why: '어림 오차가 큰 값입니다.' }, { v: round(ans - 1.5, 1), why: '나눗셈 오류입니다.' }], { fmt: (v) => `${v}%` }),
    steps: [`백분율 = ${fmt(part)} ÷ ${fmt(whole)} × 100`, `= ${ans}%`],
  };
};

G['ratio.change'] = (r, d) => {
  const a = r.int(20, 200) * (d >= 3 ? 10 : 1); const rate = r.int(-40, 60); const b = Math.round(a * (1 + rate / 100)) + (d >= 4 ? r.int(-3, 3) : 0);
  const ans = round((b - a) / a * 100, 1);
  return {
    stem: `어떤 기관의 예산이 2024년 ${fmt(a)}억 원에서 2025년 ${fmt(b)}억 원으로 변했다. 2025년의 전년 대비 증감률은? (소수 첫째 자리까지)`,
    ...buildChoices(r, ans, [{ v: round((b - a) / b * 100, 1), why: '비교 시점(2025년)을 기준으로 나눈 값입니다.' }, { v: round(b / a * 100, 1), why: '증감률이 아닌 지수(비율)입니다.' }, { v: round(-ans, 1), why: '증감 방향을 반대로 본 값입니다.' }, { v: round(ans + 3, 1), why: '계산 오차가 큰 값입니다.' }], { fmt: (v) => `${v > 0 ? '+' : ''}${v}%` }),
    steps: [`증감률 = (${fmt(b)} − ${fmt(a)}) ÷ ${fmt(a)} × 100`, `= ${fmt(b - a)} ÷ ${fmt(a)} × 100 = ${ans}%`],
    mistakes: '분모에 비교 연도 값을 넣는 실수가 가장 흔합니다. 분모는 항상 "기준 시점" 값입니다.',
  };
};

G['ratio.incdec'] = (r, d) => {
  const x = r.pick(d <= 2 ? [10, 20, 30] : [10, 15, 20, 25, 30, 40]); const y = d <= 2 ? x : r.pick([10, 20, 25, 30, 50]);
  const net = round(((1 + x / 100) * (1 - y / 100) - 1) * 100, 2);
  return {
    stem: `어떤 상품의 가격을 ${x}% 인상한 뒤, 인상된 가격에서 다시 ${y}% 인하하였다. 최종 가격은 처음 가격에 비해 몇 % 변했는가?`,
    ...buildChoices(r, net, [{ v: x - y, why: '증감률을 단순히 더하고 뺀 값입니다. 두 번째 증감의 기준이 달라진 점을 놓쳤습니다.' }, { v: -net, why: '증감 방향을 반대로 본 값입니다.' }, { v: round(net - 1, 2), why: '곱셈 계산 오류입니다.' }, { v: round(x * y / 100, 2), why: '곱의 항만 계산한 값입니다.' }], { fmt: (v) => `${v > 0 ? '+' : ''}${v}%` }),
    steps: [`처음 가격을 100이라 하면 인상 후 ${100 + x}`, `${y}% 인하: ${100 + x} × ${(100 - y) / 100} = ${round((100 + x) * (100 - y) / 100, 2)}`, `처음 대비 ${net > 0 ? '+' : ''}${net}%`],
  };
};

G['ratio.share'] = (r, d) => {
  const n = d <= 2 ? 4 : 5; const names = ['서울', '부산', '대구', '인천', '광주'].slice(0, n);
  const vals = names.map(() => r.int(50, 400) * (d >= 3 ? 10 : 1)); const total = sum(vals); const i = r.int(0, n - 1);
  const ans = round(vals[i] / total * 100, 1);
  return {
    stem: `다음은 지역별 신청 건수이다. 전체에서 ${names[i]}이(가) 차지하는 비중은? (소수 첫째 자리까지)<div class="mini-table">${names.map((nm, k) => `${nm} ${fmt(vals[k])}건`).join(' · ')}</div>`,
    ...buildChoices(r, ans, [{ v: round(vals[i] / (total - vals[i]) * 100, 1), why: `분모에서 ${names[i]}을(를) 빼고 계산한 값입니다.` }, { v: round(100 / n, 1), why: '항목 수로 균등 분할한 값입니다.' }, { v: round(ans + 2, 1), why: '계산 오차가 큰 값입니다.' }, { v: round(ans - 2.4, 1), why: '합계를 잘못 구한 값입니다.' }], { fmt: (v) => `${v}%` }),
    steps: [`합계 = ${vals.map(fmt).join(' + ')} = ${fmt(total)}`, `비중 = ${fmt(vals[i])} ÷ ${fmt(total)} × 100 = ${ans}%`],
  };
};

G['ratio.prop'] = (r, d) => {
  const a = r.int(2, 9), b = r.int(2, 9) + a, k = r.int(2, 6 + d * 3);
  const c = a * k, ans = b * k;
  return {
    stem: `비례식 ${a} : ${b} = ${c} : □ 에서 □에 알맞은 수는?`,
    ...buildChoices(r, ans, [{ v: Math.round(c * a / b), why: '비를 거꾸로 적용한 값입니다.' }, { v: c + (b - a), why: '차이를 더해 맞춘 값으로 비례가 아닙니다.' }, { v: ans + k, why: '배수를 하나 더 적용한 값입니다.' }, { v: ans - k, why: '배수를 하나 덜 적용한 값입니다.' }]),
    steps: [`내항의 곱 = 외항의 곱: ${a} × □ = ${b} × ${c}`, `□ = ${b * c} ÷ ${a} = ${ans}`],
  };
};

G['ratio.avg'] = (r, d) => {
  const n1 = r.int(10, 40), n2 = r.int(10, 40), m1 = r.int(55, 90), m2 = r.int(55, 90);
  const groups = [[n1, m1], [n2, m2]];
  if (d >= 4) groups.push([r.int(10, 30), r.int(55, 95)]);
  const N = sum(groups.map((g) => g[0])), S = sum(groups.map((g) => g[0] * g[1]));
  const ans = round(S / N, 1); const simple = round(sum(groups.map((g) => g[1])) / groups.length, 1);
  const label = ['A반', 'B반', 'C반'];
  return {
    stem: `${groups.map((g, i) => `${label[i]} ${g[0]}명의 평균 점수는 ${g[1]}점`).join(', ')}이다. 전체 학생의 평균 점수는? (소수 첫째 자리에서 반올림하지 말고 소수 첫째 자리까지)`,
    ...buildChoices(r, ans, [{ v: simple, why: '인원수를 고려하지 않고 평균끼리 산술평균한 값입니다.' }, { v: round(ans + 1.2, 1), why: '총점 계산 오류입니다.' }, { v: round(ans - 0.8, 1), why: '총 인원 계산 오류입니다.' }, { v: round(S / (N + 1), 1), why: '인원수를 잘못 센 값입니다.' }], { fmt: (v) => `${v}점` }),
    steps: [`총점 = ${groups.map((g) => `${g[0]}×${g[1]}`).join(' + ')} = ${fmt(S)}`, `총 인원 = ${N}명`, `가중평균 = ${fmt(S)} ÷ ${N} ≈ ${ans}점`],
    mistakes: '평균끼리 단순 평균하면 안 됩니다. 인원(가중치)이 다르면 가중평균을 사용해야 합니다.',
  };
};

G['ratio.conc'] = (r, d) => {
  const w1 = r.int(1, 5) * 100, w2 = r.int(1, 5) * 100, c1 = r.int(3, 15), c2 = r.int(3, 20);
  const salt = w1 * c1 / 100 + w2 * c2 / 100; const ans = round(salt / (w1 + w2) * 100, 2);
  return {
    stem: `${c1}% 소금물 ${w1}g과 ${c2}% 소금물 ${w2}g을 섞으면 몇 % 소금물이 되는가?`,
    ...buildChoices(r, ans, [{ v: round((c1 + c2) / 2, 2), why: '양을 고려하지 않고 농도를 단순 평균한 값입니다.' }, { v: c1 + c2, why: '농도를 그대로 더한 값입니다.' }, { v: round(ans + 0.5, 2), why: '소금 양 계산 오류입니다.' }, { v: round(salt / Math.max(w1, w2) * 100, 2), why: '전체 소금물 양을 잘못 잡은 값입니다.' }], { fmt: (v) => `${v}%` }),
    steps: [`소금 양 = ${w1}×${c1}% + ${w2}×${c2}% = ${round(w1 * c1 / 100, 2)} + ${round(w2 * c2 / 100, 2)} = ${round(salt, 2)}g`, `농도 = ${round(salt, 2)} ÷ ${w1 + w2} × 100 = ${ans}%`],
  };
};

G['ratio.discount'] = (r, d) => {
  const p = r.int(2, 30) * 1000 * (d >= 3 ? 10 : 1), a = r.pick([10, 15, 20, 25, 30]), b = r.pick([5, 10, 20]);
  if (d <= 2) {
    const ans = p * (100 - a) / 100;
    return { stem: `정가 ${fmt(p)}원인 상품을 ${a}% 할인하여 판매할 때 판매 가격은?`, ...buildChoices(r, ans, [{ v: p * a / 100, why: '할인 금액을 구한 값입니다.' }, { v: p * (100 + a) / 100, why: '할인이 아닌 인상을 적용한 값입니다.' }, { v: ans - 1000, why: '계산 오류입니다.' }, { v: p - a * 100, why: '할인율을 금액으로 착각한 값입니다.' }], { fmt: (v) => `${fmt(v)}원` }), steps: [`판매가 = ${fmt(p)} × (1 − ${a / 100})`, `= ${fmt(ans)}원`] };
  }
  const ans = round(p * (100 - a) / 100 * (100 - b) / 100);
  return {
    stem: `정가 ${fmt(p)}원인 상품을 ${a}% 할인한 뒤, 할인된 가격에서 쿠폰으로 ${b}%를 추가 할인받았다. 최종 결제 금액은?`,
    ...buildChoices(r, ans, [{ v: p * (100 - a - b) / 100, why: `할인율을 단순 합산(${a + b}%)한 값입니다.` }, { v: round(p * (100 - a) / 100), why: '추가 할인을 적용하지 않은 값입니다.' }, { v: ans + 1000, why: '계산 오류입니다.' }, { v: round(p * a / 100 * b / 100), why: '할인 금액끼리 곱한 무의미한 값입니다.' }], { fmt: (v) => `${fmt(v)}원` }),
    steps: [`1차 할인: ${fmt(p)} × ${(100 - a) / 100} = ${fmt(p * (100 - a) / 100)}원`, `2차 할인: × ${(100 - b) / 100} = ${fmt(ans)}원`],
  };
};

G['ratio.chain'] = (r, d) => {
  const n = d <= 2 ? 2 : 3; const rates = Array.from({ length: n }, () => r.pick([-20, -10, -5, 5, 10, 20, 25, 30, 50]));
  const base = r.int(10, 90) * 100;
  const mult = rates.reduce((m, x) => m * (1 + x / 100), 1); const ans = round(base * mult);
  return {
    stem: `어떤 지표가 ${fmt(base)}에서 시작하여 ${rates.map((x, i) => `${i + 1}년 차에 ${Math.abs(x)}% ${x > 0 ? '증가' : '감소'}`).join(', ')}하였다. 최종 값은?`,
    ...buildChoices(r, ans, [{ v: round(base * (1 + sum(rates) / 100)), why: `증감률을 단순 합산(${sum(rates)}%)한 값입니다.` }, { v: round(base * mult * 1.05), why: '계산 오류입니다.' }, { v: round(base * (1 + rates[0] / 100)), why: '첫 해 증감만 반영한 값입니다.' }, { v: ans + 100, why: '반올림 과정 오류입니다.' }]),
    steps: [`최종값 = ${fmt(base)} × ${rates.map((x) => `(1${x > 0 ? '+' : '−'}${Math.abs(x) / 100})`).join(' × ')}`, `= ${fmt(base)} × ${round(mult, 4)} ≈ ${fmt(ans)}`],
  };
};

/* ------------------------- 경우의 수와 확률 ------------------------- */
G['prob.perm'] = (r, d) => {
  const n = r.int(4, 5 + d), k = Math.min(n, r.int(2, 3 + (d >= 3 ? 1 : 0)));
  if (d >= 4) {
    const m = r.int(5, 7);
    const ans = fact(m - 1) * 2;
    return { stem: `${m}명이 일렬로 설 때, 특정한 두 사람 A, B가 서로 이웃하여 서는 경우의 수는?`, ...buildChoices(r, ans, [{ v: fact(m), why: '이웃 조건 없이 전체를 배열한 값입니다.' }, { v: fact(m - 1), why: 'A, B의 자리 바꿈(×2)을 빠뜨린 값입니다.' }, { v: fact(m) - ans, why: '이웃하지 않는 경우의 수입니다.' }, { v: fact(m - 2) * 2, why: '묶음을 포함한 개수를 잘못 센 값입니다.' }]), steps: [`A, B를 한 묶음으로 보면 ${m - 1}개를 배열: ${m - 1}! = ${fact(m - 1)}`, `묶음 안에서 A, B 자리 바꿈: 2!`, `${fact(m - 1)} × 2 = ${ans}`] };
  }
  const ans = nPr(n, k);
  return { stem: `${n}명의 후보 중에서 회장, 부회장${k >= 3 ? ', 총무' : ''}${k >= 4 ? ', 서기' : ''}를 각 1명씩 뽑는 경우의 수는?`, ...buildChoices(r, ans, [{ v: nCr(n, k), why: '순서(직책)를 고려하지 않은 조합의 값입니다.' }, { v: n ** k, why: '같은 사람이 여러 직책을 맡는 중복을 허용한 값입니다.' }, { v: nPr(n, k - 1), why: '직책 하나를 빠뜨린 값입니다.' }, { v: ans * 2, why: '계산 오류입니다.' }]), steps: [`서로 다른 직책이므로 순서가 있는 순열`, `${n}P${k} = ${Array.from({ length: k }, (_, i) => n - i).join(' × ')} = ${ans}`] };
};

G['prob.comb'] = (r, d) => {
  if (d >= 3) {
    const m = r.int(4, 7), f = r.int(3, 6), a = r.int(1, 3), b = r.int(1, 2);
    const ans = nCr(m, a) * nCr(f, b);
    return { stem: `남자 ${m}명, 여자 ${f}명 중에서 남자 ${a}명과 여자 ${b}명을 대표로 뽑는 경우의 수는?`, ...buildChoices(r, ans, [{ v: nCr(m + f, a + b), why: '남녀 구분 없이 뽑은 경우의 수입니다.' }, { v: nCr(m, a) + nCr(f, b), why: '곱의 법칙 대신 합의 법칙을 적용한 값입니다.' }, { v: nPr(m, a) * nPr(f, b), why: '순서를 고려한 순열로 계산한 값입니다.' }, { v: ans * 2, why: '계산 오류입니다.' }]), steps: [`남자: ${m}C${a} = ${nCr(m, a)}`, `여자: ${f}C${b} = ${nCr(f, b)}`, `동시에 일어나므로 곱: ${nCr(m, a)} × ${nCr(f, b)} = ${ans}`] };
  }
  const n = r.int(5, 9), k = r.int(2, 3); const ans = nCr(n, k);
  return { stem: `${n}명 중에서 대표 ${k}명을 뽑는 경우의 수는?`, ...buildChoices(r, ans, [{ v: nPr(n, k), why: '순서를 고려한 순열의 값입니다.' }, { v: n * k, why: '단순 곱으로 계산한 값입니다.' }, { v: nCr(n, k - 1), why: '뽑는 인원을 잘못 적용한 값입니다.' }, { v: ans + n, why: '계산 오류입니다.' }]), steps: [`순서가 없으므로 조합: ${n}C${k}`, `= ${nPr(n, k)} ÷ ${k}! = ${ans}`] };
};

G['prob.rperm'] = (r, d) => {
  const n = r.pick(d <= 2 ? [2, 3, 4] : [3, 4, 5, 6]), k = r.int(3, d <= 2 ? 4 : 5);
  const ans = n ** k;
  return { stem: `숫자 ${Array.from({ length: n }, (_, i) => i + 1).join(', ')}만 사용하여 ${k}자리 비밀번호를 만들려고 한다. 같은 숫자를 여러 번 사용할 수 있을 때 만들 수 있는 비밀번호의 개수는?`, ...buildChoices(r, ans, [{ v: k ** n, why: '밑과 지수를 바꾼 값입니다.' }, { v: n * k, why: '곱셈으로 단순 계산한 값입니다.' }, { v: n <= k ? fact(n) : nPr(n, k), why: '중복을 허용하지 않은 값입니다.' }, { v: n ** (k - 1), why: '자리 하나를 빠뜨린 값입니다.' }]), steps: [`각 자리에 ${n}가지씩 가능 (중복순열)`, `${n}^${k} = ${ans}`] };
};

G['prob.rcomb'] = (r, d) => {
  const n = r.int(3, 4 + (d >= 3 ? 1 : 0)), k = r.int(3, 4 + d);
  const ans = nCr(n + k - 1, k);
  return { stem: `${n}종류의 음료 중에서 ${k}잔을 주문하려고 한다. 같은 종류를 여러 잔 주문할 수 있을 때, 주문하는 방법의 수는? (주문 순서는 고려하지 않음)`, ...buildChoices(r, ans, [{ v: n ** k, why: '순서를 고려한 중복순열의 값입니다.' }, { v: nCr(n, Math.min(k, n)), why: '중복을 허용하지 않은 조합의 값입니다.' }, { v: nCr(n + k, k), why: '중복조합 공식(n+r−1)을 잘못 적용한 값입니다.' }, { v: ans - n, why: '계산 오류입니다.' }]), steps: [`중복조합: ${n}H${k} = (${n}+${k}−1)C${k}`, `= ${n + k - 1}C${k} = ${ans}`] };
};

G['prob.prob'] = (r, d) => {
  const red = r.int(2, 4 + d), blue = r.int(2, 4 + d), tot = red + blue;
  const nWays = nCr(tot, 2);
  if (d >= 3) {
    // 서로 다른 색일 확률
    const fav = red * blue;
    return { stem: `빨간 공 ${red}개, 파란 공 ${blue}개가 들어 있는 주머니에서 동시에 2개를 꺼낼 때, 두 공의 색이 서로 다를 확률은?`, ...buildChoices(r, [fav, nWays], [{ v: [nCr(red, 2) + nCr(blue, 2), nWays], why: '두 공의 색이 같을 확률입니다.' }, { v: [red * blue, tot * tot], why: '복원 추출처럼 분모를 잡은 값입니다.' }, { v: [2 * red * blue, tot * tot], why: '복원 추출로 계산한 값입니다.' }, { v: [red, tot], why: '한 개를 꺼낼 때의 확률입니다.' }], { fmt: (v) => fracHtml(v[0], v[1]), key: (v) => fracKey(v[0], v[1]) }), steps: [`전체: ${tot}C2 = ${nWays}`, `색이 다른 경우: 빨강 1 × 파랑 1 = ${red} × ${blue} = ${fav}`, `확률 = ${fav}/${nWays} = ${fracHtml(fav, nWays)}`], quick: '여사건(같은 색)을 구해 1에서 빼도 됩니다.' };
  }
  const fav = nCr(red, 2);
  return { stem: `빨간 공 ${red}개, 파란 공 ${blue}개가 들어 있는 주머니에서 동시에 2개를 꺼낼 때, 2개 모두 빨간 공일 확률은?`, ...buildChoices(r, [fav, nWays], [{ v: [red * red, tot * tot], why: '꺼낸 공을 다시 넣는 복원 추출로 계산한 값입니다.' }, { v: [red, tot], why: '1개를 꺼낼 때의 확률입니다.' }, { v: [nCr(blue, 2), nWays], why: '모두 파란 공일 확률입니다.' }, { v: [nWays - fav, nWays], why: '여사건의 확률입니다.' }], { fmt: (v) => fracHtml(v[0], v[1]), key: (v) => fracKey(v[0], v[1]) }), steps: [`전체 경우: ${tot}C2 = ${nWays}`, `빨간 공 2개: ${red}C2 = ${fav}`, `확률 = ${fav}/${nWays} = ${fracHtml(fav, nWays)}`] };
};

G['prob.cond'] = (r, d) => {
  const mA = r.int(10, 40), mB = r.int(10, 40), fA = r.int(10, 40), fB = r.int(10, 40);
  const tot = mA + mB + fA + fB;
  return {
    stem: `어느 부서 직원을 조사한 결과가 다음과 같다. 임의로 뽑은 직원이 여성일 때, 그 직원이 재택근무자일 확률은?<table class="qtable"><tr><th></th><th>재택근무</th><th>출근근무</th></tr><tr><th>남성</th><td>${mA}</td><td>${mB}</td></tr><tr><th>여성</th><td>${fA}</td><td>${fB}</td></tr></table>`,
    ...buildChoices(r, [fA, fA + fB], [{ v: [fA, tot], why: '조건(여성) 없이 전체에서 여성 재택근무자의 비율을 구한 값입니다.' }, { v: [fA, mA + fA], why: '재택근무자 중 여성일 확률(조건을 거꾸로 적용)입니다.' }, { v: [mA, mA + mB], why: '남성 중 재택근무 확률입니다.' }, { v: [fB, fA + fB], why: '여성 중 출근근무 확률입니다.' }], { fmt: (v) => fracHtml(v[0], v[1]), key: (v) => fracKey(v[0], v[1]) }),
    steps: [`조건(여성)으로 표본공간을 좁힙니다: 여성 = ${fA} + ${fB} = ${fA + fB}명`, `그중 재택근무 = ${fA}명`, `P(재택|여성) = ${fA}/${fA + fB} = ${fracHtml(fA, fA + fB)}`],
  };
};

G['prob.apply'] = (r, d) => {
  const hasZero = d >= 3;
  const digits = r.sample(hasZero ? [0, 1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7], d >= 4 ? 5 : 4).sort((a, b) => a - b);
  if (hasZero && !digits.includes(0)) digits[0] = 0;
  digits.sort((a, b) => a - b);
  const cond = r.pick(['even', 'gt']);
  const thr = r.pick([300, 400, 500]);
  let count = 0, all = 0;
  for (const a of digits) for (const b of digits) for (const c of digits) {
    if (a === b || b === c || a === c || a === 0) continue;
    all++;
    const v = a * 100 + b * 10 + c;
    if (cond === 'even' ? c % 2 === 0 : v > thr) count++;
  }
  return {
    stem: `${digits.length}장의 숫자 카드 ${digits.join(', ')} 중 3장을 뽑아 세 자리 자연수를 만들 때, ${cond === 'even' ? '짝수' : `${thr}보다 큰 수`}의 개수는? (같은 카드는 한 번만 사용)`,
    ...buildChoices(r, count, [{ v: all, why: '조건을 적용하지 않은 전체 세 자리 수의 개수입니다.' }, { v: all - count, why: '조건을 만족하지 않는 수의 개수입니다.' }, { v: count + (hasZero ? 3 : 2), why: hasZero ? '맨 앞자리에 0이 오는 경우를 빼지 않은 값입니다.' : '경우를 중복으로 센 값입니다.' }, { v: Math.max(1, count - 2), why: '일부 경우를 빠뜨린 값입니다.' }]),
    steps: cond === 'even'
      ? [`일의 자리를 짝수(${digits.filter((x) => x % 2 === 0).join(', ')})로 먼저 정합니다.`, hasZero ? '일의 자리가 0인 경우와 아닌 경우를 나누어, 백의 자리에 0이 오지 않게 셉니다.' : '나머지 두 자리를 남은 카드로 배열합니다.', `합계 ${count}개`]
      : [`백의 자리가 ${Math.floor(thr / 100)}보다 큰 경우와, ${Math.floor(thr / 100)}이면서 나머지가 ${thr % 100}보다 큰 경우를 셉니다.`, `합계 ${count}개`],
  };
};

/* ------------------------- 응용수리 ------------------------- */
G['applied.speed'] = (r, d) => {
  if (d >= 3) {
    const v1 = r.pick([3, 4, 5, 6]), v2 = r.pick([2, 3, 4]) + v1; // 갈 때 v1, 올 때 v2 (km/h)
    const dist = r.int(2, 6) * lcm(v1, v2) / (d >= 4 ? 1 : 1);
    const totalH = dist / v1 + dist / v2;
    const totMin = Math.round(totalH * 60);
    return { stem: `집에서 공원까지 갈 때는 시속 ${v1}km, 돌아올 때는 같은 길을 시속 ${v2}km로 걸어 왕복하는 데 총 ${Math.floor(totMin / 60)}시간${totMin % 60 ? ` ${totMin % 60}분` : ''}이 걸렸다. 집에서 공원까지의 거리는?`, ...buildChoices(r, dist, [{ v: round(totalH * (v1 + v2) / 2 / 2, 1), why: '평균 속력을 (v₁+v₂)/2로 잘못 잡은 값입니다.' }, { v: dist * 2, why: '왕복 거리를 구한 값입니다.' }, { v: round(totalH * v1, 1), why: '전체 시간을 한 방향 속력에만 적용한 값입니다.' }, { v: dist + v1, why: '계산 오류입니다.' }], { fmt: (v) => `${fmt(v)}km` }), steps: [`거리를 x km라 하면 x/${v1} + x/${v2} = ${round(totalH, 3)}`, `x × (${v1 + v2})/${v1 * v2} = ${round(totalH, 3)}`, `x = ${dist}km`] };
  }
  const v = r.int(4, 15) * 5, t = r.pick([0.5, 1, 1.5, 2, 2.5, 3]);
  const ans = v * t;
  return { stem: `시속 ${v}km로 ${t * 60}분 동안 이동한 거리는?`, ...buildChoices(r, ans, [{ v: v * t * 60, why: '분을 시간으로 바꾸지 않고 곱한 값입니다.' }, { v: round(v / t, 1), why: '거리를 속력÷시간으로 잘못 구한 값입니다.' }, { v: ans + 5, why: '계산 오류입니다.' }, { v: v, why: '1시간 동안의 거리입니다.' }], { fmt: (v2) => `${fmt(v2)}km` }), steps: [`${t * 60}분 = ${t}시간`, `거리 = ${v} × ${t} = ${ans}km`] };
};

G['applied.work'] = (r, d) => {
  const pairs = d <= 2 ? [[6, 3], [12, 6], [4, 12], [10, 15], [6, 12]] : [[10, 15], [20, 30], [12, 4], [15, 10], [18, 9], [24, 12], [30, 20], [21, 28]];
  const [a, b] = r.pick(pairs); const ans = round(a * b / (a + b), 2);
  return { stem: `어떤 일을 A 혼자 하면 ${a}일, B 혼자 하면 ${b}일이 걸린다. A와 B가 함께 하면 며칠이 걸리는가?`, ...buildChoices(r, ans, [{ v: (a + b) / 2, why: '두 사람의 기간을 평균한 값입니다.' }, { v: Math.abs(a - b), why: '기간의 차를 구한 값입니다.' }, { v: a + b, why: '기간을 더한 값입니다.' }, { v: ans + 1, why: '계산 오류입니다.' }], { fmt: (v) => `${fmt(v)}일` }), steps: [`전체 일을 1로 두면 하루 작업량: A = 1/${a}, B = 1/${b}`, `함께 = 1/${a} + 1/${b} = ${a + b}/${a * b}`, `걸리는 기간 = ${a * b}/${a + b} = ${ans}일`] };
};

G['applied.conc'] = (r, d) => {
  const w = r.int(2, 6) * 100, c = r.pick([4, 5, 6, 8, 10, 12]); const salt = w * c / 100;
  const target = r.pick([c + 2, c + 4, Math.round(c * 1.5)]);
  // 물 증발량 x: salt/(w-x) = target/100 → x = w - salt*100/target
  const x = round(w - salt * 100 / target, 1);
  return { stem: `${c}% 소금물 ${w}g에서 물을 증발시켜 ${target}% 소금물을 만들려고 한다. 증발시켜야 하는 물의 양은?`, ...buildChoices(r, x, [{ v: round(w * (target - c) / 100, 1), why: '농도 차이만큼의 비율을 전체에 곱한 잘못된 값입니다.' }, { v: round(salt * 100 / target, 1), why: '증발 후 남은 소금물의 양입니다.' }, { v: round(x + 20, 1), why: '계산 오류입니다.' }, { v: round(w - salt * target, 1) > 0 ? round(w - salt * target, 1) : round(x / 2, 1), why: '식 세우기 오류입니다.' }], { fmt: (v) => `${fmt(v)}g` }), steps: [`소금 양은 변하지 않음: ${w} × ${c}% = ${salt}g`, `증발 후 소금물 = ${salt} ÷ ${target}% = ${round(salt * 100 / target, 1)}g`, `증발량 = ${w} − ${round(salt * 100 / target, 1)} = ${x}g`] };
};

G['applied.age'] = (r, d) => {
  const son = r.int(4, 15), k = r.int(3, 5); const dad = son * k;
  // n년 후 아버지 = m × 아들
  let n, m;
  for (m = 2; m < k; m++) { const nn = (dad - m * son) / (m - 1); if (Number.isInteger(nn) && nn > 0 && nn < 40) { n = nn; break; } }
  if (!n) { n = 0; }
  if (!n) return G['applied.age'](r, d);
  return { stem: `현재 아버지의 나이는 아들 나이의 ${k}배이고, ${n}년 후에는 아버지의 나이가 아들 나이의 ${m}배가 된다. 현재 아들의 나이는?`, ...buildChoices(r, son, [{ v: son + n, why: `${n}년 후 아들의 나이입니다.` }, { v: dad, why: '아버지의 현재 나이입니다.' }, { v: son + 2, why: '식 정리 오류입니다.' }, { v: Math.max(1, son - 2), why: '식 정리 오류입니다.' }], { fmt: (v) => `${v}세` }), steps: [`아들 x세, 아버지 ${k}x세`, `${n}년 후: ${k}x + ${n} = ${m}(x + ${n})`, `${k - m}x = ${(m - 1) * n} → x = ${son}`], quick: '보기를 대입해 두 조건을 확인하면 빠릅니다.' };
};

G['applied.price'] = (r, d) => {
  const p1 = r.int(5, 15) * 100, p2 = r.int(16, 30) * 100, a = r.int(2, 9), b = r.int(2, 9); const N = a + b, C = a * p1 + b * p2;
  return { stem: `개당 ${fmt(p1)}원인 사과와 개당 ${fmt(p2)}원인 배를 합하여 ${N}개 사고 ${fmt(C)}원을 지불했다. 산 배의 개수는?`, ...buildChoices(r, b, [{ v: a, why: '사과의 개수입니다.' }, { v: b + 1, why: '식 계산 오류입니다.' }, { v: Math.max(1, b - 1), why: '식 계산 오류입니다.' }, { v: Math.round(C / p2), why: '모두 배를 샀다고 가정한 값입니다.' }], { fmt: (v) => `${v}개` }), steps: [`배를 x개라 하면 사과는 (${N} − x)개`, `${p1}(${N} − x) + ${p2}x = ${C}`, `${p2 - p1}x = ${C - p1 * N} → x = ${b}`] };
};

G['applied.profit'] = (r, d) => {
  const cost = r.int(10, 80) * 1000, m = r.pick([20, 30, 40, 50]), dc = r.pick([10, 15, 20, 25]);
  const list = cost * (100 + m) / 100, sale = list * (100 - dc) / 100, profit = round(sale - cost);
  return { stem: `원가 ${fmt(cost)}원인 상품에 ${m}%의 이익을 붙여 정가를 정했다가, 정가에서 ${dc}% 할인하여 판매하였다. 이 상품 1개를 팔 때의 이익은?`, ...buildChoices(r, profit, [{ v: round(cost * (m - dc) / 100), why: '이익률에서 할인율을 단순히 뺀 값입니다.' }, { v: round(list - cost), why: '할인 전 이익입니다.' }, { v: round(sale), why: '판매 가격입니다.' }, { v: profit + 500, why: '계산 오류입니다.' }], { fmt: (v) => `${fmt(v)}원` }), steps: [`정가 = ${fmt(cost)} × ${(100 + m) / 100} = ${fmt(list)}원`, `판매가 = ${fmt(list)} × ${(100 - dc) / 100} = ${fmt(sale)}원`, `이익 = ${fmt(sale)} − ${fmt(cost)} = ${fmt(profit)}원`] };
};

G['applied.clock'] = (r, d) => {
  if (r.chance(0.5)) {
    const h = r.int(1, 11), mi = r.pick(d <= 2 ? [0, 30] : [10, 15, 20, 25, 35, 40, 50]);
    let ang = Math.abs(30 * h + 0.5 * mi - 6 * mi); if (ang > 180) ang = 360 - ang;
    return { stem: `${h}시 ${mi}분일 때, 시침과 분침이 이루는 작은 쪽 각의 크기는?`, ...buildChoices(r, ang, [{ v: Math.abs(30 * h - 6 * mi) > 180 ? 360 - Math.abs(30 * h - 6 * mi) : Math.abs(30 * h - 6 * mi), why: '분이 지나는 동안 시침도 움직이는 것(0.5°/분)을 반영하지 않은 값입니다.' }, { v: 360 - ang, why: '큰 쪽 각입니다.' }, { v: ang + 5, why: '시침 이동량 계산 오류입니다.' }, { v: Math.abs(ang - 15), why: '계산 오류입니다.' }], { fmt: (v) => `${v}°` }), steps: [`시침: 30° × ${h} + 0.5° × ${mi} = ${30 * h + 0.5 * mi}°`, `분침: 6° × ${mi} = ${6 * mi}°`, `차이 = ${Math.abs(30 * h + 0.5 * mi - 6 * mi)}° → 작은 쪽 각 ${ang}°`] };
  }
  const days = ['월', '화', '수', '목', '금', '토', '일']; const s = r.int(0, 6), n = r.int(30, 50 * d + 50);
  const ans = days[(s + n) % 7];
  return { stem: `오늘이 ${days[s]}요일일 때, ${n}일 후는 무슨 요일인가?`, ...buildChoices(r, ans + '요일', [1, 2, 3, 5, 6].map((k) => ({ v: days[(s + n + k) % 7] + '요일', why: k === 1 ? '오늘을 1일째로 세어 하루 어긋난 값입니다.' : '7로 나눈 나머지 계산 오류입니다.' }))), steps: [`${n} ÷ 7 = ${Math.floor(n / 7)} … ${n % 7}`, `${days[s]}요일에서 ${n % 7}일 후 → ${ans}요일`] };
};

G['applied.eq'] = (r, d) => {
  const rab = r.int(3, 10 + d * 3), chk = r.int(3, 10 + d * 3); const H = rab + chk, L = rab * 4 + chk * 2;
  if (d >= 3) {
    // 의자 문제: 긴 의자에 a명씩 앉으면 b명이 남고, c명씩 앉으면 의자 e개가 비고 마지막 의자에 f명
    const benches = r.int(6, 15), a = r.int(4, 5), c = a + r.int(1, 2), left = r.int(2, 7);
    const people = a * benches + left;
    // c명씩 앉으면 몇 개의 의자가 필요한가? = ceil(people/c)
    const need = Math.ceil(people / c);
    return { stem: `긴 의자 ${benches}개에 ${a}명씩 앉으면 ${left}명이 앉지 못한다. 같은 인원이 ${c}명씩 앉는다면 필요한 의자는 최소 몇 개인가?`, ...buildChoices(r, need, [{ v: Math.floor(people / c), why: '나머지 인원을 위한 의자를 빼먹은 값입니다.' }, { v: benches, why: '현재 의자 수입니다.' }, { v: need + 1, why: '올림 처리 오류입니다.' }, { v: Math.ceil(people / a), why: `${a}명씩 앉을 때 필요한 의자 수입니다.` }], { fmt: (v) => `${v}개` }), steps: [`전체 인원 = ${a} × ${benches} + ${left} = ${people}명`, `${people} ÷ ${c} = ${round(people / c, 2)} → 올림하여 ${need}개`] };
  }
  return { stem: `닭과 토끼가 모두 ${H}마리이고, 다리 수의 합은 ${L}개이다. 토끼는 몇 마리인가?`, ...buildChoices(r, rab, [{ v: chk, why: '닭의 수입니다.' }, { v: rab + 2, why: '계산 오류입니다.' }, { v: Math.round(L / 4), why: '모두 토끼라 가정한 값입니다.' }, { v: Math.max(1, rab - 1), why: '계산 오류입니다.' }], { fmt: (v) => `${v}마리` }), steps: [`모두 닭이라 하면 다리 = ${H} × 2 = ${H * 2}개`, `실제와의 차이 = ${L} − ${H * 2} = ${L - H * 2}`, `토끼 1마리당 다리 2개 차이 → 토끼 = ${(L - H * 2) / 2}마리`] };
};

G['applied.seq'] = (r, d) => {
  const a = r.int(2, 20), dd = r.int(2, 4 + d * 2), n = r.int(8, 10 + d * 4);
  if (d >= 3) {
    const an = a + (n - 1) * dd, S = n * (a + an) / 2;
    return { stem: `첫째 항이 ${a}, 공차가 ${dd}인 등차수열의 첫째 항부터 제${n}항까지의 합은?`, ...buildChoices(r, S, [{ v: n * (a + a + n * dd) / 2, why: '마지막 항을 a + n·d로 잘못 구한 값입니다.' }, { v: an, why: `제${n}항의 값입니다.` }, { v: S - an, why: `제${n - 1}항까지의 합입니다.` }, { v: S + a, why: '계산 오류입니다.' }]), steps: [`제${n}항 = ${a} + (${n}−1)×${dd} = ${an}`, `합 = ${n} × (${a} + ${an}) ÷ 2 = ${S}`] };
  }
  const an = a + (n - 1) * dd;
  return { stem: `첫째 항이 ${a}, 공차가 ${dd}인 등차수열의 제${n}항은?`, ...buildChoices(r, an, [{ v: a + n * dd, why: '(n−1) 대신 n을 곱한 값입니다.' }, { v: an - dd, why: `제${n - 1}항입니다.` }, { v: a * n, why: '첫째 항에 n을 곱한 값입니다.' }, { v: an + 1, why: '계산 오류입니다.' }]), steps: [`aₙ = a + (n−1)d = ${a} + ${n - 1} × ${dd} = ${an}`] };
};

G['applied.pattern'] = (r, d) => {
  const pool = ['빨강', '주황', '노랑', '초록', '파랑', '남색', '보라'];
  const p = r.int(3, 4 + Math.min(d, 3)); const cyc = pool.slice(0, p); const n = r.int(50, 100 * d + 100);
  const ans = cyc[(n - 1) % p];
  return { stem: `전구가 ${cyc.join(' → ')} 순서로 반복하여 켜진다. ${n}번째로 켜지는 전구의 색은?`, ...buildChoices(r, ans, cyc.filter((c) => c !== ans).map((c) => ({ v: c, why: c === cyc[n % p] ? '나머지를 1 크게 잡은 값입니다(1번째부터 세는 것에 유의).' : '주기 나머지 계산 오류입니다.' })), { filler: (i) => ({ v: pool[(p + i) % 7], why: '반복 주기에 없는 색입니다.' }) }), steps: [`주기 = ${p}`, `${n} ÷ ${p} = ${Math.floor(n / p)} … ${n % p}`, `나머지 ${n % p || p} → ${n % p || p}번째 색 = ${ans}`] };
};

G['applied.etc'] = (r, d) => {
  const a = r.pick([6, 8, 9, 10, 12, 15]), b = r.pick([14, 16, 18, 20, 21, 24, 25]); const L = lcm(a, b);
  const start = r.int(6, 9);
  const tot = start * 60 + L; const hh = Math.floor(tot / 60), mm = tot % 60;
  const t = (x) => `${Math.floor(x / 60)}시 ${String(x % 60).padStart(2, '0')}분`;
  return { stem: `A 버스는 ${a}분마다, B 버스는 ${b}분마다 출발한다. 오전 ${start}시에 두 버스가 동시에 출발했다면, 다음에 처음으로 동시에 출발하는 시각은?`, ...buildChoices(r, `${hh}시 ${String(mm).padStart(2, '0')}분`, [{ v: t(start * 60 + a * b), why: '최소공배수 대신 두 수의 곱을 사용한 값입니다.' }, { v: t(start * 60 + gcd(a, b)), why: '최대공약수를 사용한 값입니다.' }, { v: t(start * 60 + a + b), why: '두 간격을 더한 값입니다.' }, { v: t(start * 60 + L + a), why: '한 주기 뒤를 계산한 값입니다.' }]), steps: [`${a}와 ${b}의 최소공배수 = ${L}`, `${start}시 + ${L}분 = ${hh}시 ${String(mm).padStart(2, '0')}분`] };
};

export default G;
