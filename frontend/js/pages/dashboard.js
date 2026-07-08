document.addEventListener('DOMContentLoaded', async () => {
  const list = document.getElementById('bookingsList');
  if (!list) return;

  try {
    const bookings = await API.request('/bookings');
    if (bookings.length === 0) {
      list.innerHTML = '<p class="text-gray-500">You have no bookings yet.</p>';
      return;
    }
    
    list.innerHTML = bookings.map(b => `
      <div class="bg-white border rounded-xl p-6 flex justify-between items-center shadow-sm">
        <div>
          <h3 class="font-bold">${b.roomId ? b.roomId.workspaceId.name + ' - ' + b.roomId.name : 'Deleted Room'}</h3>
          <p class="text-sm text-gray-500">${new Date(b.startTime).toLocaleString()} to ${new Date(b.endTime).toLocaleString()}</p>
          <p class="text-sm mt-2 font-medium">Status: <span class="${b.status === 'confirmed' ? 'text-green-600' : 'text-gray-600'} capitalize">${b.status}</span></p>
        </div>
        <div>
          <p class="font-bold text-lg mb-2">$${b.totalPrice}</p>
          ${b.status === 'confirmed' ? `<button onclick="cancelBooking('${b._id}')" class="text-red-500 text-sm hover:underline">Cancel Booking</button>` : ''}
        </div>
      </div>
    `).join('');

  } catch (err) {
    list.innerHTML = '<p class="text-red-500">Failed to load bookings.</p>';
  }
});

window.cancelBooking = async (id) => {
  UI.confirm("Are you sure you want to cancel this booking?", async () => {
    try {
      await API.request(`/bookings/${id}/cancel`, { method: 'PATCH' });
      UI.toast('Booking cancelled successfully', 'success');
      setTimeout(() => location.reload(), 1500);
    } catch (err) {
      UI.toast(err.message, 'error');
    }
  });
};
