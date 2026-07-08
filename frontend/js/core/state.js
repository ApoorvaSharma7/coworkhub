const State = {
  user: null,
  
  init() {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const payload = JSON.parse(atob(token.split('.')[1]));
        this.user = payload;
      } catch (e) {
        localStorage.removeItem('token');
      }
    }
  },
  
  getUser() {
    return this.user;
  },

  getToken() {
    return localStorage.getItem('token');
  },

  setToken(token) {
    localStorage.setItem('token', token);
  },

  setUser(user) {
    this.user = user;
  },
  
  logout() {
    localStorage.removeItem('token');
    this.user = null;
    window.location.href = '/login';
  }
};

State.init();

// Global UI Helpers for Toasts and Modals
window.UI = {
  toast: (message, type = 'success') => {
    const toast = document.createElement('div');
    const colorClass = type === 'error' ? 'bg-red-500' : 'bg-black';
    toast.className = 'fixed top-5 right-5 px-6 py-3 rounded-lg shadow-2xl z-[9999] text-white font-medium transition-all duration-300 transform translate-y-[-100%] opacity-0 ' + colorClass;
    toast.innerText = message;
    document.body.appendChild(toast);
    
    // Animate in
    requestAnimationFrame(() => {
      toast.style.transform = 'translateY(0)';
      toast.style.opacity = '1';
    });
    
    // Remove after 3s
    setTimeout(() => {
      toast.style.transform = 'translateY(-100%)';
      toast.style.opacity = '0';
      setTimeout(() => toast.remove(), 300);
    }, 3000);
  },
  
  confirm: (message, onConfirm) => {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 transition-opacity duration-300 opacity-0';
    
    const modal = document.createElement('div');
    modal.className = 'bg-white rounded-2xl p-8 max-w-sm w-full shadow-2xl transform scale-95 transition-transform duration-300';
    
    modal.innerHTML = '<h3 class="text-xl font-bold mb-4">Confirm Action</h3>' +
      '<p class="text-gray-600 mb-8">' + message + '</p>' +
      '<div class="flex justify-end gap-3">' +
      '<button id="ui-cancel-btn" class="px-4 py-2 border rounded-lg hover:bg-gray-50 font-medium">Cancel</button>' +
      '<button id="ui-confirm-btn" class="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 font-medium">Confirm</button>' +
      '</div>';
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    // Animate in
    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
      modal.style.transform = 'scale(1)';
    });
    
    const close = () => {
      overlay.style.opacity = '0';
      modal.style.transform = 'scale(95)';
      setTimeout(() => overlay.remove(), 300);
    };
    
    modal.querySelector('#ui-cancel-btn').addEventListener('click', close);
    modal.querySelector('#ui-confirm-btn').addEventListener('click', () => {
      close();
      onConfirm();
    });
  },
  
  formModal: (title, fieldsHTML, onSubmit) => {
    const overlay = document.createElement('div');
    overlay.className = 'fixed inset-0 bg-black/60 backdrop-blur-sm z-[9999] flex items-center justify-center p-4 transition-opacity duration-300 opacity-0';
    
    const modal = document.createElement('div');
    modal.className = 'bg-white rounded-2xl p-8 max-w-md w-full shadow-2xl transform scale-95 transition-transform duration-300';
    
    modal.innerHTML = '<h3 class="text-2xl font-bold mb-6">' + title + '</h3>' +
      '<form id="ui-custom-form" class="space-y-4">' +
        fieldsHTML +
        '<div class="flex justify-end gap-3 mt-8">' +
          '<button type="button" id="ui-form-cancel-btn" class="px-4 py-2 border rounded-lg hover:bg-gray-50 font-medium">Cancel</button>' +
          '<button type="submit" class="px-4 py-2 bg-black text-white rounded-lg hover:bg-gray-800 font-medium">Submit</button>' +
        '</div>' +
      '</form>';
    
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    
    requestAnimationFrame(() => {
      overlay.style.opacity = '1';
      modal.style.transform = 'scale(1)';
    });
    
    const close = () => {
      overlay.style.opacity = '0';
      modal.style.transform = 'scale(95)';
      setTimeout(() => overlay.remove(), 300);
    };
    
    modal.querySelector('#ui-form-cancel-btn').addEventListener('click', close);
    modal.querySelector('#ui-custom-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const formData = new FormData(e.target);
      const data = Object.fromEntries(formData.entries());
      close();
      onSubmit(data);
    });
  }
};
