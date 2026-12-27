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

if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
  document.querySelectorAll('.project-card').forEach((card) => {
    card.addEventListener('pointermove', (event) => {
      const bounds = card.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width - 0.5;
      const y = (event.clientY - bounds.top) / bounds.height - 0.5;
      card.style.transform = `perspective(1000px) rotateX(${-y * 5}deg) rotateY(${x * 5}deg) translateY(-4px)`;
    });
    card.addEventListener('pointerleave', () => {
      card.style.removeProperty('transform');
    });
  });
}

const sceneCanvas = document.querySelector('#dataScene');
if (sceneCanvas && 'IntersectionObserver' in window) {
  const sceneObserver = new IntersectionObserver((entries, observer) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      observer.disconnect();
      loadDataScene(sceneCanvas);
    }
  }, { rootMargin: '100px' });
  sceneObserver.observe(sceneCanvas);
} else if (sceneCanvas) {
  loadDataScene(sceneCanvas);
}

async function loadDataScene(canvas) {
  try {
    const THREE = await import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js');
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 80);
    camera.position.set(5.1, 4.2, 8.2);
    camera.lookAt(0, 0.45, 0);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: window.innerWidth > 620,
      powerPreference: 'low-power',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 620 ? 1 : 1.5));
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = THREE.SRGBColorSpace;

    const group = new THREE.Group();
    scene.add(group);
    scene.add(new THREE.AmbientLight(0x9bc8a5, 2));
    const keyLight = new THREE.PointLight(0x8de0a2, 24, 18);
    keyLight.position.set(-2, 5, 4);
    scene.add(keyLight);

    const barGeometry = new THREE.BoxGeometry(0.105, 1, 0.105);
    const barMaterial = new THREE.MeshStandardMaterial({
      color: 0x80d89a,
      metalness: 0.35,
      roughness: 0.35,
      emissive: 0x173a25,
    });
    const columns = 11;
    const rows = 7;
    const bars = new THREE.InstancedMesh(barGeometry, barMaterial, columns * rows);
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();
    let index = 0;

    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const wave = Math.sin(column * 0.58 + row * 0.34) * 0.35;
        const height = 0.28 + ((column + row * 1.6) / (columns + rows * 1.6)) * 1.65 + wave;
        matrix.makeScale(1, height, 1);
        matrix.setPosition((column - 5) * 0.28, height / 2, (row - 3) * 0.28);
        bars.setMatrixAt(index, matrix);
        color.setHSL(column === 9 && row === 2 ? 0.07 : 0.38, 0.44, 0.56 + height * 0.035);
        bars.setColorAt(index, color);
        index += 1;
      }
    }
    bars.instanceMatrix.needsUpdate = true;
    if (bars.instanceColor) bars.instanceColor.needsUpdate = true;
    group.add(bars);

    const points = [];
    for (let step = 0; step <= 10; step += 1) {
      const x = (step - 5) * 0.28;
      const y = 0.45 + step * 0.15 + Math.sin(step * 0.8) * 0.2;
      points.push(new THREE.Vector3(x, y, -1.3));
    }
    const trend = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 44, 0.018, 5, false),
      new THREE.MeshBasicMaterial({ color: 0xf2a27f })
    );
    group.add(trend);

    const particleCount = window.innerWidth < 620 ? 90 : 190;
    const particlePositions = new Float32Array(particleCount * 3);
    for (let particle = 0; particle < particleCount; particle += 1) {
      particlePositions[particle * 3] = (Math.random() - 0.5) * 6;
      particlePositions[particle * 3 + 1] = Math.random() * 3.5;
      particlePositions[particle * 3 + 2] = (Math.random() - 0.5) * 4;
    }
    const particleGeometry = new THREE.BufferGeometry();
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    const particles = new THREE.Points(
      particleGeometry,
      new THREE.PointsMaterial({ color: 0xa3e9b2, size: 0.025, transparent: true, opacity: 0.7 })
    );
    scene.add(particles);

    function resize() {
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      camera.aspect = width / height;
      camera.position.x = width < 480 ? 4.1 : 5.1;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height, false);
      renderer.render(scene, camera);
    }

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);
    resize();

    if (!reduceMotion) {
      renderer.setAnimationLoop((time) => {
        const seconds = time * 0.00035;
        group.rotation.y = Math.sin(seconds) * 0.11;
        group.position.y = Math.sin(seconds * 1.7) * 0.07;
        particles.rotation.y = seconds * 0.24;
        renderer.render(scene, camera);
      });
    }
  } catch (error) {
    console.warn('The 3D data visualization could not be loaded; showing the chart fallback.', error);
  }
}
