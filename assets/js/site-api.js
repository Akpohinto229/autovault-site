// Shared API helper for the AutoVault public site (customer-facing).
// Uses the local backend during development, the live Render API once deployed.
const AV_API_BASE = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://127.0.0.1:4000/api'
    : 'https://autovault-api-29rp.onrender.com/api';

const SiteAuth = {
  getToken() { return localStorage.getItem('av_token'); },
  setSession({ accessToken, refreshToken, user }) {
    localStorage.setItem('av_token', accessToken);
    localStorage.setItem('av_refresh', refreshToken);
    localStorage.setItem('av_user', JSON.stringify(user));
  },
  getUser() {
    try { return JSON.parse(localStorage.getItem('av_user') || 'null'); } catch (e) { return null; }
  },
  isLoggedIn() { return !!this.getToken(); },
  logout() {
    localStorage.removeItem('av_token');
    localStorage.removeItem('av_refresh');
    localStorage.removeItem('av_user');
    window.location.href = 'index.html';
  },
};

async function avApiFetch(path, options = {}) {
  const headers = Object.assign({}, options.headers || {});
  const token = SiteAuth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${AV_API_BASE}${path}`, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data;
}

// Fire-and-forget analytics tracking. Never blocks or throws on the page.
function avTrackPageview() {
  let sid = localStorage.getItem('av_session_id');
  if (!sid) {
    sid = `s_${Date.now()}_${Math.random().toString(36).slice(2)}`;
    localStorage.setItem('av_session_id', sid);
  }
  fetch(`${AV_API_BASE}/analytics/pageview`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: location.pathname.split('/').pop() || 'index.html', platform: 'web', sessionId: sid }),
  }).catch(() => {});
}

function avTrackConversion(type) {
  fetch(`${AV_API_BASE}/analytics/conversion`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ type }),
  }).catch(() => {});
}

// Update the header "Sign In" button to reflect logged-in state.
function avApplyAuthUI() {
  const user = SiteAuth.getUser();
  if (!user) return;
  document.querySelectorAll('a.rts-btn.btn-border.icon').forEach((el) => {
    if (el.textContent.trim().startsWith('Sign In')) {
      el.innerHTML = el.innerHTML.replace('Sign In', user.name.split(' ')[0]);
      el.href = '#';
      el.title = `Connecté en tant que ${user.name}`;
    }
  });
}

document.addEventListener('DOMContentLoaded', () => {
  avTrackPageview();
  avApplyAuthUI();
});
