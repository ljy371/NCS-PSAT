// 문제 은행 통합: 문제 ID로 어느 기기에서나 같은 문제를 재현
import { makeRng, hashStr } from './core.js';
import { TYPES, GROUP } from '../taxonomy.js';
import NUM from './num.js';
import DATA from './data.js';
import LOGIC from './logic.js';
import LANG from './lang.js';
import WORK, { STATIC } from './work.js';

export const GENERATORS = { ...NUM, ...DATA, ...LOGIC, ...LANG, ...WORK };
export const STATIC_BY_TYPE = {};
STATIC.forEach((it, i) => {
  it.id = `s~${it.type}~${i}`;
  (STATIC_BY_TYPE[it.type] ||= []).push(it);
});

export const hasGenerator = (typeId) => !!GENERATORS[typeId];
export const staticCount = (typeId) => (STATIC_BY_TYPE[typeId] || []).length;

function valid(q) {
  if (!q || !Array.isArray(q.choices) || q.choices.length !== 5) return false;
  if (!(q.answer >= 0 && q.answer < q.choices.length)) return false;
  if (new Set(q.choices).size !== q.choices.length) return false;
  return q.choices.every((c) => c !== undefined && c !== null && !String(c).includes('NaN') && !String(c).includes('undefined') && !String(c).includes('Infinity'));
}

function finalize(base, typeId, diff, id) {
  const t = TYPES[typeId], g = GROUP[t.group];
  return {
    id, type: typeId, group: t.group, area: t.area, diff,
    source: { kind: 'ai', label: 'AI 생성 연습문제' },
    stem: base.stem, passage: base.passage || '', table: base.table || null, chart: base.chart || null,
    choices: base.choices, answer: base.answer, choiceClass: base.choiceClass || '',
    expl: {
      steps: (base.steps || []).filter(Boolean),
      concept: t.concept, formula: t.formula,
      quick: base.quick || g.quick, tip: base.tip || g.tip, mistakes: base.mistakes || g.mistakes, alt: base.alt || g.alt,
      wrong: base.wrong || [], evidence: base.evidence || '',
    },
  };
}

export function makeGenerated(typeId, diff, seed) {
  const gen = GENERATORS[typeId];
  if (!gen) return null;
  for (let k = 0; k < 12; k++) {
    try {
      const r = makeRng(hashStr(`${typeId}|${diff}|${seed}|${k}`));
      const q = gen(r, diff);
      if (valid(q)) return finalize(q, typeId, diff, `g~${typeId}~${diff}~${seed}`);
    } catch (e) {
      if (k === 11) console.warn('generator failed', typeId, e);
    }
  }
  return null;
}

export function makeStatic(item) {
  const r = makeRng(hashStr(item.id));
  const order = r.shuffle(item.c.map((_, i) => i));
  return finalize({
    stem: item.stem, passage: item.passage,
    choices: order.map((i) => item.c[i][0]),
    answer: order.findIndex((i) => item.c[i][1] === null),
    wrong: order.map((i) => item.c[i][1]),
    steps: item.steps,
  }, item.type, item.diff, item.id);
}

// 사용자가 직접 등록한 실제 기출문제 (출처 필수)
const escT = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])).replace(/\n/g, '<br>');
export function makeCustom(rec) {
  const t = TYPES[rec.type] || TYPES['data.table'];
  return {
    ...finalize({
      stem: escT(rec.stem), passage: rec.passage ? `<div class="passage">${escT(rec.passage)}</div>` : '',
      choices: (rec.choices || []).map(escT), answer: rec.answer,
      steps: (rec.steps || (rec.explanation ? [rec.explanation] : [])).map(escT), wrong: rec.wrong,
    }, t.id, rec.diff || 3, `c~${rec.id}`),
    source: { kind: 'real', label: `실제 기출 · ${rec.exam} ${rec.year}${rec.org ? ` · ${rec.org}` : ''}${rec.number ? ` ${rec.number}번` : ''}`, exam: rec.exam, year: rec.year, org: rec.org, examName: rec.examName, url: rec.sourceUrl },
  };
}

const cache = new Map();
export function getQuestion(id, customLookup) {
  if (cache.has(id)) return cache.get(id);
  let q = null;
  const [kind, typeId, a, b] = id.split('~');
  if (kind === 'g') q = makeGenerated(typeId, Number(a), Number(b));
  else if (kind === 's') q = (STATIC_BY_TYPE[typeId] || []).map(makeStatic).find((x) => x.id === id) || null;
  else if (kind === 'c' && customLookup) { const rec = customLookup(id.slice(2)); if (rec) q = makeCustom(rec); }
  if (q) cache.set(id, q);
  return q;
}
