// 3D Diamond-Art Tulip Bouquet rendered procedurally on <canvas> at 60fps.
// Uses offscreen bead sprite caching + 3D rotation & depth sorting + top-left lighting.

(function () {
  let animId = null;
  let startTime = 0;

  // Offscreen bead cache: key = hexColor -> HTMLCanvasElement (6x6px)
  const beadCache = new Map();

  function getBeadSprite(hex, size) {
    const key = `${hex}_${size}`;
    if (beadCache.has(key)) return beadCache.get(key);

    const c = document.createElement('canvas');
    c.width = size + 1;
    c.height = size + 1;
    const g = c.getContext('2d');

    g.fillStyle = hex;
    g.fillRect(0, 0, size, size);

    // Top-left bevel highlight
    g.fillStyle = 'rgba(255, 255, 255, 0.42)';
    g.fillRect(0, 0, size, 1.2);
    g.fillRect(0, 0, 1.2, size);

    // Tiny diamond sparkle dot
    g.fillStyle = 'rgba(255, 255, 255, 0.85)';
    g.fillRect(1, 1, 1.4, 1.4);

    // Bottom-right shadow
    g.fillStyle = 'rgba(0, 0, 0, 0.28)';
    g.fillRect(0, size - 1, size, 1);
    g.fillRect(size - 1, 0, 1, size);

    beadCache.set(key, c);
    return c;
  }

  function shadeColor(baseHex, nx, ny, nz) {
    // Light direction from top-left-front (-0.55, -0.65, 0.52)
    const dot = Math.max(-0.4, Math.min(1, nx * -0.55 + ny * -0.65 + nz * 0.52));
    const factor = 0.72 + dot * 0.36;

    const r = parseInt(baseHex.slice(1, 3), 16);
    const g = parseInt(baseHex.slice(3, 5), 16);
    const b = parseInt(baseHex.slice(5, 7), 16);

    const nr = Math.min(255, Math.max(0, Math.round(r * factor)));
    const ng = Math.min(255, Math.max(0, Math.round(g * factor)));
    const nb = Math.min(255, Math.max(0, Math.round(b * factor)));

    return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
  }

  function buildBouquetPoints() {
    const points = [];
    const step = 4.4;

    // 1. Kraft / burlap V-cone wrapper (y: 45 to 175)
    for (let y = 45; y <= 172; y += step) {
      const t = (y - 45) / 127;
      // Flared bottom below y = 135
      const radius = y < 135 ? 74 * (1 - t * 0.65) : 26 + (y - 135) * 0.65;
      const circumference = Math.max(12, Math.floor((Math.PI * 2 * radius) / step));
      for (let i = 0; i < circumference; i++) {
        const angle = (i / circumference) * Math.PI * 2;
        if (Math.sin(angle) < -0.25 && y < 70) continue; // open front top edge
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius * 0.65;
        const isRim = y < 54 && (i % 3 === 0);
        const base = isRim ? '#d6b489' : (i + Math.floor(y)) % 2 === 0 ? '#b99063' : '#a87d50';
        points.push({
          part: 'wrapper',
          x,
          y,
          z,
          color: shadeColor(base, Math.cos(angle), -0.2, Math.sin(angle)),
          progressY: 1 - t, // bottom-to-top
        });
      }
    }

    // 2. Green stems & leaves (y: -45 to 60)
    const stemOffsets = [-36, -24, -12, 0, 12, 24, 36, -18, 18];
    stemOffsets.forEach((sx, idx) => {
      const zBase = (idx % 3 - 1) * 14;
      for (let y = 55; y >= -48; y -= step) {
        const t = (55 - y) / 103;
        const x = sx * (0.25 + 0.75 * t);
        points.push({
          part: 'stem',
          x,
          y,
          z: zBase,
          color: shadeColor('#4c7c48', -0.2, -0.3, 0.8),
          progress: t,
        });
      }

      // Broad tulip leaf
      const leafDir = idx % 2 === 0 ? -1 : 1;
      for (let ly = 0; ly < 48; ly += step) {
        const w = Math.sin((ly / 48) * Math.PI) * 12;
        for (let lx = -w; lx <= w; lx += step) {
          points.push({
            part: 'stem',
            x: sx * 0.65 + leafDir * (12 + ly * 0.45) + lx * 0.4,
            y: 38 - ly * 0.95,
            z: zBase + 6,
            color: shadeColor(ly < 18 ? '#3e6d3b' : '#5e9258', leafDir * 0.4, -0.5, 0.6),
            progress: ly / 48,
          });
        }
      }
    });

    // Small greenish-white baby's breath accents
    const breathCenters = [
      [-58, -42, 16],
      [56, -40, 14],
      [-26, -78, -12],
      [28, -76, -10],
      [0, -92, 18],
    ];
    breathCenters.forEach(([bx, by, bz]) => {
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        points.push({
          part: 'stem',
          x: bx + Math.cos(a) * 6,
          y: by + Math.sin(a) * 6,
          z: bz + Math.sin(a * 2) * 4,
          color: k % 2 === 0 ? '#eef7eb' : '#d6ebd2',
          progress: 0.9,
        });
      }
    });

    // 3. 15 Pink Tulips arranged in a dome
    const tulipPositions = [
      [0, -95, 6],
      [-24, -88, 16],
      [24, -88, 16],
      [-46, -74, 12],
      [46, -74, 12],
      [-14, -68, 28],
      [16, -68, 28],
      [-38, -56, 24],
      [38, -56, 24],
      [0, -50, 34],
      [-56, -50, 4],
      [56, -50, 4],
      [-22, -98, -12],
      [22, -98, -12],
      [0, -104, -18],
    ];

    tulipPositions.forEach(([tx, ty, tz], tIdx) => {
      const tilt = tx * 0.004;
      for (let py = -18; py <= 14; py += step) {
        const normY = (py + 18) / 32; // 0 = top, 1 = bottom
        const cupR = Math.sin(normY * Math.PI * 0.82 + 0.3) * 14;
        const ringCount = Math.max(6, Math.floor((Math.PI * 2 * cupR) / step));
        for (let i = 0; i < ringCount; i++) {
          const a = (i / ringCount) * Math.PI * 2;
          const lx = Math.cos(a) * cupR;
          const lz = Math.sin(a) * cupR * 0.85;
          const rx = lx * Math.cos(tilt) - py * Math.sin(tilt);
          const ry = lx * Math.sin(tilt) + py * Math.cos(tilt);

          // Layered petal colors + pale rim
          let base = '#e2647c';
          if (normY < 0.22) base = '#f2b6bd';
          else if (Math.sin(a * 3) > 0.4 || normY > 0.72) base = '#c63d5a';

          points.push({
            part: 'tulip',
            tx,
            ty,
            tz,
            x: tx + rx,
            y: ty + ry,
            z: tz + lz,
            lx: rx,
            ly: ry,
            lz,
            tulipIdx: tIdx,
            color: shadeColor(base, Math.cos(a), -0.35, Math.sin(a)),
          });
        }
      }
    });

    // 4. Pink Ribbon at the neck (y: 44 to 112)
    // Neck band + knot
    for (let x = -28; x <= 28; x += step) {
      for (let y = 46; y <= 54; y += step) {
        points.push({
          part: 'ribbon',
          x,
          y,
          z: 48,
          color: shadeColor('#f28ca6', 0, -0.3, 0.9),
        });
      }
    }
    // Two loops
    [-1, 1].forEach((dir) => {
      for (let a = 0; a < Math.PI * 2; a += 0.28) {
        const lx = dir * (16 + Math.cos(a) * 14);
        const ly = 48 + Math.sin(a) * 9;
        points.push({
          part: 'ribbon',
          x: lx,
          y: ly,
          z: 51,
          color: shadeColor('#f7acc0', dir * 0.2, -0.4, 0.8),
        });
      }
      // Two long flowing tails
      for (let t = 0; t < 62; t += step) {
        const x = dir * (6 + t * 0.34);
        const y = 54 + t;
        points.push({
          part: 'ribbon',
          x,
          y,
          z: 50,
          color: shadeColor('#e87895', dir * 0.2, -0.2, 0.85),
        });
      }
    });

    return points;
  }

  window.startFlowerBouquetAnimation = function () {
    const canvas = document.getElementById('flower-canvas');
    if (!canvas) return;
    if (animId) cancelAnimationFrame(animId);

    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = canvas.clientWidth || 400;
    const height = canvas.clientHeight || 440;
    canvas.width = width * dpr;
    canvas.height = height * dpr;

    const points = buildBouquetPoints();
    const beadSize = 4;

    // Floating background beads & falling pink petals
    const strayBeads = Array.from({ length: 45 }, (_, i) => ({
      x: (Math.random() - 0.5) * width * 0.85,
      y: (Math.random() - 0.5) * height * 0.85,
      vx: (Math.random() - 0.5) * 0.5,
      vy: -0.35 - Math.random() * 0.6,
      color: ['#f2b6bd', '#e2647c', '#f5d77a', '#d6b489'][i % 4],
    }));

    const fallingPetals = Array.from({ length: 18 }, (_, i) => ({
      x: (Math.random() - 0.5) * width * 0.9,
      y: -height * 0.5 - Math.random() * height * 0.6,
      vy: 0.7 + Math.random() * 0.8,
      swayAmp: 12 + Math.random() * 14,
      phase: i * 0.9,
      size: 4 + (i % 3) * 1.5,
      color: i % 2 === 0 ? '#f2b6bd' : '#e2647c',
    }));

    startTime = performance.now();

    function frame(now) {
      const elapsed = (now - startTime) / 1000;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cx = width * 0.5;
      const cy = height * 0.54;
      const scale = Math.min(width / 290, height / 340);

      // Diagonal warm spotlight from top-left after assembly
      if (elapsed > 1.2) {
        const spotAlpha = Math.min(0.24, (elapsed - 1.2) * 0.08);
        const grad = ctx.createLinearGradient(0, 0, width * 0.78, height * 0.88);
        grad.addColorStop(0, `rgba(255, 225, 175, ${spotAlpha})`);
        grad.addColorStop(0.55, `rgba(245, 190, 150, ${spotAlpha * 0.35})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }

      // Gentle ±8 deg bouquet sway after 3.5s
      const swayAngle = elapsed > 3.5 ? Math.sin((elapsed - 3.5) * 0.95) * (8 * Math.PI / 180) : 0;
      const cosA = Math.cos(swayAngle);
      const sinA = Math.sin(swayAngle);

      // 0-0.5s: stray beads floating in
      if (elapsed < 3.6) {
        const strayAlpha = elapsed < 0.5 ? elapsed * 2 : Math.max(0, 1 - (elapsed - 0.5) * 0.4);
        ctx.globalAlpha = strayAlpha;
        for (const b of strayBeads) {
          b.x += b.vx;
          b.y += b.vy;
          const sprite = getBeadSprite(b.color, beadSize);
          ctx.drawImage(sprite, cx + b.x, cy + b.y);
        }
        ctx.globalAlpha = 1;
      }

      const projected = [];

      for (let i = 0; i < points.length; i++) {
        const p = points[i];
        let px = p.x;
        let py = p.y;
        let pz = p.z;
        let alpha = 1;

        if (p.part === 'wrapper') {
          if (elapsed < 0.5) continue;
          const wp = Math.min(1, (elapsed - 0.5) / 0.55);
          if (p.progressY > wp) continue;
          alpha = Math.min(1, (wp - p.progressY) * 6 + 0.35);
        } else if (p.part === 'stem') {
          if (elapsed < 1.0) continue;
          const sp = Math.min(1, (elapsed - 1.0) / 1.0);
          if (p.progress > sp) continue;
        } else if (p.part === 'tulip') {
          if (elapsed < 1.5) continue;
          const tp = Math.min(1, Math.max(0, (elapsed - (1.5 + p.tulipIdx * 0.045)) / 0.85));
          const ease = 1 - Math.pow(1 - tp, 3);
          const dropY = (1 - ease) * -120;
          const bloomScale = 0.65 + 0.35 * ease;
          px = p.tx + p.lx * bloomScale;
          py = p.ty + p.ly * bloomScale + dropY;
          pz = p.tz + p.lz * bloomScale;
          alpha = ease;
        } else if (p.part === 'ribbon') {
          if (elapsed < 3.0) continue;
          alpha = Math.min(1, (elapsed - 3.0) / 0.5);
        }

        // Rotate gently around bouquet neck
        const rx = px * cosA - pz * sinA;
        const rz = px * sinA + pz * cosA;
        const perspective = 420 / (420 - rz);

        projected.push({
          sx: cx + rx * scale * perspective,
          sy: cy + py * scale * perspective,
          z: rz,
          color: p.color,
          alpha,
        });
      }

      // Depth sort back-to-front
      projected.sort((a, b) => a.z - b.z);

      for (let i = 0; i < projected.length; i++) {
        const pt = projected[i];
        ctx.globalAlpha = pt.alpha;
        const sprite = getBeadSprite(pt.color, beadSize);
        ctx.drawImage(sprite, pt.sx - beadSize / 2, pt.sy - beadSize / 2);
      }
      ctx.globalAlpha = 1;

      // Falling pink petals loop after 3.2s
      if (elapsed > 3.2) {
        for (const fp of fallingPetals) {
          fp.y += fp.vy;
          if (fp.y > height * 0.55) {
            fp.y = -height * 0.55;
            fp.x = (Math.random() - 0.5) * width * 0.9;
          }
          const fx = cx + fp.x + Math.sin(elapsed * 1.4 + fp.phase) * fp.swayAmp;
          const fy = cy + fp.y;
          ctx.fillStyle = fp.color;
          ctx.globalAlpha = 0.78;
          ctx.beginPath();
          ctx.ellipse(fx, fy, fp.size, fp.size * 0.6, elapsed + fp.phase, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      animId = requestAnimationFrame(frame);
    }

    animId = requestAnimationFrame(frame);
  };

  window.stopFlowerBouquetAnimation = function () {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
  };
})();
