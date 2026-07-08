document.addEventListener('DOMContentLoaded', () => {
  const loginForm = document.getElementById('loginForm');
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      try {
        const res = await API.request('/auth/login', {
          method: 'POST',
          body: JSON.stringify({ email, password })
        });
        State.setToken(res.token);
        State.setUser({ _id: res._id, name: res.name, email: res.email, role: res.role });
        window.location.href = res.role === 'owner' ? '/owner-dashboard' : '/explore';
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });
  }

  const registerForm = document.getElementById('registerForm');
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('name').value;
      const email = document.getElementById('email').value;
      const password = document.getElementById('password').value;
      const role = document.getElementById('role').value;
      try {
        const res = await API.request('/auth/register', {
          method: 'POST',
          body: JSON.stringify({ name, email, password, role })
        });
        State.setToken(res.token);
        State.setUser({ _id: res._id, name: res.name, email: res.email, role: res.role });
        window.location.href = res.role === 'owner' ? '/owner-dashboard' : '/explore';
      } catch (err) {
        UI.toast(err.message, 'error');
      }
    });
  }
});
