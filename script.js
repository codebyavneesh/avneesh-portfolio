const menuToggle = document.querySelector('#menuToggle');
const mainNav = document.querySelector('#mainNav');

menuToggle?.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', String(!isOpen));
  mainNav?.classList.toggle('open', !isOpen);
});

mainNav?.addEventListener('click', (event) => {
  if (event.target.closest('a')) {
    menuToggle?.setAttribute('aria-expanded', 'false');
    mainNav.classList.remove('open');
  }
});

const year = document.querySelector('#year');
if (year) year.textContent = new Date().getFullYear();

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const revealTargets = document.querySelectorAll(
  '.intro-grid, .section-head, .project-card, .toolkit-grid, .contact-section h2, .contact-bottom'
);

if (!reduceMotion && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('reveal-ready');
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  revealTargets.forEach((element) => {
    element.classList.add('reveal');
    revealObserver.observe(element);
  });
}

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
const spotlight = document.querySelector('.cursor-spotlight');
const depthElements = document.querySelectorAll('[data-depth]');
const tiltStates = new Map();

if (!reduceMotion && finePointer.matches) {
  let targetX = 0;
  let targetY = 0;
  let currentX = 0;
  let currentY = 0;
  let frame = 0;
  let pointerActive = false;

  const requestFrame = () => {
    if (!frame) frame = requestAnimationFrame(updateParallax);
  };

  function updateParallax() {
    frame = 0;
    currentX += (targetX - currentX) * 0.1;
    currentY += (targetY - currentY) * 0.1;
    const root = document.documentElement;
    const pixelX = currentX * window.innerWidth / 2;
    const pixelY = currentY * window.innerHeight / 2;

    root.style.setProperty('--cursor-x', `${pixelX}px`);
    root.style.setProperty('--cursor-y', `${pixelY}px`);
    root.style.setProperty('--background-x', `${-currentX * 12}px`);
    root.style.setProperty('--background-y', `${-currentY * 10}px`);
    root.style.setProperty('--background-rotate-x', `${currentY * -0.8}deg`);
    root.style.setProperty('--background-rotate-y', `${currentX * 0.8}deg`);
    root.style.setProperty('--scene-rotate-x', `${currentY * -1.1}deg`);
    root.style.setProperty('--scene-rotate-y', `${currentX * 1.1}deg`);
    spotlight?.classList.toggle('is-visible', pointerActive);

    depthElements.forEach((element) => {
      const depth = element.dataset.depth === 'foreground' ? 8 : 4;
      element.style.setProperty('--depth-x', `${currentX * depth}px`);
      element.style.setProperty('--depth-y', `${currentY * depth}px`);
    });

    let needsAnotherFrame = Math.abs(targetX - currentX) > 0.001
      || Math.abs(targetY - currentY) > 0.001;
    tiltStates.forEach((state, card) => {
      state.currentX += (state.targetX - state.currentX) * 0.18;
      state.currentY += (state.targetY - state.currentY) * 0.18;
      card.style.setProperty('--tilt-x', `${state.currentX}deg`);
      card.style.setProperty('--tilt-y', `${state.currentY}deg`);

      if (Math.abs(state.targetX - state.currentX) > 0.01
        || Math.abs(state.targetY - state.currentY) > 0.01) {
        needsAnotherFrame = true;
      } else if (!state.active) {
        card.classList.remove('is-tilting');
        tiltStates.delete(card);
      }
    });

    if (needsAnotherFrame) requestFrame();
  }

  window.addEventListener('pointermove', (event) => {
    targetX = (event.clientX / window.innerWidth - 0.5) * 2;
    targetY = (event.clientY / window.innerHeight - 0.5) * 2;
    pointerActive = true;
    requestFrame();
  }, { passive: true });

  window.addEventListener('pointerout', (event) => {
    if (event.relatedTarget) return;
    pointerActive = false;
    targetX = 0;
    targetY = 0;
    requestFrame();
  });

  document.querySelectorAll('.project-card').forEach((card) => {
    const state = { currentX: 0, currentY: 0, targetX: 0, targetY: 0, active: false };
    card.addEventListener('pointermove', (event) => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      state.targetX = -y * 7;
      state.targetY = x * 7;
      state.active = true;
      card.classList.add('is-tilting');
      card.style.setProperty('--card-light-x', `${(x + 0.5) * 100}%`);
      card.style.setProperty('--card-light-y', `${(y + 0.5) * 100}%`);
      tiltStates.set(card, state);
      requestFrame();
    }, { passive: true });

    card.addEventListener('pointerleave', () => {
      state.targetX = 0;
      state.targetY = 0;
      state.active = false;
      requestFrame();
    });
  });
}
