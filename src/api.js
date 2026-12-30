const BASE = `${(import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000').replace(/\/$/, '')}/api/v1`;
const KEY = 'canaresai-superadmin';

// Kept for this tab only, so closing it signs out.
let session = JSON.parse(sessionStorage.getItem(KEY) || 'null');
let onSignedOut = () => {};
let refreshing = null;

export const signedIn = () => Boolean(session);
export const whenSignedOut = (fn) => (onSignedOut = fn);

function keep(next) {
  session = next;
  if (next) sessionStorage.setItem(KEY, JSON.stringify(next));
  else sessionStorage.removeItem(KEY);
}

async function send(path, { method = 'GET', body, token } = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('The server could not be reached. It may be waking up; try again in a minute.');
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    const details = json?.error?.details;
    const first = Array.isArray(details) ? details[0]?.message : null;
    throw Object.assign(new Error(first || json?.error?.message || `Request failed (${res.status})`), { status: res.status });
  }
  return json?.data;
}

export async function signIn(email, password) {
  const data = await send('/auth/login', { method: 'POST', body: { email, password } });
  if (data.user.role !== 'super_admin') throw new Error('This account is not a superadmin.');
  keep({ access: data.accessToken, refresh: data.refreshToken });
}

export function signOut() {
  if (session) send('/auth/logout', { method: 'POST', token: session.access }).catch(() => {});
  keep(null);
  onSignedOut();
}

async function refresh() {
  refreshing ??= send('/auth/refresh', { method: 'POST', body: { refreshToken: session.refresh } })
    .then((d) => keep({ access: d.accessToken, refresh: d.refreshToken }))
    .finally(() => (refreshing = null));
  return refreshing;
}

export async function api(path, options = {}) {
  try {
    return await send(`/superadmin${path}`, { ...options, token: session?.access });
  } catch (err) {
    if (err.status !== 401 || !session) throw err;
    try {
      await refresh();
    } catch {
      keep(null);
      onSignedOut();
      throw new Error('Your session ended. Sign in again.');
    }
    return send(`/superadmin${path}`, { ...options, token: session.access });
  }
}
