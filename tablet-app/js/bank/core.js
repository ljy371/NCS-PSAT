// 문제 생성 공통 도구: 시드 기반 난수, 선택지 구성, 수 표기

export function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export function makeRng(seed) {
  let a = seed >>> 0;
  const next = () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const r = {
    next,
    int: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle: (arr) => {
      const a2 = arr.slice();
      for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; }
      return a2;
    },
    sample: (arr, k) => r.shuffle(arr).slice(0, k),
    sign: () => (next() < 0.5 ? -1 : 1),
  };
  return r;
}

export const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a; };
export const lcm = (a, b) => (a / gcd(a, b)) * b;
export const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
export const nPr = (n, r) => fact(n) / fact(n - r);
export const nCr = (n, r) => (r < 0 || r > n ? 0 : Math.round(fact(n) / (fact(r) * fact(n - r))));
export const round = (x, d = 0) => { const p = 10 ** d; return Math.round(x * p) / p; };

export const fmt = (n, d) => {
  if (typeof n !== 'number' || !isFinite(n)) return String(n);
  const v = d === undefined ? n : round(n, d);
  return v.toLocaleString('ko-KR', { maximumFractionDigits: d === undefined ? 6 : d, minimumFractionDigits: d === undefined ? 0 : 0 });
};
export const fmtFixed = (n, d) => round(n, d).toLocaleString('ko-KR', { minimumFractionDigits: d, maximumFractionDigits: d });
export const neg = (n) => (n < 0 ? `(${fmt(n)})` : fmt(n));

export function frac(n, d) {
  if (d < 0) { n = -n; d = -d; }
  const g = gcd(n, d) || 1;
  return { n: n / g, d: d / g };
}
export function fracHtml(n, d, reduce = true) {
  if (reduce) ({ n, d } = frac(n, d));
  if (d === 1) return fmt(n);
  const sign = n < 0 ? '−' : '';
  return `${sign}<span class="frac"><span>${Math.abs(n)}</span><span>${d}</span></span>`;
}
export const fracKey = (n, d) => { const f = frac(n, d); return `${f.n}/${f.d}`; };

export function secText(sec) {
  sec = Math.round(sec);
  const m = Math.floor(sec / 60), s = sec % 60;
  if (!m) return `${s}초`;
  return s ? `${m}분 ${s}초` : `${m}분`;
}

/**
 * 정답 + 오답(이유 포함)으로 5지선다 구성.
 * correct/distractors 의 값은 html 문자열 또는 숫자. key 로 중복 판정.
 */
export function buildChoices(r, correct, distractors, opts = {}) {
  const { fmt: f = (v) => (typeof v === 'number' ? fmt(v) : String(v)), key = (v) => String(f(v)), filler, n = 5 } = opts;
  const seen = new Set([key(correct)]);
  const list = [{ v: correct, why: null }];
  for (const d of distractors) {
    if (list.length >= n) break;
    if (d == null || d.v == null || (typeof d.v === 'number' && !isFinite(d.v))) continue;
    const k = key(d.v);
    if (seen.has(k)) continue;
    seen.add(k); list.push(d);
  }
  let guard = 0;
  const fill = filler || (typeof correct === 'number'
    ? (i) => {
      const step = Math.max(Number.isInteger(correct) ? 1 : 0.1, Math.abs(correct) * 0.05);
      const k = Math.ceil(i / 2) * (i % 2 ? 1 : -1);
      return { v: round(correct + k * step * (1 + (i % 3)), Number.isInteger(correct) ? 0 : 2), why: '계산 과정에서 수치를 잘못 처리한 값입니다.' };
    }
    : null);
  while (list.length < n && fill && guard++ < 200) {
    const d = fill(guard);
    if (!d || d.v == null) continue;
    const k = key(d.v);
    if (seen.has(k)) continue;
    seen.add(k); list.push(d);
  }
  const shuffled = opts.sorted
    ? list.slice().sort((a, b) => a.v - b.v)
    : r.shuffle(list);
  return {
    choices: shuffled.map((x) => f(x.v)),
    answer: shuffled.findIndex((x) => x.why === null),
    wrong: shuffled.map((x) => x.why),
  };
}

// 숫자 정답 주변의 그럴듯한 오답 채우기
export function numFiller(r, correct, step) {
  const s = step || Math.max(1, Math.round(Math.abs(correct) * 0.1));
  return () => ({ v: correct + r.sign() * s * r.int(1, 4), why: '계산 과정에서 수치를 잘못 처리한 값입니다.' });
}

export const CIRCLED = ['①', '②', '③', '④', '⑤', '⑥'];
export const HANGUL_LABEL = ['(가)', '(나)', '(다)', '(라)', '(마)', '(바)'];
export const ALPHA = ['A', 'B', 'C', 'D', 'E', 'F', 'G'];
export const josa = (word, a, b) => {
  const c = word.charCodeAt(word.length - 1);
  if (c < 0xac00 || c > 0xd7a3) return word + ((/[LMNR136780]$/.test(word)) ? a : b); // 영문·숫자 발음 기준
  return word + ((c - 0xac00) % 28 ? a : b);
};
