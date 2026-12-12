// 개념집 · 설정
import { api } from '../api.js';
import { get, put, store, sync, exportData, importData, wipeAll } from '../store.js';
import { logout, BACKUP_KEY, daysSinceBackup, updateSyncDot } from '../app.js';
import { LOCAL_ONLY, BUILD } from '../config.js';
import { showRecovery } from './auth.js';
import { AREAS, GROUPS, TYPES, AREA } from '../taxonomy.js';
import { $, esc, toast, confirmBox, dateTimeStr, download, secDur } from '../ui.js';

const GUIDE = {
  num: { title: '수리 공식과 계산 방법', items: [
    ['백분율 빠른 계산', '10% = 한 자리 이동, 5% = 10%의 절반, 1% = 두 자리 이동. 예) 3,480의 15% = 348 + 174 = 522'],
    ['분수 ↔ 백분율 암기', '1/2=50%, 1/3≈33.3%, 1/4=25%, 1/5=20%, 1/6≈16.7%, 1/7≈14.3%, 1/8=12.5%, 1/9≈11.1%, 1/11≈9.1%, 1/12≈8.3%'],
    ['곱셈 어림', '두 수의 합이 같으면 차가 작을수록 곱이 크다. a×99 = 100a − a, a×25 = 100a ÷ 4, (m−k)(m+k) = m² − k²'],
    ['증감률', '(비교값 − 기준값) ÷ 기준값 × 100. 분모는 항상 기준 시점. %p는 비율끼리의 단순 차이'],
    ['연속 증감', 'a% 증가 후 b% 감소 → (1+a)(1−b) − 1. 같은 비율로 올렸다 내리면 항상 처음보다 작아짐(−a²)'],
    ['가중평균', 'Σ(값×가중치) ÷ Σ가중치. 평균끼리 단순 평균하면 안 됨'],
    ['농도', '소금 = 소금물 × 농도. 섞기·증발 전후로 소금의 양은 보존'],
    ['순열·조합', 'nPr = n!/(n−r)!, nCr = n!/(r!(n−r)!), 중복순열 nʳ, 중복조합 (n+r−1)Cr. 이웃하게 서기 = 묶어서 배열 × 묶음 내부 배열'],
    ['거리·속력·시간', '거리 = 속력 × 시간. 왕복 평균속력 = 2v₁v₂/(v₁+v₂) (산술평균 아님)'],
    ['일의 양', '전체 일 = 1, 하루 작업량 = 1/기간, 함께 = 1/a + 1/b'],
    ['시계', '분침 6°/분, 시침 0.5°/분 → 각도 = |30h − 5.5m|'],
  ] },
  data: { title: '자료해석 팁', items: [
    ['읽는 순서', '제목·단위·각주 → 보기 → 필요한 칸만 확인. 계산 없는 보기(대소, 증감 방향)부터 판단'],
    ['어림셈', '앞 두 자리로 계산해 범위를 좁히고, 경계값에 가까운 보기만 정밀 계산'],
    ['비중 비교', '분모(합계)가 같으면 분자만 비교. 분모가 다르면 분자·분모 증가율 비교'],
    ['증가율 비교', '증가량 ÷ 기준값. 기준값이 작을수록 같은 증가량이어도 증가율이 크다'],
    ['%와 %p', '비율의 차이는 %p(퍼센트포인트), 비율의 변화율은 %'],
    ['복합 자료', '표와 그래프의 공통 항목(연도·지역)을 먼저 연결하고, 값 = 전체 × 구성비로 환산'],
  ] },
  lang: { title: '독해 전략', items: [
    ['선택지 먼저', '선택지 키워드를 먼저 확인하고 지문에서 근거를 찾아 표시'],
    ['접속어·지시어', '그러나/따라서/즉 뒤에 핵심, 이/그/이러한은 앞 문장을 가리킴 → 문장 배열·삽입의 단서'],
    ['주제 찾기', '글 전체를 포괄하되 지나치게 넓거나 좁지 않은 것. 결론부·반복 어휘 주목'],
    ['일치·불일치 함정', '부분 일치, 과장(모두·항상·완전히), 인과 뒤바뀜, 지문에 없는 내용'],
    ['추론', '지문 근거만으로 반드시 성립하는지 확인. 배경지식으로 판단하지 않기'],
    ['숨은 전제', '일반 규칙(전제)과 개별 대상(결론) 사이를 잇는 "대상이 규칙의 조건을 만족한다"는 진술'],
  ] },
  logic: { title: '논리 추론 방법', items: [
    ['명제', 'p→q가 참이면 대우 ¬q→¬p도 참. 역(q→p)·이(¬p→¬q)는 보장되지 않음'],
    ['삼단논법', 'p→q, q→r ⇒ p→r. 모든 A는 B, 어떤 A는 C ⇒ 어떤 B는 C'],
    ['필요·충분', 'p⇒q: p는 충분조건, q는 필요조건. 양방향이면 필요충분조건'],
    ['조건 추리', '확정 조건(자리 고정·양 끝)부터 배치 → 묶음 조건(바로 옆) → 경우 나누기 → 모순 소거'],
    ['참·거짓', '범인(또는 거짓말한 사람)을 한 명씩 가정하고 거짓 진술 수를 세어 조건과 비교'],
    ['반례', '"모든 A는 B"의 반례는 A이면서 B가 아닌 것 하나'],
  ] },
  solve: { title: '문제해결 접근법', items: [
    ['평가표', '제외 조건(필수 요건) 먼저 적용 → 가중치 반영 → 1·2위 후보만 정밀 계산'],
    ['기대값', 'Σ(결과×확률). 최댓값만 보지 말고 확률을 반영'],
    ['원인 분석', '변하지 않은 요인은 원인에서 제외하고, 같은 시기에 변한 요인을 찾기'],
    ['자원 배분', '효율(효과/비용) 높은 순으로 검토하되 예산 한도 내 조합 비교'],
  ] },
  situ: { title: '상황판단 접근법', items: [
    ['규정 읽기', '요건 → 효과, 원칙 → 예외(다만). 이상·이하(포함), 초과·미만(미포함) 표시'],
    ['계산형 규정', '사례 정보를 표로 정리해 규정 항목별로 대입. 상한·감액 조항 누락 주의'],
    ['상황 판단', '규정 준수 → 보고·공유 → 책임 있는 해결. 혼자 판단·임의 처리·책임 전가는 오답'],
    ['민원·갈등 대응', '공감·사과 → 사실 확인 → 구체적 해결책과 일정 안내 → 재발 방지'],
  ] },
};

