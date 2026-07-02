let currentPage = 1;
let currentSearch = '';

async function loadWorkspaces(page = 1) {
  const grid = document.getElementById('workspaceGrid');
  grid.innerHTML = '<div class="loading">Loading workspaces…</div>';

  try {
    const query = new URLSearchParams({ page, limit: 9 });
    if (currentSearch) query.set('search', currentSearch);

    const res = await api.get(`/workspaces?${query.toString()}`, { auth: false });
    renderWorkspaces(res.data);
    renderPagination(res.pagination);
  } catch (err) {
    grid.innerHTML = `<div class="empty-state"><h3>Couldn't load workspaces</h3><p>${err.message}</p></div>`;
  }
}

function renderWorkspaces(workspaces) {
  const grid = document.getElementById('workspaceGrid');

  if (!workspaces.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <h3>No workspaces found</h3>
        <p>Try a different search term.</p>
      </div>`;
    return;
  }

  grid.innerHTML = workspaces
    .map(
      (w) => `
      <a class="card" href="/workspace-detail.html?id=${w._id}">
        <div class="card-image">
          <img src="${workspaceImage(w._id)}" alt="${escapeHtml(w.name)}" loading="lazy" />
        </div>
        <div class="card-body">
          <h3>${escapeHtml(w.name)}</h3>
          <div class="location">${escapeHtml(w.location)}</div>
          <div class="tag-list">
            ${(w.amenities || [])
              .slice(0, 3)
              .map((a) => `<span class="tag">${escapeHtml(a)}</span>`)
              .join('')}
          </div>
        </div>
      </a>`
    )
    .join('');
}

function renderPagination(pagination) {
  const el = document.getElementById('pagination');
  if (!pagination || pagination.pages <= 1) {
    el.innerHTML = '';
    return;
  }

  el.innerHTML = `
    <button class="btn btn-outline btn-sm" id="prevPage" ${pagination.page <= 1 ? 'disabled' : ''}>Previous</button>
    <span>Page ${pagination.page} of ${pagination.pages}</span>
    <button class="btn btn-outline btn-sm" id="nextPage" ${pagination.page >= pagination.pages ? 'disabled' : ''}>Next</button>
  `;

  document.getElementById('prevPage')?.addEventListener('click', () => {
    currentPage = Math.max(1, pagination.page - 1);
    loadWorkspaces(currentPage);
  });
  document.getElementById('nextPage')?.addEventListener('click', () => {
    currentPage = pagination.page + 1;
    loadWorkspaces(currentPage);
  });
}

function escapeHtml(str = '') {
  return str.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

document.getElementById('searchForm').addEventListener('submit', (e) => {
  e.preventDefault();
  currentSearch = document.getElementById('searchInput').value.trim();
  currentPage = 1;
  loadWorkspaces(1);
});

loadWorkspaces();
