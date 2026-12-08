document.addEventListener('DOMContentLoaded', () => {
  const body = document.body;
  const toggleBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const STORAGE_KEY = 'theme';
  const media = window.matchMedia('(prefers-color-scheme: dark)');

  
  /* ===== Modo oscuro ===== */
  function applyTheme(theme) {
    const isDark = theme === 'dark';
    body.classList.toggle('dark', isDark);
    themeIcon.classList.toggle('fa-moon', !isDark);
    themeIcon.classList.toggle('fa-sun', isDark);
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.setAttribute('aria-label', isDark ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro');
  }
/* ===== MÚSICA: una para modo claro y otra para modo oscuro (solo suena en la portada) ===== */
const musicBtn = document.getElementById('musicToggle');
const musicIcon = document.getElementById('musicIcon');
const heroSection = document.getElementById('inicio');
  /* ===== FOTO ===== */
const photo = document.querySelector('.hero-photo');
const photoImg = photo.querySelector('.hero-img');

// MODO CLARO: musiquita alegre tipo caja de música (notas en Hz, 0 = silencio)
const LIGHT_MELODY = [
  523.25, 659.25, 783.99, 659.25, 880.0, 783.99, 659.25, 0,
  587.33, 698.46, 880.0, 698.46, 1046.5, 880.0, 698.46, 0,
  523.25, 659.25, 783.99, 1046.5, 880.0, 783.99, 659.25, 587.33
];
// MODO OSCURO: acordes lentos y calmados (La menor, Fa, Do, Sol)
const DARK_CHORDS = [
  [110.0, 220.0, 261.63, 329.63],
  [87.31, 174.61, 220.0, 261.63],
  [130.81, 261.63, 329.63, 392.0],
  [98.0, 196.0, 246.94, 293.66]
];
/* ===== FOTO: efecto 3D al mover el mouse ===== */
photo.addEventListener('mousemove', (e) => {
  const r = photo.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width - 0.5;
  const y = (e.clientY - r.top) / r.height - 0.5;
  photoImg.style.setProperty('--ry', (x * 16) + 'deg');
  photoImg.style.setProperty('--rx', (-y * 16) + 'deg');
});
photo.addEventListener('mouseleave', () => {
  photoImg.style.setProperty('--rx', '0deg');
  photoImg.style.setProperty('--ry', '0deg');
});
/* ===== FOTO: salto y corazoncitos al hacer clic ===== */
const HEARTS = ['💖', '💕', '✨', '🌸', '💗'];

photo.addEventListener('click', () => {
  // Reinicia y dispara el salto
  photoImg.classList.remove('hop');
  void photoImg.offsetWidth;
  photoImg.classList.add('hop');

  // Lanza 6 corazoncitos
  for (let i = 0; i < 6; i++) {
    const h = document.createElement('span');
    h.className = 'heart-pop';
    h.textContent = HEARTS[Math.floor(Math.random() * HEARTS.length)];
    h.style.left = (10 + Math.random() * 80) + '%';
    h.style.animationDelay = (i * 0.08) + 's';
    h.setAttribute('aria-hidden', 'true');
    photo.appendChild(h);
    setTimeout(() => h.remove(), 1800);
  }
});

// Quita la clase del salto cuando termina
photoImg.addEventListener('animationend', () => photoImg.classList.remove('hop'));

let ctx = null, master = null, filter = null, timer = null;
let loopMode = null, step = 0;
let wantsMusic = false;   // la persona activó la música
let heroVisible = true;   // está viendo la portada

function setupAudio() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 3500;
  master = ctx.createGain();
  master.gain.value = 0;
  filter.connect(master);
  master.connect(ctx.destination);
  return true;
}

// Sonido de campanita (modo claro)
function playBell(freq) {
  const t = ctx.currentTime;
  const o1 = ctx.createOscillator(), o2 = ctx.createOscillator();
  const g = ctx.createGain(), g2 = ctx.createGain();
  o1.type = 'sine';     o1.frequency.value = freq;
  o2.type = 'triangle'; o2.frequency.value = freq * 2;
  g2.gain.value = 0.25;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.14, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 1.8);
  o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(filter);
  o1.start(t); o2.start(t);
  o1.stop(t + 1.9); o2.stop(t + 1.9);
}

// Sonido suave de acorde (modo oscuro)
function playPad(freqs) {
  const t = ctx.currentTime, dur = 4.6;
  freqs.forEach((f) => {
    [['sine', 0, 0.05], ['triangle', 5, 0.018]].forEach(([type, detune, vol]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type; o.frequency.value = f; o.detune.value = detune;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(vol, t + 1.6);
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(g); g.connect(filter);
      o.start(t); o.stop(t + dur + 0.1);
    });
  });
}

function currentMode() { return body.classList.contains('dark') ? 'dark' : 'light'; }

function stopLoop() { clearInterval(timer); timer = null; loopMode = null; }

function startLoop(mode) {
  stopLoop();
  loopMode = mode;
  step = 0;
  filter.frequency.setTargetAtTime(mode === 'dark' ? 800 : 3500, ctx.currentTime, 0.2);
  if (mode === 'light') {
    const tick = () => { const f = LIGHT_MELODY[step % LIGHT_MELODY.length]; if (f) playBell(f); step++; };
    tick();
    timer = setInterval(tick, 550);
  } else {
    const tick = () => { playPad(DARK_CHORDS[step % DARK_CHORDS.length]); step++; };
    tick();
    timer = setInterval(tick, 4000);
  }
}

function updateMusicUI() {
  musicIcon.classList.toggle('fa-volume-high', wantsMusic);
  musicIcon.classList.toggle('fa-volume-xmark', !wantsMusic);
  musicBtn.classList.toggle('playing', wantsMusic);
  musicBtn.setAttribute('aria-pressed', String(wantsMusic));
  musicBtn.setAttribute('aria-label', wantsMusic ? 'Silenciar música' : 'Activar música');
}

// Decide si debe sonar: solo si la persona la activó Y está en la portada
function refreshMusic() {
  if (wantsMusic && heroVisible) {
    if (!setupAudio()) return;
    ctx.resume();
    master.gain.setTargetAtTime(0.6, ctx.currentTime, 0.4);
    const mode = currentMode();
    if (loopMode !== mode) startLoop(mode);   // cambia de música si cambió el modo
  } else if (ctx) {
    master.gain.setTargetAtTime(0, ctx.currentTime, 0.3);
    stopLoop();
  }
  updateMusicUI();
}

function setMusic(on) { wantsMusic = on; refreshMusic(); }

musicBtn.addEventListener('click', () => setMusic(!wantsMusic));

// Detecta si estás viendo la portada
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    heroVisible = entry.isIntersecting;
    refreshMusic();
  }, { threshold: 0.35 }).observe(heroSection);
}

