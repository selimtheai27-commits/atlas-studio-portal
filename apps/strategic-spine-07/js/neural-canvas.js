/* ==========================================================================
   العصب الناظم (نسخة ٠٦) — محرك الفضاء العصبي، التكبير الدلالي، وبوصلة الارتباط
   مبني على التصميم الأبيض المعماري المعتمد في النسخة الثالثة مع تطويرات النسخة السادسة:
   ١. نظام الرتب الخمس (١–٥) والتكبير الدلالي المتدرج لإخفاء وإظهار العقد والعناوين بذكاء
   ٢. منع الفتح التلقائي للبطاقة عند الضغط: ضغطة واحدة = تكبير هادئ + كشف التوابع + بوصلة الارتباط المحيطي بالجهة والمكان والاتجاه
   ٣. روابط خلفية حية وسط الكلام (للعقد والوثائق والعروض المرئية) مع سجل رجوع + الإبقاء على الأقسام الجامعة أسفل البطاقة
   ٤. أوعية شاغرة صريحة (قيد البناء ◌) تحجز أماكن الخطوات التي لم تُبنَ بعد دون تشويش المشهد العام
   ========================================================================== */

window.SpineNeuralNetwork = (function () {
  const DATA = window.SPINE_DATA;
  const ENGINE = window.SpineEngine3D;
  const STORAGE_KEY = 'strategic_spine_network_v07_crystal_v10';
  const UI_KEY = 'strategic_spine_ui_v07_crystal_v10';
  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  // ==========================================================================
  // 0. HELPERS & RANK / STATUS UTILITIES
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
    let p = String(rawPath).trim();
    if (/^(data:|blob:|https?:|file:)/.test(p)) return p;
    if (p.startsWith('../Our Main Concepts/')) {
      const filePart = p.slice('../Our Main Concepts/'.length);
      if (window.SPINE_BASE_CONCEPTS_URL) {
        return window.SPINE_BASE_CONCEPTS_URL + encodeURIComponent(filePart).replace(/%2F/g, '/');
      }
      p = '../../Inputs/Our Main Concepts/' + filePart;
    }
    try {
      return encodeURI(decodeURI(p));
    } catch (_) {
      return encodeURI(p);
    }
  }

  function stripInlineMarkup(raw) {
    return String(raw || '').replace(/\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g, (_, target, label) => {
      if (label) return label.trim();
      const clean = String(target || '').replace(/^(file:|video:)/, '').trim();
      const found = nodes && nodes.find(n => n.id === clean);
      return found ? (found.short || found.title) : clean;
    });
  }

  function loadUi() {
    try { return JSON.parse(localStorage.getItem(UI_KEY) || '{}') || {}; } catch (_) { return {}; }
  }
  function saveUi(patch) {
    try { localStorage.setItem(UI_KEY, JSON.stringify(Object.assign(loadUi(), patch))); } catch (_) {}
  }

  // صورة غلاف مولّدة إجرائياً (بلورة خزفية بأوجه + شبكة شعرية) لكل عقدة بلا صورة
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
  // 1. STATE, RANKS & PERSISTENCE
  // ==========================================================================
  const TIER_META = {
    'central-crystal': { rank: 60, coreHalf: 38, defaultSemanticRank: 1, label: 'قطب كلي', desc: 'مرحلة كبرى — مرئية دائماً' },
    'pathway-hub':     { rank: 50, coreHalf: 21, defaultSemanticRank: 2, label: 'بوابة مسار', desc: 'تجمع سلسلة بطاقات متراكبة' },
    'deep-doc':        { rank: 40, coreHalf: 18, defaultSemanticRank: 3, label: 'محور أو وثيقة', desc: 'محتوى مؤسس بتفريعات ومرفقات' },
    'detail':          { rank: 30, coreHalf: 13.5, defaultSemanticRank: 4, label: 'تفصيل وشاهد', desc: 'تفريع تحليلي أو شاهد عملي' },
    'axiom':           { rank: 20, coreHalf: 9.5, defaultSemanticRank: 5, label: 'قاعدة أو وعاء', desc: 'ضابط ذري أو وعاء محجوز' }
  };

  function tierOf(n) {
    return (n && TIER_META[n.tier]) ? n.tier : 'detail';
  }

  function tierForRank(r) {
    const rk = clamp(parseInt(r, 10) || 3, 1, 5);
    if (rk === 1) return 'central-crystal';
    if (rk === 2 || rk === 3) return 'deep-doc';
    if (rk === 4) return 'detail';
    return 'axiom';
  }

  function rankOf(n) {
    if (!n) return 3;
    if (n.tier === 'central-crystal') return 1;
    const parsed = parseInt(n.rank, 10);
    if (parsed >= 1 && parsed <= 5) return parsed;
    return TIER_META[tierOf(n)].defaultSemanticRank || 3;
  }

  function rankMetaOf(n) {
    const r = rankOf(n);
    return (DATA.ranksMeta && DATA.ranksMeta[r]) || {
      rank: r,
      name: 'الرتبة ' + toAr(r),
      short: 'رتبة ' + toAr(r),
      minDotZoom: 0.58,
      minLabelZoom: 0.76,
      focusZoom: 1.0
    };
  }

  function statusOf(n) {
    if (!n) return 'built';
    if (n.status === 'planned' || n.status === 'draft' || n.status === 'built') return n.status;
    return n.locked ? 'draft' : 'built';
  }

  function statusLabelAr(st) {
    if (st === 'planned') return 'وعاء قيد البناء ◌';
    if (st === 'draft') return 'مسودة قيد الإنضاج';
    return 'مبنية ومعتمدة';
  }

  let nodes = clone(DATA.initialNodes);
  let links = clone(DATA.initialLinks);
  let pathways = clone(DATA.initialPathways);

  function mergeDefaults(list) {
    const defaults = DATA.nodeMetaDefaults || {};
    list.forEach(n => {
      const d = defaults[n.id];
      if (!d) return;
      ['short', 'tag', 'cover', 'rank', 'parentId', 'status'].forEach(k => {
        if (n[k] === undefined && d[k] !== undefined) n[k] = d[k];
      });
    });
    return list;
  }

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.some(n => n.id === 'st-foundation')) {
          nodes = mergeDefaults(parsed.nodes);
        }
        if (parsed && Array.isArray(parsed.links)) links = parsed.links;
        if (parsed && Array.isArray(parsed.pathways) && parsed.pathways.length) pathways = parsed.pathways;
      }
      if (!loadUi().tidyLayoutAppliedV7CrystalV5 && DATA.structuredCoords) {
        nodes.forEach(n => {
          if (DATA.structuredCoords[n.id]) {
            n.x = DATA.structuredCoords[n.id][0];
            n.y = DATA.structuredCoords[n.id][1];
          }
        });
        saveUi({ tidyLayoutAppliedV7CrystalV5: true });
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, links, pathways }));
      }
    } catch (_) {}
  }

  function saveState() {
    graphDirty = true;
    autoAliasCacheDirty = true;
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

  const nodeById = id => nodes.find(n => n.id === id) || null;
  const displayTitle = n => (n && (n.short || n.title)) || '';

  // UI & Interaction State
  let isActive = false;
  let editMode = Boolean(loadUi().editMode);
  let activeLens = 'all';
  let selectedNodeId = null;
  let sideDrawerOpen = false;
  let deepDiveOpen = false;
  let showPlannedAll = false;
  let showAllRanks = false;
  let highlightedSubId = null;
  let hoveredEndpointId = null;
  let hoveredLinkId = null;
  let linkModeActive = false;
  let boxSelectMode = false;
  let moveWithBranches = loadUi().moveWithBranches !== false;
  const multiSelectedIds = new Set();
  let marqueeDrag = null;
  let quickConnectFromId = null;
  let bloomAnim = 0;
  let previewPathwayId = null;
  let graphDirty = true;
  let autoAliasCacheDirty = true;
  const bornAt = new Map();

  let ddHistory = [];
  let drawerHistory = [];

  let activeDeck = { title: '', originNodeId: null, pathwayId: null, cards: [], index: 0, isOnboarding: false };
  const pathwayBuilder = { active: false, selectedIds: [] };

  const cam = { x: -160, y: 20, zoom: 0.72, offsetX: 0, targetX: -160, targetY: 20, targetZoom: 0.72, targetOffsetX: 0 };

  let panDrag = null;
  let nodeDrag = null;
  let linkDrag = null;
  let pendingLink = null;

  // DOM refs
  let workspaceEl, canvasEl, ctx, domLayerEl, lensGroupEl, drawerEl, pickerEl, focusInspectorEl, zoomPillEl;
  let pathwaysBtnEl, pathwaysDropEl, pwListEl, builderBannerEl;
  let deepDiveOverlayEl, ddPrimaryCardEl, ddCardBodyEl, ddDotsEl, ddPrevBtnEl, ddNextBtnEl, ddPeekWrapEl, ddContextLabelEl, ddEditBtnEl, ddBackBtnEl, ddLocateBtnEl;
  let hoverCardEl, searchBackdropEl, searchInputEl, searchResultsEl, mediaLightboxEl;
  let W = window.innerWidth, H = window.innerHeight;

  const nodeEls = new Map();
  const nodeParts = new Map();
  const labelSize = new Map();
  const visibleNodeIds = new Set();
  let connectedPeers = new Set();
  const peerRelationText = new Map();
  let lensMatchedNodeIds = new Set();
  let subnodeEls = [];

  // ==========================================================================
  // 2. GEOMETRY, SPATIAL COMPASS & SEMANTIC VISIBILITY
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
    if (count <= 0) return [];
    if (count === 1) return [-90];
    if (count === 2) return [-90, 90];
    if (count === 3) return [-90, 30, 150];
    if (count === 4) return [-45, 45, 135, -135];
    const start = isCentral ? -60 : -90;
    const arr = [];
    for (let i = 0; i < count; i++) {
      arr.push(start + (360 * i) / count);
    }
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
    if (meta.type === 'node') {
      return { x: meta.node.x, y: meta.node.y, parentId: meta.node.id, locked: Boolean(meta.node.locked), isSub: false };
    }
    const p = meta.parent;
    if (selectedNodeId === p.id && bloomAnim > 0.02) {
      const degs = getSubnodeAngles(p.subnodes.length, p.tier === 'central-crystal');
      const rad = (degs[meta.subIdx] * Math.PI) / 180;
      const r = orbitFor(p) * bloomAnim;
      return { x: p.x + Math.cos(rad) * r, y: p.y + Math.sin(rad) * r, parentId: p.id, locked: Boolean(p.locked), isSub: true, subTitle: meta.sub.title };
    }
    return { x: p.x, y: p.y, parentId: p.id, locked: Boolean(p.locked), isSub: true, subTitle: meta.sub.title };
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

  // وصف الجهة المكانية الدقيقة للعقدة المرتبطة بالنسبة للعقدة المختارة
  function spatialSideLabel(originNode, peerNode) {
    if (!originNode || !peerNode) return 'محيط العقدة';
    const dx = peerNode.x - originNode.x;
    const dy = peerNode.y - originNode.y;
    const ang = (Math.atan2(dy, dx) * 180) / Math.PI; // 0=يمين، -90=أعلى، 90=أسفل، ±180=يسار
    if (ang >= -22.5 && ang < 22.5) return 'يمين العقدة';
    if (ang >= 22.5 && ang < 67.5) return 'أسفل يمين العقدة';
    if (ang >= 67.5 && ang < 112.5) return 'أسفل العقدة';
    if (ang >= 112.5 && ang < 157.5) return 'أسفل يسار العقدة';
    if (ang >= -67.5 && ang < -22.5) return 'أعلى يمين العقدة';
    if (ang >= -112.5 && ang < -67.5) return 'أعلى العقدة';
    if (ang >= -157.5 && ang < -112.5) return 'أعلى يسار العقدة';
    return 'يسار العقدة';
  }

  function isForceRevealed(n) {
    if (!n) return false;
    if (showAllRanks) return true;
    if (n.id === selectedNodeId || connectedPeers.has(n.id)) return true;
    if (selectedNodeId && n.parentId === selectedNodeId) return true;
    if (statusOf(n) === 'planned' && showPlannedAll) return true;
    if (pathwayBuilder.active || editMode || linkModeActive || Boolean(linkDrag)) return true;
    if (activeLens !== 'all' && lensMatchedNodeIds.has(n.id)) return true;
    if (previewPathwayId) {
      const pw = pathways.find(p => p.id === previewPathwayId);
      if (pw && Array.isArray(pw.nodeIds) && pw.nodeIds.includes(n.id)) return true;
    }
    return false;
  }

  function isNodeVisible(n) {
    if (!n) return false;
    const r = rankOf(n);
    if (r === 1) return true;
    if (isForceRevealed(n)) return true;
    const st = statusOf(n);
    if (st === 'planned' && !showPlannedAll && cam.zoom < 1.18) return false;
    const rm = rankMetaOf(n);
    return cam.zoom >= (rm.minDotZoom || 0.58);
  }

  function computeWorldBounds(onlyVisible) {
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    nodes.forEach(n => {
      if (onlyVisible && rankOf(n) > 3 && !(showPlannedAll && statusOf(n) === 'planned') && !showAllRanks) return;
      if (n.x < minX) minX = n.x;
      if (n.x > maxX) maxX = n.x;
      if (n.y < minY) minY = n.y;
      if (n.y > maxY) maxY = n.y;
    });
    if (!isFinite(minX)) return { cx: 200, cy: 0, spanW: 6400, spanH: 1120 };
    return {
      cx: (minX + maxX) * 0.5,
      cy: (minY + maxY) * 0.5,
      spanW: Math.max(1800, (maxX - minX) + 540),
      spanH: Math.max(980, (maxY - minY) + 380)
    };
  }

  function computeFitZoom() {
    const b = computeWorldBounds(true);
    const zW = (W - 96) / b.spanW;
    const zH = (H - 205) / b.spanH;
    return clamp(Math.min(zW, zH), 0.18, 0.84);
  }

  function fitCamera(immediate) {
    const b = computeWorldBounds(true);
    cam.targetX = b.cx;
    cam.targetY = b.cy - 10;
    cam.targetZoom = computeFitZoom();
    cam.targetOffsetX = sideDrawerOpen && W > 960 ? 195 : 0;
    if (immediate) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = cam.targetOffsetX;
    }
    syncStationJumpStrip(null);
  }

  // أفق الانطلاق المقروء: يعرض المحطات الأربع الأولى من اليمين بكامل عُقدها الاستراتيجية العلوية والتشغيلية السفلية بوضوح مقروء تماماً
  function frameLaunchHorizon(immediate) {
    const spanW = 3060;
    const spanH = 1260;
    const zW = (W - 92) / spanW;
    const zH = (H - 164) / spanH;
    cam.targetX = 1580;
    cam.targetY = -6;
    cam.targetZoom = clamp(Math.min(zW, zH), 0.37, 0.68);
    cam.targetOffsetX = sideDrawerOpen && W > 960 ? 195 : 0;
    if (immediate) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = cam.targetOffsetX;
    }
    syncStationJumpStrip('launch');
  }

  function frameStationColumn(stationId, immediate) {
    if (stationId === 'ref-pavilion') {
      const z = clamp(Math.min((W - 120) / 1180, (H - 180) / 1140), 0.48, 0.78);
      cam.targetX = 3720;
      cam.targetY = 0;
      cam.targetZoom = z;
      cam.targetOffsetX = 0;
      if (immediate) { cam.x = cam.targetX; cam.y = cam.targetY; cam.zoom = cam.targetZoom; cam.offsetX = 0; }
      syncStationJumpStrip('ref-pavilion');
      return;
    }
    const st = nodeById(stationId);
    if (!st) return;
    const z = clamp(Math.min((W - 120) / 1380, (H - 210) / 1040), 0.50, 0.78);
    cam.targetX = st.x;
    cam.targetY = 0;
    cam.targetZoom = z;
    cam.targetOffsetX = 0;
    if (immediate) { cam.x = cam.targetX; cam.y = cam.targetY; cam.zoom = cam.targetZoom; cam.offsetX = 0; }
    syncStationJumpStrip(stationId);
  }

  function flyTo(node, zoom) {
    cam.targetX = node.x;
    cam.targetY = node.y;
    if (zoom) cam.targetZoom = zoom;
  }

  // ==========================================================================
  // 3. INLINE BACKLINKS & RICH PROSE ENGINE (وسط الكلام + التطابق الذكي)
  // ==========================================================================
  let cachedAutoPhrases = [];

  function buildAutoPhraseCache() {
    autoAliasCacheDirty = false;
    const map = new Map();

    const addPhrase = (phrase, spec) => {
      const clean = String(phrase || '').trim();
      if (clean.length < 7) return;
      if (!map.has(clean)) map.set(clean, spec);
    };

    (DATA.autoLinkAliases || []).forEach(entry => {
      if (entry && entry.phrase && entry.targetId && nodeById(entry.targetId)) {
        addPhrase(entry.phrase, { kind: 'node', targetId: entry.targetId });
      }
    });

    nodes.forEach(n => {
      if (n.short && n.short.trim().length >= 8) {
        addPhrase(n.short.trim(), { kind: 'node', targetId: n.id });
      }
      if (n.title && n.title.trim().length >= 10) {
        addPhrase(n.title.trim(), { kind: 'node', targetId: n.id });
      }
      (n.attachments || []).forEach(att => {
        if (att && att.label && att.path && att.label.trim().length >= 12) {
          addPhrase(att.label.trim(), {
            kind: att.type === 'video' ? 'video' : 'file',
            path: att.path,
            label: att.label.trim()
          });
        }
      });
    });

    cachedAutoPhrases = Array.from(map.entries())
      .map(([phrase, spec]) => ({ phrase, spec }))
      .sort((a, b) => b.phrase.length - a.phrase.length);
  }

  function isWordCharAr(ch) {
    if (!ch) return false;
    return /[\u0621-\u064A\u0671-\u06D3A-Za-z0-9]/.test(ch);
  }

  function makeChipHtml(spec, labelText) {
    const lbl = escapeHtml(labelText);
    if (spec.kind === 'video') {
      return `<button type="button" class="inline-backlink is-video" data-inline-video="${escapeHtml(spec.path)}" data-inline-label="${lbl}" title="تشغيل العرض المرئي: ${lbl}"><span class="ibl-ico">▶</span><span>${lbl}</span></button>`;
    }
    if (spec.kind === 'file') {
      return `<a class="inline-backlink is-doc" href="${resolveAssetPath(spec.path)}" target="_blank" rel="noopener" title="فتح المرفق: ${lbl}"><span class="ibl-ico">📄</span><span>${lbl}</span></a>`;
    }
    const targetNode = nodeById(spec.targetId);
    if (!targetNode) return lbl;
    const isPlanned = statusOf(targetNode) === 'planned';
    const tip = targetNode.title + (isPlanned ? ' • وعاء قيد البناء' : '');
    return `<button type="button" class="inline-backlink is-node${isPlanned ? ' is-planned-link' : ''}" data-inline-node="${escapeHtml(targetNode.id)}" title="الانتقال إلى: ${escapeHtml(tip)}"><span class="ibl-ico">${isPlanned ? '◌' : '☍'}</span><span>${lbl}</span></button>`;
  }

  function renderRichText(rawText, currentNodeId) {
    if (!rawText) return '';
    if (autoAliasCacheDirty) buildAutoPhraseCache();

    const tokens = [];
    const usedNodeTargets = new Set();
    if (currentNodeId) usedNodeTargets.add(currentNodeId);

    const putToken = html => {
      const idx = tokens.length;
      tokens.push(html);
      return `\uE000${idx}\uE001`;
    };

    // ١. تحويل الوسوم الصريحة [[هدف|تسمية]] أولاً
    let working = String(rawText).replace(/\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g, (_, rawTarget, rawLabel) => {
      const target = String(rawTarget || '').trim();
      const customLabel = rawLabel ? String(rawLabel).trim() : '';

      if (target.startsWith('video:')) {
        const path = target.slice(6).trim();
        const label = customLabel || 'عرض مرئي';
        return putToken(makeChipHtml({ kind: 'video', path }, label));
      }
      if (target.startsWith('file:')) {
        const path = target.slice(5).trim();
        const label = customLabel || 'وثيقة مرفقة';
        return putToken(makeChipHtml({ kind: 'file', path }, label));
      }
      const tNode = nodeById(target);
      if (tNode) {
        if (tNode.id === currentNodeId) {
          return escapeHtml(customLabel || displayTitle(tNode));
        }
        usedNodeTargets.add(tNode.id);
        return putToken(makeChipHtml({ kind: 'node', targetId: tNode.id }, customLabel || displayTitle(tNode)));
      }
      return escapeHtml(customLabel || target);
    });

    // ٢. الربط الخلفي الذكي التلقائي للمسميات المذكورة كنص عادي في المسودات أو العقد الجديدة
    for (let i = 0; i < cachedAutoPhrases.length; i++) {
      const { phrase, spec } = cachedAutoPhrases[i];
      if (spec.kind === 'node' && usedNodeTargets.has(spec.targetId)) continue;
      const pos = working.indexOf(phrase);
      if (pos === -1) continue;

      // تأكد أن الموضع ليس داخل رمز بديل وأنه على حدود كلمة عربية سليمة
      const prevChar = pos > 0 ? working[pos - 1] : '';
      const nextChar = pos + phrase.length < working.length ? working[pos + phrase.length] : '';
      // نسمح بحروف الجر والعطف الملتصقة شائعة الورود مثل (بـ، لـ، و، فـ، الـ) قبل العبارة إن لم تكسر المعنى
      const validBefore = !isWordCharAr(prevChar) || /^[وفبلك]$/.test(prevChar);
      const validAfter = !isWordCharAr(nextChar);

      if (validBefore && validAfter) {
        if (spec.kind === 'node') usedNodeTargets.add(spec.targetId);
        const tok = putToken(makeChipHtml(spec, phrase));
        working = working.slice(0, pos) + tok + working.slice(pos + phrase.length);
      }
    }

    // ٣. تأمين النص العادي واستعادة الشرائح التفاعلية
    const escaped = escapeHtml(working);
    return escaped.replace(/\uE000(\d+)\uE001/g, (_, idxStr) => tokens[parseInt(idxStr, 10)] || '');
  }

  // استخراج كافة العقد الأخرى التي تذكر nodeId في نصها كروابط خلفية
  function findIncomingProseBacklinks(targetId) {
    if (!targetId) return [];
    const marker = `[[${targetId}`;
    const targetNode = nodeById(targetId);
    const shortPhrase = targetNode && targetNode.short && targetNode.short.length >= 8 ? targetNode.short : null;
    const results = [];
    nodes.forEach(other => {
      if (other.id === targetId) return;
      const hay = (other.summary || '') + ' ' + (other.axiom || '');
      if (hay.includes(marker) || (shortPhrase && hay.includes(shortPhrase))) {
        results.push(other);
      }
    });
    return results;
  }

  function openMediaLightbox(videoPath, titleText) {
    if (!mediaLightboxEl) return;
    const resolved = resolveAssetPath(videoPath);
    const titleEl = document.getElementById('mlb-title');
    const extEl = document.getElementById('mlb-ext');
    const bodyEl = document.getElementById('mlb-body');
    if (titleEl) titleEl.textContent = titleText || 'عرض مرئي';
    if (extEl) extEl.href = resolved;
    if (bodyEl) {
      bodyEl.innerHTML = `<video controls autoplay playsinline src="${resolved}"></video>`;
    }
    mediaLightboxEl.classList.add('open');
  }

  function closeMediaLightbox() {
    if (!mediaLightboxEl) return;
    const bodyEl = document.getElementById('mlb-body');
    if (bodyEl) bodyEl.innerHTML = '';
    mediaLightboxEl.classList.remove('open');
  }

  function bindInlineBacklinks(containerEl, contextMode) {
    if (!containerEl) return;
    containerEl.querySelectorAll('[data-inline-node]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const targetId = btn.getAttribute('data-inline-node');
        const target = nodeById(targetId);
        if (!target) return;
        if (contextMode === 'deep-dive') {
          const sc = document.getElementById('dd-card-scroll');
          ddHistory.push({
            deck: clone(activeDeck),
            scrollTop: sc ? sc.scrollTop : 0
          });
          openDeepDiveForNode(target.id, { keepHistory: true });
        } else if (contextMode === 'drawer') {
          if (selectedNodeId && selectedNodeId !== target.id) {
            drawerHistory.push(selectedNodeId);
          }
          openSideDrawerForNode(target.id, { keepHistory: true });
        } else {
          focusNodeAndConnections(target.id, false);
        }
      });
    });

    containerEl.querySelectorAll('[data-inline-video]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        openMediaLightbox(btn.getAttribute('data-inline-video'), btn.getAttribute('data-inline-label'));
      });
    });
  }

  // ==========================================================================
  // 4. HEARTBEAT PHYSIOLOGY (نبضة مزدوجة تسري عبر مسارات الأعصاب الفعلية)
  // ==========================================================================
  const BEAT_PERIOD = 7.2;
  const DUB_OFFSET = 0.3;
  const DUB_GAIN = 0.5;
  const WAVE_SPEED = 470;
  const HEART_ID = 'st-foundation';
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
    return (deepDiveOpen ? 0.22 : 1) * (locked ? 0.35 : 1);
  }

  function nodeBeat(n, tCycle) {
    const arr = arrivalMap.has(n.id) ? arrivalMap.get(n.id) : 0.5;
    const tau = tCycle - arr;
    let pulse = thump(tau) + DUB_GAIN * thump(tau - DUB_OFFSET);
    const jolt = spark(tau) + DUB_GAIN * 0.8 * spark(tau - DUB_OFFSET);
    if (n.id === HEART_ID && tau > -0.14 && tau < 0) pulse -= Math.sin(Math.PI * (tau + 0.14) / 0.14) * 0.3;
    const calm = calmFactor(Boolean(n.locked) || statusOf(n) === 'planned');
    return { tau, pulse: pulse * calm, jolt: jolt * calm, arrival: arr };
  }

  function quadPoint(x1, y1, cx, cy, x2, y2, t) {
    const inv = 1 - t;
    return { x: inv * inv * x1 + 2 * inv * t * cx + t * t * x2, y: inv * inv * y1 + 2 * inv * t * cy + t * t * y2 };
  }

  function quadTangent(x1, y1, cx, cy, x2, y2, t) {
    return {
      dx: 2 * (1 - t) * (cx - x1) + 2 * t * (x2 - cx),
      dy: 2 * (1 - t) * (cy - y1) + 2 * t * (y2 - cy)
    };
  }

  function computeCurveControl(x1, y1, x2, y2, seedSign) {
    const mx = (x1 + x2) * 0.5, my = (y1 + y2) * 0.5;
    const dx = x2 - x1, dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const bend = Math.min(64, dist * 0.13) * (seedSign || 1);
    return { cx: mx - (dy / dist) * bend, cy: my + (dx / dist) * bend };
  }

  function hexToRgba(hex, alpha) {
    const c = String(hex || '#0f172a').replace('#', '');
    return `rgba(${parseInt(c.substring(0, 2), 16) || 15}, ${parseInt(c.substring(2, 4), 16) || 23}, ${parseInt(c.substring(4, 6), 16) || 42}, ${alpha})`;
  }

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

  // رسم سهم اتجاهي واضح على المنحنى (من s1 إلى s2) + منفذ الارتباط الجانبي على محيط العقدة المختارة
  function drawDirectionalArrowAndPort(s1, cp, s2, selScreenPos, selOuterR, isOutgoingFromSel, colorHex, isHighlighted) {
    // ١. السهم الاتجاهي على الخيط
    const tArrow = 0.58;
    const pt = quadPoint(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, tArrow);
    const tan = quadTangent(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, tArrow);
    const ang = Math.atan2(tan.dy, tan.dx);
    const sz = isHighlighted ? 7.5 : 5.6;

    ctx.save();
    ctx.translate(pt.x, pt.y);
    ctx.rotate(ang);
    ctx.fillStyle = hexToRgba(colorHex, isHighlighted ? 0.98 : 0.86);
    ctx.beginPath();
    ctx.moveTo(sz, 0);
    ctx.lineTo(-sz * 0.85, sz * 0.62);
    ctx.lineTo(-sz * 0.45, 0);
    ctx.lineTo(-sz * 0.85, -sz * 0.62);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // ٢. منفذ التماس الجانبي الدقيق على محيط العقدة المختارة لبيان من أي جانب يتصل العصب
    if (selScreenPos && selOuterR > 0) {
      const tNear = isOutgoingFromSel ? 0.04 : 0.96;
      const nearPt = quadPoint(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, tNear);
      const vx = nearPt.x - selScreenPos.x;
      const vy = nearPt.y - selScreenPos.y;
      const vLen = Math.hypot(vx, vy) || 1;
      const px = selScreenPos.x + (vx / vLen) * (selOuterR + 4);
      const py = selScreenPos.y + (vy / vLen) * (selOuterR + 4);

      ctx.save();
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = hexToRgba(colorHex, isHighlighted ? 1 : 0.9);
      ctx.lineWidth = isHighlighted ? 2.2 : 1.6;
      ctx.beginPath();
      ctx.arc(px, py, isHighlighted ? 4.8 : 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = hexToRgba(colorHex, 0.95);
      ctx.beginPath();
      ctx.arc(px, py, isHighlighted ? 2.1 : 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ==========================================================================
  // 5. TOP CAPSULE: LENSES, PATHWAYS MENU & PATHWAY BUILDER
  // ==========================================================================
  function renderLensBar() {
    if (!lensGroupEl) return;
    const html = [`<button class="cap-pill-btn${activeLens === 'all' ? ' active' : ''}" data-lens="all" type="button"><span class="lens-dot" style="background:#0f172a;"></span><span>كل الطبقات والروابط</span></button>`];
    DATA.linkCategories.forEach(cat => {
      html.push(`<button class="cap-pill-btn${activeLens === cat.id ? ' active' : ''}" data-lens="${cat.id}" type="button" title="${escapeHtml(cat.desc)}"><span class="lens-dot" style="background:${cat.color};"></span><span>${escapeHtml(cat.shortLabel || cat.label)}</span></button>`);
    });
    lensGroupEl.innerHTML = html.join('');
    lensGroupEl.querySelectorAll('[data-lens]').forEach(btn => btn.addEventListener('click', () => {
      setLens(btn.getAttribute('data-lens'));
      const ld = document.getElementById('lenses-dropdown');
      if (ld) ld.classList.remove('open');
    }));

    const trigLbl = document.getElementById('lens-trigger-label');
    const trigDot = document.getElementById('lens-trigger-dot');
    const trigBtn = document.getElementById('btn-toggle-lenses');
    if (trigLbl && trigDot) {
      if (activeLens === 'all') {
        trigLbl.textContent = 'العدسة: الكل';
        trigDot.style.background = '#0f172a';
        if (trigBtn) trigBtn.classList.remove('active');
      } else {
        const cat = getCategory(activeLens);
        trigLbl.textContent = cat.shortLabel || cat.label;
        trigDot.style.background = cat.color;
        if (trigBtn) trigBtn.classList.add('active');
      }
    }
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
    if (!node || node.tier === 'pathway-hub') return;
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
      const spot = findFreeSpotNear(first.x, first.y, 175);
      const hub = {
        id: 'hub-' + Date.now(),
        rank: 2,
        status: 'built',
        parentId: first.id,
        tier: 'pathway-hub',
        pathwayId: pwId,
        title,
        short: title.length > 26 ? title.slice(0, 24) + '…' : title,
        tag: `${toAr(ids.length)} بطاقات متراكبة`,
        kind: 'مسار قراءة متراكب',
        x: spot.x,
        y: spot.y,
        weight: 1.18,
        summary: pw.subtitle
      };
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
  // 6. NODE DOM & ORBITAL SUBNODES
  // ==========================================================================
  function openPrimaryViewForNode(node) {
    if (!node) return;
    if (node.tier === 'pathway-hub' && node.pathwayId) {
      openPathwayDeck(node.pathwayId, 0);
    } else {
      ddHistory = [];
      openDeepDiveForNode(node.id);
    }
  }

  function buildNodeDomElements() {
    if (!domLayerEl) return;
    domLayerEl.innerHTML = '';
    nodeEls.clear();
    nodeParts.clear();

    nodes.forEach(n => {
      const tier = tierOf(n);
      const st = statusOf(n);
      const rk = rankOf(n);
      const isCentral = tier === 'central-crystal';
      const el = document.createElement('div');
      el.className = [
        'neural-node',
        `tier-${tier}`,
        `rank-${rk}`,
        n.zone ? `zone-${n.zone}` : '',
        n.locked ? 'is-locked' : '',
        st === 'planned' ? 'is-planned' : '',
        st === 'draft' ? 'is-draft' : ''
      ].filter(Boolean).join(' ');
      el.dataset.nodeId = n.id;

      const hasVideo = (n.attachments || []).some(a => a.type === 'video');
      const chip = (n.zone === 'spine' && n.stageNumber)
        ? `<div class="n-chip">${n.stageNumber === 'الأصل' ? 'ركيزة الأصل' : 'المرحلة ' + escapeHtml(n.stageNumber)}</div>`
        : '';
      const openPillLabel = (tier === 'pathway-hub' && n.pathwayId)
        ? 'تشغيل رزمة المسار المتراكبة ⟵'
        : 'قراءة البطاقة الكاملة ⤢';

      el.innerHTML = `
        <button class="node-open-card-pill" type="button">${openPillLabel}</button>
        <div class="n-core-wrap">
          <div class="n-core"><span class="n-core-nucleus"></span></div>
          <button class="n-port" type="button" title="اسحب لربط هذه العقدة بأخرى">+</button>
          ${hasVideo ? '<span class="n-media-spark" title="تتضمن عروضاً مرئية"></span>' : ''}
        </div>
        <div class="n-caption" title="اضغط لقراءة البطاقة الكاملة">
          ${chip}
          <div class="n-title">${escapeHtml(displayTitle(n))}</div>
          ${n.tag ? `<div class="n-tag">${escapeHtml(n.tag)}</div>` : ''}
          <div class="peer-relation-badge"></div>
        </div>`;

      const openPill = el.querySelector('.node-open-card-pill');
      if (openPill) {
        openPill.addEventListener('pointerdown', e => e.stopPropagation());
        openPill.addEventListener('click', e => {
          e.stopPropagation();
          openPrimaryViewForNode(n);
        });
      }

      const capEl = el.querySelector('.n-caption');
      if (capEl && !editMode) {
        capEl.addEventListener('pointerdown', e => e.stopPropagation());
        capEl.addEventListener('click', e => {
          if (editMode || pathwayBuilder.active) return;
          e.stopPropagation();
          hideHoverCard();
          openPrimaryViewForNode(n);
        });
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

      el.addEventListener('dblclick', e => {
        e.stopPropagation();
        hideHoverCard();
        if (pathwayBuilder.active) return;
        if (editMode) openSideDrawerForNode(n.id);
        else openPrimaryViewForNode(n);
      });

      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        if (e.target.closest('.node-open-card-pill') || e.target.closest('.n-port')) return;
        e.stopPropagation();
        hideHoverCard();
        if (editMode && (e.shiftKey || linkModeActive)) {
          e.preventDefault();
          beginLinkDrag(n.id, e.clientX, e.clientY);
          return;
        }
        if (editMode && (e.ctrlKey || e.metaKey)) {
          e.preventDefault();
          toggleNodeMultiSelect(n.id);
          return;
        }
        const groupNodes = computeDragGroup(n, e.altKey);
        nodeDrag = {
          node: n,
          el,
          startX: e.clientX,
          startY: e.clientY,
          origX: n.x,
          origY: n.y,
          groupSnapshot: groupNodes.map(gn => ({ node: gn, origX: gn.x, origY: gn.y })),
          camStartX: cam.targetX,
          camStartY: cam.targetY,
          moved: false
        };
      });

      domLayerEl.appendChild(el);
      nodeEls.set(n.id, el);
      nodeParts.set(n.id, {
        wrap: el.querySelector('.n-core-wrap'),
        core: el.querySelector('.n-core'),
        caption: el.querySelector('.n-caption'),
        peerBadge: el.querySelector('.peer-relation-badge')
      });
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
        parts.caption.insertBefore(tagEl, parts.peerBadge);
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
    if (!parent || !parent.subnodes || !parent.subnodes.length) return;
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
        } else if (sub.note) {
          showToast(`${sub.title}: ${stripInlineMarkup(sub.note)}`, { duration: 4800 });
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

  function syncNodeVisualClasses() {
    connectedPeers = new Set();
    peerRelationText.clear();
    lensMatchedNodeIds = new Set();

    if (activeLens !== 'all') {
      links.forEach(lk => {
        if (lk.cat !== activeLens) return;
        const a = parentIdOf(lk.from), b = parentIdOf(lk.to);
        if (a) lensMatchedNodeIds.add(a);
        if (b) lensMatchedNodeIds.add(b);
      });
    }

    const selNode = selectedNodeId ? nodeById(selectedNodeId) : null;
    if (selNode) {
      // ١. الروابط الصريحة
      links.forEach(lk => {
        if (activeLens !== 'all' && lk.cat !== activeLens) return;
        const pa = parentIdOf(lk.from), pb = parentIdOf(lk.to);
        if (pa === selNode.id && pb && pb !== selNode.id) {
          connectedPeers.add(pb);
          const cat = getCategory(lk.cat);
          const pNode = nodeById(pb);
          const stSuffix = pNode && statusOf(pNode) === 'planned' ? ' • ◌' : '';
          peerRelationText.set(pb, `→ ${cat.outVerb || cat.shortLabel}${stSuffix}`);
        } else if (pb === selNode.id && pa && pa !== selNode.id) {
          connectedPeers.add(pa);
          const cat = getCategory(lk.cat);
          peerRelationText.set(pa, `← ${cat.inVerb || cat.shortLabel}`);
        }
      });

      // ٢. الأبناء المباشرون والأب المباشر (إن لم يكونوا في الروابط أعلاه)
      nodes.forEach(n => {
        if (n.id === selNode.id) return;
        if (n.parentId === selNode.id && !connectedPeers.has(n.id)) {
          connectedPeers.add(n.id);
          peerRelationText.set(n.id, statusOf(n) === 'planned' ? '◎ وعاء قيد البناء' : '◎ فرع تابع');
        }
      });
      if (selNode.parentId && !connectedPeers.has(selNode.parentId)) {
        connectedPeers.add(selNode.parentId);
        peerRelationText.set(selNode.parentId, '↑ العقدة الأم');
      }
    }

    nodes.forEach(n => {
      const el = nodeEls.get(n.id);
      const parts = nodeParts.get(n.id);
      if (!el || !parts) return;
      const isSel = n.id === selectedNodeId;
      const isPeer = connectedPeers.has(n.id);
      const isTarget = linkDrag && linkDrag.snapTargetId === n.id;
      let dimmed = false;
      if (!pathwayBuilder.active) {
        if (selectedNodeId) dimmed = !isSel && !isPeer;
        else if (activeLens !== 'all') dimmed = !lensMatchedNodeIds.has(n.id);
      }
      el.classList.toggle('selected', isSel);
      el.classList.toggle('connected-peer', isPeer);
      el.classList.toggle('dimmed', dimmed && !isTarget);
      el.classList.toggle('link-target', Boolean(isTarget));

      if (parts.peerBadge) {
        parts.peerBadge.textContent = isPeer ? (peerRelationText.get(n.id) || '') : '';
      }
    });

    subnodeEls.forEach(item => item.el.classList.toggle('link-target', Boolean(linkDrag && linkDrag.snapTargetId === item.sub.id)));
  }

  // ==========================================================================
  // 7. CLICK = GENTLE ZOOM + ORBITAL COMPASS (بدون فتح تلقائي للبطاقة أبداً)
  // ==========================================================================
  function renderStationJumpStrip() {
    const strip = document.getElementById('station-jump-strip');
    if (!strip || !Array.isArray(DATA.columns)) return;
    const colsHtml = DATA.columns.map(c => `
      <button type="button" class="sjs-pill" data-jump-col="${escapeHtml(c.stationId)}">
        <span class="sjs-code">${escapeHtml(c.code)}</span>
        <span>${escapeHtml(c.shortLabel)}</span>
      </button>`).join('');
    strip.innerHTML = colsHtml + `<button type="button" class="sjs-pill is-ref" data-jump-col="ref-pavilion">▣ المحاضر والمراجع (٢٧ ملفاً)</button>`;
    strip.querySelectorAll('[data-jump-col]').forEach(btn => {
      btn.addEventListener('click', () => {
        const target = btn.getAttribute('data-jump-col');
        closePathwaysDropdown();
        clearSelection();
        frameStationColumn(target, false);
      });
    });
  }

  function syncStationJumpStrip(activeId) {
    const strip = document.getElementById('station-jump-strip');
    if (!strip) return;
    strip.querySelectorAll('[data-jump-col]').forEach(btn => {
      const id = btn.getAttribute('data-jump-col');
      btn.classList.toggle('active', Boolean(activeId && id === activeId));
    });
  }

  function handleNodeClick(node) {
    if (!node) return;
    closePathwaysDropdown();
    hideHoverCard();

    if (pathwayBuilder.active) {
      toggleNodeInPathwayBuilder(node);
      return;
    }

    // إذا كانت العقدة محددة بالفعل فالنقرة الثانية تفتح بطاقتها الزجاجية فوراً بسلاسة
    if (!editMode && selectedNodeId === node.id) {
      openPrimaryViewForNode(node);
      return;
    }

    focusNodeAndConnections(node.id, false);
  }

  function focusNodeAndConnections(nodeId, instant) {
    const node = nodeById(nodeId);
    if (!node) return;
    closeDrawerOnly();
    selectedNodeId = node.id;
    highlightedSubId = null;
    hoveredLinkId = null;
    bloomAnim = instant ? 1 : 0.06;
    rebuildSubnodeDomElements();
    syncNodeVisualClasses();

    // حساب مركز الإطار الذكي ليشمل العقدة المختارة وفروعها المباشرة دون أن تغطيها البوصلة اليمنى
    const directChildren = nodes.filter(ch => ch.parentId === node.id);
    let focusX = node.x;
    let focusY = node.y;
    let desiredZoom = clamp(Math.max(cam.targetZoom, rankMetaOf(node).focusZoom || 0.96), 0.80, 1.20);

    if (directChildren.length) {
      let minX = node.x, maxX = node.x, minY = node.y, maxY = node.y;
      directChildren.forEach(ch => {
        minX = Math.min(minX, ch.x);
        maxX = Math.max(maxX, ch.x);
        minY = Math.min(minY, ch.y);
        maxY = Math.max(maxY, ch.y);
      });
      // إمالة لطيفة بنسبة ٣٥٪ نحو مركز الفروع حتى تدخل كلها في الكادر
      focusX = node.x * 0.65 + ((minX + maxX) * 0.5) * 0.35;
      focusY = node.y * 0.65 + ((minY + maxY) * 0.5) * 0.35;
      const availW = W > 1040 ? (W - 450) : (W - 120);
      const availH = H - 210;
      const fitChildrenZoom = Math.min(availW / Math.max(420, (maxX - minX) + 280), availH / Math.max(340, (maxY - minY) + 250));
      desiredZoom = clamp(Math.min(desiredZoom, Math.max(0.76, fitChildrenZoom)), 0.76, 1.18);
    }

    cam.targetOffsetX = W > 1040 ? -195 : 0;
    cam.targetX = focusX;
    cam.targetY = focusY;
    cam.targetZoom = desiredZoom;

    if (instant) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = cam.targetOffsetX;
    }

    renderFocusInspector(node);
    updateHintText();
  }

  function clearSelection() {
    selectedNodeId = null;
    highlightedSubId = null;
    hoveredLinkId = null;
    bloomAnim = 0;
    rebuildSubnodeDomElements();
    closeDrawerOnly();
    closeFocusInspector();
    cam.targetOffsetX = 0;
    syncNodeVisualClasses();
    updateHintText();
  }

  function closeFocusInspector() {
    hoveredLinkId = null;
    if (focusInspectorEl) focusInspectorEl.classList.remove('open');
  }

  function renderFocusInspector(node) {
    if (!focusInspectorEl || !node) return;
    const rm = rankMetaOf(node);
    const st = statusOf(node);
    const cleanSummary = stripInlineMarkup(node.preview || node.lead || node.summary || '').replace(/\s+/g, ' ').trim();

    if (typeof node.col === 'number' && DATA.columns && DATA.columns[node.col]) {
      syncStationJumpStrip(DATA.columns[node.col].stationId);
    } else if (node.zone === 'reference') {
      syncStationJumpStrip('ref-pavilion');
    }

    const incoming = [];
    const outgoing = [];
    const seenPeerIds = new Set();

    links.forEach(lk => {
      if (activeLens !== 'all' && lk.cat !== activeLens) return;
      const pa = parentIdOf(lk.from), pb = parentIdOf(lk.to);
      if (pb === node.id && pa && pa !== node.id) {
        const peer = nodeById(pa);
        if (!peer) return;
        seenPeerIds.add(peer.id);
        const fromMeta = findEndpointMeta(lk.from);
        const toMeta = findEndpointMeta(lk.to);
        const subSpot = (toMeta && toMeta.type === 'subnode')
          ? ` عبر تفريع «${toMeta.title}»`
          : ((fromMeta && fromMeta.type === 'subnode') ? ` من تفريع «${fromMeta.title}»` : '');
        incoming.push({
          lk,
          peer,
          cat: getCategory(lk.cat),
          side: spatialSideLabel(node, peer) + subSpot
        });
      } else if (pa === node.id && pb && pb !== node.id) {
        const peer = nodeById(pb);
        if (!peer) return;
        seenPeerIds.add(peer.id);
        const fromMeta = findEndpointMeta(lk.from);
        const toMeta = findEndpointMeta(lk.to);
        const subSpot = (fromMeta && fromMeta.type === 'subnode')
          ? ` من تفريع «${fromMeta.title}»`
          : ((toMeta && toMeta.type === 'subnode') ? ` إلى تفريع «${toMeta.title}»` : '');
        outgoing.push({
          lk,
          peer,
          cat: getCategory(lk.cat),
          side: spatialSideLabel(node, peer) + subSpot
        });
      }
    });

    const extraChildren = nodes.filter(n => n.parentId === node.id && !seenPeerIds.has(n.id));

    const renderRelItem = (item, arrowPrefix, verbLabel) => {
      const pSt = statusOf(item.peer);
      const plannedBadge = pSt === 'planned' ? ' • وعاء قيد البناء ◌' : '';
      return `
        <button type="button" class="fic-rel-item" data-fic-peer="${escapeHtml(item.peer.id)}" data-fic-link="${escapeHtml(item.lk ? item.lk.id : '')}">
          <span class="fic-rel-dot" style="background:${item.cat ? item.cat.color : '#d97706'};"></span>
          <span class="fic-rel-main">
            <span class="fic-rel-top">
              <span class="fic-rel-peer">${escapeHtml(displayTitle(item.peer))}</span>
              <span class="fic-rel-dir">${escapeHtml(arrowPrefix + ' ' + item.side)}</span>
            </span>
            <span class="fic-rel-note">${escapeHtml(verbLabel)}${item.lk && item.lk.note ? ' — ' + escapeHtml(item.lk.note) : ''}${plannedBadge}</span>
          </span>
        </button>`;
    };

    const inHtml = incoming.length ? `
      <div>
        <div class="fic-group-label"><span>← روافد وأصول تدخل إليها</span><span>${toAr(incoming.length)}</span></div>
        <div class="fic-rel-list">${incoming.map(it => renderRelItem(it, '←', it.cat.inVerb || it.cat.shortLabel)).join('')}</div>
      </div>` : '';

    const outHtml = outgoing.length ? `
      <div>
        <div class="fic-group-label"><span>→ امتدادات ومخرجات تخرج منها</span><span>${toAr(outgoing.length)}</span></div>
        <div class="fic-rel-list">${outgoing.map(it => renderRelItem(it, '→', it.cat.outVerb || it.cat.shortLabel)).join('')}</div>
      </div>` : '';

    const childHtml = extraChildren.length ? `
      <div>
        <div class="fic-group-label"><span>◎ فروع وأوعية تندرج تحتها</span><span>${toAr(extraChildren.length)}</span></div>
        <div class="fic-rel-list">${extraChildren.map(ch => renderRelItem({
          lk: null,
          peer: ch,
          cat: { color: statusOf(ch) === 'planned' ? '#d97706' : '#0284c7' },
          side: spatialSideLabel(node, ch)
        }, '◎', 'رتبة ' + toAr(rankOf(ch)) + ' • ' + statusLabelAr(statusOf(ch)))).join('')}</div>
      </div>` : '';

    const emptyRel = (!incoming.length && !outgoing.length && !extraChildren.length)
      ? `<div class="drawer-empty">لا توجد ارتباطات مباشرة في هذه العدسة حالياً.</div>`
      : '';

    const lockBanner = node.lockReason
      ? `<div class="fic-rel-note" style="color:#0369a1;font-weight:600;">ملاحظة منهجية: ${escapeHtml(node.lockReason)}</div>`
      : '';

    const primaryBtnLabel = (node.tier === 'pathway-hub' && node.pathwayId)
      ? 'تشغيل رزمة المسار ⟵'
      : 'قراءة البطاقة الكاملة ⤢';

    focusInspectorEl.innerHTML = `
      <div class="fic-head">
        <div class="fic-badges">
          <div class="fic-badge-group">
            <span class="fic-rank-pill">${escapeHtml(rm.short)}</span>
            <span class="fic-status-pill st-${escapeHtml(st)}">${escapeHtml(statusLabelAr(st))}</span>
          </div>
          <button type="button" class="fic-close" id="fic-close-btn" title="إلغاء التركيز">✕</button>
        </div>
        <div class="fic-title">${escapeHtml(node.title)}</div>
        ${cleanSummary ? `<div class="fic-snippet">${escapeHtml(cleanSummary)}</div>` : ''}
        ${lockBanner}
      </div>
      <div class="fic-scroll">
        ${inHtml}${outHtml}${childHtml}${emptyRel}
      </div>
      <div class="fic-actions">
        <button type="button" class="fic-btn primary" id="fic-open-dd">${primaryBtnLabel}</button>
        <button type="button" class="fic-btn" id="fic-open-drawer">${editMode ? 'تحرير اللوح ✎' : 'لوح جانبي'}</button>
        ${editMode ? '<button type="button" class="fic-btn" id="fic-add-child">+ فرع تابع</button>' : ''}
      </div>`;

    focusInspectorEl.classList.add('open');

    focusInspectorEl.querySelector('#fic-close-btn').addEventListener('click', () => clearSelection());
    focusInspectorEl.querySelector('#fic-open-dd').addEventListener('click', () => openPrimaryViewForNode(node));
    focusInspectorEl.querySelector('#fic-open-drawer').addEventListener('click', () => {
      drawerHistory = [];
      openSideDrawerForNode(node.id);
    });
    const addChildBtn = focusInspectorEl.querySelector('#fic-add-child');
    if (addChildBtn) {
      addChildBtn.addEventListener('click', () => openNewNodeModal({ parentId: node.id }));
    }

    focusInspectorEl.querySelectorAll('.fic-rel-item').forEach(btn => {
      const pid = btn.getAttribute('data-fic-peer');
      const lid = btn.getAttribute('data-fic-link');
      btn.addEventListener('mouseenter', () => {
        hoveredEndpointId = pid;
        hoveredLinkId = lid || null;
      });
      btn.addEventListener('mouseleave', () => {
        if (hoveredEndpointId === pid) hoveredEndpointId = null;
        if (hoveredLinkId === lid) hoveredLinkId = null;
      });
      btn.addEventListener('click', () => {
        const peer = nodeById(pid);
        if (peer) focusNodeAndConnections(peer.id, false);
      });
    });
  }

  // ==========================================================================
  // 8. HOVER PREVIEW CARD (معاينة زجاجية سريعة قبل الضغط)
  // ==========================================================================
  let hoverTimer = null;
  let hoverNodeId = null;

  function clickHintFor(n) {
    if (n.tier === 'pathway-hub') return 'ضغطة = معاينة المسار • ضغطة ثانية أو على العنوان = تشغيل الرزمة';
    if (statusOf(n) === 'planned') return 'وعاء محجوز قيد البناء • ضغطة لكشف موقعه وروابطه';
    if (editMode) return 'ضغطة = بوصلة الارتباط • نقر مزدوج = تحرير • اسحب للتحريك';
    return 'ضغطة = كشف عائلة العقدة • ضغطة على العنوان = قراءة البطاقة كاملة';
  }

  function scheduleHoverCard(n) {
    clearTimeout(hoverTimer);
    if (deepDiveOpen || panDrag || nodeDrag || linkDrag || window.innerWidth < 760) return;
    if (n.id === selectedNodeId) return;
    hoverTimer = setTimeout(() => showHoverCard(n), 320);
  }

  function showHoverCard(n) {
    if (!hoverCardEl || deepDiveOpen || nodeDrag || panDrag || n.id === selectedNodeId) return;
    hoverNodeId = n.id;
    const rm = rankMetaOf(n);
    const rawPreview = n.preview || n.lead || n.summary || '';
    const summary = stripInlineMarkup(rawPreview).trim();
    const snippet = summary.length > 160 ? summary.slice(0, 158) + '…' : summary;
    hoverCardEl.innerHTML = `
      <div class="nhc-thumb">${coverImgTag(n, '', '')}</div>
      <div class="nhc-body">
        <div class="nhc-meta"><span class="nhc-tier tier-dot-${tierOf(n)}"></span><span>${escapeHtml(n.tag || rm.short)}</span></div>
        <div class="nhc-title">${escapeHtml(n.title)}</div>
        ${snippet ? `<div class="nhc-summary">${escapeHtml(snippet)}</div>` : ''}
        <div class="nhc-hint">${escapeHtml(clickHintFor(n))}</div>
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
  // 9. DEEP-DIVE MODE & STACKED FROSTED GLASS DECK (رحلة القراءة المتسلسلة السلسة)
  // ==========================================================================
  function zoneBannerMeta(node) {
    const z = node && node.zone;
    if (z === 'strategic') {
      const p = node.parentId && nodeById(node.parentId);
      return {
        cls: 'zn-strategic',
        txt: `▲ تأصيل استراتيجي علوي${p ? ' • يغذّي «' + displayTitle(p) + '»' : ''} (بلا تفاصيل تشغيلية)`
      };
    }
    if (z === 'operational') {
      const p = node.parentId && nodeById(node.parentId);
      return {
        cls: 'zn-operational',
        txt: `▼ تصور تشغيلي سفلي${p ? ' • يتفرع من «' + displayTitle(p) + '»' : ''} (تنفيذ مباشر بلا تنظير)`
      };
    }
    if (z === 'reference') {
      return {
        cls: 'zn-reference',
        txt: '▣ سجل محضر أو وثيقة مرجعية موثقة قابلة للتحميل المباشر'
      };
    }
    return {
      cls: 'zn-spine',
      txt: `◆ محطة محورية في العمود الفقري الأوسط${node && node.stageNumber ? ' • المرحلة ' + node.stageNumber : ''}`
    };
  }

  function getMasterReadingOrder() {
    const orderedIds = [];
    const seen = new Set();
    const pushId = id => {
      if (!id || seen.has(id) || !nodeById(id)) return;
      seen.add(id);
      orderedIds.push(id);
    };
    const fullPw = pathways.find(p => p.id === 'path-full-book');
    const refPw = pathways.find(p => p.id === 'path-meetings-archive');
    if (fullPw && Array.isArray(fullPw.nodeIds)) fullPw.nodeIds.forEach(pushId);
    if (refPw && Array.isArray(refPw.nodeIds)) refPw.nodeIds.forEach(pushId);
    nodes.forEach(n => {
      if (n.tier !== 'pathway-hub' || n.id === 'ref-hub-library') pushId(n.id);
    });
    return orderedIds.map(nodeById).filter(Boolean);
  }

  function buildStationFamilyHtml(node) {
    if (!node) return '';
    let station = null;
    if (node.zone === 'spine') {
      station = node;
    } else if (typeof node.col === 'number') {
      station = nodes.find(n => n.zone === 'spine' && n.col === node.col) || null;
    } else if (node.parentId) {
      const p = nodeById(node.parentId);
      if (p && p.zone === 'spine') station = p;
    }

    // في حالة بطاقات المراجع والمحاضر: نعرض القرارات والعُقد التي يوثقها هذا المحضر في قائمة منسدلة هادئة
    if (!station && node.zone === 'reference') {
      const backed = [];
      links.forEach(lk => {
        if (lk.cat !== 'evidence') return;
        const peerId = peerNodeIdFor(lk, node.id);
        const peer = peerId && nodeById(peerId);
        if (peer && peer.zone !== 'reference' && !backed.includes(peer)) backed.push(peer);
      });
      if (!backed.length) return '';
      return `
        <details class="dd-family-dropdown">
          <summary class="dd-family-summary">
            <span class="dd-fam-sum-right"><span class="dd-fam-sum-ico">☍</span><span>العُقد والقرارات الموثقة بهذا المرجع (${toAr(backed.length)})</span></span>
            <span class="dd-fam-sum-caret">▾</span>
          </summary>
          <div class="dd-family-nav">
            <div class="dd-fam-row">
              <span class="dd-fam-lbl rf">▣ يوثق القرارات في:</span>
              <div class="dd-fam-pills">
                ${backed.map(b => `<button type="button" class="dd-fam-pill" data-inline-node="${escapeHtml(b.id)}">${escapeHtml(displayTitle(b))}</button>`).join('')}
              </div>
            </div>
          </div>
        </details>`;
    }

    if (!station) return '';

    const upper = nodes.filter(n => n.zone === 'strategic' && (n.col === station.col || n.parentId === station.id));
    const lower = nodes.filter(n => n.zone === 'operational' && (n.col === station.col || n.parentId === station.id));

    const familyIds = new Set([station.id].concat(upper.map(u => u.id), lower.map(l => l.id)));
    const refs = [];
    const seenRefs = new Set();
    links.forEach(lk => {
      if (lk.cat !== 'evidence') return;
      if (familyIds.has(lk.to) && !seenRefs.has(lk.from)) {
        const r = nodeById(lk.from);
        if (r && r.zone === 'reference') { seenRefs.add(r.id); refs.push(r); }
      } else if (familyIds.has(lk.from) && !seenRefs.has(lk.to)) {
        const r = nodeById(lk.to);
        if (r && r.zone === 'reference') { seenRefs.add(r.id); refs.push(r); }
      }
    });

    const pillFor = n => `<button type="button" class="dd-fam-pill${n.id === node.id ? ' current' : ''}" ${n.id === node.id ? '' : `data-inline-node="${escapeHtml(n.id)}"`}>${escapeHtml(displayTitle(n))}</button>`;
    const totalRelated = 1 + upper.length + lower.length + refs.length;

    return `
      <details class="dd-family-dropdown" aria-label="خريطة عائلة المحطة">
        <summary class="dd-family-summary">
          <span class="dd-fam-sum-right"><span class="dd-fam-sum-ico">☍</span><span>خريطة ارتباطات المحطة ومراجعها (${toAr(totalRelated)} عُقد متصلة)</span></span>
          <span class="dd-fam-sum-caret">▾</span>
        </summary>
        <div class="dd-family-nav">
          <div class="dd-fam-row">
            <span class="dd-fam-lbl sp">◆ المحطة المحورية:</span>
            <div class="dd-fam-pills">${pillFor(station)}</div>
          </div>
          ${upper.length ? `<div class="dd-fam-row"><span class="dd-fam-lbl st">▲ يغذيها استراتيجياً:</span><div class="dd-fam-pills">${upper.map(pillFor).join('')}</div></div>` : ''}
          ${lower.length ? `<div class="dd-fam-row"><span class="dd-fam-lbl op">▼ ينفذها تشغيلياً:</span><div class="dd-fam-pills">${lower.map(pillFor).join('')}</div></div>` : ''}
          ${refs.length ? `<div class="dd-fam-row"><span class="dd-fam-lbl rf">▣ محاضرها ومراجعها:</span><div class="dd-fam-pills">${refs.map(pillFor).join('')}</div></div>` : ''}
        </div>
      </details>`;
  }

  function nodeToDeckCard(node, index, total, kickerPrefix) {
    const hasStructuredSections = Array.isArray(node.sections) && node.sections.length > 0;
    const paras = String(node.summary || '').split(/\n+/).map(s => s.trim()).filter(Boolean);
    const chips = [];
    if (node.tag) chips.push(node.tag);
    else chips.push(rankMetaOf(node).short);
    if ((node.attachments || []).length) chips.push(`${toAr(node.attachments.length)} ملفات للتحميل`);
    else if ((node.sections || []).length) chips.push(`${toAr(node.sections.length)} محاور منظمة`);

    const zb = zoneBannerMeta(node);
    return {
      id: 'dc-' + node.id,
      nodeId: node.id,
      shortTitle: displayTitle(node),
      zoneCls: zb.cls,
      zoneTxt: zb.txt,
      cover: node.cover,
      coverSeed: node.id,
      chips,
      kicker: kickerPrefix || node.kind || TIER_META[tierOf(node)].label,
      title: node.title,
      lead: node.lead || paras[0] || '',
      sections: hasStructuredSections ? clone(node.sections) : [],
      body: hasStructuredSections ? [] : paras.slice(1),
      axiom: node.axiom || '',
      subnodes: clone(node.subnodes || []),
      attachments: clone(node.attachments || [])
    };
  }

  function openOnboardingDeck(startIndex) {
    closePathwaysDropdown();
    closeDrawerOnly();
    ddHistory = [];
    const anchors = ['st-foundation', 'm-01-map', 'ref-hub-library'];
    const cards = DATA.onboardingDeck.cards.map((c, idx) => ({
      id: c.id,
      nodeId: anchors[idx] || HEART_ID,
      shortTitle: c.title,
      zoneCls: 'zn-spine',
      zoneTxt: '◆ مدخل تعريفي لمنظومة العصب الناظم',
      cover: c.cover,
      coverSeed: c.id,
      chips: c.chips || [],
      kicker: c.kicker,
      title: c.title,
      lead: c.lead,
      sections: [],
      body: c.body || [],
      axiom: c.axiom || '',
      subnodes: [],
      attachments: [],
      isOnboarding: true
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
    ddHistory = [];
    const list = (pw.nodeIds || []).map(nodeById).filter(Boolean);
    if (!list.length) return;
    const cards = list.map((n, i) => nodeToDeckCard(n, i, list.length, `البطاقة ${toAr(i + 1)} من ${toAr(list.length)} • ${n.kind || TIER_META[tierOf(n)].label}`));
    activeDeck = { title: pw.title, originNodeId: list[0].id, pathwayId: pw.id, cards, index: clamp(startIndex || 0, 0, cards.length - 1), isOnboarding: false };
    presentActiveDeck();
  }

  function openDeepDiveForNode(nodeId, opts) {
    const o = opts || {};
    const main = nodeById(nodeId);
    if (!main) return;
    if (!o.keepHistory) ddHistory = [];
    closePathwaysDropdown();
    closeDrawerOnly();

    // بناء رزمة القراءة بالتسلسل المنطقي الكامل للعصب الناظم بدءاً من البطاقة المختارة
    const masterList = getMasterReadingOrder();
    const deckNodes = masterList.includes(main) ? masterList : [main].concat(masterList);
    const startIdx = Math.max(0, deckNodes.indexOf(main));
    const cards = deckNodes.map((n, i) => nodeToDeckCard(n, i, deckNodes.length, n.kind || TIER_META[tierOf(n)].label));
    activeDeck = {
      title: 'رحلة القراءة المتسلسلة للعصب الناظم',
      originNodeId: main.id,
      pathwayId: 'path-master-sequence',
      cards,
      index: startIdx,
      isOnboarding: false
    };
    presentActiveDeck();
  }

  function popDeepDiveHistory() {
    if (!ddHistory.length) return;
    const prev = ddHistory.pop();
    activeDeck = prev.deck;
    renderActiveDeckCard(-1);
    const sc = document.getElementById('dd-card-scroll');
    if (sc && prev.scrollTop) sc.scrollTop = prev.scrollTop;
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
    const secTxt = (card.sections || []).map(s => (s.heading || '') + ' ' + (s.text || '')).join(' ');
    const raw = [card.lead, secTxt, card.axiom].concat(card.body || []).concat((card.subnodes || []).map(s => s.title + ' ' + (s.note || ''))).join(' ');
    const words = stripInlineMarkup(raw).split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 170));
  }

  // بناء القسم السفلي الجامع لكل العقد المرتبطة والروابط الخلفية (دون حذف أي منها)
  function buildCardConnectionsSectionHtml(nodeId) {
    const node = nodeById(nodeId);
    if (!node) return '';
    const items = [];
    const seen = new Set([node.id]);

    links.forEach(lk => {
      const pa = parentIdOf(lk.from), pb = parentIdOf(lk.to);
      if (pb === node.id && pa && !seen.has(pa)) {
        const peer = nodeById(pa);
        if (!peer) return;
        seen.add(peer.id);
        const cat = getCategory(lk.cat);
        items.push({
          peer,
          color: cat.color,
          sub: `← ${cat.inVerb || cat.shortLabel} (${spatialSideLabel(node, peer)})${lk.note ? ' — ' + lk.note : ''}`
        });
      } else if (pa === node.id && pb && !seen.has(pb)) {
        const peer = nodeById(pb);
        if (!peer) return;
        seen.add(peer.id);
        const cat = getCategory(lk.cat);
        items.push({
          peer,
          color: cat.color,
          sub: `→ ${cat.outVerb || cat.shortLabel} (${spatialSideLabel(node, peer)})${lk.note ? ' — ' + lk.note : ''}`
        });
      }
    });

    nodes.forEach(ch => {
      if (ch.parentId === node.id && !seen.has(ch.id)) {
        seen.add(ch.id);
        items.push({
          peer: ch,
          color: statusOf(ch) === 'planned' ? '#d97706' : '#0284c7',
          sub: `◎ وعاء فرعي تابع (${spatialSideLabel(node, ch)}) • ${statusLabelAr(statusOf(ch))}`
        });
      }
    });

    findIncomingProseBacklinks(node.id).forEach(refNode => {
      if (seen.has(refNode.id)) return;
      seen.add(refNode.id);
      items.push({
        peer: refNode,
        color: '#0369a1',
        sub: `↺ تشير إليها وسط النص • ${rankMetaOf(refNode).short}`
      });
    });

    if (!items.length) return '';

    return `
      <div class="dd-section-label">الشبكة المرتبطة والروابط الخلفية الكاملة (${toAr(items.length)})</div>
      <div class="dd-connections-grid">
        ${items.map(it => `
          <button type="button" class="dd-conn-card" data-inline-node="${escapeHtml(it.peer.id)}">
            <span class="dd-conn-dot" style="background:${it.color};"></span>
            <span class="dd-conn-body">
              <span class="dd-conn-title">${escapeHtml(it.peer.title)}</span>
              <span class="dd-conn-sub">${escapeHtml(it.sub)}</span>
            </span>
          </button>`).join('')}
      </div>`;
  }

  function renderActiveDeckCard(direction) {
    const card = activeDeck.cards[activeDeck.index];
    if (!card) return;
    const total = activeDeck.cards.length;
    const curNodeId = card.isOnboarding ? null : card.nodeId;

    if (ddContextLabelEl) ddContextLabelEl.textContent = activeDeck.title;
    if (ddEditBtnEl) ddEditBtnEl.hidden = !(editMode && card.nodeId && !card.isOnboarding);
    if (ddLocateBtnEl) ddLocateBtnEl.hidden = Boolean(card.isOnboarding || !card.nodeId);

    if (ddBackBtnEl) {
      if (ddHistory.length > 0) {
        const lastSnap = ddHistory[ddHistory.length - 1];
        const lastCard = lastSnap.deck.cards[lastSnap.deck.index];
        const lastName = lastCard ? (nodeById(lastCard.nodeId)?.short || lastCard.title) : 'السابقة';
        ddBackBtnEl.hidden = false;
        ddBackBtnEl.textContent = `↩ رجوع لـ: ${lastName.length > 24 ? lastName.slice(0, 22) + '…' : lastName}`;
      } else {
        ddBackBtnEl.hidden = true;
      }
    }

    if (card.nodeId) {
      const bg = nodeById(card.nodeId);
      if (bg) {
        selectedNodeId = bg.id;
        bloomAnim = 1;
        rebuildSubnodeDomElements();
        syncNodeVisualClasses();
        renderFocusInspector(bg);
        cam.targetOffsetX = W > 1040 ? -155 : 0;
        cam.targetX = bg.x;
        cam.targetY = bg.y;
      }
    }

    const bgNode = (!card.isOnboarding && card.nodeId) ? nodeById(card.nodeId) : null;
    const zoneBannerHtml = card.zoneTxt
      ? `<div class="dd-zone-banner ${escapeHtml(card.zoneCls || 'zn-spine')}">${escapeHtml(card.zoneTxt)}</div>`
      : '';
    const familyNavHtml = bgNode ? buildStationFamilyHtml(bgNode) : '';

    const leadHtml = card.lead ? `<div class="dd-lead-callout">${renderRichText(card.lead, curNodeId)}</div>` : '';
    const sectionsHtml = (card.sections && card.sections.length)
      ? `<div class="dd-editorial-sections">${card.sections.map((sec, idx) => `
          <section class="dd-ed-sec">
            ${sec.heading ? `<div class="dd-ed-sec-head"><span class="dd-ed-sec-num">${toAr(idx + 1)}</span><h3 class="dd-ed-sec-title">${escapeHtml(sec.heading)}</h3></div>` : ''}
            <div class="dd-ed-sec-text">${renderRichText(sec.text || '', curNodeId)}</div>
          </section>`).join('')}</div>`
      : '';
    const bodyHtml = (card.body || []).map(p => `<p class="dd-body-p">${renderRichText(p, curNodeId)}</p>`).join('');
    const axiomHtml = card.axiom ? `<div class="dd-axiom-box"><span class="dd-axiom-label">القاعدة الحاكمة المستخلصة</span>${renderRichText(card.axiom, curNodeId)}</div>` : '';

    const subsHtml = (card.subnodes || []).length ? `
      <div class="dd-section-label">التفريعات المحورية (${toAr(card.subnodes.length)})</div>
      <div class="dd-subnodes-grid">
        ${card.subnodes.map((sn, i) => `<div class="dd-sub-chip"><div class="dd-sub-chip-title"><span class="dd-sub-num">${toAr(i + 1)}</span>${escapeHtml(sn.title)}</div>${sn.note ? `<div class="dd-sub-chip-note">${renderRichText(sn.note, curNodeId)}</div>` : ''}</div>`).join('')}
      </div>` : '';

    const videos = (card.attachments || []).filter(a => a.type === 'video');
    const docs = (card.attachments || []).filter(a => a.type !== 'video');

    const videosHtml = videos.length ? `<div class="dd-section-label">العروض المرئية (${toAr(videos.length)})</div><div class="dd-video-grid">${videos.map(v => {
      const r = resolveAssetPath(v.path);
      return `<div class="video-card"><video controls preload="metadata" playsinline src="${r}"></video><div class="video-card-cap"><span>${escapeHtml(v.label)}</span><a href="${r}" target="_blank" rel="noopener">فتح ↗</a></div></div>`;
    }).join('')}</div>` : '';

    const docsQuickTopHtml = (bgNode && bgNode.zone === 'reference' && docs.length)
      ? `<div class="dd-attachments-row" style="margin:0 0 16px;">${docs.map(d => {
          const r = resolveAssetPath(d.path);
          const dlAttr = d.downloadName ? escapeHtml(d.downloadName) : '';
          return `<div class="dd-att-card-dual"><a class="dd-att-pill" href="${r}" target="_blank" rel="noopener"><span class="dd-att-type">${attachmentTypeLabel(d.type)}</span><span>${escapeHtml(d.label)}</span><span class="dd-att-arrow">استعراض ↗</span></a><a class="dd-att-dl-btn" href="${r}" download="${dlAttr}">تحميل مباشر ⬇</a></div>`;
        }).join('')}</div>`
      : '';
    const docsHtml = (docs.length && !(bgNode && bgNode.zone === 'reference')) ? `<div class="dd-section-label">ملفات المحاضر والوثائق الكاملة القابلة للتحميل (${toAr(docs.length)})</div><div class="dd-attachments-row">${docs.map(d => {
      const r = resolveAssetPath(d.path);
      const dlAttr = d.downloadName ? escapeHtml(d.downloadName) : '';
      return `<div class="dd-att-card-dual"><a class="dd-att-pill" href="${r}" target="_blank" rel="noopener"><span class="dd-att-type">${attachmentTypeLabel(d.type)}</span><span>${escapeHtml(d.label)}</span><span class="dd-att-arrow">استعراض ↗</span></a><a class="dd-att-dl-btn" href="${r}" download="${dlAttr}">تحميل مباشر ⬇</a></div>`;
    }).join('')}</div>` : '';

    const connsHtml = (!card.isOnboarding && card.nodeId) ? buildCardConnectionsSectionHtml(card.nodeId) : '';
    const chipsHtml = (card.chips || []).slice(0, 4).map(c => `<span class="dd-glass-chip">${escapeHtml(c)}</span>`).join('');

    ddCardBodyEl.innerHTML = `
      <div class="dd-card-scroll" id="dd-card-scroll">
        ${zoneBannerHtml}
        <div class="dd-kicker">${escapeHtml(card.kicker)}</div>
        <h2 class="dd-title">${escapeHtml(card.title)}</h2>
        <div class="dd-meta-row"><span>بطاقة ${toAr(activeDeck.index + 1)} من ${toAr(total)}</span><span class="dd-meta-sep"></span><span>وقت القراءة: ${toAr(readingMinutes(card))} د</span></div>
        ${familyNavHtml}
        ${docsQuickTopHtml}
        ${leadHtml}
        ${sectionsHtml}
        ${bodyHtml}
        ${axiomHtml}
        ${subsHtml}${videosHtml}${docsHtml}${connsHtml}
      </div>
      <div class="dd-cover-col">
        <div class="dd-cover">
          ${coverImgTag({ id: card.coverSeed, cover: card.cover, title: card.title }, '', card.title)}
          <span class="dd-cover-index">${toAr(String(activeDeck.index + 1).padStart(2, '0'))}</span>
          <div class="dd-cover-chips">${chipsHtml}</div>
        </div>
      </div>`;

    bindInlineBacklinks(ddCardBodyEl, 'deep-dive');
    bindDeckWheel();

    if (direction && ddPrimaryCardEl) {
      ddPrimaryCardEl.classList.remove('step-forward', 'step-back');
      void ddPrimaryCardEl.offsetWidth;
      ddPrimaryCardEl.classList.add(direction > 0 ? 'step-forward' : 'step-back');
    }

    // إظهار شريط نقاط رشيق دون تزاحم عندما تكون الرزمة كبيرة
    if (total <= 14) {
      ddDotsEl.innerHTML = activeDeck.cards.map((_, i) => `<button class="dd-dot${i === activeDeck.index ? ' active' : ''}${i < activeDeck.index ? ' done' : ''}" data-dd-idx="${i}" type="button" aria-label="بطاقة ${toAr(i + 1)}"></button>`).join('');
      ddDotsEl.querySelectorAll('[data-dd-idx]').forEach(dot => dot.addEventListener('click', () => goToDeckIndex(parseInt(dot.getAttribute('data-dd-idx'), 10))));
    } else {
      const winStart = Math.max(0, Math.min(total - 9, activeDeck.index - 4));
      const winEnd = Math.min(total, winStart + 9);
      const dotsSlice = [];
      for (let i = winStart; i < winEnd; i++) {
        dotsSlice.push(`<button class="dd-dot${i === activeDeck.index ? ' active' : ''}${i < activeDeck.index ? ' done' : ''}" data-dd-idx="${i}" type="button" title="${escapeHtml(activeDeck.cards[i].shortTitle || activeDeck.cards[i].title)}"></button>`);
      }
      ddDotsEl.innerHTML = dotsSlice.join('');
      ddDotsEl.querySelectorAll('[data-dd-idx]').forEach(dot => dot.addEventListener('click', () => goToDeckIndex(parseInt(dot.getAttribute('data-dd-idx'), 10))));
    }

    ddPrevBtnEl.disabled = activeDeck.index <= 0;
    if (activeDeck.index < total - 1) {
      const nxt = activeDeck.cards[activeDeck.index + 1];
      const nxtShort = (nxt.shortTitle || nxt.title || '').trim();
      const trimmedNext = nxtShort.length > 22 ? nxtShort.slice(0, 20) + '…' : nxtShort;
      ddNextBtnEl.textContent = `التالية: ${trimmedNext} ⟵`;
      ddNextBtnEl.onclick = () => stepDeck(1);
    } else {
      ddNextBtnEl.textContent = activeDeck.isOnboarding ? 'ابدأ التجول في الفضاء ✓' : 'إنهاء القراءة والعودة للفضاء ✓';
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
    ddHistory = [];
    closeMediaLightbox();
    if (deepDiveOverlayEl) deepDiveOverlayEl.classList.remove('open');
    if (workspaceEl) workspaceEl.classList.remove('deep-dive-open');
    if (wasOnboarding) {
      clearSelection();
      fitCamera(false);
    } else if (selectedNodeId) {
      const sel = nodeById(selectedNodeId);
      if (sel) renderFocusInspector(sel);
      updateHintText();
    }
  }

  // ==========================================================================
  // 10. SIDE GLASS DRAWER — وضع القراءة بالروابط وسط الكلام + وضع التحرير الكامل
  // ==========================================================================
  function openSideDrawerForNode(nodeId, opts) {
    const o = opts || {};
    const node = nodeById(nodeId);
    if (!node) return;
    if (!o.keepHistory) drawerHistory = [];
    closeDeepDive();
    selectedNodeId = node.id;
    sideDrawerOpen = true;
    highlightedSubId = null;
    bloomAnim = o.instant ? 1 : 0.06;
    rebuildSubnodeDomElements();
    syncNodeVisualClasses();
    renderDetailDrawer();
    drawerEl.classList.add('open');
    workspaceEl.classList.add('drawer-open');
    cam.targetOffsetX = W > 960 ? 195 : 0;
    flyTo(node, Math.max(cam.targetZoom, rankMetaOf(node).focusZoom || 0.94));
    if (o.instant) {
      cam.x = cam.targetX; cam.y = cam.targetY; cam.zoom = cam.targetZoom; cam.offsetX = cam.targetOffsetX;
    }
  }

  function closeDrawerOnly() {
    sideDrawerOpen = false;
    if (drawerEl) drawerEl.classList.remove('open');
    if (workspaceEl) workspaceEl.classList.remove('drawer-open');
  }

  function closeDrawer() {
    closeDrawerOnly();
    if (selectedNodeId) {
      const sel = nodeById(selectedNodeId);
      if (sel) {
        cam.targetOffsetX = W > 1040 ? -155 : 0;
        renderFocusInspector(sel);
      }
    }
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
      return `<div class="att-row-dual"><a class="attachment-row" href="${r}" target="_blank" rel="noopener"><div class="att-meta"><span class="att-type-tag">${attachmentTypeLabel(att.type)}</span><span class="att-label">${escapeHtml(att.label)}</span></div><span class="att-arrow">↗</span></a><a class="att-dl-mini" href="${r}" download="${escapeHtml(att.downloadName || '')}" title="تحميل الملف مباشرة">تحميل ⬇</a></div>`;
    }).join('');
  }

  function connectionsHtml(node, editable) {
    const rows = [];
    const seen = new Set([node.id]);

    links.filter(lk => linkTouchesNode(lk, node.id)).forEach(lk => {
      const cat = getCategory(lk.cat);
      const peer = nodeById(peerNodeIdFor(lk, node.id));
      if (!peer) return;
      seen.add(peer.id);
      const isOut = parentIdOf(lk.from) === node.id;
      const dirTxt = isOut ? `→ ${cat.outVerb || cat.shortLabel}` : `← ${cat.inVerb || cat.shortLabel}`;
      const sideTxt = spatialSideLabel(node, peer);
      rows.push(`
        <div class="conn-card" data-jump-node="${escapeHtml(peer.id)}">
          <span class="conn-dot" style="background:${cat.color};"></span>
          <div class="conn-text">
            <div class="conn-peer-title">${escapeHtml(displayTitle(peer))}</div>
            <div class="conn-note">${escapeHtml(dirTxt + ' • ' + sideTxt)}${lk.note ? ' — ' + escapeHtml(lk.note) : ''}</div>
          </div>
          ${editable ? `<button class="conn-del-btn" data-del-link="${escapeHtml(lk.id)}" type="button" title="فك الرابطة">✕</button>` : '<span class="conn-arrow">⟵</span>'}
        </div>`);
    });

    if (!editable) {
      findIncomingProseBacklinks(node.id).forEach(refNode => {
        if (seen.has(refNode.id)) return;
        seen.add(refNode.id);
        rows.push(`
          <div class="conn-card" data-jump-node="${escapeHtml(refNode.id)}">
            <span class="conn-dot" style="background:#0369a1;"></span>
            <div class="conn-text">
              <div class="conn-peer-title">${escapeHtml(displayTitle(refNode))}</div>
              <div class="conn-note">↺ تشير إليها وسط النص • ${escapeHtml(rankMetaOf(refNode).short)}</div>
            </div>
            <span class="conn-arrow">⟵</span>
          </div>`);
      });
    }

    if (!rows.length) {
      return `<div class="drawer-empty">لا توجد روابط بعد${editable ? ' — استخدم زر «ربط بعقدة» بالأعلى' : ''}.</div>`;
    }
    return rows.join('');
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
    const summaryParas = (node.sections && node.sections.length)
      ? `${node.lead ? `<p class="drawer-summary-text" style="font-weight:600;color:#0f172a;">${renderRichText(node.lead, node.id)}</p>` : ''}${node.sections.map((sec, idx) => `<div style="margin-top:11px;"><div style="font-size:12.8px;font-weight:800;color:#0f172a;margin-bottom:3px;">${toAr(idx + 1)}. ${escapeHtml(sec.heading || '')}</div><p class="drawer-summary-text" style="margin:0;">${renderRichText(sec.text || '', node.id)}</p></div>`).join('')}`
      : String(node.summary || '')
          .split(/\n+/)
          .map(s => s.trim())
          .filter(Boolean)
          .map(p => `<p class="drawer-summary-text">${renderRichText(p, node.id)}</p>`)
          .join('');

    const backBtn = drawerHistory.length
      ? `<button id="drawer-btn-back" class="drawer-mini-btn" type="button">↩ رجوع</button>`
      : '';

    drawerEl.innerHTML = `
      <div class="drawer-topbar">
        <span class="drawer-kind-badge">${escapeHtml(rankMetaOf(node).short + ' • ' + statusLabelAr(statusOf(node)))}</span>
        <div class="drawer-top-actions">
          ${backBtn}
          <button id="drawer-btn-center-expand" class="drawer-center-expand-btn" type="button">بطاقة كاملة ⤢</button>
          <button id="drawer-btn-close" class="drawer-close-btn" type="button" title="إغلاق اللوح والعودة لبوصلة الارتباط">✕</button>
        </div>
      </div>
      <div class="drawer-scroll">
        <div class="drawer-hero">
          ${coverImgTag(node, '', node.title)}
          ${node.tag ? `<span class="dd-glass-chip drawer-hero-chip">${escapeHtml(node.tag)}</span>` : ''}
        </div>
        <div>
          <h2 class="drawer-node-title">${escapeHtml(node.title)}</h2>
          ${summaryParas}
          ${node.axiom ? `<div class="drawer-axiom-callout">${renderRichText(node.axiom, node.id)}</div>` : ''}
        </div>
        ${subs.length ? `<div class="drawer-section"><div class="drawer-sec-head"><span class="drawer-sec-title">التفريعات</span><span class="drawer-sec-count">${toAr(subs.length)}</span></div><div class="subnodes-stack">${subs.map((sn, i) => `<div class="subnode-card" data-drawer-sub="${escapeHtml(sn.id)}"><div class="subnode-card-head"><span class="subnode-card-title">${escapeHtml(sn.title)}</span><span class="subnode-card-num">${toAr(String(i + 1).padStart(2, '0'))}</span></div>${sn.note ? `<div class="subnode-card-note">${renderRichText(sn.note, node.id)}</div>` : ''}</div>`).join('')}</div></div>` : ''}
        ${atts.length ? `<div class="drawer-section"><div class="drawer-sec-head"><span class="drawer-sec-title">المرفقات والعروض</span><span class="drawer-sec-count">${toAr(atts.length)}</span></div><div class="media-stack">${attachmentsReadHtml(atts)}</div></div>` : ''}
        <div class="drawer-section"><div class="drawer-sec-head"><span class="drawer-sec-title">الشبكة المرتبطة والروابط الخلفية</span><span class="drawer-sec-count">اضغط للانتقال</span></div><div class="connections-stack">${connectionsHtml(node, false)}</div></div>
      </div>`;

    drawerEl.querySelector('#drawer-btn-close').addEventListener('click', closeDrawer);
    drawerEl.querySelector('#drawer-btn-center-expand').addEventListener('click', () => {
      ddHistory = [];
      openDeepDiveForNode(node.id);
    });
    const backEl = drawerEl.querySelector('#drawer-btn-back');
    if (backEl) {
      backEl.addEventListener('click', () => {
        const prevId = drawerHistory.pop();
        if (prevId) openSideDrawerForNode(prevId, { keepHistory: true });
      });
    }
    bindInlineBacklinks(drawerEl, 'drawer');
    bindCommonDrawerEvents(node, true);
  }

  function renderDrawerEdit(node) {
    const atts = node.attachments || [];
    const subs = node.subnodes || [];
    const isCentral = node.tier === 'central-crystal';
    const curRank = rankOf(node);
    const curStatus = statusOf(node);
    const parentChoices = nodes
      .filter(other => other.id !== node.id)
      .sort((a, b) => rankOf(a) - rankOf(b));

    drawerEl.innerHTML = `
      <div class="drawer-topbar">
        <span class="drawer-kind-badge edit-badge">وضع التحرير <span id="drawer-save-indicator" class="save-indicator">حُفظ تلقائياً ✓</span></span>
        <div class="drawer-top-actions">
          <button id="drawer-btn-center-expand" class="drawer-mini-btn" type="button" title="معاينة البطاقة بروابطها النصية">معاينة ⤢</button>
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
          <label class="ed-label" for="ed-title">العنوان الكامل للبطاقة</label>
          <input id="ed-title" class="ed-title" type="text" value="${escapeHtml(node.title)}" />
          <div class="ed-row-2">
            <div>
              <label class="ed-label" for="ed-short">الاسم المختصر على الخريطة</label>
              <input id="ed-short" class="ed-input" type="text" value="${escapeHtml(node.short || '')}" placeholder="٢–٤ كلمات" />
            </div>
            <div>
              <label class="ed-label" for="ed-tag">وسم قصير</label>
              <input id="ed-tag" class="ed-input" type="text" value="${escapeHtml(node.tag || '')}" placeholder="مثال: رتبة ٣ • وثيقة" />
            </div>
          </div>
          <label class="ed-label" for="ed-kind">التصنيف الوصفي</label>
          <input id="ed-kind" class="ed-input" type="text" value="${escapeHtml(node.kind || '')}" />
        </div>

        ${!isCentral ? `
        <div class="ed-group">
          <span class="ed-label">الرتبة الدلالية (١–٥) وحالة البناء</span>
          <div class="nn-rank-grid" id="ed-rank-seg">
            ${[2, 3, 4, 5].map(r => `<button type="button" class="${curRank === r ? 'active' : ''}" data-ed-rank="${r}"><strong>رتبة ${toAr(r)}</strong><small>${r === 2 ? 'محور عام' : (r === 3 ? 'مرتكز' : (r === 4 ? 'تفصيل' : 'ذري/شاغر'))}</small></button>`).join('')}
          </div>
          <div class="ed-row-2" style="margin-top:6px;">
            <div>
              <label class="ed-label" for="ed-status">حالة البناء</label>
              <select id="ed-status" class="ed-input">
                <option value="built" ${curStatus === 'built' ? 'selected' : ''}>مبنية ومعتمدة</option>
                <option value="draft" ${curStatus === 'draft' ? 'selected' : ''}>مسودة قيد الإنضاج</option>
                <option value="planned" ${curStatus === 'planned' ? 'selected' : ''}>وعاء قيد البناء ◌</option>
              </select>
            </div>
            <div>
              <label class="ed-label" for="ed-parent">العقدة الأم</label>
              <select id="ed-parent" class="ed-input">
                <option value="">— مستقلة —</option>
                ${parentChoices.map(p => `<option value="${escapeHtml(p.id)}" ${node.parentId === p.id ? 'selected' : ''}>${escapeHtml(displayTitle(p))} (ر${toAr(rankOf(p))})</option>`).join('')}
              </select>
            </div>
          </div>
        </div>` : ''}

        <div class="ed-group">
          <div class="ed-insert-link-bar">
            <label class="ed-label" for="ed-summary" style="margin:0;">النص الأساسي <span class="ed-hint">كل سطر فقرة</span></label>
            <button id="ed-insert-backlink" class="drawer-mini-btn" type="button" title="إدراج رابط لعقدة أخرى وسط الكلام">+ رابط لعقدة وسط النص</button>
          </div>
          <textarea id="ed-summary" class="ed-textarea" rows="5">${escapeHtml(node.summary || '')}</textarea>
          <label class="ed-label" for="ed-axiom">الضابط أو القاعدة الحاكمة (اختياري)</label>
          <textarea id="ed-axiom" class="ed-textarea compact" rows="2">${escapeHtml(node.axiom || '')}</textarea>
        </div>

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
            <input id="ed-att-path" class="ed-input" type="text" placeholder="أو الصق رابطاً أو مساراً نسبياً لملف…" />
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
    bindCommonDrawerEvents(node, false);
  }

  function bindCommonDrawerEvents(node, openInDrawerOnJump) {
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
        if (!target) return;
        if (openInDrawerOnJump) {
          drawerHistory.push(node.id);
          openSideDrawerForNode(target.id, { keepHistory: true });
        } else {
          focusNodeAndConnections(target.id, false);
        }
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
        node.attachments.push({ type, label, path: '../../Inputs/Our Main Concepts/' + file.name });
        linkedExternally++;
      }
    }
    saveState();
    buildNodeDomElements();
    syncNodeVisualClasses();
    renderDetailDrawer();
    showToast(linkedExternally
      ? `أُضيفت المرفقات — تأكد من وجود ${toAr(linkedExternally)} ملف داخل مجلد المفاهيم الرئيسية`
      : 'أُضيفت المرفقات وحُفظت', { duration: linkedExternally ? 5000 : 2600 });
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

    const insertBtn = $('#ed-insert-backlink');
    if (insertBtn) {
      insertBtn.addEventListener('click', () => {
        const ta = $('#ed-summary');
        const selStart = ta ? ta.selectionStart : 0;
        const selEnd = ta ? ta.selectionEnd : 0;
        openSearchPalette({
          mode: 'pick',
          excludeId: node.id,
          title: 'اختر العقدة لإدراج رابطها وسط النص',
          onPick: targetId => {
            const target = nodeById(targetId);
            if (!target || !ta) return;
            const snippet = `[[${target.id}|${displayTitle(target)}]]`;
            const val = ta.value;
            ta.value = val.slice(0, selStart) + snippet + val.slice(selEnd);
            node.summary = ta.value;
            saveState();
            ta.focus();
            const caret = selStart + snippet.length;
            ta.setSelectionRange(caret, caret);
          }
        });
      });
    }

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
    bindText('#ed-kind', 'kind');
    bindText('#ed-summary', 'summary');
    bindText('#ed-axiom', 'axiom');

    drawerEl.querySelectorAll('.ed-textarea').forEach(ta => {
      const grow = () => { ta.style.height = 'auto'; ta.style.height = Math.min(380, ta.scrollHeight + 2) + 'px'; };
      ta.addEventListener('input', grow);
      requestAnimationFrame(grow);
    });

    const rankSeg = $('#ed-rank-seg');
    if (rankSeg) {
      rankSeg.querySelectorAll('[data-ed-rank]').forEach(btn => btn.addEventListener('click', () => {
        const r = parseInt(btn.getAttribute('data-ed-rank'), 10);
        node.rank = r;
        if (node.tier !== 'pathway-hub') {
          node.tier = tierForRank(r);
          node.weight = r === 2 ? 1.24 : (r === 3 ? 1.16 : (r === 4 ? 1.04 : 0.88));
        }
        saveState();
        buildNodeDomElements();
        syncNodeVisualClasses();
        renderDetailDrawer();
      }));
    }

    const statusSel = $('#ed-status');
    if (statusSel) {
      statusSel.addEventListener('change', () => {
        node.status = statusSel.value;
        saveState();
        buildNodeDomElements();
        syncNodeVisualClasses();
        renderDetailDrawer();
      });
    }

    const parentSel = $('#ed-parent');
    if (parentSel) {
      parentSel.addEventListener('change', () => {
        node.parentId = parentSel.value || undefined;
        saveState();
        syncNodeVisualClasses();
      });
    }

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
    closeDrawerOnly();
    clearSelection();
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
  // 11. LINKING (سحب مباشر أو اختيار من البحث) + نافذة التصنيف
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
      if (n.id === excludeId || !visibleNodeIds.has(n.id)) return;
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
    else if (selectedNodeId) {
      const sel = nodeById(selectedNodeId);
      if (sel) renderFocusInspector(sel);
    }
    showToast('تم إنشاء الرابطة العصبية وتحديد اتجاهها');
  }

  // ==========================================================================
  // 12. SEARCH PALETTE (بحث فوري في كل الرتب ١–٥ والأوعية قيد البناء)
  // ==========================================================================
  let searchState = { mode: 'go', onPick: null, excludeId: null, results: [], active: 0 };

  function openSearchPalette(opts) {
    const o = opts || {};
    searchState = { mode: o.mode || 'go', onPick: o.onPick || null, excludeId: o.excludeId || null, results: [], active: 0 };
    hideHoverCard();
    closePathwaysDropdown();
    searchBackdropEl.classList.add('open');
    const titleEl = document.getElementById('sp-mode-title');
    if (titleEl) titleEl.textContent = o.title || 'ابحث في العصب الناظم (كافة الرتب والأوعية قيد البناء)';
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
      let score = 0;
      if (!nq) score = (6 - rankOf(n)) * 15;
      else {
        const t = normalizeAr(n.title + ' ' + (n.short || ''));
        const k = normalizeAr((n.kind || '') + ' ' + (n.tag || '') + ' ' + statusLabelAr(statusOf(n)));
        const s = normalizeAr(stripInlineMarkup(n.summary || ''));
        if (t.startsWith(nq)) score += 120;
        else if (t.includes(nq)) score += 90;
        if (k.includes(nq)) score += 35;
        if (s.includes(nq)) score += 20;
        (n.subnodes || []).forEach(sn => { if (normalizeAr(sn.title).includes(nq)) score += 25; });
        if (!score) return;
        score += (6 - rankOf(n)) * 3;
      }
      res.push({ type: 'node', id: n.id, score, node: n });
    });
    if (searchState.mode === 'go') {
      pathways.forEach(pw => {
        const t = normalizeAr(pw.title + ' ' + (pw.subtitle || ''));
        if (nq && !t.includes(nq)) return;
        res.push({ type: 'pathway', id: pw.id, score: nq ? 80 : 52, pw });
      });
    }
    res.sort((a, b) => b.score - a.score);
    searchState.results = res.slice(0, 10);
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
      return `<button class="sp-result${i === searchState.active ? ' active' : ''}" data-idx="${i}" type="button"><span class="sp-ico tier-dot-${tierOf(n)}"></span><span class="sp-text"><span class="sp-title">${escapeHtml(n.title)}</span><span class="sp-sub">${escapeHtml(rankMetaOf(n).short + ' • ' + statusLabelAr(statusOf(n)))}</span></span><span class="sp-kbd">↵</span></button>`;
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
    focusNodeAndConnections(r.node.id, false);
  }

  // ==========================================================================
  // 13. NEW NODE MODAL (بنظام الرتب الخمس وحالة البناء والربط الأبوي)
  // ==========================================================================
  let newNodeDraft = { rank: 3, status: 'built', cover: null, at: null };

  function findFreeSpotNear(cx, cy, baseDist) {
    let best = { x: cx + baseDist, y: cy }, bestScore = -1;
    for (let k = 0; k < 24; k++) {
      const ang = (k / 24) * Math.PI * 2;
      [baseDist, baseDist * 1.45].forEach(dist => {
        const x = cx + Math.cos(ang) * dist;
        const y = cy + Math.sin(ang) * dist * 0.82;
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
    const selNode = selectedNodeId ? nodeById(selectedNodeId) : null;
    const defaultParentId = o.parentId || (selNode ? selNode.id : HEART_ID);
    const parentObj = defaultParentId ? nodeById(defaultParentId) : null;
    const suggestedRank = parentObj ? clamp(rankOf(parentObj) + 1, 2, 5) : 3;

    newNodeDraft = { rank: suggestedRank, status: 'built', cover: null, at: o.at || null };
    document.getElementById('nn-title-input').value = '';
    document.getElementById('nn-short-input').value = '';
    document.getElementById('nn-kind-input').value = '';
    document.getElementById('nn-summary-input').value = '';

    const prev = document.getElementById('nn-cover-preview');
    prev.innerHTML = '<span>صورة الغلاف (اختياري)</span>';
    prev.classList.remove('has-img');

    document.querySelectorAll('#nn-rank-seg [data-rank]').forEach(b => {
      b.classList.toggle('active', parseInt(b.getAttribute('data-rank'), 10) === newNodeDraft.rank);
    });
    document.querySelectorAll('#nn-status-seg [data-status]').forEach(b => {
      b.classList.toggle('active', b.getAttribute('data-status') === 'built');
    });

    const parentSel = document.getElementById('nn-parent-select');
    const sorted = nodes.slice().sort((a, b) => rankOf(a) - rankOf(b));
    parentSel.innerHTML = `<option value="">— عقدة مستقلة بدون أب مباشر —</option>` + sorted.map(n => `<option value="${escapeHtml(n.id)}">${escapeHtml(displayTitle(n))} (رتبة ${toAr(rankOf(n))})</option>`).join('');
    parentSel.value = defaultParentId || '';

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
    const rk = newNodeDraft.rank;
    const st = newNodeDraft.status;
    const tier = tierForRank(rk);
    const parentId = document.getElementById('nn-parent-select').value;
    const parent = parentId ? nodeById(parentId) : null;

    let pos;
    if (newNodeDraft.at) pos = { x: Math.round(newNodeDraft.at.x), y: Math.round(newNodeDraft.at.y) };
    else if (parent) pos = findFreeSpotNear(parent.x, parent.y, parent.tier === 'central-crystal' ? 235 : 170);
    else pos = findFreeSpotNear(cam.targetX, cam.targetY, 150);

    const n = {
      id: (st === 'planned' ? 'pl-' : 'n-') + Date.now(),
      rank: rk,
      status: st,
      parentId: parent ? parent.id : undefined,
      tier,
      title,
      short: document.getElementById('nn-short-input').value.trim() || undefined,
      tag: `رتبة ${toAr(rk)}${st === 'planned' ? ' • قيد البناء ◌' : ''}`,
      kind: document.getElementById('nn-kind-input').value.trim() || statusLabelAr(st),
      x: pos.x,
      y: pos.y,
      weight: rk === 2 ? 1.24 : (rk === 3 ? 1.16 : (rk === 4 ? 1.04 : 0.88)),
      summary: document.getElementById('nn-summary-input').value.trim(),
      attachments: [],
      subnodes: []
    };
    if (newNodeDraft.cover) n.cover = newNodeDraft.cover;
    nodes.push(n);

    if (parent) {
      const catVal = document.getElementById('nn-cat-select').value;
      links.push({
        id: 'lk-' + Date.now(),
        from: parent.id,
        to: n.id,
        cat: catVal,
        note: st === 'planned' ? 'وعاء محجوز لاستكمال هذه الخطوة لاحقاً' : getCategory(catVal).label
      });
    }

    bornAt.set(n.id, performance.now() / 1000);
    saveState();
    buildNodeDomElements();
    closeNewNodeModal();
    focusNodeAndConnections(n.id, false);
    showToast('غُرست العقدة الجديدة في مكانها من الهيكل — اضغط «تحرير اللوح» لإضافة المرفقات والتفريعات');
  }

  // ==========================================================================
  // 14. GROUP SELECTION, BRANCH DRAGGING, ALIGNMENT & TIDY LAYOUT
  // ==========================================================================
  function collectDescendants(rootId) {
    const out = [];
    const visited = new Set([rootId]);
    const queue = [rootId];
    while (queue.length) {
      const pid = queue.shift();
      nodes.forEach(n => {
        if (n.parentId === pid && !visited.has(n.id)) {
          visited.add(n.id);
          out.push(n);
          queue.push(n.id);
        }
      });
    }
    return out;
  }

  function computeDragGroup(anchorNode, altBypassBranch) {
    if (!editMode) return [anchorNode];
    if (multiSelectedIds.has(anchorNode.id) && multiSelectedIds.size > 1) {
      return Array.from(multiSelectedIds).map(nodeById).filter(Boolean);
    }
    if (moveWithBranches && !altBypassBranch) {
      return [anchorNode].concat(collectDescendants(anchorNode.id));
    }
    return [anchorNode];
  }

  function syncMultiSelectUI() {
    nodes.forEach(n => {
      const el = nodeEls.get(n.id);
      if (el) el.classList.toggle('multi-selected', multiSelectedIds.has(n.id));
    });
    const bar = document.getElementById('multi-select-bar');
    const countEl = document.getElementById('msb-count');
    if (bar) {
      const active = editMode && multiSelectedIds.size >= 2;
      bar.classList.toggle('active', active);
      if (active && countEl) {
        countEl.textContent = `${toAr(multiSelectedIds.size)} عُقد محددة معاً — اسحب أياً منها لتحريك الجماعة دفعة واحدة`;
      }
    }
  }

  function toggleNodeMultiSelect(nodeId) {
    if (multiSelectedIds.has(nodeId)) multiSelectedIds.delete(nodeId);
    else multiSelectedIds.add(nodeId);
    syncMultiSelectUI();
  }

  function clearMultiSelect() {
    multiSelectedIds.clear();
    syncMultiSelectUI();
  }

  function alignMultiSelected(axis) {
    const list = Array.from(multiSelectedIds).map(nodeById).filter(Boolean);
    if (list.length < 2) return;
    const snap = list.map(n => ({ id: n.id, x: n.x, y: n.y }));
    if (axis === 'h') {
      const avgY = Math.round((list.reduce((s, n) => s + n.y, 0) / list.length) / 5) * 5;
      list.forEach(n => { n.y = avgY; });
    } else {
      const avgX = Math.round((list.reduce((s, n) => s + n.x, 0) / list.length) / 5) * 5;
      list.forEach(n => { n.x = avgX; });
    }
    saveState();
    showToast(axis === 'h' ? 'تمت المحاذاة الأفقية للمجموعة' : 'تمت المحاذاة الرأسية للمجموعة', {
      actionLabel: 'تراجع',
      onAction: () => {
        snap.forEach(s => { const n = nodeById(s.id); if (n) { n.x = s.x; n.y = s.y; } });
        saveState();
      }
    });
  }

  function distributeMultiSelected() {
    const list = Array.from(multiSelectedIds).map(nodeById).filter(Boolean);
    if (list.length < 3) {
      showToast('اختر ٣ عُقد فأكثر لتوزيع المسافات بينها بالتساوي');
      return;
    }
    const snap = list.map(n => ({ id: n.id, x: n.x, y: n.y }));
    const minX = Math.min(...list.map(n => n.x)), maxX = Math.max(...list.map(n => n.x));
    const minY = Math.min(...list.map(n => n.y)), maxY = Math.max(...list.map(n => n.y));
    if ((maxX - minX) >= (maxY - minY)) {
      list.sort((a, b) => a.x - b.x);
      const step = (maxX - minX) / (list.length - 1);
      list.forEach((n, i) => { n.x = Math.round((minX + step * i) / 5) * 5; });
    } else {
      list.sort((a, b) => a.y - b.y);
      const step = (maxY - minY) / (list.length - 1);
      list.forEach((n, i) => { n.y = Math.round((minY + step * i) / 5) * 5; });
    }
    saveState();
    showToast('تم توزيع المسافات بين العقد المحددة بالتساوي', {
      actionLabel: 'تراجع',
      onAction: () => {
        snap.forEach(s => { const n = nodeById(s.id); if (n) { n.x = s.x; n.y = s.y; } });
        saveState();
      }
    });
  }

  function applyTidyLayout() {
    const snap = nodes.map(n => ({ id: n.id, x: n.x, y: n.y }));
    const coords = DATA.structuredCoords || {};
    const customChildrenByParent = new Map();

    nodes.forEach(n => {
      if (coords[n.id]) {
        n.x = coords[n.id][0];
        n.y = coords[n.id][1];
      } else if (n.parentId) {
        if (!customChildrenByParent.has(n.parentId)) customChildrenByParent.set(n.parentId, []);
        customChildrenByParent.get(n.parentId).push(n);
      }
    });

    customChildrenByParent.forEach((children, pid) => {
      const p = nodeById(pid);
      if (!p) return;
      children.forEach((ch, idx) => {
        const offset = (idx - (children.length - 1) / 2) * 140;
        ch.x = Math.round((p.x + offset) / 5) * 5;
        ch.y = Math.round((p.y + (p.y >= 0 ? 175 : -175)) / 5) * 5;
      });
    });

    saveState();
    clearSelection();
    fitCamera(false);
    showToast('تم ترتيب مواضع كافة العقد هندسياً بشكل مريح بصرياً', {
      actionLabel: 'تراجع',
      duration: 5500,
      onAction: () => {
        snap.forEach(s => { const n = nodeById(s.id); if (n) { n.x = s.x; n.y = s.y; } });
        saveState();
      }
    });
  }

  function toggleBoxSelectMode(force) {
    boxSelectMode = typeof force === 'boolean' ? force : !boxSelectMode;
    if (boxSelectMode && linkModeActive) toggleLinkMode(false);
    const btn = document.getElementById('dock-btn-box-select');
    if (btn) btn.classList.toggle('active', boxSelectMode);
    if (canvasEl) canvasEl.classList.toggle('box-select-cursor', boxSelectMode);
    updateHintText();
  }

  function toggleMoveWithBranches(force) {
    moveWithBranches = typeof force === 'boolean' ? force : !moveWithBranches;
    saveUi({ moveWithBranches });
    const btn = document.getElementById('dock-btn-move-branch');
    if (btn) btn.classList.toggle('active', moveWithBranches);
    showToast(moveWithBranches
      ? 'تحريك مع الفروع مفعّل: سحب أي عقدة أم يحرك فروعها التابعة معها'
      : 'وضع التحريك المنفرد: كل عقدة تتحرك وحدها دون فروعها');
  }

  function setShowPlannedAll(on) {
    showPlannedAll = Boolean(on);
    const btn = document.getElementById('dock-btn-planned');
    if (btn) btn.classList.toggle('active', showPlannedAll);
    if (!selectedNodeId) fitCamera(false);
    updateHintText();
  }

  function setShowAllRanks(on) {
    showAllRanks = Boolean(on);
    const btn = document.getElementById('dock-btn-all-ranks');
    if (btn) btn.classList.toggle('active', showAllRanks);
    if (!selectedNodeId) fitCamera(false);
    updateHintText();
  }

  function setEditMode(on) {
    editMode = Boolean(on);
    saveUi({ editMode });
    document.body.classList.toggle('edit-mode', editMode);
    const btn = document.getElementById('dock-btn-edit');
    if (btn) {
      btn.classList.toggle('active', editMode);
      btn.textContent = editMode ? 'إنهاء التحرير ✓' : 'وضع التحرير ✎';
    }
    const mbBtn = document.getElementById('dock-btn-move-branch');
    if (mbBtn) mbBtn.classList.toggle('active', moveWithBranches);
    if (!editMode) {
      if (linkModeActive) toggleLinkMode(false);
      if (boxSelectMode) toggleBoxSelectMode(false);
      clearMultiSelect();
    } else {
      syncMultiSelectUI();
    }
    if (sideDrawerOpen) renderDetailDrawer();
    else if (selectedNodeId) {
      const sel = nodeById(selectedNodeId);
      if (sel) renderFocusInspector(sel);
    }
    if (deepDiveOpen) renderActiveDeckCard(0);
    updateHintText();
  }

  function toggleLinkMode(force) {
    linkModeActive = typeof force === 'boolean' ? force : !linkModeActive;
    if (linkModeActive && boxSelectMode) toggleBoxSelectMode(false);
    const b = document.getElementById('dock-btn-link-mode');
    if (b) b.classList.toggle('active', linkModeActive);
    workspaceEl.classList.toggle('link-mode', linkModeActive);
    canvasEl.classList.toggle('linking-cursor', linkModeActive);
    updateHintText();
  }

  function exportBackup() {
    const blob = new Blob([JSON.stringify({ version: 'spine-07', exportedAt: new Date().toISOString(), nodes, links, pathways }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `strategic-spine-v07-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 400);
    showToast('تم تنزيل نسخة احتياطية كاملة من الشبكة (نسخة ٠.٧)');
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
        showToast('تم استيراد النسخة الاحتياطية بنجاح', {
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
    if (!window.confirm('سيتم استعادة البنية الأصلية الكاملة للنسخة السابعة النظيفة (٠.٧). هل تريد المتابعة؟ (يمكنك التراجع فوراً)')) return;
    const snapshot = { nodes: clone(nodes), links: clone(links), pathways: clone(pathways) };
    nodes = clone(DATA.initialNodes);
    links = clone(DATA.initialLinks);
    pathways = clone(DATA.initialPathways);
    clearSelection();
    saveState();
    buildNodeDomElements();
    syncNodeVisualClasses();
    fitCamera(false);
    showToast('أُعيدت الشبكة إلى النسخة السابعة النظيفة الأصلية', {
      actionLabel: 'تراجع', duration: 6500,
      onAction: () => { nodes = snapshot.nodes; links = snapshot.links; pathways = snapshot.pathways; saveState(); buildNodeDomElements(); syncNodeVisualClasses(); }
    });
  }

  // ==========================================================================
  // 15. RENDER LOOP — التكبير الدلالي، الأعصاب الاتجاهية، البلورات، ومنع تزاحم النصوص
  // ==========================================================================
  const centralCoreSize = new Map();
  let lastZoomPillTxt = '';

  function coreHalfScreen(n) {
    if (n.tier === 'central-crystal') return (centralCoreSize.get(n.id) || 76) / 2;
    return TIER_META[tierOf(n)].coreHalf;
  }

  function crystalRadius(n) {
    return clamp(34 * (n.weight || 1.25) * cam.zoom, 26, 60);
  }

  function updateSemanticZoomPill() {
    if (!zoomPillEl) return;
    let txt = '';
    if (cam.zoom < 0.36) txt = 'بانوراما العصب الكاملة';
    else if (cam.zoom < 0.78) txt = 'أفق القراءة • الطبقات الثلاث';
    else txt = 'تركيز تفصيلي على العقدة';
    if (txt !== lastZoomPillTxt) {
      lastZoomPillTxt = txt;
      zoomPillEl.textContent = txt;
    }
  }

  function renderFrame(wallSec) {
    if (!isActive || !ctx) return;
    if (graphDirty) recomputeArrivals();

    cam.x += (cam.targetX - cam.x) * 0.095;
    cam.y += (cam.targetY - cam.y) * 0.095;
    cam.zoom += (cam.targetZoom - cam.zoom) * 0.095;
    cam.offsetX += (cam.targetOffsetX - cam.offsetX) * 0.095;
    if (selectedNodeId && bloomAnim < 1) bloomAnim = Math.min(1, bloomAnim + 0.065);

    updateSemanticZoomPill();

    // تحديث الرؤية الدلالية للعقد حسب الرتبة والزوم
    visibleNodeIds.clear();
    nodes.forEach(n => {
      const vis = isNodeVisible(n);
      if (vis) visibleNodeIds.add(n.id);
      const el = nodeEls.get(n.id);
      if (el && el.classList.contains('rank-hidden') === vis) {
        el.classList.toggle('rank-hidden', !vis);
      }
    });

    const tCycle = wallSec % BEAT_PERIOD;
    const beatIndex = Math.floor(wallSec / BEAT_PERIOD);
    ctx.clearRect(0, 0, W, H);

    // ١. الخيط الناظم الأفقي ونطاقات القطبية الثلاثية وركن المراجع والمحاضر (بإحداثيات رحبة خالية من أي تصادم نصي)
    const spineY = worldToScreen(0, 0).y;
    const upperBandY = worldToScreen(0, -165).y;
    const lowerBandY = worldToScreen(0, 175).y;
    const upperLabelY = worldToScreen(0, -595).y;
    const lowerLabelY = worldToScreen(0, 575).y;
    const spineLeftX = worldToScreen(-3600, 0).x;
    const spineRightX = worldToScreen(3140, 0).x;
    const refLeftX = worldToScreen(3300, 0).x;
    const refRightX = worldToScreen(4140, 0).x;
    const refTopY = worldToScreen(0, -555).y;
    const refBotY = worldToScreen(0, 565).y;

    ctx.save();
    // خط المحور الأوسط
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.13)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(spineLeftX, spineY);
    ctx.lineTo(spineRightX, spineY);
    ctx.stroke();

    // الفاصلان المعماريان الهادئان بين الاستراتيجي بالأعلى والتشغيلي بالأسفل
    ctx.setLineDash([5, 7]);
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(30, 58, 95, 0.08)';
    ctx.beginPath();
    ctx.moveTo(spineLeftX, upperBandY);
    ctx.lineTo(spineRightX, upperBandY);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(194, 65, 12, 0.09)';
    ctx.beginPath();
    ctx.moveTo(spineLeftX, lowerBandY);
    ctx.lineTo(spineRightX, lowerBandY);
    ctx.stroke();

    // إطار ركن الكروت المرجعية والمحاضر القابلة للتحميل على يمين اللوحة
    ctx.strokeStyle = 'rgba(15, 118, 110, 0.18)';
    ctx.fillStyle = 'rgba(15, 118, 110, 0.02)';
    const refW = Math.max(40, refRightX - refLeftX);
    const refH = Math.max(40, refBotY - refTopY);
    if (ctx.roundRect) {
      ctx.beginPath();
      ctx.roundRect(refLeftX, refTopY, refW, refH, Math.max(10, 22 * cam.zoom));
      ctx.fill();
      ctx.stroke();
    }
    ctx.setLineDash([]);

    if (cam.zoom >= 0.34) {
      ctx.font = '700 11.5px "Readex Pro", "IBM Plex Sans Arabic", "TajawalLocal", sans-serif';
      ctx.textAlign = 'right';
      const rightAnchor = Math.min(W - 36, spineRightX - 14);
      ctx.fillStyle = 'rgba(30, 58, 95, 0.48)';
      ctx.fillText('▲ الفضاء العلوي: العُقد والتصورات الاستراتيجية المغذّية (فلسفة وسنن حاكمة بلا تفاصيل تشغيلية)', rightAnchor, upperLabelY);
      ctx.fillStyle = 'rgba(194, 65, 12, 0.50)';
      ctx.fillText('▼ الفضاء السفلي: عُقد التصورات والقرارات والأدوات التشغيلية (تنفيذ مباشر بلا تنظير)', rightAnchor, lowerLabelY);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(15, 118, 110, 0.65)';
      ctx.fillText('▣ ركن المحاضر والمراجع الكاملة (قابلة للتحميل)', (refLeftX + refRightX) * 0.5, refTopY + 24);
    }
    ctx.restore();

    // ٢. موجة الضغط القلبية (لَب ثم دَب)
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

    const selNodeObj = selectedNodeId ? nodeById(selectedNodeId) : null;
    const selScreenPos = selNodeObj ? worldToScreen(selNodeObj.x, selNodeObj.y) : null;
    const selOuterR = selNodeObj
      ? (selNodeObj.tier === 'central-crystal' ? crystalRadius(selNodeObj) : TIER_META[tierOf(selNodeObj)].coreHalf)
      : 0;

    // ٣. الأعصاب + المنافذ الجانبية والأسهم الاتجاهية + المذنبات الكهربائية
    const deferredBadges = [];

    for (let i = 0; i < links.length; i++) {
      const lk = links[i];
      const pa = parentIdOf(lk.from), pb = parentIdOf(lk.to);
      if (!pa || !pb || !visibleNodeIds.has(pa) || !visibleNodeIds.has(pb)) continue;

      const w1 = getEndpointWorldPos(lk.from);
      const w2 = getEndpointWorldPos(lk.to);
      if (!w1 || !w2) continue;

      const nA = nodeById(pa), nB = nodeById(pb);
      const hasPlannedEndpoint = (nA && statusOf(nA) === 'planned') || (nB && statusOf(nB) === 'planned');
      const bothUnlocked = !w1.locked && !w2.locked;
      const s1 = worldToScreen(w1.x, w1.y);
      const s2 = worldToScreen(w2.x, w2.y);
      const cat = getCategory(lk.cat);
      const cp = computeCurveControl(s1.x, s1.y, s2.x, s2.y, i % 2 === 0 ? 1 : -1);
      const matchesLens = activeLens === 'all' || lk.cat === activeLens;
      const touchesSel = selectedNodeId ? (pa === selectedNodeId || pb === selectedNodeId) : false;
      const isHoveredLink = hoveredLinkId && lk.id === hoveredLinkId;
      const touchesHover = isHoveredLink || (hoveredEndpointId && (lk.from === hoveredEndpointId || lk.to === hoveredEndpointId || linkTouchesNode(lk, hoveredEndpointId)));

      // منع ازدحام الخطوط الطويلة العابرة للوحة بين ركن المراجع وبقية الأعمدة أثناء المشهد الهادئ، وإضاءتها فوراً عند التمرير أو التحديد أو اختيار عدسة المراجع
      if (lk.cat === 'evidence' && lk.from !== 'ref-hub-library' && !touchesSel && !touchesHover && activeLens !== 'evidence') {
        continue;
      }

      let alpha = bothUnlocked ? 0.16 : 0.095;
      let width = bothUnlocked ? 1 : 0.85;
      let emphasis = 1;
      let showMidTag = false;
      let midTagText = '';

      if (selectedNodeId) {
        if (touchesSel && matchesLens) {
          alpha = isHoveredLink ? 0.98 : 0.82;
          width = isHoveredLink ? 2.6 : 1.75;
          showMidTag = true;
          const isOut = pa === selectedNodeId;
          midTagText = isHoveredLink && lk.note
            ? lk.note
            : `${isOut ? '→' : '←'} ${cat.shortLabel || cat.label}`;
        } else {
          alpha = 0.032;
          width = 0.7;
          emphasis = 0.18;
        }
      } else if (activeLens !== 'all') {
        if (matchesLens) {
          alpha = 0.75;
          width = 1.6;
          showMidTag = cam.zoom > 0.68;
          midTagText = cat.shortLabel || cat.label;
        } else {
          alpha = 0.03;
          width = 0.7;
          emphasis = 0.18;
        }
      } else if (touchesHover) {
        alpha = 0.65;
        width = 1.55;
      }

      ctx.save();
      if (isHoveredLink) {
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.28)';
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(s1.x, s1.y);
        ctx.quadraticCurveTo(cp.cx, cp.cy, s2.x, s2.y);
        ctx.stroke();
      }
      ctx.strokeStyle = hexToRgba(hasPlannedEndpoint && !touchesSel ? '#b45309' : cat.color, alpha);
      ctx.lineWidth = width;
      ctx.setLineDash(hasPlannedEndpoint ? [4, 4] : (!bothUnlocked ? [3, 6] : (cat.dash || [])));
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.quadraticCurveTo(cp.cx, cp.cy, s2.x, s2.y);
      ctx.stroke();
      ctx.restore();

      // عند اختيار عقدة: نرسم السهم الاتجاهي ومنفذ الارتباط الجانبي الدقيق على محيطها
      if (touchesSel && matchesLens) {
        const isOutgoingFromSel = pa === selectedNodeId;
        const attachToSub = (isOutgoingFromSel && w1.isSub) || (!isOutgoingFromSel && w2.isSub);
        drawDirectionalArrowAndPort(
          s1,
          cp,
          s2,
          attachToSub ? null : selScreenPos,
          selOuterR,
          isOutgoingFromSel,
          cat.color,
          Boolean(isHoveredLink)
        );
      }

      // نقطة انسيابية باتجاه العصب الفعلي من المنبع إلى المصب
      if ((touchesSel && matchesLens) || touchesHover || (activeLens !== 'all' && matchesLens)) {
        const p = (wallSec * 0.22 + i * 0.19) % 1;
        const pt = quadPoint(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, p);
        ctx.fillStyle = 'rgba(14, 165, 233, 0.88)';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, isHoveredLink ? 2.8 : 2.1, 0, Math.PI * 2);
        ctx.fill();
      }

      // موجة النبض المزدوجة
      const tA = arrivalMap.get(pa), tB = arrivalMap.get(pb);
      if (tA != null && tB != null && !hasPlannedEndpoint) {
        const worldDist = Math.hypot(w1.x - w2.x, w1.y - w2.y);
        const diff = Math.abs(tB - tA);
        const isTree = Math.abs(diff - worldDist / WAVE_SPEED) < 0.04;
        const forward = tA <= tB;
        const tStart = Math.min(tA, tB);
        const travel = Math.max(0.14, diff);
        const calm = calmFactor(false) * (bothUnlocked ? 1 : 0.3) * emphasis * (isTree ? 1 : 0.4);
        [[0, 1], [DUB_OFFSET, DUB_GAIN]].forEach(([off, gain]) => {
          const prog = (tCycle - off - tStart) / travel;
          if (prog < 0 || prog > 2) return;
          if (prog <= 1.3) {
            const fade = prog > 1 ? 1 - (prog - 1) / 0.3 : 1;
            const strength = gain * fade * calm;
            if (strength > 0.04) drawComet(s1, cp, s2, Math.min(1, prog), forward, strength, wallSec, i);
          }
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

      if (showMidTag && midTagText && (touchesSel || cam.zoom > 0.68)) {
        const tBadge = (lk.cat === 'operational' && s2.y > s1.y) ? 0.68 : ((lk.cat === 'foundational' && s2.y > s1.y) ? 0.42 : 0.50);
        const mid = quadPoint(s1.x, s1.y, cp.cx, cp.cy, s2.x, s2.y, tBadge);
        const chordLen = Math.hypot(s2.x - s1.x, s2.y - s1.y);
        // لا نرسم الشارة النصية على الخيوط القصيرة جداً إلا عند التمرير المباشر لمنع ازدحام محيط العقدة
        if (isHoveredLink || chordLen > 165) {
          deferredBadges.push({
            x: mid.x,
            y: mid.y,
            text: midTagText.length > 44 ? midTagText.slice(0, 42) + '…' : midTagText,
            color: cat.color,
            hi: Boolean(isHoveredLink)
          });
        }
      }
    }

    // رسم شارات منتصف الأعصاب بعد الخطوط مع منع تداخلها مع أي عنوان عقدة مرئي أو تفريع مداري
    const placedBadgeRects = subnodeEls
      .filter(it => it.sx != null)
      .map(it => ({ x: it.sx - 80, y: it.sy - 16, w: 160, h: 32 }));
    visibleNodeIds.forEach(vid => {
      const vn = nodeById(vid);
      if (!vn) return;
      const vsp = worldToScreen(vn.x, vn.y);
      const vsz = labelSize.get(vid) || { w: 140, h: 36 };
      const vHalf = coreHalfScreen(vn);
      placedBadgeRects.push({ x: vsp.x - vHalf - 10, y: vsp.y - vHalf - 28, w: (vHalf + 10) * 2, h: vHalf * 2 + 34 });
      placedBadgeRects.push({ x: vsp.x - vsz.w / 2 - 8, y: vsp.y + vHalf + 2, w: vsz.w + 16, h: vsz.h + 14 });
    });
    deferredBadges.sort((a, b) => (b.hi ? 1 : 0) - (a.hi ? 1 : 0));
    deferredBadges.forEach(b => {
      ctx.save();
      ctx.font = `${b.hi ? 700 : 600} ${b.hi ? 10.5 : 9.5}px 'Readex Pro', 'IBM Plex Sans Arabic', sans-serif`;
      const tw = ctx.measureText(b.text).width + 14;
      const th = b.hi ? 20 : 17;
      const rect = { x: b.x - tw / 2 - 4, y: b.y - th / 2 - 3, w: tw + 8, h: th + 6 };
      if (!b.hi && placedBadgeRects.some(p => rect.x < p.x + p.w && rect.x + rect.w > p.x && rect.y < p.y + p.h && rect.y + rect.h > p.y)) {
        ctx.restore();
        return;
      }
      placedBadgeRects.push(rect);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = b.hi ? 'rgba(15, 23, 42, 0.92)' : 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = b.hi ? 'rgba(56, 189, 248, 0.7)' : hexToRgba(b.color, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(b.x - tw / 2, b.y - th / 2, tw, th, 9);
      else ctx.rect(b.x - tw / 2, b.y - th / 2, tw, th);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = b.hi ? '#ffffff' : hexToRgba(b.color, 0.94);
      ctx.fillText(b.text, b.x, b.y + 0.5);
      ctx.restore();
    });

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

    // ٥. التفريعات المدارية للعقدة المختارة
    if (selectedNodeId && subnodeEls.length) {
      const parent = nodeById(selectedNodeId);
      if (parent) {
        const ps = worldToScreen(parent.x, parent.y);
        ctx.save();
        subnodeEls.forEach(item => {
          const r = orbitFor(parent) * bloomAnim;
          const ss = worldToScreen(parent.x + Math.cos(item.angleRad) * r, parent.y + Math.sin(item.angleRad) * r);
          const isHi = item.sub.id === highlightedSubId;
          ctx.strokeStyle = isHi ? 'rgba(2, 132, 199, 0.65)' : 'rgba(15, 23, 42, 0.16)';
          ctx.lineWidth = isHi ? 1.3 : 0.9;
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

    // ٦. العُقد المرئية: البلورات ثلاثية الأبعاد + النبض + التموضع
    const nowSec = performance.now() / 1000;
    nodes.forEach((n, idx) => {
      const el = nodeEls.get(n.id);
      const parts = nodeParts.get(n.id);
      if (!el || !parts) return;
      const sp = worldToScreen(n.x, n.y);
      const isVis = visibleNodeIds.has(n.id);

      if (!isVis) {
        const halfHidden = TIER_META[tierOf(n)].coreHalf;
        el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) translate(-50%, -${halfHidden}px)`;
        return;
      }

      const b = nodeBeat(n, tCycle);
      const dimmed = el.classList.contains('dimmed');
      const dimK = dimmed ? 0.3 : 1;
      const isPlanned = statusOf(n) === 'planned';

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

      if (!isPlanned) {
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
        if (!n.locked && !dimmed && b.tau >= 0 && b.tau < 0.18) {
          drawMicroForks(sp.x, sp.y, halfC + 3, n, beatIndex, spark(b.tau) * calmFactor(false));
        }
      }

      const joltX = (!REDUCED_MOTION && !isPlanned && b.jolt > 0.02) ? Math.sin(wallSec * 60 + idx * 4.1) * 1.1 * b.jolt : 0;
      const joltY = (!REDUCED_MOTION && !isPlanned && b.jolt > 0.02) ? Math.cos(wallSec * 54 + idx * 3.3) * 0.9 * b.jolt : 0;

      if (n.tier === 'central-crystal') {
        const cr = crystalRadius(n) * birth;
        ENGINE.renderNodeCrystal(ctx, {
          cx: sp.x, cy: sp.y, radius: cr, time: wallSec, phaseOffset: idx * 1.37,
          opacity: dimmed ? 0.28 : 1, locked: Boolean(n.locked),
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
        const s = (1 + (isPlanned ? 0 : Math.max(-0.2, b.pulse) * 0.07)) * birth;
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

  function resolveLabelCollisions() {
    const placed = [];
    const overlaps = r => placed.some(p => r.x < p.x + p.w && r.x + r.w > p.x && r.y < p.y + p.h && r.y + r.h > p.y);

    subnodeEls.forEach(item => {
      if (item.sx == null) return;
      let x, y;
      if (item.side === 'right') { x = item.sx - 7; y = item.sy - item.h / 2; }
      else if (item.side === 'left') { x = item.sx + 7 - item.w; y = item.sy - item.h / 2; }
      else { x = item.sx - item.w / 2; y = item.sy - item.h + 7; }
      placed.push({ x: x - 4, y: y - 2, w: item.w + 8, h: item.h + 4 });
    });

    const visibleList = nodes.filter(n => visibleNodeIds.has(n.id));

    const cand = visibleList.map(n => {
      const el = nodeEls.get(n.id);
      const sz = labelSize.get(n.id) || { w: 120, h: 18 };
      const sp = worldToScreen(n.x, n.y);
      const isHover = n.id === hoveredEndpointId;
      const isSel = n.id === selectedNodeId;
      const isPeer = connectedPeers.has(n.id);
      const dimmed = el && el.classList.contains('dimmed');
      const rk = rankOf(n);
      const isPole = rk === 1;
      const isPlanned = statusOf(n) === 'planned';
      let pr = (6 - rk) * 32 + (n.weight || 1) * 4;
      if (isPole) pr += 650;
      if (showPlannedAll && isPlanned) pr += 420;
      if (isPeer) pr += 350;
      if (isSel) pr += 950;
      if (isHover) pr += 1100;
      const top = sp.y + coreHalfScreen(n) + 7;
      return { n, el, sp, rk, isPole, isPlanned, pr, isHover, isSel, isPeer, dimmed, rect: { x: sp.x - sz.w / 2 - 3, y: top, w: sz.w + 6, h: sz.h + 4 } };
    }).sort((a, b) => b.pr - a.pr);

    const cores = visibleList.map(n => {
      const sp = worldToScreen(n.x, n.y);
      const h = n.tier === 'central-crystal' ? crystalRadius(n) * 1.1 : TIER_META[tierOf(n)].coreHalf + 3;
      return { id: n.id, x: sp.x - h, y: sp.y - h, w: h * 2, h: h * 2 };
    });

    cand.forEach(c => {
      const rm = rankMetaOf(c.n);
      let show = true;
      if (c.dimmed && !c.isHover) show = false;
      if (show && c.isPole && !c.isHover && !c.isSel && cam.zoom < 0.26) {
        show = false;
      }
      if (show && !c.isPole && !c.isHover && !c.isSel && !c.isPeer && !showAllRanks && !(c.isPlanned && showPlannedAll)) {
        if (cam.zoom < (rm.minLabelZoom || 0.36)) show = false;
      }
      if (show && !c.isHover && !c.isSel) {
        if (overlaps(c.rect)) show = false;
        else if (!c.isPole && cores.some(k => k.id !== c.n.id && c.rect.x < k.x + k.w && c.rect.x + c.rect.w > k.x && c.rect.y < k.y + k.h && c.rect.y + c.rect.h > k.y)) show = false;
      }
      if (show) placed.push(c.rect);
      const cap = nodeParts.get(c.n.id).caption;
      if (cap.classList.contains('lod-hidden') === show) cap.classList.toggle('lod-hidden', !show);
    });
  }

  // ==========================================================================
  // 16. EVENTS & LIFECYCLE
  // ==========================================================================
  function updateHintText() {
    const hintEl = document.getElementById('spatial-hint-whisper');
    if (!hintEl) return;
    let txt = '';
    if (pathwayBuilder.active) txt = 'اضغط العُقد بالترتيب ثم احفظ المسار من الشريط العلوي';
    else if (quickConnectFromId) txt = 'اختر العقدة الأخرى لإتمام الربط';
    else if (linkModeActive) txt = 'اسحب بين أي عقدتين لإنشاء رابطة عصبية وتحديد اتجاهها';
    else if (boxSelectMode) txt = 'وضع التحديد الجماعي: ارسم مستطيلاً بالفأرة حول العقد لتحريكها أو محاذاتها معاً';
    else if (editMode) txt = 'وضع التحرير: اسحب أي عقدة (تتحرك مع فروعها) • اضغط مع التحكم أو فعل «تحديد جماعي» لتحريك عدة عقد معاً';
    else if (showPlannedAll) txt = 'معاينة الأوعية قيد البناء ◌ المحجوزة للخطوات القادمة عبر المراحل الأربع';
    hintEl.textContent = txt;
    hintEl.classList.toggle('has-text', Boolean(txt));
  }

  function setLens(lensId) {
    activeLens = lensId || 'all';
    renderLensBar();
    syncNodeVisualClasses();
    if (selectedNodeId && !sideDrawerOpen && !deepDiveOpen) {
      const sel = nodeById(selectedNodeId);
      if (sel) renderFocusInspector(sel);
    }
  }

  function resize() {
    if (!canvasEl) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvasEl.width = Math.round(W * dpr);
    canvasEl.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (selectedNodeId) cam.targetOffsetX = sideDrawerOpen ? (W > 960 ? 195 : 0) : (W > 1040 ? -155 : 0);
  }

  function zoomBy(factor) {
    cam.targetZoom = clamp(cam.targetZoom * factor, 0.18, 1.85);
  }

  function bindWorkspaceEvents() {
    const marqueeBoxEl = document.getElementById('marquee-select-box');

    canvasEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      closeLinkCategoryPicker();
      closePathwaysDropdown();
      hideHoverCard();
      if (editMode && (boxSelectMode || e.ctrlKey || e.metaKey || e.shiftKey)) {
        marqueeDrag = {
          startX: e.clientX,
          startY: e.clientY,
          curX: e.clientX,
          curY: e.clientY,
          additive: Boolean(e.ctrlKey || e.metaKey || e.shiftKey)
        };
        if (marqueeBoxEl) {
          marqueeBoxEl.hidden = false;
          marqueeBoxEl.style.left = e.clientX + 'px';
          marqueeBoxEl.style.top = e.clientY + 'px';
          marqueeBoxEl.style.width = '0px';
          marqueeBoxEl.style.height = '0px';
        }
        return;
      }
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
      if (marqueeDrag) {
        marqueeDrag.curX = e.clientX;
        marqueeDrag.curY = e.clientY;
        const x1 = Math.min(marqueeDrag.startX, marqueeDrag.curX);
        const y1 = Math.min(marqueeDrag.startY, marqueeDrag.curY);
        const w = Math.abs(marqueeDrag.curX - marqueeDrag.startX);
        const h = Math.abs(marqueeDrag.curY - marqueeDrag.startY);
        if (marqueeBoxEl) {
          marqueeBoxEl.style.left = x1 + 'px';
          marqueeBoxEl.style.top = y1 + 'px';
          marqueeBoxEl.style.width = w + 'px';
          marqueeBoxEl.style.height = h + 'px';
        }
        return;
      }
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
            const wDx = dx / cam.zoom;
            const wDy = dy / cam.zoom;
            (nodeDrag.groupSnapshot || []).forEach(item => {
              item.node.x = Math.round((item.origX + wDx) / 5) * 5;
              item.node.y = Math.round((item.origY + wDy) / 5) * 5;
            });
            graphDirty = true;
          } else {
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
      if (marqueeDrag) {
        const md = marqueeDrag;
        marqueeDrag = null;
        if (marqueeBoxEl) marqueeBoxEl.hidden = true;
        const x1 = Math.min(md.startX, md.curX), x2 = Math.max(md.startX, md.curX);
        const y1 = Math.min(md.startY, md.curY), y2 = Math.max(md.startY, md.curY);
        if ((x2 - x1) > 6 || (y2 - y1) > 6) {
          if (!md.additive) multiSelectedIds.clear();
          nodes.forEach(n => {
            if (!visibleNodeIds.has(n.id)) return;
            const sp = worldToScreen(n.x, n.y);
            if (sp.x >= x1 && sp.x <= x2 && sp.y >= y1 && sp.y <= y2) {
              multiSelectedIds.add(n.id);
            }
          });
          syncMultiSelectUI();
        } else if (!md.additive) {
          clearMultiSelect();
        }
        return;
      }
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
          if (editMode) {
            saveState();
            if (selectedNodeId === d.node.id) renderFocusInspector(d.node);
          }
        } else if (quickConnectFromId && quickConnectFromId !== d.node.id) {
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
          if (!pathwayBuilder.active) {
            clearSelection();
            clearMultiSelect();
          }
        }
      }
    });

    canvasEl.addEventListener('wheel', e => {
      e.preventDefault();
      zoomBy(e.deltaY < 0 ? 1.09 : 0.92);
    }, { passive: false });

    const on = (id, ev, fn) => { const el = document.getElementById(id); if (el) el.addEventListener(ev, fn); };

    on('btn-open-full-journey', 'click', () => openPathwayDeck('path-full-book', 0));
    on('btn-open-onboarding', 'click', () => {
      const dm = document.getElementById('dock-more-menu');
      if (dm) dm.classList.remove('open');
      openOnboardingDeck(0);
    });
    on('btn-open-search', 'click', () => openSearchPalette());
    if (pathwaysBtnEl) pathwaysBtnEl.addEventListener('click', e => {
      e.stopPropagation();
      const ld = document.getElementById('lenses-dropdown');
      if (ld) ld.classList.remove('open');
      togglePathwaysDropdown();
    });
    on('btn-toggle-lenses', 'click', e => {
      e.stopPropagation();
      closePathwaysDropdown();
      const ld = document.getElementById('lenses-dropdown');
      if (ld) ld.classList.toggle('open');
    });
    on('pw-new-btn', 'click', startPathwayBuilder);
    on('pbb-save-btn', 'click', commitCustomPathway);
    on('pbb-cancel-btn', 'click', cancelPathwayBuilder);

    on('dd-close-btn', 'click', closeDeepDive);
    on('dd-back-btn', 'click', popDeepDiveHistory);
    on('dd-locate-btn', 'click', () => {
      const card = activeDeck.cards[activeDeck.index];
      const targetId = card && card.nodeId;
      closeDeepDive();
      if (targetId) focusNodeAndConnections(targetId, false);
    });
    on('dd-prev-btn', 'click', () => stepDeck(-1));
    on('dd-edit-btn', 'click', () => {
      const card = activeDeck.cards[activeDeck.index];
      if (card && card.nodeId) openSideDrawerForNode(card.nodeId);
    });
    deepDiveOverlayEl.addEventListener('click', e => {
      if (e.target === deepDiveOverlayEl || e.target.classList.contains('dd-deck-stage') || e.target.classList.contains('dd-ambient')) closeDeepDive();
    });

    // عارض الفيديو السريع
    on('mlb-close', 'click', closeMediaLightbox);
    if (mediaLightboxEl) {
      mediaLightboxEl.addEventListener('click', e => {
        if (e.target === mediaLightboxEl) closeMediaLightbox();
      });
    }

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
        if (mediaLightboxEl && mediaLightboxEl.classList.contains('open')) closeMediaLightbox();
        else if (searchBackdropEl.classList.contains('open')) closeSearchPalette();
        else if (document.getElementById('new-node-modal').classList.contains('open')) closeNewNodeModal();
        else if (pickerEl.classList.contains('open')) closeLinkCategoryPicker();
        else if (deepDiveOpen) closeDeepDive();
        else if (pathwayBuilder.active) cancelPathwayBuilder();
        else if (sideDrawerOpen) closeDrawer();
        else if (selectedNodeId) clearSelection();
        return;
      }
      if (typing) return;
      if (deepDiveOpen) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); stepDeck(1); }
        else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); stepDeck(-1); }
        else if (e.key === 'Backspace' && ddHistory.length) { e.preventDefault(); popDeepDiveHistory(); }
      } else if (e.key === '+' || e.key === '=') zoomBy(1.12);
      else if (e.key === '-') zoomBy(0.89);
    });

    pickerEl.querySelector('#lp-close-btn').addEventListener('click', closeLinkCategoryPicker);

    // شريط التحكم السفلي وأدوات التحريك الجماعي والترتيب المعماري
    on('dock-btn-edit', 'click', () => {
      const dm = document.getElementById('dock-more-menu');
      if (dm) dm.classList.remove('open');
      setEditMode(!editMode);
    });
    on('dock-btn-edit-exit', 'click', () => setEditMode(false));
    on('dock-btn-more', 'click', e => {
      e.stopPropagation();
      document.getElementById('dock-more-menu').classList.toggle('open');
    });
    on('dock-btn-add-node', 'click', () => openNewNodeModal());
    on('dock-btn-box-select', 'click', () => toggleBoxSelectMode());
    on('dock-btn-move-branch', 'click', () => toggleMoveWithBranches());
    on('dock-btn-link-mode', 'click', () => toggleLinkMode());
    on('dock-btn-tidy-layout', 'click', () => applyTidyLayout());
    on('msb-align-h', 'click', () => alignMultiSelected('h'));
    on('msb-align-v', 'click', () => alignMultiSelected('v'));
    on('msb-distribute', 'click', () => distributeMultiSelected());
    on('msb-clear', 'click', () => clearMultiSelect());
    on('dock-btn-launch-horizon', 'click', () => { clearSelection(); frameLaunchHorizon(false); });
    on('dock-btn-center', 'click', () => { clearSelection(); fitCamera(false); });
    on('dock-btn-zoom-in', 'click', () => zoomBy(1.15));
    on('dock-btn-zoom-out', 'click', () => zoomBy(0.87));
    on('dock-btn-planned', 'click', () => setShowPlannedAll(!showPlannedAll));
    on('dock-btn-all-ranks', 'click', () => setShowAllRanks(!showAllRanks));
    on('dock-btn-legend', 'click', () => {
      const dm = document.getElementById('dock-more-menu');
      if (dm) dm.classList.remove('open');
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
      const moreMenu = document.getElementById('dock-more-menu');
      if (moreMenu && moreMenu.classList.contains('open') && !e.target.closest('#dock-more-menu') && !e.target.closest('#dock-btn-more')) moreMenu.classList.remove('open');
      const lensesDrop = document.getElementById('lenses-dropdown');
      if (lensesDrop && lensesDrop.classList.contains('open') && !e.target.closest('#lenses-dropdown') && !e.target.closest('#btn-toggle-lenses')) lensesDrop.classList.remove('open');
      if (pathwaysDropEl && pathwaysDropEl.classList.contains('open') && !e.target.closest('#pathways-dropdown') && !e.target.closest('#btn-toggle-pathways')) closePathwaysDropdown();
    });

    // نافذة العقدة الجديدة (بنظام الرتب والحالة)
    on('nn-cancel-btn', 'click', closeNewNodeModal);
    on('nn-confirm-btn', 'click', confirmNewNode);
    on('nn-title-input', 'keydown', e => { if (e.key === 'Enter') { e.preventDefault(); confirmNewNode(); } });
    document.querySelectorAll('#nn-rank-seg [data-rank]').forEach(btn => btn.addEventListener('click', () => {
      newNodeDraft.rank = parseInt(btn.getAttribute('data-rank'), 10) || 3;
      document.querySelectorAll('#nn-rank-seg [data-rank]').forEach(b => b.classList.toggle('active', b === btn));
    }));
    document.querySelectorAll('#nn-status-seg [data-status]').forEach(btn => btn.addEventListener('click', () => {
      newNodeDraft.status = btn.getAttribute('data-status') || 'built';
      document.querySelectorAll('#nn-status-seg [data-status]').forEach(b => b.classList.toggle('active', b === btn));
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

  function init() {
    workspaceEl = document.getElementById('neural-workspace');
    canvasEl = document.getElementById('neural-canvas');
    ctx = canvasEl.getContext('2d');
    domLayerEl = document.getElementById('neural-dom-layer');
    lensGroupEl = document.getElementById('lens-inline-group');
    drawerEl = document.getElementById('node-detail-drawer');
    pickerEl = document.getElementById('link-picker-popover');
    focusInspectorEl = document.getElementById('focus-inspector-card');
    zoomPillEl = document.getElementById('semantic-zoom-pill');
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
    ddBackBtnEl = document.getElementById('dd-back-btn');
    ddLocateBtnEl = document.getElementById('dd-locate-btn');
    hoverCardEl = document.getElementById('node-hover-card');
    searchBackdropEl = document.getElementById('search-palette');
    searchInputEl = document.getElementById('sp-input');
    searchResultsEl = document.getElementById('sp-results');
    mediaLightboxEl = document.getElementById('media-lightbox');

    resize();
    renderStationJumpStrip();
    frameLaunchHorizon(true);
    renderLensBar();
    renderPathwaysMenu();
    buildAutoPhraseCache();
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
    if (typeof o.showPlanned === 'boolean') setShowPlannedAll(o.showPlanned);
    if (typeof o.showAllRanks === 'boolean') setShowAllRanks(o.showAllRanks);
    if (!selectedNodeId && !o.focusNodeId && !o.openCardId) {
      if (o.fullOverview) fitCamera(Boolean(o.instant));
      else frameLaunchHorizon(Boolean(o.instant));
    }
    syncNodeVisualClasses();
    setTimeout(measureLabels, 60);

    if (o.openOnboarding) {
      openOnboardingDeck(0);
    } else if (o.pathwayId) {
      openPathwayDeck(o.pathwayId, 0);
    } else if (o.openCardId) {
      const cNode = nodeById(o.openCardId);
      if (cNode) {
        focusNodeAndConnections(cNode.id, Boolean(o.instant));
        openDeepDiveForNode(cNode.id);
      }
    } else if (o.focusNodeId) {
      focusNodeAndConnections(o.focusNodeId, Boolean(o.instant));
    }
  }

  function deactivate() {
    closeLinkCategoryPicker();
    closePathwaysDropdown();
    cancelPathwayBuilder();
    closeDeepDive();
    closeDrawerOnly();
    closeFocusInspector();
    closeSearchPalette();
    closeMediaLightbox();
    hideHoverCard();
    isActive = false;
    workspaceEl.classList.remove('active');
  }

  function upsertCloudApprovedNode(item, opts) {
    if (!item || !item.node_id) return null;
    const o = opts || {};
    const isUpdate = item.action_type === 'update_existing' && item.target_node_id;
    const targetId = isUpdate ? item.target_node_id : item.node_id;
    let target = nodeById(targetId);
    const rk = clamp(parseInt(item.rank, 10) || 3, 1, 5);
    const st = item.node_status || 'built';
    const tierVal = (item.tier && TIER_META[item.tier]) ? item.tier : tierForRank(rk);
    const parent = item.parent_id ? nodeById(item.parent_id) : null;

    let posX = item.pos_x != null ? Number(item.pos_x) : null;
    let posY = item.pos_y != null ? Number(item.pos_y) : null;
    if ((posX == null || isNaN(posX) || posY == null || isNaN(posY)) && !target) {
      const spot = parent
        ? findFreeSpotNear(parent.x, parent.y, parent.tier === 'central-crystal' ? 235 : 175)
        : findFreeSpotNear(0, 0, 200);
      posX = spot.x;
      posY = spot.y;
    }

    if (target) {
      target.rank = rk;
      target.status = st;
      target.tier = tierVal;
      if (item.parent_id) target.parentId = item.parent_id;
      if (item.stage_number) target.stageNumber = item.stage_number;
      target.title = item.title_ar || target.title;
      target.short = item.short_ar || target.short;
      target.tag = item.tag_ar || target.tag;
      target.kind = item.kind_ar || target.kind;
      target.summary = item.summary_ar || target.summary;
      target.axiom = item.axiom_ar || target.axiom;
      if (Array.isArray(item.subnodes) && item.subnodes.length) {
        target.subnodes = clone(item.subnodes);
      }
      if (posX != null && !isNaN(posX) && !isUpdate) target.x = Math.round(posX);
      if (posY != null && !isNaN(posY) && !isUpdate) target.y = Math.round(posY);
      target.cloudCurated = true;
    } else {
      target = {
        id: targetId,
        rank: rk,
        status: st,
        parentId: item.parent_id || undefined,
        tier: tierVal,
        stageNumber: item.stage_number || undefined,
        title: item.title_ar,
        short: item.short_ar,
        tag: item.tag_ar || ('رتبة ' + toAr(rk) + ' • معتمدة سحابياً'),
        kind: item.kind_ar || statusLabelAr(st),
        x: Math.round(posX || 0),
        y: Math.round(posY || 0),
        weight: Number(item.weight) || 1.16,
        summary: item.summary_ar || '',
        axiom: item.axiom_ar || '',
        subnodes: Array.isArray(item.subnodes) ? clone(item.subnodes) : [],
        attachments: [],
        cloudCurated: true
      };
      nodes.push(target);
      if (DATA.structuredCoords) {
        DATA.structuredCoords[target.id] = [target.x, target.y];
      }
    }

    const ensureLink = (fromId, toId, catId, noteTxt) => {
      if (!fromId || !toId || fromId === toId) return;
      if (!nodeById(fromId) || !nodeById(toId)) return;
      const existing = links.find(l => (l.from === fromId && l.to === toId) || (l.from === toId && l.to === fromId));
      if (existing) {
        if (catId) existing.cat = catId;
        if (noteTxt) existing.note = noteTxt;
      } else {
        links.push({
          id: 'lk-cloud-' + fromId + '-' + toId,
          from: fromId,
          to: toId,
          cat: catId || 'foundational',
          note: noteTxt || getCategory(catId || 'foundational').label
        });
      }
    };

    if (item.parent_id) {
      ensureLink(item.parent_id, target.id, item.link_category || 'foundational', item.link_note_ar);
    }
    if (Array.isArray(item.extra_links)) {
      item.extra_links.forEach(lk => {
        if (lk && lk.from && lk.to) {
          const f = lk.from === '$self' ? target.id : lk.from;
          const t = lk.to === '$self' ? target.id : lk.to;
          ensureLink(f, t, lk.cat || 'synaptic', lk.note || '');
        }
      });
    }

    autoAliasCacheDirty = true;
    graphDirty = true;
    if (canvasEl) {
      buildAutoPhraseCache();
      buildNodeDomElements();
      syncNodeVisualClasses();
      setTimeout(measureLabels, 50);
    }
    saveState();

    if (o.focus && isActive) {
      bornAt.set(target.id, performance.now() / 1000);
      if (rankOf(target) >= 4 && !showAllRanks) {
        setShowAllRanks(true);
      }
      focusNodeAndConnections(target.id, false);
    }
    if (o.toast) {
      showToast(o.toast);
    }
    return target;
  }

  return {
    init,
    activate,
    deactivate,
    setLens,
    setEditMode,
    setShowPlannedAll,
    setShowAllRanks,
    openOnboardingDeck,
    openPathwayDeck,
    openDeepDiveForNode,
    openSideDrawerForNode,
    openSearchPalette,
    openNewNodeModal,
    closeDeepDive,
    selectNode: focusNodeAndConnections,
    handleNodeClick,
    getNodeById: nodeById,
    upsertCloudApprovedNode,
    showToast
  };
})();