export function concepts({ app, header }) {
  app.innerHTML = `${header('개념집', '#/')}
  <main class="page">
    <nav class="chips">${AREAS.map((a) => `<a class="chip" href="#/concepts" data-jump="${a.id}">${a.name}</a>`).join('')}</nav>
    ${AREAS.map((a) => `<section class="card" id="c-${a.id}"><h2 style="--ac:${a.color}" class="area-title">${a.name} — ${GUIDE[a.id].title}</h2>
      <dl class="guide">${GUIDE[a.id].items.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      <details><summary>세부 유형별 핵심 개념과 공식</summary><table class="list small"><tr><th>유형</th><th>핵심 개념</th><th>공식·원리</th></tr>
      ${GROUPS.filter((g) => g.area === a.id).flatMap((g) => g.types.map((t) => `<tr><td>${g.name !== a.name ? `${g.name} · ` : ''}${esc(t.name)}</td><td>${esc(t.concept)}</td><td class="mono">${esc(t.formula)}</td></tr>`)).join('')}</table>
      ${GROUPS.filter((g) => g.area === a.id).map((g) => `<p class="small"><b>${g.name}</b> 빠른 풀이: ${esc(g.quick)} · 실수 주의: ${esc(g.mistakes)}</p>`).join('')}</details>
    </section>`).join('')}
  </main>`;
  app.querySelector('nav').addEventListener('click', (e) => { const j = e.target.closest('[data-jump]'); if (j) { e.preventDefault(); $(`#c-${j.dataset.jump}`, app).scrollIntoView({ behavior: 'smooth' }); } });
}

export async function settings({ app, header }) {
  const s = get('settings', 'main') || { targets: {} };
  const tg = s.targets || {};
  let me = null; if (!LOCAL_ONLY) try { me = await api('/api/me'); } catch { /* 오프라인 */ }
  app.innerHTML = `${header('설정', '#/')}
  <main class="page narrow">
    <div class="card"><h3>화면 테마</h3>
      <div class="seg" id="themeSeg" role="radiogroup" aria-label="화면 테마">
        ${[['system', '시스템 설정 따름'], ['light', '라이트'], ['dark', '다크']].map(([v, n]) => `<button type="button" role="radio" data-theme-v="${v}">${n}</button>`).join('')}
      </div>
      <p class="muted small">이 기기에만 적용됩니다. 휴대폰과 태블릿에서 각각 다르게 고를 수 있습니다.</p>
    </div>
    ${LOCAL_ONLY ? await localCards() : ''}
    <div class="card"><h3>유형별 목표 풀이시간</h3>
      <p class="muted small">입력한 시간이 난이도 ★3 기준 권장 풀이시간이 됩니다(난이도에 따라 ±). 비워 두면 기본값을 사용합니다. 세부 유형별로 따로 지정할 수도 있습니다.</p>
      <table class="list"><tr><th>그룹</th><th>기본값</th><th>내 목표(초)</th></tr>
      ${GROUPS.map((g) => `<tr><td>${AREA[g.area].short} · ${g.name}</td><td class="muted">${secDur(g.base)}</td><td><input type="number" min="5" max="900" data-g="${g.id}" value="${tg[g.id]?.sec || ''}" placeholder="${g.base}"></td></tr>`).join('')}</table>
      <details><summary>세부 유형별 목표시간</summary><table class="list small">${Object.values(TYPES).map((t) => `<tr><td>${AREA[t.area].short} · ${esc(t.name)} <code class="muted">${t.id}</code></td><td><input type="number" min="5" max="900" data-g="${t.id}" value="${tg[t.id]?.sec || ''}" placeholder="그룹값"></td></tr>`).join('')}</table></details>
      <button class="btn primary" id="saveT">목표시간 저장</button>
    </div>
    ${LOCAL_ONLY ? '' : `
    <div class="card"><h3>동기화</h3>
      <p>상태: <b id="syncState"></b></p>
      <p class="muted small">기록은 이 기기에 먼저 저장되고 서버와 자동 동기화됩니다. 인터넷이 끊겨도 계속 풀 수 있으며 연결되면 자동으로 전송됩니다. 같은 계정으로 여러 기기를 동시에 써도 풀이 기록은 각각 보존되고, 필기는 획 단위로 합쳐집니다.</p>
      <button class="btn" id="syncNow">지금 동기화</button> <button class="btn ghost" id="export">내 학습 데이터 내보내기(JSON)</button>
    </div>
    <div class="card"><h3>계정 — ${esc(store.user.username)}</h3>
      ${me ? `<p class="muted small">가입일 ${dateTimeStr(me.user.created)}</p><h4>로그인된 기기</h4><ul class="plain small">${me.sessions.map((x) => `<li>${esc(x.device || '알 수 없는 기기')} ${x.current ? '<span class="pill ok">현재 기기</span>' : ''} <span class="muted">마지막 접속 ${dateTimeStr(x.lastSeen)}</span></li>`).join('')}</ul><button class="btn sm ghost" id="logoutOthers">다른 기기 모두 로그아웃</button>` : '<p class="muted">오프라인 상태에서는 계정 정보를 불러올 수 없습니다.</p>'}
      <h4>비밀번호 변경</h4>
      <form id="pwForm" class="form inline">
        <input name="current" type="password" placeholder="현재 비밀번호" autocomplete="current-password" required>
        <input name="next" type="password" placeholder="새 비밀번호 (8자 이상, 영문+숫자)" autocomplete="new-password" required minlength="8">
        <label class="small"><input type="checkbox" name="logoutOthers"> 다른 기기 로그아웃</label>
        <button class="btn" type="submit">변경</button>
      </form>
      <h4>복구 코드 재발급</h4>
      <form id="recForm" class="form inline"><input name="password" type="password" placeholder="비밀번호 확인" autocomplete="current-password" required><button class="btn" type="submit">새 복구 코드 발급</button></form>
      <div class="row-actions"><button class="btn" id="logout">로그아웃</button></div>
      <details class="danger-zone"><summary>계정 삭제</summary><p class="small">계정과 모든 학습 기록·필기가 서버에서 영구 삭제됩니다. 되돌릴 수 없습니다.</p><form id="delForm" class="form inline"><input name="password" type="password" placeholder="비밀번호 확인" required><button class="btn danger" type="submit">계정 영구 삭제</button></form></details>
    </div>`}
  </main>`;
  const themeSeg = $('#themeSeg', app);
  const showTheme = () => themeSeg.querySelectorAll('button').forEach((b) => { const on = b.dataset.themeV === window.appTheme.get(); b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
  showTheme();
  themeSeg.addEventListener('click', (e) => { const b = e.target.closest('[data-theme-v]'); if (!b) return; window.appTheme.set(b.dataset.themeV); showTheme(); });
  $('#saveT', app).addEventListener('click', () => {
    const targets = {};
    app.querySelectorAll('[data-g]').forEach((inp) => { const v = Number(inp.value); targets[inp.dataset.g] = v >= 5 ? { sec: v, t: Date.now() } : { sec: null, t: Date.now() }; });
    put('settings', 'main', { ...s, targets });
    toast('목표시간을 저장했습니다.');
  });
  if (LOCAL_ONLY) { bindLocal(app, () => settings({ app, header })); return; }
  const st = $('#syncState', app);
  const showSync = () => { const x = store.status; st.textContent = `${{ ok: '동기화됨', syncing: '동기화 중', offline: '오프라인', error: `오류 (${x.error})`, idle: '대기' }[x.state] || x.state}${x.pending ? ` · 미전송 ${x.pending}건` : ''}${x.lastSync ? ` · 마지막 ${dateTimeStr(x.lastSync)}` : ''}`; };
  showSync();
  $('#syncNow', app).addEventListener('click', async () => { await sync(); showSync(); toast('동기화했습니다.'); });
  $('#export', app).addEventListener('click', () => download(`ncs-study-${store.user.username}-${Date.now()}.json`, JSON.stringify(exportData(), null, 1)));
  $('#logout', app).addEventListener('click', () => logout());
  $('#logoutOthers', app)?.addEventListener('click', async () => { await api('/api/logout-others', {}); toast('다른 기기를 로그아웃했습니다.'); settings({ app, header }); });
  const formHandler = (id, fn) => $(id, app).addEventListener('submit', async (e) => { e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); try { await fn(f, e.target); } catch (ex) { toast(ex.message, 'err'); } });
  formHandler('#pwForm', async (f, el) => { await api('/api/password', { current: f.current, next: f.next, logoutOthers: !!f.logoutOthers }); el.reset(); toast('비밀번호를 변경했습니다.'); });
  formHandler('#recForm', async (f, el) => { const r = await api('/api/recovery', { password: f.password }); el.reset(); await showRecovery(r.recoveryCode, '새 복구 코드'); });
  formHandler('#delForm', async (f) => {
    if (!(await confirmBox('정말 계정과 모든 학습 기록을 영구 삭제할까요? 되돌릴 수 없습니다.', { ok: '영구 삭제', danger: true }))) return;
    await api('/api/account/delete', { password: f.password });
    store.status.pending = 0; await logout();
  });
}

// ---------- 태블릿 전용 모드: 백업·복원·초기화 ----------
async function localCards() {
  let persisted = null, usage = null;
  try { persisted = await navigator.storage?.persisted?.(); } catch { /* 지원 안 함 */ }
  try { const e = await navigator.storage?.estimate?.(); if (e) usage = e.usage; } catch { /* 지원 안 함 */ }
  const d = daysSinceBackup();
  const atts = store.byKind.get('attempt')?.size || 0;
  return `
    <div class="card"><h3>기록 백업</h3>
      <p>학습 기록과 필기는 <b>이 태블릿 안에만</b> 저장됩니다. 태블릿을 초기화하거나 앱(홈 화면 아이콘)을 지우거나 브라우저 데이터를 삭제하면 기록도 사라지니, 가끔 백업 파일을 만들어 두세요.</p>
      <p class="small">마지막 백업: <b>${d == null ? '아직 없음' : d === 0 ? '오늘' : `${d}일 전`}</b> · 풀이 기록 ${atts}건${usage != null ? ` · 사용 용량 ${(usage / 1048576).toFixed(1)}MB` : ''}${persisted === true ? ' · <span class="ok">영구 저장 허용됨</span>' : persisted === false ? ' · <span class="muted">영구 저장 미허용(홈 화면에 추가해서 쓰면 안전)</span>' : ''}</p>
      <div class="row-actions">
        <button class="btn primary" id="backup">백업 파일 만들기</button>
        <label class="btn" for="restoreFile">백업에서 복원</label>
        <input type="file" id="restoreFile" accept="application/json,.json" class="hidden">
      </div>
      <p class="muted small">백업 파일은 다운로드(파일 앱) 폴더에 저장됩니다. 구글 드라이브·iCloud 등에 옮겨 두면 태블릿을 바꿔도 "백업에서 복원"으로 그대로 이어서 쓸 수 있습니다. 복원은 지금 기록을 지우지 않고 합칩니다.</p>
      <p class="muted small">앱 버전 ${BUILD} · <a href="pen-test.html">펜 점검</a></p>
      <details class="danger-zone"><summary>모든 기록 지우기</summary><p class="small">이 태블릿의 학습 기록·필기·설정이 모두 삭제됩니다. 백업 파일이 없으면 되돌릴 수 없습니다.</p><button class="btn danger" id="wipeAll">모든 기록 삭제</button></details>
    </div>`;
}

function bindLocal(app, rerender) {
  $('#backup', app).addEventListener('click', () => {
    const day = new Date(); const pad = (n) => String(n).padStart(2, '0');
    download(`ncs-psat-backup-${day.getFullYear()}${pad(day.getMonth() + 1)}${pad(day.getDate())}.json`, JSON.stringify(exportData()));
    localStorage.setItem(BACKUP_KEY, String(Date.now()));
    toast('백업 파일을 저장했습니다.');
    updateSyncDot(); rerender();
  });
  $('#restoreFile', app).addEventListener('change', async (e) => {
    const file = e.target.files?.[0]; if (!file) return;
    try {
      const json = JSON.parse(await file.text());
      const n = json.records?.length || 0;
      if (!(await confirmBox(`백업 파일(${json.exportedAt ? dateTimeStr(Date.parse(json.exportedAt)) : '날짜 미상'}, 기록 ${n}건)을 지금 기록과 합칠까요?`, { ok: '복원' }))) return;
      const r = importData(json);
      toast(`복원했습니다. 새 기록 ${r.added}건 · 합친 기록 ${r.merged}건`);
      rerender();
    } catch (ex) { toast(ex instanceof SyntaxError ? '백업 파일을 읽을 수 없습니다.' : ex.message, 'err'); }
    e.target.value = '';
  });
  $('#wipeAll', app).addEventListener('click', async () => {
    if (!(await confirmBox('이 태블릿의 모든 학습 기록과 필기를 삭제할까요? 백업 파일이 없으면 되돌릴 수 없습니다.', { ok: '모두 삭제', danger: true }))) return;
    await wipeAll();
    localStorage.removeItem(BACKUP_KEY);
    toast('모든 기록을 삭제했습니다.');
    location.hash = '#/';
  });
}
