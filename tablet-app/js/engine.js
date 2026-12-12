// 학습 엔진: 실력 추정, 맞춤 출제, 레벨 산정, 복습 일정, 통계
import { AREAS, AREA, GROUPS, GROUP, TYPES, typesOfArea, recSeconds, LEVEL_NAMES } from './taxonomy.js';
import { GENERATORS, STATIC_BY_TYPE, getQuestion, makeGenerated, makeStatic } from './bank/index.js';
import { list, get } from './store.js';

export const DAY = 864e5;
export const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`);

export const settings = () => get('settings', 'main') || { targets: {} };
export const targets = () => settings().targets || {};
export const recOf = (q) => recSeconds(q.type, q.diff, targets());

export function customLookup(id) { return get('customq', id); }
export const question = (id) => getQuestion(id, customLookup);

export function attempts() { return list('attempt').sort((a, b) => a.at - b.at); }

// ---------- 시간 판정 ----------
export function timeClass(ms, recSec) {
  const s = ms / 1000;
  if (s <= recSec) return 'in';
  if (s <= recSec * 1.5) return 'over';
  return 'far';
}

// ---------- 실력 추정 ----------
export function latestLevelTest() {
  const lt = list('leveltest').sort((a, b) => b.at - a.at);
  return lt[0] || null;
}
export function abilities(atts = attempts()) {
  const lt = latestLevelTest();
  const ab = {};
  for (const a of AREAS) ab[a.id] = lt?.areas?.[a.id]?.score != null ? abilityFromScore(lt.areas[a.id].score) : 2.5;
  const since = lt ? lt.at : 0;
  for (const t of atts) {
    if (t.at < since || t.setKind === 'level') continue;
    const cur = ab[t.area] ?? 2.5;
    const perf = t.correct ? (t.ms / 1000 <= t.rec ? 1 : t.ms / 1000 <= t.rec * 1.5 ? 0.8 : 0.6) : 0;
    const expected = 1 / (1 + Math.exp((t.diff - cur) * 1.2));
    ab[t.area] = Math.max(1, Math.min(5, cur + 0.22 * (perf - expected)));
  }
  return ab;
}
// 능력치(1~5 연속값)의 정수 부분이 레벨. 레벨 테스트 점수 → 능력치 변환은 레벨 구간 경계와 일치하도록 구간별 선형 변환
export const levelOf = (ability) => Math.max(1, Math.min(5, Math.floor(ability + 1e-9)));
export function abilityFromScore(s) {
  const pts = [[0, 1], [0.25, 2], [0.45, 3], [0.65, 4], [0.82, 5]];
  if (s >= 0.82) return 5;
  for (let i = 1; i < pts.length; i++) if (s < pts[i][0]) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; return y0 + (s - x0) / (x1 - x0) * (y1 - y0); }
  return 5;
}
export function overallLevel(ab = abilities()) {
  const v = Object.values(ab); return levelOf(v.reduce((a, b) => a + b, 0) / v.length);
}

// ---------- 통계 ----------
export function summarize(atts) {
  const n = atts.length, c = atts.filter((a) => a.correct).length;
  const ms = atts.reduce((s, a) => s + a.ms, 0);
  const inTime = atts.filter((a) => a.ms / 1000 <= a.rec).length;
  const inTimeCorrect = atts.filter((a) => a.ms / 1000 <= a.rec && a.correct).length;
  return { n, correct: c, acc: n ? c / n : null, ms, avgMs: n ? ms / n : 0, inTime, over: n - inTime, inTimeAcc: inTime ? inTimeCorrect / inTime : null };
}
export function groupBy(atts, key) {
  const m = {};
  for (const a of atts) { const k = typeof key === 'function' ? key(a) : a[key]; (m[k] ||= []).push(a); }
  return m;
}
export function typeStats(atts = attempts()) {
  const out = {};
  const g = groupBy(atts, 'type');
  for (const [t, arr] of Object.entries(g)) {
    const recent = arr.slice(-15);
    out[t] = { ...summarize(arr), recentAcc: summarize(recent).acc, wrong: arr.filter((a) => !a.correct).length, lastAt: arr[arr.length - 1].at };
  }
  return out;
}
export function weakTypes(atts = attempts(), k = 5) {
  const ts = typeStats(atts);
  return Object.entries(ts)
    .filter(([, s]) => s.n >= 2)
    .map(([t, s]) => ({ type: t, score: (s.recentAcc ?? 1) - 0.15 * (s.over / s.n), ...s }))
    .sort((a, b) => a.score - b.score)
    .filter((x) => x.recentAcc < 0.8 || x.over / x.n > 0.4)
    .slice(0, k);
}

// ---------- 복습 일정 ----------
const INTERVALS = [1, 3, 7, 14];
export function reviewInfo(atts = attempts()) {
  const byQ = groupBy(atts, 'qid');
  const out = {};
  for (const [qid, arr] of Object.entries(byQ)) {
    const wrongs = arr.filter((a) => !a.correct);
    if (!wrongs.length) continue;
    const lastWrong = wrongs[wrongs.length - 1];
    const after = arr.filter((a) => a.at > lastWrong.at);
    let streak = 0; for (const a of after) { if (a.correct) streak++; else streak = 0; }
    const last = arr[arr.length - 1];
    const mastered = streak >= INTERVALS.length;
    const due = mastered ? null : startOfDay(last.at) + INTERVALS[streak] * DAY;
    out[qid] = {
      qid, type: last.type, area: last.area, diff: last.diff, wrongCount: wrongs.length, total: arr.length,
      lastAt: last.at, lastCorrect: last.correct, firstWrongAt: wrongs[0].at, streak, mastered, due,
      stage: mastered ? '완료' : ['다음 날', '3일 후', '7일 후', '14일 후'][streak],
      history: arr.map((a) => ({ at: a.at, correct: a.correct, ms: a.ms, retry: a.at > wrongs[0].at })),
    };
  }
  return out;
}

// ---------- 출제 ----------
function seenStatic(atts) { return new Set(atts.filter((a) => a.qid.startsWith('s~')).map((a) => a.qid)); }
function rndSeed() { return Math.floor(Math.random() * 2 ** 31); }
function pickDiffAround(ab, spread = 0.6) {
  return Math.max(1, Math.min(5, Math.round(ab - 0.25 + (Math.random() * 2 - 1) * spread)));
}
export function makeQ(typeId, diff, seen = new Set(), usedIds = new Set()) {
  if (GENERATORS[typeId]) {
    for (let i = 0; i < 6; i++) { const q = makeGenerated(typeId, diff, rndSeed()); if (q && !usedIds.has(q.id)) return q; }
  }
  const st = STATIC_BY_TYPE[typeId] || [];
  if (st.length) {
    const pool = st.filter((it) => !usedIds.has(it.id));
    const fresh = pool.filter((it) => !seen.has(it.id));
    const cand = (fresh.length ? fresh : pool);
    if (!cand.length) return null;
    const near = cand.slice().sort((a, b) => Math.abs(a.diff - diff) - Math.abs(b.diff - diff) + (Math.random() - 0.5));
    return makeStatic(near[0]);
  }
  return null;
}
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/**
 * mode: random | adaptive | weak | wrongtype | diff | mixed
 */
export function buildRandomSet({ count, areas, mode, diff, types: onlyTypes }) {
  const atts = attempts(); const ab = abilities(atts); const seen = seenStatic(atts);
  const used = new Set();
  let typePool = onlyTypes?.length ? onlyTypes : (areas?.length ? areas : AREAS.map((a) => a.id)).flatMap((a) => typesOfArea(a).map((t) => t.id));
  let plan = [];
  if (mode === 'weak') {
    // 1순위: 2회 이상 풀어 약점이 확인된 유형 → 2순위: 한 번이라도 틀린 유형 → 3순위: 실력이 낮은 영역의 유형
    const weak = weakTypes(atts, 8).map((w) => w.type).filter((t) => typePool.includes(t));
    const ts = typeStats(atts);
    const missed = shuffle(typePool.filter((t) => !weak.includes(t) && ts[t] && ts[t].recentAcc < 0.8));
    const base = [...weak, ...missed];
    if (base.length < Math.min(count, 6)) {
      const poolAreas = [...new Set(typePool.map((t) => TYPES[t].area))].sort((a, b) => (ab[a] ?? 2.5) - (ab[b] ?? 2.5));
      const lowAreas = poolAreas.filter((a) => (ab[a] ?? 2.5) <= (ab[poolAreas[0]] ?? 2.5) + 0.5);
      for (const t of shuffle(typePool.filter((t) => lowAreas.includes(TYPES[t].area) && !base.includes(t)))) { base.push(t); if (base.length >= Math.max(count, 6)) break; }
    }
    for (let i = 0; i < count; i++) plan.push(base[i % base.length]);
  } else if (mode === 'wrongtype') {
    const ts = typeStats(atts);
    const ranked = typePool.filter((t) => ts[t]?.wrong).sort((a, b) => ts[b].wrong - ts[a].wrong);
    const base = ranked.length ? ranked.slice(0, 8) : typePool;
    const weights = base.map((t) => ts[t]?.wrong || 1);
    const sum = weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < count; i++) { let x = Math.random() * sum; let k = 0; while (x > weights[k]) { x -= weights[k]; k++; } plan.push(base[Math.min(k, base.length - 1)]); }
  } else if (mode === 'mixed') {
    const areasUse = AREAS.map((a) => a.id).filter((a) => !areas?.length || areas.includes(a));
    for (let i = 0; i < count; i++) { const a = areasUse[i % areasUse.length]; plan.push(shuffle(typesOfArea(a))[0].id); }
  } else {
    const sh = shuffle(typePool);
    for (let i = 0; i < count; i++) plan.push(sh[i % sh.length]);
  }
  plan = shuffle(plan);
  const qs = [];
  for (const t of plan) {
    const area = TYPES[t].area;
    let d;
    if (mode === 'random') d = 1 + Math.floor(Math.random() * 5);
    else if (mode === 'diff') d = diff || 3;
    else if (mode === 'weak') d = pickDiffAround(ab[area] - 0.5, 0.5);
    else d = pickDiffAround(adjustedAbility(t, ab, atts));
    const q = makeQ(t, d, seen, used);
    if (q) { used.add(q.id); qs.push(q); }
  }
  return qs;
}
function adjustedAbility(typeId, ab, atts) {
  const recent = atts.filter((a) => a.type === typeId).slice(-8);
  let base = ab[TYPES[typeId].area] ?? 2.5;
  if (recent.length >= 3) {
    const acc = recent.filter((a) => a.correct).length / recent.length;
    if (acc >= 0.85) base += 0.5; else if (acc < 0.45) base -= 0.5;
  }
  return base;
}

export function buildTypeSet(typeIds, count, diffMode) {
  const atts = attempts(); const ab = abilities(atts); const seen = seenStatic(atts); const used = new Set();
  const qs = [];
  for (let i = 0; i < count; i++) {
    const t = typeIds[i % typeIds.length];
    const d = diffMode === 'auto' ? pickDiffAround(adjustedAbility(t, ab, atts)) : Number(diffMode);
    const q = makeQ(t, d, seen, used); if (q) { used.add(q.id); qs.push(q); }
  }
  return typeIds.length > 1 ? shuffle(qs) : qs;
}

export function buildLevelTest() {
  const used = new Set(); const qs = [];
  for (const a of AREAS) {
    let types = shuffle(typesOfArea(a.id));
    if (a.id === 'num') { // 수리는 세부 그룹이 겹치지 않게
      const seenG = new Set(); types = types.filter((t) => (seenG.has(t.group) ? false : seenG.add(t.group)));
    }
    [2, 3, 4].forEach((d, i) => { const q = makeQ(types[i % types.length].id, d, new Set(), used); if (q) { used.add(q.id); qs.push(q); } });
  }
  return qs;
}

export function buildMock({ sections }) {
  // sections: [{area, count, minutes}]
  const atts = attempts(); const ab = abilities(atts); const seen = seenStatic(atts); const used = new Set();
  const qs = []; const secs = [];
  for (const s of sections) {
    const start = qs.length;
    const types = shuffle(typesOfArea(s.area));
    for (let i = 0; i < s.count; i++) {
      const q = makeQ(types[i % types.length].id, pickDiffAround(ab[s.area] + 0.3, 0.8), seen, used);
      if (q) { used.add(q.id); qs.push(q); }
    }
    secs.push({ area: s.area, start, end: qs.length, sec: Math.round(s.minutes * 60) });
  }
  return { qs, secs };
}

// ---------- 레벨 테스트 채점 ----------
const SCORE_CUTS = [0.25, 0.45, 0.65, 0.82];
export const levelFromScore = (s) => 1 + SCORE_CUTS.filter((c) => s >= c).length;
export function scoreAttempts(atts) {
  let num = 0, den = 0;
  for (const a of atts) {
    const tf = a.ms / 1000 <= a.rec ? 1 : a.ms / 1000 <= a.rec * 1.5 ? 0.85 : 0.7;
    num += a.correct ? a.diff * tf : 0; den += a.diff;
  }
  return den ? num / den : 0;
}
export function levelTestResult(setRec, atts) {
  const areas = {};
  for (const a of AREAS) {
    const arr = atts.filter((x) => x.area === a.id);
    if (!arr.length) continue;
    const score = scoreAttempts(arr);
    areas[a.id] = { score, level: levelFromScore(score), acc: summarize(arr).acc, avgMs: summarize(arr).avgMs, n: arr.length };
  }
  const scores = Object.values(areas).map((x) => x.score);
  const overallScore = scores.reduce((a, b) => a + b, 0) / (scores.length || 1);
  const byType = {}, nType = {}; for (const [t, arr] of Object.entries(groupBy(atts, 'type'))) { byType[t] = summarize(arr).acc; nType[t] = arr.length; }
  const byDiff = {}, nDiff = {}; for (const [d, arr] of Object.entries(groupBy(atts, 'diff'))) { byDiff[d] = summarize(arr).acc; nDiff[d] = arr.length; }
  const sorted = Object.entries(areas).sort((a, b) => b[1].score - a[1].score);
  const strengths = sorted.filter(([, v]) => v.score >= 0.65).slice(0, 2).map(([k]) => k);
  const weaknesses = sorted.slice().reverse().filter(([, v]) => v.score < 0.65).slice(0, 3).map(([k]) => k);
  return {
    id: setRec.id, setId: setRec.id, at: Date.now(),
    overall: levelOf(Object.values(areas).reduce((s, x) => s + abilityFromScore(x.score), 0) / (scores.length || 1)), overallScore, areas, byType, byDiff, nType, nDiff,
    avgMs: summarize(atts).avgMs, acc: summarize(atts).acc,
    strengths, weaknesses: weaknesses.length ? weaknesses : [sorted[sorted.length - 1]?.[0]].filter(Boolean),
  };
}

const ADVICE = {
  num: '기본연산·비율연산의 암산 속도를 먼저 올리고, 증감률·가중평균 공식을 반복 적용해 보세요.',
  data: '보기 판단 순서(계산 없는 보기 → 어림셈 → 정밀 계산)를 연습하고, 증감률·비중 계산을 매일 10문제씩 풀어 보세요.',
  lang: '선택지를 먼저 읽고 지문에서 근거 문장을 표시하는 습관을 들이고, 문장 배열·삽입 문제로 접속어 감각을 길러 보세요.',
  logic: '조건을 기호와 표로 정리하는 연습을 하고, 명제의 대우와 참·거짓 가정법을 반복하세요.',
  solve: '가중치 적용 계산과 제외 조건 확인을 습관화하고, 1·2위 후보만 정밀 계산하는 연습을 하세요.',
  situ: '규정의 단서 조항과 "이상/초과" 경계를 표시하며 읽고, 사례를 요건에 하나씩 대입하는 연습을 하세요.',
};
export function recommendations(result) {
  const out = [];
  for (const a of result.weaknesses) out.push({ area: a, text: ADVICE[a] });
  if (result.byDiff && (result.byDiff[4] ?? 1) < 0.5) out.push({ area: null, text: '고난도(★4) 문제의 정답률이 낮습니다. 실력 맞춤 출제로 ★3 문제를 충분히 익힌 뒤 단계적으로 올려 보세요.' });
  if (result.avgMs && result.areas) {
    const slow = Object.entries(result.areas).filter(([, v]) => v.avgMs > 0).sort((a, b) => b[1].avgMs - a[1].avgMs)[0];
    if (slow) out.push({ area: slow[0], text: `${AREA[slow[0]].name} 영역의 평균 풀이시간이 가장 깁니다. 유형별 목표시간을 설정해 시간 관리 연습을 해 보세요.` });
  }
  return out;
}

// ---------- 학습 시간 ----------
export function studyByDay(atts = attempts()) {
  const m = new Map();
  for (const a of atts) { const d = startOfDay(a.at); const v = m.get(d) || { ms: 0, n: 0, c: 0 }; v.ms += a.ms; v.n++; v.c += a.correct ? 1 : 0; m.set(d, v); }
  return m;
}
export function todaySummary() {
  const atts = attempts(); const t0 = startOfDay();
  const today = atts.filter((a) => a.at >= t0);
  return { ...summarize(today), atts: today };
}

export { AREAS, AREA, GROUPS, GROUP, TYPES, LEVEL_NAMES };
