/* ==========================================================================
   العصب الناظم (نسخة ٠٧ النظيفة) — منظم شاشة المدخل والانتقال المدمج إلى الفضاء العصبي
   ========================================================================== */

(function () {
  const DATA = window.SPINE_DATA;
  const ENGINE = window.SpineEngine3D;
  const NETWORK = window.SpineNeuralNetwork;

  const clamp01 = x => Math.max(0, Math.min(1, x));
  const easeOut = x => 1 - Math.pow(1 - clamp01(x), 3);
  const easeInOut = x => {
    const c = clamp01(x);
    return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
  };

  // إيقاع شاشة المدخل المعتمدة بنقائها الكامل
  const T0 = 0.45;
  const WAVE_DUR = 3.45;
  const ITEM_STAGGER = 0.22;
  const NUM_WAVES = DATA.waves.length;
  const DISSOLVE_LAST = T0 + NUM_WAVES * WAVE_DUR;
  const CONV_PULL = DISSOLVE_LAST + 0.65;
  const FLY_DUR = 1.55;
  const SETTLED_AT = CONV_PULL + 1.65;
  const SETTLED_HOLD = 6.20;
  const AUTO_ENTER_AT = SETTLED_AT + SETTLED_HOLD;

  let mode = 'intro'; // 'intro' | 'network'
  let animTime = 0;
  let lastTs = performance.now();
  let autoTransitionFrozen = false;
  let hasShownInitialOnboarding = false;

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

  // بناء المصطلحات الطافية لست موجات موزعة دائرياً ٣٦٠ درجة بالكامل حول البلورة المركزية
  const nodesLayer = document.getElementById('nodes-layer');
  const rng = ENGINE.createRng(3319);
  const items = [];

  // توزيع دائري كامل ومتوازن يحيط بالعقدة من الأعلى واليمين والأسفل واليسار (٣٦٠ درجة) دون تداخل بين الموجات
  const evenDegs = [270, 330, 30, 90, 150, 210];
  const oddDegs  = [306, 0, 54, 126, 180, 234];

  function anglesForWave(count, isOddWave) {
    if (count === 6) return isOddWave ? oddDegs : evenDegs;
    const startDeg = isOddWave ? 305 : 270;
    const step = 360 / Math.max(1, count);
    const out = [];
    for (let k = 0; k < count; k++) out.push((startDeg + k * step) % 360);
    return out;
  }

  DATA.waves.forEach((wave, wi) => {
    const isOdd = wi % 2 === 1;
    const degSet = anglesForWave(wave.items.length, isOdd);
    wave.items.forEach((it, idx) => {
      const deg = degSet[idx % degSet.length];
      const rad = (deg * Math.PI) / 180;
      const cosA = Math.cos(rad);
      const sinA = Math.sin(rad);
      const isVerticalPole = Math.abs(cosA) < 0.15;
      const distTier = isVerticalPole ? 1.04 : (isOdd ? 0.87 : 0.95);
      const rxFrac = 0.35 * distTier;
      const ryFrac = 0.31 * distTier;

      const fx = 0.50 + cosA * rxFrac;
      const fy = 0.48 + sinA * ryFrac;

      const el = document.createElement('div');
      const sideCls = cosA > 0.25 ? ' term-side-right' : (Math.abs(cosA) <= 0.25 ? ' term-side-vertical' : ' term-side-left');
      el.className = 'floating-term' + sideCls;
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

  const introStage = document.getElementById('intro-stage');
  const centerWhisper = document.getElementById('center-wave-whisper');
  const waveIndexEl = document.getElementById('wave-index-num');
  const waveLabelEl = document.getElementById('wave-main-label');
  const settledLayer = document.getElementById('settled-layer');
  const cornerBtn = document.getElementById('minimal-corner-action');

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
            const halfW = (it.el.offsetWidth || 210) * 0.5;
            const pinX = it.fx > 0.56 ? (px - halfW + 8) : (it.fx < 0.44 ? (px + halfW - 8) : px);
            callouts.push({ x: pinX, y: dispY, alpha: st.textAlpha });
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

    if (!autoTransitionFrozen && mode === 'intro' && t >= AUTO_ENTER_AT) {
      enterUnifiedWorkspace({ openOnboarding: false });
    }
  }

  function enterUnifiedWorkspace(opts) {
    const options = opts || {};
    mode = 'network';
    document.body.classList.add('network-active');
    introStage.classList.add('exiting');
    const shouldOpenOnboarding = Boolean(options.openOnboarding);

    if (shouldOpenOnboarding) {
      hasShownInitialOnboarding = true;
    }

    NETWORK.activate({
      instant: Boolean(options.instant),
      openOnboarding: shouldOpenOnboarding,
      pathwayId: options.pathwayId || null,
      focusNodeId: options.focusNodeId || null,
      openCardId: options.openCardId || null,
      fullOverview: Boolean(options.fullOverview),
      showPlanned: Boolean(options.showPlanned),
      showAllRanks: Boolean(options.showAllRanks)
    });

    cornerBtn.textContent = 'مشهد المدخل ↻';
  }

  function replayIntro() {
    mode = 'intro';
    document.body.classList.remove('network-active');
    autoTransitionFrozen = false;
    animTime = 0;
    NETWORK.deactivate();
    settledLayer.classList.remove('visible');
    introStage.classList.remove('exiting');
    cornerBtn.textContent = 'تخطي إلى الفضاء العصبي ⟵';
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
        enterUnifiedWorkspace({ openOnboarding: false });
      } else {
        replayIntro();
      }
    });

    const settledEnterBtn = document.getElementById('settled-enter-whisper');
    if (settledEnterBtn) {
      settledEnterBtn.addEventListener('click', () => {
        enterUnifiedWorkspace({ openOnboarding: false });
      });
    }

    const dockReplayBtn = document.getElementById('dock-btn-replay-intro');
    if (dockReplayBtn) {
      dockReplayBtn.addEventListener('click', () => {
        replayIntro();
      });
    }
  }

  window.addEventListener('resize', resize);
  resize();

  NETWORK.init();
  bindEvents();

  // دعم الدخول المباشر عبر معاملات الرابط عند الحاجة للفحص أو المشاركة المباشرة
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get('introSec')) {
      autoTransitionFrozen = true;
      mode = 'intro';
      const s = parseFloat(params.get('introSec')) || 2.4;
      animTime = s;
      renderIntro(s, s);
    } else if (params.get('mode') === 'network' || params.get('openCard') || params.get('select') || params.get('pathway')) {
      document.body.classList.add('no-transitions');
      enterUnifiedWorkspace({
        instant: true,
        openOnboarding: params.get('deck') === 'onboarding',
        pathwayId: params.get('pathway') || null,
        focusNodeId: params.get('select') || null,
        openCardId: params.get('openCard') || null,
        fullOverview: params.get('view') === 'full'
      });
      if (params.get('lens')) NETWORK.setLens(params.get('lens'));
    }
  } catch (_) {}

  requestAnimationFrame(loop);

  // أداة فحص وضبط مباشر للمعاينة الدقيقة
  window.__setSpineDebugTime = function (sec, viewMode, extra) {
    const opts = extra || {};
    document.body.classList.add('no-transitions');
    if (viewMode === 'network') {
      const openOb = opts.deck === 'onboarding';
      enterUnifiedWorkspace({
        instant: true,
        openOnboarding: openOb,
        pathwayId: opts.pathway || null,
        focusNodeId: opts.select || null,
        openCardId: opts.openCard || null,
        showPlanned: Boolean(opts.planned),
        showAllRanks: Boolean(opts.allRanks)
      });
      if (opts.lens) NETWORK.setLens(opts.lens);
      return;
    }
    autoTransitionFrozen = true;
    mode = 'intro';
    NETWORK.deactivate();
    introStage.classList.remove('exiting');
    animTime = sec;
    renderIntro(sec, sec);
  };
})();
