import { cell } from './state.ts';

export const account = cell(null),
  panel = cell(null);
export function openPanel(chart = null, registering = false) {
  panel.value = { chart, registering };
}
export function setUser(profile) {
  account.value = profile;
  try {
    if (profile) localStorage.setItem('guanyi.session', '1');
    else localStorage.removeItem('guanyi.session');
  } catch {
    /* browsers can disable persistent storage */
  }
}
export async function api(path, data = undefined, stream = false, signal = undefined) {
  const r = await fetch('/api/' + path, {
    method: data === undefined ? 'GET' : 'POST',
    headers: data === undefined ? {} : { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal,
    cache: 'no-store',
    credentials: 'same-origin',
    redirect: 'error',
  });
  if (r.status === 401) setUser(null);
  if (stream && r.ok && r.headers.get('content-type')?.includes('text/event-stream')) return r.body;
  const payload = await r.json().catch(() => null);
  if (!payload || stream || !r.ok)
    throw Error(payload?.error || '私人服务暂时无法连接，公开排盘仍可使用。');
  return payload;
}
export async function restoreSession() {
  try {
    if (localStorage.getItem('guanyi.session')) setUser(await api('me'));
  } catch {
    /* no API is required to use the public site */
  }
}
