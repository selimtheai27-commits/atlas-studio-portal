/* ==========================================================================
   العصب الناظم — محرك الشبكة العصبية المكانية الحية والتربيط المباشر
   Organic Spatial Nodes • Direct Drag Synapses • Reading Lenses • Detail Drawer
   ========================================================================== */

window.SpineNeuralNetwork = (function () {
  const DATA = window.SPINE_DATA;
  const STORAGE_KEY = 'strategic_spine_network_v3';

  const toAr = v => String(v).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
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
  // STATE & PERSISTENCE
  // ==========================================================================
  let nodes = clone(DATA.initialNodes);
  let links = clone(DATA.initialLinks);

  function loadPersistedState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.nodes) && parsed.nodes.length > 0) {
        nodes = parsed.nodes;
      }
      if (parsed && Array.isArray(parsed.links)) {
        links = parsed.links;
      }
    } catch (_) {}
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, links }));
    } catch (_) {}
  }

  loadPersistedState();

  // Active interaction state
  let isActive = false;
  let activeLens = 'all'; // 'all' or category id
  let selectedNodeId = null;
  let highlightedSubId = null;
  let hoveredEndpointId = null;
  let linkModeActive = false;
  let quickConnectFromId = null;
  let bloomAnim = 0; // 0..1 radial subnode bloom
  let jumpToLabHandler = null;

  // Camera state (world coords -> screen coords)
  const cam = {
    x: 0,
    y: 0,
    zoom: 0.94,
    offsetX: 0,
    targetX: 0,
    targetY: 0,
    targetZoom: 0.94,
    targetOffsetX: 0
  };

  // Pointer drag states
  let panDrag = null;      // { startX, startY, camStartX, camStartY, moved }
  let nodeDrag = null;     // { node, startX, startY, origX, origY, moved }
  let linkDrag = null;     // { fromId, curScreenX, curScreenY, snapTargetId }
  let pendingLink = null;  // { fromId, toId, midX, midY }

  // DOM References
  let workspaceEl, canvasEl, ctx, domLayerEl, lensBarEl, drawerEl, pickerEl;
  let W = window.innerWidth, H = window.innerHeight;

  // Map of DOM elements
  const nodeEls = new Map();
  let subnodeEls = []; // [{ sub, parent, angleRad, el }]

  // ==========================================================================
  // GEOMETRY & ENDPOINT RESOLUTION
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

  const SUBNODE_ORBIT_R = 112;

  function getSubnodeAngles(count) {
    if (count === 1) return [-90];
    if (count === 2) return [-36, -144];
    if (count === 3) return [-32, -148, 12];
    if (count === 4) return [-36, -144, 14, 166];
    if (count === 5) return [-30, -90, -150, 14, 166];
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
      return { x: meta.node.x, y: meta.node.y, parentId: meta.node.id };
    }
    const p = meta.parent;
    if (selectedNodeId === p.id && bloomAnim > 0.02) {
      const degs = getSubnodeAngles(p.subnodes.length);
      const rad = (degs[meta.subIdx] * Math.PI) / 180;
      const r = SUBNODE_ORBIT_R * bloomAnim;
      return {
        x: p.x + Math.cos(rad) * r,
        y: p.y + Math.sin(rad) * r,
        parentId: p.id
      };
    }
    return { x: p.x, y: p.y, parentId: p.id };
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
    const zW = (W - 210) / 1280;
    const zH = (H - 185) / 680;
    return clamp(Math.min(zW, zH), 0.62, 1.05);
  }

  function fitCamera(immediate) {
    cam.targetX = 0;
    cam.targetY = 0;
    cam.targetZoom = computeFitZoom();
    cam.targetOffsetX = selectedNodeId && W > 960 ? 210 : 0;
    if (immediate) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = cam.targetOffsetX;
    }
  }

  // ==========================================================================
  // BUILD DOM ELEMENTS FOR NODES, SUBNODES & LENS BAR
  // ==========================================================================
  function renderLensBar() {
    if (!lensBarEl) return;
    const itemsHtml = [
      `<button class="lens-btn${activeLens === 'all' ? ' active' : ''}" data-lens="all" type="button">المشهد الكلي</button>`
    ];
    DATA.linkCategories.forEach(cat => {
      itemsHtml.push(`
        <button class="lens-btn${activeLens === cat.id ? ' active' : ''}" data-lens="${cat.id}" type="button" title="${cat.desc}">
          <span class="lens-dot" style="background:${cat.color};"></span>
          <span>${cat.label}</span>
        </button>
      `);
    });
    lensBarEl.innerHTML = itemsHtml.join('');

    lensBarEl.querySelectorAll('.lens-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        setLens(btn.getAttribute('data-lens'));
      });
    });
  }

  function buildNodeDomElements() {
    domLayerEl.innerHTML = '';
    nodeEls.clear();

    nodes.forEach(n => {
      const el = document.createElement('div');
      el.className = 'neural-node';
      el.dataset.nodeId = n.id;

      const size = Math.round(28 * (n.weight || 1));
      const hasVideo = (n.attachments || []).some(a => a.type === 'video');

      el.innerHTML = `
        <div class="n-core-wrap">
          <div class="n-core" style="width:${size}px;height:${size}px;">
            <span class="n-core-nucleus"></span>
          </div>
          <button class="n-port" type="button" title="اسحب لربط هذه النقطة بأي نقطة أخرى">+</button>
          ${hasVideo ? '<span class="n-media-spark" title="تتضمن عروضاً مرئية قابلة للتشغيل"></span>' : ''}
        </div>
        <div class="n-caption">
          <div class="n-title">${n.title}</div>
          <div class="n-kind">${n.kind || ''}</div>
        </div>
      `;

      const portBtn = el.querySelector('.n-port');
      portBtn.addEventListener('pointerdown', e => {
        e.stopPropagation();
        e.preventDefault();
        beginLinkDrag(n.id, e.clientX, e.clientY);
      });

      el.addEventListener('mouseenter', () => {
        hoveredEndpointId = n.id;
      });
      el.addEventListener('mouseleave', () => {
        if (hoveredEndpointId === n.id) hoveredEndpointId = null;
      });

      el.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        e.stopPropagation();

        if (e.shiftKey || linkModeActive) {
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
  }

  function rebuildSubnodeDomElements() {
    subnodeEls.forEach(item => item.el.remove());
    subnodeEls = [];

    if (!selectedNodeId) return;
    const parent = nodes.find(n => n.id === selectedNodeId);
    if (!parent || !parent.subnodes || !parent.subnodes.length) return;

    const degs = getSubnodeAngles(parent.subnodes.length);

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
        <span class="sn-label">${sub.title}</span>
        <button class="sn-port" type="button" title="اسحب لربط هذه النقطة الفرعية بأي نقطة في الموقع">+</button>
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
        const card = drawerEl.querySelector(`[data-drawer-sub="${sub.id}"]`);
        if (card) card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
      if (selectedNodeId) {
        dimmed = !isSel && !isPeer;
      } else if (activeLens !== 'all') {
        dimmed = !lensParticipatingNodes.has(n.id);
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
  // DIRECT MOUSE-DRAG LINKING & CATEGORY PICKER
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
    let bestDist = 42;

    // Check visible sub-nodes first (more specific targets)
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

    // Check all main nodes
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.id === excludeId) continue;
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
          <span class="lp-cat-name">${cat.label}</span>
          <span class="lp-cat-desc">${cat.desc}</span>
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
    if (selectedNodeId) renderDetailDrawer();
  }

  // ==========================================================================
  // NODE SELECTION & SLIDE-OVER SIDE DETAIL DRAWER
  // ==========================================================================
  function selectNode(nodeId, opts) {
    const options = opts || {};
    if (!nodeId) {
      selectedNodeId = null;
      highlightedSubId = null;
      bloomAnim = 0;
      rebuildSubnodeDomElements();
      drawerEl.classList.remove('open');
      workspaceEl.classList.remove('drawer-open');
      cam.targetOffsetX = 0;
      syncNodeVisualClasses();
      return;
    }

    const node = nodes.find(n => n.id === nodeId);
    if (!node) return;

    selectedNodeId = node.id;
    highlightedSubId = null;
    bloomAnim = options.instant ? 1 : 0.04;

    rebuildSubnodeDomElements();
    renderDetailDrawer();
    drawerEl.classList.add('open');
    workspaceEl.classList.add('drawer-open');

    cam.targetOffsetX = W > 960 ? 210 : 0;
    cam.targetX = node.x;
    cam.targetY = node.y;
    if (cam.targetZoom < 0.88) cam.targetZoom = 0.94;

    if (options.instant) {
      cam.x = cam.targetX;
      cam.y = cam.targetY;
      cam.zoom = cam.targetZoom;
      cam.offsetX = cam.targetOffsetX;
    }

    syncNodeVisualClasses();
  }

  function closeDrawer() {
    if (isActive) {
      selectNode(null);
      return;
    }
    selectedNodeId = null;
    highlightedSubId = null;
    if (drawerEl) drawerEl.classList.remove('open');
    document.body.classList.remove('evidence-drawer-open');
  }

  function openEvidenceNode(nodeId) {
    if (!nodeId) {
      closeDrawer();
      return;
    }
    if (isActive) {
      selectNode(nodeId);
      return;
    }
    const node = nodes.find(n => n.id === nodeId);
    if (!node || !drawerEl) return;
    selectedNodeId = node.id;
    highlightedSubId = null;
    renderDetailDrawer();
    drawerEl.classList.add('open');
    document.body.classList.add('evidence-drawer-open');
  }

  function getNodeById(nodeId) {
    return nodes.find(n => n.id === nodeId) || null;
  }

  function setJumpToLabHandler(fn) {
    jumpToLabHandler = typeof fn === 'function' ? fn : null;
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
        const posterSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 310"><defs><radialGradient id="g" cx="50%" cy="50%" r="60%"><stop offset="0%" stop-color="#ffffff"/><stop offset="100%" stop-color="#f1f5f9"/></radialGradient></defs><rect width="640" height="310" fill="url(#g)"/><circle cx="320" cy="155" r="96" fill="none" stroke="rgba(15,23,42,0.07)" stroke-width="1"/><circle cx="320" cy="155" r="64" fill="none" stroke="rgba(15,23,42,0.11)" stroke-dasharray="3 4" stroke-width="1"/><line x1="90" y1="155" x2="550" y2="155" stroke="rgba(15,23,42,0.08)" stroke-width="1"/><circle cx="320" cy="155" r="28" fill="#ffffff" stroke="rgba(15,23,42,0.22)" stroke-width="1.2"/><polygon points="315,145 315,165 331,155" fill="#0f172a"/><circle cx="224" cy="155" r="3" fill="#b91c1c"/></svg>`;
        const posterUrl = 'data:image/svg+xml;utf8,' + encodeURIComponent(posterSvg);
        return `
          <div class="video-card">
            <video controls preload="metadata" playsinline poster="${posterUrl}" src="${resolved}"></video>
            <div class="video-card-cap">
              <span>${att.label}</span>
              <a href="${resolved}" target="_blank" rel="noopener" style="color:var(--ink-muted);text-decoration:none;font-size:11px;">فتح مستقل ↗</a>
            </div>
          </div>
        `;
      }
      if (att.type === 'image') {
        return `
          <div class="image-card">
            <a href="${resolved}" target="_blank" rel="noopener">
              <img src="${resolved}" alt="${att.label}" />
            </a>
            <div class="video-card-cap">
              <span>${att.label}</span>
            </div>
          </div>
        `;
      }
      return `
        <a class="attachment-row" href="${resolved}" target="_blank" rel="noopener" data-att-idx="${idx}">
          <div class="att-meta">
            <span class="att-type-tag">${attachmentTypeLabel(att.type)}</span>
            <span class="att-label">${att.label}</span>
          </div>
          <span class="att-arrow">↗</span>
        </a>
      `;
    }).join('');

    const subnodesHtml = subs.map((sn, i) => `
      <div class="subnode-card" data-drawer-sub="${sn.id}">
        <div class="subnode-card-head">
          <span class="subnode-card-title">${sn.title}</span>
          <span class="subnode-card-num">${toAr(String(i + 1).padStart(2, '0'))}</span>
        </div>
        <div class="subnode-card-note">${sn.note || ''}</div>
      </div>
    `).join('');

    const connectionsHtml = nodeLinks.length
      ? nodeLinks.map(lk => {
          const cat = getCategory(lk.cat);
          const peerId = peerNodeIdFor(lk, node.id);
          const peerNode = nodes.find(n => n.id === peerId);
          const peerTitle = peerNode ? peerNode.title : 'نقطة مرتبطة';
          return `
            <div class="conn-card" data-jump-node="${peerId || ''}">
              <div>
                <div class="conn-cat-line" style="color:${cat.color};">
                  <span class="lens-dot" style="background:${cat.color};opacity:1;"></span>
                  <span>${cat.label}</span>
                </div>
                <div class="conn-peer-title">${peerTitle}</div>
                ${lk.note ? `<div class="conn-note">${lk.note}</div>` : ''}
              </div>
              <button class="conn-del-btn" data-del-link="${lk.id}" type="button" title="فك هذه الرابطة">✕</button>
            </div>
          `;
        }).join('')
      : `<div style="font-size:12px;color:var(--ink-whisper);">لا توجد روابط مضافة بعد — اسحب من علامة (+) لربطها بأي عقدة أخرى.</div>`;

    drawerEl.innerHTML = `
      <div class="drawer-topbar">
        <span class="drawer-kind-badge">${node.kind || 'نقطة عصبية'}</span>
        <div class="drawer-top-actions">
          ${
            isActive
              ? `<button id="drawer-btn-quick-link" class="drawer-mini-btn" type="button">ربط بعقدة أخرى ☍</button>`
              : `<button id="drawer-btn-open-lab" class="drawer-mini-btn" type="button">فتح في المختبر العصبي ☍</button>`
          }
          <button id="drawer-btn-close" class="drawer-close-btn" type="button" title="إغلاق">✕</button>
        </div>
      </div>

      <div class="drawer-scroll">
        <!-- ١. العنوان والنص التأصيلي -->
        <div>
          <h2 class="drawer-node-title">${node.title}</h2>
          <p id="drawer-summary-display" class="drawer-summary-text">${node.summary || ''}</p>
          <button id="btn-toggle-edit-summary" class="drawer-inline-edit-btn" type="button">+ تحرير أو إثراء النص</button>

          <div id="form-edit-summary" class="inline-drawer-form">
            <input id="edit-node-title" class="idf-input" type="text" value="${node.title.replace(/"/g, '&quot;')}" />
            <textarea id="edit-node-summary" class="idf-textarea">${node.summary || ''}</textarea>
            <div class="idf-actions">
              <button id="cancel-edit-summary" class="drawer-mini-btn" type="button">إلغاء</button>
              <button id="save-edit-summary" class="btn-calm-enter" type="button" style="padding:5px 14px;font-size:11px;">حفظ التعديل</button>
            </div>
          </div>
        </div>

        <!-- ٢. الوسائط والملفات والمرفقات -->
        <div class="drawer-section">
          <div class="drawer-sec-head">
            <span class="drawer-sec-title">الوسائط والمرفقات المعتمدة</span>
            <button id="btn-toggle-add-att" class="drawer-mini-btn" type="button">+ إرفاق</button>
          </div>
          <div class="media-stack">
            ${mediaHtml || '<div style="font-size:12px;color:var(--ink-whisper);">لا توجد مرفقات مسجلة بعد.</div>'}
          </div>

          <div id="form-add-att" class="inline-drawer-form">
            <input id="att-label-input" class="idf-input" type="text" placeholder="عنوان المرفق أو الصورة أو الفيديو…" />
            <input id="att-path-input" class="idf-input" type="text" placeholder="مسار الملف أو الرابط (أو اختر من جهازك أدناه)" />
            <label class="drawer-mini-btn" style="text-align:center;cursor:pointer;">
              <span>اختيار صورة أو ملف من الجهاز</span>
              <input id="att-file-picker" type="file" accept="image/*,video/*,.pdf,.doc,.docx,.md" style="display:none;" />
            </label>
            <div class="idf-actions">
              <button id="cancel-add-att" class="drawer-mini-btn" type="button">إلغاء</button>
              <button id="save-add-att" class="btn-calm-enter" type="button" style="padding:5px 14px;font-size:11px;">إضافة المرفق</button>
            </div>
          </div>
        </div>

        <!-- ٣. النقاط المندرجة تحت هذه العقدة -->
        <div class="drawer-section">
          <div class="drawer-sec-head">
            <span class="drawer-sec-title">النقاط المندرجة تحت هذه العقدة (${toAr(subs.length)})</span>
            <button id="btn-toggle-add-sub" class="drawer-mini-btn" type="button">+ نقطة مندرجة</button>
          </div>
          <div class="subnodes-stack">
            ${subnodesHtml}
          </div>

          <div id="form-add-sub" class="inline-drawer-form">
            <input id="sub-title-input" class="idf-input" type="text" placeholder="عنوان النقطة المندرجة…" />
            <textarea id="sub-note-input" class="idf-textarea" placeholder="تفصيلها أو مضمونها المختصر…"></textarea>
            <div class="idf-actions">
              <button id="cancel-add-sub" class="drawer-mini-btn" type="button">إلغاء</button>
              <button id="save-add-sub" class="btn-calm-enter" type="button" style="padding:5px 14px;font-size:11px;">إدراج وتفريع</button>
            </div>
          </div>
        </div>

        <!-- ٤. النقاط المرتبطة في عُقد أخرى -->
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

    const quickLinkBtn = drawerEl.querySelector('#drawer-btn-quick-link');
    if (quickLinkBtn) {
      quickLinkBtn.addEventListener('click', () => {
        quickConnectFromId = node.id;
        updateHintText();
      });
    }

    const openLabBtn = drawerEl.querySelector('#drawer-btn-open-lab');
    if (openLabBtn) {
      openLabBtn.addEventListener('click', () => {
        if (jumpToLabHandler) jumpToLabHandler(node.id);
      });
    }

    // Summary edit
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
      if (nt) node.title = nt;
      node.summary = ns;
      saveState();
      buildNodeDomElements();
      syncNodeVisualClasses();
      renderDetailDrawer();
    });

    // Add attachment (supports local image DataURL or video/file object/path)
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
          pathInput.value = 'صورة مرفقة من الجهاز: ' + file.name;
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

    // Add sub-node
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

    // Hovering subnode cards highlights radial orbital pin on canvas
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

    // Connected node jump & link deletion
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
        if (isActive) selectNode(pid);
        else openEvidenceNode(pid);
      });
    });
  }

  // ==========================================================================
  // CANVAS 60FPS RENDERING (Latent Spine + Curved Silk Synapses + Pulses)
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
    const bend = Math.min(68, dist * 0.14) * (seedSign || 1);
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

    // Smooth camera interpolation
    cam.x += (cam.targetX - cam.x) * 0.10;
    cam.y += (cam.targetY - cam.y) * 0.10;
    cam.zoom += (cam.targetZoom - cam.zoom) * 0.10;
    cam.offsetX += (cam.targetOffsetX - cam.offsetX) * 0.10;

    if (selectedNodeId && bloomAnim < 1) {
      bloomAnim = Math.min(1, bloomAnim + 0.065);
    }

    ctx.clearRect(0, 0, W, H);

    // 1. Subtle Unwritten Latent Spine Horizon across wy = 0 (الخيط الناظم الصامت قيد التشكّل)
    const spineY = worldToScreen(0, 0).y;
    const spineRight = W * 0.90;
    const spineLeft = W * 0.10;
    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.055)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(spineRight, spineY);
    ctx.lineTo(spineLeft, spineY);
    ctx.stroke();

    // Gentle breathing harmonic whisper along latent spine
    const breathAmp = 4.5;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.032)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(spineRight, spineY);
    ctx.bezierCurveTo(
      W * 0.65,
      spineY + Math.sin(wallSec * 0.7) * breathAmp,
      W * 0.35,
      spineY - Math.cos(wallSec * 0.65) * breathAmp,
      spineLeft,
      spineY
    );
    ctx.stroke();
    ctx.restore();

    // 2. Position Main DOM Nodes
    nodes.forEach(n => {
      const el = nodeEls.get(n.id);
      if (!el) return;
      const sp = worldToScreen(n.x, n.y);
      el.style.transform = `translate3d(${sp.x.toFixed(1)}px, ${sp.y.toFixed(1)}px, 0) translate(-50%, -15px)`;
    });

    // 3. Render Radial Sub-Node Stems & Position Sub-Node DOM Pins
    if (selectedNodeId && subnodeEls.length > 0) {
      const parent = nodes.find(n => n.id === selectedNodeId);
      if (parent) {
        const pScreen = worldToScreen(parent.x, parent.y);
        ctx.save();
        subnodeEls.forEach(item => {
          const rWorld = SUBNODE_ORBIT_R * bloomAnim;
          const wx = parent.x + Math.cos(item.angleRad) * rWorld;
          const wy = parent.y + Math.sin(item.angleRad) * rWorld;
          const sScreen = worldToScreen(wx, wy);

          const isHi = item.sub.id === highlightedSubId;
          ctx.strokeStyle = isHi ? 'rgba(185, 28, 28, 0.48)' : 'rgba(15, 23, 42, 0.18)';
          ctx.lineWidth = isHi ? 1.2 : 0.85;
          ctx.setLineDash([2, 3]);
          ctx.beginPath();
          ctx.moveTo(pScreen.x, pScreen.y);
          ctx.lineTo(sScreen.x, sScreen.y);
          ctx.stroke();

          let anchorTransform = 'translate(-7.5px, -50%)';
          if (item.side === 'left') {
            anchorTransform = 'translate(calc(-100% + 7.5px), -50%)';
          } else if (item.side === 'top') {
            anchorTransform = 'translate(-50%, calc(-100% + 7.5px))';
          }

          item.el.style.opacity = bloomAnim.toFixed(3);
          item.el.style.transform = `translate3d(${sScreen.x.toFixed(1)}px, ${sScreen.y.toFixed(1)}px, 0) ${anchorTransform}`;
        });
        ctx.restore();
      }
    }

    // 4. Render Categorized Curved Silk Synapses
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

      const matchesLens = activeLens === 'all' || lk.cat === activeLens;
      const touchesSel = selectedNodeId ? linkTouchesNode(lk, selectedNodeId) : false;
      const touchesHover =
        hoveredEndpointId &&
        (lk.from === hoveredEndpointId ||
          lk.to === hoveredEndpointId ||
          linkTouchesNode(lk, hoveredEndpointId));

      let alpha = 0.19;
      let width = 1.0;
      let showPulse = true;
      let showMidTag = false;

      if (selectedNodeId) {
        if (touchesSel && matchesLens) {
          alpha = 0.82;
          width = 1.75;
          showPulse = true;
          showMidTag = false;
        } else {
          alpha = 0.04;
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
        alpha = 0.62;
        width = 1.45;
      }

      ctx.strokeStyle = hexToRgba(cat.color, alpha);
      ctx.lineWidth = width;
      ctx.setLineDash(cat.dash || []);
      ctx.beginPath();
      ctx.moveTo(s1.x, s1.y);
      ctx.quadraticCurveTo(cx, cy, s2.x, s2.y);
      ctx.stroke();

      // Living synaptic spark gliding along active curve
      if (showPulse) {
        ctx.setLineDash([]);
        const speed = touchesSel || activeLens !== 'all' ? 0.24 : 0.12;
        const p = (wallSec * speed + i * 0.19) % 1;
        const pt = quadPoint(s1.x, s1.y, cx, cy, s2.x, s2.y, p);
        ctx.fillStyle = hexToRgba(cat.color, Math.min(0.92, alpha + 0.28));
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, touchesSel ? 2.4 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      // Whisper category/note label on focused or lens-filtered curves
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

    // 5. Render Live Dragging Link Thread OR Pending Link Thread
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
        ctx.strokeStyle = 'rgba(185, 28, 28, 0.78)';
        ctx.lineWidth = 1.75;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(sFrom.x, sFrom.y);
        ctx.quadraticCurveTo(cx, cy, sTo.x, sTo.y);
        ctx.stroke();

        ctx.setLineDash([]);
        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(sTo.x, sTo.y, 3.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // ==========================================================================
  // POINTER, PAN, ZOOM & MODAL EVENTS
  // ==========================================================================
  function updateHintText() {
    const hintEl = document.getElementById('spatial-hint-whisper');
    if (!hintEl) return;
    if (quickConnectFromId) {
      hintEl.textContent = 'اختر الآن أي نقطة أخرى في الفضاء لإتمام الربط وتحديد تصنيفه…';
    } else if (linkModeActive) {
      hintEl.textContent = 'وضع السحب للربط مفعّل: اسحب بالماوس مباشرة بين أي نقطتين لبناء رابطة مصنفة';
    } else {
      hintEl.textContent = 'اضغط على أي نقطة لفتح تفاصيلها وتفريعاتها • اسحب من (+) للربط المباشر بين النقاط';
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
      cam.targetOffsetX = W > 960 ? 195 : 0;
    }
  }

  function bindWorkspaceEvents() {
    // Canvas Pan & Click Empty Space
    canvasEl.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      closeLinkCategoryPicker();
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
          if (quickConnectFromId && quickConnectFromId !== dragged.node.id) {
            const w1 = getEndpointWorldPos(quickConnectFromId);
            const s1 = worldToScreen(w1.x, w1.y);
            const s2 = worldToScreen(dragged.node.x, dragged.node.y);
            openLinkCategoryPicker(quickConnectFromId, dragged.node.id, (s1.x + s2.x) * 0.5, (s1.y + s2.y) * 0.5);
            quickConnectFromId = null;
            updateHintText();
          } else {
            selectNode(dragged.node.id);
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
          updateHintText();
          selectNode(null);
        }
      }
    });

    // Smooth Wheel Zoom around center/cursor
    canvasEl.addEventListener('wheel', e => {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.09 : 0.92;
      cam.targetZoom = clamp(cam.targetZoom * factor, 0.48, 1.75);
    }, { passive: false });

    // Close Link Category Picker
    pickerEl.querySelector('#lp-close-btn').addEventListener('click', () => {
      closeLinkCategoryPicker();
    });

    // Bottom Dock Buttons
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
      selectNode(null);
      fitCamera(false);
    });

    // Add New Node Modal
    const modal = document.getElementById('new-node-modal');
    const titleInp = document.getElementById('nn-title-input');
    const kindInp = document.getElementById('nn-kind-input');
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
      const kind = kindInp.value.trim() || 'نقطة عصبية مضافة';
      const summary = sumInp.value.trim() || 'نقطة معرفية قيد التطوير والربط داخل الشبكة العصبية.';

      // Place organically near current view with gentle offset
      const angle = Math.random() * Math.PI * 2;
      const dist = 90 + Math.random() * 120;
      const newNode = {
        id: 'n-' + Date.now(),
        title,
        kind,
        x: Math.round(cam.targetX + Math.cos(angle) * dist),
        y: Math.round(cam.targetY + Math.sin(angle) * dist),
        weight: 1.1,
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
      selectNode(newNode.id);
    });
  }

  // ==========================================================================
  // PUBLIC LIFECYCLE
  // ==========================================================================
  function init() {
    workspaceEl = document.getElementById('neural-workspace');
    canvasEl = document.getElementById('neural-canvas');
    ctx = canvasEl.getContext('2d');
    domLayerEl = document.getElementById('neural-dom-layer');
    lensBarEl = document.getElementById('lens-whisper-bar');
    drawerEl = document.getElementById('node-detail-drawer');
    pickerEl = document.getElementById('link-picker-popover');

    resize();
    fitCamera(true);
    renderLensBar();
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
    document.body.classList.remove('evidence-drawer-open');
    isActive = true;
    workspaceEl.classList.add('active');
    if (!selectedNodeId) {
      fitCamera(Boolean(options.instant));
    }
    syncNodeVisualClasses();
  }

  function deactivate() {
    closeLinkCategoryPicker();
    closeDrawer();
    isActive = false;
    workspaceEl.classList.remove('active');
  }

  return {
    init,
    activate,
    deactivate,
    selectNode,
    setLens,
    openEvidenceNode,
    closeDrawer,
    getNodeById,
    setJumpToLabHandler
  };
})();
