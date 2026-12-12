// 화면 테마(시스템/라이트/다크). 첫 화면이 그려지기 전에 적용해 깜빡임을 막는다.
// 테마는 기기마다 다르게 쓸 수 있도록 이 기기(localStorage)에만 저장한다.
(function () {
  var KEY = 'theme';
  var mq = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
  var pref = 'system';
  try { pref = localStorage.getItem(KEY) || 'system'; } catch (e) { /* 저장소 사용 불가 */ }
  function isDark() { return pref === 'dark' || (pref === 'system' && !!(mq && mq.matches)); }
  function apply() {
    var dark = isDark();
    document.documentElement.setAttribute('data-theme', dark ? 'dark' : 'light');
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', dark ? '#181c22' : '#ffffff');
  }
  function changed() { apply(); window.dispatchEvent(new Event('themechange')); }
  window.appTheme = {
    get: function () { return pref; },
    isDark: isDark,
    set: function (v) {
      pref = v === 'light' || v === 'dark' ? v : 'system';
      try { localStorage.setItem(KEY, pref); } catch (e) { /* 무시 */ }
      changed();
    },
  };
  if (mq) {
    var onSys = function () { if (pref === 'system') changed(); };
    if (mq.addEventListener) mq.addEventListener('change', onSys); else if (mq.addListener) mq.addListener(onSys);
  }
  apply();
})();
