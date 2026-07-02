if (!Auth.requireRole(['owner', 'admin'])) {
  // redirected already if unauthorized
}

const currentUser = Auth.getUser();
let myWorkspaces = [];

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

if (currentUser && currentUser.role === 'admin') {
  document.getElementById('plansNavBtn').classList.remove('hidden');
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

/* ==========================================================================
   Workspaces
   ========================================================================== */
async function loadMyWorkspaces() {
  const grid = document.getElementById('workspaceOwnerGrid');
  try {
    myWorkspaces = await api.get('/workspaces/mine/list');
    populateWorkspaceSelects();

    if (!myWorkspaces.length) {
      grid.innerHTML = `<div class="empty-state"><h3>No workspaces yet</h3><p>Add your first coworking space to get started.</p></div>`;
      return;
    }

    grid.innerHTML = myWorkspaces
      .map(
        (w) => `
        <div class="card" style="cursor: default;">
          <div class="card-image">
            <img src="${workspaceImage(w._id)}" alt="${escapeHtml(w.name)}" loading="lazy" />
          </div>
          <div class="card-body">
            <h3>${escapeHtml(w.name)}</h3>
            <div class="location">${escapeHtml(w.location)}</div>
            <div class="tag-list">${(w.amenities || []).map((a) => `<span class="tag">${escapeHtml(a)}</span>`).join('')}</div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button class="btn btn-outline btn-sm" data-edit-workspace="${w._id}">Edit</button>
              <button class="btn btn-outline btn-sm" data-manage-rooms="${w._id}">Manage rooms</button>
              <button class="btn btn-danger btn-sm" data-delete-workspace="${w._id}">Delete</button>
            </div>
            <div class="room-list" id="rooms-${w._id}" style="margin-top: 14px; display: none;"></div>
          </div>
        </div>`
      )
      .join('');

    grid.querySelectorAll('[data-edit-workspace]').forEach((btn) =>
      btn.addEventListener('click', () => openWorkspaceModal(btn.dataset.editWorkspace))
    );
    grid.querySelectorAll('[data-delete-workspace]').forEach((btn) =>
      btn.addEventListener('click', () => deleteWorkspace(btn.dataset.deleteWorkspace))
    );
    grid.querySelectorAll('[data-manage-rooms]').forEach((btn) =>
      btn.addEventListener('click', () => toggleRooms(btn.dataset.manageRooms))
    );
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

function populateWorkspaceSelects() {
  const options = myWorkspaces.map((w) => `<option value="${w._id}">${escapeHtml(w.name)}</option>`).join('');
  const bookingSelect = document.getElementById('bookingWorkspaceSelect');
  const occupancySelect = document.getElementById('occupancyWorkspaceSelect');

  bookingSelect.innerHTML = options || '<option value="">No workspaces</option>';
  occupancySelect.innerHTML = options || '<option value="">No workspaces</option>';

  if (myWorkspaces.length) {
    loadOwnerBookings(1);
    loadOccupancy();
  }
}

document.getElementById('bookingWorkspaceSelect').addEventListener('change', () => loadOwnerBookings(1));
document.getElementById('occupancyWorkspaceSelect').addEventListener('change', () => loadOccupancy());

// --- Workspace modal (add/edit) ---
const workspaceModal = document.getElementById('workspaceModal');

document.getElementById('addWorkspaceBtn').addEventListener('click', () => openWorkspaceModal());
document.getElementById('closeWorkspaceModal').addEventListener('click', () => workspaceModal.classList.add('hidden'));

function openWorkspaceModal(id) {
  const workspace = id ? myWorkspaces.find((w) => w._id === id) : null;
  document.getElementById('workspaceModalTitle').textContent = workspace ? 'Edit Workspace' : 'Add Workspace';
  document.getElementById('workspaceIdInput').value = id || '';
  document.getElementById('wName').value = workspace?.name || '';
  document.getElementById('wLocation').value = workspace?.location || '';
  document.getElementById('wDescription').value = workspace?.description || '';
  document.getElementById('wAmenities').value = (workspace?.amenities || []).join(', ');
  workspaceModal.classList.remove('hidden');
}

document.getElementById('workspaceForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = document.getElementById('workspaceIdInput').value;
  const payload = {
    name: document.getElementById('wName').value.trim(),
    location: document.getElementById('wLocation').value.trim(),
    description: document.getElementById('wDescription').value.trim(),
    amenities: document
      .getElementById('wAmenities')
      .value.split(',')
      .map((a) => a.trim())
      .filter(Boolean),
  };

  try {
    if (id) {
      await api.put(`/workspaces/${id}`, payload);
      toast('Workspace updated');
    } else {
      await api.post('/workspaces', payload);
      toast('Workspace created');
    }
    workspaceModal.classList.add('hidden');
    loadMyWorkspaces();
  } catch (err) {
    toast(err.message, 'error');
  }
});

async function deleteWorkspace(id) {
  if (!confirm('Delete this workspace and all its rooms? This cannot be undone.')) return;
  try {
    await api.delete(`/workspaces/${id}`);
    toast('Workspace deleted');
    loadMyWorkspaces();
  } catch (err) {
    toast(err.message, 'error');
  }
}

/* ==========================================================================
   Rooms
   ========================================================================== */
async function toggleRooms(workspaceId) {
  const container = document.getElementById(`rooms-${workspaceId}`);
  const isOpen = container.style.display === 'block';
  container.style.display = isOpen ? 'none' : 'block';
  if (isOpen) return;

  container.innerHTML = '<div class="loading">Loading rooms…</div>';
  try {
    const rooms = await api.get(`/workspaces/${workspaceId}/rooms`, { auth: false });
    container.innerHTML =
      rooms
        .map(
          (r) => `
        <div class="room-row" style="cursor: default;">
          <div>
            <div class="room-name">${escapeHtml(r.name)}</div>
            <div class="room-meta">${r.type === 'desk' ? 'Desk' : 'Meeting room'} · seats ${r.capacity} · $${r.pricePerHour}/hr</div>
          </div>
          <button class="btn btn-danger btn-sm" data-delete-room="${r._id}">Remove</button>
        </div>`
        )
        .join('') + `<button class="btn btn-outline btn-sm btn-block" data-add-room="${workspaceId}" style="margin-top: 10px;">+ Add desk/room</button>`;

    container.querySelectorAll('[data-delete-room]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        if (!confirm('Remove this desk/room?')) return;
        try {
          await api.delete(`/rooms/${btn.dataset.deleteRoom}`);
          toast('Room removed');
          container.style.display = 'none';
          toggleRooms(workspaceId);
        } catch (err) {
          toast(err.message, 'error');
        }
      })
    );
    container.querySelector('[data-add-room]').addEventListener('click', () => openRoomModal(workspaceId));
  } catch (err) {
    container.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

const roomModal = document.getElementById('roomModal');
document.getElementById('closeRoomModal').addEventListener('click', () => roomModal.classList.add('hidden'));

function openRoomModal(workspaceId) {
  document.getElementById('roomForm').reset();
  document.getElementById('roomWorkspaceIdInput').value = workspaceId;
  roomModal.classList.remove('hidden');
}

document.getElementById('roomForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const workspaceId = document.getElementById('roomWorkspaceIdInput').value;
  const payload = {
    name: document.getElementById('rName').value.trim(),
    type: document.getElementById('rType').value,
    capacity: parseInt(document.getElementById('rCapacity').value, 10),
    pricePerHour: parseFloat(document.getElementById('rPrice').value),
  };

  try {
    await api.post(`/workspaces/${workspaceId}/rooms`, payload);
    toast('Room added');
    roomModal.classList.add('hidden');
    const container = document.getElementById(`rooms-${workspaceId}`);
    container.style.display = 'none';
    toggleRooms(workspaceId);
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* ==========================================================================
   Bookings (per workspace)
   ========================================================================== */
async function loadOwnerBookings(page = 1) {
  const workspaceId = document.getElementById('bookingWorkspaceSelect').value;
  const body = document.getElementById('ownerBookingsBody');
  if (!workspaceId) {
    body.innerHTML = '<tr><td colspan="7" class="empty-state">No workspaces yet.</td></tr>';
    return;
  }

  body.innerHTML = '<tr><td colspan="7" class="loading">Loading bookings…</td></tr>';
  try {
    const res = await api.get(`/bookings/workspace/${workspaceId}?page=${page}&limit=8`);
    if (!res.data.length) {
      body.innerHTML = '<tr><td colspan="7" class="empty-state">No bookings for this workspace yet.</td></tr>';
      document.getElementById('ownerBookingsPagination').innerHTML = '';
      return;
    }

    body.innerHTML = res.data
      .map(
        (b) => `
        <tr>
          <td>${escapeHtml(b.user?.name || '—')}</td>
          <td>${escapeHtml(b.room?.name || '—')}</td>
          <td>${b.date}</td>
          <td>${b.startTime}–${b.endTime}</td>
          <td>$${b.totalPrice.toFixed(2)}</td>
          <td><span class="status-pill status-${b.status}">${b.status}</span></td>
          <td>${
            b.status === 'confirmed'
              ? `<button class="btn btn-danger btn-sm" data-cancel-booking="${b._id}">Cancel</button>`
              : ''
          }</td>
        </tr>`
      )
      .join('');

    body.querySelectorAll('[data-cancel-booking]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        if (!confirm('Cancel this booking?')) return;
        try {
          await api.patch(`/bookings/${btn.dataset.cancelBooking}/cancel`);
          toast('Booking cancelled');
          loadOwnerBookings(page);
        } catch (err) {
          toast(err.message, 'error');
        }
      })
    );

    const el = document.getElementById('ownerBookingsPagination');
    if (res.pagination.pages > 1) {
      el.innerHTML = `
        <button class="btn btn-outline btn-sm" id="ownerBookingsPrev" ${res.pagination.page <= 1 ? 'disabled' : ''}>Previous</button>
        <span>Page ${res.pagination.page} of ${res.pagination.pages}</span>
        <button class="btn btn-outline btn-sm" id="ownerBookingsNext" ${res.pagination.page >= res.pagination.pages ? 'disabled' : ''}>Next</button>
      `;
      document.getElementById('ownerBookingsPrev')?.addEventListener('click', () => loadOwnerBookings(res.pagination.page - 1));
      document.getElementById('ownerBookingsNext')?.addEventListener('click', () => loadOwnerBookings(res.pagination.page + 1));
    } else {
      el.innerHTML = '';
    }
  } catch (err) {
    body.innerHTML = `<tr><td colspan="7" class="empty-state">${err.message}</td></tr>`;
  }
}

/* ==========================================================================
   Occupancy
   ========================================================================== */
async function loadOccupancy() {
  const workspaceId = document.getElementById('occupancyWorkspaceSelect').value;
  const el = document.getElementById('occupancyContent');
  if (!workspaceId) {
    el.innerHTML = '<div class="empty-state">No workspaces yet.</div>';
    return;
  }

  el.innerHTML = '<div class="loading">Loading occupancy…</div>';
  try {
    const data = await api.get(`/occupancy/${workspaceId}`);
    el.innerHTML = `
      <div class="stats-grid">
        <div class="stat-card"><div class="stat-value">${data.totalRooms}</div><div class="stat-label">Total desks/rooms</div></div>
        <div class="stat-card"><div class="stat-value">${data.todaysBookings}</div><div class="stat-label">Booked today</div></div>
        <div class="stat-card"><div class="stat-value">${data.occupancyRatePercent}%</div><div class="stat-label">Today's occupancy</div></div>
        <div class="stat-card"><div class="stat-value">${data.totalBookingsAllTime}</div><div class="stat-label">All-time bookings</div></div>
        <div class="stat-card"><div class="stat-value">$${data.totalRevenue.toFixed(2)}</div><div class="stat-label">Total revenue</div></div>
      </div>
      <h3 style="font-size: 15px; margin-bottom: 12px;">Most booked rooms</h3>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Room</th><th>Type</th><th>Bookings</th></tr></thead>
          <tbody>
            ${
              data.mostBookedRooms.length
                ? data.mostBookedRooms
                    .map(
                      (r) =>
                        `<tr><td>${escapeHtml(r.roomName)}</td><td>${r.roomType}</td><td>${r.bookingCount}</td></tr>`
                    )
                    .join('')
                : '<tr><td colspan="3" class="empty-state">No bookings yet.</td></tr>'
            }
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    el.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

/* ==========================================================================
   Membership plans (admin only)
   ========================================================================== */
async function loadAdminPlans() {
  const grid = document.getElementById('adminPlansGrid');
  try {
    const plans = await api.get('/memberships/plans', { auth: false });
    if (!plans.length) {
      grid.innerHTML = '<div class="empty-state">No plans yet.</div>';
      return;
    }
    grid.innerHTML = plans
      .map(
        (p) => `
        <div class="card" style="cursor: default;">
          <div class="card-body">
            <h3>${escapeHtml(p.name)}</h3>
            <p style="color: var(--color-text-secondary); font-size: 14px; margin: 4px 0 12px;">${escapeHtml(p.description || '')}</p>
            <div style="font-size: 20px; font-weight: 600; margin-bottom: 10px;">$${p.price} / ${p.durationInDays}d</div>
            <button class="btn btn-danger btn-sm btn-block" data-delete-plan="${p._id}">Delete</button>
          </div>
        </div>`
      )
      .join('');

    grid.querySelectorAll('[data-delete-plan]').forEach((btn) =>
      btn.addEventListener('click', async () => {
        if (!confirm('Delete this plan?')) return;
        try {
          await api.delete(`/memberships/plans/${btn.dataset.deletePlan}`);
          toast('Plan deleted');
          loadAdminPlans();
        } catch (err) {
          toast(err.message, 'error');
        }
      })
    );
  } catch (err) {
    grid.innerHTML = `<div class="empty-state">${err.message}</div>`;
  }
}

const planModal = document.getElementById('planModal');
document.getElementById('addPlanBtn')?.addEventListener('click', () => {
  document.getElementById('planForm').reset();
  planModal.classList.remove('hidden');
});
document.getElementById('closePlanModal').addEventListener('click', () => planModal.classList.add('hidden'));

document.getElementById('planForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    name: document.getElementById('pName').value.trim(),
    description: document.getElementById('pDescription').value.trim(),
    price: parseFloat(document.getElementById('pPrice').value),
    durationInDays: parseInt(document.getElementById('pDuration').value, 10),
    perks: document
      .getElementById('pPerks')
      .value.split(',')
      .map((p) => p.trim())
      .filter(Boolean),
  };

  try {
    await api.post('/memberships/plans', payload);
    toast('Plan created');
    planModal.classList.add('hidden');
    loadAdminPlans();
  } catch (err) {
    toast(err.message, 'error');
  }
});

/* ==========================================================================
   Profile
   ========================================================================== */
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

if (currentUser && currentUser.role === 'admin') {
  loadAdminPlans();
}

loadMyWorkspaces();
loadProfile();
