// 서버 API 호출 (세션은 HttpOnly 쿠키로 유지)
export async function api(path, body) {
  let res;
  try {
    res = await fetch(path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-App': '1' },
      body: body ? JSON.stringify(body) : undefined,
      credentials: 'same-origin',
      cache: 'no-store',
    });
  } catch (e) {
    throw Object.assign(new Error('서버에 연결할 수 없습니다. 인터넷 연결을 확인하세요.'), { offline: true });
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw Object.assign(new Error(data.error || '요청에 실패했습니다.'), { status: res.status });
  return data;
}

export function deviceName() {
  const ua = navigator.userAgent;
  const kind = /iPad|Tablet|SM-T|SM-X/i.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) || (/Android/.test(ua) && !/Mobile/.test(ua)) ? '태블릿'
    : /Mobile|iPhone|Android/i.test(ua) ? '스마트폰' : 'PC';
  const os = /Android/.test(ua) ? 'Android' : /iPhone|iPad|Macintosh/.test(ua) ? (navigator.maxTouchPoints > 1 || /iPhone|iPad/.test(ua) ? 'iOS' : 'macOS') : /Windows/.test(ua) ? 'Windows' : '기타';
  return `${kind} · ${os}`;
}
