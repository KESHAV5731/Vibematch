const USER_ID_KEY = 'vibematch_user_id';
const SESSION_TOKEN_KEY = 'vibematch_session_token';

export function getSavedUserId() {
  return localStorage.getItem(USER_ID_KEY) || '';
}

export function saveUserId(id) {
  if (id) localStorage.setItem(USER_ID_KEY, id);
}

export function getSavedSessionToken() {
  return localStorage.getItem(SESSION_TOKEN_KEY) || '';
}

export function saveSessionToken(token) {
  if (token) localStorage.setItem(SESSION_TOKEN_KEY, token);
}

export function clearSavedSession() {
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem(SESSION_TOKEN_KEY);
}

export async function apiFetch(url, options = {}) {
  const token = getSavedSessionToken();
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { 'x-session-token': token } : {}),
      ...(options.headers || {}),
    },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function extractYouTubeId(input) {
  if (!input) return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.replace('/', '').slice(0, 11);
    }
    if (url.searchParams.get('v')) {
      return url.searchParams.get('v').slice(0, 11);
    }
    const parts = url.pathname.split('/').filter(Boolean);
    const embedIdx = parts.findIndex((p) => p === 'embed' || p === 'shorts' || p === 'live');
    if (embedIdx !== -1 && parts[embedIdx + 1]) {
      return parts[embedIdx + 1].slice(0, 11);
    }
  } catch {
    return '';
  }
  return '';
}