// Detecta el cambio de modo claro/oscuro para cambiar la música
new MutationObserver(refreshMusic).observe(body, { attributes: true, attributeFilter: ['class'] });

/* ===== PANTALLA DE BIENVENIDA (el clic permite que suene la música) ===== */
const intro = document.getElementById('intro');
const enterBtn = document.getElementById('enterBtn');

function enterSite() {
  body.classList.add('entered');        // activa las animaciones de la portada
  body.classList.remove('intro-open');
  intro.classList.add('hide');
  setTimeout(() => { intro.style.display = 'none'; }, 1000);
  setMusic(true);
}
enterBtn.addEventListener('click', enterSite);
enterBtn.focus({ preventScroll: true });

  /* ===== VIDEO ===== */
const video = document.getElementById('mainVideo');
const videoSource = document.getElementById('videoSource');
const videoFallback = document.getElementById('videoFallback');

// Si el archivo no existe, muestra el aviso
videoSource.addEventListener('error', () => videoFallback.classList.remove('d-none'));

// Pausa el video cuando sales de esa sección
if ('IntersectionObserver' in window) {
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
  }, { threshold: 0.2 }).observe(video);
}

  function getStoredTheme() {
    try { return localStorage.getItem(STORAGE_KEY); } catch (e) { return null; }
  }

  function storeTheme(theme) {
    try { localStorage.setItem(STORAGE_KEY, theme); } catch (e) { /* almacenamiento no disponible */ }
  }

  // Preferencia guardada > preferencia del sistema
  const saved = getStoredTheme();
  applyTheme(saved ? saved : (media.matches ? 'dark' : 'light'));

  toggleBtn.addEventListener('click', () => {
    const newTheme = body.classList.contains('dark') ? 'light' : 'dark';
    applyTheme(newTheme);
    storeTheme(newTheme);
  });

  // Sigue el cambio del sistema solo si el usuario no eligió manualmente
  const onSystemChange = (e) => {
    if (!getStoredTheme()) applyTheme(e.matches ? 'dark' : 'light');
  };
  if (media.addEventListener) media.addEventListener('change', onSystemChange);
  else if (media.addListener) media.addListener(onSystemChange);

  /* ===== Smooth scroll en el navbar ===== */
  const navLinks = document.querySelectorAll('.navbar a.nav-link[href^="#"], .navbar-brand[href^="#"]');
  const navCollapse = document.getElementById('navMenu');

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      const target = document.querySelector(link.getAttribute('href'));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      history.pushState(null, '', link.getAttribute('href'));

      // Cierra el menú en móvil
      if (navCollapse.classList.contains('show')) {
        bootstrap.Collapse.getOrCreateInstance(navCollapse).hide();
      }
    });
  });

  /* ===== Formulario de contacto (simulado) ===== */
  const form = document.getElementById('contactForm');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }
    alert('¡Mensaje enviado! 📧');
    form.reset();
    form.classList.remove('was-validated');
  });
});
