// 문제 세트 생성·채점·기록
import { put, get, list } from './store.js';
import { uid, question, recOf, levelTestResult, summarize } from './engine.js';

export function createSet({ kind, title, mode, qs, mock = null, meta = {} }) {
  const id = uid();
  const data = {
    id, kind, title, mode, qids: qs.map((q) => q.id), answers: {}, timing: {}, checked: {},
    cur: 0, status: 'active', created: Date.now(), finished: null, mock, meta,
  };
  put('set', id, data);
  return id;
}

export function setAnswer(set, qid, v) {
  set.answers = { ...set.answers, [qid]: { v, t: Date.now() } };
  return put('set', set.id, { ...set });
}

function attemptFor(set, q, choice, ms) {
  return {
    id: uid(), setId: set.id, setKind: set.kind, qid: q.id, type: q.type, group: q.group, area: q.area, diff: q.diff,
    rec: recOf(q), choice, correct: choice === q.answer, ms: Math.round(ms), at: Date.now(), retry: !!set.meta?.retry,
    real: q.source?.kind === 'real',
  };
}

// 학습 모드: 한 문제 채점
export function checkOne(set, q) {
  const choice = set.answers[q.id]?.v ?? -1;
  const ms = set.timing[q.id]?.ms || 0;
  const a = attemptFor(set, q, choice, ms);
  put('attempt', a.id, a);
  set.checked = { ...set.checked, [q.id]: { t: Date.now(), correct: a.correct, attempt: a.id } };
  return put('set', set.id, { ...set });
}

// 세트 종료 (시험 모드: 전체 채점 / 학습 모드: 남은 문제는 미응답 처리하지 않고 종료)
export function finishSet(set) {
  const latest = get('set', set.id);
  if (latest?.status === 'done') return latest;
  const qs = set.qids.map(question).filter(Boolean);
  if (set.mode === 'exam') {
    for (const q of qs) {
      const a = attemptFor(set, q, set.answers[q.id]?.v ?? -1, set.timing[q.id]?.ms || 0);
      put('attempt', a.id, a);
    }
  }
  const atts = setAttempts(set.id);
  const s = summarize(atts);
  const result = { n: s.n, correct: s.correct, acc: s.acc, ms: s.ms };
  let levelId = null;
  if (set.kind === 'level') {
    const lt = levelTestResult(set, atts);
    put('leveltest', lt.id, lt);
    levelId = lt.id;
  }
  return put('set', set.id, { ...set, status: 'done', finished: Date.now(), result, levelId });
}

export function setAttempts(setId) {
  return list('attempt').filter((a) => a.setId === setId).sort((a, b) => a.at - b.at);
}
export const getSet = (id) => get('set', id);
