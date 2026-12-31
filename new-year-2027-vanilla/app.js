// Main application logic for the Happy New Year 2027 interactive gift.

document.addEventListener('DOMContentLoaded', () => {
  const cfg = window.GIFT_CONFIG;

  // ==================== 1. POPULATE CONTENT FROM CONFIG ====================
  document.getElementById('opening-emojis').textContent = `${cfg.opening.emojis}  ${cfg.opening.emojis}`;
  document.getElementById('opening-title').textContent = cfg.opening.title;
  document.getElementById('opening-hint').textContent = cfg.opening.tapHint;

  document.getElementById('home-eyebrow').textContent = cfg.home.eyebrow;
  document.getElementById('home-title').textContent = cfg.home.title;
  document.getElementById('home-year').textContent = cfg.home.year;
  document.getElementById('home-hint').textContent = cfg.home.hint;

  document.getElementById('letter-title').textContent = cfg.letter.title;
  document.getElementById('letter-subhint').textContent = cfg.letter.tapHint;

  const parchmentBody = document.getElementById('parchment-body');
  parchmentBody.innerHTML = cfg.letter.paragraphs.map((p) => `<p>${p}</p>`).join('');
  document.getElementById('parchment-closing').textContent = cfg.letter.closing;

  document.getElementById('memories-title').textContent = cfg.memories.title;
  document.getElementById('memories-subtitle').textContent = cfg.memories.subtitle;
  document.getElementById('memories-footer').textContent = cfg.memories.footer;

  document.getElementById('flower-title').textContent = cfg.flowers.title;

  document.getElementById('song-title').textContent = cfg.song.title;
  document.getElementById('song-name').textContent = cfg.song.songTitle;
  document.getElementById('song-badge').textContent = cfg.song.badge;
  document.getElementById('song-caption').textContent = cfg.song.caption;
  document.getElementById('song-footer').textContent = cfg.song.footer;

  if (cfg.song.albumCoverSrc) {
    document.getElementById('album-cover-box').innerHTML =
      `<img src="${cfg.song.albumCoverSrc}" alt="Album cover" />`;
  }

  const songVideo = document.getElementById('song-video');
  const videoPlaceholder = document.getElementById('video-placeholder');
  if (cfg.song.videoSrc) {
    songVideo.src = cfg.song.videoSrc;
    if (cfg.song.albumCoverSrc && /\.(mp3|wav|ogg|m4a)$/i.test(cfg.song.videoSrc)) {
      songVideo.poster = cfg.song.albumCoverSrc;
    }
    videoPlaceholder.classList.add('hidden');
  }

  // Dashboard background audio (plays after opening envelope is clicked)
  const dashboardAudio = cfg.dashboardAudioSrc ? new Audio(encodeURI(cfg.dashboardAudioSrc)) : null;
  if (dashboardAudio) {
    dashboardAudio.loop = true;
  }
  let dashboardStarted = false;

  function playDashboardAudio() {
    if (dashboardAudio && dashboardStarted && dashboardAudio.paused) {
      dashboardAudio.play().catch(() => {});
    }
  }

  function pauseDashboardAudio() {
    if (dashboardAudio && !dashboardAudio.paused) {
      dashboardAudio.pause();
    }
  }

  if (songVideo) {
    songVideo.addEventListener('play', pauseDashboardAudio);
    songVideo.addEventListener('pause', () => {
      if (!songVideo.seeking) playDashboardAudio();
    });
    songVideo.addEventListener('ended', playDashboardAudio);
  }

  // ==================== 2. BACKGROUND DECORATIONS ====================
  initFairyLights();
  initRedBalloons();
  initConfetti();
  initFireworks();

  // ==================== 3. SCREEN CROSSFADE NAVIGATION ====================
  let currentScreenId = 'screen-opening';
  let slideshowTimer = null;
  let flowerNoteTimers = [];

  function switchScreen(targetId, bodyMode = '') {
    if (targetId === currentScreenId) return;

    const oldEl = document.getElementById(currentScreenId);
    const newEl = document.getElementById(targetId);

    document.body.className = bodyMode;

    if (oldEl) {
      oldEl.classList.remove('active');
      oldEl.classList.add('leaving');
      setTimeout(() => oldEl.classList.remove('leaving'), 650);
    }

    if (newEl) {
      newEl.classList.add('active');
      newEl.scrollTop = 0;
    }

    // Stop screen-specific timers when leaving
    if (currentScreenId === 'screen-memories' && slideshowTimer) {
      clearTimeout(slideshowTimer);
      slideshowTimer = null;
    }
    if (currentScreenId === 'screen-flower') {
      window.stopFlowerBouquetAnimation?.();
      flowerNoteTimers.forEach(clearTimeout);
      flowerNoteTimers = [];
    }
    if (currentScreenId === 'screen-song') {
      if (songVideo && !songVideo.paused) {
        songVideo.pause();
      }
      playDashboardAudio();
    }

    currentScreenId = targetId;
  }

  // ==================== 4. LAYAR 1: PEMBUKA ====================
  const introEnvBtn = document.getElementById('intro-envelope-btn');
  const introEnv = document.getElementById('intro-env');
  let introClicked = false;

  introEnvBtn.addEventListener('click', () => {
    if (introClicked) return;
    introClicked = true;
    introEnv.classList.add('opened');

    dashboardStarted = true;
    playDashboardAudio();

    // 0.8s 3D flap + ~1s pause before crossfade to Home
    setTimeout(() => {
      switchScreen('screen-home');
      revealHomeMenu();
    }, 1800);
  });

  // ==================== 5. LAYAR 2: HOME ====================
  const menuItems = document.querySelectorAll('.menu-item');

  function revealHomeMenu() {
    menuItems.forEach((item, idx) => {
      item.classList.remove('visible');
      setTimeout(() => {
        item.classList.add('visible');
      }, 250 + idx * 300); // stagger 0.3s
    });
  }

  menuItems.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      if (target === 'letter') openLetterScreen();
      if (target === 'memories') openMemoriesScreen();
      if (target === 'flower') openFlowerScreen();
      if (target === 'song') switchScreen('screen-song');
    });
  });

  document.querySelectorAll('[data-back]').forEach((btn) => {
    btn.addEventListener('click', () => {
      switchScreen('screen-home');
      revealHomeMenu();
    });
  });

  // ==================== 6. LAYAR 3: MY LETTER ====================
  const letterEnvBtn = document.getElementById('letter-envelope-btn');
  const letterEnv = document.getElementById('letter-env');
  const letterSubhint = document.getElementById('letter-subhint');
  const parchmentScroll = document.getElementById('parchment-scroll');
  let letterOpened = false;

  function openLetterScreen() {
    letterOpened = false;
    letterEnv.classList.remove('opened');
    letterEnvBtn.classList.remove('hidden');
    letterSubhint.textContent = cfg.letter.tapHint;
    letterSubhint.classList.remove('hidden');
    parchmentScroll.classList.add('hidden');
    switchScreen('screen-letter');
  }

  letterEnvBtn.addEventListener('click', () => {
    if (letterOpened) return;
    letterOpened = true;
    letterEnv.classList.add('opened');
    letterSubhint.textContent = cfg.letter.openSubtitle;

    setTimeout(() => {
      letterEnvBtn.classList.add('hidden');
      letterSubhint.classList.add('hidden');
      parchmentScroll.classList.remove('hidden');
    }, 1250);
  });

  // ==================== 7. LAYAR 4: MEMORIES ====================
  const slideshowView = document.getElementById('memories-slideshow');
  const galleryView = document.getElementById('memories-gallery');
  const slideshowPolaroid = document.getElementById('slideshow-polaroid');
  const slideshowFrame = document.getElementById('slideshow-frame');
  const slideshowCaption = document.getElementById('slideshow-caption');
  const polaroidGrid = document.getElementById('polaroid-grid');
  const skipBtn = document.getElementById('skip-slideshow-btn');

  function renderPhotoContent(container, photo) {
    if (photo.src) {
      container.innerHTML = `<img src="${photo.src}" alt="${photo.caption}" />`;
    } else {
      container.innerHTML = `<span>Photo ${photo.id}</span>`;
    }
  }

  function showMemoriesGallery() {
    if (slideshowTimer) {
      clearTimeout(slideshowTimer);
      slideshowTimer = null;
    }
    document.body.className = '';
    slideshowView.classList.add('hidden');
    galleryView.classList.remove('hidden');

    polaroidGrid.innerHTML = '';
    cfg.memories.photos.forEach((photo) => {
      const tilt = ((Math.random() * 8) - 4).toFixed(1);
      const card = document.createElement('div');
      card.className = 'polaroid-card';
      card.style.setProperty('--tilt', `${tilt}deg`);

      const frame = document.createElement('div');
      frame.className = 'polaroid-frame';
      renderPhotoContent(frame, photo);

      const cap = document.createElement('p');
      cap.className = 'polaroid-caption';
      cap.textContent = `${photo.caption} ♡`;

      card.appendChild(frame);
      card.appendChild(cap);
      polaroidGrid.appendChild(card);
    });
  }

  function runSlideshowStep(idx) {
    if (idx >= cfg.memories.photos.length) {
      showMemoriesGallery();
      return;
    }

    const photo = cfg.memories.photos[idx];
    slideshowPolaroid.className = 'polaroid-large fade-out';
    renderPhotoContent(slideshowFrame, photo);
    slideshowCaption.textContent = photo.caption;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        slideshowPolaroid.className = 'polaroid-large zoom-in';
      });
    });

    slideshowTimer = setTimeout(() => {
      slideshowPolaroid.className = 'polaroid-large fade-out';
      slideshowTimer = setTimeout(() => {
        runSlideshowStep(idx + 1);
      }, 550);
    }, 2450);
  }

  function openMemoriesScreen() {
    slideshowView.classList.remove('hidden');
    galleryView.classList.add('hidden');
    switchScreen('screen-memories', 'mode-maroon');
    runSlideshowStep(0);
  }

  skipBtn.addEventListener('click', showMemoriesGallery);

  // ==================== 8. LAYAR 5: FLOWER ====================
  const leftNotesCol = document.getElementById('flower-notes-left');
  const rightNotesCol = document.getElementById('flower-notes-right');

  function openFlowerScreen() {
    leftNotesCol.innerHTML = '';
    rightNotesCol.innerHTML = '';

    const allCards = [];
    cfg.flowers.leftNotes.forEach((text) => {
      const card = document.createElement('div');
      card.className = 'flower-note-card';
      card.textContent = text;
      leftNotesCol.appendChild(card);
      allCards.push(card);
    });

    cfg.flowers.rightNotes.forEach((text) => {
      const card = document.createElement('div');
      card.className = 'flower-note-card';
      card.textContent = text;
      rightNotesCol.appendChild(card);
      allCards.push(card);
    });

    switchScreen('screen-flower', 'mode-flower');
    window.startFlowerBouquetAnimation?.();

    // After 3.5s, reveal the 6 cards one by one
    allCards.forEach((card, idx) => {
      const t = setTimeout(() => {
        card.classList.add('shown');
      }, 3500 + idx * 350);
      flowerNoteTimers.push(t);
    });
  }

  // ==================== 9. LAYAR 6: OUR SONG ====================
  document.getElementById('watch-mv-btn').addEventListener('click', () => {
    if (cfg.song.videoSrc) {
      songVideo.scrollIntoView({ behavior: 'smooth', block: 'center' });
      if (songVideo.paused) songVideo.play().catch(() => {});
      else songVideo.pause();
    } else {
      document.getElementById('video-frame').scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  });

  // ==================== DECORATION HELPERS ====================
  function initFairyLights() {
    const container = document.getElementById('fairy-lights');
    const colors = ['#f5d77a', '#ff6b8b', '#7be0ff', '#a8ff96', '#d6a4ff'];
    const count = 28;
    for (let i = 0; i < count; i++) {
      const bulb = document.createElement('span');
      bulb.className = 'fairy-bulb';
      const color = colors[i % colors.length];
      bulb.style.backgroundColor = color;
      bulb.style.boxShadow = `0 0 10px ${color}`;
      bulb.style.animationDelay = `${(i % 4) * 0.45}s`;
      container.appendChild(bulb);
    }
  }

  function initRedBalloons() {
    const layer = document.getElementById('balloons-layer');
    const count = 8;
    for (let i = 0; i < count; i++) {
      const wrap = document.createElement('div');
      wrap.className = 'red-balloon';
      const left = i === 0 ? -2 : i === count - 1 ? 96 : 6 + i * 12;
      const scale = 0.6 + Math.random() * 0.45;
      const dur = 18 + Math.random() * 12;
      wrap.style.left = `${left}%`;
      wrap.style.animationDuration = `${dur}s`;
      wrap.style.animationDelay = `${-Math.random() * dur}s`;
      wrap.style.setProperty('--sway', `${(i % 2 === 0 ? 1 : -1) * (12 + Math.random() * 16)}px`);

      wrap.innerHTML = `
        <svg width="${58 * scale}" height="${112 * scale}" viewBox="0 0 60 120">
          <defs>
            <radialGradient id="rb-${i}" cx="35%" cy="28%" r="68%">
              <stop offset="0%" stop-color="#ff8a96" />
              <stop offset="40%" stop-color="#c81e1e" />
              <stop offset="100%" stop-color="#690808" />
            </radialGradient>
          </defs>
          <path d="M30,66 Q24,84 31,98 T29,118" fill="none" stroke="rgba(245,215,122,0.45)" stroke-width="1.1" />
          <path d="M30,4 C46,4 56,18 56,35 C56,52 40,63 30,66 C20,63 4,52 4,35 C4,18 14,4 30,4 Z" fill="url(#rb-${i})" />
          <ellipse cx="20" cy="22" rx="6" ry="11" transform="rotate(-22 20 22)" fill="rgba(255,255,255,0.35)" />
        </svg>
      `;
      layer.appendChild(wrap);
    }
  }

  function initConfetti() {
    const layer = document.getElementById('confetti-layer');
    const colors = ['#f5d77a', '#ff7096', '#72d6ff', '#b994ff', '#9cf5a6'];
    for (let i = 0; i < 30; i++) {
      const speck = document.createElement('span');
      speck.className = 'confetti-speck';
      speck.style.left = `${Math.random() * 100}%`;
      speck.style.width = `${4 + (i % 3) * 2}px`;
      speck.style.height = `${3 + (i % 2) * 2}px`;
      speck.style.backgroundColor = colors[i % colors.length];
      const dur = 8 + Math.random() * 8;
      speck.style.animationDuration = `${dur}s`;
      speck.style.animationDelay = `${-Math.random() * dur}s`;
      layer.appendChild(speck);
    }
  }

  function initFireworks() {
    const canvas = document.getElementById('fireworks-canvas');
    const ctx = canvas.getContext('2d');
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    window.addEventListener('resize', () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    });

    const colors = ['#f5d77a', '#c388ff', '#78f0a4', '#6bc8ff', '#ff7ea8'];
    const dots = [];

    function spawnBurst() {
      const cx = width * (0.12 + Math.random() * 0.76);
      const cy = height * (0.12 + Math.random() * 0.42);
      const color = colors[Math.floor(Math.random() * colors.length)];
      const count = 42 + Math.floor(Math.random() * 22);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.15;
        const speed = 1.2 + Math.random() * 3.4;
        dots.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          alpha: 1,
          decay: 0.012 + Math.random() * 0.01,
          radius: 1.4 + Math.random() * 1.5,
          color,
        });
      }

      // Next random burst every 0.5–1.5 seconds
      setTimeout(spawnBurst, 500 + Math.random() * 1000);
    }

    spawnBurst();

    function render() {
      ctx.clearRect(0, 0, width, height);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        d.x += d.vx;
        d.y += d.vy;
        d.vy += 0.03;
        d.vx *= 0.975;
        d.vy *= 0.975;
        d.alpha -= d.decay;

        if (d.alpha <= 0.02) {
          dots.splice(i, 1);
          continue;
        }

        ctx.globalAlpha = d.alpha;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();
      requestAnimationFrame(render);
    }

    render();
  }
});
