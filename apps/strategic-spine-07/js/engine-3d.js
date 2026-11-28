/* ==========================================================================
   محرك التجسيم الهادئ (نسخة ٠٣) — البلورة الخزفية البيضاء للمدخل والعقد المركزية
   Pure Monochrome Porcelain + Whisper Silver + Electric Synaptic Shimmer
   ========================================================================== */

window.SpineEngine3D = (function () {
  function createRng(seed) {
    return function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const rand = createRng(7104);

  function buildOrigamiCrystal() {
    const phi = (1 + Math.sqrt(5)) / 2;
    const baseVerts = [
      [-1,  phi, 0], [ 1,  phi, 0], [-1, -phi, 0], [ 1, -phi, 0],
      [0, -1,  phi], [0,  1,  phi], [0, -1, -phi], [0,  1, -phi],
      [ phi, 0, -1], [ phi, 0,  1], [-phi, 0, -1], [-phi, 0,  1]
    ].map(v => {
      const len = Math.hypot(v[0], v[1], v[2]);
      return [v[0] / len, v[1] / len, v[2] / len];
    });

    const faces = [
      [0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],
      [1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],
      [3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
      [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]
    ];

    const cache = {};
    const verts = baseVerts.slice();

    function mid(a, b) {
      const k = a < b ? a + '_' + b : b + '_' + a;
      if (cache[k] !== undefined) return cache[k];
      const va = verts[a], vb = verts[b];
      const mx = (va[0] + vb[0]) * 0.5;
      const my = (va[1] + vb[1]) * 0.5;
      const mz = (va[2] + vb[2]) * 0.5;
      const len = Math.hypot(mx, my, mz);
      const idx = verts.length;
      verts.push([mx / len, my / len, mz / len]);
      cache[k] = idx;
      return idx;
    }

    const sub = [];
    for (let i = 0; i < faces.length; i++) {
      const f = faces[i];
      const a = mid(f[0], f[1]);
      const b = mid(f[1], f[2]);
      const c = mid(f[2], f[0]);
      sub.push([f[0], a, c], [f[1], b, a], [f[2], c, b], [a, b, c]);
    }

    const displaced = verts.map((v, idx) => {
      const fold = Math.sin(v[0] * 4.8 + v[1] * 3.4) * Math.cos(v[2] * 4.1 - idx * 0.25);
      const tier = (idx % 3 === 0) ? 1.15 : (idx % 3 === 1 ? 0.86 : 0.98);
      const r = tier + fold * 0.12;
      return [v[0] * r, v[1] * r, v[2] * r];
    });

    return { verts: displaced, faces: sub };
  }

  function buildPlexus(count, radiusMin, radiusSpan) {
    const nodes = [];
    const nCount = count || 22;
    const rMin = radiusMin || 1.45;
    const rSpan = radiusSpan || 0.85;
    for (let i = 0; i < nCount; i++) {
      const u = rand() * 2 - 1;
      const theta = rand() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      const rad = rMin + rand() * rSpan;
      nodes.push({
        pos: [s * Math.cos(theta) * rad, u * rad * 0.84, s * Math.sin(theta) * rad],
        size: i < 4 ? 2.6 : 1.55,
        crimson: i < 2,
        electric: i >= 2 && i < 5,
        phase: rand() * Math.PI * 2
      });
    }

    const edges = [];
    for (let i = 0; i < nCount; i++) {
      for (let j = i + 1; j < nCount; j++) {
        const a = nodes[i].pos, b = nodes[j].pos;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
        if (d < 1.62 && edges.length < 34) edges.push([i, j]);
      }
    }
    return { nodes, edges };
  }

  const crystal = buildOrigamiCrystal();
  const plexus = buildPlexus(22, 1.45, 0.85);
  const miniPlexus = buildPlexus(14, 1.32, 0.52);

  function rot3(p, rx, ry, rz) {
    const cy = Math.cos(ry), sy = Math.sin(ry);
    const x1 = p[0] * cy + p[2] * sy;
    const z1 = -p[0] * sy + p[2] * cy;
    const cx = Math.cos(rx), sx = Math.sin(rx);
    const y2 = p[1] * cx - z1 * sx;
    const z2 = p[1] * sx + z1 * cx;
    const cz = Math.cos(rz), sz = Math.sin(rz);
    return [x1 * cz - y2 * sz, x1 * sz + y2 * cz, z2];
  }

  // ١. مجسم شاشة المدخل الرئيسي (كما اعتُمد بنقائه التام)
  function renderCore(ctx, opts) {
    const {
      cx, cy, baseRadius, time, mouseX, mouseY,
      crystalOpacity, dialOpacity, dialProgress
    } = opts;

    if (crystalOpacity <= 0.01) return;

    const ry = time * 0.18 + mouseX * 0.35;
    const rx = -0.20 + Math.sin(time * 0.28) * 0.09 + mouseY * 0.26;
    const rz = Math.cos(time * 0.16) * 0.05;
    const floatY = Math.sin(time * 1.1) * 4.5;
    const centerY = cy + floatY;
    const fov = 540;

    // 1. Soft Studio Contact Shadow
    const shadowY = cy + baseRadius * 1.44;
    const shadowRx = baseRadius * 0.88;
    const shadowRy = baseRadius * 0.13;
    ctx.save();
    ctx.translate(cx, shadowY);
    ctx.scale(1, shadowRy / shadowRx);
    const sGrad = ctx.createRadialGradient(0, 0, 2, 0, 0, shadowRx);
    sGrad.addColorStop(0, `rgba(15, 23, 42, ${0.075 * crystalOpacity})`);
    sGrad.addColorStop(0.6, `rgba(15, 23, 42, ${0.025 * crystalOpacity})`);
    sGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(0, 0, shadowRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Gossamer Plexus Lines
    const projNodes = plexus.nodes.map(n => {
      const w = 1 + Math.sin(time * 0.75 + n.phase) * 0.03;
      const p3 = rot3([n.pos[0] * w, n.pos[1] * w, n.pos[2] * w], rx * 0.8, -ry * 0.65, rz);
      const sc = fov / (fov + p3[2] * baseRadius);
      return {
        x: cx + p3[0] * baseRadius * sc,
        y: centerY + p3[1] * baseRadius * sc,
        z: p3[2],
        sc,
        node: n
      };
    });

    ctx.save();
    ctx.lineWidth = 0.6;
    for (let i = 0; i < plexus.edges.length; i++) {
      const [ia, ib] = plexus.edges[i];
      const pa = projNodes[ia], pb = projNodes[ib];
      const a = Math.max(0.025, Math.min(0.11, 0.075 - (pa.z + pb.z) * 0.02)) * crystalOpacity;
      ctx.strokeStyle = `rgba(15, 23, 42, ${a})`;
      ctx.beginPath();
      ctx.moveTo(pa.x, pa.y);
      ctx.lineTo(pb.x, pb.y);
      ctx.stroke();
    }
    ctx.restore();

    // 3. 3D Faceted White Porcelain Crystal
    const rVerts = crystal.verts.map(v => {
      const p3 = rot3(v, rx, ry, rz);
      const sc = fov / (fov + p3[2] * baseRadius);
      return {
        x: cx + p3[0] * baseRadius * sc,
        y: centerY + p3[1] * baseRadius * sc,
        rx: p3[0], ry: p3[1], rz: p3[2]
      };
    });

    const lx = -0.45, ly = -0.68, lz = -0.56;
    const tris = [];
    for (let i = 0; i < crystal.faces.length; i++) {
      const [i0, i1, i2] = crystal.faces[i];
      const v0 = rVerts[i0], v1 = rVerts[i1], v2 = rVerts[i2];
      const cross = (v1.x - v0.x) * (v2.y - v0.y) - (v1.y - v0.y) * (v2.x - v0.x);
      if (cross > 0) continue;

      const ax = v1.rx - v0.rx, ay = v1.ry - v0.ry, az = v1.rz - v0.rz;
      const bx = v2.rx - v0.rx, by = v2.ry - v0.ry, bz = v2.rz - v0.rz;
      let nx = ay * bz - az * by;
      let ny = az * bx - ax * bz;
      let nz = ax * by - ay * bx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;

      const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
      tris.push({ v0, v1, v2, ndotl, avgZ: (v0.rz + v1.rz + v2.rz) / 3 });
    }

    tris.sort((a, b) => b.avgZ - a.avgZ);

    ctx.save();
    for (let i = 0; i < tris.length; i++) {
      const t = tris[i];
      const shade = Math.min(1, 0.30 + t.ndotl * 0.70);
      const r = Math.round(228 + shade * 27);
      const g = Math.round(233 + shade * 22);
      const b = Math.round(242 + shade * 13);

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.88 * crystalOpacity})`;
      ctx.strokeStyle = `rgba(148, 163, 184, ${0.20 * crystalOpacity})`;
      ctx.lineWidth = 0.5;
      ctx.beginPath();
      ctx.moveTo(t.v0.x, t.v0.y);
      ctx.lineTo(t.v1.x, t.v1.y);
      ctx.lineTo(t.v2.x, t.v2.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();

    // 4. Subtle Plexus Pin-Dots
    ctx.save();
    for (let i = 0; i < projNodes.length; i++) {
      const p = projNodes[i];
      const r = Math.max(1.2, p.node.size * p.sc);
      const a = Math.max(0.18, Math.min(0.88, 0.8 - p.z * 0.2)) * crystalOpacity;
      if (p.node.crimson) {
        ctx.fillStyle = `rgba(185, 28, 28, ${a})`;
      } else if (p.node.electric) {
        ctx.fillStyle = `rgba(14, 165, 233, ${0.72 * a})`;
      } else {
        ctx.fillStyle = `rgba(148, 163, 184, ${0.45 * a})`;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 5. Whisper-Thin Monochrome Optical Scale around Core
    if (dialOpacity > 0.01) {
      const dialR = baseRadius * 1.46;
      ctx.save();
      ctx.translate(cx, cy);

      const veil = ctx.createRadialGradient(0, 0, 8, 0, 0, dialR * 0.85);
      veil.addColorStop(0, `rgba(255, 255, 255, ${0.78 * dialOpacity})`);
      veil.addColorStop(0.72, `rgba(255, 255, 255, ${0.32 * dialOpacity})`);
      veil.addColorStop(1, 'rgba(255, 255, 255, 0)');
      ctx.fillStyle = veil;
      ctx.beginPath();
      ctx.arc(0, 0, dialR * 0.85, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(15, 23, 42, ${0.075 * dialOpacity})`;
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, dialR, 0, Math.PI * 2);
      ctx.stroke();

      const ticks = 72;
      for (let i = 0; i < ticks; i++) {
        const ang = (i / ticks) * Math.PI * 2 - Math.PI / 2;
        const major = i % 12 === 0;
        const rIn = dialR + 3;
        const rOut = dialR + (major ? 8 : 5);
        ctx.strokeStyle = `rgba(15, 23, 42, ${(major ? 0.22 : 0.09) * dialOpacity})`;
        ctx.lineWidth = major ? 0.9 : 0.6;
        ctx.beginPath();
        ctx.moveTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn);
        ctx.lineTo(Math.cos(ang) * rOut, Math.sin(ang) * rOut);
        ctx.stroke();
      }

      if (dialProgress > 0.005) {
        ctx.strokeStyle = `rgba(15, 23, 42, ${0.42 * dialOpacity})`;
        ctx.lineWidth = 1.25;
        ctx.beginPath();
        ctx.arc(0, 0, dialR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * dialProgress);
        ctx.stroke();
      }

      ctx.restore();
    }
  }

  // ٢. رسم المجسم البلوري ثلاثي الأبعاد للعقد المركزية داخل الفضاء العصبي!
  function renderNodeCrystal(ctx, opts) {
    const {
      cx, cy, radius, time, phaseOffset = 0,
      opacity = 1, locked = false, selected = false,
      hovered = false, pulseIntensity = 0, electricJolt = 0
    } = opts;

    if (opacity <= 0.02 || radius < 6) return;

    const speedMul = locked ? 0.06 : 0.22;
    const ry = time * speedMul + phaseOffset;
    const rx = -0.22 + Math.sin(time * 0.32 + phaseOffset) * 0.08;
    const rz = Math.cos(time * 0.19 + phaseOffset) * 0.04;

    // اهتزاز الشرارة الكهربائية الخفيف + نبضة التمدد القلبية
    const joltX = electricJolt > 0.01 ? (Math.sin(time * 62 + phaseOffset * 7) * 1.45 * electricJolt) : 0;
    const joltY = electricJolt > 0.01 ? (Math.cos(time * 57 + phaseOffset * 5) * 1.25 * electricJolt) : 0;
    const beatScale = 1 + pulseIntensity * 0.075 + (selected ? 0.08 : (hovered ? 0.045 : 0));
    const effR = radius * beatScale;
    const drawX = cx + joltX;
    const drawY = cy + joltY;
    const fov = 340;

    ctx.save();

    // هالة كهربائية زرقاء ناعمة لحظة مرور النبضة أو التحديد
    if (!locked && (pulseIntensity > 0.02 || electricJolt > 0.02 || selected)) {
      const glowStrength = Math.min(0.32, pulseIntensity * 0.24 + electricJolt * 0.22 + (selected ? 0.10 : 0)) * opacity;
      const haloR = effR * 2.05;
      const eGrad = ctx.createRadialGradient(drawX, drawY, effR * 0.35, drawX, drawY, haloR);
      eGrad.addColorStop(0, `rgba(14, 165, 233, ${glowStrength})`);
      eGrad.addColorStop(0.55, `rgba(56, 189, 248, ${glowStrength * 0.42})`);
      eGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.fillStyle = eGrad;
      ctx.beginPath();
      ctx.arc(drawX, drawY, haloR, 0, Math.PI * 2);
      ctx.fill();
    }

    // ظل استوديو خزفي هادئ أسفل البلورة
    const shY = drawY + effR * 1.28;
    const shRx = effR * 0.85;
    const shRy = effR * 0.14;
    ctx.save();
    ctx.translate(drawX, shY);
    ctx.scale(1, shRy / Math.max(1, shRx));
    const sGrad = ctx.createRadialGradient(0, 0, 1, 0, 0, shRx);
    sGrad.addColorStop(0, `rgba(15, 23, 42, ${(locked ? 0.035 : 0.09) * opacity})`);
    sGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(0, 0, shRx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // حلقة القياس الشعرية المدارية حول العقدة المركزية (كما في الصورة المرجعية تماماً)
    const dialR = effR * 1.44;
    ctx.strokeStyle = locked
      ? `rgba(148, 163, 184, ${0.14 * opacity})`
      : (selected ? `rgba(14, 165, 233, ${0.38 * opacity})` : `rgba(15, 23, 42, ${0.11 * opacity})`);
    ctx.lineWidth = selected ? 1.05 : 0.7;
    if (locked) ctx.setLineDash([2, 4]);
    ctx.beginPath();
    ctx.arc(drawX, drawY, dialR, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (!locked) {
      const tickCount = 36;
      for (let i = 0; i < tickCount; i++) {
        const ang = (i / tickCount) * Math.PI * 2 - Math.PI / 2;
        const major = i % 6 === 0;
        const rIn = dialR + 2;
        const rOut = dialR + (major ? 5.5 : 3.4);
        ctx.strokeStyle = `rgba(15, 23, 42, ${(major ? 0.22 : 0.08) * opacity})`;
        ctx.lineWidth = major ? 0.8 : 0.5;
        ctx.beginPath();
        ctx.moveTo(drawX + Math.cos(ang) * rIn, drawY + Math.sin(ang) * rIn);
        ctx.lineTo(drawX + Math.cos(ang) * rOut, drawY + Math.sin(ang) * rOut);
        ctx.stroke();
      }
    }

    // الشبكة الشعرية المحيطة بالبلورة (Mini Plexus)
    if (!locked) {
      const pNodes = miniPlexus.nodes.map(n => {
        const p3 = rot3(n.pos, rx * 0.75, -ry * 0.65, rz);
        const sc = fov / (fov + p3[2] * effR);
        return {
          x: drawX + p3[0] * effR * sc,
          y: drawY + p3[1] * effR * sc,
          z: p3[2],
          sc,
          node: n
        };
      });

      ctx.lineWidth = 0.55;
      for (let i = 0; i < miniPlexus.edges.length; i++) {
        const [ia, ib] = miniPlexus.edges[i];
        const pa = pNodes[ia], pb = pNodes[ib];
        ctx.strokeStyle = electricJolt > 0.1
          ? `rgba(14, 165, 233, ${0.18 * opacity})`
          : `rgba(15, 23, 42, ${0.07 * opacity})`;
        ctx.beginPath();
        ctx.moveTo(pa.x, pa.y);
        ctx.lineTo(pb.x, pb.y);
        ctx.stroke();
      }

      for (let i = 0; i < pNodes.length; i++) {
        const p = pNodes[i];
        const pr = Math.max(1.0, p.node.size * 0.72 * p.sc);
        if (electricJolt > 0.15 && p.node.electric) {
          ctx.fillStyle = `rgba(14, 165, 233, ${0.9 * opacity})`;
        } else if (p.node.crimson) {
          ctx.fillStyle = `rgba(185, 28, 28, ${0.72 * opacity})`;
        } else {
          ctx.fillStyle = `rgba(100, 116, 139, ${0.42 * opacity})`;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, pr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // أوجه المجسم البلوري الخزفي ثلاثي الأبعاد
    const rVerts = crystal.verts.map(v => {
      const p3 = rot3(v, rx, ry, rz);
      const sc = fov / (fov + p3[2] * effR);
      return {
        x: drawX + p3[0] * effR * sc,
        y: drawY + p3[1] * effR * sc,
        rx: p3[0], ry: p3[1], rz: p3[2]
      };
    });

    const lx = -0.45, ly = -0.68, lz = -0.56;
    const tris = [];
    for (let i = 0; i < crystal.faces.length; i++) {
      const [i0, i1, i2] = crystal.faces[i];
      const v0 = rVerts[i0], v1 = rVerts[i1], v2 = rVerts[i2];
      const cross = (v1.x - v0.x) * (v2.y - v0.y) - (v1.y - v0.y) * (v2.x - v0.x);
      if (cross > 0) continue;

      const ax = v1.rx - v0.rx, ay = v1.ry - v0.ry, az = v1.rz - v0.rz;
      const bx = v2.rx - v0.rx, by = v2.ry - v0.ry, bz = v2.rz - v0.rz;
      let nx = ay * bz - az * by;
      let ny = az * bx - ax * bz;
      let nz = ax * by - ay * bx;
      const nl = Math.hypot(nx, ny, nz) || 1;
      nx /= nl; ny /= nl; nz /= nl;

      const ndotl = Math.max(0, nx * lx + ny * ly + nz * lz);
      tris.push({ v0, v1, v2, ndotl, avgZ: (v0.rz + v1.rz + v2.rz) / 3 });
    }

    tris.sort((a, b) => b.avgZ - a.avgZ);

    const crystalAlpha = (locked ? 0.42 : 0.94) * opacity;
    for (let i = 0; i < tris.length; i++) {
      const t = tris[i];
      const shade = Math.min(1, 0.32 + t.ndotl * 0.68);
      const r = locked ? Math.round(234 + shade * 16) : Math.round(226 + shade * 29);
      const g = locked ? Math.round(238 + shade * 14) : Math.round(233 + shade * 22);
      const b = locked ? Math.round(244 + shade * 9)  : Math.round(243 + shade * 12);

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${crystalAlpha})`;
      ctx.strokeStyle = electricJolt > 0.18 && !locked
        ? `rgba(14, 165, 233, ${0.34 * opacity})`
        : `rgba(148, 163, 184, ${(locked ? 0.14 : 0.26) * opacity})`;
      ctx.lineWidth = 0.55;
      ctx.beginPath();
      ctx.moveTo(t.v0.x, t.v0.y);
      ctx.lineTo(t.v1.x, t.v1.y);
      ctx.lineTo(t.v2.x, t.v2.y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function renderCalloutsAndTraces(ctx, cx, cy, dialR, callouts, traces) {
    if (callouts && callouts.length) {
      ctx.save();
      for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        if (c.alpha <= 0.04) continue;
        const dx = c.x - cx, dy = c.y - cy;
        const dist = Math.hypot(dx, dy);
        if (dist <= dialR + 16) continue;
        const ux = dx / dist, uy = dy / dist;
        const sx = cx + ux * (dialR + 11);
        const sy = cy + uy * (dialR + 11);
        const ex = c.x - ux * 22;
        const ey = c.y - uy * 12;

        ctx.strokeStyle = `rgba(15, 23, 42, ${0.12 * c.alpha})`;
        ctx.lineWidth = 0.7;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.fillStyle = `rgba(15, 23, 42, ${0.38 * c.alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, 1.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (traces && traces.length) {
      ctx.save();
      for (let i = 0; i < traces.length; i++) {
        const tr = traces[i];
        if (tr.alpha <= 0.02) continue;
        ctx.fillStyle = `rgba(15, 23, 42, ${0.32 * tr.alpha})`;
        ctx.beginPath();
        ctx.arc(tr.x, tr.y, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function renderSingleThread(ctx, opts) {
    const {
      xr, xl, ty, threadProgress, time,
      flights, ripples, hoveredNodeX
    } = opts;

    if (flights && flights.length) {
      ctx.save();
      for (let i = 0; i < flights.length; i++) {
        const f = flights[i];
        ctx.strokeStyle = `rgba(15, 23, 42, ${0.08 * (1 - f.e * 0.5)})`;
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(f.sx, f.sy);
        ctx.quadraticCurveTo(f.cx, f.cy, f.tx, f.ty);
        ctx.stroke();

        const t0 = Math.max(0, f.e - 0.24);
        const steps = 10;
        ctx.beginPath();
        for (let s = 0; s <= steps; s++) {
          const u = t0 + (f.e - t0) * (s / steps);
          const px = (1 - u) * (1 - u) * f.sx + 2 * (1 - u) * u * f.cx + u * u * f.tx;
          const py = (1 - u) * (1 - u) * f.sy + 2 * (1 - u) * u * f.cy + u * u * f.ty;
          if (s === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = f.accent ? 'rgba(14, 165, 233, 0.72)' : 'rgba(15, 23, 42, 0.48)';
        ctx.lineWidth = 1.25;
        ctx.lineCap = 'round';
        ctx.stroke();

        ctx.fillStyle = f.accent ? '#0284c7' : '#0f172a';
        ctx.beginPath();
        ctx.arc(f.bx, f.by, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (threadProgress > 0.005) {
      const curLeft = xr - (xr - xl) * threadProgress;
      const span = xr - curLeft;

      ctx.save();
      ctx.lineCap = 'round';

      for (let s = 0; s < 5; s++) {
        const norm = (s / 4) - 0.5;
        const amp = norm * 8.5;
        const ph = time * 1.05 + s * 0.9;
        const cp1x = xr - span * 0.34;
        const cp1y = ty + Math.sin(ph) * amp;
        const cp2x = xr - span * 0.66;
        const cp2y = ty - Math.cos(ph * 0.85) * amp;

        if (s === 2) {
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.72)';
          ctx.lineWidth = 1.5;
        } else {
          ctx.strokeStyle = 'rgba(15, 23, 42, 0.09)';
          ctx.lineWidth = 0.75;
        }

        ctx.beginPath();
        ctx.moveTo(xr, ty);
        ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, curLeft, ty);
        ctx.stroke();
      }

      if (threadProgress >= 0.99) {
        const p = (time * 0.18) % 1;
        const px = xr - (xr - xl) * p;
        const grad = ctx.createLinearGradient(px + 65, ty, px - 12, ty);
        grad.addColorStop(0, 'rgba(14, 165, 233, 0)');
        grad.addColorStop(0.82, 'rgba(14, 165, 233, 0.75)');
        grad.addColorStop(1, 'rgba(14, 165, 233, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(Math.min(xr, px + 65), ty);
        ctx.lineTo(Math.max(xl, px - 12), ty);
        ctx.stroke();

        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(px, ty, 2.8, 0, Math.PI * 2);
        ctx.fill();
      }

      if (hoveredNodeX !== null) {
        for (let k = 0; k < 9; k++) {
          const frac = (k / 8) - 0.5;
          const ex = hoveredNodeX + frac * 190;
          const ey = ty - 38 - Math.cos(frac * Math.PI) * 28;
          const cxp = hoveredNodeX + frac * 65;
          const cyp = ty - 10;

          ctx.strokeStyle = `rgba(15, 23, 42, ${0.08 + (0.5 - Math.abs(frac)) * 0.18})`;
          ctx.lineWidth = 0.75;
          ctx.beginPath();
          ctx.moveTo(hoveredNodeX, ty);
          ctx.quadraticCurveTo(cxp, cyp, ex, ey);
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    if (ripples && ripples.length) {
      ctx.save();
      for (let i = 0; i < ripples.length; i++) {
        const rp = ripples[i];
        const r = 4 + rp.p * 20;
        ctx.strokeStyle = `rgba(15, 23, 42, ${(1 - rp.p) * 0.28})`;
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.arc(rp.x, ty, r, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  return {
    createRng,
    renderCore,
    renderNodeCrystal,
    renderCalloutsAndTraces,
    renderSingleThread
  };
})();
