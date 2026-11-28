/* ==========================================================================
   العصب الناظم — العرض العصبي المتشابك المطور (أربعة مدارات استراتيجية بلا تكدس)
   المدار الأول مضاء بعقده وتشابكاته عبر الأجنحة الثلاثة + المدارات ٢ و ٣ و ٤ كامنة تنتظر التغذية
   ========================================================================== */

window.SpineNeuralNetwork = (function () {
  const STORAGE_KEY = 'strategic_spine_neural_v5';

  const WING_META = {
    sharia: { label: 'جناح السنن والشريعة', color: '#0f172a', soft: 'rgba(15, 23, 42, 0.08)' },
    military: { label: 'الجناح العسكري', color: '#334155', soft: 'rgba(51, 65, 85, 0.08)' },
    experiences: { label: 'جناح ذاكرة التجارب', color: '#475569', soft: 'rgba(71, 85, 105, 0.08)' },
    matrix: { label: 'مصفوفة القوانين الحاكمة', color: '#b91c1c', soft: 'rgba(185, 28, 28, 0.10)' }
  };

  // خريطة الإحداثيات الهندسية المتوازنة لمنع أي تداخل بصري على جميع الشاشات
  const LAYOUT_COORDS = {
    // ١. قطاع جناح السنن والشريعة (أعلى اليمين — عمودان متوازيان)
    'nn-anfal':      { fx: 0.912, fy: 0.185 },
    'nn-ahzab':      { fx: 0.742, fy: 0.220 },
    'nn-tawbah':     { fx: 0.912, fy: 0.275 },
    'nn-kahf':       { fx: 0.742, fy: 0.310 },
    'nn-hijrah':     { fx: 0.912, fy: 0.365 },
    'nn-maalat':     { fx: 0.742, fy: 0.400 },
    'nn-fath':       { fx: 0.912, fy: 0.448 },

    // ٢. قطاع الجناح العسكري (وسط اليمين — عمودان متوازيان)
    'nn-indep-nodes':{ fx: 0.912, fy: 0.565 },
    'nn-mission-cmd':{ fx: 0.742, fy: 0.592 },
    'nn-indirect':   { fx: 0.912, fy: 0.655 },
    'nn-pillars':    { fx: 0.742, fy: 0.682 },

    // ٣. قطاع جناح ذاكرة التجارب (أسفل اليمين — عمودان متوازيان)
    'nn-jan25':      { fx: 0.912, fy: 0.785 },
    'nn-gaza':       { fx: 0.742, fy: 0.808 },
    'nn-modern-nets':{ fx: 0.912, fy: 0.875 },
    'nn-traps':      { fx: 0.742, fy: 0.892 },

    // ٤. عمود مصفوفة القوانين الحاكمة (قلب المدار الأول والجسر المغذي للمراحل التالية)
    'nn-pol-isolation': { fx: 0.548, fy: 0.235 },
    'nn-pol-shock':     { fx: 0.548, fy: 0.355 },
    'nn-pol-obstacle':  { fx: 0.548, fy: 0.475 },
    'nn-pol-zerocost':  { fx: 0.548, fy: 0.595 },
    'nn-pol-routing':   { fx: 0.548, fy: 0.715 },
    'nn-pol-blackout':  { fx: 0.548, fy: 0.835 }
  };

  const ORBIT_COORDS = {
    2: { fx: 0.315, fy: 0.275 },
    3: { fx: 0.315, fy: 0.535 },
    4: { fx: 0.315, fy: 0.795 }
  };

  const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  function toArNum(n) {
    return String(n).replace(/\d/g, d => ARABIC_DIGITS[Number(d)]);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  let isActive = false;
  let rafId = null;
  let openInHierarchyCallback = null;

  let canvas = null;
  let ctx = null;
  let domLayer = null;
  let filterBarEl = null;
  let inspectorEl = null;
  let linkBtnEl = null;
  let hintEl = null;

  let W = window.innerWidth;
  let H = window.innerHeight;

  let nodes = [];
  let synapses = [];
  let dormantOrbits = [];
  let customSynapses = [];

  let selectedNodeId = 'nn-pol-isolation';
  let hoveredNodeId = null;
  let activeWingFilter = 'all'; // 'all' | 'sharia' | 'military' | 'experiences' | 'matrix'
  let linkMode = false;
  let dragSourceNode = null;
  let dragPointer = { x: 0, y: 0 };

  function loadCustomSynapses() {
    customSynapses = [];
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.customSynapses)) {
        customSynapses = parsed.customSynapses;
      }
    } catch (_) {
      // تجاهل أخطاء التخزين
    }
  }

  function saveCustomSynapses() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ customSynapses }));
    } catch (_) {
      // تجاهل أخطاء الحفظ
    }
  }

  function buildGraphFromData() {
    const DATA = window.SPINE_DATA;
    const g = DATA.neuralGraph || { nodes: [], synapses: [], dormantOrbits: [] };

    nodes = (g.nodes || []).map(n => {
      const override = LAYOUT_COORDS[n.id] || { fx: n.fx, fy: n.fy };
      return Object.assign({}, n, {
        fx: override.fx,
        fy: override.fy,
        x: override.fx * W,
        y: override.fy * H,
        el: null
      });
    });

    synapses = (g.synapses || []).concat(customSynapses);

    dormantOrbits = (g.dormantOrbits || []).map(orb => {
      const oc = ORBIT_COORDS[orb.stageNum] || { fx: orb.fx, fy: orb.fy };
      return Object.assign({}, orb, {
        fx: oc.fx,
        fy: oc.fy,
        x: oc.fx * W,
        y: oc.fy * H,
        el: null
      });
    });
  }

  function updatePositions() {
    nodes.forEach(n => {
      n.x = Math.round(n.fx * W);
      n.y = Math.round(n.fy * H);
      if (n.el) {
        n.el.style.left = `${n.x}px`;
        n.el.style.top = `${n.y}px`;
      }
    });

    dormantOrbits.forEach(orb => {
      orb.x = Math.round(orb.fx * W);
      orb.y = Math.round(orb.fy * H);
      if (orb.el) {
        orb.el.style.left = `${orb.x}px`;
        orb.el.style.top = `${orb.y}px`;
      }
    });
  }

  function resize() {
    if (!canvas) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    updatePositions();
  }

  function getConnectedSet(focusId) {
    const set = new Set();
    if (!focusId) return set;
    set.add(focusId);
    synapses.forEach(s => {
      if (s.from === focusId) set.add(s.to);
      else if (s.to === focusId) set.add(s.from);
    });
    return set;
  }

  function getFocusedPolicyNode() {
    const focusId = hoveredNodeId || selectedNodeId;
    if (!focusId) return null;
    const n = nodes.find(x => x.id === focusId);
    if (!n) return null;
    if (n.status === 'policy') return n;
    return null;
  }

  // ==========================================================================
  // بناء عناصر طبقة العُقد والمدارات الكامنة
  // ==========================================================================
  function renderDomElements() {
    if (!domLayer) return;
    domLayer.innerHTML = '';

    // ١. لافتات قطاعات المدار الأول المضاء
    const orbitHeader = document.createElement('div');
    orbitHeader.className = 'nn-orbit1-header-tag';
    orbitHeader.innerHTML = `
      <span class="nn-orbit1-live-dot"></span>
      <span>المدار الأول (نشط ومضاء): تأصيل السنن والقواعد الحاكمة</span>
    `;
    domLayer.appendChild(orbitHeader);

    const sectorLabels = [
      { text: '١. جناح السنن والشريعة', top: '12.5%' },
      { text: '٢. الجناح العسكري', top: '50.8%' },
      { text: '٣. جناح ذاكرة التجارب', top: '73.0%' }
    ];
    sectorLabels.forEach(sec => {
      const tag = document.createElement('div');
      tag.className = 'nn-sector-whisper';
      tag.style.top = sec.top;
      tag.textContent = sec.text;
      domLayer.appendChild(tag);
    });

    const matrixHeader = document.createElement('div');
    matrixHeader.className = 'nn-matrix-col-whisper';
    matrixHeader.textContent = 'مصفوفة القوانين الحاكمة المستنبطة';
    domLayer.appendChild(matrixHeader);

    // ٢. المدارات الثلاثة الكامنة (المراحل ٢ و ٣ و ٤)
    dormantOrbits.forEach(orb => {
      const el = document.createElement('div');
      el.className = 'nn-dormant-orbit-card';
      el.dataset.stageNum = String(orb.stageNum);
      el.innerHTML = `
        <div class="nn-dormant-top">
          <span class="nn-dormant-code">${escapeHtml(orb.code)}</span>
          <svg class="nn-dormant-lock" viewBox="0 0 24 24" aria-hidden="true">
            <rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7" />
            <path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
          </svg>
        </div>
        <div class="nn-dormant-title">${escapeHtml(orb.title)}</div>
        <div class="nn-dormant-sub">${escapeHtml(orb.sub)}</div>
        <div class="nn-dormant-state">${escapeHtml(orb.stateLabel)}</div>
      `;
      domLayer.appendChild(el);
      orb.el = el;
    });

    // ٣. عُقد المدار الأول (مؤصلة + شاغرة + بطاقات قوانين حاكمة)
    nodes.forEach(n => {
      const el = document.createElement('button');
      el.type = 'button';
      el.className = `nn-node-pill status-${n.status} wing-${n.wing}`;
      el.dataset.nodeId = n.id;

      el.innerHTML = `
        <span class="nn-node-dot"></span>
        <span class="nn-node-label">${escapeHtml(n.label.replace(' (شاغر)', ''))}</span>
      `;

      el.addEventListener('mouseenter', () => {
        hoveredNodeId = n.id;
        syncDomHighlightStates();
      });

      el.addEventListener('mouseleave', () => {
        if (hoveredNodeId === n.id) {
          hoveredNodeId = null;
          syncDomHighlightStates();
        }
      });

      el.addEventListener('mousedown', e => {
        if (!linkMode) return;
        e.stopPropagation();
        dragSourceNode = n;
        dragPointer = { x: n.x, y: n.y };
      });

      el.addEventListener('mouseup', e => {
        if (!linkMode || !dragSourceNode) return;
        e.stopPropagation();
        if (dragSourceNode.id !== n.id) {
          addCustomSynapse(dragSourceNode, n);
        }
        dragSourceNode = null;
      });

      el.addEventListener('click', e => {
        e.stopPropagation();
        if (linkMode) return;
        selectNode(n.id);
      });

      domLayer.appendChild(el);
      n.el = el;
    });

    updatePositions();
    syncDomHighlightStates();
  }

  function addCustomSynapse(nodeA, nodeB) {
    const exists = synapses.some(
      s => (s.from === nodeA.id && s.to === nodeB.id) || (s.from === nodeB.id && s.to === nodeA.id)
    );
    if (!exists) {
      const newLink = {
        from: nodeA.id,
        to: nodeB.id,
        kind: nodeA.wing === 'matrix' ? nodeB.wing : nodeA.wing,
        custom: true
      };
      customSynapses.push(newLink);
      synapses.push(newLink);
      saveCustomSynapses();
    }
    selectNode(nodeB.status === 'policy' ? nodeB.id : nodeA.id);
  }

  function syncDomHighlightStates() {
    const focusId = hoveredNodeId || selectedNodeId;
    const connected = getConnectedSet(focusId);
    const focusedPolicy = getFocusedPolicyNode();
    const fedStages = focusedPolicy && Array.isArray(focusedPolicy.feedsStages)
      ? focusedPolicy.feedsStages
      : [];

    nodes.forEach(n => {
      if (!n.el) return;
      const matchesFilter = activeWingFilter === 'all' || n.wing === activeWingFilter;
      const isSelected = n.id === selectedNodeId;
      const isConnected = focusId ? connected.has(n.id) : true;

      n.el.classList.toggle('is-selected', isSelected);
      n.el.classList.toggle('is-connected', Boolean(focusId && isConnected && !isSelected));
      n.el.classList.toggle('is-dimmed', !matchesFilter || Boolean(focusId && !isConnected));
    });

    dormantOrbits.forEach(orb => {
      if (!orb.el) return;
      const isFed = fedStages.indexOf(orb.stageNum) !== -1;
      orb.el.classList.toggle('is-fed-target', isFed);
    });
  }

  // ==========================================================================
  // شريط التصفية الهادئ والبطاقة التفصيلية الجانبية
  // ==========================================================================
  function renderFilterBar() {
    if (!filterBarEl) return;
    const filters = [
      { id: 'all', label: 'كل المدارات والأجنحة' },
      { id: 'sharia', label: 'السنن والشريعة' },
      { id: 'military', label: 'العقائد العسكرية' },
      { id: 'experiences', label: 'ذاكرة التجارب' },
      { id: 'matrix', label: 'مصفوفة القوانين الحاكمة' }
    ];

    filterBarEl.innerHTML = filters.map(f => `
      <button type="button" class="lens-btn ${activeWingFilter === f.id ? 'active' : ''}" data-wing-filter="${f.id}">
        <span>${escapeHtml(f.label)}</span>
      </button>
    `).join('');

    filterBarEl.querySelectorAll('[data-wing-filter]').forEach(btn => {
      btn.addEventListener('click', () => {
        activeWingFilter = btn.getAttribute('data-wing-filter');
        renderFilterBar();
        syncDomHighlightStates();
      });
    });
  }

  function renderInspector() {
    if (!inspectorEl) return;
    const node = nodes.find(n => n.id === selectedNodeId);
    if (!node) {
      inspectorEl.classList.remove('open');
      return;
    }

    const peerIds = [];
    synapses.forEach(s => {
      if (s.from === node.id) peerIds.push(s.to);
      else if (s.to === node.id) peerIds.push(s.from);
    });

    const peersHtml = peerIds.map(pid => {
      const pn = nodes.find(x => x.id === pid);
      if (!pn) return '';
      return `
        <button type="button" class="nn-insp-peer-chip" data-focus-peer="${escapeHtml(pn.id)}">
          <span class="nn-peer-wing">${escapeHtml(pn.wingLabel)}:</span>
          <span>${escapeHtml(pn.label.replace(' (شاغر)', ''))}</span>
        </button>
      `;
    }).join('');

    const statusBadge = node.status === 'policy'
      ? 'بطاقة قانون حاكم معتمد'
      : (node.status === 'vacant' ? 'وعاء بحثي شاغر حالياً' : 'مادة مؤصلة ومراجعة');

    const feedsBlock = node.feedsCaption
      ? `
        <div class="nn-insp-feeds-box">
          <div class="nn-insp-sec-lbl crimson">التغذية الممتدة للمراحل القادمة عند فتحها</div>
          <p>${escapeHtml(node.feedsCaption)}</p>
        </div>
      `
      : '';

    inspectorEl.innerHTML = `
      <div class="nn-insp-head">
        <span class="nn-insp-kicker">${escapeHtml(node.wingLabel)} • ${statusBadge}</span>
        <button type="button" class="nn-insp-close" id="nn-insp-close-btn" title="إلغاء التحديد">✕</button>
      </div>

      <h3 class="nn-insp-title">${escapeHtml(node.label.replace(' (شاغر)', ''))}</h3>
      <p class="nn-insp-summary">${escapeHtml(node.summary)}</p>

      ${feedsBlock}

      <div class="nn-insp-peers-sec">
        <div class="nn-insp-sec-lbl">التشابكات الحية عبر الأجنحة (${toArNum(peerIds.length)})</div>
        <div class="nn-insp-peers-list">
          ${peersHtml || '<span class="nn-no-peers">اسحب في وضع الربط لإضافة تشابك جديد.</span>'}
        </div>
      </div>

      <button type="button" class="nn-open-hierarchy-btn" id="nn-jump-hierarchy-btn">
        فتح في العرض الهيكلي المتدرج ⟵
      </button>
    `;

    inspectorEl.classList.add('open');

    const closeBtn = inspectorEl.querySelector('#nn-insp-close-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        selectedNodeId = null;
        inspectorEl.classList.remove('open');
        syncDomHighlightStates();
      });
    }

    inspectorEl.querySelectorAll('[data-focus-peer]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectNode(btn.getAttribute('data-focus-peer'));
      });
    });

    const jumpBtn = inspectorEl.querySelector('#nn-jump-hierarchy-btn');
    if (jumpBtn) {
      jumpBtn.addEventListener('click', () => {
        if (openInHierarchyCallback) {
          openInHierarchyCallback(node);
        }
      });
    }
  }

  function selectNode(nodeId) {
    selectedNodeId = nodeId;
    syncDomHighlightStates();
    renderInspector();
  }

  // ==========================================================================
  // رسم المدارات الأربعة والخيوط العصبية وأسهم تغذية المراحل الكامنة
  // ==========================================================================
  function drawArrowhead(x, y, angle, size, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-size * 1.65, -size * 0.85);
    ctx.lineTo(-size * 1.2, 0);
    ctx.lineTo(-size * 1.65, size * 0.85);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawFrame(nowMs) {
    if (!isActive || !ctx) return;
    const t = nowMs / 1000;
    ctx.clearRect(0, 0, W, H);

    const focusId = hoveredNodeId || selectedNodeId;
    const focusedPolicy = getFocusedPolicyNode();

    // ١. رسم الهالة الهندسية للمدار الأول المضاء (يمين الشاشة)
    ctx.save();
    const orbit1Cx = W * 0.74;
    const orbit1Cy = H * 0.52;
    const orbit1Rx = W * 0.235;
    const orbit1Ry = H * 0.415;

    const oGrad = ctx.createRadialGradient(orbit1Cx, orbit1Cy, 24, orbit1Cx, orbit1Cy, Math.max(orbit1Rx, orbit1Ry));
    oGrad.addColorStop(0, 'rgba(15, 23, 42, 0.022)');
    oGrad.addColorStop(0.75, 'rgba(15, 23, 42, 0.012)');
    oGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = oGrad;
    ctx.beginPath();
    ctx.ellipse(orbit1Cx, orbit1Cy, orbit1Rx, orbit1Ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(orbit1Cx, orbit1Cy, orbit1Rx, orbit1Ry, 0, 0, Math.PI * 2);
    ctx.stroke();

    // فواصل أفقية خفيفة جداً بين الأجنحة الثلاثة داخل المدار الأول
    [0.49, 0.72].forEach(fyLine => {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.045)';
      ctx.setLineDash([3, 6]);
      ctx.beginPath();
      ctx.moveTo(W * 0.65, H * fyLine);
      ctx.lineTo(W * 0.95, H * fyLine);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();

    // ٢. رسم الحلقات المدارية الكامنة للمراحل ٢ و ٣ و ٤ (يسار الشاشة)
    ctx.save();
    // قوس التسلسل المنهجي الرابط بين المدارات الكامنة
    if (dormantOrbits.length >= 3) {
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.moveTo(dormantOrbits[0].x, dormantOrbits[0].y);
      ctx.lineTo(dormantOrbits[1].x, dormantOrbits[1].y);
      ctx.lineTo(dormantOrbits[2].x, dormantOrbits[2].y);
      ctx.stroke();
    }

    dormantOrbits.forEach(orb => {
      const isFed = focusedPolicy && Array.isArray(focusedPolicy.feedsStages) && focusedPolicy.feedsStages.indexOf(orb.stageNum) !== -1;
      ctx.strokeStyle = isFed ? 'rgba(185, 28, 28, 0.28)' : 'rgba(15, 23, 42, 0.075)';
      ctx.lineWidth = isFed ? 1.4 : 1;
      ctx.setLineDash([5, 6]);
      ctx.beginPath();
      ctx.ellipse(orb.x, orb.y, 128, 62, 0, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.setLineDash([]);
    ctx.restore();

    // ٣. رسم التشابكات العصبية الحية داخل المدار الأول (بين الأجنحة الثلاثة ومصفوفة القوانين)
    const nodeMap = {};
    nodes.forEach(n => { nodeMap[n.id] = n; });

    ctx.save();
    synapses.forEach((syn, idx) => {
      const a = nodeMap[syn.from];
      const b = nodeMap[syn.to];
      if (!a || !b) return;

      const isHighlighted = focusId ? (syn.from === focusId || syn.to === focusId) : false;
      const isDimmed = focusId && !isHighlighted;

      const midX = (a.x + b.x) * 0.5;
      const curveLift = ((idx % 3) - 1) * 14;

      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.bezierCurveTo(midX, a.y + curveLift, midX, b.y - curveLift, b.x, b.y);

      if (isHighlighted) {
        ctx.strokeStyle = syn.kind === 'sharia'
          ? 'rgba(15, 23, 42, 0.68)'
          : (syn.kind === 'military' ? 'rgba(185, 28, 28, 0.64)' : 'rgba(51, 65, 85, 0.64)');
        ctx.lineWidth = 1.75;
        ctx.stroke();

        // نبضة ضوئية تنساب من المصدر المرجعي إلى القاعدة الحاكمة
        const u = (t * 0.42 + idx * 0.19) % 1;
        const mu = 1 - u;
        const px = mu * mu * mu * a.x + 3 * mu * mu * u * midX + 3 * mu * u * u * midX + u * u * u * b.x;
        const py = mu * mu * mu * a.y + 3 * mu * mu * u * (a.y + curveLift) + 3 * mu * u * u * (b.y - curveLift) + u * u * u * b.y;

        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(px, py, 2.8, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = isDimmed ? 'rgba(15, 23, 42, 0.032)' : 'rgba(15, 23, 42, 0.105)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      }
    });
    ctx.restore();

    // ٤. الأسهم الممتدة من القاعدة الحاكمة المختارة لتغذية المراحل التالية (٢ / ٣ / ٤) عند فتحها
    if (focusedPolicy && Array.isArray(focusedPolicy.feedsStages)) {
      ctx.save();
      focusedPolicy.feedsStages.forEach((stNum, sIdx) => {
        const targetOrb = dormantOrbits.find(o => o.stageNum === stNum);
        if (!targetOrb) return;

        const halfW = focusedPolicy.el ? focusedPolicy.el.offsetWidth * 0.5 : 104;
        const sx = focusedPolicy.x - halfW - 6;
        const sy = focusedPolicy.y;
        const ex = targetOrb.x + 116;
        const ey = targetOrb.y;
        const c1x = sx - (sx - ex) * 0.45;
        const c1y = sy;
        const c2x = sx - (sx - ex) * 0.68;
        const c2y = ey;

        // مسار متقطع قرمزي نابض
        ctx.strokeStyle = 'rgba(185, 28, 28, 0.62)';
        ctx.lineWidth = 1.75;
        ctx.setLineDash([6, 5]);
        ctx.lineDashOffset = -t * 22;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey);
        ctx.stroke();
        ctx.setLineDash([]);

        // رأس السهم عند حدود المدار الكامن
        const tangentAngle = Math.atan2(ey - c2y, ex - c2x);
        drawArrowhead(ex, ey, tangentAngle, 6.2, '#b91c1c');

        // نبضة ضوئية متحركة على السهم الممتد
        const u = (t * 0.36 + sIdx * 0.35) % 1;
        const mu = 1 - u;
        const px = mu * mu * mu * sx + 3 * mu * mu * u * c1x + 3 * mu * u * u * c2x + u * u * u * ex;
        const py = mu * mu * mu * sy + 3 * mu * mu * u * c1y + 3 * mu * u * u * c2y + u * u * u * ey;

        ctx.fillStyle = '#b91c1c';
        ctx.beginPath();
        ctx.arc(px, py, 3.1, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }

    // ٥. خط السحب المباشر في وضع الربط اليدوي
    if (linkMode && dragSourceNode) {
      ctx.save();
      ctx.strokeStyle = 'rgba(185, 28, 28, 0.72)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(dragSourceNode.x, dragSourceNode.y);
      ctx.lineTo(dragPointer.x, dragPointer.y);
      ctx.stroke();
      ctx.restore();
    }

    rafId = requestAnimationFrame(drawFrame);
  }

  function bindWorkspaceEvents() {
    const ws = document.getElementById('neural-workspace');
    if (ws) {
      ws.addEventListener('click', e => {
        if (e.target === canvas || e.target === domLayer) {
          selectedNodeId = null;
          if (inspectorEl) inspectorEl.classList.remove('open');
          syncDomHighlightStates();
        }
      });

      ws.addEventListener('mousemove', e => {
        if (linkMode && dragSourceNode) {
          dragPointer = { x: e.clientX, y: e.clientY };
        }
      });

      ws.addEventListener('mouseup', () => {
        dragSourceNode = null;
      });
    }

    const demoBtn = document.getElementById('dock-btn-isolation-demo');
    if (demoBtn) {
      demoBtn.addEventListener('click', () => {
        activeWingFilter = 'all';
        renderFilterBar();
        selectNode('nn-pol-isolation');
      });
    }

    if (linkBtnEl) {
      linkBtnEl.addEventListener('click', () => {
        linkMode = !linkMode;
        linkBtnEl.classList.toggle('active-mode', linkMode);
        if (canvas) canvas.classList.toggle('linking-cursor', linkMode);
        if (hintEl) {
          hintEl.textContent = linkMode
            ? 'وضع الربط مفعل: اسحب من أي عقدة في المدار الأول إلى عقدة أخرى لإنشاء تشابك جديد.'
            : 'اضغط على أي قاعدة حاكمة لرؤية تشابكها عبر الأجنحة الثلاثة وأسهم تغذيتها للمراحل القادمة.';
        }
      });
    }

    const resetBtn = document.getElementById('dock-btn-reset-view');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        activeWingFilter = 'all';
        linkMode = false;
        if (linkBtnEl) linkBtnEl.classList.remove('active-mode');
        if (canvas) canvas.classList.remove('linking-cursor');
        renderFilterBar();
        selectNode('nn-pol-isolation');
      });
    }

    window.addEventListener('resize', resize);
  }

  function init() {
    canvas = document.getElementById('neural-canvas');
    if (!canvas) return;
    ctx = canvas.getContext('2d');
    domLayer = document.getElementById('neural-dom-layer');
    filterBarEl = document.getElementById('lens-whisper-bar');
    inspectorEl = document.getElementById('node-detail-drawer');
    linkBtnEl = document.getElementById('dock-btn-link-mode');
    hintEl = document.getElementById('spatial-hint-whisper');

    loadCustomSynapses();
    buildGraphFromData();
    resize();
    renderFilterBar();
    renderDomElements();
    bindWorkspaceEvents();

    if (hintEl) {
      hintEl.textContent = 'اضغط على أي قاعدة حاكمة لرؤية تشابكها عبر الأجنحة الثلاثة وأسهم تغذيتها للمراحل القادمة.';
    }
  }

  function activate(opts) {
    const ws = document.getElementById('neural-workspace');
    if (!ws) return;
    const options = opts || {};
    isActive = true;
    ws.classList.add('active');
    resize();

    if (options.focusNodeId) {
      selectNode(options.focusNodeId);
    } else if (selectedNodeId) {
      selectNode(selectedNodeId);
    } else {
      syncDomHighlightStates();
    }

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(drawFrame);
  }

  function deactivate() {
    const ws = document.getElementById('neural-workspace');
    isActive = false;
    if (ws) ws.classList.remove('active');
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function setLens(lensId) {
    activeWingFilter = lensId || 'all';
    renderFilterBar();
    syncDomHighlightStates();
  }

  function setOpenInHierarchyHandler(fn) {
    openInHierarchyCallback = fn;
  }

  return {
    init,
    activate,
    deactivate,
    selectNode,
    setLens,
    setOpenInHierarchyHandler,
    WING_META
  };
})();
