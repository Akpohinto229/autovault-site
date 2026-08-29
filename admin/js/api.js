// Shared API helper for the AutoVault admin backoffice.
// Handles auth token storage, fetch wrapping, and route guarding.

const API_BASE = ['localhost', '127.0.0.1'].includes(location.hostname)
    ? 'http://127.0.0.1:4000/api'
    : 'https://autovault-api-29rp.onrender.com/api';

const Auth = {
  getToken() {
    return localStorage.getItem('av_admin_token');
  },
  setSession({ accessToken, refreshToken, user }) {
    localStorage.setItem('av_admin_token', accessToken);
    localStorage.setItem('av_admin_refresh', refreshToken);
    localStorage.setItem('av_admin_user', JSON.stringify(user));
  },
  getUser() {
    try {
      return JSON.parse(localStorage.getItem('av_admin_user') || 'null');
    } catch (e) {
      return null;
    }
  },
  logout() {
    localStorage.removeItem('av_admin_token');
    localStorage.removeItem('av_admin_refresh');
    localStorage.removeItem('av_admin_user');
    window.location.href = 'login.html';
  },
  requireAuth() {
    if (!this.getToken()) {
      window.location.href = 'login.html';
    }
  },
};

async function apiFetch(path, options = {}) {
  const headers = Object.assign({}, options.headers || {});
  const token = Auth.getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });

  if (res.status === 401 && !path.startsWith('/auth/')) {
    Auth.logout();
    return Promise.reject(new Error('Session expired'));
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

function toast(message, type = 'success') {
  let box = document.getElementById('av-toast');
  if (!box) {
    box = document.createElement('div');
    box.id = 'av-toast';
    box.style.cssText =
      'position:fixed; bottom:24px; right:24px; z-index:9999; display:flex; flex-direction:column; gap:8px;';
    document.body.appendChild(box);
  }
  const el = document.createElement('div');
  const bg = type === 'error' ? '#FF0003' : '#3EB75E';
  el.style.cssText = `background:${bg}; color:#fff; padding:12px 18px; border-radius:8px; font-family: var(--font-secondary), sans-serif; font-size:14px; box-shadow:0 8px 20px rgba(0,0,0,.15);`;
  el.textContent = message;
  box.appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

function fillUserChip() {
  const user = Auth.getUser();
  if (!user) return;
  document.querySelectorAll('.profile-chip .name').forEach((el) => (el.textContent = user.name));
  document.querySelectorAll('.profile-chip img').forEach((el) => {
    if (user.avatarUrl) el.src = user.avatarUrl.startsWith('/static-assets')
      ? '../assets/images' + user.avatarUrl.replace('/static-assets', '')
      : user.avatarUrl;
  });
}

function resolveImg(url) {
  if (!url) return '../assets/images/portfolio/04.webp';
  if (url.startsWith('/static-assets/')) return '../assets/images/' + url.replace('/static-assets/', '');
  if (url.startsWith('/uploads/')) return API_BASE.replace('/api', '') + url;
  return url;
}
