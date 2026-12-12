// 서버와 클라이언트가 공유하는 레코드 병합 규칙.
// 같은 계정으로 여러 기기에서 동시에 수정해도 데이터가 사라지지 않도록
// 레코드 종류별로 "덮어쓰기" 대신 "합치기"를 수행한다.

function mergeKeyed(a = {}, b = {}) {
  // { key: { t: timestamp, ... } } 형태: 키별로 더 최신(t) 값을 채택
  const out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (!out[k] || (v && (v.t || 0) >= (out[k].t || 0))) out[k] = v;
  }
  return out;
}

export function mergeData(kind, oldData, newData, oldUpdated, newUpdated) {
  if (!oldData) return newData;
  if (!newData) return oldData;
  const newer = newUpdated >= oldUpdated ? newData : oldData;
  if (kind === 'note') {
    // 필기: 획(stroke) 단위 합집합 + 삭제 표시(tombstone) 합집합
    const r = { ...(oldData.r || {}), ...(newData.r || {}) };
    const s = { ...(oldData.s || {}), ...(newData.s || {}) };
    for (const id of Object.keys(r)) delete s[id];
    return { ...newer, s, r };
  }
  if (kind === 'set') {
    // 문제 세트: 답안·시간은 문제별 최신값, 완료 상태는 되돌리지 않음
    const out = { ...newer };
    out.answers = mergeKeyed(oldData.answers, newData.answers);
    out.timing = mergeKeyed(oldData.timing, newData.timing);
    out.checked = mergeKeyed(oldData.checked, newData.checked);
    if (oldData.status === 'done' || newData.status === 'done') {
      const done = oldData.status === 'done' ? oldData : newData;
      out.status = 'done';
      out.finished = done.finished;
      out.result = done.result || out.result;
    }
    return out;
  }
  if (kind === 'settings') {
    const out = { ...oldData, ...newData };
    out.targets = mergeKeyed(oldData.targets, newData.targets);
    return out;
  }
  // 기본: 최신 값 우선 (attempt, leveltest 등은 고유 id라 충돌하지 않음)
  return newer;
}
