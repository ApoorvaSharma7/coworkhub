document.addEventListener('DOMContentLoaded', () => {
  gsap.from(".membership-card", {
    y: 50,
    opacity: 0,
    duration: 0.8,
    stagger: 0.2,
    ease: "power3.out"
  });
});

window.subscribe = (planName) => {
  if (!State.getUser()) {
    window.location.href = '/login';
    return;
  }
  
  window.location.href = '/checkout?plan=' + encodeURIComponent(planName);
};
