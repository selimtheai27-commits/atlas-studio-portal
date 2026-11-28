/* ==========================================================================
   العصب الناظم — منظم إيقاع العرض المبدئي المتدرج والانتقال إلى الشبكة العصبية
   ========================================================================== */

(function () {
  const DATA = window.SPINE_DATA;
  const ENGINE = window.SpineEngine3D;
  const NETWORK = window.SpineNeuralNetwork;
  const CONVICTION = window.SpineConvictionJourney;

  const clamp01 = x => Math.max(0, Math.min(1, x));
  const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
  const easeInOut = x => {
    const c = clamp01(x);
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  };

  // إيقاع العرض المبدئي المتدرج: مقروء بتأنٍ دون ملل + استقرار شاشة العصب ٦.٢ ثانية
  const T0 = 0.45;
  const WAVE_DUR = 3.25;                           // ٣.٢٥ ثانية لكل موجة مع ظهور تدريجي للعناصر
  const ITEM_STAGGER = 0.28;                       // فارق زمني متدرج بين كل عنصر والذي يليه داخل الموجة
  const NUM_WAVES = DATA.waves.length;             // ٦ موجات
  const DISSOLVE_LAST = T0 + NUM_WAVES * WAVE_DUR; // 19.95s: اكتمال قراءة الموجة السادسة وتلاشيها لنقاط صامتة
  const CONV_PULL = DISSOLVE_LAST + 0.65;          // 20.60s: انسحاب جميع النقاط في خيط ناظم واحد
  const FLY_DUR = 1.55;
  const SETTLED_AT = CONV_PULL + 1.65;             // 22.25s: استقرار الخيط وظهور عنوان العصب الناظم تدريجياً
  const SETTLED_HOLD = 6.20;                       // 6.20s: بقاء شاشة العصب الناظم من ٥ إلى ٧ ثوانٍ للقراءة المريحة
  const AUTO_ENTER_AT = SETTLED_AT + SETTLED_HOLD; // 28.45s: انتقال حركي سلس إلى فضاء الشبكة العصبية الحية

  let mode = 'intro'; // 'intro' | 'network' | 'conviction'
  let animTime = 0;
  let lastTs = performance.now();
  let autoTransitionFrozen = false;

  let targetMx = 0, targetMy = 0, mx = 0, my = 0;

  const canvas = document.getElementById('scene-canvas');
  const ctx = canvas.getContext('2d');
  let W = window.innerWidth, H = window.innerHeight;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('mousemove', e => {
    targetMx = (e.clientX / Math.max(1, W) - 0.5) * 2;
    targetMy = (e.clientY / Math.max(1, H) - 0.5) * 2;
  });

  // ==========================================================================
  // BUILD 36 COLLISION-FREE UNBOXED FLOATING TERMS (6 per wave)
  // ==========================================================================
  const nodesLayer = document.getElementById('nodes-layer');
  const rng = ENGINE.createRng(3319);
  const items = [];

  const evenDegs = [16, 68, 146, 196, 248, 326];
  const oddDegs  = [42, 114, 170, 222, 294, 350];

  DATA.waves.forEach((wave, wi) => {
    const degSet = (wi % 2 === 0) ? evenDegs : oddDegs;
    wave.items.forEach((it, idx) => {
      const deg = degSet[idx % degSet.length];
      const rad = (deg * Math.PI) / 180;
      const distTier = (idx % 2 === 0) ? 0.84 : 0.96;
      const rxFrac = 0.34 * distTier;
      const ryFrac = 0.31 * distTier;

      const fx = 0.50 + Math.cos(rad) * rxFrac;
      const fy = 0.47 + Math.sin(rad) * ryFrac;

      const el = document.createElement('div');
      el.className = 'floating-term';
      el.innerHTML = `<span class="term-pin"></span><span class="term-label">${it.txt}</span>`;
      el.style.opacity = '0';
      nodesLayer.appendChild(el);

      items.push({
        el,
        txt: it.txt,
        wi,
        idx,
        pos: typeof it.pos === 'number' ? it.pos : 0.5,
        fx,
        fy,
        phase: rng() * Math.PI * 2,
        flyDelay: rng() * 0.62,
        jitter: rng() - 0.5,
        accent: (wi === 1 && idx === 0) || (wi === 4 && idx === 0)
      });
    });
  });

  function threadGeom() {
    return {
      xr: W * 0.86,
      xl: W * 0.14,
      ty: H * 0.56
    };
  }

  function posTargetX(posFrac, jitter) {
    const { xr, xl } = threadGeom();
    return xr - posFrac * (xr - xl) + (jitter || 0) * 18;
  }

  function getTermState(wi, idx, t) {
    // ظهور تدريجي متتابع لعناصر كل موجة حتى يسهل تتبعها وقراءتها دون ازدحام مفاجئ
    const appear = T0 + wi * WAVE_DUR + 0.16 + idx * ITEM_STAGGER;
    if (t < appear) {
      return { textAlpha: 0, scale: 0.91, liftY: 6, blur: 0, callout: false, traceAlpha: 0 };
    }

    const enterP = easeOut((t - appear) / 0.65);
    let textAlpha = enterP;
    let scale = 0.91 + 0.09 * enterP;
    let liftY = (1 - enterP) * 6;
    let blur = 0;
    let callout = enterP > 0.18;
    let traceAlpha = 0;

    const mistAt = T0 + (wi + 1) * WAVE_DUR;
    if (wi < NUM_WAVES - 1 && t > mistAt) {
      const m = easeOut((t - mistAt) / 0.85);
      textAlpha = 1 - m * 0.82;
      scale = 1 - m * 0.09;
      blur = m * 1.7;
      callout = m < 0.35;
    }

    const dotAt = Math.min(DISSOLVE_LAST, T0 + (wi + 2) * WAVE_DUR);
    if (t > dotAt) {
      const d = easeOut((t - dotAt) / 0.55);
      textAlpha = textAlpha * (1 - d);
      callout = false;
      traceAlpha = d;
    }

    return { textAlpha, scale, liftY, blur, callout, traceAlpha };
  }

  // DOM refs
  const introStage = document.getElementById('intro-stage');
  const centerWhisper = document.getElementById('center-wave-whisper');
  const waveIndexEl = document.getElementById('wave-index-num');
  const waveLabelEl = document.getElementById('wave-main-label');
  const settledLayer = document.getElementById('settled-layer');
  const cornerBtn = document.getElementById('minimal-corner-action');
  const switcherEl = document.getElementById('space-mode-switcher');

  function syncModeSwitcherUI() {
    document.body.classList.toggle('past-intro', mode !== 'intro');
    if (!switcherEl || switcherEl.hasAttribute('hidden')) return;
    switcherEl.querySelectorAll('[data-switch-space]').forEach(btn => {
      const target = btn.getAttribute('data-switch-space');
      btn.classList.toggle('active', target === mode);
    });
  }

  function renderIntro(t, wall) {
    ctx.clearRect(0, 0, W, H);

    const { xr, xl, ty } = threadGeom();
    const baseR = Math.min(W, H) * 0.135;
    const dialR = baseR * 1.46;

    const settleMorph = easeInOut((t - (CONV_PULL - 0.35)) / 2.2);
    const cx = W * 0.50 + mx * 11;
    const cy = H * (0.47 - settleMorph * 0.145) + my * 8;
    const curRadius = baseR * (1 - settleMorph * 0.22);
    const dialOpacity = 1 - easeOut((t - (DISSOLVE_LAST - 0.1)) / 0.75);
    const crystalOpacity = 1 - settleMorph * 0.42;
    const dialProgress = clamp01((t - T0) / (NUM_WAVES * WAVE_DUR));

    ENGINE.renderCore(ctx, {
      cx,
      cy,
      baseRadius: curRadius,
      time: wall,
      mouseX: mx,
      mouseY: my,
      crystalOpacity,
      dialOpacity,
      dialProgress
    });

    const callouts = [];
    const traces = [];
    const flights = [];
    const ripples = [];

    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const px = Math.max(150, Math.min(W - 150, it.fx * W + Math.sin(wall * 0.7 + it.phase) * 4.5 - mx * 12));
      const py = Math.max(96, Math.min(H - 84, it.fy * H + Math.cos(wall * 0.6 + it.phase) * 3.5 - my * 9));

      if (t < CONV_PULL) {
        const st = getTermState(it.wi, it.idx, t);
        if (st.textAlpha <= 0.008) {
          it.el.style.opacity = '0';
        } else {
          const dispY = py + (st.liftY || 0);
          it.el.style.opacity = st.textAlpha.toFixed(3);
          it.el.style.filter = st.blur > 0.08 ? `blur(${st.blur.toFixed(2)}px)` : 'none';
          it.el.style.transform = `translate3d(${px}px, ${dispY}px, 0) translate(-50%, -50%) scale(${st.scale.toFixed(3)})`;
          if (st.callout) {
            callouts.push({ x: px, y: dispY, alpha: st.textAlpha });
          }
        }
        if (st.traceAlpha > 0.02) {
          traces.push({ x: px, y: py, alpha: st.traceAlpha });
        }
      } else {
        it.el.style.opacity = '0';
        const tx = posTargetX(it.pos, it.jitter);
        const fRaw = (t - (CONV_PULL + it.flyDelay)) / FLY_DUR;

        if (fRaw <= 0) {
          traces.push({ x: px, y: py, alpha: 1 });
        } else if (fRaw < 1) {
          const e = easeInOut(fRaw);
          const ctrlX = (px + tx) * 0.5 + it.jitter * 45;
          const ctrlY = Math.min(py, ty) - 50;
          const bx = (1 - e) * (1 - e) * px + 2 * (1 - e) * e * ctrlX + e * e * tx;
          const by = (1 - e) * (1 - e) * py + 2 * (1 - e) * e * ctrlY + e * e * ty;

          flights.push({
            sx: px, sy: py,
            cx: ctrlX, cy: ctrlY,
            tx, ty,
            bx, by,
            e,
            accent: it.accent
          });
        } else if (fRaw < 1.45) {
          ripples.push({ x: tx, p: (fRaw - 1) / 0.45 });
        }
      }
    }

    ENGINE.renderCalloutsAndTraces(ctx, cx, cy, dialR, callouts, traces);

    const threadProgress = t > (CONV_PULL - 0.15) ? easeOut((t - (CONV_PULL - 0.15)) / 1.15) : 0;

    ENGINE.renderSingleThread(ctx, {
      xr,
      xl,
      ty,
      threadProgress,
      time: wall,
      flights,
      ripples,
      hoveredNodeX: null
    });

    if (t >= T0 && t < DISSOLVE_LAST) {
      const wi = Math.min(NUM_WAVES - 1, Math.max(0, Math.floor((t - T0) / WAVE_DUR)));
      const local = ((t - T0) - wi * WAVE_DUR) / WAVE_DUR;
      const a = local < 0.12 ? local / 0.12 : (local > 0.88 ? (1 - local) / 0.12 : 1);
      centerWhisper.style.opacity = clamp01(a).toFixed(3);
      waveIndexEl.textContent = `${DATA.waves[wi].code} — ٠٦`;
      waveLabelEl.textContent = DATA.waves[wi].title;
    } else {
      centerWhisper.style.opacity = '0';
    }

    const isSettled = t >= SETTLED_AT;
    settledLayer.classList.toggle('visible', isSettled);

    // بعد استقرار شاشة العصب الناظم لمدة ٦.٢ ثانية كاملة للقراءة، ينتقل المشهد بسلاسة إلى الواجهة الزجاجية المتناسقة
    if (!autoTransitionFrozen && mode === 'intro' && t >= AUTO_ENTER_AT) {
      enterConvictionWorkspace({ stage: 0 });
    }
  }

  function enterNeuralWorkspace(opts) {
    const options = opts || {};
    if (mode === 'network' && !options.focusNodeId) return;
    mode = 'network';
    introStage.classList.add('exiting');
    if (CONVICTION) CONVICTION.deactivate();
    NETWORK.activate({ instant: Boolean(options.instant) });
    if (options.focusNodeId) {
      NETWORK.selectNode(options.focusNodeId, { instant: Boolean(options.instant) });
    }
    cornerBtn.textContent = 'مشهد المدخل ↻';
    syncModeSwitcherUI();
  }

  function enterConvictionWorkspace(opts) {
    if (!CONVICTION) return;
    const options = opts || {};
    mode = 'conviction';
    introStage.classList.add('exiting');
    NETWORK.deactivate();
    CONVICTION.activate({
      stage: options.stage,
      lens: options.lens,
      instant: Boolean(options.instant)
    });
    cornerBtn.textContent = 'مشهد المدخل ↻';
    syncModeSwitcherUI();
  }

  function replayIntro() {
    mode = 'intro';
    autoTransitionFrozen = false;
    animTime = 0;
    if (CONVICTION) CONVICTION.deactivate();
    NETWORK.deactivate();
    settledLayer.classList.remove('visible');
    introStage.classList.remove('exiting');
    cornerBtn.textContent = 'تخطي ⟵';
    syncModeSwitcherUI();
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (!autoTransitionFrozen) {
      animTime += dt;
    }

    mx += (targetMx - mx) * 0.05;
    my += (targetMy - my) * 0.05;

    if (mode === 'intro') {
      renderIntro(animTime, now / 1000);
    }

    requestAnimationFrame(loop);
  }

  function bindEvents() {
    cornerBtn.addEventListener('click', () => {
      if (mode === 'intro') {
        enterConvictionWorkspace({ stage: 0 });
      } else {
        replayIntro();
      }
    });

    const settledEnterBtn = document.getElementById('settled-enter-whisper');
    if (settledEnterBtn) {
      settledEnterBtn.addEventListener('click', () => {
        enterConvictionWorkspace({ stage: 0 });
      });
    }

    if (switcherEl && !switcherEl.hasAttribute('hidden')) {
      switcherEl.querySelectorAll('[data-switch-space]').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-switch-space');
          if (target === 'conviction' && mode !== 'conviction') {
            enterConvictionWorkspace();
          } else if (target === 'network' && mode !== 'network') {
            enterNeuralWorkspace({ instant: false });
          }
        });
      });
    }
  }

  window.addEventListener('resize', resize);
  resize();

  NETWORK.init();
  NETWORK.setJumpToLabHandler(nodeId => {
    enterNeuralWorkspace({ focusNodeId: nodeId, instant: false });
  });

  if (CONVICTION) {
    CONVICTION.init();
    if (CONVICTION.setEnterNetworkHandler) {
      CONVICTION.setEnterNetworkHandler(() => {
        enterNeuralWorkspace({ instant: false });
      });
    }
  }

  bindEvents();
  requestAnimationFrame(loop);

  // Deterministic inspection helper
  window.__setSpineDebugTime = function (sec, viewMode, extra) {
    const opts = extra || {};
    document.body.classList.add('no-transitions');
    if (viewMode === 'network') {
      enterNeuralWorkspace({ instant: true, focusNodeId: opts.select || null });
      if (opts.lens) NETWORK.setLens(opts.lens);
      return;
    }
    if (viewMode === 'conviction') {
      enterConvictionWorkspace({
        stage: typeof opts.stage === 'number' ? opts.stage : 0,
        lens: typeof opts.lens === 'number' ? opts.lens : 0,
        instant: true
      });
      return;
    }
    autoTransitionFrozen = true;
    mode = 'intro';
    if (CONVICTION) CONVICTION.deactivate();
    NETWORK.deactivate();
    introStage.classList.remove('exiting');
    syncModeSwitcherUI();
    animTime = sec;
    renderIntro(sec, sec);
  };
})();
