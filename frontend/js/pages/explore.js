let allWorkspaces = [];

document.addEventListener('DOMContentLoaded', async () => {
  const grid = document.getElementById('workspaceGrid');
  const applyFiltersBtn = document.getElementById('applyFiltersBtn');
  if (!grid) return;

  const renderWorkspaces = (workspaces) => {
    if (workspaces.length === 0) {
      grid.innerHTML = '<p class="text-gray-500 col-span-full text-center py-10">No workspaces match your search criteria.</p>';
      return;
    }
    
    const images = [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&q=80&w=800',
      'https://images.unsplash.com/photo-1556761175-4b46a572b786?auto=format&fit=crop&q=80&w=800'
    ];
    
    grid.innerHTML = workspaces.map((w, i) => 
      '<div class="bg-white rounded-xl shadow-sm border overflow-hidden workspace-card cursor-pointer" onclick="window.location.href=\'/workspace?id=' + w._id + '\'">' +
        '<div class="h-48 w-full relative">' +
          '<img src="' + (w.images && w.images.length > 0 ? w.images[0] : images[i % images.length]) + '" alt="' + w.name + '" class="w-full h-full object-cover">' +
        '</div>' +
        '<div class="p-6">' +
          '<h3 class="text-xl font-bold mb-1">' + w.name + '</h3>' +
          '<p class="text-gray-500 text-sm mb-4">' + w.location + '</p>' +
          '<div class="flex flex-wrap gap-2 mb-4">' +
            w.amenities.map(a => '<span class="bg-gray-100 text-xs px-2 py-1 rounded border">' + a + '</span>').join('') +
          '</div>' +
          '<div class="flex justify-between items-center mt-4 pt-4 border-t">' +
             '<span class="text-sm text-gray-500">By ' + (w.ownerId ? w.ownerId.name : 'CoWorkHub') + '</span>' +
             '<button class="text-blue-600 font-medium text-sm hover:underline">View Details →</button>' +
          '</div>' +
        '</div>' +
      '</div>'
    ).join('');
    
    gsap.from(".workspace-card", {
      y: 20,
      opacity: 0,
      duration: 0.5,
      stagger: 0.1
    });
  };

  try {
    allWorkspaces = await API.request('/workspaces');
    renderWorkspaces(allWorkspaces);

    if (applyFiltersBtn) {
      applyFiltersBtn.addEventListener('click', () => {
        const locationStr = document.getElementById('searchLocation').value.toLowerCase();
        const amenity = document.getElementById('filterAmenity').value;

        const filtered = allWorkspaces.filter(w => {
          const matchLoc = w.location.toLowerCase().includes(locationStr) || w.name.toLowerCase().includes(locationStr);
          const matchAmenity = amenity ? w.amenities.includes(amenity) : true;
          return matchLoc && matchAmenity;
        });
        
        renderWorkspaces(filtered);
      });
    }

  } catch (err) {
    console.error(err);
    grid.innerHTML = '<p class="text-red-500">Failed to load workspaces.</p>';
  }
});
