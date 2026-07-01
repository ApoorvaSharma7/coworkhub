if (!Auth.requireRole(['member', 'owner', 'admin'])) {
  // requireRole already redirects if not logged in / wrong role
}

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// --- Panel switching ---
document.querySelectorAll('.sidebar-nav button').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.sidebar-nav button').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.dashboard-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(`panel-${btn.dataset.panel}`).classList.add('active');
  });
});

// --- Bookings ---
async function loadBookings(page = 1) {
  const body = document.getElementById('bookingsBody');
  try {
    const res = await api.get(`/bookings/mine?page=${page}&limit=8`);
    if (!res.data.length) {
      body.innerHTML = `<tr><td colspan="7" class="empty-state">No bookings yet. <a href="/index.html">Browse workspaces</a>.</td></tr>`;
      document.getElementById('bookingsPagination').innerHTML = '';
      return;
    }

    body.innerHTML = res.data
      .map(
        (b) => `
        <tr>
          <td>${escapeHtml(b.workspace?.name || '—')}</td>
          <td>${escapeHtml(b.room?.name || '—')}</td>
          <td>${b.date}</td>
          <td>${b.startTime}–${b.endTime}</td>
          <td>$${b.totalPrice.toFixed(2)}</td>
          <td><span class="status-pill status-${b.status}">${b.status}</span></td>
          <td>${
            b.status === 'confirmed'
              ? `<button class="btn btn-danger btn-sm" data-cancel="${b._id}">Cancel</button>`
              : ''
          }</td>
        </tr>`
      )
      .join('');

    body.querySelectorAll('[data-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => cancelBooking(btn.dataset.cancel));
    });

    renderTablePagination('bookingsPagination', res.pagination, loadBookings);
  } catch (err) {
    body.innerHTML = `<tr><td colspan="7" class="empty-state">${err.message}</td></tr>`;
  }
}

async function cancelBooking(id) {
  if (!confirm('Cancel this booking?')) return;
  try {
    await api.patch(`/bookings/${id}/cancel`);
    toast('Booking cancelled');
    loadBookings();
  } catch (err) {
    toast(err.message, 'error');
  }
}

function renderTablePagination(elId, pagination, loader) {
  const el = document.getElementById(elId);
  if (!pagination || pagination.pages <= 1) {
    el.innerHTML = '';
    return;
  }
  el.innerHTML = `
    <button class="btn btn-outline btn-sm" ${pagination.page <= 1 ? 'disabled' : ''} id="${elId}Prev">Previous</button>
    <span>Page ${pagination.page} of ${pagination.pages}</span>
    <button class="btn btn-outline btn-sm" ${pagination.page >= pagination.pages ? 'disabled' : ''} id="${elId}Next">Next</button>
  `;
  document.getElementById(`${elId}Prev`)?.addEventListener('click', () => loader(pagination.page - 1));
  document.getElementById(`${elId}Next`)?.addEventListener('click', () => loader(pagination.page + 1));
}

// --- Memberships ---
async function loadPlans() {
  const el = document.getElementById('plansGrid');
  try {
    const plans = await api.get('/memberships/plans', { auth: false });
    if (!plans.length) {
      el.innerHTML = '<div class="empty-state">No plans available yet.</div>';
      return;
    }
    el.innerHTML = plans
      .map(
        (p) => `
        <div class="card">
          <div class="card-body">
            <h3>${escapeHtml(p.name)}</h3>
            <p style="color: var(--color-text-secondary); font-size: 14px; margin: 4px 0 12px;">${escapeHtml(
              p.description || ''
            )}</p>
            <div style="font-size: 22px; font-weight: 600; margin-bottom: 10px;">$${p.price}<span style="font-size:13px; color: var(--color-text-secondary); font-weight: 400;"> / ${p.durationInDays}d</span></div>
            <div class="tag-list">${(p.perks || []).map((perk) => `<span class="tag">${escapeHtml(perk)}</span>`).join('')}</div>
            <button class="btn btn-primary btn-block" data-subscribe="${p._id}">Subscribe</button>
          </div>
        </div>`
      )
      .join('');

    el.querySelectorAll('[data-subscribe]').forEach((btn) => {
      btn.addEventListener('click', () => subscribe(btn.dataset.subscribe));
    });
  } catch (err) {
    el.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

async function subscribe(planId) {
  try {
    await api.post('/memberships/subscribe', { planId });
    toast('Subscribed successfully!');
    loadMemberships();
  } catch (err) {
    toast(err.message, 'error');
  }
}

async function loadMemberships() {
  const body = document.getElementById('membershipsBody');
  try {
    const memberships = await api.get('/memberships/mine');
    if (!memberships.length) {
      body.innerHTML = '<tr><td colspan="5" class="empty-state">No memberships yet.</td></tr>';
      return;
    }
    body.innerHTML = memberships
      .map(
        (m) => `
        <tr>
          <td>${escapeHtml(m.plan?.name || '—')}</td>
          <td>${new Date(m.startDate).toLocaleDateString()}</td>
          <td>${new Date(m.endDate).toLocaleDateString()}</td>
          <td><span class="status-pill status-${m.status}">${m.status}</span></td>
          <td>${
            m.status === 'active'
              ? `<button class="btn btn-danger btn-sm" data-cancel-membership="${m._id}">Cancel</button>`
              : ''
          }</td>
        </tr>`
      )
      .join('');

    body.querySelectorAll('[data-cancel-membership]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        try {
          await api.patch(`/memberships/${btn.dataset.cancelMembership}/cancel`);
          toast('Membership cancelled');
          loadMemberships();
        } catch (err) {
          toast(err.message, 'error');
        }
      });
    });
  } catch (err) {
    body.innerHTML = `<tr><td colspan="5" class="empty-state">${err.message}</td></tr>`;
  }
}

// --- AI Assistant ---
document.getElementById('aiSubmit').addEventListener('click', async () => {
  const query = document.getElementById('aiQuery').value.trim();
  const responseEl = document.getElementById('aiResponse');
  if (!query) {
    toast('Describe what you are looking for first', 'error');
    return;
  }

  const btn = document.getElementById('aiSubmit');
  btn.disabled = true;
  btn.textContent = 'Thinking…';
  responseEl.textContent = '';

  try {
    const res = await api.post('/ai/recommend', { query });
    responseEl.textContent = res.summary || JSON.stringify(res.recommendations, null, 2);
  } catch (err) {
    toast(err.message, 'error');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Ask assistant';
  }
});

// --- Profile ---
async function loadProfile() {
  const box = document.getElementById('profileBox');
  try {
    const me = await api.get('/auth/me');
    box.innerHTML = `
      <p><strong>Name:</strong> ${escapeHtml(me.name)}</p>
      <p><strong>Email:</strong> ${escapeHtml(me.email)}</p>
      <p><strong>Role:</strong> ${escapeHtml(me.role)}</p>
      <p><strong>Member since:</strong> ${new Date(me.createdAt).toLocaleDateString()}</p>
    `;
  } catch (err) {
    box.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

loadBookings();
loadPlans();
loadMemberships();
loadProfile();
