/* ==========================================================================
   العصب الناظم (نسخة ٠٣ — التحديث الثاني)
   الفضاء العصبي المدمج: هرمية بصرية للنصوص + إزالة التزاحم + نبض قلبي كهربائي متدرج
   + بطاقات زجاجية بصور + وضع قراءة نظيف ووضع تحرير متكامل + بحث ومعاينة سريعة
   ========================================================================== */

window.SpineNeuralNetwork = (function () {
  const DATA = window.SPINE_DATA;
  const ENGINE = window.SpineEngine3D;
  const STORAGE_KEY = 'strategic_spine_network_v03_r3';
  const UI_KEY = 'strategic_spine_ui_v03';
  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ==========================================================================
  // 0. HELPERS
  // ==========================================================================
  const toAr = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const easeOut = x => 1 - Math.pow(1 - clamp(x, 0, 1), 3);
  const clone = obj => JSON.parse(JSON.stringify(obj));

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function hashStr(s) {
    let h = 2166136261;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function normalizeAr(s) {
    return String(s || '')
      .replace(/[\u064B-\u0652\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ة/g, 'ه')
      .replace(/ى/g, 'ي')
      .toLowerCase()
      .trim();
  }

  function debounce(fn, ms) {
    let t = null;
    return function () {
      const args = arguments;
      clearTimeout(t);
      t = setTimeout(() => fn.apply(null, args), ms);
    };
  }

  function resolveAssetPath(rawPath) {
    if (!rawPath) return '';
    if (/^(data:|blob:|https?:|file:)/.test(rawPath)) return rawPath;
    if (window.SPINE_BASE_CONCEPTS_URL && rawPath.startsWith('../Our Main Concepts/')) {
      const filePart = rawPath.slice('../Our Main Concepts/'.length);
      return window.SPINE_BASE_CONCEPTS_URL + encodeURIComponent(filePart).replace(/%2F/g, '/');
    }
    return encodeURI(rawPath);
  }

  function loadUi() {
    try { return JSON.parse(localStorage.getItem(UI_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function saveUi(patch) {
    try { localStorage.setItem(UI_KEY, JSON.stringify(Object.assign(loadUi(), patch))); } catch (_) {}
  }

  // صورة غلاف تجريبية مولّدة إجرائياً (بلورة خزفية بأوجه + شبكة شعرية) لكل عقدة بلا صورة
  const coverCache = new Map();
  function proceduralCover(seedKey) {
    const key = String(seedKey || 'spine');
    if (coverCache.has(key)) return coverCache.get(key);
    const rng = ENGINE.createRng(hashStr(key) || 7);
    const cx = 320 + (rng() - 0.5) * 140;
    const cy = 232 + (rng() - 0.5) * 50;
    const R = 112 + rng() * 46;
    const count = 9 + Math.floor(rng() * 4);
    const pts = [];
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.35;
      const r = R * (0.74 + rng() * 0.36);
      pts.push([cx + Math.cos(ang) * r, cy + Math.sin(ang) * r * 0.92, ang]);
    }
    const ix = cx - R * 0.16, iy = cy - R * 0.2;
    let facets = '';
    for (let i = 0; i < count; i++) {
      const a = pts[i], b = pts[(i + 1) % count];
      const mid = (a[2] + b[2]) / 2;
      const shade = 0.5 + 0.5 * Math.cos(mid + 2.3);
      const r = Math.round(222 + shade * 33), g = Math.round(229 + shade * 26), bl = Math.round(240 + shade * 15);
      facets += `<polygon points="${ix.toFixed(1)},${iy.toFixed(1)} ${a[0].toFixed(1)},${a[1].toFixed(1)} ${b[0].toFixed(1)},${b[1].toFixed(1)}" fill="rgb(${r},${g},${bl})" stroke="rgba(148,163,184,0.38)" stroke-width="0.8"/>`;
    }
    const net = [];
    for (let i = 0; i < 16; i++) {
      const ang = rng() * Math.PI * 2;
      const rr = R * (1.25 + rng() * 0.75);
      net.push([cx + Math.cos(ang) * rr, cy + Math.sin(ang) * rr * 0.8]);
    }
    let lines = '';
    for (let i = 0; i < net.length; i++) {
      for (let j = i + 1; j < net.length; j++) {
        const d = Math.hypot(net[i][0] - net[j][0], net[i][1] - net[j][1]);
        if (d < 150) lines += `<line x1="${net[i][0].toFixed(1)}" y1="${net[i][1].toFixed(1)}" x2="${net[j][0].toFixed(1)}" y2="${net[j][1].toFixed(1)}" stroke="rgba(15,23,42,0.07)" stroke-width="0.8"/>`;
      }
    }
    let dots = '';
    net.forEach((p, i) => {
      const fill = i === 0 ? '#b91c1c' : (i === 1 || i === 2 ? '#0ea5e9' : 'rgba(100,116,139,0.45)');
      dots += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${i < 3 ? 3.2 : 2}" fill="${fill}"/>`;
    });
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 480" preserveAspectRatio="xMidYMid slice">
<defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#e6edf6"/></linearGradient>
<radialGradient id="hl" cx="0.3" cy="0.2" r="0.8"><stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>
<radialGradient id="sh" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#0f172a" stop-opacity="0.12"/><stop offset="1" stop-color="#0f172a" stop-opacity="0"/></radialGradient></defs>
<rect width="640" height="480" fill="url(#bg)"/><rect width="640" height="480" fill="url(#hl)"/>
<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${(R * 1.5).toFixed(1)}" fill="none" stroke="rgba(15,23,42,0.07)" stroke-width="1"/>
${lines}<ellipse cx="${cx.toFixed(1)}" cy="${(cy + R * 1.18).toFixed(1)}" rx="${(R * 0.9).toFixed(1)}" ry="${(R * 0.14).toFixed(1)}" fill="url(#sh)"/>
${facets}${dots}</svg>`;
    const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    coverCache.set(key, uri);
    return uri;
  }

  function coverImgTag(item, cls, alt) {
    const fallback = proceduralCover(item.id || item.title);
    const src = item.cover ? resolveAssetPath(item.cover) : fallback;
    return `<img class="${cls || ''}" src="${src}" data-fallback="${fallback}" alt="${escapeHtml(alt || '')}" loading="lazy" onerror="this.onerror=null;this.src=this.dataset.fallback;" />`;
  }

  function compressImageFile(file, maxDim, quality) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      const url = URL.createObjectURL(file);
      img.onload = () => {
        const s = Math.min(1, (maxDim || 1100) / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * s));
        c.height = Math.max(1, Math.round(img.height * s));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL('image/jpeg', quality || 0.82));
      };
      img.onerror = err => { URL.revokeObjectURL(url); reject(err); };
      img.src = url;
    });
  }

  // إشعارات زجاجية قصيرة مع إمكانية التراجع
  function showToast(msg, opts) {
    const o = opts || {};
    const stack = document.getElementById('toast-stack');
    if (!stack) return;
    const el = document.createElement('div');
    el.className = 'toast' + (o.tone ? ' tone-' + o.tone : '');
    el.innerHTML = `<span>${escapeHtml(msg)}</span>${o.actionLabel ? `<button type="button" class="toast-action">${escapeHtml(o.actionLabel)}</button>` : ''}`;
    stack.appendChild(el);
    const kill = () => {
      el.classList.add('leaving');
      setTimeout(() => el.remove(), 260);
    };
    if (o.actionLabel) {
      el.querySelector('.toast-action').addEventListener('click', () => {
        if (o.onAction) o.onAction();
        kill();
      });
    }
    setTimeout(kill, o.duration || 3200);
  }

  // ==========================================================================
  // 1. STATE & PERSISTENCE
  // ==========================================================================
  let nodes = clone(DATA.initialNodes);
  let links = clone(DATA.initialLinks);
  let pathways = clone(DATA.initialPathways);

  function mergeDefaults(list) {
    const defaults = DATA.nodeMetaDefaults || {};
    list.forEach(n => {
      const d = defaults[n.id];
      if (!d) return;
      ['short', 'tag', 'cover'].forEach(k => {
        if (n[k] === undefined && d[k] !== undefined) n[k] = d[k];
      });
    });
    return list;
  }

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.some(n => n.id === 'stage-1')) {
        nodes = mergeDefaults(parsed.nodes);
      }
      if (parsed && Array.isArray(parsed.links)) links = parsed.links;
      if (parsed && Array.isArray(parsed.pathways) && parsed.pathways.length) pathways = parsed.pathways;
    } catch (_) {}
  }

  function saveState() {
    graphDirty = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, links, pathways }));
      flashSaveIndicator();
      return true;
    } catch (_) {
      showToast('تعذر الحفظ: مساحة التخزين المحلية ممتلئة — جرّب تصغير الصور المرفقة', { tone: 'warn', duration: 5200 });
      return false;
    }
  }

  function flashSaveIndicator() {
    const ind = document.getElementById('drawer-save-indicator');
    if (!ind) return;
    ind.classList.remove('flash');
    void ind.offsetWidth;
    ind.classList.add('flash');
  }

  loadPersistedState();

  // UI & Interaction State
  let isActive = false;
  let editMode = Boolean(loadUi().editMode);
  let activeLens = 'all';
  let selectedNodeId = null;
  let sideDrawerOpen = false;
  let deepDiveOpen = false;
  let highlightedSubId = null;
  let hoveredEndpointId = null;
  let linkModeActive = false;
  let quickConnectFromId = null;
  let bloomAnim = 0;
  let lockedPeekTimer = null;
  let previewPathwayId = null;
  let graphDirty = true;
  const bornAt = new Map();

  let activeDeck = { title: '', originNodeId: null, pathwayId: null, cards: [], index: 0, isOnboarding: false };
  const pathwayBuilder = { active: false, selectedIds: [] };

  const cam = { x: -45, y: 35, zoom: 0.84, offsetX: 0, targetX: -45, targetY: 35, targetZoom: 0.84, targetOffsetX: 0 };

  let panDrag = null;
  let nodeDrag = null;
  let linkDrag = null;
  let pendingLink = null;

  // DOM refs
  let workspaceEl, canvasEl, ctx, domLayerEl, lensGroupEl, drawerEl, pickerEl;
  let pathwaysBtnEl, pathwaysDropEl, pwListEl, builderBannerEl;
  let deepDiveOverlayEl, ddPrimaryCardEl, ddCardBodyEl, ddDotsEl, ddPrevBtnEl, ddNextBtnEl, ddPeekWrapEl, ddContextLabelEl, ddEditBtnEl;
  let hoverCardEl, searchBackdropEl, searchInputEl, searchResultsEl;
  let W = window.innerWidth, H = window.innerHeight;

  const nodeEls = new Map();      // id -> root element
  const nodeParts = new Map();    // id -> { wrap, core, caption }
  const labelSize = new Map();    // id -> { w, h }
  let subnodeEls = [];

  const TIER_META = {
    'central-crystal': { rank: 60, coreHalf: 38, label: 'قطب مركزي', desc: 'محور جامع — المسه لإضاءة شبكته' },
    'pathway-hub':     { rank: 50, coreHalf: 21, label: 'بوابة مسار', desc: 'تفتح سلسلة بطاقات متراكبة' },
    'deep-doc':        { rank: 40, coreHalf: 18, label: 'جناح أو وثيقة', desc: 'محتوى غزير بتفريعات ومرفقات' },
    'detail':          { rank: 30, coreHalf: 13.5, label: 'تفصيل', desc: 'يفتح في اللوح الجانبي' },
    'axiom':           { rank: 20, coreHalf: 9.5, label: 'قاعدة حاكمة', desc: 'قرار أو قاعدة صافية مفردة' }
  };
  const tierOf = n => TIER_META[n.tier] ? n.tier : 'detail';
  const nodeById = id => nodes.find(n => n.id === id) || null;
  const displayTitle = n => n.short || n.title;

  // ==========================================================================
  // 2. GEOMETRY & ENDPOINTS
  // ==========================================================================
  function getCategory(catId) {
    return DATA.linkCategories.find(c => c.id === catId) || DATA.linkCategories[0];
  }

  function worldToScreen(wx, wy) {
    return {
      x: W * 0.5 + cam.offsetX + (wx - cam.x) * cam.zoom,
      y: H * 0.52 + (wy - cam.y) * cam.zoom
    };
  }

  function screenToWorld(sx, sy) {
    return {
      x: (sx - W * 0.5 - cam.offsetX) / cam.zoom + cam.x,
      y: (sy - H * 0.52) / cam.zoom + cam.y
    };
  }

  const SUBNODE_ORBIT_R = 128;

  function getSubnodeAngles(count, isCentral) {
    if (isCentral) {
      if (count === 1) return [0];
      if (count === 2) return [-8, -172];
      if (count === 3) return [-10, -170, 24];
      if (count === 4) return [-12, -168, 22, 158];
    }
    if (count === 1) return [-90];
    if (count === 2) return [-36, -144];
    if (count === 3) return [-32, -148, 16];
    if (count === 4) return [-36, -144, 18, 162];
    if (count === 5) return [-30, -90, -150, 18, 162];
    const arr = [];
    for (let i = 0; i < count; i++) arr.push(-165 + (190 * i) / Math.max(1, count - 1));
    return arr;
  }

  function findEndpointMeta(endpointId) {
    const main = nodeById(endpointId);
    if (main) return { type: 'node', id: main.id, title: main.title, node: main };
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      if (!p.subnodes) continue;
      const idx = p.subnodes.findIndex(s => s.id === endpointId);
      if (idx !== -1) {
        return { type: 'subnode', id: p.subnodes[idx].id, title: p.subnodes[idx].title, sub: p.subnodes[idx], parent: p, subIdx: idx };
      }
    }
    return null;
  }

  function parentIdOf(endpointId) {
    const m = findEndpointMeta(endpointId);
    if (!m) return null;
    return m.type === 'node' ? m.node.id : m.parent.id;
  }

  function orbitFor(p) {
    return p.tier === 'central-crystal' ? SUBNODE_ORBIT_R + 34 : SUBNODE_ORBIT_R;
  }

  function getEndpointWorldPos(endpointId) {
    const meta = findEndpointMeta(endpointId);
    if (!meta) return null;
    if (meta.type === 'node') return { x: meta.node.x, y: meta.node.y, parentId: meta.node.id, locked: Boolean(meta.node.locked) };
    const p = meta.parent;
    if (selectedNodeId === p.id && bloomAnim > 0.02) {
      const degs = getSubnodeAngles(p.subnodes.length, p.tier === 'central-crystal');
      const rad = (degs[meta.subIdx] * Math.PI) / 180;
      const r = orbitFor(p) * bloomAnim;
      return { x: p.x + Math.cos(rad) * r, y: p.y + Math.sin(rad) * r, parentId: p.id, locked: Boolean(p.locked) };
    }
    return { x: p.x, y: p.y, parentId: p.id, locked: Boolean(p.locked) };
  }

  function linkTouchesNode(lk, nodeId) {
    return parentIdOf(lk.from) === nodeId || parentIdOf(lk.to) === nodeId;
  }

  function peerNodeIdFor(lk, nodeId) {
    const pa = parentIdOf(lk.from), pb = parentIdOf(lk.to);
    if (!pa || !pb) return null;
    if (pa === nodeId) return pb;
    if (pb === nodeId) return pa;
    return null;
  }

  function computeFitZoom() {
    const zW = (W - 140) / 1880;
    const zH = (H - 160) / 930;
    return clamp(Math.min(zW, zH), 0.52, 0.94);
  }

  function fitCamera(immediate) {
    cam.targetX = -45;
    cam.targetY = 35;
    cam.targetZoom = computeFitZoom();
    cam.targetOffsetX = sideDrawerOpen && W > 960 ? 195 : 0;
    if (immediate) {
      cam.x = cam.targetX; cam.y = cam.targetY; cam.zoom = cam.targetZoom; cam.offsetX = cam.targetOffsetX;
    }
  }

  function flyTo(node, zoom) {
    cam.targetX = node.x;
    cam.targetY = node.y;
    cam.targetZoom = Math.max(cam.targetZoom, zoom || 0.92);
  }

  // ==========================================================================
  // 3. HEARTBEAT PHYSIOLOGY (نبضة مزدوجة تسري عبر مسارات الأعصاب الفعلية)
  //    - «لَب» قوية ثم «دَب» أخف بعد ٠.٣ ثانية، كدقة القلب الحقيقية
  //    - زمن الوصول لكل عقدة = أقصر مسار عصبي من القلب (لا المسافة المجردة)
  // ==========================================================================
  const BEAT_PERIOD = 7.2;
  const DUB_OFFSET = 0.3;
  const DUB_GAIN = 0.5;
  const WAVE_SPEED = 470;
  const HEART_ID = 'stage-1';
  const arrivalMap = new Map();

  function recomputeArrivals() {
    graphDirty = false;
    arrivalMap.clear();
    const heart = nodeById(HEART_ID) || nodes[0];
    if (!heart) return;
    const adj = new Map(nodes.map(n => [n.id, []]));
    links.forEach(lk => {
      const a = parentIdOf(lk.from), b = parentIdOf(lk.to);
      if (!a || !b || a === b || !adj.has(a) || !adj.has(b)) return;
      const na = nodeById(a), nb = nodeById(b);
      const d = Math.hypot(na.x - nb.x, na.y - nb.y);
      adj.get(a).push([b, d]);
      adj.get(b).push([a, d]);
    });
    const dist = new Map(nodes.map(n => [n.id, Infinity]));
    const done = new Set();
    dist.set(heart.id, 0);
    for (let iter = 0; iter < nodes.length; iter++) {
      let u = null, best = Infinity;
      dist.forEach((v, k) => { if (!done.has(k) && v < best) { best = v; u = k; } });
      if (!u) break;
      done.add(u);
      adj.get(u).forEach(([v, w]) => {
        if (dist.get(u) + w < dist.get(v)) dist.set(v, dist.get(u) + w);
      });
    }
    nodes.forEach(n => {
      let d = dist.get(n.id);
      if (!isFinite(d)) d = Math.hypot(n.x - heart.x, n.y - heart.y) * 1.3;
      arrivalMap.set(n.id, 0.06 + d / WAVE_SPEED);
    });
  }

  function thump(x) {
    if (x < 0 || x > 1.2) return 0;
    const rise = Math.min(1, x / 0.11);
    return Math.sin(rise * Math.PI / 2) * Math.exp(-Math.max(0, x - 0.11) * 5.2);
  }

  function spark(x) {
    if (x < 0 || x > 0.22) return 0;
    return Math.sin(Math.PI * x / 0.22);
  }

  function calmFactor(locked) {
    return (deepDiveOpen ? 0.22 : 1) * (locked ? 0.3 : 1);
  }

  function nodeBeat(n, tCycle) {
    const arr = arrivalMap.has(n.id) ? arrivalMap.get(n.id) : 0.5;
    const tau = tCycle - arr;
    let pulse = thump(tau) + DUB_GAIN * thump(tau - DUB_OFFSET);
    const jolt = spark(tau) + DUB_GAIN * 0.8 * spark(tau - DUB_OFFSET);
    // انقباض استباقي خفيف في القلب قبل الدقة مباشرة
    if (n.id === HEART_ID && tau > -0.14 && tau < 0) pulse -= Math.sin(Math.PI * (tau + 0.14) / 0.14) * 0.3;
    const calm = calmFactor(Boolean(n.locked));
    return { tau, pulse: pulse * calm, jolt: jolt * calm, arrival: arr };
  }

  function quadPoint(x1, y1, cx, cy, x2, y2, t) {
    const inv = 1 - t;
    return { x: inv * inv * x1 + 2 * inv * t * cx + t * t * x2, y: inv * inv * y1 + 2 * inv * t * cy + t * t * y2 };
  }

  function computeCurveControl(x1, y1, x2, y2, seedSign) {
    const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const bend = Math.min(64, dist * 0.13) * (seedSign || 1);
    return { cx: mx - (dy / dist) * bend, cy: my + (dx / dist) * bend };
  }

  function hexToRgba(hex, alpha) {
    const c = hex.replace('#', '');
    return `rgba(${parseInt(c.substring(0, 2), 16) || 15}, ${parseInt(c.substring(2, 4), 16) || 23}, ${parseInt(c.substring(4, 6), 16) || 42}, ${alpha})`;
  }

  // مذنّب كهربائي أزرق بذيل متدرج وهالة رقيقة ينتقل على العصب
  function drawComet(s1, cp, s2, headT, forward, strength, wallSec, seed) {
    const tailT = Math.max(0, headT - 0.3);
    const steps = 10;
    const pts = [];
    const dx = s2.x - s1.x, dy = s2.y - s1.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len, ny = dx / len;
    for (let k = 0; k <= steps; k++) {
      const frac = tailT + (headT - tailT) * (k / steps);
      const u = forward ? frac : 1 - frac;
      const p = quadPoint(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, u);
      const crackle = (!REDUCED_MOTION && k > 0 && k < steps) ? Math.sin(wallSec * 57 + seed * 3.1 + k * 2.2) * 1.2 : 0;
      pts.push({ x: p.x + nx * crackle, y: p.y + ny * crackle });
    }
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.12 * strength})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.stroke();
    for (let k = 1; k <= steps; k++) {
      const f = k / steps;
      ctx.strokeStyle = `rgba(14, 165, 233, ${Math.min(1, strength * 0.95 * Math.pow(f, 1.4))})`;
      ctx.lineWidth = 0.6 + 1.6 * f;
      ctx.beginPath();
      ctx.moveTo(pts[k - 1].x, pts[k - 1].y);
      ctx.lineTo(pts[k].x, pts[k].y);
      ctx.stroke();
    }
    const head = pts[pts.length - 1];
    const g = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, 8);
    g.addColorStop(0, `rgba(186, 230, 253, ${0.75 * strength})`);
    g.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(240, 249, 255, ${Math.min(1, strength + 0.15)})`;
    ctx.beginPath();
    ctx.arc(head.x, head.y, 1.9, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // شُعيرات شرارة دقيقة جداً تتفرع لحظة وصول النبضة للعقدة
  function drawMicroForks(x, y, startR, n, beatIndex, alpha) {
    if (REDUCED_MOTION || alpha < 0.05) return;
    const rng = ENGINE.createRng((hashStr(n.id) + beatIndex * 131) | 0);
    ctx.save();
    ctx.strokeStyle = `rgba(56, 189, 248, ${0.8 * alpha})`;
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    for (let f = 0; f < 2; f++) {
      const ang = rng() * Math.PI * 2;
      const length = 9 + rng() * 7;
      const ca = Math.cos(ang), sa = Math.sin(ang);
      ctx.beginPath();
      ctx.moveTo(x + ca * startR, y + sa * startR);
      for (let s = 1; s <= 3; s++) {
        const r = startR + (length * s) / 3;
        const j = (rng() - 0.5) * 6;
        ctx.lineTo(x + ca * r - sa * j, y + sa * r + ca * j);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  // ==========================================================================
  // 4. TOP CAPSULE: LENSES, PATHWAYS MENU & PATHWAY BUILDER
  // ==========================================================================
  function renderLensBar() {
    if (!lensGroupEl) return;
    const html = [`<button class="cap-pill-btn${activeLens === 'all' ? ' active' : ''}" data-lens="all" type="button" title="إظهار كافة الروابط">الكل</button>`];
    DATA.linkCategories.forEach(cat => {
      html.push(`<button class="cap-pill-btn${activeLens === cat.id ? ' active' : ''}" data-lens="${cat.id}" type="button" title="${escapeHtml(cat.label + ' — ' + cat.desc)}"><span class="lens-dot" style="background:${cat.color};"></span><span>${escapeHtml(cat.shortLabel || cat.label)}</span></button>`);
    });
    lensGroupEl.innerHTML = html.join('');
    lensGroupEl.querySelectorAll('[data-lens]').forEach(btn => btn.addEventListener('click', () => setLens(btn.getAttribute('data-lens'))));
  }

  function pathwayCardCount(pw) {
    return pw.isOnboardingDeck ? DATA.onboardingDeck.cards.length : (pw.nodeIds || []).filter(id => nodeById(id)).length;
  }

  function renderPathwaysMenu() {
    if (!pwListEl) return;
    pwListEl.innerHTML = pathways.map(pw => {
      const firstNode = pw.isOnboardingDeck ? { id: 'ob', cover: DATA.onboardingDeck.cards[0].cover } : (nodeById((pw.nodeIds || [])[0]) || { id: pw.id });
      return `
        <button class="pw-item" data-pw-id="${escapeHtml(pw.id)}" type="button">
          <span class="pw-thumb">${coverImgTag(firstNode, '', '')}</span>
          <span class="pw-item-text">
            <span class="pw-item-title">${escapeHtml(pw.title)}</span>
            <span class="pw-item-sub">${escapeHtml(pw.subtitle || '')}</span>
          </span>
          <span class="pw-item-count">${toAr(pathwayCardCount(pw))}</span>
        </button>`;
    }).join('');
    pwListEl.querySelectorAll('[data-pw-id]').forEach(btn => {
      const pid = btn.getAttribute('data-pw-id');
      btn.addEventListener('mouseenter', () => { previewPathwayId = pid; });
      btn.addEventListener('mouseleave', () => { if (previewPathwayId === pid) previewPathwayId = null; });
      btn.addEventListener('click', () => { closePathwaysDropdown(); openPathwayDeck(pid, 0); });
    });
  }

  function togglePathwaysDropdown(force) {
    if (!pathwaysDropEl) return;
    const next = typeof force === 'boolean' ? force : !pathwaysDropEl.classList.contains('open');
    if (next) renderPathwaysMenu();
    pathwaysDropEl.classList.toggle('open', next);
    if (pathwaysBtnEl) pathwaysBtnEl.classList.toggle('active', next);
  }

  function closePathwaysDropdown() {
    togglePathwaysDropdown(false);
    previewPathwayId = null;
  }

  function startPathwayBuilder() {
    closePathwaysDropdown();
    closeDeepDive();
    closeDrawerOnly();
    clearSelection();
    pathwayBuilder.active = true;
    pathwayBuilder.selectedIds = [];
    if (builderBannerEl) {
      builderBannerEl.classList.add('active');
      const inp = builderBannerEl.querySelector('#pbb-title-input');
      if (inp) inp.value = '';
    }
    syncPathwayBuilderUI();
    updateHintText();
  }

  function cancelPathwayBuilder() {
    pathwayBuilder.active = false;
    pathwayBuilder.selectedIds = [];
    if (builderBannerEl) builderBannerEl.classList.remove('active');
    syncPathwayBuilderUI();
    updateHintText();
  }

  function toggleNodeInPathwayBuilder(node) {
    if (!node || node.locked || node.tier === 'pathway-hub') return;
    const idx = pathwayBuilder.selectedIds.indexOf(node.id);
    if (idx !== -1) pathwayBuilder.selectedIds.splice(idx, 1);
    else pathwayBuilder.selectedIds.push(node.id);
    syncPathwayBuilderUI();
  }

  function syncPathwayBuilderUI() {
    const countEl = document.getElementById('pbb-count-txt');
    if (countEl) countEl.textContent = `اختر العُقد بالترتيب (${toAr(pathwayBuilder.selectedIds.length)} مختارة)`;
    nodes.forEach(n => {
      const el = nodeEls.get(n.id);
      if (!el) return;
      const old = el.querySelector('.pathway-step-badge');
      if (old) old.remove();
      if (!pathwayBuilder.active) return;
      const idx = pathwayBuilder.selectedIds.indexOf(n.id);
      if (idx !== -1) {
        const badge = document.createElement('span');
        badge.className = 'pathway-step-badge';
        badge.textContent = toAr(idx + 1);
        el.querySelector('.n-core-wrap').appendChild(badge);
      }
    });
  }

  function commitCustomPathway() {
    if (pathwayBuilder.selectedIds.length < 2) {
      showToast('اختر عقدتين على الأقل لبناء مسار', { tone: 'warn' });
      return;
    }
    const inp = document.getElementById('pbb-title-input');
    const title = (inp && inp.value.trim()) || `مسار ذهني مخصص (${toAr(pathways.length + 1)})`;
    const pwId = 'path-custom-' + Date.now();
    const ids = pathwayBuilder.selectedIds.slice();
    const pw = { id: pwId, title, subtitle: `مسار متسلسل يربط ${toAr(ids.length)} عُقد للقراءة المتراكبة`, nodeIds: ids };
    pathways.push(pw);
    const first = nodeById(ids[0]);
    if (first) {
      const spot = findFreeSpotNear(first.x, first.y, 170);
      const hub = { id: 'hub-' + Date.now(), tier: 'pathway-hub', pathwayId: pwId, title, short: title.length > 26 ? title.slice(0, 24) + '…' : title, tag: `${toAr(ids.length)} بطاقات متراكبة`, kind: 'مسار قراءة متراكب', x: spot.x, y: spot.y, weight: 1.18, summary: pw.subtitle };
      nodes.push(hub);
      links.push({ id: 'lk-hub-' + Date.now(), from: hub.id, to: first.id, cat: 'synaptic', note: 'بوابة فتح المسار الذهني' });
      bornAt.set(hub.id, performance.now() / 1000);
    }
    cancelPathwayBuilder();
    saveState();
    buildNodeDomElements();
    syncNodeVisualClasses();
    renderPathwaysMenu();
    showToast('تم حفظ المسار الذهني وغرس بوابته في الفضاء');
    openPathwayDeck(pwId, 0);
  }

  // ==========================================================================
  // 5. NODE DOM (هرمية نصية: شارة المرحلة ← العنوان المختصر ← الوسم عند الحاجة)
  // ==========================================================================
  function buildNodeDomElements() {
    if (!domLayerEl) return;
    domLayerEl.innerHTML = '';
    nodeEls.clear();
    nodeParts.clear();

    nodes.forEach(n => {
      const tier = tierOf(n);
      const isCentral = tier === 'central-crystal';
      const el = document.createElement('div');
      el.className = `neural-node tier-${tier}${n.locked ? ' is-locked' : ''}`;
      el.dataset.nodeId = n.id;

      const hasVideo = (n.attachments || []).some(a => a.type === 'video');
      const chip = isCentral && n.stageNumber ? `<div class="n-chip">المرحلة ${escapeHtml(n.stageNumber)}</div>` : '';

      el.innerHTML = `
        ${isCentral && !n.locked ? '<button class="central-enter-pill" type="button">ادخل للإطلاع على كافة تفاصيل العقدة ⟵</button>' : ''}
        ${n.locked ? `<div class="locked-stage-whisper">${escapeHtml(n.lockReason || 'مرحلة مغلقة منهجياً حالياً')}</div>` : ''}
        <div class="n-core-wrap">
          <div class="n-core"><span class="n-core-nucleus"></span></div>
          ${!n.locked ? '<button class="n-port" type="button" title="اسحب لربط هذه العقدة بأخرى">+</button>' : ''}
          ${hasVideo ? '<span class="n-media-spark" title="تتضمن عروضاً مرئية"></span>' : ''}
        </div>
        <div class="n-caption">
          ${chip}
          <div class="n-title">${escapeHtml(displayTitle(n))}</div>
          ${n.tag ? `<div class="n-tag">${escapeHtml(n.tag)}</div>` : ''}
        </div>`;

      const pill = el.querySelector('.central-enter-pill');
      if (pill) {
        pill.addEventListener('pointerdown', e => e.stopPropagation());
        pill.addEventListener('click', e => { e.stopPropagation(); openDeepDiveForNode(n.id); });
      }

      const port = el.querySelector('.n-port');
      if (port) {
        port.addEventListener('pointerdown', e => {
          e.stopPropagation();
          e.preventDefault();
          if (!editMode) return;
          beginLinkDrag(n.id, e.clientX, e.clientY);
        });
      }

      el.addEventListener('mouseenter', () => {
        hoveredEndpointId = n.id;
        if (n.tier === 'pathway-hub' && n.pathwayId) previewPathwayId = n.pathwayId;
        scheduleHoverCard(n);
      });
      el.addEventListener('mouseleave', () => {
        if (hoveredEndpointId === n.id) hoveredEndpointId = null;
        if (n.tier === 'pathway-hub' && previewPathwayId === n.pathwayId) previewPathwayId = null;
        hideHoverCard();
      });

      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        if (e.target.closest('.central-enter-pill') || e.target.closest('.n-port')) return;
        e.stopPropagation();
        hideHoverCard();
        if (editMode && !n.locked && (e.shiftKey || linkModeActive)) {
          e.preventDefault();
          beginLinkDrag(n.id, e.clientX, e.clientY);
          return;
        }
        nodeDrag = { node: n, el, startX: e.clientX, startY: e.clientY, origX: n.x, origY: n.y, camStartX: cam.targetX, camStartY: cam.targetY, moved: false };
      });

      domLayerEl.appendChild(el);
      nodeEls.set(n.id, el);
      nodeParts.set(n.id, { wrap: el.querySelector('.n-core-wrap'), core: el.querySelector('.n-core'), caption: el.querySelector('.n-caption') });
    });

    rebuildSubnodeDomElements();
    syncPathwayBuilderUI();
    measureLabels();
  }

  function measureLabels() {
    labelSize.clear();
    nodeParts.forEach((parts, id) => {
      labelSize.set(id, { w: parts.caption.offsetWidth || 120, h: parts.caption.offsetHeight || 18 });
    });
    subnodeEls.forEach(item => {
      item.w = item.el.offsetWidth || 140;
      item.h = item.el.offsetHeight || 22;
    });
  }

  function refreshNodeCaption(n) {
    const parts = nodeParts.get(n.id);
    if (!parts) return;
    const t = parts.caption.querySelector('.n-title');
    if (t) t.textContent = displayTitle(n);
    let tagEl = parts.caption.querySelector('.n-tag');
    if (n.tag) {
      if (!tagEl) {
        tagEl = document.createElement('div');
        tagEl.className = 'n-tag';
        parts.caption.appendChild(tagEl);
      }
      tagEl.textContent = n.tag;
    } else if (tagEl) {
      tagEl.remove();
    }
    labelSize.set(n.id, { w: parts.caption.offsetWidth || 120, h: parts.caption.offsetHeight || 18 });
  }

  function rebuildSubnodeDomElements() {
    subnodeEls.forEach(item => item.el.remove());
    subnodeEls = [];
    if (!selectedNodeId) return;
    const parent = nodeById(selectedNodeId);
    if (!parent || parent.locked || !parent.subnodes || !parent.subnodes.length) return;
    const degs = getSubnodeAngles(parent.subnodes.length, parent.tier === 'central-crystal');

    parent.subnodes.forEach((sub, idx) => {
      const angleRad = (degs[idx] * Math.PI) / 180;
      const cosA = Math.cos(angleRad);
      let side = 'right';
      if (Math.abs(cosA) < 0.22) side = 'top';
      else if (cosA < 0) side = 'left';

      const el = document.createElement('div');
      el.className = `neural-subnode side-${side}`;
      el.dataset.subId = sub.id;
      el.innerHTML = `<span class="sn-pin"></span><span class="sn-label">${escapeHtml(sub.title)}</span><button class="sn-port" type="button" title="اسحب للربط">+</button>`;

      el.querySelector('.sn-port').addEventListener('pointerdown', e => {
        e.stopPropagation();
        e.preventDefault();
        if (editMode) beginLinkDrag(sub.id, e.clientX, e.clientY);
      });
      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.stopPropagation();
        if (editMode && (e.shiftKey || linkModeActive)) {
          e.preventDefault();
          beginLinkDrag(sub.id, e.clientX, e.clientY);
        }
      });
      el.addEventListener('click', e => {
        e.stopPropagation();
        if (quickConnectFromId && quickConnectFromId !== sub.id) {
          openLinkCategoryPicker(quickConnectFromId, sub.id, W / 2, H / 2);
          quickConnectFromId = null;
          updateHintText();
          return;
        }
        highlightedSubId = sub.id;
        syncSubnodeHighlight();
        if (sideDrawerOpen && drawerEl) {
          const card = drawerEl.querySelector(`[data-drawer-sub="${sub.id}"]`);
          if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else {
          openDeepDiveForNode(parent.id);
        }
      });
      el.addEventListener('mouseenter', () => { hoveredEndpointId = sub.id; highlightedSubId = sub.id; syncSubnodeHighlight(); });
      el.addEventListener('mouseleave', () => { if (hoveredEndpointId === sub.id) hoveredEndpointId = null; highlightedSubId = null; syncSubnodeHighlight(); });

      domLayerEl.appendChild(el);
      subnodeEls.push({ sub, parent, angleRad, side, el, w: el.offsetWidth || 140, h: el.offsetHeight || 22 });
    });
  }

  function syncSubnodeHighlight() {
    subnodeEls.forEach(item => item.el.classList.toggle('highlighted', item.sub.id === highlightedSubId));
    if (drawerEl) {
      drawerEl.querySelectorAll('[data-drawer-sub]').forEach(card => card.classList.toggle('highlighted', card.getAttribute('data-drawer-sub') === highlightedSubId));
    }
  }

  let connectedPeers = new Set();

  function syncNodeVisualClasses() {
    connectedPeers = new Set();
    if (selectedNodeId) {
      links.forEach(lk => {
        if (activeLens !== 'all' && lk.cat !== activeLens) return;
        const peer = peerNodeIdFor(lk, selectedNodeId);
        if (peer) connectedPeers.add(peer);
      });
    }
    const lensNodes = new Set();
    if (activeLens !== 'all') {
      links.forEach(lk => {
        if (lk.cat !== activeLens) return;
        const a = parentIdOf(lk.from), b = parentIdOf(lk.to);
        if (a) lensNodes.add(a);
        if (b) lensNodes.add(b);
      });
    }
    nodes.forEach(n => {
      const el = nodeEls.get(n.id);
      if (!el) return;
      const isSel = n.id === selectedNodeId;
      const isPeer = connectedPeers.has(n.id);
      const isTarget = linkDrag && linkDrag.snapTargetId === n.id;
      let dimmed = false;
      if (!pathwayBuilder.active) {
        if (selectedNodeId) dimmed = !isSel && !isPeer;
        else if (activeLens !== 'all') dimmed = !lensNodes.has(n.id);
      }
      el.classList.toggle('selected', isSel);
      el.classList.toggle('connected-peer', isPeer);
      el.classList.toggle('dimmed', dimmed && !isTarget);
      el.classList.toggle('link-target', Boolean(isTarget));
    });
    subnodeEls.forEach(item => item.el.classList.toggle('link-target', Boolean(linkDrag && linkDrag.snapTargetId === item.sub.id)));
  }

  // ==========================================================================
  // 6. CLICK DISPATCHER BY TIER
  // ==========================================================================
  function handleNodeClick(node) {
    if (!node) return;
    closePathwaysDropdown();
    hideHoverCard();

    if (pathwayBuilder.active) {
      toggleNodeInPathwayBuilder(node);
      return;
    }

    if (node.locked) {
      const el = nodeEls.get(node.id);
      nodeEls.forEach(other => other.classList.remove('locked-peek'));
      if (el) {
        el.classList.add('locked-peek');
        clearTimeout(lockedPeekTimer);
        lockedPeekTimer = setTimeout(() => el.classList.remove('locked-peek'), 3600);
      }
      if (editMode) openSideDrawerForNode(node.id);
      return;
    }

    if (node.tier === 'pathway-hub' && node.pathwayId) {
      if (editMode) {
        openSideDrawerForNode(node.id);
        return;
      }
      focusNodeOnCanvasOnly(node.id);
      openPathwayDeck(node.pathwayId, 0);
      return;
    }

    if (node.tier === 'central-crystal') {
      closeDrawerOnly();
      focusNodeOnCanvasOnly(node.id);
      updateHintText();
      return;
    }

    if (node.deepDive && !editMode) {
      closeDrawerOnly();
      focusNodeOnCanvasOnly(node.id);
      openDeepDiveForNode(node.id);
      return;
    }

    openSideDrawerForNode(node.id);
  }

  function focusNodeOnCanvasOnly(nodeId, instant) {
    const node = nodeById(nodeId);
    if (!node) return;
    selectedNodeId = node.id;
    highlightedSubId = null;
    bloomAnim = instant ? 1 : 0.05;
    rebuildSubnodeDomElements();
    cam.targetOffsetX = 0;
    flyTo(node, 0.92);
    if (instant) { cam.x = cam.targetX; cam.y = cam.targetY; cam.zoom = cam.targetZoom; cam.offsetX = 0; }
    syncNodeVisualClasses();
  }

  function clearSelection() {
    selectedNodeId = null;
    highlightedSubId = null;
    bloomAnim = 0;
    rebuildSubnodeDomElements();
    closeDrawerOnly();
    cam.targetOffsetX = 0;
    syncNodeVisualClasses();
    updateHintText();
  }

  // ==========================================================================
  // 7. HOVER PREVIEW CARD (معاينة زجاجية سريعة قبل الضغط)
  // ==========================================================================
  let hoverTimer = null;
  let hoverNodeId = null;

  function clickHintFor(n) {
    if (n.locked) return n.lockReason || 'مرحلة مغلقة منهجياً';
    if (editMode) return 'اضغط للتحرير • اسحب لتحريك العقدة';
    if (n.tier === 'central-crystal') return 'اضغط لإضاءة شبكتها ثم ادخل لتفاصيلها';
    if (n.tier === 'pathway-hub') return 'اضغط لفتح رزمة المسار المتراكبة';
    if (n.deepDive) return 'اضغط للغوص العميق وسط الشاشة';
    return 'اضغط لعرض التفاصيل في اللوح الجانبي';
  }

  function scheduleHoverCard(n) {
    clearTimeout(hoverTimer);
    if (deepDiveOpen || panDrag || nodeDrag || linkDrag || window.innerWidth < 760) return;
    hoverTimer = setTimeout(() => showHoverCard(n), 380);
  }

  function showHoverCard(n) {
    if (!hoverCardEl || deepDiveOpen || nodeDrag || panDrag) return;
    hoverNodeId = n.id;
    const meta = TIER_META[tierOf(n)];
    const summary = String(n.summary || '').trim();
    const snippet = summary.length > 150 ? summary.slice(0, 148) + '…' : summary;
    hoverCardEl.innerHTML = `
      <div class="nhc-thumb">${coverImgTag(n, '', '')}</div>
      <div class="nhc-body">
        <div class="nhc-meta"><span class="nhc-tier tier-dot-${tierOf(n)}"></span><span>${escapeHtml(n.tag || meta.label)}</span></div>
        <div class="nhc-title">${escapeHtml(n.title)}</div>
        ${snippet ? `<div class="nhc-summary">${escapeHtml(snippet)}</div>` : ''}
        <div class="nhc-hint${n.locked ? ' locked' : ''}">${escapeHtml(clickHintFor(n))}</div>
      </div>`;
    positionHoverCard(n);
    hoverCardEl.classList.add('show');
  }

  function positionHoverCard(n) {
    if (!hoverCardEl || hoverNodeId !== n.id) return;
    const sp = worldToScreen(n.x, n.y);
    const cw = 300, ch = hoverCardEl.offsetHeight || 120;
    let x = sp.x + 34;
    if (x + cw > W - 16) x = sp.x - 34 - cw;
    let y = clamp(sp.y - ch / 2, 70, H - ch - 80);
    hoverCardEl.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
  }

  function hideHoverCard() {
    clearTimeout(hoverTimer);
    hoverNodeId = null;
    if (hoverCardEl) hoverCardEl.classList.remove('show');
  }

  // ==========================================================================
  // 8. DEEP-DIVE MODE & STACKED FROSTED GLASS DECK (بطاقة زجاجية بصورة + نص)
  // ==========================================================================
  function nodeToDeckCard(node, index, total, kickerPrefix) {
    const paras = String(node.summary || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
    const chips = [];
    if (node.tag) chips.push(node.tag);
    if ((node.subnodes || []).length) chips.push(`${toAr(node.subnodes.length)} تفريعات`);
    if ((node.attachments || []).length) chips.push(`${toAr(node.attachments.length)} مرفقات`);
    return {
      id: 'dc-' + node.id,
      nodeId: node.id,
      cover: node.cover,
      coverSeed: node.id,
      chips,
      kicker: kickerPrefix || node.kind || TIER_META[tierOf(node)].label,
      title: node.title,
      lead: paras[0] || '',
      body: paras.slice(1),
      axiom: node.axiom || '',
      subnodes: clone(node.subnodes || []),
      attachments: clone(node.attachments || [])
    };
  }

  function openOnboardingDeck(startIndex) {
    closePathwaysDropdown();
    closeDrawerOnly();
    const anchors = ['stage-1', 'n-wing-sharia', 'stage-2', 'n-wing-policies'];
    const cards = DATA.onboardingDeck.cards.map((c, idx) => ({
      id: c.id, nodeId: anchors[idx] || HEART_ID, cover: c.cover, coverSeed: c.id, chips: c.chips || [],
      kicker: c.kicker, title: c.title, lead: c.lead, body: c.body || [], axiom: c.axiom || '', subnodes: [], attachments: [], isOnboarding: true
    }));
    activeDeck = { title: DATA.onboardingDeck.title, originNodeId: HEART_ID, pathwayId: 'path-intro', cards, index: clamp(startIndex || 0, 0, cards.length - 1), isOnboarding: true };
    presentActiveDeck();
  }

  function openPathwayDeck(pathwayId, startIndex) {
    const pw = pathways.find(p => p.id === pathwayId);
    if (!pw) return;
    if (pw.isOnboardingDeck) { openOnboardingDeck(startIndex || 0); return; }
    closePathwaysDropdown();
    closeDrawerOnly();
    const list = (pw.nodeIds || []).map(nodeById).filter(Boolean);
    if (!list.length) return;
    const cards = list.map((n, i) => {
      const c = nodeToDeckCard(n, i, list.length, `المحطة ${toAr(i + 1)} من ${toAr(list.length)} • ${n.kind || TIER_META[tierOf(n)].label}`);
      return c;
    });
    activeDeck = { title: pw.title, originNodeId: list[0].id, pathwayId: pw.id, cards, index: clamp(startIndex || 0, 0, cards.length - 1), isOnboarding: false };
    presentActiveDeck();
  }

  function openDeepDiveForNode(nodeId) {
    const main = nodeById(nodeId);
    if (!main || main.locked) return;
    closePathwaysDropdown();
    closeDrawerOnly();
    const deckNodes = [main];
    links.forEach(lk => {
      const peerId = peerNodeIdFor(lk, main.id);
      const peer = peerId && nodeById(peerId);
      if (!peer || peer.locked || peer.tier === 'pathway-hub') return;
      if (!deckNodes.includes(peer) && deckNodes.length < 6) deckNodes.push(peer);
    });
    const cards = deckNodes.map((n, i) => nodeToDeckCard(n, i, deckNodes.length, i === 0 ? (n.kind || 'العقدة المختارة') : `امتداد مرتبط • ${n.kind || TIER_META[tierOf(n)].label}`));
    activeDeck = { title: main.title, originNodeId: main.id, pathwayId: null, cards, index: 0, isOnboarding: false };
    presentActiveDeck();
  }

  function presentActiveDeck() {
    if (!deepDiveOverlayEl || !activeDeck.cards.length) return;
    hideHoverCard();
    deepDiveOpen = true;
    workspaceEl.classList.add('deep-dive-open');
    deepDiveOverlayEl.classList.add('open');
    renderActiveDeckCard(0);
  }

  function stepDeck(delta) {
    if (!deepDiveOpen) return;
    const next = activeDeck.index + delta;
    if (next < 0 || next >= activeDeck.cards.length) return;
    activeDeck.index = next;
    renderActiveDeckCard(delta);
  }

  function goToDeckIndex(idx) {
    if (!deepDiveOpen || idx < 0 || idx >= activeDeck.cards.length || idx === activeDeck.index) return;
    const dir = idx > activeDeck.index ? 1 : -1;
    activeDeck.index = idx;
    renderActiveDeckCard(dir);
  }

  function attachmentTypeLabel(type) {
    if (type === 'video') return 'عرض مرئي';
    if (type === 'image') return 'صورة';
    if (type === 'pdf') return 'وثيقة مصورة';
    if (type === 'doc') return 'مذكرة نصية';
    return 'مرفق';
  }

  function readingMinutes(card) {
    const words = [card.lead, card.axiom].concat(card.body || []).concat((card.subnodes || []).map(s => s.title + ' ' + (s.note || ''))).join(' ').split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 170));
  }

  function renderActiveDeckCard(direction) {
    const card = activeDeck.cards[activeDeck.index];
    if (!card) return;
    const total = activeDeck.cards.length;

    if (ddContextLabelEl) ddContextLabelEl.textContent = activeDeck.title;
    if (ddEditBtnEl) ddEditBtnEl.hidden = !(editMode && card.nodeId && !card.isOnboarding);

    if (card.nodeId) {
      const bg = nodeById(card.nodeId);
      if (bg) {
        if (!bg.locked) {
          selectedNodeId = bg.id;
          bloomAnim = 1;
          rebuildSubnodeDomElements();
          syncNodeVisualClasses();
        }
        cam.targetOffsetX = 0;
        cam.targetX = bg.x;
        cam.targetY = bg.y;
      }
    }

    const bodyHtml = (card.body || []).map(p => `<p class="dd-body-p">${escapeHtml(p)}</p>`).join('');
    const subsHtml = (card.subnodes || []).length ? `
      <div class="dd-section-label">التفريعات</div>
      <div class="dd-subnodes-grid">
        ${card.subnodes.map((sn, i) => `<div class="dd-sub-chip"><div class="dd-sub-chip-title"><span class="dd-sub-num">${toAr(i + 1)}</span>${escapeHtml(sn.title)}</div>${sn.note ? `<div class="dd-sub-chip-note">${escapeHtml(sn.note)}</div>` : ''}</div>`).join('')}
      </div>` : '';
    const videos = (card.attachments || []).filter(a => a.type === 'video');
    const docs = (card.attachments || []).filter(a => a.type !== 'video');
    const videosHtml = videos.length ? `<div class="dd-section-label">العروض المرئية</div><div class="dd-video-grid">${videos.map(v => {
      const r = resolveAssetPath(v.path);
      return `<div class="video-card"><video controls preload="metadata" playsinline src="${r}"></video><div class="video-card-cap"><span>${escapeHtml(v.label)}</span><a href="${r}" target="_blank" rel="noopener">فتح ↗</a></div></div>`;
    }).join('')}</div>` : '';
    const docsHtml = docs.length ? `<div class="dd-section-label">الوثائق المرفقة</div><div class="dd-attachments-row">${docs.map(d => {
      const r = resolveAssetPath(d.path);
      return `<a class="dd-att-pill" href="${r}" target="_blank" rel="noopener"><span class="dd-att-type">${attachmentTypeLabel(d.type)}</span><span>${escapeHtml(d.label)}</span><span class="dd-att-arrow">↗</span></a>`;
    }).join('')}</div>` : '';

    const chipsHtml = (card.chips || []).slice(0, 3).map(c => `<span class="dd-glass-chip">${escapeHtml(c)}</span>`).join('');

    ddCardBodyEl.innerHTML = `
      <div class="dd-card-scroll" id="dd-card-scroll">
        <div class="dd-kicker">${escapeHtml(card.kicker)}</div>
        <h2 class="dd-title">${escapeHtml(card.title)}</h2>
        <div class="dd-meta-row"><span>${toAr(activeDeck.index + 1)} / ${toAr(total)}</span><span class="dd-meta-sep"></span><span>قراءة ${toAr(readingMinutes(card))} د</span></div>
        ${card.lead ? `<p class="dd-lead">${escapeHtml(card.lead)}</p>` : ''}
        ${bodyHtml}
        ${card.axiom ? `<div class="dd-axiom-box"><span class="dd-axiom-label">الضابط الحاكم</span>${escapeHtml(card.axiom)}</div>` : ''}
        ${subsHtml}${videosHtml}${docsHtml}
      </div>
      <div class="dd-cover-col">
        <div class="dd-cover">
          ${coverImgTag({ id: card.coverSeed, cover: card.cover, title: card.title }, '', card.title)}
          <span class="dd-cover-index">${toAr(String(activeDeck.index + 1).padStart(2, '0'))}</span>
          <div class="dd-cover-chips">${chipsHtml}</div>
        </div>
      </div>`;

    bindDeckWheel();

    if (direction && ddPrimaryCardEl) {
      ddPrimaryCardEl.classList.remove('step-forward', 'step-back');
      void ddPrimaryCardEl.offsetWidth;
      ddPrimaryCardEl.classList.add(direction > 0 ? 'step-forward' : 'step-back');
    }

    ddDotsEl.innerHTML = activeDeck.cards.map((_, i) => `<button class="dd-dot${i === activeDeck.index ? ' active' : ''}${i < activeDeck.index ? ' done' : ''}" data-dd-idx="${i}" type="button" aria-label="بطاقة ${toAr(i + 1)}"></button>`).join('');
    ddDotsEl.querySelectorAll('[data-dd-idx]').forEach(dot => dot.addEventListener('click', () => goToDeckIndex(parseInt(dot.getAttribute('data-dd-idx'), 10))));

    ddPrevBtnEl.disabled = activeDeck.index <= 0;
    if (activeDeck.index < total - 1) {
      ddNextBtnEl.textContent = 'التالية ⟵';
      ddNextBtnEl.onclick = () => stepDeck(1);
    } else {
      ddNextBtnEl.textContent = activeDeck.isOnboarding ? 'ابدأ التجول في الفضاء ✓' : 'إنهاء والعودة للعُقد ✓';
      ddNextBtnEl.onclick = () => closeDeepDive();
    }

    const rest = activeDeck.cards.slice(activeDeck.index + 1, activeDeck.index + 4);
    ddPeekWrapEl.innerHTML = rest.map((rc, i) => `
      <div class="dd-peek-card peek-${i + 1}" data-peek-target="${activeDeck.index + 1 + i}">
        <div class="dd-peek-head">
          ${i === 0 ? `<span class="dd-peek-thumb">${coverImgTag({ id: rc.coverSeed, cover: rc.cover }, '', '')}</span>` : ''}
          <div class="dd-peek-text">
            <div class="dd-peek-kicker">${escapeHtml(rc.kicker)}</div>
            ${i === 0 ? `<div class="dd-peek-title">${escapeHtml(rc.title)}</div>` : ''}
          </div>
          ${i === 0 ? '<span class="dd-peek-hint">التالية ↑</span>' : ''}
        </div>
      </div>`).join('');
    ddPeekWrapEl.querySelectorAll('[data-peek-target]').forEach(pk => pk.addEventListener('click', () => goToDeckIndex(parseInt(pk.getAttribute('data-peek-target'), 10))));
  }

  // التنقل بعجلة الفأرة: عند نهاية النص تنتقل للبطاقة التالية بهدوء (مع فاصل زمني لمنع القفز)
  let wheelAccum = 0;
  let wheelLockUntil = 0;
  function bindDeckWheel() {
    const sc = document.getElementById('dd-card-scroll');
    if (!sc) return;
    sc.addEventListener('wheel', e => {
      const now = performance.now();
      if (now < wheelLockUntil) return;
      const atBottom = sc.scrollTop + sc.clientHeight >= sc.scrollHeight - 2;
      const atTop = sc.scrollTop <= 1;
      if ((e.deltaY > 0 && atBottom) || (e.deltaY < 0 && atTop)) {
        wheelAccum += e.deltaY;
        if (Math.abs(wheelAccum) > 220) {
          const dir = wheelAccum > 0 ? 1 : -1;
          wheelAccum = 0;
          wheelLockUntil = now + 750;
          stepDeck(dir);
        }
      } else {
        wheelAccum = 0;
      }
    }, { passive: true });
  }

  function closeDeepDive() {
    if (!deepDiveOpen) return;
    const wasOnboarding = activeDeck.isOnboarding;
    deepDiveOpen = false;
    if (deepDiveOverlayEl) deepDiveOverlayEl.classList.remove('open');
    if (workspaceEl) workspaceEl.classList.remove('deep-dive-open');
    if (wasOnboarding) {
      clearSelection();
      fitCamera(false);
    } else {
      updateHintText();
    }
  }

  // ==========================================================================
  // 9. SIDE GLASS DRAWER — وضع قراءة نظيف / وضع تحرير مباشر بالحفظ التلقائي
  // ==========================================================================
  function openSideDrawerForNode(nodeId, opts) {
    const o = opts || {};
    const node = nodeById(nodeId);
    if (!node) return;
    if (node.locked && !editMode) return;
    closeDeepDive();
    selectedNodeId = node.id;
    sideDrawerOpen = true;
    highlightedSubId = null;
    bloomAnim = o.instant ? 1 : 0.05;
    rebuildSubnodeDomElements();
    renderDetailDrawer();
    drawerEl.classList.add('open');
    workspaceEl.classList.add('drawer-open');
    cam.targetOffsetX = W > 960 ? 195 : 0;
    flyTo(node, 0.92);
    if (o.instant) { cam.x = cam.targetX; cam.y = cam.targetY; cam.zoom = cam.targetZoom; cam.offsetX = cam.targetOffsetX; }
    syncNodeVisualClasses();
  }

  function closeDrawerOnly() {
    sideDrawerOpen = false;
    if (drawerEl) drawerEl.classList.remove('open');
    if (workspaceEl) workspaceEl.classList.remove('drawer-open');
  }

  function closeDrawer() {
    closeDrawerOnly();
    clearSelection();
  }

  function attachmentsReadHtml(atts) {
    return atts.map(att => {
      const r = resolveAssetPath(att.path);
      if (att.type === 'video') {
        return `<div class="video-card"><video controls preload="metadata" playsinline src="${r}"></video><div class="video-card-cap"><span>${escapeHtml(att.label)}</span><a href="${r}" target="_blank" rel="noopener">فتح ↗</a></div></div>`;
      }
      if (att.type === 'image') {
        return `<a class="image-card" href="${r}" target="_blank" rel="noopener"><img src="${r}" alt="${escapeHtml(att.label)}" /><div class="video-card-cap"><span>${escapeHtml(att.label)}</span></div></a>`;
      }
      return `<a class="attachment-row" href="${r}" target="_blank" rel="noopener"><div class="att-meta"><span class="att-type-tag">${attachmentTypeLabel(att.type)}</span><span class="att-label">${escapeHtml(att.label)}</span></div><span class="att-arrow">↗</span></a>`;
    }).join('');
  }

  function connectionsHtml(node, editable) {
    const nodeLinks = links.filter(lk => linkTouchesNode(lk, node.id));
    if (!nodeLinks.length) return `<div class="drawer-empty">لا توجد روابط بعد${editable ? ' — استخدم زر «ربط بعقدة» بالأعلى' : ''}.</div>`;
    return nodeLinks.map(lk => {
      const cat = getCategory(lk.cat);
      const peer = nodeById(peerNodeIdFor(lk, node.id));
      return `
        <div class="conn-card" data-jump-node="${escapeHtml(peer ? peer.id : '')}">
          <span class="conn-dot" style="background:${cat.color};"></span>
          <div class="conn-text">
            <div class="conn-peer-title">${escapeHtml(peer ? displayTitle(peer) : 'نقطة مرتبطة')}</div>
            <div class="conn-note">${escapeHtml(cat.label)}${lk.note && lk.note !== cat.label ? ' — ' + escapeHtml(lk.note) : ''}</div>
          </div>
          ${editable ? `<button class="conn-del-btn" data-del-link="${escapeHtml(lk.id)}" type="button" title="فك الرابطة">✕</button>` : '<span class="conn-arrow">⟵</span>'}
        </div>`;
    }).join('');
  }

  function renderDetailDrawer() {
    const node = nodeById(selectedNodeId);
    if (!node || !drawerEl) return;
    if (editMode) renderDrawerEdit(node);
    else renderDrawerRead(node);
  }

  function renderDrawerRead(node) {
    const atts = node.attachments || [];
    const subs = node.subnodes || [];
    drawerEl.innerHTML = `
      <div class="drawer-topbar">
        <span class="drawer-kind-badge">${escapeHtml(node.kind || TIER_META[tierOf(node)].label)}</span>
        <div class="drawer-top-actions">
          <button id="drawer-btn-center-expand" class="drawer-center-expand-btn" type="button">توسيط وغوص عميق ⤢</button>
          <button id="drawer-btn-close" class="drawer-close-btn" type="button" title="إغلاق">✕</button>
        </div>
      </div>
      <div class="drawer-scroll">
        <div class="drawer-hero">
          ${coverImgTag(node, '', node.title)}
          ${node.tag ? `<span class="dd-glass-chip drawer-hero-chip">${escapeHtml(node.tag)}</span>` : ''}
        </div>
        <div>
          <h2 class="drawer-node-title">${escapeHtml(node.title)}</h2>
          <p class="drawer-summary-text">${escapeHtml(node.summary || '')}</p>
          ${node.axiom ? `<div class="drawer-axiom-callout">${escapeHtml(node.axiom)}</div>` : ''}
        </div>
        ${subs.length ? `<div class="drawer-section"><div class="drawer-sec-head"><span class="drawer-sec-title">التفريعات</span><span class="drawer-sec-count">${toAr(subs.length)}</span></div><div class="subnodes-stack">${subs.map((sn, i) => `<div class="subnode-card" data-drawer-sub="${escapeHtml(sn.id)}"><div class="subnode-card-head"><span class="subnode-card-title">${escapeHtml(sn.title)}</span><span class="subnode-card-num">${toAr(String(i + 1).padStart(2, '0'))}</span></div>${sn.note ? `<div class="subnode-card-note">${escapeHtml(sn.note)}</div>` : ''}</div>`).join('')}</div></div>` : ''}
        ${atts.length ? `<div class="drawer-section"><div class="drawer-sec-head"><span class="drawer-sec-title">المرفقات والعروض</span><span class="drawer-sec-count">${toAr(atts.length)}</span></div><div class="media-stack">${attachmentsReadHtml(atts)}</div></div>` : ''}
        <div class="drawer-section"><div class="drawer-sec-head"><span class="drawer-sec-title">مرتبطة بـ</span><span class="drawer-sec-count">اضغط للانتقال</span></div><div class="connections-stack">${connectionsHtml(node, false)}</div></div>
      </div>`;

    drawerEl.querySelector('#drawer-btn-close').addEventListener('click', closeDrawer);
    drawerEl.querySelector('#drawer-btn-center-expand').addEventListener('click', () => openDeepDiveForNode(node.id));
    bindCommonDrawerEvents(node);
  }

  function renderDrawerEdit(node) {
    const atts = node.attachments || [];
    const subs = node.subnodes || [];
    const isCentral = node.tier === 'central-crystal';
    const tierOptions = ['deep-doc', 'detail', 'axiom', 'pathway-hub'];

    drawerEl.innerHTML = `
      <div class="drawer-topbar">
        <span class="drawer-kind-badge edit-badge">وضع التحرير <span id="drawer-save-indicator" class="save-indicator">حُفظ تلقائياً ✓</span></span>
        <div class="drawer-top-actions">
          ${!node.locked ? '<button id="drawer-btn-center-expand" class="drawer-mini-btn" type="button" title="معاينة كما يراها القارئ">معاينة ⤢</button>' : ''}
          <button id="drawer-btn-link-search" class="drawer-mini-btn" type="button">ربط بعقدة ☍</button>
          <button id="drawer-btn-close" class="drawer-close-btn" type="button" title="إغلاق">✕</button>
        </div>
      </div>
      <div class="drawer-scroll">
        <div class="drawer-hero editable">
          ${coverImgTag(node, '', node.title)}
          <div class="hero-edit-actions">
            <label class="dd-glass-chip hero-btn">تغيير الصورة<input id="ed-cover-input" type="file" accept="image/*" hidden /></label>
            ${node.cover ? '<button id="ed-cover-remove" class="dd-glass-chip hero-btn" type="button">إزالة</button>' : ''}
          </div>
        </div>

        <div class="ed-group">
          <label class="ed-label" for="ed-title">العنوان الكامل (يظهر في البطاقات)</label>
          <input id="ed-title" class="ed-title" type="text" value="${escapeHtml(node.title)}" />
          <div class="ed-row-2">
            <div>
              <label class="ed-label" for="ed-short">الاسم المختصر على الخريطة</label>
              <input id="ed-short" class="ed-input" type="text" value="${escapeHtml(node.short || '')}" placeholder="اختياري — يقلل الزحام النصي" />
            </div>
            <div>
              <label class="ed-label" for="ed-tag">وسم قصير</label>
              <input id="ed-tag" class="ed-input" type="text" value="${escapeHtml(node.tag || '')}" placeholder="مثال: الرافد الأول" />
            </div>
          </div>
          <label class="ed-label" for="ed-kind">التصنيف الوصفي</label>
          <input id="ed-kind" class="ed-input" type="text" value="${escapeHtml(node.kind || '')}" />
        </div>

        <div class="ed-group">
          <label class="ed-label" for="ed-summary">النص الأساسي <span class="ed-hint">كل سطر جديد يصبح فقرة مستقلة</span></label>
          <textarea id="ed-summary" class="ed-textarea" rows="5">${escapeHtml(node.summary || '')}</textarea>
          <label class="ed-label" for="ed-axiom">الضابط أو القاعدة الحاكمة (اختياري)</label>
          <textarea id="ed-axiom" class="ed-textarea compact" rows="2">${escapeHtml(node.axiom || '')}</textarea>
        </div>

        ${!isCentral ? `
        <div class="ed-group">
          <span class="ed-label">نوع العقدة ووزنها البصري</span>
          <div class="ed-segment" id="ed-tier-seg">
            ${tierOptions.map(t => `<button type="button" class="ed-seg-btn${tierOf(node) === t ? ' active' : ''}" data-tier="${t}"><span class="seg-ico tier-dot-${t}"></span>${TIER_META[t].label}</button>`).join('')}
          </div>
          <label class="ed-switch-row">
            <span><strong>فتح فوري في الغوص العميق</strong><small>تظهر البطاقة وسط الشاشة المغبشة مباشرة عند الضغط</small></span>
            <span class="ed-switch"><input id="ed-deepdive" type="checkbox" ${node.deepDive ? 'checked' : ''} /><i></i></span>
          </label>
        </div>` : ''}

        <div class="drawer-section">
          <div class="drawer-sec-head"><span class="drawer-sec-title">التفريعات المدارية</span><button id="ed-add-sub" class="drawer-mini-btn" type="button">+ تفريع</button></div>
          <div class="subnodes-stack" id="ed-subs">
            ${subs.map((sn, i) => `
              <div class="ed-sub-row" data-drawer-sub="${escapeHtml(sn.id)}" data-sub-idx="${i}">
                <input class="ed-input ed-sub-title" type="text" value="${escapeHtml(sn.title)}" placeholder="عنوان التفريع" />
                <textarea class="ed-textarea compact ed-sub-note" rows="2" placeholder="شرح مختصر">${escapeHtml(sn.note || '')}</textarea>
                <button class="ed-row-del" type="button" title="حذف التفريع">✕</button>
              </div>`).join('') || '<div class="drawer-empty">لا توجد تفريعات — أضف تفريعاً ليدور حول العقدة في الفضاء.</div>'}
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-sec-head"><span class="drawer-sec-title">المرفقات</span><span class="drawer-sec-count">${toAr(atts.length)}</span></div>
          <div class="ed-att-list">
            ${atts.map((att, i) => `
              <div class="ed-att-row" data-att-idx="${i}">
                <span class="att-type-tag">${attachmentTypeLabel(att.type)}</span>
                <input class="ed-input ed-att-label" type="text" value="${escapeHtml(att.label)}" />
                <a class="ed-att-open" href="${resolveAssetPath(att.path)}" target="_blank" rel="noopener" title="فتح">↗</a>
                <button class="ed-row-del" type="button" title="حذف المرفق">✕</button>
              </div>`).join('')}
          </div>
          <label class="ed-dropzone" id="ed-dropzone">
            <input id="ed-att-files" type="file" multiple accept="image/*,video/*,.pdf,.doc,.docx,.md" hidden />
            <span class="ed-drop-ico">⇪</span>
            <span><strong>اسحب الملفات هنا</strong> أو اضغط للاختيار</span>
            <small>الصور تُحفظ داخل المنصة • الفيديو والوثائق تُربط بمجلد المفاهيم الرئيسية</small>
          </label>
          <div class="ed-inline-add">
            <input id="ed-att-path" class="ed-input" type="text" placeholder="أو الصق رابطاً أو مساراً لملف…" />
            <button id="ed-att-path-add" class="drawer-mini-btn" type="button">إضافة</button>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-sec-head"><span class="drawer-sec-title">الروابط العصبية</span></div>
          <div class="connections-stack">${connectionsHtml(node, true)}</div>
        </div>

        ${!isCentral ? '<div class="drawer-section ed-danger-zone"><button id="ed-delete-node" class="ed-danger-btn" type="button">حذف هذه العقدة</button></div>' : ''}
      </div>`;

    bindEditDrawerEvents(node);
    bindCommonDrawerEvents(node);
  }

  function bindCommonDrawerEvents(node) {
    drawerEl.querySelectorAll('[data-drawer-sub]').forEach(card => {
      const sid = card.getAttribute('data-drawer-sub');
      card.addEventListener('mouseenter', () => { highlightedSubId = sid; syncSubnodeHighlight(); });
      card.addEventListener('mouseleave', () => { highlightedSubId = null; syncSubnodeHighlight(); });
    });
    drawerEl.querySelectorAll('[data-del-link]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const lid = btn.getAttribute('data-del-link');
        links = links.filter(l => l.id !== lid);
        saveState();
        syncNodeVisualClasses();
        renderDetailDrawer();
      });
    });
    drawerEl.querySelectorAll('[data-jump-node]').forEach(card => {
      card.addEventListener('click', () => {
        const target = nodeById(card.getAttribute('data-jump-node'));
        if (target) handleNodeClick(target);
      });
    });
  }

  const debouncedSave = debounce(() => saveState(), 450);

  function guessAttachmentType(nameOrPath, mime) {
    const s = String(nameOrPath || '').toLowerCase();
    if ((mime || '').startsWith('image/') || /\.(png|jpe?g|webp|gif)$/.test(s)) return 'image';
    if ((mime || '').startsWith('video/') || /\.(mp4|webm|mov)$/.test(s)) return 'video';
    if (/\.pdf$/.test(s)) return 'pdf';
    return 'doc';
  }

  async function addAttachmentFiles(node, fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    node.attachments = node.attachments || [];
    let linkedExternally = 0;
    for (const file of files) {
      const type = guessAttachmentType(file.name, file.type);
      const label = file.name.replace(/\.[^.]+$/, '');
      if (type === 'image') {
        try {
          const dataUrl = await compressImageFile(file, 1400, 0.82);
          node.attachments.push({ type, label, path: dataUrl });
        } catch (_) {
          showToast('تعذر قراءة الصورة: ' + file.name, { tone: 'warn' });
        }
      } else {
        node.attachments.push({ type, label, path: '../Our Main Concepts/' + file.name });
        linkedExternally++;
      }
    }
    saveState();
    buildNodeDomElements();
    syncNodeVisualClasses();
    renderDetailDrawer();
    showToast(linkedExternally
      ? `أُضيفت المرفقات — تأكد من وجود ${toAr(linkedExternally)} ملف داخل مجلد المفاهيم الرئيسية ليعمل الرابط دائماً`
      : 'أُضيفت المرفقات وحُفظت', { duration: linkedExternally ? 5200 : 2600 });
  }

  function bindEditDrawerEvents(node) {
    const $ = sel => drawerEl.querySelector(sel);
    $('#drawer-btn-close').addEventListener('click', closeDrawer);
    const prev = $('#drawer-btn-center-expand');
    if (prev) prev.addEventListener('click', () => openDeepDiveForNode(node.id));
    $('#drawer-btn-link-search').addEventListener('click', () => {
      openSearchPalette({
        mode: 'pick',
        excludeId: node.id,
        title: 'اختر العقدة التي تريد ربطها بـ «' + displayTitle(node) + '»',
        onPick: targetId => openLinkCategoryPicker(node.id, targetId, W * 0.5, H * 0.5)
      });
    });

    // نصوص بالحفظ التلقائي دون إعادة رسم اللوح (للحفاظ على موضع الكتابة)
    const bindText = (sel, key, after) => {
      const inp = $(sel);
      if (!inp) return;
      inp.addEventListener('input', () => {
        node[key] = inp.value;
        if (after) after();
        debouncedSave();
      });
    };
    bindText('#ed-title', 'title', () => refreshNodeCaption(node));
    bindText('#ed-short', 'short', () => refreshNodeCaption(node));
    bindText('#ed-tag', 'tag', () => refreshNodeCaption(node));
    bindText('#ed-kind', 'kind', () => { const b = drawerEl.querySelector('.drawer-kind-badge'); if (b && !editMode) b.textContent = node.kind; });
    bindText('#ed-summary', 'summary');
    bindText('#ed-axiom', 'axiom');

    drawerEl.querySelectorAll('.ed-textarea').forEach(ta => {
      const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(380, ta.scrollHeight + 2) + 'px'; };
      ta.addEventListener('input', grow);
      requestAnimationFrame(grow);
    });

    const coverInp = $('#ed-cover-input');
    if (coverInp) {
      coverInp.addEventListener('change', async () => {
        const f = coverInp.files && coverInp.files[0];
        if (!f) return;
        try {
          node.cover = await compressImageFile(f, 1200, 0.8);
          saveState();
          renderDetailDrawer();
          showToast('تم تحديث صورة الغلاف');
        } catch (_) {
          showToast('تعذر قراءة الصورة', { tone: 'warn' });
        }
      });
    }
    const coverRm = $('#ed-cover-remove');
    if (coverRm) coverRm.addEventListener('click', () => { delete node.cover; saveState(); renderDetailDrawer(); });

    const seg = $('#ed-tier-seg');
    if (seg) {
      seg.querySelectorAll('[data-tier]').forEach(btn => btn.addEventListener('click', () => {
        const t = btn.getAttribute('data-tier');
        if (t === 'pathway-hub' && !node.pathwayId) {
          showToast('بوابات المسارات تُنشأ من قائمة «المسارات الذهنية ← بناء مسار جديد»', { tone: 'warn', duration: 4200 });
          return;
        }
        node.tier = t;
        node.weight = t === 'deep-doc' ? 1.22 : (t === 'axiom' ? 0.84 : (t === 'pathway-hub' ? 1.18 : 1.1));
        saveState();
        buildNodeDomElements();
        syncNodeVisualClasses();
        renderDetailDrawer();
      }));
    }
    const dd = $('#ed-deepdive');
    if (dd) dd.addEventListener('change', () => { node.deepDive = dd.checked; saveState(); });

    // التفريعات
    $('#ed-add-sub').addEventListener('click', () => {
      node.subnodes = node.subnodes || [];
      node.subnodes.push({ id: 'sn-' + Date.now(), title: 'تفريع جديد', note: '' });
      saveState();
      rebuildSubnodeDomElements();
      renderDetailDrawer();
      const rows = drawerEl.querySelectorAll('.ed-sub-title');
      const last = rows[rows.length - 1];
      if (last) { last.focus(); last.select(); }
    });
    drawerEl.querySelectorAll('.ed-sub-row').forEach(row => {
      const idx = parseInt(row.getAttribute('data-sub-idx'), 10);
      const sub = node.subnodes[idx];
      row.querySelector('.ed-sub-title').addEventListener('input', e => {
        sub.title = e.target.value;
        const item = subnodeEls.find(s => s.sub.id === sub.id);
        if (item) item.el.querySelector('.sn-label').textContent = sub.title;
        debouncedSave();
      });
      row.querySelector('.ed-sub-note').addEventListener('input', e => { sub.note = e.target.value; debouncedSave(); });
      row.querySelector('.ed-row-del').addEventListener('click', () => {
        node.subnodes.splice(idx, 1);
        links = links.filter(l => l.from !== sub.id && l.to !== sub.id);
        saveState();
        rebuildSubnodeDomElements();
        renderDetailDrawer();
      });
    });

    // المرفقات
    drawerEl.querySelectorAll('.ed-att-row').forEach(row => {
      const idx = parseInt(row.getAttribute('data-att-idx'), 10);
      row.querySelector('.ed-att-label').addEventListener('input', e => { node.attachments[idx].label = e.target.value; debouncedSave(); });
      row.querySelector('.ed-row-del').addEventListener('click', () => {
        node.attachments.splice(idx, 1);
        saveState();
        buildNodeDomElements();
        syncNodeVisualClasses();
        renderDetailDrawer();
      });
    });
    const dz = $('#ed-dropzone');
    const fileInp = $('#ed-att-files');
    fileInp.addEventListener('change', () => addAttachmentFiles(node, fileInp.files));
    ['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('drag-over'); }));
    ['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('drag-over'); }));
    dz.addEventListener('drop', e => addAttachmentFiles(node, e.dataTransfer && e.dataTransfer.files));
    $('#ed-att-path-add').addEventListener('click', () => {
      const raw = $('#ed-att-path').value.trim();
      if (!raw) return;
      node.attachments = node.attachments || [];
      const name = raw.split(/[\\/]/).pop() || raw;
      node.attachments.push({ type: guessAttachmentType(raw), label: name.replace(/\.[^.]+$/, ''), path: raw });
      saveState();
      buildNodeDomElements();
      syncNodeVisualClasses();
      renderDetailDrawer();
    });

    const del = $('#ed-delete-node');
    if (del) del.addEventListener('click', () => deleteNodeWithUndo(node.id));
  }

  function deleteNodeWithUndo(nodeId) {
    const node = nodeById(nodeId);
    if (!node) return;
    const snapshot = { nodes: clone(nodes), links: clone(links), pathways: clone(pathways) };
    const subIds = new Set((node.subnodes || []).map(s => s.id));
    nodes = nodes.filter(n => n.id !== nodeId);
    links = links.filter(l => l.from !== nodeId && l.to !== nodeId && !subIds.has(l.from) && !subIds.has(l.to));
    pathways.forEach(pw => { if (pw.nodeIds) pw.nodeIds = pw.nodeIds.filter(id => id !== nodeId); });
    closeDrawer();
    saveState();
    buildNodeDomElements();
    syncNodeVisualClasses();
    showToast('حُذفت العقدة «' + displayTitle(node) + '»', {
      actionLabel: 'تراجع',
      duration: 6500,
      onAction: () => {
        nodes = snapshot.nodes;
        links = snapshot.links;
        pathways = snapshot.pathways;
        saveState();
        buildNodeDomElements();
        syncNodeVisualClasses();
        openSideDrawerForNode(nodeId);
      }
    });
  }

  // ==========================================================================
  // 10. LINKING (سحب مباشر أو اختيار من البحث) + نافذة التصنيف
  // ==========================================================================
  function beginLinkDrag(fromId, clientX, clientY) {
    closeLinkCategoryPicker();
    hideHoverCard();
    linkDrag = { fromId, curScreenX: clientX, curScreenY: clientY, snapTargetId: null };
    canvasEl.classList.add('linking-cursor');
  }

  function findSnapEndpointAtScreen(sx, sy, excludeId) {
    let bestId = null, bestDist = 46;
    subnodeEls.forEach(item => {
      if (item.sub.id === excludeId) return;
      const wp = getEndpointWorldPos(item.sub.id);
      if (!wp) return;
      const sp = worldToScreen(wp.x, wp.y);
      const d = Math.hypot(sp.x - sx, sp.y - sy);
      if (d < bestDist) { bestDist = d; bestId = item.sub.id; }
    });
    nodes.forEach(n => {
      if (n.id === excludeId || n.locked) return;
      const sp = worldToScreen(n.x, n.y);
      const d = Math.hypot(sp.x - sx, sp.y - sy);
      if (d < bestDist) { bestDist = d; bestId = n.id; }
    });
    return bestId;
  }

  function openLinkCategoryPicker(fromId, toId, screenX, screenY) {
    const a = findEndpointMeta(fromId), b = findEndpointMeta(toId);
    if (!a || !b) return;
    pendingLink = { fromId, toId };
    pickerEl.style.left = `${clamp(screenX, 165, W - 165)}px`;
    pickerEl.style.top = `${clamp(screenY, 175, H - 185)}px`;
    pickerEl.querySelector('#lp-endpoints-txt').textContent = `${a.title}  ⟵  ${b.title}`;
    const noteInput = pickerEl.querySelector('#lp-note-input');
    noteInput.value = '';
    const list = pickerEl.querySelector('#lp-cat-list');
    list.innerHTML = DATA.linkCategories.map(cat => `
      <button class="lp-cat-btn" data-pick-cat="${cat.id}" type="button">
        <span class="lp-cat-swatch" style="background:${cat.color};"></span>
        <span><span class="lp-cat-name">${escapeHtml(cat.label)}</span><span class="lp-cat-desc">${escapeHtml(cat.desc)}</span></span>
      </button>`).join('');
    list.querySelectorAll('.lp-cat-btn').forEach(btn => btn.addEventListener('click', () => commitLink(fromId, toId, btn.getAttribute('data-pick-cat'), noteInput.value.trim())));
    pickerEl.classList.add('open');
  }

  function closeLinkCategoryPicker() {
    pendingLink = null;
    if (pickerEl) pickerEl.classList.remove('open');
  }

  function commitLink(fromId, toId, catId, noteVal) {
    const exists = links.find(l => ((l.from === fromId && l.to === toId) || (l.from === toId && l.to === fromId)) && l.cat === catId);
    if (exists) {
      if (noteVal) exists.note = noteVal;
    } else {
      links.push({ id: 'lk-' + Date.now(), from: fromId, to: toId, cat: catId, note: noteVal || getCategory(catId).label });
    }
    saveState();
    closeLinkCategoryPicker();
    syncNodeVisualClasses();
    if (sideDrawerOpen) renderDetailDrawer();
    showToast('تم إنشاء الرابطة العصبية');
  }

  // ==========================================================================
  // 11. SEARCH PALETTE (بحث فوري عن أي عقدة أو مسار — اختصار Ctrl+K أو /)
  // ==========================================================================
  let searchState = { mode: 'go', onPick: null, excludeId: null, results: [], active: 0 };

  function openSearchPalette(opts) {
    const o = opts || {};
    searchState = { mode: o.mode || 'go', onPick: o.onPick || null, excludeId: o.excludeId || null, results: [], active: 0 };
    hideHoverCard();
    closePathwaysDropdown();
    searchBackdropEl.classList.add('open');
    const titleEl = document.getElementById('sp-mode-title');
    if (titleEl) titleEl.textContent = o.title || 'ابحث في العصب الناظم';
    searchInputEl.value = '';
    runSearch('');
    setTimeout(() => searchInputEl.focus(), 40);
  }

  function closeSearchPalette() {
    if (searchBackdropEl) searchBackdropEl.classList.remove('open');
  }

  function runSearch(q) {
    const nq = normalizeAr(q);
    const res = [];
    nodes.forEach(n => {
      if (n.id === searchState.excludeId) return;
      if (searchState.mode === 'pick' && n.locked) return;
      let score = 0;
      if (!nq) score = TIER_META[tierOf(n)].rank;
      else {
        const t = normalizeAr(n.title + ' ' + (n.short || ''));
        const k = normalizeAr((n.kind || '') + ' ' + (n.tag || ''));
        const s = normalizeAr(n.summary || '');
        if (t.startsWith(nq)) score += 120;
        else if (t.includes(nq)) score += 90;
        if (k.includes(nq)) score += 35;
        if (s.includes(nq)) score += 20;
        (n.subnodes || []).forEach(sn => { if (normalizeAr(sn.title).includes(nq)) score += 25; });
        if (!score) return;
        score += TIER_META[tierOf(n)].rank * 0.1;
      }
      res.push({ type: 'node', id: n.id, score, node: n });
    });
    if (searchState.mode === 'go') {
      pathways.forEach(pw => {
        const t = normalizeAr(pw.title + ' ' + (pw.subtitle || ''));
        if (nq && !t.includes(nq)) return;
        res.push({ type: 'pathway', id: pw.id, score: nq ? 80 : 55, pw });
      });
    }
    res.sort((a, b) => b.score - a.score);
    searchState.results = res.slice(0, 9);
    searchState.active = 0;
    renderSearchResults();
  }

  function renderSearchResults() {
    if (!searchState.results.length) {
      searchResultsEl.innerHTML = '<div class="sp-empty">لا توجد نتائج مطابقة</div>';
      return;
    }
    searchResultsEl.innerHTML = searchState.results.map((r, i) => {
      if (r.type === 'pathway') {
        return `<button class="sp-result${i === searchState.active ? ' active' : ''}" data-idx="${i}" type="button"><span class="sp-ico tier-dot-pathway-hub"></span><span class="sp-text"><span class="sp-title">${escapeHtml(r.pw.title)}</span><span class="sp-sub">مسار ذهني • ${toAr(pathwayCardCount(r.pw))} بطاقات</span></span><span class="sp-kbd">↵</span></button>`;
      }
      const n = r.node;
      return `<button class="sp-result${i === searchState.active ? ' active' : ''}" data-idx="${i}" type="button"><span class="sp-ico tier-dot-${tierOf(n)}"></span><span class="sp-text"><span class="sp-title">${escapeHtml(n.title)}</span><span class="sp-sub">${escapeHtml(n.tag || TIER_META[tierOf(n)].label)}${n.locked ? ' • مغلقة' : ''}</span></span><span class="sp-kbd">↵</span></button>`;
    }).join('');
    searchResultsEl.querySelectorAll('.sp-result').forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        searchState.active = parseInt(btn.getAttribute('data-idx'), 10);
        searchResultsEl.querySelectorAll('.sp-result').forEach(b => b.classList.toggle('active', b === btn));
      });
      btn.addEventListener('click', () => chooseSearchResult(parseInt(btn.getAttribute('data-idx'), 10)));
    });
  }

  function chooseSearchResult(idx) {
    const r = searchState.results[idx];
    if (!r) return;
    closeSearchPalette();
    if (searchState.mode === 'pick') {
      if (searchState.onPick) searchState.onPick(r.id);
      return;
    }
    if (r.type === 'pathway') {
      openPathwayDeck(r.id, 0);
      return;
    }
    closeDeepDive();
    const n = r.node;
    flyTo(n, 0.95);
    setTimeout(() => handleNodeClick(n), 260);
  }

  // ==========================================================================
  // 12. NEW NODE MODAL (إضافة عقدة بخطوات واضحة: نوع ← عنوان ← ربط ← محتوى)
  // ==========================================================================
  let newNodeDraft = { tier: 'detail', cover: null, at: null };

  function findFreeSpotNear(cx, cy, baseDist) {
    let best = { x: cx + baseDist, y: cy }, bestScore = -1;
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2;
      [baseDist, baseDist * 1.45].forEach(dist => {
        const x = cx + Math.cos(ang) * dist;
        const y = cy + Math.sin(ang) * dist * 0.8;
        let minD = Infinity;
        nodes.forEach(n => { minD = Math.min(minD, Math.hypot(n.x - x, n.y - y)); });
        if (minD > bestScore) { bestScore = minD; best = { x, y }; }
      });
    }
    return { x: Math.round(best.x), y: Math.round(best.y) };
  }

  function openNewNodeModal(opts) {
    if (!editMode) setEditMode(true);
    const o = opts || {};
    const modal = document.getElementById('new-node-modal');
    newNodeDraft = { tier: 'detail', cover: null, at: o.at || null };
    document.getElementById('nn-title-input').value = '';
    document.getElementById('nn-short-input').value = '';
    document.getElementById('nn-kind-input').value = '';
    document.getElementById('nn-summary-input').value = '';
    document.getElementById('nn-deepdive-check').checked = false;
    const prev = document.getElementById('nn-cover-preview');
    prev.innerHTML = '<span>صورة الغلاف (اختياري)</span>';
    prev.classList.remove('has-img');
    document.querySelectorAll('#nn-tier-seg [data-tier]').forEach(b => b.classList.toggle('active', b.getAttribute('data-tier') === 'detail'));

    const parentSel = document.getElementById('nn-parent-select');
    const sorted = nodes.slice().sort((a, b) => TIER_META[tierOf(b)].rank - TIER_META[tierOf(a)].rank);
    parentSel.innerHTML = `<option value="">— بدون ربط الآن —</option>` + sorted.filter(n => !n.locked).map(n => `<option value="${escapeHtml(n.id)}">${escapeHtml(displayTitle(n))}</option>`).join('');
    const selNode = selectedNodeId ? nodeById(selectedNodeId) : null;
    const defaultParent = o.parentId || (selNode && !selNode.locked ? selNode.id : '');
    parentSel.value = o.at ? '' : (defaultParent || HEART_ID);

    const catSel = document.getElementById('nn-cat-select');
    catSel.innerHTML = DATA.linkCategories.map(c => `<option value="${c.id}">${escapeHtml(c.label)}</option>`).join('');
    catSel.value = 'synaptic';

    modal.classList.add('open');
    setTimeout(() => document.getElementById('nn-title-input').focus(), 60);
  }

  function closeNewNodeModal() {
    document.getElementById('new-node-modal').classList.remove('open');
  }

  function confirmNewNode() {
    const title = document.getElementById('nn-title-input').value.trim();
    if (!title) {
      document.getElementById('nn-title-input').classList.add('shake');
      setTimeout(() => document.getElementById('nn-title-input').classList.remove('shake'), 500);
      return;
    }
    const tier = newNodeDraft.tier;
    const parentId = document.getElementById('nn-parent-select').value;
    const parent = parentId ? nodeById(parentId) : null;
    let pos;
    if (newNodeDraft.at) pos = { x: Math.round(newNodeDraft.at.x), y: Math.round(newNodeDraft.at.y) };
    else if (parent) pos = findFreeSpotNear(parent.x, parent.y, parent.tier === 'central-crystal' ? 230 : 170);
    else pos = findFreeSpotNear(cam.targetX, cam.targetY, 140);

    const n = {
      id: 'n-' + Date.now(),
      tier,
      deepDive: document.getElementById('nn-deepdive-check').checked,
      title,
      short: document.getElementById('nn-short-input').value.trim() || undefined,
      kind: document.getElementById('nn-kind-input').value.trim() || TIER_META[tier].label,
      x: pos.x,
      y: pos.y,
      weight: tier === 'deep-doc' ? 1.22 : (tier === 'axiom' ? 0.84 : 1.1),
      summary: document.getElementById('nn-summary-input').value.trim(),
      attachments: [],
      subnodes: []
    };
    if (newNodeDraft.cover) n.cover = newNodeDraft.cover;
    nodes.push(n);
    if (parent) {
      links.push({ id: 'lk-' + Date.now(), from: parent.id, to: n.id, cat: document.getElementById('nn-cat-select').value, note: getCategory(document.getElementById('nn-cat-select').value).label });
    }
    bornAt.set(n.id, performance.now() / 1000);
    saveState();
    buildNodeDomElements();
    closeNewNodeModal();
    openSideDrawerForNode(n.id);
    showToast('غُرست العقدة الجديدة في الشبكة — أكمل تفاصيلها من اللوح الجانبي');
  }

  // ==========================================================================
  // 13. EDIT MODE TOGGLE + BACKUP (تصدير/استيراد)
  // ==========================================================================
  function setEditMode(on) {
    editMode = Boolean(on);
    saveUi({ editMode });
    document.body.classList.toggle('edit-mode', editMode);
    const btn = document.getElementById('dock-btn-edit');
    if (btn) {
      btn.classList.toggle('active', editMode);
      btn.textContent = editMode ? 'إنهاء التحرير ✓' : 'وضع التحرير ✎';
    }
    if (!editMode && linkModeActive) toggleLinkMode(false);
    if (sideDrawerOpen) renderDetailDrawer();
    if (deepDiveOpen) renderActiveDeckCard(0);
    updateHintText();
  }

  function toggleLinkMode(force) {
    linkModeActive = typeof force === 'boolean' ? force : !linkModeActive;
    const b = document.getElementById('dock-btn-link-mode');
    if (b) b.classList.toggle('active', linkModeActive);
    workspaceEl.classList.toggle('link-mode', linkModeActive);
    canvasEl.classList.toggle('linking-cursor', linkModeActive);
    updateHintText();
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ version: 'spine-03', exportedAt: new Date().toISOString(), nodes, links, pathways }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `strategic-spine-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    showToast('تم تنزيل نسخة احتياطية كاملة من الشبكة');
  }

  function importBackupFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!parsed || !Array.isArray(parsed.nodes) || !Array.isArray(parsed.links)) throw new Error('bad');
        const snapshot = { nodes: clone(nodes), links: clone(links), pathways: clone(pathways) };
        nodes = mergeDefaults(parsed.nodes);
        links = parsed.links;
        if (Array.isArray(parsed.pathways) && parsed.pathways.length) pathways = parsed.pathways;
        clearSelection();
        saveState();
        buildNodeDomElements();
        syncNodeVisualClasses();
        renderPathwaysMenu();
        showToast('تم استيراد النسخة الاحتياطية', {
          actionLabel: 'تراجع', duration: 6500,
          onAction: () => { nodes = snapshot.nodes; links = snapshot.links; pathways = snapshot.pathways; saveState(); buildNodeDomElements(); syncNodeVisualClasses(); }
        });
      } catch (_) {
        showToast('الملف غير صالح كنسخة احتياطية للعصب الناظم', { tone: 'warn' });
      }
    };
    reader.readAsText(file);
  }

  function resetToOriginal() {
    if (!window.confirm('سيتم استبدال الشبكة الحالية بالنسخة الأصلية. هل تريد المتابعة؟ (يمكنك التراجع فوراً بعد ذلك)')) return;
    const snapshot = { nodes: clone(nodes), links: clone(links), pathways: clone(pathways) };
    nodes = clone(DATA.initialNodes);
    links = clone(DATA.initialLinks);
    pathways = clone(DATA.initialPathways);
    clearSelection();
    saveState();
    buildNodeDomElements();
    syncNodeVisualClasses();
    fitCamera(false);
    showToast('أُعيدت الشبكة إلى نسختها الأصلية', {
      actionLabel: 'تراجع', duration: 6500,
      onAction: () => { nodes = snapshot.nodes; links = snapshot.links; pathways = snapshot.pathways; saveState(); buildNodeDomElements(); syncNodeVisualClasses(); }
    });
  }

  // ==========================================================================
  // 14. RENDER LOOP — الأعصاب، موجة النبض المزدوجة، البلورات، وإزالة تزاحم النصوص
  // ==========================================================================
  const centralCoreSize = new Map();

  function coreHalfScreen(n) {
    if (n.tier === 'central-crystal') return (centralCoreSize.get(n.id) || 76) / 2;
    return TIER_META[tierOf(n)].coreHalf;
  }

  function crystalRadius(n) {
    return clamp(34 * (n.weight || 1.25) * cam.zoom, 26, 60);
  }

  function renderFrame(wallSec) {
    if (!isActive || !ctx) return;
    if (graphDirty) recomputeArrivals();

    cam.x += (cam.targetX - cam.x) * 0.095;
    cam.y += (cam.targetY - cam.y) * 0.095;
    cam.zoom += (cam.targetZoom - cam.zoom) * 0.095;
    cam.offsetX += (cam.targetOffsetX - cam.offsetX) * 0.095;
    if (selectedNodeId && bloomAnim < 1) bloomAnim = Math.min(1, bloomAnim + 0.065);

    const tCycle = wallSec % BEAT_PERIOD;
    const beatIndex = Math.floor(wallSec / BEAT_PERIOD);
    ctx.clearRect(0, 0, W, H);

    // ١. الخيط الناظم الكامن
    const spineY = worldToScreen(0, 0).y;
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.042)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(W * 0.92, spineY);
    ctx.lineTo(W * 0.08, spineY);
    ctx.stroke();
    ctx.restore();

    // ٢. موجة الضغط القلبية (حلقتان متسعتان من القلب: لَب ثم دَب)
    const heart = nodeById(HEART_ID);
    if (heart) {
      const hs = worldToScreen(heart.x, heart.y);
      const hb = nodeBeat(heart, tCycle);
      [[0, 1], [DUB_OFFSET, DUB_GAIN]].forEach(([off, gain]) => {
        const tau = hb.tau - off;
        if (tau < 0 || tau > 1.7) return;
        const p = tau / 1.7;
        const r = crystalRadius(heart) * 1.2 + easeOut(p) * 300 * cam.zoom;
        const a = 0.11 * gain * (1 - p) * calmFactor(false);
        ctx.save();
        ctx.strokeStyle = `rgba(56, 189, 248, ${a * 0.45})`;
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.arc(hs.x, hs.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(14, 165, 233, ${a * 1.6})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(hs.x, hs.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });
    }

    // ٣. الأعصاب + المذنبات الكهربائية
    for (let i = 0; i < links.length; i++) {
      const lk = links[i];
      const w1 = getEndpointWorldPos(lk.from);
      const w2 = getEndpointWorldPos(lk.to);
      if (!w1 || !w2) continue;
      const s1 = worldToScreen(w1.x, w1.y);
      const s2 = worldToScreen(w2.x, w2.y);
      const cat = getCategory(lk.cat);
      const cp = computeCurveControl(s1.x, s1.y, s2.x, s2.y, i % 2 === 0 ? 1 : -1);
      const bothUnlocked = !w1.locked && !w2.locked;
      const matchesLens = activeLens === 'all' || lk.cat === activeLens;
      const touchesSel = selectedNodeId ? linkTouchesNode(lk, selectedNodeId) : false;
      const touchesHover = hoveredEndpointId && (lk.from === hoveredEndpointId || lk.to === hoveredEndpointId || linkTouchesNode(lk, hoveredEndpointId));

      let alpha = bothUnlocked ? 0.17 : 0.085;
      let width = bothUnlocked ? 1 : 0.8;
      let emphasis = 1;
      let showMidTag = false;
      if (selectedNodeId) {
        if (touchesSel && matchesLens) { alpha = 0.8; width = 1.7; }
        else { alpha = 0.035; width = 0.7; emphasis = 0.2; }
      } else if (activeLens !== 'all') {
        if (matchesLens) { alpha = 0.75; width = 1.6; showMidTag = true; }
        else { alpha = 0.03; width = 0.7; emphasis = 0.2; }
      } else if (touchesHover) {
        alpha = 0.6; width = 1.45;
      }

      ctx.save();
      ctx.strokeStyle = hexToRgba(cat.color, alpha);
      ctx.lineWidth = width;
      ctx.setLineDash(!bothUnlocked ? [3, 6] : (cat.dash || []));
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.quadraticCurveTo(cp.cx, cp.cy, s2.x, s2.y);
      ctx.stroke();
      ctx.restore();

      // نقطة انسيابية هادئة مستمرة على الأعصاب المضيئة فقط
      if ((touchesSel && matchesLens) || touchesHover || (activeLens !== 'all' && matchesLens)) {
        const p = (wallSec * 0.2 + i * 0.19) % 1;
        const pt = quadPoint(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, p);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.85)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // موجة النبض: من الطرف الأسبق وصولاً إلى الطرف الأبعد
      const pa = parentIdOf(lk.from), pb = parentIdOf(lk.to);
      const tA = arrivalMap.get(pa), tB = arrivalMap.get(pb);
      if (tA != null && tB != null) {
        const worldDist = Math.hypot(w1.x - w2.x, w1.y - w2.y);
        const diff = Math.abs(tB - tA);
        const isTree = Math.abs(diff - worldDist / WAVE_SPEED) < 0.04;
        const forward = tA <= tB;
        const tStart = Math.min(tA, tB);
        const travel = Math.max(0.14, diff);
        const calm = calmFactor(false) * (bothUnlocked ? 1 : 0.25) * emphasis * (isTree ? 1 : 0.4);
        [[0, 1], [DUB_OFFSET, DUB_GAIN]].forEach(([off, gain]) => {
          const prog = (tCycle - off - tStart) / travel;
          if (prog < 0 || prog > 2) return;
          if (prog <= 1.3) {
            const fade = prog > 1 ? 1 - (prog - 1) / 0.3 : 1;
            const strength = gain * fade * calm;
            if (strength > 0.04) drawComet(s1, cp, s2, Math.min(1, prog), forward, strength, wallSec, i);
          }
          // وهج متبقٍ لطيف على العصب بعد مرور الشرارة
          if (prog > 0.85 && prog < 2 && isTree) {
            const glow = (1 - (prog - 0.85) / 1.15) * 0.16 * gain * calm;
            if (glow > 0.01) {
              ctx.save();
              ctx.strokeStyle = `rgba(14, 165, 233, ${glow})`;
              ctx.lineWidth = width + 0.8;
              ctx.beginPath();
              ctx.moveTo(s1.x, s1.y);
              ctx.quadraticCurveTo(cp.cx, cp.cy, s2.x, s2.y);
              ctx.stroke();
              ctx.restore();
            }
          }
        });
      }

      if (showMidTag && cam.zoom > 0.68) {
        const mid = quadPoint(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, 0.5);
        const tagTxt = cat.shortLabel || cat.label;
        ctx.save();
        ctx.font = `600 10px 'Readex Pro', 'IBM Plex Sans Arabic', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(tagTxt).width + 14;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(mid.x - tw / 2, mid.y - 9, tw, 18, 9);
        else ctx.rect(mid.x - tw / 2, mid.y - 9, tw, 18);
        ctx.fill();
        ctx.fillStyle = hexToRgba(cat.color, 0.92);
        ctx.fillText(tagTxt, mid.x, mid.y);
        ctx.restore();
      }
    }

    // ٤. خيط المسار المعاين أو قيد البناء
    const previewIds = pathwayBuilder.active ? pathwayBuilder.selectedIds : (previewPathwayId ? ((pathways.find(p => p.id === previewPathwayId) || {}).nodeIds || []) : []);
    if (previewIds.length >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.62)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -wallSec * 18;
      ctx.beginPath();
      let started = false;
      previewIds.forEach(id => {
        const n = nodeById(id);
        if (!n) return;
        const sp = worldToScreen(n.x, n.y);
        if (!started) { ctx.moveTo(sp.x, sp.y); started = true; } else ctx.lineTo(sp.x, sp.y);
      });
      ctx.stroke();
      ctx.restore();
    }

    // ٥. التفريعات المدارية
    if (selectedNodeId && subnodeEls.length) {
      const parent = nodeById(selectedNodeId);
      if (parent) {
        const ps = worldToScreen(parent.x, parent.y);
        ctx.save();
        subnodeEls.forEach(item => {
          const r = orbitFor(parent) * bloomAnim;
          const ss = worldToScreen(parent.x + Math.cos(item.angleRad) * r, parent.y + Math.sin(item.angleRad) * r);
          const isHi = item.sub.id === highlightedSubId;
          ctx.strokeStyle = isHi ? 'rgba(2, 132, 199, 0.6)' : 'rgba(15, 23, 42, 0.15)';
          ctx.lineWidth = isHi ? 1.2 : 0.85;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(ps.x, ps.y);
          ctx.lineTo(ss.x, ss.y);
          ctx.stroke();
          let anchor = 'translate(-7px, -50%)';
          if (item.side === 'left') anchor = 'translate(calc(-100% + 7px), -50%)';
          else if (item.side === 'top') anchor = 'translate(-50%, calc(-100% + 7px))';
          item.el.style.opacity = bloomAnim.toFixed(3);
          item.el.style.transform = `translate3d(${ss.x.toFixed(1)}px, ${ss.y.toFixed(1)}px, 0) ${anchor}`;
          item.sx = ss.x;
          item.sy = ss.y;
        });
        ctx.restore();
      }
    }

    // ٦. العُقد: بلورات + نبض + حلقات تموج + شرارات + تموضع عناصر الصفحة
    const nowSec = performance.now() / 1000;
    nodes.forEach((n, idx) => {
      const el = nodeEls.get(n.id);
      const parts = nodeParts.get(n.id);
      if (!el || !parts) return;
      const sp = worldToScreen(n.x, n.y);
      const b = nodeBeat(n, tCycle);
      const dimmed = el.classList.contains('dimmed');
      const dimK = dimmed ? 0.3 : 1;

      // حركة الميلاد للعقد الجديدة
      let birth = 1;
      if (bornAt.has(n.id)) {
        const age = nowSec - bornAt.get(n.id);
        if (age > 1.2) bornAt.delete(n.id);
        else {
          birth = 0.4 + 0.6 * easeOut(age / 0.8);
          const ra = 1 - age / 1.2;
          ctx.save();
          ctx.strokeStyle = `rgba(14, 165, 233, ${0.5 * ra})`;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(sp.x, sp.y, 14 + easeOut(age / 1.2) * 60, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      }

      const halfC = n.tier === 'central-crystal' ? crystalRadius(n) : TIER_META[tierOf(n)].coreHalf;

      // حلقة تموج رقيقة لحظة وصول الدقة
      [[0, 1], [DUB_OFFSET, DUB_GAIN * 0.8]].forEach(([off, gain]) => {
        const tau = b.tau - off;
        if (tau < 0 || tau > 0.95 || n.id === HEART_ID) return;
        const p = tau / 0.95;
        const r = halfC + 4 + easeOut(p) * (16 + 10 * (n.weight || 1)) * Math.max(0.75, cam.zoom);
        const a = 0.3 * gain * (1 - p) * calmFactor(Boolean(n.locked)) * dimK;
        if (a < 0.01) return;
        ctx.save();
        ctx.strokeStyle = `rgba(14, 165, 233, ${a})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, r, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      });

      // هالة كهربائية لحظية
      if (b.jolt > 0.05 && !dimmed && n.tier !== 'central-crystal') {
        const haloR = halfC * 2.4;
        const g = ctx.createRadialGradient(sp.x, sp.y, halfC * 0.5, sp.x, sp.y, haloR);
        g.addColorStop(0, `rgba(14, 165, 233, ${0.2 * b.jolt})`);
        g.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sp.x, sp.y, haloR, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!n.locked && !dimmed && b.tau >= 0 && b.tau < 0.18) drawMicroForks(sp.x, sp.y, halfC + 3, n, beatIndex, spark(b.tau) * calmFactor(false));

      const joltX = (!REDUCED_MOTION && b.jolt > 0.02) ? Math.sin(wallSec * 60 + idx * 4.1) * 1.1 * b.jolt : 0;
      const joltY = (!REDUCED_MOTION && b.jolt > 0.02) ? Math.cos(wallSec * 54 + idx * 3.3) * 0.9 * b.jolt : 0;

      if (n.tier === 'central-crystal') {
        const cr = crystalRadius(n) * birth;
        ENGINE.renderNodeCrystal(ctx, {
          cx: sp.x, cy: sp.y, radius: cr, time: wallSec, phaseOffset: idx * 1.37,
          opacity: dimmed ? 0.25 : 1, locked: Boolean(n.locked),
          selected: n.id === selectedNodeId, hovered: n.id === hoveredEndpointId,
          pulseIntensity: Math.max(-0.3, b.pulse), electricJolt: b.jolt
        });
        const size = Math.round(cr * 2 * 1.5);
        if (Math.abs((centralCoreSize.get(n.id) || 0) - size) > 1) {
          centralCoreSize.set(n.id, size);
          parts.core.style.width = size + 'px';
          parts.core.style.height = size + 'px';
        }
        el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) translate(-50%, -${(size / 2).toFixed(1)}px)`;
      } else {
        const s = (1 + Math.max(-0.2, b.pulse) * 0.07) * birth;
        parts.wrap.style.transform = `translate(${joltX.toFixed(2)}px, ${joltY.toFixed(2)}px) scale(${s.toFixed(3)})`;
        el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) translate(-50%, -${halfC}px)`;
      }
    });

    resolveLabelCollisions();
    if (hoverNodeId) {
      const hn = nodeById(hoverNodeId);
      if (hn) positionHoverCard(hn);
    }

    // ٧. خيط السحب الحي للربط
    if (linkDrag || pendingLink) {
      const fromId = linkDrag ? linkDrag.fromId : pendingLink.fromId;
      const wf = getEndpointWorldPos(fromId);
      if (wf) {
        const sf = worldToScreen(wf.x, wf.y);
        let st = { x: 0, y: 0 };
        if (linkDrag) {
          const ws = linkDrag.snapTargetId && getEndpointWorldPos(linkDrag.snapTargetId);
          st = ws ? worldToScreen(ws.x, ws.y) : { x: linkDrag.curScreenX, y: linkDrag.curScreenY };
        } else {
          const wt = getEndpointWorldPos(pendingLink.toId);
          if (wt) st = worldToScreen(wt.x, wt.y);
        }
        const cp = computeCurveControl(sf.x, sf.y, st.x, st.y, 1);
        ctx.save();
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(sf.x, sf.y);
        ctx.quadraticCurveTo(cp.cx, cp.cy, st.x, st.y);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(st.x, st.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // إزالة تزاحم النصوص: الأهم أولاً، وأي عنوان يتقاطع مع عنوان أهم أو مع عقدة أخرى يختفي بنعومة
  function resolveLabelCollisions() {
    const placed = [];
    const overlaps = (r) => placed.some(p => r.x < p.x + p.w && r.x + r.w > p.x && r.y < p.y + p.h && r.y + r.h > p.y);

    // التفريعات المدارية للعقدة المختارة لها الأولوية القصوى بعد العقدة نفسها
    subnodeEls.forEach(item => {
      if (item.sx == null) return;
      let x, y;
      if (item.side === 'right') { x = item.sx - 7; y = item.sy - item.h / 2; }
      else if (item.side === 'left') { x = item.sx + 7 - item.w; y = item.sy - item.h / 2; }
      else { x = item.sx - item.w / 2; y = item.sy - item.h + 7; }
      placed.push({ x: x - 4, y: y - 2, w: item.w + 8, h: item.h + 4 });
    });

    const cand = nodes.map(n => {
      const el = nodeEls.get(n.id);
      const sz = labelSize.get(n.id) || { w: 120, h: 18 };
      const sp = worldToScreen(n.x, n.y);
      const isHover = n.id === hoveredEndpointId;
      const isSel = n.id === selectedNodeId;
      const isPeer = connectedPeers.has(n.id);
      const dimmed = el && el.classList.contains('dimmed');
      let pr = TIER_META[tierOf(n)].rank + (n.weight || 1) * 2;
      if (isPeer) pr += 300;
      if (isSel) pr += 900;
      if (isHover) pr += 1000;
      if (n.locked) pr -= 8;
      const top = sp.y + coreHalfScreen(n) + 7;
      return { n, el, sp, pr, isHover, isSel, isPeer, dimmed, rect: { x: sp.x - sz.w / 2 - 3, y: top, w: sz.w + 6, h: sz.h + 2 } };
    }).sort((a, b) => b.pr - a.pr);

    // أنوية العقد كعوائق (حتى لا يكتب عنوان فوق عقدة أخرى)
    const cores = nodes.map(n => {
      const sp = worldToScreen(n.x, n.y);
      const h = n.tier === 'central-crystal' ? crystalRadius(n) * 1.1 : TIER_META[tierOf(n)].coreHalf + 3;
      return { id: n.id, x: sp.x - h, y: sp.y - h, w: h * 2, h: h * 2 };
    });

    cand.forEach(c => {
      const tier = tierOf(c.n);
      let show = true;
      if (c.dimmed && !c.isHover) show = false;
      if (show && !c.isHover && !c.isSel && !c.isPeer) {
        if (tier === 'axiom' && cam.zoom < 0.8) show = false;
        if (tier === 'detail' && cam.zoom < 0.6) show = false;
      }
      if (show && !c.isHover && !c.isSel) {
        if (overlaps(c.rect)) show = false;
        else if (cores.some(k => k.id !== c.n.id && c.rect.x < k.x + k.w && c.rect.x + c.rect.w > k.x && c.rect.y < k.y + k.h && c.rect.y + c.rect.h > k.y)) show = false;
      }
      if (show) placed.push(c.rect);
      const cap = nodeParts.get(c.n.id).caption;
      if (cap.classList.contains('lod-hidden') === show) cap.classList.toggle('lod-hidden', !show);
    });
  }

  // ==========================================================================
  // 15. EVENTS
  // ==========================================================================
  function updateHintText() {
    const hintEl = document.getElementById('spatial-hint-whisper');
    if (!hintEl) return;
    let txt = '';
    if (pathwayBuilder.active) txt = 'اضغط العُقد بالترتيب ثم احفظ المسار من الشريط العلوي';
    else if (quickConnectFromId) txt = 'اختر العقدة الأخرى لإتمام الربط';
    else if (linkModeActive) txt = 'اسحب بين أي عقدتين لإنشاء رابطة';
    else if (editMode) txt = 'وضع التحرير: اسحب العقد لتحريكها • انقر مرتين في الفراغ لإضافة عقدة';
    else if (selectedNodeId && (nodeById(selectedNodeId) || {}).tier === 'central-crystal') txt = 'اضغط الزر العائم فوق البلورة للدخول لتفاصيلها';
    hintEl.textContent = txt;
    hintEl.classList.toggle('has-text', Boolean(txt));
  }

  function setLens(lensId) {
    activeLens = lensId || 'all';
    renderLensBar();
    syncNodeVisualClasses();
  }

  function resize() {
    if (!canvasEl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvasEl.width = Math.round(W * dpr);
    canvasEl.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!selectedNodeId) cam.targetZoom = computeFitZoom();
    else cam.targetOffsetX = sideDrawerOpen && W > 960 ? 195 : 0;
  }

  function zoomBy(factor) {
    cam.targetZoom = clamp(cam.targetZoom * factor, 0.42, 1.8);
  }

  function bindWorkspaceEvents() {
    canvasEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      closeLinkCategoryPicker();
      closePathwaysDropdown();
      hideHoverCard();
      panDrag = { startX: e.clientX, startY: e.clientY, camStartX: cam.targetX, camStartY: cam.targetY, moved: false };
      canvasEl.classList.add('panning');
    });

    canvasEl.addEventListener('dblclick', e => {
      if (!editMode) return;
      const w = screenToWorld(e.clientX, e.clientY);
      openNewNodeModal({ at: w });
    });

    window.addEventListener('pointermove', e => {
      if (!isActive) return;
      if (linkDrag) {
        linkDrag.curScreenX = e.clientX;
        linkDrag.curScreenY = e.clientY;
        linkDrag.snapTargetId = findSnapEndpointAtScreen(e.clientX, e.clientY, linkDrag.fromId);
        syncNodeVisualClasses();
        return;
      }
      if (nodeDrag) {
        const dx = e.clientX - nodeDrag.startX, dy = e.clientY - nodeDrag.startY;
        if (Math.hypot(dx, dy) > 5) {
          nodeDrag.moved = true;
          if (editMode) nodeDrag.el.classList.add('dragging');
        }
        if (nodeDrag.moved) {
          if (editMode) {
            nodeDrag.node.x = Math.round(nodeDrag.origX + dx / cam.zoom);
            nodeDrag.node.y = Math.round(nodeDrag.origY + dy / cam.zoom);
            graphDirty = true;
          } else {
            // في وضع القراءة: السحب فوق عقدة يحرك المشهد بدلاً من تحريك العقدة
            cam.targetX = nodeDrag.camStartX - dx / cam.zoom;
            cam.targetY = nodeDrag.camStartY - dy / cam.zoom;
            cam.x = cam.targetX;
            cam.y = cam.targetY;
          }
        }
        return;
      }
      if (panDrag) {
        const dx = e.clientX - panDrag.startX, dy = e.clientY - panDrag.startY;
        if (Math.hypot(dx, dy) > 4) panDrag.moved = true;
        if (panDrag.moved) {
          cam.targetX = panDrag.camStartX - dx / cam.zoom;
          cam.targetY = panDrag.camStartY - dy / cam.zoom;
          cam.x = cam.targetX;
          cam.y = cam.targetY;
        }
      }
    });

    window.addEventListener('pointerup', e => {
      if (!isActive) return;
      if (linkDrag) {
        const fromId = linkDrag.fromId;
        const toId = linkDrag.snapTargetId || findSnapEndpointAtScreen(e.clientX, e.clientY, fromId);
        linkDrag = null;
        canvasEl.classList.toggle('linking-cursor', linkModeActive);
        syncNodeVisualClasses();
        if (toId && toId !== fromId) {
          const w1 = getEndpointWorldPos(fromId), w2 = getEndpointWorldPos(toId);
          const s1 = worldToScreen(w1.x, w1.y), s2 = worldToScreen(w2.x, w2.y);
          openLinkCategoryPicker(fromId, toId, (s1.x + s2.x) / 2, (s1.y + s2.y) / 2);
        }
        return;
      }
      if (nodeDrag) {
        const d = nodeDrag;
        nodeDrag = null;
        d.el.classList.remove('dragging');
        if (d.moved) {
          if (editMode) saveState();
        } else if (quickConnectFromId && quickConnectFromId !== d.node.id && !d.node.locked) {
          openLinkCategoryPicker(quickConnectFromId, d.node.id, W / 2, H / 2);
          quickConnectFromId = null;
          updateHintText();
        } else {
          handleNodeClick(d.node);
        }
        return;
      }
      if (panDrag) {
        const moved = panDrag.moved;
        panDrag = null;
        canvasEl.classList.remove('panning');
        if (!moved) {
          quickConnectFromId = null;
          if (!pathwayBuilder.active) clearSelection();
        }
      }
    });

    canvasEl.addEventListener('wheel', e => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.09 : 0.92);
    }, { passive: false });

    const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };

    on('btn-open-onboarding', 'click', () => openOnboardingDeck(0));
    on('btn-open-search', 'click', () => openSearchPalette());
    if (pathwaysBtnEl) pathwaysBtnEl.addEventListener('click', e => { e.stopPropagation(); togglePathwaysDropdown(); });
    on('pw-new-btn', 'click', startPathwayBuilder);
    on('pbb-save-btn', 'click', commitCustomPathway);
    on('pbb-cancel-btn', 'click', cancelPathwayBuilder);

    on('dd-close-btn', 'click', closeDeepDive);
    on('dd-prev-btn', 'click', () => stepDeck(-1));
    on('dd-edit-btn', 'click', () => {
      const card = activeDeck.cards[activeDeck.index];
      if (card && card.nodeId) openSideDrawerForNode(card.nodeId);
    });
    deepDiveOverlayEl.addEventListener('click', e => {
      if (e.target === deepDiveOverlayEl || e.target.classList.contains('dd-deck-stage') || e.target.classList.contains('dd-ambient')) closeDeepDive();
    });

    // البحث
    searchInputEl.addEventListener('input', () => runSearch(searchInputEl.value));
    searchInputEl.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); searchState.active = Math.min(searchState.results.length - 1, searchState.active + 1); renderSearchResults(); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); searchState.active = Math.max(0, searchState.active - 1); renderSearchResults(); }
      else if (e.key === 'Enter') { e.preventDefault(); chooseSearchResult(searchState.active); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); closeSearchPalette(); }
    });
    searchBackdropEl.addEventListener('click', e => { if (e.target === searchBackdropEl) closeSearchPalette(); });

    window.addEventListener('keydown', e => {
      if (!isActive) return;
      const typing = /input|textarea|select/i.test((e.target && e.target.tagName) || '') || (e.target && e.target.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K')) { e.preventDefault(); openSearchPalette(); return; }
      if (!typing && e.key === '/') { e.preventDefault(); openSearchPalette(); return; }
      if (e.key === 'Escape') {
        if (searchBackdropEl.classList.contains('open')) closeSearchPalette();
        else if (document.getElementById('new-node-modal').classList.contains('open')) closeNewNodeModal();
        else if (pickerEl.classList.contains('open')) closeLinkCategoryPicker();
        else if (deepDiveOpen) closeDeepDive();
        else if (pathwayBuilder.active) cancelPathwayBuilder();
        else if (sideDrawerOpen || selectedNodeId) clearSelection();
        return;
      }
      if (typing) return;
      if (deepDiveOpen) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); stepDeck(1); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); stepDeck(-1); }
      } else if (e.key === '+' || e.key === '=') zoomBy(1.12);
      else if (e.key === '-') zoomBy(0.89);
    });

    pickerEl.querySelector('#lp-close-btn').addEventListener('click', closeLinkCategoryPicker);

    // شريط التحكم السفلي
    on('dock-btn-edit', 'click', () => setEditMode(!editMode));
    on('dock-btn-add-node', 'click', () => openNewNodeModal());
    on('dock-btn-link-mode', 'click', () => toggleLinkMode());
    on('dock-btn-center', 'click', () => { clearSelection(); fitCamera(false); });
    on('dock-btn-zoom-in', 'click', () => zoomBy(1.15));
    on('dock-btn-zoom-out', 'click', () => zoomBy(0.87));
    on('dock-btn-legend', 'click', () => {
      const lg = document.getElementById('tier-legend');
      const open = !lg.classList.contains('open');
      lg.classList.toggle('open', open);
      document.getElementById('dock-btn-legend').classList.toggle('active', open);
      saveUi({ legendOpen: open });
    });
    on('dock-btn-backup', 'click', e => {
      e.stopPropagation();
      document.getElementById('backup-menu').classList.toggle('open');
    });
    on('bk-export', 'click', () => { document.getElementById('backup-menu').classList.remove('open'); exportBackup(); });
    on('bk-import', 'click', () => { document.getElementById('backup-menu').classList.remove('open'); document.getElementById('bk-import-input').click(); });
    on('bk-import-input', 'change', e => { importBackupFile(e.target.files && e.target.files[0]); e.target.value = ''; });
    on('bk-reset', 'click', () => { document.getElementById('backup-menu').classList.remove('open'); resetToOriginal(); });
    document.addEventListener('click', e => {
      const menu = document.getElementById('backup-menu');
      if (menu && menu.classList.contains('open') && !e.target.closest('#backup-menu') && !e.target.closest('#dock-btn-backup')) menu.classList.remove('open');
      if (pathwaysDropEl && pathwaysDropEl.classList.contains('open') && !e.target.closest('#pathways-dropdown') && !e.target.closest('#btn-toggle-pathways')) closePathwaysDropdown();
    });

    // نافذة العقدة الجديدة
    on('nn-cancel-btn', 'click', closeNewNodeModal);
    on('nn-confirm-btn', 'click', confirmNewNode);
    on('nn-title-input', 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); confirmNewNode(); } });
    document.querySelectorAll('#nn-tier-seg [data-tier]').forEach(btn => btn.addEventListener('click', () => {
      newNodeDraft.tier = btn.getAttribute('data-tier');
      document.querySelectorAll('#nn-tier-seg [data-tier]').forEach(b => b.classList.toggle('active', b === btn));
      if (newNodeDraft.tier === 'deep-doc') document.getElementById('nn-deepdive-check').checked = true;
    }));
    on('nn-cover-input', 'change', async e => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      try {
        newNodeDraft.cover = await compressImageFile(f, 1200, 0.8);
        const prev = document.getElementById('nn-cover-preview');
        prev.innerHTML = `<img src="${newNodeDraft.cover}" alt="" />`;
        prev.classList.add('has-img');
      } catch (_) { showToast('تعذر قراءة الصورة', { tone: 'warn' }); }
      e.target.value = '';
    });
    document.getElementById('new-node-modal').addEventListener('click', e => { if (e.target.id === 'new-node-modal') closeNewNodeModal(); });
  }

  // ==========================================================================
  // 16. LIFECYCLE & PUBLIC API
  // ==========================================================================
  function init() {
    workspaceEl = document.getElementById('neural-workspace');
    canvasEl = document.getElementById('neural-canvas');
    ctx = canvasEl.getContext('2d');
    domLayerEl = document.getElementById('neural-dom-layer');
    lensGroupEl = document.getElementById('lens-inline-group');
    drawerEl = document.getElementById('node-detail-drawer');
    pickerEl = document.getElementById('link-picker-popover');
    pathwaysBtnEl = document.getElementById('btn-toggle-pathways');
    pathwaysDropEl = document.getElementById('pathways-dropdown');
    pwListEl = document.getElementById('pw-list');
    builderBannerEl = document.getElementById('pathway-builder-banner');
    deepDiveOverlayEl = document.getElementById('deep-dive-overlay');
    ddPrimaryCardEl = document.getElementById('dd-primary-card');
    ddCardBodyEl = document.getElementById('dd-card-body');
    ddDotsEl = document.getElementById('dd-dots');
    ddPrevBtnEl = document.getElementById('dd-prev-btn');
    ddNextBtnEl = document.getElementById('dd-next-btn');
    ddPeekWrapEl = document.getElementById('dd-stacked-peek-wrap');
    ddContextLabelEl = document.getElementById('dd-context-label');
    ddEditBtnEl = document.getElementById('dd-edit-btn');
    hoverCardEl = document.getElementById('node-hover-card');
    searchBackdropEl = document.getElementById('search-palette');
    searchInputEl = document.getElementById('sp-input');
    searchResultsEl = document.getElementById('sp-results');

    resize();
    fitCamera(true);
    renderLensBar();
    renderPathwaysMenu();
    buildNodeDomElements();
    syncNodeVisualClasses();
    bindWorkspaceEvents();
    setEditMode(editMode);
    if (loadUi().legendOpen) {
      document.getElementById('tier-legend').classList.add('open');
      document.getElementById('dock-btn-legend').classList.add('active');
    }

    if (document.fonts && document.fonts.ready) document.fonts.ready.then(measureLabels);
    window.addEventListener('resize', () => { resize(); measureLabels(); });

    function tick(now) {
      renderFrame(now / 1000);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function activate(opts) {
    const o = opts || {};
    isActive = true;
    workspaceEl.classList.add('active');
    if (!selectedNodeId) fitCamera(Boolean(o.instant));
    syncNodeVisualClasses();
    setTimeout(measureLabels, 60);
    if (o.openOnboarding) openOnboardingDeck(0);
    else if (o.pathwayId) openPathwayDeck(o.pathwayId, 0);
    else if (o.focusNodeId) {
      const t = nodeById(o.focusNodeId);
      if (t) handleNodeClick(t);
    }
  }

  function deactivate() {
    closeLinkCategoryPicker();
    closePathwaysDropdown();
    cancelPathwayBuilder();
    closeDeepDive();
    closeDrawerOnly();
    closeSearchPalette();
    hideHoverCard();
    isActive = false;
    workspaceEl.classList.remove('active');
  }

  return {
    init,
    activate,
    deactivate,
    setLens,
    setEditMode,
    openOnboardingDeck,
    openPathwayDeck,
    openDeepDiveForNode,
    openSideDrawerForNode,
    openSearchPalette,
    openNewNodeModal,
    closeDeepDive,
    selectNode: focusNodeOnCanvasOnly,
    handleNodeClick,
    getNodeById: nodeById
  };
})();
