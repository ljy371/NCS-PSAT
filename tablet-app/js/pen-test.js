// 펜 점검 화면: 펜이 브라우저에 어떤 신호를 보내는지 그대로 보여 준다 (pen-test.html)
(function () {
  const pad = document.getElementById('pad');
  const log = document.getElementById('log');
  const sum = document.getElementById('sum');
  const seen = { types: new Set(), buttons: new Set(), contextmenu: 0, maxPressure: 0 };
  const lines = [];
  let lastMove = '';

  function add(text) {
    lines.unshift(new Date().toLocaleTimeString('ko-KR', { hour12: false }) + '  ' + text);
    if (lines.length > 60) lines.pop();
    log.textContent = lines.join('\n');
  }
  function summary() {
    sum.textContent = '입력 종류: ' + ([...seen.types].join(', ') || '없음')
      + ' · 버튼 값: ' + ([...seen.buttons].join(', ') || '없음')
      + ' · 오른쪽 클릭: ' + seen.contextmenu + '회'
      + ' · 최대 필압: ' + seen.maxPressure.toFixed(2)
      + ' · ' + navigator.userAgent.replace(/^Mozilla\/5\.0 /, '').slice(0, 90);
  }
  function describe(e) {
    return e.type.padEnd(13) + ' 종류=' + e.pointerType + ' button=' + e.button + ' buttons=' + e.buttons + ' 필압=' + (e.pressure || 0).toFixed(2);
  }
  ['pointerdown', 'pointerup', 'pointercancel', 'pointermove', 'pointerover', 'pointerleave'].forEach(function (t) {
    pad.addEventListener(t, function (e) {
      seen.types.add(e.pointerType);
      seen.buttons.add(e.buttons);
      seen.maxPressure = Math.max(seen.maxPressure, e.pressure || 0);
      if (t === 'pointermove') {
        const key = e.pointerType + e.button + '/' + e.buttons;
        if (key === lastMove) { summary(); return; } // 같은 상태의 이동은 한 줄만
        lastMove = key;
      } else lastMove = '';
      if (t === 'pointerdown') { try { pad.setPointerCapture(e.pointerId); } catch (_) { /* 무시 */ } }
      add(describe(e));
      summary();
      e.preventDefault();
    });
  });
  ['mousedown', 'mouseup', 'auxclick'].forEach(function (t) {
    pad.addEventListener(t, function (e) { add(t.padEnd(13) + ' (마우스 이벤트) button=' + e.button + ' buttons=' + e.buttons); });
  });
  pad.addEventListener('contextmenu', function (e) { e.preventDefault(); seen.contextmenu++; add('contextmenu   (오른쪽 클릭으로 들어옴)'); summary(); });
  window.addEventListener('keydown', function (e) { add('keydown       key=' + e.key + ' code=' + e.code); });
  summary();
})();
