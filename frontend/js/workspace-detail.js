const params = new URLSearchParams(window.location.search);
const workspaceId = params.get('id');
let selectedRoom = null;

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

async function loadWorkspace() {
  if (!workspaceId) {
    document.getElementById('workspaceHeader').innerHTML =
      '<div class="empty-state"><h3>No workspace specified</h3></div>';
    return;
  }

  try {
    const { workspace, rooms } = await api.get(`/workspaces/${workspaceId}`, { auth: false });
    renderHeader(workspace);
    renderRooms(rooms);
    document.getElementById('detailLayout').style.display = 'grid';

    // Default booking date = today
    document.getElementById('bookingDate').value = new Date().toISOString().slice(0, 10);
  } catch (err) {
    document.getElementById('workspaceHeader').innerHTML = `<div class="empty-state"><h3>${err.message}</h3></div>`;
  }
}

function renderHeader(workspace) {
  const coverEl = document.getElementById('detailCover');
  const coverImg = document.getElementById('detailCoverImg');
  coverImg.src = workspaceImage(workspace._id, 1200, 500);
  coverImg.alt = workspace.name;
  coverEl.style.display = 'block';

  document.getElementById('workspaceHeader').innerHTML = `
    <h1 style="font-size: 32px; margin-bottom: 4px;">${escapeHtml(workspace.name)}</h1>
    <p style="color: var(--color-text-secondary); margin-bottom: 12px;">${escapeHtml(workspace.location)}</p>
    <p style="max-width: 640px;">${escapeHtml(workspace.description || '')}</p>
    <div class="tag-list">
      ${(workspace.amenities || []).map((a) => `<span class="tag">${escapeHtml(a)}</span>`).join('')}
    </div>
  `;
}

function renderRooms(rooms) {
  const el = document.getElementById('roomList');
  if (!rooms.length) {
    el.innerHTML = '<div class="empty-state"><h3>No desks or rooms listed yet</h3></div>';
    return;
  }

  el.innerHTML = rooms
    .map(
      (r) => `
      <div class="room-row" data-id="${r._id}" data-price="${r.pricePerHour}">
        <div>
          <div class="room-name">${escapeHtml(r.name)}</div>
          <div class="room-meta">${r.type === 'desk' ? 'Desk' : 'Meeting room'} · seats ${r.capacity}</div>
        </div>
        <div class="room-meta">$${r.pricePerHour}/hr</div>
      </div>`
    )
    .join('');

  el.querySelectorAll('.room-row').forEach((row) => {
    row.addEventListener('click', () => {
      el.querySelectorAll('.room-row').forEach((r) => r.classList.remove('selected'));
      row.classList.add('selected');
      selectedRoom = { id: row.dataset.id, price: parseFloat(row.dataset.price) };
      document.getElementById('bookBtn').disabled = false;
      document.getElementById('bookBtn').textContent = 'Book now';
      updatePriceEstimate();
    });
  });
}

function updatePriceEstimate() {
  const startTime = document.getElementById('startTime').value;
  const endTime = document.getElementById('endTime').value;
  const priceLine = document.getElementById('priceLine');

  if (!selectedRoom || !startTime || !endTime) {
    priceLine.style.display = 'none';
    return;
  }

  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  const hours = (eh * 60 + em - (sh * 60 + sm)) / 60;

  if (hours <= 0) {
    priceLine.style.display = 'none';
    return;
  }

  priceLine.style.display = 'flex';
  document.getElementById('priceValue').textContent = `$${(hours * selectedRoom.price).toFixed(2)}`;
}

document.getElementById('startTime').addEventListener('change', updatePriceEstimate);
document.getElementById('endTime').addEventListener('change', updatePriceEstimate);

document.getElementById('bookBtn').addEventListener('click', async () => {
  if (!Auth.requireLogin()) return;
  if (!selectedRoom) return;

  const date = document.getElementById('bookingDate').value;
  const startTime = document.getElementById('startTime').value;
  const endTime = document.getElementById('endTime').value;

  if (!date || !startTime || !endTime) {
    toast('Please choose a date, start time, and end time', 'error');
    return;
  }

  const btn = document.getElementById('bookBtn');
  btn.disabled = true;
  btn.textContent = 'Booking…';

  try {
    await api.post('/bookings', { roomId: selectedRoom.id, date, startTime, endTime });
    toast('Booking confirmed!');
    setTimeout(() => (window.location.href = '/dashboard.html'), 800);
  } catch (err) {
    toast(err.message, 'error');
    btn.disabled = false;
    btn.textContent = 'Book now';
  }
});

loadWorkspace();
