document.addEventListener('DOMContentLoaded', async () => {
  const path = window.location.pathname;
  
  if (path.includes('owner-dashboard')) {
    try {
      const data = await API.request('/occupancy/dashboard');
      document.getElementById('activeBookings').innerText = data.activeBookings;
      document.getElementById('totalRevenue').innerText = '$' + data.totalRevenue;
      document.getElementById('totalSpaces').innerText = data.totalWorkspaces;

      const ctx = document.getElementById('occupancyChart');
      if (ctx) {
        new Chart(ctx, {
          type: 'bar',
          data: {
            labels: ['Workspaces', 'Rooms', 'Active Bookings'],
            datasets: [{
              label: 'Dashboard Metrics',
              data: [data.totalWorkspaces, data.totalRooms, data.activeBookings],
              backgroundColor: ['rgba(0,0,0,0.8)', 'rgba(100,100,100,0.8)', 'rgba(59, 130, 246, 0.8)'],
              borderRadius: 5
            }]
          },
          options: {
            scales: {
              y: { beginAtZero: true }
            }
          }
        });
      }

    } catch (err) {
      console.error(err);
    }
  }
  
  if (path.includes('manage-spaces')) {
    const list = document.getElementById('spacesList');
    
    const loadSpaces = async () => {
      try {
        const workspaces = await API.request('/workspaces/owner');
        if (workspaces.length === 0) {
          list.innerHTML = '<p class="text-gray-500">You have not added any spaces yet.</p>';
        } else {
          list.innerHTML = workspaces.map(w => 
            '<div class="bg-white border p-6 rounded-2xl shadow-sm">' +
               '<div class="flex justify-between items-start mb-4">' +
                 '<div>' +
                   '<h3 class="font-bold text-2xl">' + w.name + '</h3>' +
                   '<p class="text-gray-500">' + w.location + '</p>' +
                 '</div>' +
                 '<div class="flex gap-2">' +
                   '<button onclick="openRoomModal(\'' + w._id + '\')" class="px-3 py-1 bg-gray-100 rounded text-sm font-medium hover:bg-gray-200">+ Add Room</button>' +
                   '<button onclick="deleteWorkspace(\'' + w._id + '\')" class="px-3 py-1 bg-red-50 text-red-600 rounded text-sm font-medium hover:bg-red-100">Delete</button>' +
                 '</div>' +
               '</div>' +
               '<p class="text-sm text-gray-700 mb-2">' + (w.description || 'No description') + '</p>' +
               '<div class="flex flex-wrap gap-1">' + w.amenities.map(a => '<span class="text-xs border px-2 py-1 rounded bg-gray-50">' + a + '</span>').join('') + '</div>' +
            '</div>'
          ).join('');
        }
      } catch (err) {
        list.innerHTML = '<p class="text-red-500">Failed to load spaces.</p>';
      }
    };

    loadSpaces();

    const wsForm = document.getElementById('workspaceForm');
    if (wsForm) {
      wsForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = {
          name: document.getElementById('wsName').value,
          location: document.getElementById('wsLocation').value,
          description: document.getElementById('wsDesc').value,
          amenities: document.getElementById('wsAmenities').value.split(',').map(s => s.trim()).filter(Boolean)
        };
        try {
          await API.request('/workspaces', { method: 'POST', body: JSON.stringify(body) });
          document.getElementById('workspaceModal').classList.add('hidden');
          wsForm.reset();
          loadSpaces();
          UI.toast('Workspace saved successfully!', 'success');
        } catch (err) { UI.toast(err.message, 'error'); }
      });
    }

    const roomForm = document.getElementById('roomForm');
    if (roomForm) {
      roomForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const body = {
          workspaceId: document.getElementById('roomWorkspaceId').value,
          name: document.getElementById('roomName').value,
          type: document.getElementById('roomType').value,
          capacity: Number(document.getElementById('roomCapacity').value),
          pricePerHour: Number(document.getElementById('roomPrice').value)
        };
        try {
          await API.request('/rooms', { method: 'POST', body: JSON.stringify(body) });
          document.getElementById('roomModal').classList.add('hidden');
          roomForm.reset();
          UI.toast('Room added successfully', 'success');
        } catch (err) { UI.toast(err.message, 'error'); }
      });
    }
  }
});

window.deleteWorkspace = async (id) => {
  UI.confirm("Delete this workspace and all its rooms?", async () => {
    try {
      await API.request('/workspaces/' + id, { method: 'DELETE' });
      location.reload();
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  });
};

window.openRoomModal = (workspaceId) => {
  document.getElementById('roomWorkspaceId').value = workspaceId;
  document.getElementById('roomModal').classList.remove('hidden');
};
