(function () {
  'use strict';

  const PHOTO_FILES = [
    '1.webp', '2.webp', '3.webp', '4.webp',
    '5.webp', '6.webp', '7.webp', '8.webp'
  ];

  const WEDDING_TARGET_MS = new Date('2026-12-02T19:30:00+05:30').getTime();
  const VENUE_ADDRESS = 'Swarna Mandap, Block Chhak, Sakhigopal, Puri';

  const state = {
    assets: null,
    isOpened: false,
    isPlaying: false,
    scrollRevealed: false,
    particles: [],
    particleRaf: null,
    toastTimer: null
  };

  /* ------------------------------------------------------------------------
     DOM REFERENCES
     ------------------------------------------------------------------------ */
  const els = {
    openingStage: document.getElementById('opening-stage'),
    openingMarble: document.getElementById('opening-marble'),
    pageMarble: document.getElementById('page-marble-bg'),
    loaderWrap: document.getElementById('loader-wrap'),
    boxScene: document.getElementById('box-scene'),
    boxBtn: document.getElementById('lacquer-box-btn'),
    inviteMain: document.getElementById('invite-main'),
    heroBgPhoto: document.getElementById('hero-bg-photo'),
    music: document.getElementById('bg-music'),
    musicBtn: document.getElementById('music-toggle'),
    petalStage: document.getElementById('petal-stage'),
    scrollStage: document.getElementById('scroll-stage'),
    parchmentSheet: document.getElementById('parchment-sheet'),
    scrollRoller: document.getElementById('scroll-roller'),
    tasselHandle: document.getElementById('tassel-handle'),
    cdDays: document.getElementById('cd-days'),
    cdHrs: document.getElementById('cd-hrs'),
    cdMin: document.getElementById('cd-min'),
    cdSec: document.getElementById('cd-sec'),
    cdStatus: document.getElementById('countdown-status'),
    addCalBtn: document.getElementById('add-calendar-btn'),
    copyAddrBtn: document.getElementById('copy-address-btn'),
    lanternLeft: document.getElementById('lantern-left'),
    lanternRight: document.getElementById('lantern-right'),
    toast: document.getElementById('toast')
  };

  /* ------------------------------------------------------------------------
     TOAST HELPER
     ------------------------------------------------------------------------ */
  function showToast(message) {
    if (!els.toast) return;
    els.toast.textContent = message;
    els.toast.classList.add('is-shown');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => {
      els.toast.classList.remove('is-shown');
    }, 2800);
  }

  /* ------------------------------------------------------------------------
     PRELOADER (Images, Procedural Botanicals, Fonts, Audio)
     ------------------------------------------------------------------------ */
  function preloadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (img.decode) {
          img.decode().then(() => resolve(img)).catch(() => resolve(img));
        } else {
          resolve(img);
        }
      };
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function preloadAudio(audioEl) {
    return new Promise((resolve) => {
      if (!audioEl) return resolve();
      if (audioEl.readyState >= 2) return resolve();
      const done = () => {
        audioEl.removeEventListener('canplaythrough', done);
        audioEl.removeEventListener('loadeddata', done);
        audioEl.removeEventListener('error', done);
        resolve();
      };
      audioEl.addEventListener('canplaythrough', done, { once: true });
      audioEl.addEventListener('loadeddata', done, { once: true });
      audioEl.addEventListener('error', done, { once: true });
      try { audioEl.load(); } catch (_) {}
      setTimeout(done, 2800);
    });
  }

  function waitFonts() {
    if (!document.fonts || !document.fonts.ready) return Promise.resolve();
    return Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 2500))
    ]);
  }

  async function initPreloader() {
    document.body.classList.add('is-modal-locked');

    const [assets, loadedPhotos] = await Promise.all([
      window.WeddingAssets.buildAllAssets(),
      Promise.all(PHOTO_FILES.map(preloadImage)),
      waitFonts(),
      preloadAudio(els.music)
    ]);

    state.assets = assets;

    // Pre-bake blurred hero photo 1 once so Ken Burns zoom only animates transform
    if (loadedPhotos[0] && els.heroBgPhoto) {
      try {
        const blurredUrl = await window.WeddingAssets.createBlurredHeroPhoto(loadedPhotos[0]);
        els.heroBgPhoto.src = blurredUrl;
      } catch (_) {
        els.heroBgPhoto.style.filter = 'blur(4px)';
      }
    }

    // Inject generated marble texture
    const marbleRule = `url("${assets.marbleTile}")`;
    if (els.openingMarble) els.openingMarble.style.backgroundImage = marbleRule;
    if (els.pageMarble) els.pageMarble.style.backgroundImage = marbleRule;

    // Inject all pre-rendered botanicals, lanterns & Mughal scenes
    document.querySelectorAll('img.asset-img[data-asset]').forEach((img) => {
      const key = img.getAttribute('data-asset');
      if (assets[key]) img.src = assets[key];
    });

    // Reveal the 3D Lacquer Box
    els.loaderWrap.classList.add('is-done');
    els.boxScene.classList.remove('is-ready-hidden');
  }

  /* ------------------------------------------------------------------------
     OPENING PARALLAX & 3D LACQUER BOX INTERACTION
     ------------------------------------------------------------------------ */
  function setupOpeningParallax() {
    const layers = Array.from(document.querySelectorAll('.opening-floral[data-parallax]'));
    if (!layers.length) return;

    function applyOffset(nx, ny) {
      if (state.isOpened) return;
      layers.forEach((layer) => {
        const depth = parseFloat(layer.getAttribute('data-parallax')) || 12;
        const tx = (nx * depth).toFixed(1);
        const ty = (ny * depth).toFixed(1);
        layer.style.transform = `translate3d(${tx}px, ${ty}px, 0)`;
      });
    }

    window.addEventListener('pointermove', (e) => {
      if (state.isOpened) return;
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      applyOffset(nx, ny);
    }, { passive: true });
  }

  function fadeInAudio() {
    const audio = els.music;
    if (!audio) return;

    try { audio.volume = 0.02; } catch (_) {}
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.then === 'function') {
      playPromise.then(() => {
        state.isPlaying = true;
        updateMusicUI();
        const start = performance.now();
        const duration = 2200;
        const targetVol = 0.45;

        function ramp(now) {
          if (!state.isPlaying) return;
          const t = Math.min(1, (now - start) / duration);
          try {
            audio.volume = Math.min(targetVol, 0.02 + t * (targetVol - 0.02));
          } catch (_) {
            return; // Read-only volume on iOS
          }
          if (t < 1) requestAnimationFrame(ramp);
        }
        requestAnimationFrame(ramp);
      }).catch(() => {
        state.isPlaying = false;
        updateMusicUI();
      });
    }
  }

  function updateMusicUI() {
    if (!els.musicBtn) return;
    els.musicBtn.classList.toggle('is-playing', state.isPlaying);
    els.musicBtn.setAttribute('aria-pressed', state.isPlaying ? 'true' : 'false');
  }

  function setupMusicToggle() {
    if (!els.musicBtn || !els.music) return;
    els.musicBtn.addEventListener('click', () => {
      if (state.isPlaying) {
        els.music.pause();
        state.isPlaying = false;
        updateMusicUI();
      } else {
        els.music.play().then(() => {
          state.isPlaying = true;
          try { els.music.volume = 0.45; } catch (_) {}
          updateMusicUI();
        }).catch(() => {});
      }
    });
  }

  function openInvitationBox() {
    if (state.isOpened) return;
    state.isOpened = true;

    els.boxBtn.classList.add('is-opening');
    fadeInAudio();

    setTimeout(() => {
      els.openingStage.classList.add('is-zooming-out');
      els.inviteMain.classList.remove('is-locked');
      els.inviteMain.removeAttribute('aria-hidden');
      document.body.classList.remove('is-modal-locked');
      els.musicBtn.classList.remove('is-hidden');
      window.scrollTo(0, 0);

      spawnPetalShower(26, 'shower');
      runHeroChoreography();
    }, 780);

    setTimeout(() => {
      els.openingStage.style.display = 'none';
    }, 1700);
  }

  /* ------------------------------------------------------------------------
     HERO TYPING & SOFT BLUR-IN CHOREOGRAPHY
     ------------------------------------------------------------------------ */
  function prepareTypeTargets() {
    document.querySelectorAll('.type-target').forEach((heading) => {
      const text = heading.getAttribute('data-text') || '';
      heading.innerHTML = '';
      const words = text.split(' ');
      words.forEach((word, wIdx) => {
        const wordWrap = document.createElement('span');
        wordWrap.style.display = 'inline-block';
        wordWrap.style.whiteSpace = 'nowrap';
        Array.from(word).forEach((ch) => {
          const span = document.createElement('span');
          span.className = 'type-char';
          span.textContent = ch;
          wordWrap.appendChild(span);
        });
        heading.appendChild(wordWrap);
        if (wIdx < words.length - 1) {
          heading.appendChild(document.createTextNode(' '));
        }
      });
    });
  }

  function typeLetters(heading, startDelay, stepMs) {
    const chars = Array.from(heading.querySelectorAll('.type-char'));
    chars.forEach((span, i) => {
      setTimeout(() => {
        span.classList.add('is-in');
      }, startDelay + i * stepMs);
    });
    return startDelay + chars.length * stepMs;
  }

  function runHeroChoreography() {
    const hero = document.getElementById('hero-section');
    if (!hero) return;
    hero.classList.add('is-visible');

    const items = Array.from(hero.querySelectorAll('.reveal-item'));
    const groomH = hero.querySelector('h1.type-target');
    const brideH = hero.querySelector('h2.type-target');

    // Medallion + Prelude
    setTimeout(() => items[0] && items[0].classList.add('is-shown'), 120);
    setTimeout(() => items[1] && items[1].classList.add('is-shown'), 280);

    // Groom name letter by letter
    const afterGroom = typeLetters(groomH, 460, 42);
    setTimeout(() => items[2] && items[2].classList.add('is-shown'), afterGroom + 60);
    setTimeout(() => items[3] && items[3].classList.add('is-shown'), afterGroom + 180);

    // Ampersand
    setTimeout(() => items[4] && items[4].classList.add('is-shown'), afterGroom + 340);

    // Bride name letter by letter
    const afterBride = typeLetters(brideH, afterGroom + 500, 42);
    setTimeout(() => items[5] && items[5].classList.add('is-shown'), afterBride + 60);
    setTimeout(() => items[6] && items[6].classList.add('is-shown'), afterBride + 180);

    // Invite line
    setTimeout(() => items[7] && items[7].classList.add('is-shown'), afterBride + 340);
  }

  /* ------------------------------------------------------------------------
     PETAL & GOLD DUST PARTICLE SYSTEM (Transform & Opacity Only)
     ------------------------------------------------------------------------ */
  function spawnPetalShower(count, mode) {
    if (!state.assets || !els.petalStage) return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const srcs = mode === 'burst'
      ? [state.assets.petalRose, state.assets.petalJasmine, state.assets.goldDust, state.assets.goldDust]
      : [state.assets.petalRose, state.assets.petalJasmine];

    let originX = vw * 0.5;
    let originY = vh * 0.45;
    if (mode === 'burst' && els.scrollStage) {
      const rect = els.scrollStage.getBoundingClientRect();
      originX = rect.left + rect.width * 0.5;
      originY = rect.top + rect.height * 0.55;
    }

    for (let i = 0; i < count; i++) {
      const img = document.createElement('img');
      img.className = 'petal-particle';
      img.src = srcs[i % srcs.length];
      img.alt = '';
      els.petalStage.appendChild(img);

      if (mode === 'burst') {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
        const speed = 2.6 + Math.random() * 4.8;
        state.particles.push({
          el: img,
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 2.2,
          gravity: 0.08,
          rot: Math.random() * 360,
          vr: (Math.random() - 0.5) * 8,
          scale: 0.65 + Math.random() * 0.65,
          life: 0,
          maxLife: 85 + Math.random() * 35
        });
      } else {
        state.particles.push({
          el: img,
          x: Math.random() * vw,
          y: -30 - Math.random() * 140,
          vx: (Math.random() - 0.5) * 1.1,
          vy: 1.4 + Math.random() * 1.5,
          gravity: 0.006,
          rot: Math.random() * 360,
          vr: (Math.random() - 0.5) * 4,
          scale: 0.7 + Math.random() * 0.6,
          life: 0,
          maxLife: 240 + Math.random() * 120
        });
      }
    }

    if (!state.particleRaf) {
      state.particleRaf = requestAnimationFrame(stepParticles);
    }
  }

  function stepParticles() {
    if (document.hidden) {
      state.particleRaf = null;
      return;
    }

    const vh = window.innerHeight;
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life += 1;
      p.vy += p.gravity;
      p.vx *= 0.992;
      p.x += p.vx + Math.sin(p.life * 0.06) * 0.35;
      p.y += p.vy;
      p.rot += p.vr;

      const fadeProgress = Math.max(0, 1 - p.life / p.maxLife);
      const opacity = p.life < 12 ? p.life / 12 : Math.min(1, fadeProgress * 1.6);

      p.el.style.opacity = opacity.toFixed(2);
      p.el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0) rotate(${p.rot.toFixed(0)}deg) scale(${p.scale.toFixed(2)})`;

      if (p.life >= p.maxLife || p.y > vh + 60) {
        p.el.remove();
        state.particles.splice(i, 1);
      }
    }

    if (state.particles.length > 0) {
      state.particleRaf = requestAnimationFrame(stepParticles);
    } else {
      state.particleRaf = null;
    }
  }

  /* ------------------------------------------------------------------------
     STAGE 3: SAVE THE DATE — DRAG OR TAP SCROLL TO REVEAL
     ------------------------------------------------------------------------ */
  function setupSaveDateScroll() {
    const stage = els.scrollStage;
    const sheet = els.parchmentSheet;
    const roller = els.scrollRoller;
    const handle = els.tasselHandle;
    if (!stage || !sheet || !roller || !handle) return;

    const travelPx = 306;
    let progress = 0;
    let dragging = false;
    let startY = 0;
    let startProgress = 0;
    let moved = false;

    function applyProgress(p) {
      progress = Math.max(0, Math.min(1, p));
      const sheetPct = -100 + progress * 100;
      const rollerY = progress * travelPx;
      sheet.style.transform = `translate3d(0, ${sheetPct.toFixed(2)}%, 0)`;
      roller.style.transform = `translate3d(0, ${rollerY.toFixed(1)}px, 0)`;
    }

    function snapOpen() {
      applyProgress(1);
      stage.classList.add('is-revealed');
      if (!state.scrollRevealed) {
        state.scrollRevealed = true;
        spawnPetalShower(32, 'burst');
      }
    }

    function snapClosed() {
      applyProgress(0);
      stage.classList.remove('is-revealed');
    }

    handle.addEventListener('pointerdown', (e) => {
      dragging = true;
      moved = false;
      startY = e.clientY;
      startProgress = progress;
      stage.classList.add('is-dragging');
      if (handle.setPointerCapture) {
        try { handle.setPointerCapture(e.pointerId); } catch (_) {}
      }
    });

    handle.addEventListener('pointermove', (e) => {
      if (!dragging) return;
      const dy = e.clientY - startY;
      if (Math.abs(dy) > 7) moved = true;
      applyProgress(startProgress + dy / travelPx);
    });

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      stage.classList.remove('is-dragging');
      if (!moved) {
        if (progress < 0.5) snapOpen();
        else snapClosed();
      } else if (progress >= 0.4) {
        snapOpen();
      } else {
        snapClosed();
      }
    }

    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);

    // Keyboard accessibility
    handle.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (progress < 0.5) snapOpen();
        else snapClosed();
      }
    });
  }

  /* ------------------------------------------------------------------------
     LIVE COUNTDOWN & ADD TO CALENDAR (.ics)
     ------------------------------------------------------------------------ */
  function setupCountdown() {
    function pad(n) {
      return String(n).padStart(2, '0');
    }

    function tick() {
      const diff = WEDDING_TARGET_MS - Date.now();
      if (diff <= 0) {
        els.cdDays.textContent = '00';
        els.cdHrs.textContent = '00';
        els.cdMin.textContent = '00';
        els.cdSec.textContent = '00';
        if (els.cdStatus) els.cdStatus.classList.remove('is-hidden');
        return;
      }

      const secTotal = Math.floor(diff / 1000);
      const days = Math.floor(secTotal / 86400);
      const hrs = Math.floor((secTotal % 86400) / 3600);
      const min = Math.floor((secTotal % 3600) / 60);
      const sec = secTotal % 60;

      els.cdDays.textContent = pad(days);
      els.cdHrs.textContent = pad(hrs);
      els.cdMin.textContent = pad(min);
      els.cdSec.textContent = pad(sec);
    }

    tick();
    setInterval(tick, 1000);
  }

  function setupAddToCalendar() {
    if (!els.addCalBtn) return;
    els.addCalBtn.addEventListener('click', () => {
      const icsLines = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Laluprasad & Sumitra Wedding//EN',
        'CALSCALE:GREGORIAN',
        'METHOD:PUBLISH',
        'BEGIN:VEVENT',
        'UID:laluprasad-sumi-20261202@sakhigopal',
        'DTSTAMP:20261201T080000Z',
        'DTSTART:20261202T133000Z',
        'DTEND:20261202T180000Z',
        'SUMMARY:Wedding of Laluprasad Prusty & Sumitra (Sumi) Sahu (ବିବାହ ଓ ପ୍ରୀତିଭୋଜନ)',
        'DESCRIPTION:Pritibhojana at 7:00 PM IST & Bibaha / Panigrahana at 7:30 PM IST. With love, the Sahu & Prusty families. Contact: 9437921752, 8327788246',
        'LOCATION:Swarna Mandap, Block Chhak, Sakhigopal, Puri',
        'URL:https://maps.app.goo.gl/Y8UPnLcKSnvqPd4q9?g_st=ic',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([icsLines], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Laluprasad-Sumitra-Wedding.ics';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      showToast('Calendar invite downloaded! / କ୍ୟାଲେଣ୍ଡର ଫାଇଲ୍ ଡାଉନଲୋଡ୍ ହେଲା!');
    });
  }

  /* ------------------------------------------------------------------------
     SWIPEABLE 3D INFINITE CAROUSELS (Festivities & Our Story)
     ------------------------------------------------------------------------ */
  function initCarousel3D(shellId, dotsId) {
    const shell = document.getElementById(shellId);
    const dotsWrap = document.getElementById(dotsId);
    if (!shell) return;

    const cards = Array.from(shell.querySelectorAll('.arch-card, .story-arch-card'));
    const count = cards.length;
    if (!count) return;

    let active = 0;

    // Build dots
    const dots = [];
    if (dotsWrap) {
      dotsWrap.innerHTML = '';
      for (let i = 0; i < count; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.className = 'c-dot' + (i === 0 ? ' is-active' : '');
        dot.setAttribute('aria-label', `Slide ${i + 1}`);
        dot.addEventListener('click', () => goTo(i));
        dotsWrap.appendChild(dot);
        dots.push(dot);
      }
    }

    function shortestOffset(index) {
      let d = index - active;
      if (d > count / 2) d -= count;
      if (d < -count / 2) d += count;
      return d;
    }

    function render() {
      const spreadX = Math.min(185, window.innerWidth * 0.44);
      cards.forEach((card, i) => {
        const offset = shortestOffset(i);
        const abs = Math.abs(offset);
        card.classList.toggle('is-center', offset === 0);

        if (offset === 0) {
          card.style.opacity = '1';
          card.style.zIndex = '5';
          card.style.pointerEvents = 'auto';
          card.style.transform = 'translate3d(0, 0, 0) scale(1) rotateY(0deg)';
        } else if (abs === 1) {
          const dir = offset > 0 ? 1 : -1;
          card.style.opacity = '0.68';
          card.style.zIndex = '3';
          card.style.pointerEvents = 'auto';
          card.style.transform = `translate3d(${(dir * spreadX).toFixed(0)}px, 10px, -110px) scale(0.84) rotateY(${(-dir * 14)}deg)`;
        } else {
          const dir = offset > 0 ? 1 : -1;
          card.style.opacity = '0';
          card.style.zIndex = '1';
          card.style.pointerEvents = 'none';
          card.style.transform = `translate3d(${(dir * spreadX * 1.45).toFixed(0)}px, 16px, -210px) scale(0.72) rotateY(${(-dir * 20)}deg)`;
        }
      });

      dots.forEach((d, i) => d.classList.toggle('is-active', i === active));
    }

    function goTo(idx) {
      active = ((idx % count) + count) % count;
      render();
    }

    cards.forEach((card, idx) => {
      card.addEventListener('click', () => {
        if (idx !== active) goTo(idx);
      });
    });

    const prevBtn = shell.querySelector('.c-prev');
    const nextBtn = shell.querySelector('.c-next');
    if (prevBtn) prevBtn.addEventListener('click', () => goTo(active - 1));
    if (nextBtn) nextBtn.addEventListener('click', () => goTo(active + 1));

    // One-card-per-swipe touch/pointer gesture
    let swipeStartX = 0;
    let swipeStartY = 0;
    let swiping = false;

    shell.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      swiping = true;
      swipeStartX = e.clientX;
      swipeStartY = e.clientY;
    }, { passive: true });

    shell.addEventListener('pointerup', (e) => {
      if (!swiping) return;
      swiping = false;
      const dx = e.clientX - swipeStartX;
      const dy = e.clientY - swipeStartY;
      if (Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
        if (dx < 0) goTo(active + 1);
        else goTo(active - 1);
      }
    }, { passive: true });

    shell.addEventListener('pointercancel', () => { swiping = false; }, { passive: true });
    window.addEventListener('resize', render, { passive: true });
    render();
  }

  /* ------------------------------------------------------------------------
     COPY ADDRESS
     ------------------------------------------------------------------------ */
  function setupCopyAddress() {
    if (!els.copyAddrBtn) return;
    els.copyAddrBtn.addEventListener('click', () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(VENUE_ADDRESS).then(() => {
          showToast('Address copied! / ଠିକଣା କପି ହୋଇଗଲା!');
        }).catch(() => fallbackCopy(VENUE_ADDRESS));
      } else {
        fallbackCopy(VENUE_ADDRESS);
      }
    });
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast('Address copied! / ଠିକଣା କପି ହୋଇଗଲା!');
    } catch (_) {
      showToast(VENUE_ADDRESS);
    }
    ta.remove();
  }

  /* ------------------------------------------------------------------------
     INTERSECTION OBSERVER (Pause Off-Screen Animations & Trigger Reveals)
     ------------------------------------------------------------------------ */
  function setupVisibilityObserver() {
    const sections = Array.from(document.querySelectorAll('.observe-anim'));
    if (!('IntersectionObserver' in window)) {
      sections.forEach((s) => s.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
        } else {
          entry.target.classList.remove('is-visible');
        }
      });
    }, { threshold: 0.14 });

    sections.forEach((s) => observer.observe(s));
  }

  /* ------------------------------------------------------------------------
     SCROLL PARALLAX FOR CORNER FLOWERS & SWINGING BRASS LANTERNS
     ------------------------------------------------------------------------ */
  function setupScrollEffects() {
    const botanicals = Array.from(document.querySelectorAll('[data-scroll-parallax]'));
    let lastY = window.scrollY;
    let swingAngle = 0;
    let rafPending = false;
    let settleTimer = null;

    function updateScrollTransforms() {
      rafPending = false;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;

      // Corner & Edge Jasmine/Rose Parallax
      botanicals.forEach((el) => {
        const factor = parseFloat(el.getAttribute('data-scroll-parallax')) || 0.12;
        const offset = Math.max(-42, Math.min(42, (y % 700) * factor - 18 * factor));
        el.style.transform = `translate3d(0, ${offset.toFixed(1)}px, 0)`;
      });

      // Swinging Hanging Brass Lanterns on Scroll
      swingAngle = Math.max(-13, Math.min(13, dy * 0.45));
      if (els.lanternLeft) {
        els.lanternLeft.style.transition = 'transform 0.14s ease-out';
        els.lanternLeft.style.transform = `rotate(${swingAngle.toFixed(1)}deg)`;
      }
      if (els.lanternRight) {
        els.lanternRight.style.transition = 'transform 0.14s ease-out';
        els.lanternRight.style.transform = `rotate(${(-swingAngle * 0.85).toFixed(1)}deg)`;
      }

      clearTimeout(settleTimer);
      settleTimer = setTimeout(() => {
        if (els.lanternLeft) {
          els.lanternLeft.style.transition = 'transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)';
          els.lanternLeft.style.transform = 'rotate(0deg)';
        }
        if (els.lanternRight) {
          els.lanternRight.style.transition = 'transform 1.1s cubic-bezier(0.22, 1, 0.36, 1)';
          els.lanternRight.style.transform = 'rotate(0deg)';
        }
      }, 130);
    }

    window.addEventListener('scroll', () => {
      if (!state.isOpened || rafPending) return;
      rafPending = true;
      requestAnimationFrame(updateScrollTransforms);
    }, { passive: true });
  }

  /* ------------------------------------------------------------------------
     BOOT
     ------------------------------------------------------------------------ */
  function init() {
    prepareTypeTargets();
    setupOpeningParallax();
    setupMusicToggle();
    setupSaveDateScroll();
    setupCountdown();
    setupAddToCalendar();
    setupCopyAddress();
    initCarousel3D('festivities-carousel', 'festivities-dots');
    initCarousel3D('story-carousel', 'story-dots');
    setupVisibilityObserver();
    setupScrollEffects();

    if (els.boxBtn) {
      els.boxBtn.addEventListener('click', openInvitationBox);
    }

    document.addEventListener('visibilitychange', () => {
      if (!document.hidden && state.particles.length > 0 && !state.particleRaf) {
        state.particleRaf = requestAnimationFrame(stepParticles);
      }
    });

    initPreloader();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
