import { api, deviceName } from '../api.js';
import { enterAs } from '../app.js';
import { esc, modal, $ } from '../ui.js';

const shell = (inner) => `<main class="auth"><div class="auth-card"><div class="auth-logo">NCS·PSAT <b>학습</b></div><p class="auth-sub">나와 초대한 친구만 쓰는 개인 학습 공간</p>${inner}</div></main>`;

function bindForm(app, handler) {
  const form = $('form', app); const err = $('.form-err', app);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); err.textContent = '';
    const btn = $('button[type=submit]', form); btn.disabled = true;
    try { await handler(Object.fromEntries(new FormData(form))); }
    catch (ex) { err.textContent = ex.message; }
    finally { btn.disabled = false; }
  });
}

export async function showRecovery(code, title = '복구 코드를 안전한 곳에 보관하세요') {
  await modal(`<div class="modal-body"><h3>${esc(title)}</h3>
    <p>비밀번호를 잊었을 때 이 코드로 재설정할 수 있습니다. <b>이 화면을 닫으면 다시 볼 수 없습니다.</b></p>
    <div class="recovery">${esc(code)}</div>
    <p class="muted small">메모장이나 비밀번호 관리 앱에 저장해 두세요. 코드는 서버에 해시로만 저장됩니다.</p></div>
    <div class="modal-actions"><button class="btn primary" data-close="true">보관했습니다</button></div>`);
}

export function login({ app }) {
  app.innerHTML = shell(`
    <form class="form" autocomplete="on">
      <label>아이디<input name="username" autocomplete="username" required autocapitalize="off"></label>
      <label>비밀번호<input name="password" type="password" autocomplete="current-password" required></label>
      <div class="form-err" role="alert"></div>
      <button class="btn primary block" type="submit">로그인</button>
    </form>
    <div class="auth-links"><a href="#/signup">회원가입</a><a href="#/reset">비밀번호 재설정</a></div>`);
  bindForm(app, async (f) => {
    const res = await api('/api/login', { username: f.username.trim(), password: f.password, device: deviceName() });
    await enterAs(res.user);
    location.hash = '#/';
  });
}

export async function signup({ app }) {
  let cfg = { inviteRequired: true };
  try { cfg = await api('/api/config'); } catch { /* 기본값 */ }
  app.innerHTML = shell(`
    <form class="form" autocomplete="on">
      ${cfg.inviteRequired ? '<label>초대 코드<input name="invite" required autocapitalize="characters" placeholder="앱을 운영하는 친구에게 받은 코드"></label>' : ''}
      <label>아이디 <span class="muted small">영문·숫자·_ 4~20자</span><input name="username" autocomplete="username" required pattern="[A-Za-z0-9_]{4,20}" autocapitalize="off"></label>
      <label>비밀번호 <span class="muted small">8자 이상, 영문+숫자</span><input name="password" type="password" autocomplete="new-password" required minlength="8"></label>
      <label>비밀번호 확인<input name="password2" type="password" autocomplete="new-password" required></label>
      <div class="form-err" role="alert"></div>
      <button class="btn primary block" type="submit">가입하기</button>
    </form>
    <div class="auth-links"><a href="#/login">이미 계정이 있어요</a></div>`);
  bindForm(app, async (f) => {
    if (f.password !== f.password2) throw new Error('비밀번호 확인이 일치하지 않습니다.');
    const res = await api('/api/signup', { username: f.username.trim(), password: f.password, invite: f.invite, device: deviceName() });
    await showRecovery(res.recoveryCode);
    await enterAs(res.user);
    location.hash = '#/level';
  });
}

export function reset({ app }) {
  app.innerHTML = shell(`
    <p class="muted small">가입할 때 받은 <b>복구 코드</b>로 비밀번호를 재설정합니다. 재설정하면 다른 기기는 모두 로그아웃되고 새 복구 코드가 발급됩니다.</p>
    <form class="form">
      <label>아이디<input name="username" required autocapitalize="off"></label>
      <label>복구 코드<input name="recoveryCode" required autocapitalize="characters" placeholder="XXXX-XXXX-XXXX"></label>
      <label>새 비밀번호<input name="next" type="password" autocomplete="new-password" required minlength="8"></label>
      <div class="form-err" role="alert"></div>
      <button class="btn primary block" type="submit">재설정</button>
    </form>
    <div class="auth-links"><a href="#/login">로그인으로</a></div>
    <p class="muted small">복구 코드도 잃어버렸다면, 앱을 운영하는 사람이 서버에서 <code>npm run reset-password</code>로 초기화할 수 있습니다.</p>`);
  bindForm(app, async (f) => {
    const res = await api('/api/reset', { ...f, username: f.username.trim(), device: deviceName() });
    await showRecovery(res.recoveryCode, '새 복구 코드가 발급되었습니다');
    await enterAs(res.user);
    location.hash = '#/';
  });
}
