document.addEventListener('DOMContentLoaded', () => {
  const navbar = document.getElementById('navbar');
  const user = State.getUser();
  
  let navLinks = '';
  if (!user) {
    navLinks = `
      <a href="/login" class="text-gray-600 hover:text-black">Log in</a>
      <a href="/signup" class="bg-black text-white px-4 py-2 rounded-full font-medium text-sm">Sign up</a>
    `;
  } else if (user.role === 'owner') {
    navLinks = `
      <a href="/owner-dashboard" class="text-gray-600 hover:text-black">Dashboard</a>
      <button id="logoutBtn" class="text-gray-600 hover:text-black">Logout</button>
    `;
  } else {
    navLinks = `
      <a href="/dashboard" class="text-gray-600 hover:text-black">My Bookings</a>
      <button id="logoutBtn" class="text-gray-600 hover:text-black">Logout</button>
    `;
  }

  navbar.innerHTML = `
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      <div class="flex justify-between items-center h-16">
        <a href="/" class="text-2xl font-bold tracking-tighter">CoWorkHub<span class="text-blue-500">.</span></a>
        <div class="flex items-center gap-6">
          <a href="/explore" class="text-gray-600 hover:text-black font-medium">Explore</a>
          <a href="/memberships" class="text-gray-600 hover:text-black font-medium">Memberships</a>
          ${navLinks}
        </div>
      </div>
    </div>
  `;

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      State.logout();
    });
  }
});
