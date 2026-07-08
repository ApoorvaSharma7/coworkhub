document.addEventListener('DOMContentLoaded', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  const id = urlParams.get('id');
  const detailDiv = document.getElementById('workspaceDetail');
  if (!id || !detailDiv) return;

  const socket = typeof io !== 'undefined' ? io(CONFIG.API_URL.replace('/api/v1', '')) : null;
  if (socket) {
    socket.on('booking_created', (booking) => {
      const roomCard = document.getElementById('room-' + booking.roomId);
      if (roomCard) {
        roomCard.classList.add('bg-red-50', 'border-red-200');
        const btn = roomCard.querySelector('button');
        if (btn) {
          btn.innerText = 'Slot Booked!';
          btn.classList.add('bg-red-500', 'hover:bg-red-600');
          setTimeout(() => {
            btn.innerText = 'Book Now';
            btn.classList.remove('bg-red-500', 'hover:bg-red-600');
            roomCard.classList.remove('bg-red-50', 'border-red-200');
          }, 3000);
        }
      }
    });
  }

  try {
    const { workspace, rooms } = await API.request('/workspaces/' + id);
    
    const heroImage = workspace.images && workspace.images.length > 0 
      ? workspace.images[0] 
      : 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=1200';

    detailDiv.innerHTML = '<div class="mb-12">' +
        '<h1 class="text-5xl font-extrabold mb-4">' + workspace.name + '</h1>' +
        '<p class="text-xl text-gray-500 mb-8 flex items-center gap-2">' +
          '<svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>' +
          workspace.location +
        '</p>' +
        '<div class="h-96 w-full mb-10 relative overflow-hidden rounded-3xl shadow-xl">' +
          '<img src="' + heroImage + '" alt="' + workspace.name + '" class="w-full h-full object-cover">' +
        '</div>' +
        '<div class="grid grid-cols-1 md:grid-cols-3 gap-12">' +
          '<div class="md:col-span-2">' +
            '<h2 class="text-3xl font-bold mb-4">About this space</h2>' +
            '<p class="text-gray-700 leading-relaxed text-lg">' + (workspace.description || 'No description provided.') + '</p>' +
          '</div>' +
          '<div>' +
            '<h2 class="text-2xl font-bold mb-4">Amenities</h2>' +
            '<ul class="space-y-3">' +
              workspace.amenities.map(a => '<li class="flex items-center gap-3 text-gray-700">' +
                  '<div class="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-black">✓</div>' +
                  a +
                '</li>').join('') +
            '</ul>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="mt-16 border-t pt-16">' +
        '<h2 class="text-4xl font-extrabold mb-10">Available Spaces</h2>' +
        '<div class="grid grid-cols-1 md:grid-cols-2 gap-8">' +
          (rooms.length === 0 ? '<p class="text-gray-500">No bookable rooms available.</p>' : rooms.map(r => '<div id="room-' + r._id + '" class="bg-white border rounded-2xl p-8 shadow-sm flex flex-col sm:flex-row justify-between items-start sm:items-center transition-colors duration-300">' +
              '<div class="mb-4 sm:mb-0">' +
                '<h3 class="text-2xl font-bold mb-1">' + r.name + '</h3>' +
                '<div class="flex items-center gap-4 text-gray-500 text-sm mb-3">' +
                  '<span class="capitalize bg-gray-100 px-3 py-1 rounded-full">' + r.type.replace('_', ' ') + '</span>' +
                  '<span>Capacity: ' + r.capacity + '</span>' +
                '</div>' +
                '<p class="font-extrabold text-2xl">$' + r.pricePerHour + '<span class="text-sm font-normal text-gray-500"> / hour</span></p>' +
              '</div>' +
              '<button onclick="bookRoom(\'' + r._id + '\')" class="btn-primary text-white px-8 py-3 rounded-xl font-bold shadow-md hover:shadow-lg transition-all w-full sm:w-auto">' +
                'Book Now' +
              '</button>' +
            '</div>').join('')) +
        '</div>' +
      '</div>';

    gsap.from("#workspaceDetail", { opacity: 0, y: 30, duration: 0.8 });

  } catch (err) {
    detailDiv.innerHTML = '<p class="text-red-500 p-8 text-center bg-red-50 rounded-xl">Failed to load workspace details.</p>';
  }
});

window.bookRoom = async (roomId) => {
  if (!State.getUser()) {
    window.location.href = '/login';
    return;
  }
  
  const fieldsHTML = '<div>' +
      '<label class="block text-sm font-medium mb-1">Start Time</label>' +
      '<input type="datetime-local" name="startTime" required class="w-full border rounded-lg p-2 focus:ring-black focus:border-black">' +
    '</div>' +
    '<div>' +
      '<label class="block text-sm font-medium mb-1">End Time</label>' +
      '<input type="datetime-local" name="endTime" required class="w-full border rounded-lg p-2 focus:ring-black focus:border-black">' +
    '</div>';
  
  UI.formModal("Book Room", fieldsHTML, async (data) => {
    try {
      await API.request('/bookings', {
        method: 'POST',
        body: JSON.stringify({ roomId, startTime: data.startTime, endTime: data.endTime })
      });
      UI.toast('Booking successful!', 'success');
      setTimeout(() => window.location.href = '/dashboard', 1500);
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  });
};
