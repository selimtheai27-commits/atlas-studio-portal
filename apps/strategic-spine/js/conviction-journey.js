/* ==========================================================================
   العصب الناظم — محرك الواجهة الزجاجية المتناسقة والأرقام الحية
   Multi-Depth Optical Glass • Studio 3D Sculptures • Live Telemetry • Smart Morph
   ========================================================================== */

window.SpineConvictionJourney = (function () {
  const DATA = window.SPINE_DATA;
  const scenes = DATA.glassScenes || [];

  const AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  const toAr = str => String(str).replace(/\d/g, d => AR_DIGITS[d]);

  function formatArMetric(num) {
    const rounded = Math.round(num);
    const formatted = Math.abs(rounded) >= 1000
      ? String(rounded).replace(/\B(?=(\d{3})+(?!\d))/g, '٬')
      : String(rounded);
    return toAr(formatted);
  }

  function resolveSceneImage(rawPath) {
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
    if (window.SPINE_BASE_ROOT_URL) {
      return window.SPINE_BASE_ROOT_URL + rawPath.replace(/^\/+/, '');
    }
    return encodeURI(rawPath);
  }

  // أيقونات هندسية دقيقة لبطاقات العدسات الزجاجية السفلية
  const LENS_GLYPHS = [
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="3.2"/><path d="M12 3v4M12 17v4M3 12h4M17 12h4"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="5" y="5" width="14" height="14" rx="4"/><circle cx="12" cy="12" r="2.2"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="2.6"/><path d="M17.5 6.5l-3 3"/></svg>',
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 12h4l2.5-5 3 10 2.5-5H20"/></svg>'
  ];

  let isActive = false;
  let sceneIdx = 0;
  let lensIdx = 0;
  let activeImgSlot = 0; // 0 -> imgA, 1 -> imgB
  let enterNetworkHandler = null;

  // التدفق الذكي التلقائي
  let autoFlow = true;
  let autoFlowElapsed = 0;
  let userHoldCooldown = 0;
  const AUTO_STEP_SECONDS = 6.2;

  // القيم المتحركة الحية (أرقام + قرص شعاعي + موجة ترددية)
  let curM1 = 0, curM2 = 0, curM3 = 0, curDialPct = 0;
  let fromM1 = 0, fromM2 = 0, fromM3 = 0, fromDialPct = 0;
  let targetM1 = 0, targetM2 = 0, targetM3 = 0, targetDialPct = 0;
  let metricTweenStart = 0;
  const METRIC_TWEEN_MS = 720;

  let curWaveFreq = 1.5, curWaveAmp = 8;
  let targetWaveFreq = 1.5, targetWaveAmp = 8;
  let curDialTone = 'crimson';

  // تتبع حركة المؤشر لإعطاء عمق بصري للمجسم والزجاج
  let targetMx = 0, targetMy = 0, mx = 0, my = 0;
  let lastWheelAt = 0;
  let lastFrameTs = performance.now();

  // مراجع عناصر الواجهة
  let workspaceEl, ambientGlowEl, artStageEl, imgAEl, imgBEl;
  let dialTicksGroup, dialTickEls = [], dialBadgePctEl, dialBadgeDotEl, pinLeftEl, pinRightEl;
  let scenesStripEl, autoFlowBtnEl, autoFlowRingEl, autoFlowLabelEl;
  let slabEl, tagsWrapEl, orbImgEl, windowCodeEl, windowNavTitleEl, headlineEl, narrativeEl;
  let verdictCardEl, verdictTextEl, evChipsEl, stepDotsEl, prevBtnEl, nextBtnEl;
  let telemetryStackEl, val1El, suf1El, lbl1El, barsWrap1El, barEls = [], tonePill1El;
  let val2El, suf2El, lbl2El, waveCanvas, waveCtx, waveW = 280, waveH = 72;
  let val3El, suf3El, lbl3El, miniArcEl;
  let lensesDockEl;

  function isNoTransitions() {
    return document.body.classList.contains('no-transitions');
  }

  function preloadImages() {
    scenes.forEach(sc => {
      if (!sc.image) return;
      const im = new Image();
      im.src = resolveSceneImage(sc.image);
    });
  }

  function buildRadialDialTicks() {
    if (!dialTicksGroup) return;
    dialTicksGroup.innerHTML = '';
    dialTickEls = [];
    const total = 72;
    const cx = 310, cy = 310;

    for (let i = 0; i < total; i++) {
      const deg = -90 + (i * 360) / total;
      const rad = (deg * Math.PI) / 180;
      const isMajor = i % 6 === 0;
      const rIn = isMajor ? 223 : 228;
      const rOut = isMajor ? 245 : 240;

      const x1 = cx + Math.cos(rad) * rIn;
      const y1 = cy + Math.sin(rad) * rIn;
      const x2 = cx + Math.cos(rad) * rOut;
      const y2 = cy + Math.sin(rad) * rOut;

      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', x1.toFixed(2));
      line.setAttribute('y1', y1.toFixed(2));
      line.setAttribute('x2', x2.toFixed(2));
      line.setAttribute('y2', y2.toFixed(2));
      line.setAttribute('stroke', 'rgba(15, 23, 42, 0.14)');
      line.setAttribute('stroke-width', isMajor ? '1.9' : '1.25');
      line.setAttribute('stroke-linecap', 'round');
      dialTicksGroup.appendChild(line);
      dialTickEls.push({ el: line, isMajor, idx: i });
    }
  }

  function buildPulseBars() {
    if (!barsWrap1El) return;
    barsWrap1El.innerHTML = '';
    barEls = [];
    const count = 24;
    for (let i = 0; i < count; i++) {
      const span = document.createElement('span');
      span.className = 'gmc-pulse-bar';
      barsWrap1El.appendChild(span);
      barEls.push(span);
    }
  }

  function resizeWaveCanvas() {
    if (!waveCanvas) return;
    const rect = waveCanvas.parentElement
      ? waveCanvas.parentElement.getBoundingClientRect()
      : { width: 280, height: 72 };
    waveW = Math.max(220, Math.round(rect.width || 280));
    waveH = Math.max(58, Math.round(rect.height || 72));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    waveCanvas.width = Math.round(waveW * dpr);
    waveCanvas.height = Math.round(waveH * dpr);
    waveCtx = waveCanvas.getContext('2d');
    waveCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function renderScenesTopStrip() {
    if (!scenesStripEl) return;
    scenesStripEl.innerHTML = scenes.map((sc, i) => `
      <button class="glass-scene-tab ${i === sceneIdx ? 'active' : ''}" data-glass-scene="${i}" type="button" role="tab" aria-selected="${i === sceneIdx}">
        <span class="gst-code">${sc.code}</span>
        <span class="gst-title">${sc.navTitle}</span>
      </button>
    `).join('');
  }

  function renderStepDots() {
    if (!stepDotsEl) return;
    stepDotsEl.innerHTML = scenes.map((sc, i) => `
      <button class="gs-step-dot ${i === sceneIdx ? 'active' : (i < sceneIdx ? 'passed' : '')}" data-glass-scene="${i}" type="button" title="${sc.navTitle}">
        <span>${sc.code}</span>
      </button>
    `).join('');
  }

  function renderEvidenceChips(scene) {
    if (!evChipsEl) return;
    const network = window.SpineNeuralNetwork;
    const ids = scene.evidenceNodes || [];
    evChipsEl.innerHTML = ids.map(id => {
      const node = network && network.getNodeById ? network.getNodeById(id) : null;
      if (!node) return '';
      const hasVideo = (node.attachments || []).some(a => a.type === 'video');
      return `
        <button class="gs-ev-chip" data-open-evidence="${node.id}" type="button">
          <span class="gs-ev-dot ${hasVideo ? 'video' : ''}"></span>
          <span>${node.title}</span>
          <span class="gs-ev-arr">↗</span>
        </button>
      `;
    }).join('');
  }

  function renderLensesDock(scene) {
    if (!lensesDockEl) return;
    const lenses = scene.lenses || [];
    lensesDockEl.style.setProperty('--lens-count', String(Math.max(1, lenses.length)));
    lensesDockEl.innerHTML = lenses.map((ln, idx) => {
      const active = idx === lensIdx;
      const glyph = LENS_GLYPHS[idx % LENS_GLYPHS.length];
      const quickStat = `${formatArMetric(ln.m1.val)}${ln.m1.suffix}`;
      return `
        <button class="glass-lens-card ${active ? 'active' : ''} ${ln.dialTone === 'crimson' ? 'tone-crimson' : 'tone-obsidian'}"
                style="--card-i:${idx}"
                data-glass-lens="${idx}"
                type="button">
          <div class="glc-top">
            <span class="glc-pill">${active ? 'العدسة النشطة' : `عدسة ${toAr('0' + (idx + 1)).slice(-2)}`}</span>
            <span class="glc-stat">${quickStat}</span>
          </div>
          <div class="glc-mid">
            <span class="glc-glyph" aria-hidden="true">${glyph}</span>
            <div class="glc-titles">
              <span class="glc-title">${ln.title}</span>
              <span class="glc-sub">${ln.sub}</span>
            </div>
          </div>
        </button>
      `;
    }).join('');
  }

  function triggerGlassShimmer() {
    if (!slabEl || isNoTransitions()) return;
    slabEl.classList.remove('shimmer-run');
    void slabEl.offsetWidth;
    slabEl.classList.add('shimmer-run');
  }

  function swapHeroSculpture(imageUrl, direction, instant) {
    if (!imgAEl || !imgBEl) return;
    const resolved = resolveSceneImage(imageUrl);
    if (instant || isNoTransitions()) {
      imgAEl.src = resolved;
      imgAEl.className = 'glass-art-img active';
      imgBEl.className = 'glass-art-img';
      activeImgSlot = 0;
      if (orbImgEl) orbImgEl.src = resolved;
      return;
    }

    const incoming = activeImgSlot === 0 ? imgBEl : imgAEl;
    const outgoing = activeImgSlot === 0 ? imgAEl : imgBEl;
    activeImgSlot = activeImgSlot === 0 ? 1 : 0;

    incoming.src = resolved;
    incoming.classList.remove('exit-next', 'exit-prev', 'active');
    incoming.classList.add(direction >= 0 ? 'prep-next' : 'prep-prev');
    void incoming.offsetWidth;

    outgoing.classList.remove('active', 'prep-next', 'prep-prev');
    outgoing.classList.add(direction >= 0 ? 'exit-next' : 'exit-prev');

    incoming.classList.remove('prep-next', 'prep-prev');
    incoming.classList.add('active');

    if (orbImgEl) {
      orbImgEl.classList.add('morphing');
      setTimeout(() => {
        orbImgEl.src = resolved;
        orbImgEl.classList.remove('morphing');
      }, 160);
    }
  }

  function applyLens(newLensIdx, instant) {
    const scene = scenes[sceneIdx];
    if (!scene || !scene.lenses || !scene.lenses.length) return;
    lensIdx = Math.max(0, Math.min(scene.lenses.length - 1, newLensIdx));
    const lens = scene.lenses[lensIdx];

    curDialTone = lens.dialTone || 'obsidian';
    const isCrimson = curDialTone === 'crimson';

    // تحديث النصوص التفسيرية للبطاقات الثلاث والحكم الاستراتيجي
    if (suf1El) suf1El.textContent = lens.m1.suffix;
    if (lbl1El) lbl1El.textContent = lens.m1.label;
    if (suf2El) suf2El.textContent = lens.m2.suffix;
    if (lbl2El) lbl2El.textContent = lens.m2.label;
    if (suf3El) suf3El.textContent = lens.m3.suffix;
    if (lbl3El) lbl3El.textContent = lens.m3.label;

    if (tonePill1El) {
      tonePill1El.textContent = isCrimson ? 'رصد خلل منفرد' : 'تكامل تشغيلي';
      tonePill1El.classList.toggle('crimson', isCrimson);
    }

    if (verdictCardEl) {
      verdictCardEl.classList.toggle('crimson', isCrimson);
    }
    if (verdictTextEl) {
      verdictTextEl.textContent = lens.verdict;
    }
    if (dialBadgeDotEl) {
      dialBadgeDotEl.style.background = isCrimson ? '#d93829' : '#0f172a';
    }
    if (pinLeftEl) {
      pinLeftEl.setAttribute('fill', isCrimson ? '#d93829' : '#0f172a');
    }

    // تحديث حالة بطاقات العدسات السفلية دون إعادة بناء كاملة إن كانت لنفس النافذة
    if (lensesDockEl) {
      lensesDockEl.querySelectorAll('[data-glass-lens]').forEach((btn, idx) => {
        const active = idx === lensIdx;
        btn.classList.toggle('active', active);
        const pill = btn.querySelector('.glc-pill');
        if (pill) {
          pill.textContent = active ? 'العدسة النشطة' : `عدسة ${toAr('0' + (idx + 1)).slice(-2)}`;
        }
      });
    }

    targetWaveFreq = lens.m2.waveFreq || 1.8;
    targetWaveAmp = lens.m2.waveAmp || 10;

    if (instant || isNoTransitions()) {
      curM1 = targetM1 = lens.m1.val;
      curM2 = targetM2 = lens.m2.val;
      curM3 = targetM3 = lens.m3.val;
      curDialPct = targetDialPct = lens.dialPct;
      curWaveFreq = targetWaveFreq;
      curWaveAmp = targetWaveAmp;
      metricTweenStart = 0;
      paintMetricsAndDial(0);
      drawWaveFrame(0);
    } else {
      fromM1 = curM1;
      fromM2 = curM2;
      fromM3 = curM3;
      fromDialPct = curDialPct;
      targetM1 = lens.m1.val;
      targetM2 = lens.m2.val;
      targetM3 = lens.m3.val;
      targetDialPct = lens.dialPct;
      metricTweenStart = performance.now();
    }
  }

  function applyScene(newSceneIdx, opts) {
    if (!scenes.length) return;
    const options = opts || {};
    const instant = Boolean(options.instant) || isNoTransitions();
    const clamped = Math.max(0, Math.min(scenes.length - 1, newSceneIdx));
    const direction = typeof options.direction === 'number'
      ? options.direction
      : (clamped >= sceneIdx ? 1 : -1);

    const changedScene = clamped !== sceneIdx || Boolean(options.force);
    sceneIdx = clamped;
    const scene = scenes[sceneIdx];

    if (ambientGlowEl) {
      ambientGlowEl.style.background = `radial-gradient(circle at 48% 46%, ${scene.ambientTone || 'rgba(15,23,42,0.08)'} 0%, rgba(238,242,247,0) 68%)`;
    }

    if (changedScene) {
      swapHeroSculpture(scene.image, direction, instant);
      triggerGlassShimmer();

      if (!instant && workspaceEl) {
        workspaceEl.classList.remove('scene-morph-next', 'scene-morph-prev');
        void workspaceEl.offsetWidth;
        workspaceEl.classList.add(direction >= 0 ? 'scene-morph-next' : 'scene-morph-prev');
      }
    }

    // تحديث النصوص السردية في اللوح الزجاجي الأيمن
    if (tagsWrapEl) {
      tagsWrapEl.innerHTML = (scene.tags || []).map(t => `<span class="gs-tag-pill">${t}</span>`).join('');
    }
    if (windowCodeEl) {
      windowCodeEl.textContent = `${scene.code} / ${toAr('0' + scenes.length).slice(-2)}`;
    }
    if (windowNavTitleEl) {
      windowNavTitleEl.textContent = scene.navTitle;
    }
    if (headlineEl) {
      headlineEl.textContent = scene.headline;
    }
    if (narrativeEl) {
      narrativeEl.textContent = scene.narrative;
    }

    renderScenesTopStrip();
    renderStepDots();
    renderEvidenceChips(scene);

    lensIdx = typeof options.lens === 'number' ? options.lens : 0;
    renderLensesDock(scene);
    applyLens(lensIdx, instant);

    // تحديث أزرار الانتقال الذكي
    if (prevBtnEl) {
      prevBtnEl.disabled = sceneIdx === 0;
    }
    if (nextBtnEl) {
      if (sceneIdx === scenes.length - 1) {
        nextBtnEl.textContent = 'فضاء العُقد العصبية ☍';
        nextBtnEl.classList.add('bridge-network');
      } else {
        const nextScene = scenes[sceneIdx + 1];
        nextBtnEl.textContent = `النافذة ${nextScene.code} التالية ⟵`;
        nextBtnEl.classList.remove('bridge-network');
      }
    }
  }

  function paintMetricsAndDial(wallSec) {
    if (val1El) val1El.textContent = formatArMetric(curM1);
    if (val2El) val2El.textContent = formatArMetric(curM2);
    if (val3El) val3El.textContent = formatArMetric(curM3);
    if (dialBadgePctEl) dialBadgePctEl.textContent = `${formatArMetric(curDialPct)}٪`;

    // تحديث القرص الشعاعي المدرج (٧٢ علامة)
    const totalTicks = dialTickEls.length;
    const activeCount = Math.round((curDialPct / 100) * totalTicks);
    const activeStroke = curDialTone === 'crimson' ? '#d93829' : '#0f172a';

    for (let i = 0; i < totalTicks; i++) {
      const tk = dialTickEls[i];
      if (i < activeCount) {
        tk.el.setAttribute('stroke', activeStroke);
        tk.el.setAttribute('stroke-opacity', tk.isMajor ? '0.95' : '0.72');
      } else if (i === activeCount && activeCount > 0) {
        tk.el.setAttribute('stroke', '#d93829');
        tk.el.setAttribute('stroke-opacity', '1');
      } else {
        tk.el.setAttribute('stroke', 'rgba(15, 23, 42, 0.14)');
        tk.el.setAttribute('stroke-opacity', tk.isMajor ? '0.9' : '0.65');
      }
    }

    // تحديث حلقة القياس المصغرة في البطاقة الزجاجية الثالثة
    if (miniArcEl) {
      const circ = 131.95;
      const offset = circ * (1 - Math.max(0.04, Math.min(1, curDialPct / 100)));
      miniArcEl.style.strokeDashoffset = offset.toFixed(2);
      miniArcEl.setAttribute('stroke', activeStroke);
    }

    // تحديث مصفوفة أعمدة النبض في البطاقة الأولى
    const activeBars = Math.round((curDialPct / 100) * barEls.length);
    for (let i = 0; i < barEls.length; i++) {
      const b = barEls[i];
      const lit = i < activeBars;
      const wave = isNoTransitions()
        ? (lit ? 0.82 : 0.28)
        : (lit ? 0.56 + 0.42 * Math.abs(Math.sin(wallSec * 2.4 + i * 0.38)) : 0.24 + 0.06 * Math.sin(wallSec * 1.5 + i));
      b.style.transform = `scaleY(${wave.toFixed(3)})`;
      b.style.background = lit
        ? (curDialTone === 'crimson' ? '#d93829' : '#0f172a')
        : 'rgba(15, 23, 42, 0.12)';
    }
  }

  function drawWaveFrame(wallSec) {
    if (!waveCtx) return;
    const W = waveW;
    const H = waveH;
    waveCtx.clearRect(0, 0, W, H);

    const midY = H * 0.52;

    // خط أساس منقط وعلامات زمنية هادئة داخل الزجاج المدخن
    waveCtx.strokeStyle = 'rgba(255, 255, 255, 0.11)';
    waveCtx.lineWidth = 1;
    waveCtx.setLineDash([2, 4]);
    waveCtx.beginPath();
    waveCtx.moveTo(8, midY);
    waveCtx.lineTo(W - 8, midY);
    waveCtx.stroke();
    waveCtx.setLineDash([]);

    for (let x = 24; x < W - 16; x += 38) {
      waveCtx.fillStyle = 'rgba(255, 255, 255, 0.16)';
      waveCtx.fillRect(x, H - 8, 1, 4);
    }

    const phase = isNoTransitions() ? 1.15 : wallSec * 2.35;
    const freq = curWaveFreq;
    const amp = Math.min(H * 0.36, curWaveAmp);

    // موجة توافقية خلفية ثانية
    waveCtx.beginPath();
    for (let x = 6; x <= W - 6; x += 3) {
      const u = x / W;
      const env = Math.sin(u * Math.PI);
      const y = midY + Math.cos(u * Math.PI * 2 * (freq * 1.35) - phase * 0.8 + 0.9) * (amp * 0.65 * env);
      if (x === 6) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
    }
    waveCtx.strokeStyle = curDialTone === 'crimson'
      ? 'rgba(248, 113, 113, 0.45)'
      : 'rgba(148, 163, 184, 0.40)';
    waveCtx.lineWidth = 1.3;
    waveCtx.stroke();

    // الموجة الحية الرئيسية + التظليل الضوئي تحتها
    waveCtx.beginPath();
    let beaconX = W * 0.70;
    let beaconY = midY;
    for (let x = 6; x <= W - 6; x += 2) {
      const u = x / W;
      const env = 0.25 + 0.75 * Math.sin(u * Math.PI);
      const y = midY + Math.sin(u * Math.PI * 2 * freq - phase) * (amp * env);
      if (x === 6) waveCtx.moveTo(x, y);
      else waveCtx.lineTo(x, y);
      if (Math.abs(x - beaconX) <= 1.5) {
        beaconY = y;
      }
    }

    waveCtx.strokeStyle = 'rgba(255, 255, 255, 0.94)';
    waveCtx.lineWidth = 2;
    waveCtx.stroke();

    // تعبئة ضوئية شفافة أسفل الموجة
    waveCtx.lineTo(W - 6, H - 4);
    waveCtx.lineTo(6, H - 4);
    waveCtx.closePath();
    const grad = waveCtx.createLinearGradient(0, midY - amp, 0, H);
    grad.addColorStop(0, curDialTone === 'crimson' ? 'rgba(248, 113, 113, 0.22)' : 'rgba(255, 255, 255, 0.20)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.0)');
    waveCtx.fillStyle = grad;
    waveCtx.fill();

    // منارة استشعار مضيئة على قمة الموجة
    waveCtx.beginPath();
    waveCtx.arc(beaconX, beaconY, 7.5, 0, Math.PI * 2);
    waveCtx.fillStyle = curDialTone === 'crimson' ? 'rgba(239, 68, 68, 0.28)' : 'rgba(255, 255, 255, 0.22)';
    waveCtx.fill();

    waveCtx.beginPath();
    waveCtx.arc(beaconX, beaconY, 3.4, 0, Math.PI * 2);
    waveCtx.fillStyle = curDialTone === 'crimson' ? '#f87171' : '#ffffff';
    waveCtx.fill();
  }

  function advanceAutoStep() {
    const scene = scenes[sceneIdx];
    if (!scene) return;
    if (lensIdx < scene.lenses.length - 1) {
      applyLens(lensIdx + 1, false);
    } else {
      const nextSceneIdx = (sceneIdx + 1) % scenes.length;
      applyScene(nextSceneIdx, { direction: 1, lens: 0, instant: false });
    }
  }

  function syncAutoFlowUI() {
    if (!autoFlowBtnEl || !autoFlowLabelEl) return;
    autoFlowBtnEl.classList.toggle('active', autoFlow);
    autoFlowLabelEl.textContent = autoFlow ? 'تدفق ذكي' : 'تثبيت القراءة';
    if (!autoFlow && autoFlowRingEl) {
      autoFlowRingEl.style.strokeDashoffset = '59.7';
    }
  }

  function pauseAutoBriefly() {
    autoFlowElapsed = 0;
    userHoldCooldown = 7.5; // يمنح القارئ فسحة مريحة عند التفاعل اليدوي ثم يستأنف بهدوء
  }

  function tick(now) {
    const dt = Math.min(0.05, (now - lastFrameTs) / 1000);
    lastFrameTs = now;

    if (isActive) {
      const wallSec = now / 1000;

      // حركة بارالاكس ناعمة للمجسم الثلاثي خلف الأسطح الزجاجية
      mx += (targetMx - mx) * 0.06;
      my += (targetMy - my) * 0.06;
      if (artStageEl && !isNoTransitions()) {
        const floatY = Math.sin(wallSec * 1.15) * 4.5;
        artStageEl.style.transform = `translate3d(calc(-50% + ${(mx * -14).toFixed(2)}px), calc(-50% + ${(my * -9 + floatY).toFixed(2)}px), 0)`;
      }

      // استيفاء الأرقام المتحركة بسلاسة فائقة
      if (metricTweenStart > 0) {
        const p = Math.min(1, (now - metricTweenStart) / METRIC_TWEEN_MS);
        const ease = 1 - Math.pow(1 - p, 4);
        curM1 = fromM1 + (targetM1 - fromM1) * ease;
        curM2 = fromM2 + (targetM2 - fromM2) * ease;
        curM3 = fromM3 + (targetM3 - fromM3) * ease;
        curDialPct = fromDialPct + (targetDialPct - fromDialPct) * ease;
        if (p >= 1) {
          curM1 = targetM1;
          curM2 = targetM2;
          curM3 = targetM3;
          curDialPct = targetDialPct;
          metricTweenStart = 0;
        }
      }

      curWaveFreq += (targetWaveFreq - curWaveFreq) * 0.08;
      curWaveAmp += (targetWaveAmp - curWaveAmp) * 0.08;

      paintMetricsAndDial(wallSec);
      drawWaveFrame(wallSec);

      // إدارة عداد التدفق الذكي التلقائي
      const drawerOpen = document.body.classList.contains('evidence-drawer-open');
      if (autoFlow && !isNoTransitions() && !drawerOpen) {
        if (userHoldCooldown > 0) {
          userHoldCooldown = Math.max(0, userHoldCooldown - dt);
          if (autoFlowRingEl) autoFlowRingEl.style.strokeDashoffset = '59.7';
        } else {
          autoFlowElapsed += dt;
          const prog = Math.min(1, autoFlowElapsed / AUTO_STEP_SECONDS);
          if (autoFlowRingEl) {
            autoFlowRingEl.style.strokeDashoffset = (59.7 * (1 - prog)).toFixed(2);
          }
          if (autoFlowElapsed >= AUTO_STEP_SECONDS) {
            autoFlowElapsed = 0;
            advanceAutoStep();
          }
        }
      }
    }

    requestAnimationFrame(tick);
  }

  function bindEvents() {
    window.addEventListener('mousemove', e => {
      if (!isActive) return;
      targetMx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      targetMy = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    });

    window.addEventListener('resize', () => {
      if (isActive) resizeWaveCanvas();
    });

    if (workspaceEl) {
      workspaceEl.addEventListener('click', e => {
        const sceneBtn = e.target.closest('[data-glass-scene]');
        if (sceneBtn) {
          const idx = parseInt(sceneBtn.getAttribute('data-glass-scene'), 10);
          if (!Number.isNaN(idx)) {
            pauseAutoBriefly();
            applyScene(idx, { direction: idx >= sceneIdx ? 1 : -1 });
          }
          return;
        }

        const lensBtn = e.target.closest('[data-glass-lens]');
        if (lensBtn) {
          const lIdx = parseInt(lensBtn.getAttribute('data-glass-lens'), 10);
          if (!Number.isNaN(lIdx)) {
            pauseAutoBriefly();
            applyLens(lIdx, false);
          }
          return;
        }

        const evBtn = e.target.closest('[data-open-evidence]');
        if (evBtn) {
          const nodeId = evBtn.getAttribute('data-open-evidence');
          pauseAutoBriefly();
          if (window.SpineNeuralNetwork && window.SpineNeuralNetwork.openEvidenceNode) {
            window.SpineNeuralNetwork.openEvidenceNode(nodeId);
          }
        }
      });

      // انتقال ذكي سلس بعجلة الفأرة بين النوافذ الزجاجية
      workspaceEl.addEventListener('wheel', e => {
        if (!isActive) return;
        if (document.body.classList.contains('evidence-drawer-open')) return;
        const scrollable = e.target.closest('.glass-narrative-slab');
        if (scrollable && scrollable.scrollHeight > scrollable.clientHeight + 8) return;

        const now = performance.now();
        if (now - lastWheelAt < 820) return;
        if (Math.abs(e.deltaY) < 26) return;

        lastWheelAt = now;
        pauseAutoBriefly();
        if (e.deltaY > 0 && sceneIdx < scenes.length - 1) {
          applyScene(sceneIdx + 1, { direction: 1 });
        } else if (e.deltaY < 0 && sceneIdx > 0) {
          applyScene(sceneIdx - 1, { direction: -1 });
        }
      }, { passive: true });
    }

    if (prevBtnEl) {
      prevBtnEl.addEventListener('click', () => {
        if (sceneIdx > 0) {
          pauseAutoBriefly();
          applyScene(sceneIdx - 1, { direction: -1 });
        }
      });
    }

    if (nextBtnEl) {
      nextBtnEl.addEventListener('click', () => {
        pauseAutoBriefly();
        if (sceneIdx < scenes.length - 1) {
          applyScene(sceneIdx + 1, { direction: 1 });
        } else if (typeof enterNetworkHandler === 'function') {
          enterNetworkHandler();
        }
      });
    }

    if (autoFlowBtnEl) {
      autoFlowBtnEl.addEventListener('click', () => {
        autoFlow = !autoFlow;
        autoFlowElapsed = 0;
        userHoldCooldown = 0;
        syncAutoFlowUI();
      });
    }

    // تنقل ذكي بلوحة المفاتيح (الأسهم لليمين واليسار للنوافذ، وللأعلى والأسفل للعدسات)
    window.addEventListener('keydown', e => {
      if (!isActive) return;
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.key === 'ArrowLeft') {
        if (sceneIdx < scenes.length - 1) {
          pauseAutoBriefly();
          applyScene(sceneIdx + 1, { direction: 1 });
        }
      } else if (e.key === 'ArrowRight') {
        if (sceneIdx > 0) {
          pauseAutoBriefly();
          applyScene(sceneIdx - 1, { direction: -1 });
        }
      } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        const scene = scenes[sceneIdx];
        if (!scene || !scene.lenses) return;
        pauseAutoBriefly();
        const delta = e.key === 'ArrowDown' ? 1 : -1;
        const nextL = (lensIdx + delta + scene.lenses.length) % scene.lenses.length;
        applyLens(nextL, false);
      }
    });
  }

  function init() {
    workspaceEl = document.getElementById('conviction-workspace');
    if (!workspaceEl) return;

    ambientGlowEl = document.getElementById('glass-ambient-glow');
    artStageEl = document.getElementById('glass-art-stage');
    imgAEl = document.getElementById('glass-art-img-a');
    imgBEl = document.getElementById('glass-art-img-b');

    dialTicksGroup = document.getElementById('glass-dial-ticks');
    dialBadgePctEl = document.getElementById('glass-dial-pct-txt');
    dialBadgeDotEl = document.getElementById('glass-dial-dot');
    pinLeftEl = document.getElementById('glass-pin-left');
    pinRightEl = document.getElementById('glass-pin-right');

    scenesStripEl = document.getElementById('glass-scenes-strip');
    autoFlowBtnEl = document.getElementById('glass-autoflow-btn');
    autoFlowRingEl = document.getElementById('autoflow-ring-prog');
    autoFlowLabelEl = document.getElementById('glass-autoflow-label');

    slabEl = document.getElementById('glass-narrative-slab');
    tagsWrapEl = document.getElementById('gs-tags-wrap');
    orbImgEl = document.getElementById('gs-orb-img');
    windowCodeEl = document.getElementById('gs-window-code');
    windowNavTitleEl = document.getElementById('gs-window-navtitle');
    headlineEl = document.getElementById('gs-headline');
    narrativeEl = document.getElementById('gs-narrative');
    verdictCardEl = document.getElementById('gs-verdict-card');
    verdictTextEl = document.getElementById('gs-verdict-text');
    evChipsEl = document.getElementById('gs-ev-chips');
    stepDotsEl = document.getElementById('gs-step-dots');
    prevBtnEl = document.getElementById('gs-prev-btn');
    nextBtnEl = document.getElementById('gs-next-btn');

    telemetryStackEl = document.getElementById('glass-telemetry-stack');
    val1El = document.getElementById('gmc-val-1');
    suf1El = document.getElementById('gmc-suf-1');
    lbl1El = document.getElementById('gmc-lbl-1');
    barsWrap1El = document.getElementById('gmc-bars-1');
    tonePill1El = document.getElementById('gmc-tone-pill-1');

    val2El = document.getElementById('gmc-val-2');
    suf2El = document.getElementById('gmc-suf-2');
    lbl2El = document.getElementById('gmc-lbl-2');
    waveCanvas = document.getElementById('glass-wave-canvas');

    val3El = document.getElementById('gmc-val-3');
    suf3El = document.getElementById('gmc-suf-3');
    lbl3El = document.getElementById('gmc-lbl-3');
    miniArcEl = document.getElementById('gmc-mini-arc');

    lensesDockEl = document.getElementById('glass-lenses-dock');

    preloadImages();
    buildRadialDialTicks();
    buildPulseBars();
    resizeWaveCanvas();
    syncAutoFlowUI();
    applyScene(0, { instant: true, force: true });
    bindEvents();

    lastFrameTs = performance.now();
    requestAnimationFrame(tick);
  }

  function activate(opts) {
    if (!workspaceEl) return;
    const options = opts || {};
    isActive = true;
    workspaceEl.classList.add('active');
    resizeWaveCanvas();

    const targetStage = typeof options.stage === 'number' ? options.stage : sceneIdx;
    const targetLens = typeof options.lens === 'number' ? options.lens : 0;
    autoFlowElapsed = 0;
    userHoldCooldown = 0;
    applyScene(targetStage, {
      lens: targetLens,
      instant: Boolean(options.instant) || isNoTransitions(),
      force: true
    });
  }

  function deactivate() {
    isActive = false;
    if (workspaceEl) {
      workspaceEl.classList.remove('active', 'scene-morph-next', 'scene-morph-prev');
    }
    if (window.SpineNeuralNetwork && window.SpineNeuralNetwork.closeDrawer) {
      window.SpineNeuralNetwork.closeDrawer();
    }
  }

  function setEnterNetworkHandler(fn) {
    enterNetworkHandler = typeof fn === 'function' ? fn : null;
  }

  return {
    init,
    activate,
    deactivate,
    setEnterNetworkHandler,
    goToScene: (idx, lens) => applyScene(idx, { lens: lens || 0, instant: false })
  };
})();
