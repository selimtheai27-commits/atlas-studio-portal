/* ==========================================================================
   العصب الناظم (نسخة ٠٣) — الفضاء العصبي المدمج، البلورات المركزية، النبض الكهربائي، ورزم الغوص العميق
   Unified Spatial Architecture • 3D Crystal Hubs • Heartbeat Electric Spark • Stacked Glass Decks
   ========================================================================== */

window.SpineNeuralNetwork = (function () {
  const DATA = window.SPINE_DATA;
  const ENGINE = window.SpineEngine3D;
  const STORAGE_KEY = 'strategic_spine_network_v05_additive';

  const toAr = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function resolveAssetPath(rawPath) {
    if (!rawPath) return '';
    if (
      rawPath.startsWith('data:') ||
      rawPath.startsWith('blob:') ||
      rawPath.startsWith('http://') ||
      rawPath.startsWith('https://') ||
      rawPath.startsWith('file://')
    ) {
      return rawPath;
    }
    if (window.SPINE_BASE_CONCEPTS_URL && rawPath.startsWith('../Our Main Concepts/')) {
      const filePart = rawPath.slice('../Our Main Concepts/'.length);
      return window.SPINE_BASE_CONCEPTS_URL + encodeURIComponent(filePart).replace(/%2F/g, '/');
    }
    return encodeURI(rawPath);
  }

  // ==========================================================================
  // 1. STATE & PERSISTENCE (Isolated Storage Key for Version 03)
  // ==========================================================================
  let nodes = clone(DATA.initialNodes);
  let links = clone(DATA.initialLinks);
  let pathways = clone(DATA.initialPathways);

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
        const hasStage1 = parsed.nodes.some(n => n.id === 'stage-1' && n.tier === 'central-crystal');
        if (hasStage1) {
          nodes = parsed.nodes;
        }
      }
      if (parsed && Array.isArray(parsed.links)) {
        links = parsed.links;
      }
      if (parsed && Array.isArray(parsed.pathways) && parsed.pathways.length > 0) {
        pathways = parsed.pathways;
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, links, pathways }));
    } catch (_) {}
  }

  loadPersistedState();

  // Active Spatial & Reading States
  let isActive = false;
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

  // Active Deep-Dive Stacked Deck State
  let activeDeck = {
    title: '',
    originNodeId: null,
    pathwayId: null,
    cards: [],
    index: 0
  };

  // Interactive Pathway Builder State
  let pathwayBuilder = {
    active: false,
    selectedIds: []
  };

  // Highlighted pathway on hover in menu or hub
  let previewPathwayId = null;

  // Heartbeat & Electric Blue Jolt Parameters
  const BEAT_PERIOD = 6.8; // نبضة قلبية كهربائية هادئة كل ٦.٨ ثانية
  const WAVE_SPEED = 440;  // سرعة انتقال الشرارة عبر الأعصاب بوحدات الفضاء/ثانية

  // Camera State
  const cam = {
    x: 20,
    y: 15,
    zoom: 0.88,
    offsetX: 0,
    targetX: 20,
    targetY: 15,
    targetZoom: 0.88,
    targetOffsetX: 0
  };

  // Pointer Drag States
  let panDrag = null;
  let nodeDrag = null;
  let linkDrag = null;
  let pendingLink = null;

  // DOM References
  let workspaceEl, canvasEl, ctx, domLayerEl, lensGroupEl, drawerEl, pickerEl;
  let pathwaysBtnEl, pathwaysDropEl, pwListEl, builderBannerEl;
  let deepDiveOverlayEl, ddPrimaryCardEl, ddCardScrollEl, ddDotsEl, ddPrevBtnEl, ddNextBtnEl, ddPeekWrapEl, ddContextLabelEl;
  let W = window.innerWidth, H = window.innerHeight;

  const nodeEls = new Map();
  let subnodeEls = [];

  // ==========================================================================
  // 2. GEOMETRY & ENDPOINT RESOLUTION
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
    for (let i = 0; i < count; i++) {
      arr.push(-165 + (190 * i) / Math.max(1, count - 1));
    }
    return arr;
  }

  function findEndpointMeta(endpointId) {
    const main = nodes.find(n => n.id === endpointId);
    if (main) {
      return { type: 'node', id: main.id, title: main.title, node: main };
    }
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i];
      if (!p.subnodes) continue;
      const idx = p.subnodes.findIndex(s => s.id === endpointId);
      if (idx !== -1) {
        return {
          type: 'subnode',
          id: p.subnodes[idx].id,
          title: p.subnodes[idx].title,
          sub: p.subnodes[idx],
          parent: p,
          subIdx: idx
        };
      }
    }
    return null;
  }

  function getEndpointWorldPos(endpointId) {
    const meta = findEndpointMeta(endpointId);
    if (!meta) return null;
    if (meta.type === 'node') {
      return { x: meta.node.x, y: meta.node.y, parentId: meta.node.id, locked: Boolean(meta.node.locked) };
    }
    const p = meta.parent;
    if (selectedNodeId === p.id && bloomAnim > 0.02) {
      const orbitBase = p.tier === 'central-crystal' ? SUBNODE_ORBIT_R + 34 : SUBNODE_ORBIT_R;
      const degs = getSubnodeAngles(p.subnodes.length, p.tier === 'central-crystal');
      const rad = (degs[meta.subIdx] * Math.PI) / 180;
      const r = orbitBase * bloomAnim;
      return {
        x: p.x + Math.cos(rad) * r,
        y: p.y + Math.sin(rad) * r,
        parentId: p.id,
        locked: Boolean(p.locked)
      };
    }
    return { x: p.x, y: p.y, parentId: p.id, locked: Boolean(p.locked) };
  }

  function linkTouchesNode(lk, nodeId) {
    const a = findEndpointMeta(lk.from);
    const b = findEndpointMeta(lk.to);
    if (!a || !b) return false;
    const pa = a.type === 'node' ? a.node.id : a.parent.id;
    const pb = b.type === 'node' ? b.node.id : b.parent.id;
    return pa === nodeId || pb === nodeId;
  }

  function peerNodeIdFor(lk, nodeId) {
    const a = findEndpointMeta(lk.from);
    const b = findEndpointMeta(lk.to);
    if (!a || !b) return null;
    const pa = a.type === 'node' ? a.node.id : a.parent.id;
    const pb = b.type === 'node' ? b.node.id : b.parent.id;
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
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = cam.targetOffsetX;
    }
  }

  // ==========================================================================
  // 3. HEARTBEAT + ELECTRIC SPARK PHYSIOLOGY
  // ==========================================================================
  function getHeartOrigin() {
    const heart = nodes.find(n => n.id === 'stage-1') || nodes[0] || { x: 0, y: 0 };
    return { x: heart.x, y: heart.y };
  }

  function getPointPulseMetrics(wx, wy, wallSec, isLocked) {
    const origin = getHeartOrigin();
    const dist = Math.hypot(wx - origin.x, wy - origin.y);
    const tCycle = wallSec % BEAT_PERIOD;
    const tArrival = 0.08 + dist / WAVE_SPEED;
    const dt = tCycle - tArrival;

    let pulseIntensity = 0;
    let electricJolt = 0;

    if (dt >= 0 && dt < 0.96) {
      // انقباض وتمدد كحجرة القلب ثم تلاشي ناعم
      const norm = dt / 0.96;
      pulseIntensity = Math.sin(Math.PI * Math.pow(norm, 0.72));
    }
    if (dt >= 0 && dt < 0.34) {
      // لمسة شرارة كهربائية سريعة ولطيفة لحظة وصول الموجة
      electricJolt = Math.sin(Math.PI * (dt / 0.34));
    }

    const calmFactor = (deepDiveOpen ? 0.25 : 1) * (isLocked ? 0.18 : 1);
    return {
      tCycle,
      tArrival,
      pulseIntensity: pulseIntensity * calmFactor,
      electricJolt: electricJolt * calmFactor
    };
  }

  // ==========================================================================
  // 4. TOP CAPSULE LENSES, PATHWAYS DROPDOWN & PATHWAY BUILDER
  // ==========================================================================
  function renderLensBar() {
    if (!lensGroupEl) return;
    const itemsHtml = [
      `<button class="cap-pill-btn${activeLens === 'all' ? ' active' : ''}" data-lens="all" type="button" title="إظهار كافة الروابط والعقد">الكل</button>`
    ];
    DATA.linkCategories.forEach(cat => {
      itemsHtml.push(`
        <button class="cap-pill-btn${activeLens === cat.id ? ' active' : ''}" data-lens="${cat.id}" type="button" title="${escapeHtml(cat.label + ' — ' + cat.desc)}">
          <span class="lens-dot" style="background:${cat.color};"></span>
          <span>${escapeHtml(cat.shortLabel || cat.label)}</span>
        </button>
      `);
    });
    lensGroupEl.innerHTML = itemsHtml.join('');

    lensGroupEl.querySelectorAll('[data-lens]').forEach(btn => {
      btn.addEventListener('click', () => {
        setLens(btn.getAttribute('data-lens'));
      });
    });
  }

  function renderPathwaysMenu() {
    if (!pwListEl) return;
    pwListEl.innerHTML = pathways.map(pw => {
      const count = pw.isOnboardingDeck
        ? DATA.onboardingDeck.cards.length
        : (pw.nodeIds || []).filter(id => nodes.some(n => n.id === id)).length;
      return `
        <button class="pw-item" data-pw-id="${escapeHtml(pw.id)}" type="button">
          <div>
            <div class="pw-item-title">${escapeHtml(pw.title)}</div>
            <div class="pw-item-sub">${escapeHtml(pw.subtitle || '')}</div>
          </div>
          <span class="pw-item-count">${toAr(count)} بطاقات</span>
        </button>
      `;
    }).join('');

    pwListEl.querySelectorAll('[data-pw-id]').forEach(btn => {
      const pid = btn.getAttribute('data-pw-id');
      btn.addEventListener('mouseenter', () => {
        previewPathwayId = pid;
      });
      btn.addEventListener('mouseleave', () => {
        if (previewPathwayId === pid) previewPathwayId = null;
      });
      btn.addEventListener('click', () => {
        closePathwaysDropdown();
        openPathwayDeck(pid, 0);
      });
    });
  }

  function togglePathwaysDropdown(forceState) {
    if (!pathwaysDropEl || !pathwaysBtnEl) return;
    const next = typeof forceState === 'boolean' ? forceState : !pathwaysDropEl.classList.contains('open');
    if (next) renderPathwaysMenu();
    pathwaysDropEl.classList.toggle('open', next);
    pathwaysBtnEl.classList.toggle('active', next);
  }

  function closePathwaysDropdown() {
    togglePathwaysDropdown(false);
    previewPathwayId = null;
  }

  function startPathwayBuilder() {
    closePathwaysDropdown();
    closeDeepDive();
    closeDrawer();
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
    if (idx !== -1) {
      pathwayBuilder.selectedIds.splice(idx, 1);
    } else {
      pathwayBuilder.selectedIds.push(node.id);
    }
    syncPathwayBuilderUI();
  }

  function syncPathwayBuilderUI() {
    const countEl = document.getElementById('pbb-count-txt');
    if (countEl) {
      countEl.textContent = `اختر العُقد بالترتيب (${toAr(pathwayBuilder.selectedIds.length)} مختارة):`;
    }

    nodes.forEach(n => {
      const el = nodeEls.get(n.id);
      if (!el) return;
      const oldBadge = el.querySelector('.pathway-step-badge');
      if (oldBadge) oldBadge.remove();

      if (pathwayBuilder.active) {
        const idx = pathwayBuilder.selectedIds.indexOf(n.id);
        if (idx !== -1) {
          const badge = document.createElement('span');
          badge.className = 'pathway-step-badge';
          badge.textContent = toAr(idx + 1);
          const wrap = el.querySelector('.n-core-wrap');
          if (wrap) wrap.appendChild(badge);
        }
      }
    });
  }

  function commitCustomPathway() {
    if (pathwayBuilder.selectedIds.length < 2) return;
    const inp = document.getElementById('pbb-title-input');
    const rawTitle = inp ? inp.value.trim() : '';
    const title = rawTitle || `مسار ذهني مخصص (${toAr(pathways.length + 1)})`;
    const pwId = 'path-custom-' + Date.now();
    const chosenIds = pathwayBuilder.selectedIds.slice();

    const newPw = {
      id: pwId,
      title,
      subtitle: `مسار متسلسل يربط ${toAr(chosenIds.length)} عُقد استراتيجية للقراءة المتراكبة`,
      nodeIds: chosenIds
    };
    pathways.push(newPw);

    // غرس عقدة مسار موازية واضحة في الفضاء مرتبطة بأول عقدة في المسار
    const firstNode = nodes.find(n => n.id === chosenIds[0]);
    if (firstNode) {
      const hubNode = {
        id: 'hub-' + Date.now(),
        tier: 'pathway-hub',
        pathwayId: pwId,
        title,
        kind: `مسار قراءة متراكب • ${toAr(chosenIds.length)} بطاقات`,
        x: Math.round(firstNode.x + 95),
        y: Math.round(firstNode.y - 145),
        weight: 1.18,
        summary: newPw.subtitle
      };
      nodes.push(hubNode);
      links.push({
        id: 'lk-hub-' + Date.now(),
        from: hubNode.id,
        to: firstNode.id,
        cat: 'synaptic',
        note: 'بوابة فتح المسار الذهني المتسلسل'
      });
    }

    cancelPathwayBuilder();
    saveState();
    buildNodeDomElements();
    syncNodeVisualClasses();
    renderPathwaysMenu();
    openPathwayDeck(pwId, 0);
  }

  // ==========================================================================
  // 5. BUILD DOM ELEMENTS FOR NODES & SUBNODES (Abstract Minimalist Tiers)
  // ==========================================================================
  function buildNodeDomElements() {
    if (!domLayerEl) return;
    domLayerEl.innerHTML = '';
    nodeEls.clear();

    nodes.forEach(n => {
      const tier = n.tier || 'detail';
      const el = document.createElement('div');
      el.className = `neural-node tier-${tier}${n.locked ? ' is-locked' : ''}`;
      el.dataset.nodeId = n.id;

      const hasVideo = (n.attachments || []).some(a => a.type === 'video');
      const isCentral = tier === 'central-crystal';

      const enterPillHtml = (isCentral && !n.locked)
        ? `<button class="central-enter-pill" type="button">ادخل للإطلاع على كافة تفاصيل العقدة ⟵</button>`
        : '';

      const lockedWhisperHtml = n.locked
        ? `<div class="locked-stage-whisper">${escapeHtml(n.lockReason || 'مرحلة مغلقة منهجياً في الوقت الحالي')}</div>`
        : '';

      const stageCodeHtml = (isCentral && n.stageNumber)
        ? `<div style="margin-bottom:4px;"><span class="crystal-stage-code">${escapeHtml(n.stageNumber)} — ٠٤</span></div>`
        : '';

      el.innerHTML = `
        ${enterPillHtml}
        ${lockedWhisperHtml}
        <div class="n-core-wrap">
          <div class="n-core">
            <span class="n-core-nucleus"></span>
          </div>
          ${!n.locked ? '<button class="n-port" type="button" title="اسحب لربط هذه النقطة بأي نقطة أخرى">+</button>' : ''}
          ${hasVideo ? '<span class="n-media-spark" title="تتضمن عروضاً مرئية قابلة للتشغيل"></span>' : ''}
        </div>
        <div class="n-caption">
          ${stageCodeHtml}
          <div class="n-title">${escapeHtml(n.title)}</div>
          <div class="n-kind">${escapeHtml(n.kind || '')}</div>
        </div>
      `;

      // الزر الذكي فوق العقدة المركزية يفتح الغوص العميق فوراً
      const enterPill = el.querySelector('.central-enter-pill');
      if (enterPill) {
        enterPill.addEventListener('pointerdown', e => {
          e.stopPropagation();
        });
        enterPill.addEventListener('click', e => {
          e.stopPropagation();
          openDeepDiveForNode(n.id);
        });
      }

      const portBtn = el.querySelector('.n-port');
      if (portBtn) {
        portBtn.addEventListener('pointerdown', e => {
          e.stopPropagation();
          e.preventDefault();
          beginLinkDrag(n.id, e.clientX, e.clientY);
        });
      }

      el.addEventListener('mouseenter', () => {
        hoveredEndpointId = n.id;
        if (n.tier === 'pathway-hub' && n.pathwayId) {
          previewPathwayId = n.pathwayId;
        }
      });

      el.addEventListener('mouseleave', () => {
        if (hoveredEndpointId === n.id) hoveredEndpointId = null;
        if (n.tier === 'pathway-hub' && previewPathwayId === n.pathwayId) {
          previewPathwayId = null;
        }
      });

      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        if (e.target.closest('.central-enter-pill') || e.target.closest('.n-port')) return;
        e.stopPropagation();

        if (!n.locked && (e.shiftKey || linkModeActive)) {
          e.preventDefault();
          beginLinkDrag(n.id, e.clientX, e.clientY);
          return;
        }

        nodeDrag = {
          node: n,
          el,
          startX: e.clientX,
          startY: e.clientY,
          origX: n.x,
          origY: n.y,
          moved: false
        };
      });

      domLayerEl.appendChild(el);
      nodeEls.set(n.id, el);
    });

    rebuildSubnodeDomElements();
    syncPathwayBuilderUI();
  }

  function rebuildSubnodeDomElements() {
    subnodeEls.forEach(item => item.el.remove());
    subnodeEls = [];

    if (!selectedNodeId) return;
    const parent = nodes.find(n => n.id === selectedNodeId);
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
      el.innerHTML = `
        <span class="sn-pin"></span>
        <span class="sn-label">${escapeHtml(sub.title)}</span>
        <button class="sn-port" type="button" title="اسحب لربط هذه النقطة الفرعية بأي نقطة أخرى">+</button>
      `;

      const port = el.querySelector('.sn-port');
      port.addEventListener('pointerdown', e => {
        e.stopPropagation();
        e.preventDefault();
        beginLinkDrag(sub.id, e.clientX, e.clientY);
      });

      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.stopPropagation();
        if (e.shiftKey || linkModeActive) {
          e.preventDefault();
          beginLinkDrag(sub.id, e.clientX, e.clientY);
        }
      });

      el.addEventListener('click', e => {
        e.stopPropagation();
        if (quickConnectFromId && quickConnectFromId !== sub.id) {
          const fromPos = getEndpointWorldPos(quickConnectFromId);
          const toPos = getEndpointWorldPos(sub.id);
          const s1 = worldToScreen(fromPos.x, fromPos.y);
          const s2 = worldToScreen(toPos.x, toPos.y);
          openLinkCategoryPicker(quickConnectFromId, sub.id, (s1.x + s2.x) * 0.5, (s1.y + s2.y) * 0.5);
          quickConnectFromId = null;
          updateHintText();
          return;
        }
        highlightedSubId = sub.id;
        syncSubnodeHighlight();
        if (sideDrawerOpen && drawerEl) {
          const card = drawerEl.querySelector(`[data-drawer-sub="${sub.id}"]`);
          if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        } else if (parent.tier === 'central-crystal') {
          openDeepDiveForNode(parent.id);
        }
      });

      el.addEventListener('mouseenter', () => {
        hoveredEndpointId = sub.id;
        highlightedSubId = sub.id;
        syncSubnodeHighlight();
      });
      el.addEventListener('mouseleave', () => {
        if (hoveredEndpointId === sub.id) hoveredEndpointId = null;
        highlightedSubId = null;
        syncSubnodeHighlight();
      });

      domLayerEl.appendChild(el);
      subnodeEls.push({
        sub,
        parent,
        angleRad,
        side,
        el
      });
    });
  }

  function syncSubnodeHighlight() {
    subnodeEls.forEach(item => {
      item.el.classList.toggle('highlighted', item.sub.id === highlightedSubId);
    });
    if (drawerEl) {
      drawerEl.querySelectorAll('[data-drawer-sub]').forEach(card => {
        card.classList.toggle('highlighted', card.getAttribute('data-drawer-sub') === highlightedSubId);
      });
    }
  }

  function syncNodeVisualClasses() {
    const connectedPeers = new Set();
    if (selectedNodeId) {
      links.forEach(lk => {
        if (activeLens !== 'all' && lk.cat !== activeLens) return;
        const peer = peerNodeIdFor(lk, selectedNodeId);
        if (peer) connectedPeers.add(peer);
      });
    }

    const lensParticipatingNodes = new Set();
    if (activeLens !== 'all') {
      links.forEach(lk => {
        if (lk.cat === activeLens) {
          const a = findEndpointMeta(lk.from);
          const b = findEndpointMeta(lk.to);
          if (a) lensParticipatingNodes.add(a.type === 'node' ? a.node.id : a.parent.id);
          if (b) lensParticipatingNodes.add(b.type === 'node' ? b.node.id : b.parent.id);
        }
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
        if (selectedNodeId) {
          dimmed = !isSel && !isPeer;
        } else if (activeLens !== 'all') {
          dimmed = !lensParticipatingNodes.has(n.id);
        }
      }

      el.classList.toggle('selected', isSel);
      el.classList.toggle('connected-peer', isPeer);
      el.classList.toggle('dimmed', dimmed && !isTarget);
      el.classList.toggle('link-target', Boolean(isTarget));
    });

    subnodeEls.forEach(item => {
      const isTarget = linkDrag && linkDrag.snapTargetId === item.sub.id;
      item.el.classList.toggle('link-target', Boolean(isTarget));
    });
  }

  // ==========================================================================
  // 6. TIER-SPECIFIC NODE CLICK DISPATCHER
  // ==========================================================================
  function handleNodeClick(node) {
    if (!node) return;
    closePathwaysDropdown();

    // ١. إذا كنا في وضع بناء مسار جديد: أضف/احذف العقدة في التسلسل
    if (pathwayBuilder.active) {
      toggleNodeInPathwayBuilder(node);
      return;
    }

    // ٢. إذا كانت العقدة من المراحل المغلقة منهجياً (٢، ٣، ٤): اعرض همس السبب بهدوء دون فتح بطاقة
    if (node.locked) {
      const el = nodeEls.get(node.id);
      nodes.forEach(other => {
        const oEl = nodeEls.get(other.id);
        if (oEl && other.id !== node.id) oEl.classList.remove('locked-peek');
      });
      if (el) {
        el.classList.add('locked-peek');
        if (lockedPeekTimer) clearTimeout(lockedPeekTimer);
        lockedPeekTimer = setTimeout(() => {
          el.classList.remove('locked-peek');
        }, 3600);
      }
      cam.targetX = node.x * 0.65;
      cam.targetY = node.y * 0.65;
      return;
    }

    // ٣. إذا كانت عقدة مسار موازية (Pathway Hub): افتح رزمة المسار المتراكبة في وسط الشاشة المغبشة فوراً
    if (node.tier === 'pathway-hub' && node.pathwayId) {
      focusNodeOnCanvasOnly(node.id);
      openPathwayDeck(node.pathwayId, 0);
      return;
    }

    // ٤. إذا كانت عقدة بلورية مركزية (Central Crystal): لا تفتح كرتها فوراً!
    // تضيء كافة أعصابها وتفريعاتها وتُظهر الزر الذكي العائم فوق عنوانها
    if (node.tier === 'central-crystal') {
      closeDrawerOnly();
      focusNodeOnCanvasOnly(node.id);
      updateHintText();
      return;
    }

    // ٥. إذا كانت بطاقة مختارة للغوص العميق الفوري (deepDive: true): تفتح وسط الشاشة وتغبش الخلفية
    if (node.deepDive) {
      closeDrawerOnly();
      focusNodeOnCanvasOnly(node.id);
      openDeepDiveForNode(node.id);
      return;
    }

    // ٦. باقي العُقد التفصيلية وعقد القواعد الصافية: تفتح في اللوح الزجاجي الجانبي مع زر للتوسيط والغوص
    openSideDrawerForNode(node.id);
  }

  function focusNodeOnCanvasOnly(nodeId, instant) {
    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;
    selectedNodeId = node.id;
    highlightedSubId = null;
    bloomAnim = instant ? 1 : 0.05;
    rebuildSubnodeDomElements();

    cam.targetOffsetX = 0;
    cam.targetX = node.x;
    cam.targetY = node.y;
    if (cam.targetZoom < 0.84) cam.targetZoom = 0.90;

    if (instant) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = 0;
    }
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
  // 7. DEEP-DIVE MODE & STACKED FROSTED GLASS CARDS ENGINE
  // ==========================================================================
  function nodeToDeckCard(node, index, total, customKickerPrefix) {
    const rawParas = String(node.summary || '')
      .split(/\n+/)
      .map(s => s.trim())
      .filter(Boolean);
    const lead = rawParas[0] || '';
    const body = rawParas.slice(1);
    const prefix = customKickerPrefix || (node.kind || 'بطاقة تفصيلية');

    return {
      id: 'dc-' + node.id,
      nodeId: node.id,
      kicker: total > 1
        ? `المحطة ${toAr(String(index + 1).padStart(2, '0'))} / ${toAr(String(total).padStart(2, '0'))} • ${prefix}`
        : prefix,
      title: node.title,
      lead,
      body,
      axiom: node.axiom || '',
      subnodes: clone(node.subnodes || []),
      attachments: clone(node.attachments || [])
    };
  }

  function openOnboardingDeck(startIndex) {
    closePathwaysDropdown();
    closeDrawerOnly();
    const anchorIds = ['stage-1', 'n-wing-sharia', 'stage-2', 'n-wing-policies'];
    const cards = DATA.onboardingDeck.cards.map((c, idx) => ({
      id: c.id,
      nodeId: anchorIds[idx] || 'stage-1',
      kicker: c.kicker,
      title: c.title,
      lead: c.lead,
      body: c.body || [],
      axiom: c.axiom || '',
      subnodes: [],
      attachments: []
    }));

    activeDeck = {
      title: DATA.onboardingDeck.title,
      originNodeId: 'stage-1',
      pathwayId: 'path-intro',
      cards,
      index: clamp(startIndex || 0, 0, Math.max(0, cards.length - 1))
    };
    presentActiveDeck(true);
  }

  function openPathwayDeck(pathwayId, startIndex) {
    const pw = pathways.find(p => p.id === pathwayId);
    if (!pw) return;
    if (pw.isOnboardingDeck) {
      openOnboardingDeck(startIndex || 0);
      return;
    }

    closePathwaysDropdown();
    closeDrawerOnly();

    const validNodes = (pw.nodeIds || [])
      .map(id => nodes.find(n => n.id === id))
      .filter(Boolean);
    if (!validNodes.length) return;

    const cards = validNodes.map((n, idx) => nodeToDeckCard(n, idx, validNodes.length, n.kind));
    activeDeck = {
      title: pw.title,
      originNodeId: validNodes[0].id,
      pathwayId: pw.id,
      cards,
      index: clamp(startIndex || 0, 0, cards.length - 1)
    };
    presentActiveDeck(true);
  }

  function openDeepDiveForNode(nodeId) {
    const mainNode = nodes.find(n => n.id === nodeId);
    if (!mainNode || mainNode.locked) return;

    closePathwaysDropdown();
    closeDrawerOnly();

    // تجميع البطاقة الرئيسية وتحتها في الرزمة المتراكبة أهم العُقد المتفرعة أو المرتبطة بها مباشرة
    const deckNodes = [mainNode];
    links.forEach(lk => {
      const peerId = peerNodeIdFor(lk, mainNode.id);
      if (!peerId) return;
      const peer = nodes.find(n => n.id === peerId);
      if (!peer || peer.locked || peer.tier === 'pathway-hub') return;
      if (!deckNodes.some(dn => dn.id === peer.id) && deckNodes.length < 6) {
        deckNodes.push(peer);
      }
    });

    const cards = deckNodes.map((n, idx) =>
      nodeToDeckCard(
        n,
        idx,
        deckNodes.length,
        idx === 0 ? (n.kind || 'العقدة المختارة') : `امتداد مرتبط • ${n.kind || 'تفصيل'}`
      )
    );

    activeDeck = {
      title: mainNode.title,
      originNodeId: mainNode.id,
      pathwayId: null,
      cards,
      index: 0
    };
    presentActiveDeck(true);
  }

  function presentActiveDeck(initialOpen) {
    if (!deepDiveOverlayEl || !activeDeck.cards.length) return;
    deepDiveOpen = true;
    workspaceEl.classList.add('deep-dive-open');
    deepDiveOverlayEl.classList.add('open');
    renderActiveDeckCard(!initialOpen);
  }

  function stepDeck(delta) {
    if (!deepDiveOpen || !activeDeck.cards.length) return;
    const nextIdx = activeDeck.index + delta;
    if (nextIdx < 0 || nextIdx >= activeDeck.cards.length) return;
    activeDeck.index = nextIdx;
    renderActiveDeckCard(true);
  }

  function goToDeckIndex(idx) {
    if (!deepDiveOpen || idx < 0 || idx >= activeDeck.cards.length || idx === activeDeck.index) return;
    activeDeck.index = idx;
    renderActiveDeckCard(true);
  }

  function renderActiveDeckCard(animateStep) {
    const card = activeDeck.cards[activeDeck.index];
    if (!card) return;

    if (ddContextLabelEl) {
      ddContextLabelEl.textContent = activeDeck.title;
    }

    // تحريك الكاميرا بهدوء خلف الزجاج المغبش نحو العقدة المقابلة للبطاقة المفتوحة
    if (card.nodeId) {
      const bgNode = nodes.find(n => n.id === card.nodeId);
      if (bgNode) {
        if (!bgNode.locked) {
          selectedNodeId = bgNode.id;
          bloomAnim = 1;
          rebuildSubnodeDomElements();
          syncNodeVisualClasses();
        }
        cam.targetOffsetX = 0;
        cam.targetX = bgNode.x;
        cam.targetY = bgNode.y;
      }
    }

    const bodyHtml = (card.body || [])
      .map(p => `<p class="dd-body-p">${escapeHtml(p)}</p>`)
      .join('');

    const axiomHtml = card.axiom
      ? `<div class="dd-axiom-box">${escapeHtml(card.axiom)}</div>`
      : '';

    const subnodesHtml = (card.subnodes && card.subnodes.length)
      ? `
        <div class="dd-subnodes-grid">
          ${card.subnodes.map((sn, idx) => `
            <div class="dd-sub-chip">
              <div class="dd-sub-chip-title">${toAr(idx + 1)}. ${escapeHtml(sn.title)}</div>
              <div class="dd-sub-chip-note">${escapeHtml(sn.note || '')}</div>
            </div>
          `).join('')}
        </div>
      `
      : '';

    const videos = (card.attachments || []).filter(a => a.type === 'video');
    const docs = (card.attachments || []).filter(a => a.type !== 'video');

    const videosHtml = videos.length
      ? `
        <div class="dd-video-grid">
          ${videos.map(v => {
            const resolved = resolveAssetPath(v.path);
            return `
              <div class="video-card">
                <video controls preload="metadata" playsinline src="${resolved}"></video>
                <div class="video-card-cap">
                  <span>${escapeHtml(v.label)}</span>
                  <a href="${resolved}" target="_blank" rel="noopener" style="color:var(--electric-blue);text-decoration:none;font-size:11px;">فتح مستقل ↗</a>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `
      : '';

    const docsHtml = docs.length
      ? `
        <div class="dd-attachments-row">
          ${docs.map(d => {
            const resolved = resolveAssetPath(d.path);
            return `
              <a class="dd-att-pill" href="${resolved}" target="_blank" rel="noopener">
                <span>${escapeHtml(d.label)}</span>
                <span style="color:var(--electric-blue);">↗</span>
              </a>
            `;
          }).join('')}
        </div>
      `
      : '';

    ddCardScrollEl.innerHTML = `
      <div class="dd-kicker">${escapeHtml(card.kicker)}</div>
      <h2 class="dd-title">${escapeHtml(card.title)}</h2>
      ${card.lead ? `<p class="dd-lead">${escapeHtml(card.lead)}</p>` : ''}
      ${bodyHtml}
      ${axiomHtml}
      ${subnodesHtml}
      ${videosHtml}
      ${docsHtml}
    `;
    ddCardScrollEl.scrollTop = 0;

    if (animateStep && ddPrimaryCardEl) {
      ddPrimaryCardEl.classList.remove('card-stepping');
      void ddPrimaryCardEl.offsetWidth;
      ddPrimaryCardEl.classList.add('card-stepping');
    }

    // نقاط التقدم وأزرار السابق/التالي
    const total = activeDeck.cards.length;
    ddDotsEl.innerHTML = activeDeck.cards.map((_, i) => `
      <button class="dd-dot${i === activeDeck.index ? ' active' : ''}" data-dd-idx="${i}" type="button" aria-label="بطاقة ${i + 1}"></button>
    `).join('');

    ddDotsEl.querySelectorAll('[data-dd-idx]').forEach(dot => {
      dot.addEventListener('click', () => {
        goToDeckIndex(parseInt(dot.getAttribute('data-dd-idx'), 10));
      });
    });

    ddPrevBtnEl.disabled = activeDeck.index <= 0;
    if (activeDeck.index < total - 1) {
      ddNextBtnEl.textContent = 'البطاقة التالية ⟵';
      ddNextBtnEl.onclick = () => stepDeck(1);
    } else {
      ddNextBtnEl.textContent = 'إغلاق والعودة للعُقد العصبية ✕';
      ddNextBtnEl.onclick = () => closeDeepDive();
    }

    // بناء الرزمة الزجاجية المتراكبة أسفل البطاقة الرئيسية (Stacked Peek Cards)
    const remaining = activeDeck.cards.slice(activeDeck.index + 1, activeDeck.index + 4);
    if (!remaining.length) {
      ddPeekWrapEl.innerHTML = '';
    } else {
      ddPeekWrapEl.innerHTML = remaining.map((rc, rIdx) => {
        const tierNum = rIdx + 1;
        return `
          <div class="dd-peek-card peek-${tierNum}" data-peek-target="${activeDeck.index + 1 + rIdx}">
            <div class="dd-peek-head">
              <div>
                <div class="dd-peek-kicker">${escapeHtml(rc.kicker)}</div>
                ${tierNum === 1 ? `<div class="dd-peek-title">${escapeHtml(rc.title)}</div>` : ''}
              </div>
              ${tierNum === 1 ? `<span class="dd-peek-hint">اسحب للأعلى أو اضغط للقراءة ↑</span>` : ''}
            </div>
          </div>
        `;
      }).join('');

      ddPeekWrapEl.querySelectorAll('[data-peek-target]').forEach(pk => {
        pk.addEventListener('click', () => {
          const targetIdx = parseInt(pk.getAttribute('data-peek-target'), 10);
          goToDeckIndex(targetIdx);
        });
      });
    }
  }

  function closeDeepDive() {
    if (!deepDiveOpen) return;
    const wasOnboarding = activeDeck.pathwayId === 'path-intro';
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
  // 8. SIDE FROSTED GLASS DRAWER (مع زر التوسيط والغوص العميق)
  // ==========================================================================
  function openSideDrawerForNode(nodeId, opts) {
    const options = opts || {};
    const node = nodes.find(n => n.id === nodeId);
    if (!node || node.locked) return;

    closeDeepDive();
    selectedNodeId = node.id;
    sideDrawerOpen = true;
    highlightedSubId = null;
    bloomAnim = options.instant ? 1 : 0.05;

    rebuildSubnodeDomElements();
    renderDetailDrawer();
    drawerEl.classList.add('open');
    workspaceEl.classList.add('drawer-open');

    cam.targetOffsetX = W > 960 ? 195 : 0;
    cam.targetX = node.x;
    cam.targetY = node.y;
    if (cam.targetZoom < 0.86) cam.targetZoom = 0.92;

    if (options.instant) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = cam.targetOffsetX;
    }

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

  function attachmentTypeLabel(type) {
    if (type === 'video') return 'عرض مرئي حركي';
    if (type === 'image') return 'صورة توثيقية';
    if (type === 'pdf') return 'وثيقة مصورة معتمدة';
    if (type === 'doc') return 'مذكرة نصية تفصيلية';
    return 'مرجع ومرفق';
  }

  function renderDetailDrawer() {
    const node = nodes.find(n => n.id === selectedNodeId);
    if (!node || !drawerEl) return;

    const atts = node.attachments || [];
    const subs = node.subnodes || [];
    const nodeLinks = links.filter(lk => linkTouchesNode(lk, node.id));

    const mediaHtml = atts.map((att, idx) => {
      const resolved = resolveAssetPath(att.path);
      if (att.type === 'video') {
        return `
          <div class="video-card">
            <video controls preload="metadata" playsinline src="${resolved}"></video>
            <div class="video-card-cap">
              <span>${escapeHtml(att.label)}</span>
              <a href="${resolved}" target="_blank" rel="noopener" style="color:var(--electric-blue);text-decoration:none;font-size:11px;">فتح مستقل ↗</a>
            </div>
          </div>
        `;
      }
      if (att.type === 'image') {
        return `
          <div class="image-card">
            <a href="${resolved}" target="_blank" rel="noopener">
              <img src="${resolved}" alt="${escapeHtml(att.label)}" />
            </a>
            <div class="video-card-cap">
              <span>${escapeHtml(att.label)}</span>
            </div>
          </div>
        `;
      }
      return `
        <a class="attachment-row" href="${resolved}" target="_blank" rel="noopener" data-att-idx="${idx}">
          <div class="att-meta">
            <span class="att-type-tag">${attachmentTypeLabel(att.type)}</span>
            <span class="att-label">${escapeHtml(att.label)}</span>
          </div>
          <span class="att-arrow">↗</span>
        </a>
      `;
    }).join('');

    const subnodesHtml = subs.map((sn, i) => `
      <div class="subnode-card" data-drawer-sub="${escapeHtml(sn.id)}">
        <div class="subnode-card-head">
          <span class="subnode-card-title">${escapeHtml(sn.title)}</span>
          <span class="subnode-card-num">${toAr(String(i + 1).padStart(2, '0'))}</span>
        </div>
        <div class="subnode-card-note">${escapeHtml(sn.note || '')}</div>
      </div>
    `).join('');

    const connectionsHtml = nodeLinks.length
      ? nodeLinks.map(lk => {
          const cat = getCategory(lk.cat);
          const peerId = peerNodeIdFor(lk, node.id);
          const peerNode = nodes.find(n => n.id === peerId);
          const peerTitle = peerNode ? peerNode.title : 'نقطة مرتبطة';
          return `
            <div class="conn-card" data-jump-node="${escapeHtml(peerId || '')}">
              <div>
                <div class="conn-cat-line" style="color:${cat.color};">
                  <span class="lens-dot" style="background:${cat.color};opacity:1;"></span>
                  <span>${escapeHtml(cat.label)}</span>
                </div>
                <div class="conn-peer-title">${escapeHtml(peerTitle)}</div>
                ${lk.note ? `<div class="conn-note">${escapeHtml(lk.note)}</div>` : ''}
              </div>
              <button class="conn-del-btn" data-del-link="${escapeHtml(lk.id)}" type="button" title="فك هذه الرابطة">✕</button>
            </div>
          `;
        }).join('')
      : `<div style="font-size:12px;color:var(--ink-whisper);">لا توجد روابط مضافة بعد — اسحب من علامة (+) لربطها بأي عقدة أخرى.</div>`;

    drawerEl.innerHTML = `
      <div class="drawer-topbar">
        <span class="drawer-kind-badge">${escapeHtml(node.kind || 'نقطة عصبية')}</span>
        <div class="drawer-top-actions">
          <button id="drawer-btn-center-expand" class="drawer-center-expand-btn" type="button" title="توسيط البطاقة في وسط الشاشة المغبشة لقراءة مركزة">توسيط وغوص عميق ⤢</button>
          <button id="drawer-btn-quick-link" class="drawer-mini-btn" type="button">ربط ☍</button>
          <button id="drawer-btn-close" class="drawer-close-btn" type="button" title="إغلاق والعودة للعقد">✕</button>
        </div>
      </div>

      <div class="drawer-scroll">
        <div>
          <h2 class="drawer-node-title">${escapeHtml(node.title)}</h2>
          <p class="drawer-summary-text">${escapeHtml(node.summary || '')}</p>
          ${node.axiom ? `<div class="drawer-axiom-callout">${escapeHtml(node.axiom)}</div>` : ''}
          <button id="btn-toggle-edit-summary" class="drawer-inline-edit-btn" type="button">+ تحرير النص أو نمط الفتح</button>

          <div id="form-edit-summary" class="inline-drawer-form">
            <input id="edit-node-title" class="idf-input" type="text" value="${escapeHtml(node.title)}" />
            <textarea id="edit-node-summary" class="idf-textarea">${escapeHtml(node.summary || '')}</textarea>
            <label style="display:flex;align-items:center;gap:7px;font-size:11.5px;color:var(--ink-body);cursor:pointer;">
              <input id="edit-node-deepdive" type="checkbox" ${node.deepDive ? 'checked' : ''} />
              <span>فتح فوري في وضع الغوص العميق وسط الشاشة المغبشة</span>
            </label>
            <div class="idf-actions">
              <button id="cancel-edit-summary" class="drawer-mini-btn" type="button">إلغاء</button>
              <button id="save-edit-summary" class="btn-calm-enter" type="button" style="padding:5px 14px;font-size:11px;">حفظ التعديل</button>
            </div>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-sec-head">
            <span class="drawer-sec-title">الوسائط والمرفقات المعتمدة</span>
            <button id="btn-toggle-add-att" class="drawer-mini-btn" type="button">+ إرفاق</button>
          </div>
          <div class="media-stack">
            ${mediaHtml || '<div style="font-size:12px;color:var(--ink-whisper);">لا توجد مرفقات مسجلة بعد.</div>'}
          </div>

          <div id="form-add-att" class="inline-drawer-form">
            <input id="att-label-input" class="idf-input" type="text" placeholder="عنوان المرفق أو الفيديو…" />
            <input id="att-path-input" class="idf-input" type="text" placeholder="مسار الملف أو اختر من جهازك أدناه" />
            <label class="drawer-mini-btn" style="text-align:center;cursor:pointer;">
              <span>اختيار ملف من الجهاز</span>
              <input id="att-file-picker" type="file" accept="image/*,video/*,.pdf,.doc,.docx,.md" style="display:none;" />
            </label>
            <div class="idf-actions">
              <button id="cancel-add-att" class="drawer-mini-btn" type="button">إلغاء</button>
              <button id="save-add-att" class="btn-calm-enter" type="button" style="padding:5px 14px;font-size:11px;">إضافة</button>
            </div>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-sec-head">
            <span class="drawer-sec-title">النقاط المندرجة (${toAr(subs.length)})</span>
            <button id="btn-toggle-add-sub" class="drawer-mini-btn" type="button">+ نقطة مندرجة</button>
          </div>
          <div class="subnodes-stack">
            ${subnodesHtml || '<div style="font-size:12px;color:var(--ink-whisper);">يمكنك إضافة تفريعات تدور حول العقدة في الفضاء.</div>'}
          </div>

          <div id="form-add-sub" class="inline-drawer-form">
            <input id="sub-title-input" class="idf-input" type="text" placeholder="عنوان النقطة المندرجة…" />
            <textarea id="sub-note-input" class="idf-textarea" placeholder="تفصيلها المختصر…"></textarea>
            <div class="idf-actions">
              <button id="cancel-add-sub" class="drawer-mini-btn" type="button">إلغاء</button>
              <button id="save-add-sub" class="btn-calm-enter" type="button" style="padding:5px 14px;font-size:11px;">إدراج وتفريع</button>
            </div>
          </div>
        </div>

        <div class="drawer-section">
          <div class="drawer-sec-head">
            <span class="drawer-sec-title">الروابط مع العُقد الأخرى (${toAr(nodeLinks.length)})</span>
            <span class="drawer-sec-count">اضغط للانتقال</span>
          </div>
          <div class="connections-stack">
            ${connectionsHtml}
          </div>
        </div>
      </div>
    `;

    bindDrawerInternalEvents(node);
  }

  function bindDrawerInternalEvents(node) {
    drawerEl.querySelector('#drawer-btn-close').addEventListener('click', () => {
      closeDrawer();
    });

    drawerEl.querySelector('#drawer-btn-center-expand').addEventListener('click', () => {
      openDeepDiveForNode(node.id);
    });

    drawerEl.querySelector('#drawer-btn-quick-link').addEventListener('click', () => {
      quickConnectFromId = node.id;
      updateHintText();
    });

    const sumForm = drawerEl.querySelector('#form-edit-summary');
    drawerEl.querySelector('#btn-toggle-edit-summary').addEventListener('click', () => {
      sumForm.classList.toggle('open');
    });
    drawerEl.querySelector('#cancel-edit-summary').addEventListener('click', () => {
      sumForm.classList.remove('open');
    });
    drawerEl.querySelector('#save-edit-summary').addEventListener('click', () => {
      const nt = drawerEl.querySelector('#edit-node-title').value.trim();
      const ns = drawerEl.querySelector('#edit-node-summary').value.trim();
      const dd = drawerEl.querySelector('#edit-node-deepdive').checked;
      if (nt) node.title = nt;
      node.summary = ns;
      node.deepDive = dd;
      saveState();
      buildNodeDomElements();
      syncNodeVisualClasses();
      renderDetailDrawer();
    });

    const attForm = drawerEl.querySelector('#form-add-att');
    const attFilePicker = drawerEl.querySelector('#att-file-picker');
    let pickedDataUrl = null;
    let pickedFileType = 'doc';

    drawerEl.querySelector('#btn-toggle-add-att').addEventListener('click', () => {
      attForm.classList.toggle('open');
    });
    drawerEl.querySelector('#cancel-add-att').addEventListener('click', () => {
      attForm.classList.remove('open');
    });

    attFilePicker.addEventListener('change', () => {
      const file = attFilePicker.files && attFilePicker.files[0];
      if (!file) return;
      const lblInput = drawerEl.querySelector('#att-label-input');
      const pathInput = drawerEl.querySelector('#att-path-input');
      if (!lblInput.value.trim()) lblInput.value = file.name.replace(/\.[^.]+$/, '');

      if (file.type.startsWith('image/')) {
        pickedFileType = 'image';
        const reader = new FileReader();
        reader.onload = ev => {
          pickedDataUrl = ev.target.result;
          pathInput.value = 'صورة مرفقة: ' + file.name;
        };
        reader.readAsDataURL(file);
      } else if (file.type.startsWith('video/')) {
        pickedFileType = 'video';
        pickedDataUrl = URL.createObjectURL(file);
        pathInput.value = file.name;
      } else {
        pickedFileType = file.name.toLowerCase().endsWith('.pdf') ? 'pdf' : 'doc';
        pickedDataUrl = URL.createObjectURL(file);
        pathInput.value = file.name;
      }
    });

    drawerEl.querySelector('#save-add-att').addEventListener('click', () => {
      const label = drawerEl.querySelector('#att-label-input').value.trim();
      const rawP = drawerEl.querySelector('#att-path-input').value.trim();
      if (!label && !rawP && !pickedDataUrl) return;

      let type = pickedDataUrl ? pickedFileType : 'doc';
      const lower = rawP.toLowerCase();
      if (!pickedDataUrl) {
        if (lower.endsWith('.mp4') || lower.endsWith('.webm')) type = 'video';
        else if (lower.endsWith('.png') || lower.endsWith('.jpg') || lower.endsWith('.jpeg') || lower.endsWith('.webp')) type = 'image';
        else if (lower.endsWith('.pdf')) type = 'pdf';
      }

      node.attachments = node.attachments || [];
      node.attachments.push({
        type,
        label: label || rawP,
        path: pickedDataUrl || rawP
      });
      saveState();
      buildNodeDomElements();
      syncNodeVisualClasses();
      renderDetailDrawer();
    });

    const subForm = drawerEl.querySelector('#form-add-sub');
    drawerEl.querySelector('#btn-toggle-add-sub').addEventListener('click', () => {
      subForm.classList.toggle('open');
    });
    drawerEl.querySelector('#cancel-add-sub').addEventListener('click', () => {
      subForm.classList.remove('open');
    });
    drawerEl.querySelector('#save-add-sub').addEventListener('click', () => {
      const st = drawerEl.querySelector('#sub-title-input').value.trim();
      const sn = drawerEl.querySelector('#sub-note-input').value.trim();
      if (!st) return;
      node.subnodes = node.subnodes || [];
      node.subnodes.push({
        id: 'sn-' + Date.now(),
        title: st,
        note: sn
      });
      saveState();
      rebuildSubnodeDomElements();
      renderDetailDrawer();
    });

    drawerEl.querySelectorAll('[data-drawer-sub]').forEach(card => {
      const sid = card.getAttribute('data-drawer-sub');
      card.addEventListener('mouseenter', () => {
        highlightedSubId = sid;
        syncSubnodeHighlight();
      });
      card.addEventListener('mouseleave', () => {
        highlightedSubId = null;
        syncSubnodeHighlight();
      });
    });

    drawerEl.querySelectorAll('[data-del-link]').forEach(delBtn => {
      delBtn.addEventListener('click', e => {
        e.stopPropagation();
        const lid = delBtn.getAttribute('data-del-link');
        links = links.filter(l => l.id !== lid);
        saveState();
        syncNodeVisualClasses();
        renderDetailDrawer();
      });
    });

    drawerEl.querySelectorAll('[data-jump-node]').forEach(card => {
      card.addEventListener('click', () => {
        const pid = card.getAttribute('data-jump-node');
        if (!pid) return;
        const target = nodes.find(n => n.id === pid);
        if (target) handleNodeClick(target);
      });
    });
  }

  // ==========================================================================
  // 9. DIRECT MOUSE-DRAG LINKING & CATEGORY PICKER
  // ==========================================================================
  function beginLinkDrag(fromId, clientX, clientY) {
    closeLinkCategoryPicker();
    linkDrag = {
      fromId,
      curScreenX: clientX,
      curScreenY: clientY,
      snapTargetId: null
    };
    canvasEl.classList.add('linking-cursor');
  }

  function findSnapEndpointAtScreen(sx, sy, excludeId) {
    let bestId = null;
    let bestDist = 46;

    for (let i = 0; i < subnodeEls.length; i++) {
      const item = subnodeEls[i];
      if (item.sub.id === excludeId) continue;
      const wp = getEndpointWorldPos(item.sub.id);
      if (!wp) continue;
      const sp = worldToScreen(wp.x, wp.y);
      const d = Math.hypot(sp.x - sx, sp.y - sy);
      if (d < bestDist) {
        bestDist = d;
        bestId = item.sub.id;
      }
    }

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.id === excludeId || n.locked) continue;
      const sp = worldToScreen(n.x, n.y);
      const d = Math.hypot(sp.x - sx, sp.y - sy);
      if (d < bestDist) {
        bestDist = d;
        bestId = n.id;
      }
    }

    return bestId;
  }

  function openLinkCategoryPicker(fromId, toId, screenX, screenY) {
    const fromMeta = findEndpointMeta(fromId);
    const toMeta = findEndpointMeta(toId);
    if (!fromMeta || !toMeta) return;

    pendingLink = { fromId, toId };

    const clampedX = clamp(screenX, 165, W - 165);
    const clampedY = clamp(screenY, 175, H - 185);
    pickerEl.style.left = `${clampedX}px`;
    pickerEl.style.top = `${clampedY}px`;

    pickerEl.querySelector('#lp-endpoints-txt').textContent = `${fromMeta.title}  ⟵  ${toMeta.title}`;
    const noteInput = pickerEl.querySelector('#lp-note-input');
    noteInput.value = '';

    const catList = pickerEl.querySelector('#lp-cat-list');
    catList.innerHTML = DATA.linkCategories.map(cat => `
      <button class="lp-cat-btn" data-pick-cat="${cat.id}" type="button">
        <span class="lp-cat-swatch" style="background:${cat.color};"></span>
        <span>
          <span class="lp-cat-name">${escapeHtml(cat.label)}</span>
          <span class="lp-cat-desc">${escapeHtml(cat.desc)}</span>
        </span>
      </button>
    `).join('');

    catList.querySelectorAll('.lp-cat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const catId = btn.getAttribute('data-pick-cat');
        const noteVal = noteInput.value.trim();
        commitLink(fromId, toId, catId, noteVal);
      });
    });

    pickerEl.classList.add('open');
  }

  function closeLinkCategoryPicker() {
    pendingLink = null;
    if (pickerEl) pickerEl.classList.remove('open');
  }

  function commitLink(fromId, toId, catId, noteVal) {
    const exists = links.find(
      l =>
        ((l.from === fromId && l.to === toId) || (l.from === toId && l.to === fromId)) &&
        l.cat === catId
    );
    if (exists) {
      if (noteVal) exists.note = noteVal;
    } else {
      links.push({
        id: 'lk-' + Date.now(),
        from: fromId,
        to: toId,
        cat: catId,
        note: noteVal || getCategory(catId).label
      });
    }
    saveState();
    closeLinkCategoryPicker();
    syncNodeVisualClasses();
    if (sideDrawerOpen && selectedNodeId) renderDetailDrawer();
  }

  // ==========================================================================
  // 10. 60FPS CANVAS RENDERING (3D Central Crystals + Heartbeat Electric Wave)
  // ==========================================================================
  function hexToRgba(hex, alpha) {
    const clean = hex.replace('#', '');
    const r = parseInt(clean.substring(0, 2), 16) || 15;
    const g = parseInt(clean.substring(2, 4), 16) || 23;
    const b = parseInt(clean.substring(4, 6), 16) || 42;
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  }

  function computeCurveControl(x1, y1, x2, y2, seedSign) {
    const mx = (x1 + x2) * 0.5;
    const my = (y1 + y2) * 0.5;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy) || 1;
    const bend = Math.min(64, dist * 0.13) * (seedSign || 1);
    return {
      cx: mx - (dy / dist) * bend,
      cy: my + (dx / dist) * bend
    };
  }

  function quadPoint(x1, y1, cx, cy, x2, y2, t) {
    const inv = 1 - t;
    return {
      x: inv * inv * x1 + 2 * inv * t * cx + t * t * x2,
      y: inv * inv * y1 + 2 * inv * t * cy + t * t * y2
    };
  }

  function renderFrame(wallSec) {
    if (!isActive || !ctx) return;

    cam.x += (cam.targetX - cam.x) * 0.095;
    cam.y += (cam.targetY - cam.y) * 0.095;
    cam.zoom += (cam.targetZoom - cam.zoom) * 0.095;
    cam.offsetX += (cam.targetOffsetX - cam.offsetX) * 0.095;

    if (selectedNodeId && bloomAnim < 1) {
      bloomAnim = Math.min(1, bloomAnim + 0.065);
    }

    ctx.clearRect(0, 0, W, H);

    // ١. الخيط الناظم الأفقي الكامن في الخلفية
    const spineY = worldToScreen(0, 0).y;
    const spineRight = W * 0.92;
    const spineLeft = W * 0.08;
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.048)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(spineRight, spineY);
    ctx.lineTo(spineLeft, spineY);
    ctx.stroke();

    const breathAmp = 4.2;
    ctx.strokeStyle = 'rgba(14, 165, 233, 0.045)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(spineRight, spineY);
    ctx.bezierCurveTo(
      W * 0.65,
      spineY + Math.sin(wallSec * 0.72) * breathAmp,
      W * 0.35,
      spineY - Math.cos(wallSec * 0.68) * breathAmp,
      spineLeft,
      spineY
    );
    ctx.stroke();
    ctx.restore();

    // ٢. رسم الأعصاب المنحنية + شرارات النبض الكهربائي الزرقاء المتنقلة من عقدة لأخرى
    ctx.save();
    for (let i = 0; i < links.length; i++) {
      const lk = links[i];
      const w1 = getEndpointWorldPos(lk.from);
      const w2 = getEndpointWorldPos(lk.to);
      if (!w1 || !w2) continue;

      const s1 = worldToScreen(w1.x, w1.y);
      const s2 = worldToScreen(w2.x, w2.y);
      const cat = getCategory(lk.cat);
      const sign = (i % 2 === 0) ? 1 : -1;
      const { cx, cy } = computeCurveControl(s1.x, s1.y, s2.x, s2.y, sign);

      const bothUnlocked = !w1.locked && !w2.locked;
      const matchesLens = activeLens === 'all' || lk.cat === activeLens;
      const touchesSel = selectedNodeId ? linkTouchesNode(lk, selectedNodeId) : false;
      const touchesHover =
        hoveredEndpointId &&
        (lk.from === hoveredEndpointId ||
          lk.to === hoveredEndpointId ||
          linkTouchesNode(lk, hoveredEndpointId));

      let alpha = bothUnlocked ? 0.19 : 0.095;
      let width = bothUnlocked ? 1.05 : 0.85;
      let showPulse = bothUnlocked;
      let showMidTag = false;

      if (selectedNodeId) {
        if (touchesSel && matchesLens) {
          alpha = 0.84;
          width = 1.8;
          showPulse = true;
        } else {
          alpha = 0.045;
          width = 0.75;
          showPulse = false;
        }
      } else if (activeLens !== 'all') {
        if (matchesLens) {
          alpha = 0.78;
          width = 1.65;
          showPulse = true;
          showMidTag = true;
        } else {
          alpha = 0.035;
          width = 0.7;
          showPulse = false;
        }
      } else if (touchesHover) {
        alpha = 0.66;
        width = 1.5;
        showPulse = true;
      }

      ctx.strokeStyle = hexToRgba(cat.color, alpha);
      ctx.lineWidth = width;
      ctx.setLineDash(!bothUnlocked ? [3, 6] : (cat.dash || []));
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.quadraticCurveTo(cx, cy, s2.x, s2.y);
      ctx.stroke();

      // أ) النقطة الضوئية الانسيابية المستمرة
      if (showPulse) {
        ctx.setLineDash([]);
        const speed = touchesSel || activeLens !== 'all' ? 0.22 : 0.11;
        const p = (wallSec * speed + i * 0.19) % 1;
        const pt = quadPoint(s1.x, s1.y, cx, cy, s2.x, s2.y, p);
        ctx.fillStyle = touchesSel ? 'rgba(14, 165, 233, 0.92)' : hexToRgba(cat.color, Math.min(0.88, alpha + 0.26));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, touchesSel ? 2.4 : 1.65, 0, Math.PI * 2);
        ctx.fill();
      }

      // ب) موجة الشرارة الكهربائية الزرقاء الدورية الخارجة من القلب عبر العصب!
      if (showPulse || (!selectedNodeId && activeLens === 'all')) {
        const m1 = getPointPulseMetrics(w1.x, w1.y, wallSec, w1.locked);
        const m2 = getPointPulseMetrics(w2.x, w2.y, wallSec, w2.locked);
        const startT = Math.min(m1.tArrival, m2.tArrival);
        const reverseDir = m2.tArrival < m1.tArrival;
        const travelDur = Math.max(0.28, Math.abs(m2.tArrival - m1.tArrival) + 0.16);
        const prog = (m1.tCycle - startT) / travelDur;

        if (prog > -0.05 && prog < 1.15) {
          const strength = (bothUnlocked ? 0.78 : 0.22) * (deepDiveOpen ? 0.28 : 1);
          if (strength > 0.05) {
            const headT = clamp(prog, 0, 1);
            const tailT = clamp(prog - 0.26, 0, 1);
            const segSteps = 7;
            const dx = s2.x - s1.x;
            const dy = s2.y - s1.y;
            const len = Math.hypot(dx, dy) || 1;
            const nx = -dy / len;
            const ny = dx / len;

            ctx.save();
            ctx.setLineDash([]);
            ctx.strokeStyle = `rgba(14, 165, 233, ${strength})`;
            ctx.lineWidth = bothUnlocked ? 1.85 : 1.1;
            ctx.lineCap = 'round';
            ctx.beginPath();
            for (let s = 0; s <= segSteps; s++) {
              const frac = tailT + (headT - tailT) * (s / segSteps);
              const u = reverseDir ? 1 - frac : frac;
              const basePt = quadPoint(s1.x, s1.y, cx, cy, s2.x, s2.y, u);
              // رعشة كهربائية دقيقة جداً في قلب الشرارة الزرقاء دون تشويش بصري
              const jitterAmp = (s > 0 && s < segSteps && bothUnlocked) ? 1.75 : 0;
              const crackle = Math.sin(wallSec * 58 + i * 3.7 + s * 2.3) * jitterAmp;
              const px = basePt.x + nx * crackle;
              const py = basePt.y + ny * crackle;
              if (s === 0) ctx.moveTo(px, py);
              else ctx.lineTo(px, py);
            }
            ctx.stroke();

            const sparkU = reverseDir ? 1 - headT : headT;
            const sparkPt = quadPoint(s1.x, s1.y, cx, cy, s2.x, s2.y, sparkU);
            ctx.fillStyle = `rgba(56, 189, 248, ${Math.min(0.96, strength + 0.18)})`;
            ctx.beginPath();
            ctx.arc(sparkPt.x, sparkPt.y, bothUnlocked ? 2.7 : 1.7, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      }

      if (showMidTag && cam.zoom > 0.68) {
        const mid = quadPoint(s1.x, s1.y, cx, cy, s2.x, s2.y, 0.5);
        const tagTxt = cat.label;
        ctx.setLineDash([]);
        ctx.font = `600 10px 'Readex Pro', 'IBM Plex Sans Arabic', sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const tw = ctx.measureText(tagTxt).width + 14;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
        ctx.beginPath();
        ctx.roundRect(mid.x - tw * 0.5, mid.y - 9, tw, 18, 9);
        ctx.fill();
        ctx.fillStyle = hexToRgba(cat.color, 0.92);
        ctx.fillText(tagTxt, mid.x, mid.y);
      }
    }
    ctx.restore();

    // ٣. خيط المسار الذهني المعاين أو قيد البناء
    const activePreviewIds = pathwayBuilder.active
      ? pathwayBuilder.selectedIds
      : (previewPathwayId
          ? ((pathways.find(p => p.id === previewPathwayId) || {}).nodeIds || [])
          : []);

    if (activePreviewIds.length >= 2) {
      ctx.save();
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.65)';
      ctx.lineWidth = 2.1;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      let started = false;
      activePreviewIds.forEach(nid => {
        const n = nodes.find(x => x.id === nid);
        if (!n) return;
        const sp = worldToScreen(n.x, n.y);
        if (!started) {
          ctx.moveTo(sp.x, sp.y);
          started = true;
        } else {
          ctx.lineTo(sp.x, sp.y);
        }
      });
      ctx.stroke();
      ctx.restore();
    }

    // ٤. رسم الفروع المدارية للعقدة المختارة
    if (selectedNodeId && subnodeEls.length > 0) {
      const parent = nodes.find(n => n.id === selectedNodeId);
      if (parent) {
        const orbitBase = parent.tier === 'central-crystal' ? SUBNODE_ORBIT_R + 34 : SUBNODE_ORBIT_R;
        const pScreen = worldToScreen(parent.x, parent.y);
        ctx.save();
        subnodeEls.forEach(item => {
          const rWorld = orbitBase * bloomAnim;
          const wx = parent.x + Math.cos(item.angleRad) * rWorld;
          const wy = parent.y + Math.sin(item.angleRad) * rWorld;
          const sScreen = worldToScreen(wx, wy);

          const isHi = item.sub.id === highlightedSubId;
          ctx.strokeStyle = isHi ? 'rgba(2, 132, 199, 0.62)' : 'rgba(15, 23, 42, 0.16)';
          ctx.lineWidth = isHi ? 1.25 : 0.85;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(pScreen.x, pScreen.y);
          ctx.lineTo(sScreen.x, sScreen.y);
          ctx.stroke();

          let anchorTransform = 'translate(-7px, -50%)';
          if (item.side === 'left') {
            anchorTransform = 'translate(calc(-100% + 7px), -50%)';
          } else if (item.side === 'top') {
            anchorTransform = 'translate(-50%, calc(-100% + 7px))';
          }

          item.el.style.opacity = bloomAnim.toFixed(3);
          item.el.style.transform = `translate3d(${sScreen.x.toFixed(1)}px, ${sScreen.y.toFixed(1)}px, 0) ${anchorTransform}`;
        });
        ctx.restore();
      }
    }

    // ٥. رسم البلورات الخزفية ثلاثية الأبعاد للعُقد المركزية + تحريك كافة العُقد بالنبض والشرارة
    nodes.forEach((n, idx) => {
      const el = nodeEls.get(n.id);
      if (!el) return;
      const sp = worldToScreen(n.x, n.y);
      const metrics = getPointPulseMetrics(n.x, n.y, wallSec, Boolean(n.locked));
      const isDimmed = el.classList.contains('dimmed');

      if (n.tier === 'central-crystal') {
        const crystalR = clamp(32 * (n.weight || 1.25) * cam.zoom, 22, 58);
        ENGINE.renderNodeCrystal(ctx, {
          cx: sp.x,
          cy: sp.y,
          radius: crystalR,
          time: wallSec,
          phaseOffset: idx * 1.37,
          opacity: isDimmed ? 0.22 : 1,
          locked: Boolean(n.locked),
          selected: n.id === selectedNodeId,
          hovered: n.id === hoveredEndpointId,
          pulseIntensity: metrics.pulseIntensity,
          electricJolt: metrics.electricJolt
        });
        el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) translate(-50%, -38px)`;
      } else {
        // نبضة تمدد قلبية خفيفة + لمسة اهتزاز كهربائية لطيفة للعقد العادية عند مرور الموجة
        const joltX = metrics.electricJolt > 0.02
          ? Math.sin(wallSec * 60 + idx * 4.1) * 1.15 * metrics.electricJolt
          : 0;
        const joltY = metrics.electricJolt > 0.02
          ? Math.cos(wallSec * 54 + idx * 3.3) * 0.95 * metrics.electricJolt
          : 0;
        const pulseScale = 1 + metrics.pulseIntensity * 0.055;

        if (metrics.electricJolt > 0.06 && !isDimmed) {
          ctx.save();
          const haloR = 26 * (n.weight || 1) * cam.zoom;
          const grad = ctx.createRadialGradient(sp.x + joltX, sp.y + joltY, 2, sp.x + joltX, sp.y + joltY, haloR);
          grad.addColorStop(0, `rgba(14, 165, 233, ${0.22 * metrics.electricJolt})`);
          grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(sp.x + joltX, sp.y + joltY, haloR, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }

        const coreHalf = n.tier === 'pathway-hub' ? 21 : (n.tier === 'deep-doc' ? 18 : (n.tier === 'axiom' ? 9.5 : 13.5));
        el.style.transform = `translate3d(${(sp.x + joltX).toFixed(1)}px, ${(sp.y + joltY).toFixed(1)}px, 0) translate(-50%, -${coreHalf}px) scale(${pulseScale.toFixed(3)})`;
      }
    });

    // ٦. خيط السحب الحي أثناء بناء رابطة عصبية جديدة
    if (linkDrag || pendingLink) {
      const fromId = linkDrag ? linkDrag.fromId : pendingLink.fromId;
      const wFrom = getEndpointWorldPos(fromId);
      if (wFrom) {
        const sFrom = worldToScreen(wFrom.x, wFrom.y);
        let sTo = { x: 0, y: 0 };
        if (linkDrag) {
          if (linkDrag.snapTargetId) {
            const wSnap = getEndpointWorldPos(linkDrag.snapTargetId);
            sTo = wSnap ? worldToScreen(wSnap.x, wSnap.y) : { x: linkDrag.curScreenX, y: linkDrag.curScreenY };
          } else {
            sTo = { x: linkDrag.curScreenX, y: linkDrag.curScreenY };
          }
        } else if (pendingLink) {
          const wTo = getEndpointWorldPos(pendingLink.toId);
          if (wTo) sTo = worldToScreen(wTo.x, wTo.y);
        }

        const { cx, cy } = computeCurveControl(sFrom.x, sFrom.y, sTo.x, sTo.y, 1);
        ctx.save();
        ctx.strokeStyle = 'rgba(2, 132, 199, 0.85)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(sFrom.x, sFrom.y);
        ctx.quadraticCurveTo(cx, cy, sTo.x, sTo.y);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.arc(sTo.x, sTo.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // ==========================================================================
  // 11. POINTER, KEYBOARD, WHEEL & MODAL EVENTS
  // ==========================================================================
  function updateHintText() {
    const hintEl = document.getElementById('spatial-hint-whisper');
    if (!hintEl) return;
    if (pathwayBuilder.active) {
      hintEl.textContent = 'وضع بناء المسار الذهني: اضغط على العُقد بالترتيب المطلوب ثم اكتب اسم المسار واحفظه بالأعلى';
    } else if (quickConnectFromId) {
      hintEl.textContent = 'اختر الآن أي نقطة أخرى في الفضاء لإتمام الربط وتحديد تصنيفه…';
    } else if (linkModeActive) {
      hintEl.textContent = 'وضع السحب للربط مفعّل: اسحب بالماوس مباشرة بين أي نقطتين لبناء رابطة مصنفة';
    } else if (selectedNodeId) {
      const sel = nodes.find(n => n.id === selectedNodeId);
      if (sel && sel.tier === 'central-crystal') {
        hintEl.textContent = 'أُضيئت كافة الأعصاب المرتبطة بالعقدة المركزية — اضغط الزر العائم فوقها للغوص في كافة تفاصيلها';
      } else {
        hintEl.textContent = 'اضغط في الفراغ لإلغاء التحديد والعودة للمشهد الكلي';
      }
    } else {
      hintEl.textContent = 'المس أي بلورة مركزية لإضاءة شبكتها • افتح «المسارات الذهنية» للقراءة المتراكبة • اسحب من (+) للربط';
    }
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
    if (!selectedNodeId) {
      cam.targetZoom = computeFitZoom();
    } else {
      cam.targetOffsetX = sideDrawerOpen && W > 960 ? 195 : 0;
    }
  }

  function bindWorkspaceEvents() {
    canvasEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      closeLinkCategoryPicker();
      closePathwaysDropdown();
      panDrag = {
        startX: e.clientX,
        startY: e.clientY,
        camStartX: cam.targetX,
        camStartY: cam.targetY,
        moved: false
      };
      canvasEl.classList.add('panning');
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
        const dx = e.clientX - nodeDrag.startX;
        const dy = e.clientY - nodeDrag.startY;
        if (Math.hypot(dx, dy) > 5) {
          nodeDrag.moved = true;
          nodeDrag.el.classList.add('dragging');
        }
        if (nodeDrag.moved) {
          nodeDrag.node.x = Math.round(nodeDrag.origX + dx / cam.zoom);
          nodeDrag.node.y = Math.round(nodeDrag.origY + dy / cam.zoom);
        }
        return;
      }

      if (panDrag) {
        const dx = e.clientX - panDrag.startX;
        const dy = e.clientY - panDrag.startY;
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
        canvasEl.classList.remove('linking-cursor');
        syncNodeVisualClasses();

        if (toId && toId !== fromId) {
          const w1 = getEndpointWorldPos(fromId);
          const w2 = getEndpointWorldPos(toId);
          const s1 = worldToScreen(w1.x, w1.y);
          const s2 = worldToScreen(w2.x, w2.y);
          openLinkCategoryPicker(fromId, toId, (s1.x + s2.x) * 0.5, (s1.y + s2.y) * 0.5);
        }
        return;
      }

      if (nodeDrag) {
        const dragged = nodeDrag;
        nodeDrag = null;
        dragged.el.classList.remove('dragging');
        if (dragged.moved) {
          saveState();
        } else {
          if (quickConnectFromId && quickConnectFromId !== dragged.node.id && !dragged.node.locked) {
            const w1 = getEndpointWorldPos(quickConnectFromId);
            const s1 = worldToScreen(w1.x, w1.y);
            const s2 = worldToScreen(dragged.node.x, dragged.node.y);
            openLinkCategoryPicker(quickConnectFromId, dragged.node.id, (s1.x + s2.x) * 0.5, (s1.y + s2.y) * 0.5);
            quickConnectFromId = null;
            updateHintText();
          } else {
            handleNodeClick(dragged.node);
          }
        }
        return;
      }

      if (panDrag) {
        const wasMoved = panDrag.moved;
        panDrag = null;
        canvasEl.classList.remove('panning');
        if (!wasMoved) {
          quickConnectFromId = null;
          if (!pathwayBuilder.active) {
            clearSelection();
          }
        }
      }
    });

    canvasEl.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      cam.targetZoom = clamp(cam.targetZoom * factor, 0.46, 1.75);
    }, { passive: false });

    // Top Capsule Controls
    const btnOnboarding = document.getElementById('btn-open-onboarding');
    if (btnOnboarding) {
      btnOnboarding.addEventListener('click', () => {
        openOnboardingDeck(0);
      });
    }

    if (pathwaysBtnEl) {
      pathwaysBtnEl.addEventListener('click', e => {
        e.stopPropagation();
        togglePathwaysDropdown();
      });
    }

    const pwNewBtn = document.getElementById('pw-new-btn');
    if (pwNewBtn) {
      pwNewBtn.addEventListener('click', () => {
        startPathwayBuilder();
      });
    }

    const pbbSave = document.getElementById('pbb-save-btn');
    const pbbCancel = document.getElementById('pbb-cancel-btn');
    if (pbbSave) pbbSave.addEventListener('click', commitCustomPathway);
    if (pbbCancel) pbbCancel.addEventListener('click', cancelPathwayBuilder);

    // Deep-Dive Overlay Controls & Backdrop Click
    const ddCloseBtn = document.getElementById('dd-close-btn');
    if (ddCloseBtn) {
      ddCloseBtn.addEventListener('click', closeDeepDive);
    }
    if (ddPrevBtnEl) {
      ddPrevBtnEl.addEventListener('click', () => stepDeck(-1));
    }
    if (deepDiveOverlayEl) {
      deepDiveOverlayEl.addEventListener('click', e => {
        if (e.target === deepDiveOverlayEl || e.target.classList.contains('dd-deck-stage')) {
          closeDeepDive();
        }
      });
    }

    // Keyboard navigation inside Deep-Dive mode
    window.addEventListener('keydown', e => {
      if (!isActive) return;
      if (e.key === 'Escape') {
        if (deepDiveOpen) {
          closeDeepDive();
        } else if (pathwayBuilder.active) {
          cancelPathwayBuilder();
        } else if (sideDrawerOpen || selectedNodeId) {
          clearSelection();
        }
        return;
      }
      if (deepDiveOpen) {
        if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') {
          e.preventDefault();
          stepDeck(1);
        } else if (e.key === 'ArrowUp' || e.key === 'ArrowRight') {
          e.preventDefault();
          stepDeck(-1);
        }
      }
    });

    pickerEl.querySelector('#lp-close-btn').addEventListener('click', closeLinkCategoryPicker);

    // Bottom Dock Controls
    const btnLinkMode = document.getElementById('dock-btn-link-mode');
    const btnCenter = document.getElementById('dock-btn-center');
    const btnAddNode = document.getElementById('dock-btn-add-node');

    btnLinkMode.addEventListener('click', () => {
      linkModeActive = !linkModeActive;
      btnLinkMode.classList.toggle('active', linkModeActive);
      workspaceEl.classList.toggle('link-mode', linkModeActive);
      canvasEl.classList.toggle('linking-cursor', linkModeActive);
      updateHintText();
    });

    btnCenter.addEventListener('click', () => {
      clearSelection();
      fitCamera(false);
    });

    // Add New Node Modal (with Tier & Deep-Dive Options)
    const modal = document.getElementById('new-node-modal');
    const titleInp = document.getElementById('nn-title-input');
    const kindInp = document.getElementById('nn-kind-input');
    const tierSel = document.getElementById('nn-tier-select');
    const ddCheck = document.getElementById('nn-deepdive-check');
    const sumInp = document.getElementById('nn-summary-input');

    btnAddNode.addEventListener('click', () => {
      modal.classList.add('open');
      setTimeout(() => titleInp.focus(), 60);
    });

    document.getElementById('nn-cancel-btn').addEventListener('click', () => {
      modal.classList.remove('open');
    });

    document.getElementById('nn-confirm-btn').addEventListener('click', () => {
      const title = titleInp.value.trim();
      if (!title) return;
      const tier = tierSel ? tierSel.value : 'detail';
      const deepDive = ddCheck ? ddCheck.checked : false;
      const kind = kindInp.value.trim() || (tier === 'axiom' ? 'قاعدة حاكمة صافية' : 'نقطة عصبية مضافة');
      const summary = sumInp.value.trim() || 'نقطة معرفية قيد التطوير والربط داخل الشبكة العصبية.';

      const angle = Math.random() * Math.PI * 2;
      const dist = 110 + Math.random() * 120;
      const newNode = {
        id: 'n-' + Date.now(),
        tier,
        deepDive,
        title,
        kind,
        x: Math.round(cam.targetX + Math.cos(angle) * dist),
        y: Math.round(cam.targetY + Math.sin(angle) * dist),
        weight: tier === 'deep-doc' ? 1.22 : (tier === 'axiom' ? 0.84 : 1.1),
        summary,
        attachments: [],
        subnodes: []
      };

      nodes.push(newNode);
      saveState();
      buildNodeDomElements();
      modal.classList.remove('open');
      titleInp.value = '';
      kindInp.value = '';
      sumInp.value = '';
      if (ddCheck) ddCheck.checked = false;
      handleNodeClick(newNode);
    });
  }

  // ==========================================================================
  // 12. PUBLIC LIFECYCLE & API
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
    ddCardScrollEl = document.getElementById('dd-card-scroll');
    ddDotsEl = document.getElementById('dd-dots');
    ddPrevBtnEl = document.getElementById('dd-prev-btn');
    ddNextBtnEl = document.getElementById('dd-next-btn');
    ddPeekWrapEl = document.getElementById('dd-stacked-peek-wrap');
    ddContextLabelEl = document.getElementById('dd-context-label');

    resize();
    fitCamera(true);
    renderLensBar();
    renderPathwaysMenu();
    buildNodeDomElements();
    syncNodeVisualClasses();
    bindWorkspaceEvents();
    updateHintText();

    window.addEventListener('resize', resize);

    function tick(now) {
      renderFrame(now / 1000);
      requestAnimationFrame(tick);
    }
    requestAnimationFrame(tick);
  }

  function activate(opts) {
    const options = opts || {};
    isActive = true;
    workspaceEl.classList.add('active');
    if (!selectedNodeId) {
      fitCamera(Boolean(options.instant));
    }
    syncNodeVisualClasses();

    if (options.openOnboarding) {
      openOnboardingDeck(0);
    } else if (options.pathwayId) {
      openPathwayDeck(options.pathwayId, 0);
    } else if (options.focusNodeId) {
      const target = nodes.find(n => n.id === options.focusNodeId);
      if (target) handleNodeClick(target);
    }
  }

  function deactivate() {
    closeLinkCategoryPicker();
    closePathwaysDropdown();
    cancelPathwayBuilder();
    closeDeepDive();
    closeDrawerOnly();
    isActive = false;
    workspaceEl.classList.remove('active');
  }

  return {
    init,
    activate,
    deactivate,
    setLens,
    openOnboardingDeck,
    openPathwayDeck,
    openDeepDiveForNode,
    closeDeepDive,
    selectNode: focusNodeOnCanvasOnly,
    handleNodeClick,
    getNodeById: id => nodes.find(n => n.id === id) || null
  };
})();
