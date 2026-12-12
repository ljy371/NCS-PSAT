// 논리·추론 문제 생성기 (전수 탐색으로 정답의 유일성 검증)
import { buildChoices, fmt, ALPHA, CIRCLED, josa } from './core.js';

const G = {};
function perms(arr) {
  if (arr.length <= 1) return [arr.slice()];
  const out = [];
  arr.forEach((x, i) => { for (const p of perms([...arr.slice(0, i), ...arr.slice(i + 1)])) out.push([x, ...p]); });
  return out;
}

/* ---------------- 수열 추론 ---------------- */
G['logic.seq'] = (r, d) => {
  const kinds = d <= 2 ? ['ar', 'geo', 'diff'] : d <= 3 ? ['diff', 'alt', 'fib', 'lin'] : ['alt', 'fib', 'lin', 'diff2'];
  const k = r.pick(kinds);
  let seq = [], rule = '';
  if (k === 'ar') { const a = r.int(1, 30), dd = r.int(2, 9) * r.sign(); seq = Array.from({ length: 7 }, (_, i) => a + i * dd + (dd < 0 ? 60 : 0)); rule = `앞의 수에 ${dd > 0 ? '+' : ''}${dd}씩 더하는 등차수열`; }
  else if (k === 'geo') { const a = r.int(1, 5), q = r.pick([2, 3]); seq = Array.from({ length: 6 }, (_, i) => a * q ** i); rule = `앞의 수에 ×${q}를 하는 등비수열`; }
  else if (k === 'diff') { const a = r.int(1, 20), s = r.int(1, 4), t = r.int(1, 3); let v = a; seq = [a]; for (let i = 0; i < 6; i++) { v += s + i * t; seq.push(v); } rule = `차이가 ${s}, ${s + t}, ${s + 2 * t}, …로 ${t}씩 커지는 계차수열`; }
  else if (k === 'alt') { const a = r.int(1, 20), b = r.int(20, 50), p = r.int(2, 6), q2 = r.int(2, 6); seq = Array.from({ length: 8 }, (_, i) => (i % 2 === 0 ? a + (i / 2) * p : b - ((i - 1) / 2) * q2)); rule = `홀수 번째 항은 +${p}, 짝수 번째 항은 −${q2}씩 변하는 교대수열`; }
  else if (k === 'fib') { const a = r.int(1, 5), b = r.int(1, 6); seq = [a, b]; while (seq.length < 8) seq.push(seq[seq.length - 1] + seq[seq.length - 2]); rule = '앞의 두 항을 더하면 다음 항이 되는 피보나치형 수열'; }
  else if (k === 'lin') { const a = r.int(1, 5), m = r.pick([2, 3]), c = r.int(1, 3) * r.sign(); seq = [a]; while (seq.length < 6) seq.push(seq[seq.length - 1] * m + c); rule = `앞의 수 × ${m} ${c > 0 ? '+' : '−'} ${Math.abs(c)}`; }
  else { const a = r.int(1, 4); seq = Array.from({ length: 7 }, (_, i) => (i + a) ** 2 + (i % 2 ? 1 : -1)); rule = `(n+${a - 1})² 에 −1, +1을 번갈아 적용`; }
  const hide = seq.length - 1;
  const ans = seq[hide];
  const shown = seq.map((v, i) => (i === hide ? '( ? )' : fmt(v))).join(', ');
  const prev = seq[hide - 1];
  return {
    stem: `다음 수열의 규칙을 찾아 ( ? )에 알맞은 수를 고르면?<div class="expr">${shown}</div>`,
    ...buildChoices(r, ans, [{ v: ans + 1, why: '규칙의 마지막 단계를 1 차이로 계산한 값입니다.' }, { v: prev + (prev - seq[hide - 2]), why: '단순 등차(직전 차이 반복)로 가정한 값입니다.' }, { v: ans - 2, why: '규칙을 잘못 적용한 값입니다.' }, { v: ans + (ans - prev), why: '한 항을 더 진행한 값입니다.' }]),
    steps: [`규칙: ${rule}`, `따라서 ( ? ) = ${fmt(ans)}`],
  };
};

