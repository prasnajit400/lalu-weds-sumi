/**
 * Pre-rendered procedural botanical, architectural, and Mughal artwork.
 * Everything is drawn ONCE onto offscreen canvases during the loader phase
 * and exported as object URLs / data URLs so runtime animations only use
 * GPU-friendly transform and opacity on lightweight bitmap images.
 */
(function (global) {
  'use strict';

  function makeCanvas(w, h) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  function toURL(canvas) {
    return new Promise((resolve) => {
      if (canvas.toBlob) {
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(URL.createObjectURL(blob));
          } else {
            resolve(canvas.toDataURL('image/png'));
          }
        }, 'image/png');
      } else {
        resolve(canvas.toDataURL('image/png'));
      }
    });
  }

  /** Subtle warm white marble background tile */
  function drawMarbleTile() {
    const size = 512;
    const c = makeCanvas(size, size);
    const ctx = c.getContext('2d');

    ctx.fillStyle = '#faf7f0';
    ctx.fillRect(0, 0, size, size);

    // Soft cloudy patches
    for (let i = 0; i < 18; i++) {
      const x = ((i * 137) % size);
      const y = ((i * 211) % size);
      const r = 80 + (i % 5) * 35;
      const g = ctx.createRadialGradient(x, y, 4, x, y, r);
      g.addColorStop(0, i % 2 === 0 ? 'rgba(232, 224, 208, 0.24)' : 'rgba(216, 167, 160, 0.08)');
      g.addColorStop(1, 'rgba(250, 247, 240, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }

    // Delicate marble veins
    ctx.lineCap = 'round';
    for (let v = 0; v < 9; v++) {
      ctx.beginPath();
      let x = (v * 63) % size;
      let y = 0;
      ctx.moveTo(x, y);
      for (let step = 1; step <= 16; step++) {
        y = (step / 16) * size;
        x += Math.sin(step * 0.9 + v * 1.7) * 18 + Math.cos(step * 0.4 + v) * 8;
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = v % 3 === 0 ? 'rgba(184, 137, 47, 0.07)' : 'rgba(198, 188, 170, 0.22)';
      ctx.lineWidth = v % 3 === 0 ? 1.1 : 1.6;
      ctx.stroke();
    }
    return toURL(c);
  }

  /** Draw a single detailed white rose onto a context */
  function paintWhiteRose(ctx, cx, cy, scale, rotation) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    // Outer leaves
    const leafAngles = [-2.4, -1.2, 0.5, 2.0];
    leafAngles.forEach((ang, idx) => {
      ctx.save();
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(18, 0);
      ctx.quadraticCurveTo(44, -16, 68, 0);
      ctx.quadraticCurveTo(44, 16, 18, 0);
      const lg = ctx.createLinearGradient(18, 0, 68, 0);
      lg.addColorStop(0, '#0b5d4b');
      lg.addColorStop(1, idx % 2 === 0 ? '#2f7a66' : '#1b6955');
      ctx.fillStyle = lg;
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.lineTo(60, 0);
      ctx.stroke();
      ctx.restore();
    });

    // Soft shadow behind petals
    const shadow = ctx.createRadialGradient(0, 4, 8, 0, 4, 48);
    shadow.addColorStop(0, 'rgba(155, 132, 124, 0.26)');
    shadow.addColorStop(1, 'rgba(155, 132, 124, 0)');
    ctx.fillStyle = shadow;
    ctx.beginPath();
    ctx.arc(0, 4, 48, 0, Math.PI * 2);
    ctx.fill();

    // Layered rose petals from outside in
    const rings = [
      { count: 7, r: 28, size: 22, c1: '#fffefb', c2: '#efe7dc' },
      { count: 6, r: 20, size: 17, c1: '#ffffff', c2: '#f3e9e2' },
      { count: 5, r: 12, size: 13, c1: '#fffdf9', c2: '#eed8d3' },
      { count: 4, r: 6, size: 9, c1: '#fffaf5', c2: '#e7c6c0' }
    ];

    rings.forEach((ring, rIdx) => {
      for (let i = 0; i < ring.count; i++) {
        const a = (i / ring.count) * Math.PI * 2 + rIdx * 0.45;
        ctx.save();
        ctx.rotate(a);
        ctx.translate(ring.r, 0);
        const pg = ctx.createRadialGradient(-ring.size * 0.2, 0, 2, 0, 0, ring.size);
        pg.addColorStop(0, ring.c1);
        pg.addColorStop(0.75, ring.c2);
        pg.addColorStop(1, 'rgba(216, 167, 160, 0.48)');
        ctx.fillStyle = pg;
        ctx.beginPath();
        ctx.ellipse(0, 0, ring.size * 0.85, ring.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(184, 137, 47, 0.16)';
        ctx.lineWidth = 0.7;
        ctx.stroke();
        ctx.restore();
      }
    });

    // Warm ivory/gold heart
    const heart = ctx.createRadialGradient(0, 0, 1, 0, 0, 8);
    heart.addColorStop(0, '#f3d9a4');
    heart.addColorStop(0.6, '#f6dfd8');
    heart.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = heart;
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  /** Draw a delicate jasmine star blossom */
  function paintJasmineBlossom(ctx, cx, cy, scale, rotation) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rotation);
    ctx.scale(scale, scale);

    const petals = 6;
    for (let i = 0; i < petals; i++) {
      ctx.save();
      ctx.rotate((i / petals) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(8, -6, 22, 0);
      ctx.quadraticCurveTo(8, 6, 0, 0);
      const g = ctx.createLinearGradient(0, 0, 22, 0);
      g.addColorStop(0, '#f9f3e6');
      g.addColorStop(0.3, '#ffffff');
      g.addColorStop(1, '#f4efe6');
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(200, 185, 160, 0.35)';
      ctx.lineWidth = 0.6;
      ctx.stroke();
      ctx.restore();
    }

    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = '#d8b363';
    ctx.fill();
    ctx.restore();
  }

  /** Corner floral spray combining white roses, jasmine blossoms & emerald leaves */
  function drawCornerSpray(variant) {
    const w = 320;
    const h = 320;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    if (variant === 'blurred-bg') {
      ctx.filter = 'blur(9px)';
    } else if (variant === 'blurred-fg') {
      ctx.filter = 'blur(5px)';
    }

    // Flowing emerald vine stems
    ctx.strokeStyle = '#0f5c4a';
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(12, 12);
    ctx.quadraticCurveTo(105, 45, 225, 32);
    ctx.moveTo(12, 12);
    ctx.quadraticCurveTo(42, 118, 28, 238);
    ctx.moveTo(22, 24);
    ctx.quadraticCurveTo(118, 102, 172, 178);
    ctx.stroke();

    // Small emerald leaves along stems
    const leaves = [
      [115, 38, 0.25, 0.9], [168, 37, -0.15, 0.8], [218, 34, 0.2, 0.7],
      [34, 124, 1.35, 0.9], [30, 180, 1.65, 0.8], [28, 230, 1.4, 0.65],
      [104, 96, 0.78, 0.85], [148, 146, 0.72, 0.72]
    ];
    leaves.forEach(([lx, ly, rot, sc]) => {
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.scale(sc, sc);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(16, -10, 34, 0);
      ctx.quadraticCurveTo(16, 10, 0, 0);
      ctx.fillStyle = '#1b6d58';
      ctx.fill();
      ctx.restore();
    });

    // Jasmine sprays
    paintJasmineBlossom(ctx, 138, 42, 1.15, 0.2);
    paintJasmineBlossom(ctx, 194, 34, 0.95, 0.7);
    paintJasmineBlossom(ctx, 244, 38, 0.78, 1.1);
    paintJasmineBlossom(ctx, 38, 146, 1.1, 0.5);
    paintJasmineBlossom(ctx, 32, 206, 0.92, 1.2);
    paintJasmineBlossom(ctx, 34, 256, 0.72, 0.4);
    paintJasmineBlossom(ctx, 146, 136, 1.0, 0.9);
    paintJasmineBlossom(ctx, 184, 184, 0.78, 0.3);

    // Main white roses
    paintWhiteRose(ctx, 64, 62, 1.18, 0.3);
    paintWhiteRose(ctx, 122, 88, 0.72, 1.1);
    paintWhiteRose(ctx, 78, 126, 0.68, -0.4);

    return toURL(c);
  }

  /** Small side rose & jasmine cluster */
  function drawEdgeCluster() {
    const c = makeCanvas(200, 220);
    const ctx = c.getContext('2d');
    ctx.strokeStyle = '#13604e';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(10, 110);
    ctx.quadraticCurveTo(60, 75, 110, 35);
    ctx.moveTo(10, 110);
    ctx.quadraticCurveTo(75, 135, 115, 185);
    ctx.stroke();

    paintJasmineBlossom(ctx, 98, 46, 1.0, 0.4);
    paintJasmineBlossom(ctx, 124, 30, 0.78, 1.1);
    paintJasmineBlossom(ctx, 102, 174, 0.95, 0.2);
    paintWhiteRose(ctx, 56, 108, 0.92, 0.5);
    return toURL(c);
  }

  /** Hanging ornate brass & emerald Mughal lantern */
  function drawBrassLantern() {
    const c = makeCanvas(140, 260);
    const ctx = c.getContext('2d');
    const cx = 70;

    // Chain
    ctx.strokeStyle = '#b8892f';
    ctx.lineWidth = 2.4;
    for (let y = 0; y < 74; y += 10) {
      ctx.beginPath();
      ctx.ellipse(cx, y + 5, 3, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Warm outer halo
    const halo = ctx.createRadialGradient(cx, 152, 6, cx, 152, 66);
    halo.addColorStop(0, 'rgba(255, 222, 145, 0.55)');
    halo.addColorStop(0.5, 'rgba(232, 185, 86, 0.16)');
    halo.addColorStop(1, 'rgba(232, 185, 86, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(cx, 152, 66, 0, Math.PI * 2);
    ctx.fill();

    // Brass dome top
    const brass = ctx.createLinearGradient(cx - 32, 80, cx + 32, 180);
    brass.addColorStop(0, '#e2be6c');
    brass.addColorStop(0.5, '#b8892f');
    brass.addColorStop(1, '#7c5716');

    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(cx, 74);
    ctx.quadraticCurveTo(cx + 28, 92, cx + 30, 114);
    ctx.lineTo(cx - 30, 114);
    ctx.quadraticCurveTo(cx - 28, 92, cx, 74);
    ctx.fill();

    // Glowing glass body
    const glass = ctx.createRadialGradient(cx, 150, 4, cx, 150, 36);
    glass.addColorStop(0, '#fff9df');
    glass.addColorStop(0.45, '#f6d178');
    glass.addColorStop(1, '#c68a2c');
    ctx.fillStyle = glass;
    ctx.beginPath();
    ctx.moveTo(cx - 26, 114);
    ctx.lineTo(cx + 26, 114);
    ctx.lineTo(cx + 20, 186);
    ctx.lineTo(cx - 20, 186);
    ctx.closePath();
    ctx.fill();

    // Brass lattice ribs over glass
    ctx.strokeStyle = '#8b621c';
    ctx.lineWidth = 2;
    ctx.strokeRect(cx - 24, 114, 48, 72);
    ctx.beginPath();
    ctx.moveTo(cx, 114);
    ctx.lineTo(cx, 186);
    ctx.moveTo(cx - 12, 114);
    ctx.lineTo(cx - 10, 186);
    ctx.moveTo(cx + 12, 114);
    ctx.lineTo(cx + 10, 186);
    ctx.stroke();

    // Bottom finial & tassel
    ctx.fillStyle = brass;
    ctx.beginPath();
    ctx.moveTo(cx - 22, 186);
    ctx.lineTo(cx + 22, 186);
    ctx.lineTo(cx, 206);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, 212, 4, 0, Math.PI * 2);
    ctx.fill();

    return toURL(c);
  }

  /** Pre-rendered petals for falling animation & scroll burst */
  function drawPetal(type) {
    const c = makeCanvas(44, 44);
    const ctx = c.getContext('2d');
    ctx.translate(22, 22);
    if (type === 'rose') {
      const g = ctx.createRadialGradient(-4, -4, 2, 0, 0, 16);
      g.addColorStop(0, '#fff4f2');
      g.addColorStop(0.65, '#e8bfb8');
      g.addColorStop(1, '#d8a7a0');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, -14);
      ctx.bezierCurveTo(14, -14, 16, 8, 0, 14);
      ctx.bezierCurveTo(-15, 8, -14, -14, 0, -14);
      ctx.fill();
    } else if (type === 'jasmine') {
      ctx.fillStyle = '#fffdf8';
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(9, -2, 0, 15);
      ctx.quadraticCurveTo(-9, -2, 0, -15);
      ctx.fill();
    } else {
      // Gold dust flake
      const g = ctx.createRadialGradient(0, 0, 1, 0, 0, 10);
      g.addColorStop(0, '#fff7cc');
      g.addColorStop(0.5, '#d8b363');
      g.addColorStop(1, 'rgba(184,137,47,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
    }
    return toURL(c);
  }

  /** Mughal Garden style illustrated scene for each of the 3 wedding festivities */
  function drawMughalScene(kind) {
    const w = 480;
    const h = 320;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    if (kind === 'mangalkrutya') {
      // Warm sunlit saffron-ivory garden with marigold garlands
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#fdf2d6');
      bg.addColorStop(0.55, '#f6dfb0');
      bg.addColorStop(1, '#d9eadf');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Garden pavilion silhouette
      ctx.fillStyle = 'rgba(11, 93, 75, 0.14)';
      ctx.beginPath();
      ctx.moveTo(60, h);
      ctx.lineTo(60, 145);
      ctx.quadraticCurveTo(240, 75, 420, 145);
      ctx.lineTo(420, h);
      ctx.closePath();
      ctx.fill();

      // Marigold garlands draped in arches
      for (let strand = 0; strand < 5; strand++) {
        const xBase = 55 + strand * 92;
        for (let t = 0; t <= 1; t += 0.12) {
          const mx = xBase + t * 88;
          const my = 40 + Math.sin(t * Math.PI) * 75 + (strand % 2) * 14;
          ctx.beginPath();
          ctx.arc(mx, my, 10, 0, Math.PI * 2);
          ctx.fillStyle = t * 10 % 2 < 1 ? '#f29f24' : '#f7c143';
          ctx.fill();
        }
      }

      // Brass urli with floating marigolds
      ctx.fillStyle = '#b8892f';
      ctx.beginPath();
      ctx.ellipse(240, 250, 95, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e7f1ec';
      ctx.beginPath();
      ctx.ellipse(240, 245, 82, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      for (let i = -3; i <= 3; i++) {
        ctx.beginPath();
        ctx.arc(240 + i * 20, 244 + (i % 2) * 4, 8, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#f08c1a' : '#f7c43e';
        ctx.fill();
      }
    } else if (kind === 'bibaha') {
      // Twilight Mughal courtyard with floral mandap and sacred fire
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#143f35');
      bg.addColorStop(0.55, '#2b5d4e');
      bg.addColorStop(1, '#583f36');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Stars
      ctx.fillStyle = 'rgba(255, 240, 195, 0.7)';
      for (let s = 0; s < 24; s++) {
        ctx.beginPath();
        ctx.arc((s * 73) % w, (s * 41) % 130, (s % 2) + 1, 0, Math.PI * 2);
        ctx.fill();
      }

      // Mandap pillars & scalloped dome
      ctx.strokeStyle = '#d8b363';
      ctx.lineWidth = 4;
      ctx.strokeRect(110, 115, 260, 185);
      ctx.fillStyle = 'rgba(184, 137, 47, 0.25)';
      ctx.beginPath();
      ctx.moveTo(96, 115);
      ctx.quadraticCurveTo(240, 32, 384, 115);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Floral drapes in rose & ivory
      for (let i = 0; i < 16; i++) {
        ctx.beginPath();
        ctx.arc(118 + i * 16.5, 118 + Math.sin(i * 0.8) * 10, 7, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? '#d8a7a0' : '#faf3e8';
        ctx.fill();
      }

      // Sacred fire glow in center
      const fireGlow = ctx.createRadialGradient(240, 240, 6, 240, 240, 95);
      fireGlow.addColorStop(0, 'rgba(255, 224, 135, 0.95)');
      fireGlow.addColorStop(0.4, 'rgba(240, 132, 42, 0.45)');
      fireGlow.addColorStop(1, 'rgba(240, 132, 42, 0)');
      ctx.fillStyle = fireGlow;
      ctx.beginPath();
      ctx.arc(240, 240, 95, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffdf7e';
      ctx.beginPath();
      ctx.moveTo(240, 195);
      ctx.quadraticCurveTo(264, 232, 240, 258);
      ctx.quadraticCurveTo(216, 232, 240, 195);
      ctx.fill();
    } else {
      // Grand banquet & glowing lanterns under royal emerald night
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#07362b');
      bg.addColorStop(0.6, '#0b5d4b');
      bg.addColorStop(1, '#1d4d40');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Mughal arcade silhouettes
      ctx.strokeStyle = 'rgba(216, 179, 99, 0.45)';
      ctx.lineWidth = 2.5;
      for (let a = 0; a < 3; a++) {
        const ax = 40 + a * 135;
        ctx.beginPath();
        ctx.moveTo(ax, 270);
        ctx.lineTo(ax, 130);
        ctx.quadraticCurveTo(ax + 65, 78, ax + 130, 130);
        ctx.lineTo(ax + 130, 270);
        ctx.stroke();
      }

      // Hanging lanterns inside arches
      [105, 240, 375].forEach((lx, idx) => {
        const ly = idx === 1 ? 128 : 148;
        const lg = ctx.createRadialGradient(lx, ly, 4, lx, ly, 58);
        lg.addColorStop(0, 'rgba(255, 235, 165, 0.9)');
        lg.addColorStop(0.5, 'rgba(216, 179, 99, 0.25)');
        lg.addColorStop(1, 'rgba(216, 179, 99, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(lx, ly, 58, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#d8b363';
        ctx.beginPath();
        ctx.moveTo(lx, 75);
        ctx.lineTo(lx, ly - 14);
        ctx.stroke();

        ctx.fillStyle = '#ffe594';
        ctx.fillRect(lx - 9, ly - 14, 18, 28);
      });

      // Banquet tables / floral runner
      ctx.fillStyle = 'rgba(250, 245, 234, 0.88)';
      ctx.fillRect(52, 250, 376, 36);
      ctx.fillStyle = '#d8a7a0';
      ctx.fillRect(52, 244, 376, 8);
    }

    // Soft dreamy watercolor/blur finish baked ONCE into the image
    const out = makeCanvas(w, h);
    const octx = out.getContext('2d');
    octx.filter = 'blur(3.5px)';
    octx.drawImage(c, -6, -6, w + 12, h + 12);
    return toURL(out);
  }

  /** Pre-render soft blurred copy of hero photo 1 so we never animate blur on a huge area */
  function createBlurredHeroPhoto(img) {
    const w = 720;
    const h = 1100;
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');

    // Cover crop
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    const dx = (w - dw) / 2;
    const dy = (h - dh) / 2;

    ctx.filter = 'blur(4px) saturate(0.92)';
    ctx.drawImage(img, dx - 8, dy - 8, dw + 16, dh + 16);
    return toURL(c);
  }

  async function buildAllAssets() {
    const [
      marbleTile,
      cornerRose,
      blurredBgRose,
      blurredFgRose,
      edgeCluster,
      brassLantern,
      petalRose,
      petalJasmine,
      goldDust,
      sceneMangal,
      sceneBibaha,
      sceneReception
    ] = await Promise.all([
      drawMarbleTile(),
      drawCornerSpray('crisp'),
      drawCornerSpray('blurred-bg'),
      drawCornerSpray('blurred-fg'),
      drawEdgeCluster(),
      drawBrassLantern(),
      drawPetal('rose'),
      drawPetal('jasmine'),
      drawPetal('gold'),
      drawMughalScene('mangalkrutya'),
      drawMughalScene('bibaha'),
      drawMughalScene('reception')
    ]);

    return {
      marbleTile,
      cornerRose,
      blurredBgRose,
      blurredFgRose,
      edgeCluster,
      brassLantern,
      petalRose,
      petalJasmine,
      goldDust,
      sceneMangal,
      sceneBibaha,
      sceneReception
    };
  }

  global.WeddingAssets = {
    buildAllAssets,
    createBlurredHeroPhoto
  };
})(window);
