/**
 * Client-side auth/session helpers shared across every page.
 */
const Auth = {
  getToken() {
    return localStorage.getItem('cwh_token');
  },
  getUser() {
    const raw = localStorage.getItem('cwh_user');
    return raw ? JSON.parse(raw) : null;
  },
  isLoggedIn() {
    return !!this.getToken();
  },
  login(token, user) {
    localStorage.setItem('cwh_token', token);
    localStorage.setItem('cwh_user', JSON.stringify(user));
  },
  logout() {
    localStorage.removeItem('cwh_token');
    localStorage.removeItem('cwh_user');
    window.location.href = '/index.html';
  },
  requireLogin(redirectTo = '/login.html') {
    if (!this.isLoggedIn()) {
      window.location.href = redirectTo;
      return false;
    }
    return true;
  },
  requireRole(roles, redirectTo = '/index.html') {
    const user = this.getUser();
    if (!user || !roles.includes(user.role)) {
      window.location.href = redirectTo;
      return false;
    }
    return true;
  },
};

/**
 * Returns a stable, workspace-specific photo URL.
 * Same workspace id always resolves to the same image (seeded), so
 * cards don't "shuffle" photos between page loads/reloads.
 */
function workspaceImage(seed, width = 600, height = 400) {
  return `https://picsum.photos/seed/coworkhub-${seed}/${width}/${height}`;
}

function toast(message, type = 'success') {
  const el = document.getElementById('toast');
  if (!el) return;
  el.textContent = message;
  el.className = `show ${type}`;
  clearTimeout(window.__toastTimer);
  window.__toastTimer = setTimeout(() => {
    el.className = '';
  }, 3000);
}

function renderNavbar() {
  const el = document.getElementById('navUserMenu');
  if (!el) return;

  const user = Auth.getUser();

  if (!user) {
    el.innerHTML = `
      <a href="/login.html" class="btn btn-outline btn-sm">Log in</a>
      <a href="/register.html" class="btn btn-primary btn-sm">Sign up</a>
    `;
    return;
  }

  const dashboardHref = user.role === 'member' ? '/dashboard.html' : '/owner-dashboard.html';

  el.innerHTML = `
    <span class="role-badge">${user.role}</span>
    <a href="${dashboardHref}">Dashboard</a>
    <button class="btn btn-outline btn-sm" id="logoutBtn">Log out</button>
  `;

  document.getElementById('logoutBtn').addEventListener('click', () => Auth.logout());
}

document.addEventListener('DOMContentLoaded', renderNavbar);