/* ---------------- 규칙 찾기 (문자) ---------------- */
const KCON = ['ㄱ', 'ㄴ', 'ㄷ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const ABC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
G['logic.rule'] = (r, d) => {
  const useK = r.chance(0.5); const alpha = useK ? KCON : ABC; const N = alpha.length;
  const start = r.int(0, N - 1);
  const mode = d <= 2 ? 'const' : r.pick(['inc', 'alt']);
  const steps = mode === 'const' ? Array(6).fill(r.int(2, 4)) : mode === 'inc' ? [1, 2, 3, 4, 5, 6] : [r.int(2, 4), -1, r.int(2, 4), -1, r.int(2, 4), -1].map((x, i, a) => (i % 2 ? -1 : a[0]));
  const idx = [start]; for (let i = 0; i < 5; i++) idx.push(((idx[i] + steps[i]) % N + N) % N);
  const ansIdx = idx[5]; const ans = alpha[ansIdx];
  const shown = idx.slice(0, 5).map((i) => alpha[i]).join(' ');
  return {
    stem: `다음 문자 배열의 규칙에 따라 ( ? )에 들어갈 문자는?<div class="expr">${shown} ( ? )</div>`,
    ...buildChoices(r, ans, [1, -1, 2, -2].map((k) => ({ v: alpha[((ansIdx + k) % N + N) % N], why: `순서를 ${Math.abs(k)}칸 ${k > 0 ? '더' : '덜'} 이동한 문자입니다.` })), { filler: (i) => ({ v: alpha[(ansIdx + 3 + i) % N], why: '규칙과 무관한 문자입니다.' }) }),
    steps: [`각 문자를 순서 번호로 바꿉니다 (${useK ? 'ㄱ=1, ㄴ=2, …, ㅎ=14' : 'A=1, B=2, …, Z=26'}).`, `번호: ${idx.slice(0, 5).map((i) => i + 1).join(', ')} → 차이: ${steps.slice(0, 4).join(', ')}`, `다음 차이 ${steps[4]} 적용 → ${ansIdx + 1}번 = ${ans}`],
  };
};

/* ---------------- 도형 추리 ---------------- */
function cellSvg(angle, dots, shape, size = 64) {
  const c = size / 2;
  const shp = shape === 0 ? `<circle cx="${c}" cy="${c}" r="${c - 6}" fill="none" stroke="currentColor" stroke-width="2"/>`
    : shape === 1 ? `<rect x="6" y="6" width="${size - 12}" height="${size - 12}" fill="none" stroke="currentColor" stroke-width="2"/>`
      : `<polygon points="${c},5 ${size - 5},${size - 6} 5,${size - 6}" fill="none" stroke="currentColor" stroke-width="2"/>`;
  const arrow = `<g transform="rotate(${angle} ${c} ${c})"><line x1="${c}" y1="${c + 12}" x2="${c}" y2="${c - 14}" stroke="currentColor" stroke-width="3"/><polygon points="${c},${c - 20} ${c - 6},${c - 10} ${c + 6},${c - 10}" fill="currentColor"/></g>`;
  let dotsSvg = '';
  for (let i = 0; i < dots; i++) dotsSvg += `<circle cx="${c - (dots - 1) * 5 + i * 10}" cy="${c + 20}" r="3.2" fill="currentColor"/>`;
  return `<svg class="fig" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" role="img" aria-label="도형">${shp}${arrow}${dotsSvg}</svg>`;
}
G['logic.figure'] = (r, d) => {
  const step = r.pick(d <= 2 ? [90] : [45, 90, 135]);
  const base = r.pick([0, 45, 90]);
  const shapes = r.shuffle([0, 1, 2]);
  const cell = (row, col) => ({ a: (base + row * 90 + col * step) % 360, n: ((row + col) % 3) + 1, s: shapes[row] });
  let grid = '<div class="fig-grid">';
  for (let row = 0; row < 3; row++) for (let col = 0; col < 3; col++) {
    if (row === 2 && col === 2) grid += '<div class="fig-cell q">?</div>';
    else { const c = cell(row, col); grid += `<div class="fig-cell">${cellSvg(c.a, c.n, c.s)}</div>`; }
  }
  grid += '</div>';
  const t = cell(2, 2);
  const key = (v) => `${v.a}|${v.n}|${v.s}`;
  const res = buildChoices(r, t, [
    { v: { ...t, a: (t.a + 90) % 360 }, why: '화살표 회전 규칙을 한 번 더 적용한 도형입니다.' },
    { v: { ...t, n: (t.n % 3) + 1 }, why: '점의 개수 규칙이 맞지 않습니다.' },
    { v: { ...t, s: shapes[1] }, why: '행마다 같은 바깥 도형이 유지되는 규칙에 어긋납니다.' },
    { v: { ...t, a: (t.a + 180) % 360, n: (t.n % 3) + 1 }, why: '회전과 점 개수가 모두 맞지 않습니다.' },
    { v: { ...t, a: (t.a + 270) % 360 }, why: '회전 방향을 반대로 적용한 도형입니다.' },
  ], { fmt: (v) => cellSvg(v.a, v.n, v.s, 56), key });
  return {
    stem: `다음 도형의 배열 규칙을 찾아 ? 에 들어갈 도형을 고르면?${grid}`,
    ...res,
    steps: ['바깥 도형: 같은 행에서는 모양이 유지됩니다.', `화살표: 오른쪽으로 한 칸 갈 때마다 시계 방향으로 ${step}° 회전, 아래로 한 칸 갈 때마다 90° 회전합니다.`, '점의 개수: 1 → 2 → 3 순서로 순환하며, 한 칸 아래로 갈 때 한 단계씩 밀립니다.', `따라서 ? 는 화살표 ${t.a}°, 점 ${t.n}개입니다.`],
    choiceClass: 'fig-choices',
  };
};

/* ---------------- 조건 추리 (좌석 배치) ---------------- */
function seatingConstraints(people, sol, r) {
  const pos = (p, s) => s.indexOf(p) + 1;
  const n = people.length;
  const C = [];
  for (let t = 0; t < 40; t++) {
    const kind = r.int(0, 5);
    const a = r.pick(people); let b = r.pick(people); if (a === b) continue;
    let c;
    if (kind === 0) c = { text: `${a}는 ${b}의 바로 왼쪽에 앉는다.`, f: (s) => pos(a, s) + 1 === pos(b, s) };
    else if (kind === 1) c = { text: `${a}는 ${b}보다 왼쪽에 앉는다.`, f: (s) => pos(a, s) < pos(b, s) };
    else if (kind === 2) c = { text: `${a}와 ${b}는 이웃하여 앉지 않는다.`, f: (s) => Math.abs(pos(a, s) - pos(b, s)) !== 1 };
    else if (kind === 3) c = { text: `${a}는 양 끝 자리 중 하나에 앉는다.`, f: (s) => pos(a, s) === 1 || pos(a, s) === n };
    else if (kind === 4) c = { text: `${a}는 가운데 자리(${Math.ceil(n / 2)}번)에 앉지 않는다.`, f: (s) => pos(a, s) !== Math.ceil(n / 2) };
    else c = { text: `${a}와 ${b} 사이에는 한 명이 앉는다.`, f: (s) => Math.abs(pos(a, s) - pos(b, s)) === 2 };
    if (c.f(sol) && !C.some((x) => x.text === c.text)) C.push(c);
  }
  return C;
}
G['logic.cond'] = (r, d) => {
  const n = d <= 2 ? 4 : 5; const people = ALPHA.slice(0, n);
  const all = perms(people);
  for (let tries = 0; tries < 30; tries++) {
    const sol = r.pick(all);
    const pool = r.shuffle(seatingConstraints(people, sol, r));
    const chosen = [];
    let cands = all;
    for (const c of pool) {
      const next = cands.filter(c.f);
      if (next.length < cands.length) { chosen.push(c); cands = next; }
      if (cands.length === 1) break;
    }
    if (cands.length !== 1 || chosen.length < 3) continue;
    const pos = (p) => sol.indexOf(p) + 1;
    const p0 = r.pick(people);
    const right = `${p0}는 ${pos(p0)}번 자리에 앉는다.`;
    const wrongs = [];
    for (const p of r.shuffle(people)) {
      const k = r.pick([1, 2, 3, 4, 5].slice(0, n).filter((x) => x !== pos(p)));
      wrongs.push({ v: `${p}는 ${k}번 자리에 앉는다.`, why: `${p}의 자리는 ${pos(p)}번입니다.` });
    }
    const a = sol[0], b = sol[n - 1];
    wrongs.push({ v: `${b}는 ${a}보다 왼쪽에 앉는다.`, why: `${a}가 1번, ${b}가 ${n}번입니다.` });
    return {
      stem: `${people.join(', ')} ${n}명이 왼쪽부터 1번~${n}번 자리에 한 명씩 앉으려고 한다. 다음 조건을 모두 만족할 때 반드시 참인 것은?<ul class="conds">${chosen.map((c) => `<li>${c.text}</li>`).join('')}</ul>`,
      ...buildChoices(r, right, wrongs),
      steps: ['조건을 모두 만족하는 배치를 찾으면 유일하게 다음과 같습니다.', `1번~${n}번: ${sol.join(' – ')}`, `따라서 "${right}"가 반드시 참입니다.`],
      alt: '확정적인 조건(양 끝, 바로 옆)부터 배치하고, 나머지는 경우를 나누어 모순을 확인합니다.',
    };
  }
  return G['logic.order'](r, d);
};

/* ---------------- 명제 추리 ---------------- */
const TERMS = [['운동을 좋아하는', '운동을 좋아하지 않는'], ['독서를 좋아하는', '독서를 좋아하지 않는'], ['음악을 좋아하는', '음악을 좋아하지 않는'], ['여행을 좋아하는', '여행을 좋아하지 않는'], ['요리를 좋아하는', '요리를 좋아하지 않는'], ['영화를 좋아하는', '영화를 좋아하지 않는']];
const P = (t, neg) => (neg ? t[1] : t[0]);
function propText(a, an, b, bn) { return `${P(a, an)} 사람은 ${P(b, bn).slice(0, -1)}다.`.replace('좋아하다', '좋아한다').replace('않다', '않는다'); }
G['logic.prop'] = (r, d) => {
  const n = d <= 2 ? 2 : 3; const ts = r.sample(TERMS, n + 1); const neg = ts.map(() => r.chance(0.3));
  const premises = []; for (let i = 0; i < n; i++) premises.push(propText(ts[i], neg[i], ts[i + 1], neg[i + 1]));
  const A = ts[0], An = neg[0], Z = ts[n], Zn = neg[n];
  const right = r.chance(0.5) ? propText(A, An, Z, Zn) : propText(Z, !Zn, A, !An);
  const wrongs = [
    { v: propText(Z, Zn, A, An), why: '결론의 역(q→p)으로, 반드시 참이라고 할 수 없습니다.' },
    { v: propText(A, !An, Z, !Zn), why: '결론의 이(¬p→¬q)로, 반드시 참이라고 할 수 없습니다.' },
    { v: propText(ts[1], neg[1], A, An), why: '전제의 역으로, 반드시 참이라고 할 수 없습니다.' },
    { v: propText(A, An, Z, !Zn), why: '전제와 모순되는 진술입니다.' },
  ];
  return {
    stem: `다음 명제가 모두 참일 때, 반드시 참인 것은?<ul class="conds">${premises.map((p) => `<li>${p}</li>`).join('')}</ul>`,
    ...buildChoices(r, right, wrongs),
    steps: [`기호화: ${ts.map((t, i) => `${neg[i] ? '¬' : ''}${String.fromCharCode(112 + i)}`).reduce((a, b) => `${a} → ${b}`)}`, '삼단논법으로 첫 조건에서 마지막 조건까지 연결되고, 그 대우도 참입니다.', `정답: ${right}`],
    mistakes: '역(q→p)과 이(¬p→¬q)는 원래 명제가 참이어도 참이 보장되지 않습니다. 대우(¬q→¬p)만 항상 같은 참·거짓을 가집니다.',
  };
};

/* ---------------- 참·거짓 판단 ---------------- */
G['logic.truth'] = (r, d) => {
  const n = 5; const ppl = ALPHA.slice(0, n);
  const liars = d <= 2 ? 1 : r.pick([1, 2]);
  for (let tries = 0; tries < 200; tries++) {
    const said = ppl.map((p) => {
      const k = r.int(0, 2); const x = r.pick(ppl.filter((q) => q !== p));
      if (k === 0) return { text: `${x}가 범인이다.`, f: (c) => c === x };
      if (k === 1) return { text: `${x}는 범인이 아니다.`, f: (c) => c !== x };
      return { text: '나는 범인이 아니다.', f: (c) => c !== p };
    });
    const valid = ppl.filter((c) => said.filter((s) => !s.f(c)).length === liars);
    if (valid.length !== 1) continue;
    const culprit = valid[0];
    const liarList = ppl.filter((p, i) => !said[i].f(culprit));
    return {
      stem: `A~E 5명 중 1명이 범인이다. 이 중 ${liars}명만 거짓을 말하고 나머지는 진실을 말할 때, 범인은?<ul class="conds">${ppl.map((p, i) => `<li>${p}: "${said[i].text}"</li>`).join('')}</ul>`,
      ...buildChoices(r, culprit, ppl.filter((p) => p !== culprit).map((p) => {
        const lc = said.filter((s) => !s.f(p)).length;
        return { v: p, why: `${p}가 범인이라면 거짓말하는 사람이 ${lc}명이 되어 조건(${liars}명)에 맞지 않습니다.` };
      })),
      steps: ['범인을 한 명씩 가정하고 거짓말하는 사람 수를 셉니다.', ...ppl.map((p) => `${p} 범인 가정 → 거짓 ${said.filter((s) => !s.f(p)).length}명`), `조건을 만족하는 경우는 ${culprit}가 범인일 때뿐이며, 거짓말한 사람은 ${liarList.join(', ')}입니다.`],
    };
  }
  return G['logic.seq'](r, d);
};

/* ---------------- 순서 배열 ---------------- */
G['logic.order'] = (r, d) => {
  const n = 5; const ppl = ALPHA.slice(0, n); const all = perms(ppl);
  for (let tries = 0; tries < 40; tries++) {
    const sol = r.pick(all); const pos = (p, s) => s.indexOf(p) + 1;
    const pool = [];
    for (let t = 0; t < 40; t++) {
      const a = r.pick(ppl), b = r.pick(ppl); if (a === b) continue;
      const k = r.int(0, 3); let c;
      if (k === 0) c = { text: `${a}는 ${b}보다 먼저 도착했다.`, f: (s) => pos(a, s) < pos(b, s) };
      else if (k === 1) c = { text: `${a}는 ${b} 바로 다음에 도착했다.`, f: (s) => pos(a, s) === pos(b, s) + 1 };
      else if (k === 2) c = { text: `${a}는 첫 번째도 마지막도 아니다.`, f: (s) => pos(a, s) !== 1 && pos(a, s) !== n };
      else c = { text: `${a}와 ${b}의 도착 순서는 연속하지 않는다.`, f: (s) => Math.abs(pos(a, s) - pos(b, s)) > 1 };
      if (c.f(sol) && !pool.some((x) => x.text === c.text)) pool.push(c);
    }
    let cands = all; const chosen = [];
    for (const c of r.shuffle(pool)) { const nx = cands.filter(c.f); if (nx.length < cands.length) { chosen.push(c); cands = nx; } if (cands.length === 1) break; }
    if (cands.length !== 1) continue;
    const k = r.int(2, n - 1); const ans = sol[k - 1];
    return {
      stem: `${ppl.join(', ')} ${n}명이 달리기를 하였다. 다음 조건을 모두 만족할 때, ${k}번째로 도착한 사람은? (동시 도착은 없음)<ul class="conds">${chosen.map((c) => `<li>${c.text}</li>`).join('')}</ul>`,
      ...buildChoices(r, ans, ppl.filter((p) => p !== ans).map((p) => ({ v: p, why: `${p}는 ${pos(p, sol)}번째로 도착했습니다.` }))),
      steps: ['"바로 다음" 조건은 두 사람을 한 묶음으로 처리합니다.', `조건을 모두 만족하는 유일한 순서: ${sol.join(' → ')}`, `${k}번째 = ${ans}`],
    };
  }
  return G['logic.seq'](r, d);
};

/* ---------------- 관계 추론 ---------------- */
G['logic.relation'] = (r, d) => {
  const n = 5; const ppl = r.shuffle(['갑', '을', '병', '정', '무']);
  // ppl 순서가 실제 키 순서(앞이 큼). 일부 비교만 제시
  const order = ppl;
  const rank = (p) => order.indexOf(p);
  for (let tries = 0; tries < 50; tries++) {
    const given = [];
    const m = d <= 2 ? 4 : 3 + r.int(0, 1);
    const pairs = [];
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pairs.push([order[i], order[j]]);
    for (const [a, b] of r.sample(pairs, m)) given.push([a, b]);
    // 추이적 폐포
    const known = new Set(given.map(([a, b]) => `${a}>${b}`));
    let changed = true;
    while (changed) { changed = false; for (const x of [...known]) for (const y of [...known]) { const [a, b] = x.split('>'); const [c, e] = y.split('>'); if (b === c && !known.has(`${a}>${e}`)) { known.add(`${a}>${e}`); changed = true; } } }
    const derived = [...known].filter((k) => !given.some(([a, b]) => `${a}>${b}` === k));
    if (!derived.length) continue;
    const unknown = pairs.filter(([a, b]) => !known.has(`${a}>${b}`));
    if (unknown.length < 2) continue;
    const [ra, rb] = r.pick(derived).split('>');
    const right = `${josa(ra, '은', '는')} ${rb}보다 키가 크다.`;
    const wrongs = [];
    for (const k of r.shuffle([...known])) { const [a, b] = k.split('>'); wrongs.push({ v: `${josa(b, '은', '는')} ${a}보다 키가 크다.`, why: `${a} > ${b} 관계가 확정되므로 거짓입니다.` }); }
    for (const [a, b] of r.shuffle(unknown)) {
      const [x, y] = r.chance(0.5) ? [a, b] : [b, a];
      wrongs.unshift({ v: `${josa(x, '은', '는')} ${y}보다 키가 크다.`, why: '주어진 조건만으로는 두 사람의 키를 비교할 수 없습니다(알 수 없음).' });
    }
    return {
      stem: `다섯 명의 키에 대해 다음이 알려져 있다. 반드시 참인 것은? (키가 같은 사람은 없음)<ul class="conds">${given.map(([a, b]) => `<li>${josa(a, '은', '는')} ${b}보다 키가 크다.</li>`).join('')}</ul>`,
      ...buildChoices(r, right, wrongs.slice(0, 2).concat(wrongs.slice(2).filter(() => true))),
      steps: ['주어진 관계를 화살표(큰 사람 → 작은 사람)로 연결합니다.', `추이성에 의해 ${ra} > ${rb}가 도출됩니다.`, '화살표 경로로 연결되지 않은 쌍은 "알 수 없음"입니다.'],
    };
  }
  return G['logic.order'](r, d);
};

/* ---------------- 언어 추리 (단어 관계) ---------------- */
const REL = {
  '직업:일터': [['의사', '병원'], ['교사', '학교'], ['판사', '법원'], ['요리사', '주방'], ['조종사', '조종실'], ['사서', '도서관']],
  '도구:용도': [['가위', '자르기'], ['망치', '박기'], ['펜', '쓰기'], ['빗자루', '쓸기'], ['저울', '재기'], ['삽', '파기']],
  '부분:전체': [['바퀴', '자동차'], ['잎', '나무'], ['페이지', '책'], ['건반', '피아노'], ['날개', '비행기'], ['문단', '글']],
  '반의 관계': [['증가', '감소'], ['수입', '지출'], ['긍정', '부정'], ['확대', '축소'], ['절약', '낭비'], ['원인', '결과']],
  '원료:제품': [['밀', '빵'], ['우유', '치즈'], ['목재', '가구'], ['포도', '포도주'], ['면화', '옷감'], ['원유', '휘발유']],
};
G['logic.verbal'] = (r, d) => {
  const rels = Object.keys(REL); const R1 = r.pick(rels);
  const [p1, p2] = r.sample(REL[R1], 2);
  const others = rels.filter((x) => x !== R1).flatMap((k) => REL[k].map((w) => ({ w: w[1], k })));
  return {
    stem: `다음 단어 쌍의 관계와 같도록 빈칸에 알맞은 단어를 고르면?<div class="expr">${p1[0]} : ${p1[1]} = ${p2[0]} : ( ? )</div>`,
    ...buildChoices(r, p2[1], r.sample(others, 6).map((o) => ({ v: o.w, why: `"${o.k}"에 해당하는 단어로, 제시된 "${R1}" 관계가 아닙니다.` }))),
    steps: [`${p1[0]}와(과) ${p1[1]}의 관계: ${R1}`, `같은 관계로 ${p2[0]} → ${p2[1]}`],
  };
};

/* ---------------- 논리적 오류 ---------------- */
const FALLACY = {
  '성급한 일반화의 오류': ['우리 회사 신입사원 두 명이 지각했으니, 요즘 신입사원들은 모두 성실하지 않다.', '이 식당에서 한 번 먹은 음식이 짰으니 이 식당 음식은 다 짜다.'],
  '인신공격의 오류': ['그 사람은 학력이 낮으니 그의 정책 제안은 들을 필요가 없다.', '과거에 실수를 한 적이 있는 사람이 낸 의견이니 틀렸을 것이다.'],
  '순환논증의 오류': ['이 규정은 옳다. 왜냐하면 이 규정이 그렇게 정하고 있기 때문이다.', '그는 정직한 사람이므로 거짓말을 하지 않는다. 그가 거짓말을 하지 않는 것은 정직하기 때문이다.'],
  '흑백논리의 오류': ['이 계획에 찬성하지 않는다면 당신은 회사의 발전을 반대하는 것이다.', '야근을 하지 않는 직원은 일에 대한 열정이 전혀 없는 것이다.'],
  '군중에 호소하는 오류': ['대부분의 사람들이 이 제품을 사니까 이 제품이 가장 좋은 제품이다.', '모두가 그 방식으로 하고 있으니 그 방식이 옳다.'],
  '잘못된 인과관계의 오류': ['새 사무실로 이사한 뒤 매출이 늘었으니 사무실 이전이 매출 증가의 원인이다.', '내가 응원하러 가면 우리 팀이 지니까 경기장에 가지 말아야겠다.'],
  '후건 긍정의 오류': ['비가 오면 땅이 젖는다. 땅이 젖었으므로 비가 왔다.', '합격하면 축하 문자를 받는다. 축하 문자를 받았으니 합격한 것이다.'],
  '전건 부정의 오류': ['열심히 공부하면 합격한다. 그는 열심히 공부하지 않았으므로 합격하지 못한다.', '눈이 오면 길이 미끄럽다. 눈이 오지 않았으니 길은 미끄럽지 않다.'],
  '피장파장의 오류': ['너도 지난달에 보고서를 늦게 냈으면서 왜 나에게 지적하니?', '다른 부서도 예산을 초과했는데 우리 부서만 문제 삼는 것은 부당하다.'],
};
G['logic.fallacy'] = (r, d) => {
  const names = Object.keys(FALLACY); const F = r.pick(names); const ex = r.pick(FALLACY[F]);
  if (d >= 3) {
    // 같은 오류를 범한 것 고르기
    const other = FALLACY[F].find((x) => x !== ex);
    const wrongs = r.sample(names.filter((n) => n !== F), 6).map((n) => ({ v: r.pick(FALLACY[n]), why: `${n}에 해당합니다.` }));
    return { stem: `다음 글과 같은 유형의 논리적 오류를 범한 것은?<div class="quote">${ex}</div>`, ...buildChoices(r, other, wrongs), steps: [`제시문은 ${F}입니다.`, `정답도 같은 ${F}에 해당합니다.`] };
  }
  return { stem: `다음 진술에 나타난 논리적 오류로 가장 적절한 것은?<div class="quote">${ex}</div>`, ...buildChoices(r, F, r.sample(names.filter((n) => n !== F), 6).map((n) => ({ v: n, why: `${n}의 예: "${FALLACY[n][0]}"` }))), steps: [`${F}: 제시문의 논증 구조가 이 오류의 전형입니다.`] };
};

/* ---------------- 필요조건과 충분조건 ---------------- */
const NEC = [
  ['정사각형이다', '직사각형이다'], ['서울에 산다', '한국에 산다'], ['6의 배수이다', '3의 배수이다'], ['자격증 시험에 합격했다', '자격증 시험에 응시했다'],
  ['x = 2이다', 'x² = 4이다'], ['정회원이다', '회비를 납부했다'], ['고래이다', '포유류이다'], ['12의 약수이다', '24의 약수이다'],
];
G['logic.nec'] = (r, d) => {
  const [p, q] = r.pick(NEC);
  const P_ = `"${p}"`, Q_ = `"${q}"`;
  const right = r.pick([`${P_}는 ${Q_}의 충분조건이다.`, `${Q_}는 ${P_}의 필요조건이다.`]);
  return {
    stem: `"${p.replace(/다$/, '면')} ${q}."가 참이고 그 역은 참이 아닐 때, 다음 중 옳은 것은?`,
    ...buildChoices(r, right, [
      { v: `${P_}는 ${Q_}의 필요조건이다.`, why: 'p→q에서 p는 충분조건이며, 필요조건은 q입니다.' },
      { v: `${Q_}는 ${P_}의 충분조건이다.`, why: '역(q→p)이 거짓이므로 q는 p의 충분조건이 아닙니다.' },
      { v: `${P_}는 ${Q_}의 필요충분조건이다.`, why: '역이 성립하지 않으므로 필요충분조건이 아닙니다.' },
      { v: `${Q_}가 아니어도 ${P_}일 수 있다.`, why: '대우(¬q→¬p)가 참이므로 q가 아니면 p도 아닙니다.' },
    ]),
    steps: [`p: ${p}, q: ${q}, p → q 참`, 'p⇒q 일 때 p는 q이기 위한 충분조건, q는 p이기 위한 필요조건입니다.', '역(q→p)이 거짓이므로 필요충분조건은 아닙니다.'],
  };
};

/* ---------------- 논리적 귀결 (정언 삼단논법) ---------------- */
const SETS = [['직원', '교육 이수자', '승진 대상자'], ['학생', '도서관 이용자', '독서 동아리 회원'], ['연구원', '박사 학위 소지자', '논문 저자'], ['참가자', '사전 등록자', '기념품 수령자']];
G['logic.conseq'] = (r, d) => {
  const [A, B, C] = r.pick(SETS); const form = r.int(0, 2);
  let prem, right, wrongs;
  if (form === 0) {
    prem = [`모든 ${A}는 ${B}이다.`, `모든 ${B}는 ${C}이다.`];
    right = `모든 ${A}는 ${C}이다.`;
    wrongs = [{ v: `모든 ${C}는 ${A}이다.`, why: '결론의 주어와 술어를 뒤바꾼 것으로 도출되지 않습니다.' }, { v: `어떤 ${C}는 ${B}가 아니다.`, why: '전제로부터 알 수 없습니다.' }, { v: `${B}가 아닌 ${C}는 없다.`, why: '모든 C가 B인지는 알 수 없습니다.' }, { v: `${A}가 아닌 ${B}는 없다.`, why: '모든 B가 A인지는 알 수 없습니다.' }];
  } else if (form === 1) {
    prem = [`모든 ${A}는 ${B}이다.`, `어떤 ${A}는 ${C}이다.`];
    right = `어떤 ${B}는 ${C}이다.`;
    wrongs = [{ v: `모든 ${B}는 ${C}이다.`, why: '"어떤"으로부터 "모든"을 이끌어낼 수 없습니다.' }, { v: `모든 ${C}는 ${A}이다.`, why: '전제로부터 알 수 없습니다.' }, { v: `어떤 ${C}는 ${B}가 아니다.`, why: '전제로부터 알 수 없습니다.' }, { v: `${A}이면서 ${C}인 사람은 없다.`, why: '전제와 모순입니다.' }];
  } else {
    prem = [`모든 ${A}는 ${B}이다.`, `어떤 ${C}도 ${B}가 아니다.`];
    right = `어떤 ${A}도 ${C}가 아니다.`;
    wrongs = [{ v: `어떤 ${A}는 ${C}이다.`, why: 'A는 모두 B이고 C는 B가 아니므로 A와 C는 겹칠 수 없습니다.' }, { v: `모든 ${B}는 ${A}이다.`, why: '전제로부터 알 수 없습니다.' }, { v: `${B}가 아닌 사람은 모두 ${C}이다.`, why: '전제로부터 알 수 없습니다.' }, { v: `어떤 ${C}는 ${A}이다.`, why: 'C와 A는 겹칠 수 없습니다.' }];
  }
  return { stem: `다음 전제가 모두 참일 때, 반드시 참인 결론은?<ul class="conds">${prem.map((p) => `<li>${p}</li>`).join('')}</ul>`, ...buildChoices(r, right, wrongs), steps: ['벤다이어그램으로 집합 관계를 그립니다.', `${prem.join(' / ')} → ${right}`], alt: '벤다이어그램에 전제를 그리고 반례가 그려지는지 확인합니다.' };
};

/* ---------------- 반례 찾기 ---------------- */
G['logic.counter'] = (r, d) => {
  const ppl = ['김', '이', '박', '최', '정'].map((x) => `${x} 주무관`);
  const attrs = [['외국어 자격 보유', '해외 출장 경험'], ['5년 이상 근무', '팀장 경험'], ['석사 학위', '연구 과제 참여']];
  const [X, Y] = r.pick(attrs);
  for (let t = 0; t < 50; t++) {
    const rows = ppl.map(() => ({ x: r.chance(0.6), y: r.chance(0.6) }));
    const cex = rows.map((v, i) => (v.x && !v.y ? i : -1)).filter((i) => i >= 0);
    if (cex.length !== 1) continue;
    const ci = cex[0];
    const table = `<table class="qtable"><tr><th>직원</th><th>${X}</th><th>${Y}</th></tr>${rows.map((v, i) => `<tr><th>${ppl[i]}</th><td>${v.x ? '○' : '×'}</td><td>${v.y ? '○' : '×'}</td></tr>`).join('')}</table>`;
    return {
      stem: `"${X}인 직원은 모두 ${Y}이 있다."라는 주장의 반례가 되는 직원은?${table}`,
      ...buildChoices(r, ppl[ci], ppl.filter((_, i) => i !== ci).map((p) => { const v = rows[ppl.indexOf(p)]; return { v: p, why: !v.x ? `${X}에 해당하지 않으므로 반례가 될 수 없습니다.` : `${X}이면서 ${Y}도 있으므로 주장에 부합합니다.` }; })),
      steps: ['"모든 A는 B이다"의 반례는 "A이면서 B가 아닌 사례"입니다.', `${X} ○ 이면서 ${Y} × 인 사람: ${ppl[ci]}`],
      mistakes: 'A가 아닌 사람(전건이 거짓)은 반례가 될 수 없습니다.',
    };
  }
  return G['logic.conseq'](r, d);
};

export default G;
