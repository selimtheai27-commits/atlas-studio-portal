/* ==========================================================================
   العصب الناظم — العرض الهيكلي المتدرج (البناء الهرمي المريح للعين)
   ٤ مستويات غوص متدرجة + شريط مسار دائم + وثيقة التأصيل المنهجي + إيداع المواد والقواعد
   ========================================================================== */

window.SpineHierarchyView = (function () {
  const STORAGE_KEY = 'strategic_spine_hierarchy_v5';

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

  function resolveDocHref(rawPath) {
    if (!rawPath) return '';
    if (window.SPINE_BASE_CONCEPTS_URL && rawPath.indexOf('../Our Main Concepts/') === 0) {
      const fileName = rawPath.slice('../Our Main Concepts/'.length);
      return window.SPINE_BASE_CONCEPTS_URL + encodeURI(fileName);
    }
    return encodeURI(rawPath);
  }

  let isActive = false;
  let jumpToNetworkCallback = null;

  // حالة التصفح الحالية داخل العرض الهيكلي
  let route = {
    view: 'stages', // 'stages' | 'stage1' | 'wing' | 'matrix' | 'item'
    wingId: null,
    branchId: null,
    itemId: null
  };

  // البيانات التفاعلية المحفوظة محلياً
  let userState = {
    focusByWing: {},
    customItems: [],
    customPolicies: []
  };

  // مراجع عناصر الصفحة
  let rootEl = null;
  let breadcrumbTrailEl = null;
  let contentStageEl = null;
  let philModalEl = null;
  let philBodyEl = null;
  let addModalEl = null;

  function loadState() {
    const DATA = window.SPINE_DATA;
    const defaults = {};
    (DATA.stage1Wings || []).forEach(w => {
      defaults[w.id] = w.defaultFocusBranchId || (w.branches[0] && w.branches[0].id) || null;
    });
    userState.focusByWing = Object.assign({}, defaults);
    userState.customItems = [];
    userState.customPolicies = [];

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        if (parsed.focusByWing && typeof parsed.focusByWing === 'object') {
          Object.assign(userState.focusByWing, parsed.focusByWing);
        }
        if (Array.isArray(parsed.customItems)) {
          userState.customItems = parsed.customItems;
        }
        if (Array.isArray(parsed.customPolicies)) {
          userState.customPolicies = parsed.customPolicies;
        }
      }
    } catch (_) {
      // تجاهل أي خطأ في التخزين المحلي
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userState));
    } catch (_) {
      // تجاهل أخطاء الحفظ
    }
  }

  function getMergedWings() {
    const DATA = window.SPINE_DATA;
    return (DATA.stage1Wings || []).map(wing => {
      const focusId = userState.focusByWing[wing.id] || wing.defaultFocusBranchId;
      const branches = (wing.branches || []).map(br => {
        const extra = userState.customItems.filter(
          ci => ci.wingId === wing.id && ci.branchId === br.id
        );
        return Object.assign({}, br, {
          isFocus: br.id === focusId,
          items: (br.items || []).concat(extra)
        });
      });
      return Object.assign({}, wing, {
        focusBranchId: focusId,
        branches
      });
    });
  }

  function getMergedPolicies() {
    const DATA = window.SPINE_DATA;
    return (DATA.governingPolicies || []).concat(userState.customPolicies || []);
  }

  function computeStage1Metrics() {
    const wings = getMergedWings();
    const policies = getMergedPolicies();
    let totalItems = 0;
    let populatedBranches = 0;
    let vacantBranches = 0;

    wings.forEach(w => {
      w.branches.forEach(b => {
        totalItems += b.items.length;
        if (b.items.length > 0) populatedBranches += 1;
        else vacantBranches += 1;
      });
    });

    return {
      wingsCount: wings.length,
      totalItems,
      policiesCount: policies.length,
      populatedBranches,
      vacantBranches,
      totalBranches: populatedBranches + vacantBranches
    };
  }

  // ==========================================================================
  // شريط المسار العلوي الدائم (البوصلة المرجعية)
  // ==========================================================================
  function renderBreadcrumb() {
    if (!breadcrumbTrailEl) return;
    const wings = getMergedWings();
    const crumbs = [];

    crumbs.push({
      label: 'المراحل الأربع',
      active: route.view === 'stages',
      onClick: () => navigateTo({ view: 'stages' })
    });

    if (route.view !== 'stages') {
      crumbs.push({
        label: 'المرحلة الأولى: تأصيل السنن والقواعد الحاكمة',
        active: route.view === 'stage1',
        onClick: () => navigateTo({ view: 'stage1' })
      });
    }

    if (route.view === 'matrix') {
      crumbs.push({
        label: window.SPINE_DATA.outputMatrixMeta.title,
        active: true,
        onClick: null
      });
    } else if (route.view === 'wing' || route.view === 'item') {
      const wing = wings.find(w => w.id === route.wingId);
      if (wing) {
        crumbs.push({
          label: wing.title,
          active: route.view === 'wing',
          onClick: () => navigateTo({ view: 'wing', wingId: wing.id })
        });

        if (route.view === 'item') {
          const br = wing.branches.find(b => b.id === route.branchId);
          const it = br && br.items.find(x => x.id === route.itemId);
          if (it) {
            const shortTitle = it.title.split('—')[0].trim();
            crumbs.push({
              label: shortTitle,
              active: true,
              onClick: null
            });
          }
        }
      }
    }

    breadcrumbTrailEl.innerHTML = '';
    crumbs.forEach((c, idx) => {
      if (idx > 0) {
        const sep = document.createElement('span');
        sep.className = 'hv-crumb-sep';
        sep.textContent = '←';
        breadcrumbTrailEl.appendChild(sep);
      }

      if (c.active || !c.onClick) {
        const cur = document.createElement('span');
        cur.className = 'hv-crumb-current';
        cur.textContent = c.label;
        breadcrumbTrailEl.appendChild(cur);
      } else {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'hv-crumb-link';
        btn.textContent = c.label;
        btn.addEventListener('click', c.onClick);
        breadcrumbTrailEl.appendChild(btn);
      }
    });
  }

  // ==========================================================================
  // المستوى الأول: لوحة المراحل الأربع المتراصة تحت بعضها
  // ==========================================================================
  function renderStagesLevel() {
    const DATA = window.SPINE_DATA;
    const stats = computeStage1Metrics();
    const wings = getMergedWings();

    const wingPillsHtml = wings.map(w => `
      <span class="hv-stage-wing-pill">
        <span class="hv-pill-dot"></span>
        <span>${escapeHtml(w.code)}. ${escapeHtml(w.title.replace('جناح ', ''))}</span>
      </span>
    `).join('') + `
      <span class="hv-stage-wing-pill matrix-pill">
        <span class="hv-pill-dot crimson"></span>
        <span>${escapeHtml(DATA.outputMatrixMeta.title)}</span>
      </span>
    `;

    const slabsHtml = (DATA.stages || []).map(st => {
      if (st.active && !st.locked) {
        return `
          <article class="hv-stage-slab active-slab" data-open-stage1="true" tabindex="0" role="button" aria-label="فتح المرحلة الأولى">
            <div class="hv-slab-top-row">
              <div class="hv-slab-identity">
                <span class="hv-slab-code active">${escapeHtml(st.code)}</span>
                <span class="hv-slab-stage-kicker">${escapeHtml(st.stageLabel)} • ${escapeHtml(st.essenceTag)}</span>
              </div>
              <div class="hv-slab-status-badge live">
                <span class="hv-live-pulse"></span>
                <span>${escapeHtml(st.statusText)}</span>
              </div>
            </div>

            <div class="hv-slab-main-grid">
              <div class="hv-slab-main-text">
                <h2 class="hv-slab-title">${escapeHtml(st.fullTitle)}</h2>
                <p class="hv-slab-desc">${escapeHtml(st.description)}</p>
              </div>
              <div class="hv-slab-cta-col">
                <span class="hv-enter-stage-btn">الغوص في أجنحة المرحلة ⟵</span>
              </div>
            </div>

            <div class="hv-slab-footer">
              <div class="hv-wing-pills-wrap">${wingPillsHtml}</div>
              <div class="hv-slab-metrics">
                <span><strong>${toArNum(stats.wingsCount)}</strong> أجنحة مرجعية + مصفوفة جامعة</span>
                <span class="hv-dot-sep">•</span>
                <span><strong>${toArNum(stats.totalItems)}</strong> مواد مؤصلة ومراجعة</span>
                <span class="hv-dot-sep">•</span>
                <span><strong>${toArNum(stats.policiesCount)}</strong> قوانين حاكمة مستنبطة</span>
                <span class="hv-dot-sep">•</span>
                <span><strong>${toArNum(stats.vacantBranches)}</strong> تفريعات شاغرة قيد البحث</span>
              </div>
            </div>
          </article>
        `;
      }

      return `
        <article class="hv-stage-slab locked-slab" aria-disabled="true">
          <div class="hv-slab-top-row">
            <div class="hv-slab-identity">
              <span class="hv-slab-code locked">${escapeHtml(st.code)}</span>
              <span class="hv-slab-stage-kicker">${escapeHtml(st.stageLabel)} • ${escapeHtml(st.essenceTag)}</span>
            </div>
            <div class="hv-slab-status-badge locked">
              <svg class="hv-lock-svg" viewBox="0 0 24 24" aria-hidden="true">
                <rect x="5" y="11" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.7" />
                <path d="M8 11V7.5a4 4 0 0 1 8 0V11" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" />
              </svg>
              <span>${escapeHtml(st.statusText)}</span>
            </div>
          </div>

          <div class="hv-slab-main-text">
            <h2 class="hv-slab-title">${escapeHtml(st.fullTitle)}</h2>
            <p class="hv-slab-desc">${escapeHtml(st.description)}</p>
          </div>
        </article>
      `;
    }).join('');

    contentStageEl.innerHTML = `
      <div class="hv-level-container hv-fade-in">
        <header class="hv-intro-banner">
          <div class="hv-intro-copy">
            <div class="hv-eyebrow">البنية الحاكمة لمنظومة البناء الاستراتيجي</div>
            <h1 class="hv-page-title">العصب الناظم — التدرج المنهجي للمراحل الأربع</h1>
            <p class="hv-page-lead">
              المصفاة الاستراتيجية والمرجعية الواحدة التي تمنع بناء الأدوات والمشاريع في الفراغ، وتضبط إيقاع العمل عبر أربع مراتب متتالية لا يُقفز على إحداها قبل إحكام ما قبلها.
            </p>
          </div>
          <div class="hv-intro-actions">
            <button type="button" class="hv-philosophy-trigger" id="hv-open-phil-hero">
              <span class="hv-phil-icon">✦</span>
              <span class="hv-phil-btn-copy">
                <strong>فلسفة العصب الناظم ومنطق تقسيمه الرباعي</strong>
                <small>قراءة التأصيل الشرعي والعسكري لترتيب المراحل</small>
              </span>
              <span class="hv-phil-arrow">⟵</span>
            </button>
          </div>
        </header>

        <div class="hv-slabs-stack">
          ${slabsHtml}
        </div>
      </div>
    `;

    const openPhilBtn = contentStageEl.querySelector('#hv-open-phil-hero');
    if (openPhilBtn) {
      openPhilBtn.addEventListener('click', openPhilosophy);
    }

    const stage1Card = contentStageEl.querySelector('[data-open-stage1="true"]');
    if (stage1Card) {
      stage1Card.addEventListener('click', () => navigateTo({ view: 'stage1' }));
      stage1Card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigateTo({ view: 'stage1' });
        }
      });
    }
  }

  // ==========================================================================
  // المستوى الثاني: الغوص داخل المرحلة الأولى (٣ أجنحة مرجعية + مصفوفة السياسات المعتمدة)
  // ==========================================================================
  function renderStage1Level() {
    const DATA = window.SPINE_DATA;
    const wings = getMergedWings();
    const policies = getMergedPolicies();

    const wingsHtml = wings.map(w => {
      const focusBranch = w.branches.find(b => b.isFocus) || w.branches[0];
      const totalItems = w.branches.reduce((acc, b) => acc + b.items.length, 0);
      const vacantCount = w.branches.filter(b => b.items.length === 0).length;

      const miniBranches = w.branches.map(b => `
        <li class="hv-wing-mini-branch ${b.isFocus ? 'is-focus' : ''}">
          <span class="hv-mini-branch-mark">${b.isFocus ? '★' : '•'}</span>
          <span class="hv-mini-branch-name">${escapeHtml(b.title)}</span>
          <span class="hv-mini-branch-count ${b.items.length ? 'has-items' : 'is-vacant'}">
            ${b.items.length ? `${toArNum(b.items.length)} مؤصل` : 'شاغر'}
          </span>
        </li>
      `).join('');

      return `
        <article class="hv-wing-card" data-wing-id="${escapeHtml(w.id)}" tabindex="0" role="button">
          <div class="hv-wing-card-top">
            <span class="hv-wing-num">${escapeHtml(w.code)}</span>
            <span class="hv-wing-kind">${escapeHtml(w.kind)}</span>
          </div>

          <h2 class="hv-wing-title">${escapeHtml(w.title)}</h2>
          <div class="hv-wing-sub">${escapeHtml(w.subtitle)}</div>
          <p class="hv-wing-summary">${escapeHtml(w.summary)}</p>

          <div class="hv-wing-focus-callout">
            <span class="hv-focus-star">★</span>
            <div>
              <div class="hv-focus-lbl">تفريعة التركيز المباشر المختارة</div>
              <div class="hv-focus-val">${escapeHtml(focusBranch ? focusBranch.title : '')}</div>
            </div>
          </div>

          <ul class="hv-wing-mini-list">
            ${miniBranches}
          </ul>

          <div class="hv-wing-card-foot">
            <span class="hv-wing-stat-txt">
              ${totalItems > 0 ? `${toArNum(totalItems)} مواد مراجعة` : 'الأوعية جاهزة للتغذية'} • ${toArNum(vacantCount)} تفريعات شاغرة
            </span>
            <span class="hv-wing-open-lbl">استعراض التفريعات ⟵</span>
          </div>
        </article>
      `;
    }).join('');

    const samplePoliciesHtml = policies.slice(0, 4).map(p => `
      <span class="hv-matrix-preview-chip">${escapeHtml(p.code)}: ${escapeHtml(p.title)}</span>
    `).join('');

    contentStageEl.innerHTML = `
      <div class="hv-level-container hv-fade-in">
        <header class="hv-stage1-header">
          <div>
            <div class="hv-eyebrow">المرحلة الأولى • الدستور الحاكم للمنظومة</div>
            <h1 class="hv-page-title">تأصيل السنن والقواعد الحاكمة (استقراء المراجع والتجارب)</h1>
          </div>
          <button type="button" class="hv-back-btn" data-back-stages="true">← العودة للمراحل الأربع</button>
        </header>

        <div class="hv-methodology-strip">
          <div class="hv-meth-badge">منهجية العمل والتركيز</div>
          <p class="hv-meth-text">${escapeHtml(DATA.stage1MethodologyNote)}</p>
        </div>

        <div class="hv-wings-grid">
          ${wingsHtml}
        </div>

        <article class="hv-matrix-crown-card" id="hv-open-matrix-card" tabindex="0" role="button">
          <div class="hv-matrix-crown-top">
            <div class="hv-matrix-crown-kicker">
              <span class="hv-crown-dot"></span>
              <span>${escapeHtml(DATA.outputMatrixMeta.code)} • الخزانة الحاكمة للمرحلة الأولى</span>
            </div>
            <span class="hv-crown-count-pill">${toArNum(policies.length)} بطاقات قوانين حاكمة معتمدة</span>
          </div>

          <div class="hv-matrix-crown-main">
            <div>
              <h2 class="hv-matrix-crown-title">${escapeHtml(DATA.outputMatrixMeta.title)}</h2>
              <p class="hv-matrix-crown-desc">${escapeHtml(DATA.outputMatrixMeta.description)}</p>
            </div>
            <span class="hv-enter-stage-btn dark">فتح مصفوفة القوانين الحاكمة ⟵</span>
          </div>

          <div class="hv-matrix-preview-row">
            ${samplePoliciesHtml}
            ${policies.length > 4 ? `<span class="hv-matrix-preview-more">+ ${toArNum(policies.length - 4)} قواعد أخرى</span>` : ''}
          </div>
        </article>
      </div>
    `;

    const backBtn = contentStageEl.querySelector('[data-back-stages="true"]');
    if (backBtn) {
      backBtn.addEventListener('click', () => navigateTo({ view: 'stages' }));
    }

    contentStageEl.querySelectorAll('[data-wing-id]').forEach(card => {
      const wId = card.getAttribute('data-wing-id');
      card.addEventListener('click', () => navigateTo({ view: 'wing', wingId: wId }));
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigateTo({ view: 'wing', wingId: wId });
        }
      });
    });

    const matrixCard = contentStageEl.querySelector('#hv-open-matrix-card');
    if (matrixCard) {
      matrixCard.addEventListener('click', () => navigateTo({ view: 'matrix' }));
      matrixCard.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigateTo({ view: 'matrix' });
        }
      });
    }
  }

  // ==========================================================================
  // المستوى الثالث (أ): التفريعات الأربعة داخل جناح مرجعي
  // ==========================================================================
  function renderWingLevel() {
    const wings = getMergedWings();
    const wing = wings.find(w => w.id === route.wingId) || wings[0];
    if (!wing) {
      navigateTo({ view: 'stage1' });
      return;
    }

    const branchesHtml = wing.branches.map(br => {
      const modeBadge = br.isFocus
        ? `<span class="hv-branch-mode-badge focus">★ تفريعة التركيز المباشر في هذا الجناح</span>`
        : `<span class="hv-branch-mode-badge ai-assist">مسار الاستخلاص الذكي المساند — لتوفير الوقت</span>`;

      const switchFocusBtn = !br.isFocus
        ? `<button type="button" class="hv-make-focus-btn" data-set-focus="${escapeHtml(br.id)}">اعتماد كتفريعة تركيز ★</button>`
        : '';

      let itemsAreaHtml = '';
      if (br.items && br.items.length > 0) {
        itemsAreaHtml = `
          <div class="hv-branch-items-grid">
            ${br.items.map(it => `
              <article class="hv-item-card" data-open-item="${escapeHtml(it.id)}" data-branch-id="${escapeHtml(br.id)}" tabindex="0" role="button">
                <div class="hv-item-card-top">
                  <span class="hv-item-tag">${escapeHtml(it.tag || 'مادة مؤصلة')}</span>
                  <span class="hv-item-status-pill">مُراجَع ومعتمد</span>
                </div>
                <h4 class="hv-item-title">${escapeHtml(it.title)}</h4>
                <p class="hv-item-rule-preview">${escapeHtml(it.derivedRule)}</p>
                <div class="hv-item-card-foot">
                  <span>فتح صحيفة القراءة الكاملة ⟵</span>
                </div>
              </article>
            `).join('')}
          </div>
        `;
      } else {
        itemsAreaHtml = `
          <div class="hv-vacant-slot">
            <div class="hv-vacant-info">
              <span class="hv-vacant-dot"></span>
              <div>
                <div class="hv-vacant-title">مساحة شاغرة حالياً — لم تُبحث ولم تُراجع بعد</div>
                <p class="hv-vacant-sub">تُترك شاغرة بأمانة منهجية دون حشو، وتُعبأ تدريجياً فور استقراء واعتماد أوراق هذا التفريع.</p>
              </div>
            </div>
            <button type="button" class="hv-vacant-add-btn" data-add-in-branch="${escapeHtml(br.id)}">+ إيداع مادة معتمدة</button>
          </div>
        `;
      }

      return `
        <section class="hv-branch-block ${br.isFocus ? 'focus-branch' : ''}" id="branch-${escapeHtml(br.id)}">
          <div class="hv-branch-head">
            <div class="hv-branch-title-wrap">
              <span class="hv-branch-code">${escapeHtml(br.code)}</span>
              <div>
                <h3 class="hv-branch-title">${escapeHtml(br.title)}</h3>
                <p class="hv-branch-scope">${escapeHtml(br.scope)}</p>
              </div>
            </div>
            <div class="hv-branch-head-actions">
              ${modeBadge}
              ${switchFocusBtn}
              ${br.items.length > 0 ? `<button type="button" class="hv-subtle-add-btn" data-add-in-branch="${escapeHtml(br.id)}">+ مادة</button>` : ''}
            </div>
          </div>
          ${itemsAreaHtml}
        </section>
      `;
    }).join('');

    contentStageEl.innerHTML = `
      <div class="hv-level-container hv-fade-in">
        <header class="hv-stage1-header">
          <div>
            <div class="hv-eyebrow">المرحلة الأولى • الجناح ${escapeHtml(wing.code)} (${escapeHtml(wing.subtitle)})</div>
            <h1 class="hv-page-title">${escapeHtml(wing.title)}</h1>
            <p class="hv-page-lead compact">${escapeHtml(wing.summary)}</p>
          </div>
          <div class="hv-header-btn-group">
            <button type="button" class="hv-primary-outline-btn" id="hv-wing-add-btn">+ إيداع مادة في الجناح</button>
            <button type="button" class="hv-back-btn" id="hv-back-to-stage1">← أجنحة المرحلة الأولى</button>
          </div>
        </header>

        <div class="hv-branches-stack">
          ${branchesHtml}
        </div>
      </div>
    `;

    contentStageEl.querySelector('#hv-back-to-stage1').addEventListener('click', () => {
      navigateTo({ view: 'stage1' });
    });

    contentStageEl.querySelector('#hv-wing-add-btn').addEventListener('click', () => {
      openAddModal({ mode: 'item', wingId: wing.id, branchId: wing.focusBranchId });
    });

    contentStageEl.querySelectorAll('[data-set-focus]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bId = btn.getAttribute('data-set-focus');
        userState.focusByWing[wing.id] = bId;
        saveState();
        renderWingLevel();
      });
    });

    contentStageEl.querySelectorAll('[data-add-in-branch]').forEach(btn => {
      btn.addEventListener('click', () => {
        const bId = btn.getAttribute('data-add-in-branch');
        openAddModal({ mode: 'item', wingId: wing.id, branchId: bId });
      });
    });

    contentStageEl.querySelectorAll('[data-open-item]').forEach(card => {
      const itemId = card.getAttribute('data-open-item');
      const branchId = card.getAttribute('data-branch-id');
      card.addEventListener('click', () => {
        navigateTo({ view: 'item', wingId: wing.id, branchId, itemId });
      });
      card.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigateTo({ view: 'item', wingId: wing.id, branchId, itemId });
        }
      });
    });
  }

  // ==========================================================================
  // المستوى الثالث (ب): مصفوفة السياسات والسنن المعتمدة (بطاقات القوانين الحاكمة)
  // ==========================================================================
  function renderMatrixLevel() {
    const DATA = window.SPINE_DATA;
    const policies = getMergedPolicies();

    const cardsHtml = policies.map(pol => {
      const neuralNodeId = 'nn-' + pol.id;
      return `
        <article class="hv-policy-card">
          <div class="hv-policy-top">
            <span class="hv-policy-code">${escapeHtml(pol.code)}</span>
            <button type="button" class="hv-policy-neural-btn" data-jump-neural="${escapeHtml(neuralNodeId)}">
              معاينة التشابك العصبي للقاعدة ☍
            </button>
          </div>

          <h3 class="hv-policy-title">${escapeHtml(pol.title)}</h3>

          <div class="hv-policy-rule-box">
            <div class="hv-box-kicker">نص القاعدة الحاكمة</div>
            <p>${escapeHtml(pol.ruleText)}</p>
          </div>

          <div class="hv-policy-refs-grid">
            <div class="hv-ref-cell">
              <span class="hv-ref-lbl">المصدر الشرعي والأصولي</span>
              <p>${escapeHtml(pol.shariaRef)}</p>
            </div>
            <div class="hv-ref-cell">
              <span class="hv-ref-lbl">المصدر العسكري والاستراتيجي</span>
              <p>${escapeHtml(pol.militaryRef)}</p>
            </div>
            <div class="hv-ref-cell">
              <span class="hv-ref-lbl">المصدر التاريخي والمقارن</span>
              <p>${escapeHtml(pol.historyRef)}</p>
            </div>
          </div>

          <div class="hv-policy-mandate-box">
            <div class="hv-box-kicker crimson">السياسة الملزمة المترتبة عليها في عملنا</div>
            <p>${escapeHtml(pol.mandatoryPolicy)}</p>
          </div>

          <div class="hv-policy-feeds-foot">
            <span class="hv-feeds-arrow">↤</span>
            <span>${escapeHtml(pol.feedsNote || 'تغذي المراحل اللاحقة فور استكمال واعتماد المرحلة الأولى.')}</span>
          </div>
        </article>
      `;
    }).join('');

    contentStageEl.innerHTML = `
      <div class="hv-level-container hv-fade-in">
        <header class="hv-stage1-header">
          <div>
            <div class="hv-eyebrow">المخرج الحاكم للمرحلة الأولى • الخزانة النهائية للسنن والضوابط</div>
            <h1 class="hv-page-title">${escapeHtml(DATA.outputMatrixMeta.title)}</h1>
            <p class="hv-page-lead compact">${escapeHtml(DATA.outputMatrixMeta.description)}</p>
          </div>
          <div class="hv-header-btn-group">
            <button type="button" class="hv-primary-outline-btn" id="hv-add-policy-btn">+ اعتماد بطاقة قانون حاكم</button>
            <button type="button" class="hv-back-btn" id="hv-matrix-back-btn">← أجنحة المرحلة الأولى</button>
          </div>
        </header>

        <div class="hv-policies-grid">
          ${cardsHtml}
        </div>
      </div>
    `;

    contentStageEl.querySelector('#hv-matrix-back-btn').addEventListener('click', () => {
      navigateTo({ view: 'stage1' });
    });

    contentStageEl.querySelector('#hv-add-policy-btn').addEventListener('click', () => {
      openAddModal({ mode: 'policy' });
    });

    contentStageEl.querySelectorAll('[data-jump-neural]').forEach(btn => {
      btn.addEventListener('click', () => {
        const nodeId = btn.getAttribute('data-jump-neural');
        if (jumpToNetworkCallback) {
          jumpToNetworkCallback(nodeId);
        }
      });
    });
  }

  // ==========================================================================
  // المستوى الرابع: صحيفة القراءة الكاملة (الشاهد، التحليل، والقاعدة المستنبطة)
  // ==========================================================================
  function renderItemSheetLevel() {
    const wings = getMergedWings();
    const wing = wings.find(w => w.id === route.wingId);
    const branch = wing && wing.branches.find(b => b.id === route.branchId);
    const item = branch && branch.items.find(x => x.id === route.itemId);

    if (!wing || !branch || !item) {
      navigateTo({ view: 'stage1' });
      return;
    }

    // بناء قائمة مرتبة بكل مواد الجناح للتنقل السلس بين الصحائف
    const flatWingItems = [];
    wing.branches.forEach(b => {
      b.items.forEach(it => {
        flatWingItems.push({ branchId: b.id, branchTitle: b.title, item: it });
      });
    });
    const curIdx = flatWingItems.findIndex(x => x.item.id === item.id);
    const prevEntry = curIdx > 0 ? flatWingItems[curIdx - 1] : null;
    const nextEntry = curIdx >= 0 && curIdx < flatWingItems.length - 1 ? flatWingItems[curIdx + 1] : null;

    const docHref = resolveDocHref(item.sourceDoc);

    contentStageEl.innerHTML = `
      <div class="hv-level-container hv-sheet-container hv-fade-in">
        <article class="hv-reading-sheet">
          <header class="hv-sheet-header">
            <div class="hv-sheet-meta-row">
              <span class="hv-sheet-wing-badge">${escapeHtml(wing.title)} • ${escapeHtml(branch.title)}</span>
              <span class="hv-sheet-tag-pill">${escapeHtml(item.tag || 'مادة مؤصلة')}</span>
            </div>
            <h1 class="hv-sheet-title">${escapeHtml(item.title)}</h1>
          </header>

          <section class="hv-sheet-section">
            <div class="hv-sheet-sec-label">
              <span class="hv-sec-num">٠١</span>
              <span>الشاهد والتأصيل المرجعي</span>
            </div>
            <blockquote class="hv-witness-quote">
              ${escapeHtml(item.witness)}
            </blockquote>
          </section>

          <section class="hv-sheet-section">
            <div class="hv-sheet-sec-label">
              <span class="hv-sec-num">٠٢</span>
              <span>التحليل الاستراتيجي والهندسي</span>
            </div>
            <p class="hv-analysis-prose">
              ${escapeHtml(item.analysis)}
            </p>
          </section>

          <section class="hv-sheet-verdict-box">
            <div class="hv-verdict-head">
              <span class="hv-verdict-pulse"></span>
              <span>٠٣ — السياسة أو القاعدة الحاكمة المستنبطة (تنتقل لمصفوفة المرحلة الأولى والمراحل التالية)</span>
            </div>
            <p class="hv-verdict-rule-text">
              ${escapeHtml(item.derivedRule)}
            </p>
          </section>

          <footer class="hv-sheet-footer">
            <div class="hv-sheet-footer-right">
              <button type="button" class="hv-back-btn" id="hv-sheet-back-wing">← العودة لتفريعات الجناح</button>
              ${docHref ? `<a class="hv-doc-link" href="${docHref}" target="_blank" rel="noopener">فتح الوثيقة المرجعية الأصلية ↗</a>` : ''}
            </div>

            <div class="hv-sheet-pagination">
              ${prevEntry ? `<button type="button" class="hv-page-nav-btn" id="hv-prev-item">→ الصحيفة السابقة</button>` : ''}
              ${nextEntry ? `<button type="button" class="hv-page-nav-btn primary" id="hv-next-item">الصحيفة التالية ←</button>` : ''}
            </div>
          </footer>
        </article>
      </div>
    `;

    contentStageEl.querySelector('#hv-sheet-back-wing').addEventListener('click', () => {
      navigateTo({ view: 'wing', wingId: wing.id });
    });

    if (prevEntry) {
      contentStageEl.querySelector('#hv-prev-item').addEventListener('click', () => {
        navigateTo({ view: 'item', wingId: wing.id, branchId: prevEntry.branchId, itemId: prevEntry.item.id });
      });
    }
    if (nextEntry) {
      contentStageEl.querySelector('#hv-next-item').addEventListener('click', () => {
        navigateTo({ view: 'item', wingId: wing.id, branchId: nextEntry.branchId, itemId: nextEntry.item.id });
      });
    }
  }

  // ==========================================================================
  // التوجيه الموحد بين المستويات الأربعة
  // ==========================================================================
  function renderCurrentRoute() {
    if (!contentStageEl) return;
    renderBreadcrumb();
    if (route.view === 'stages') {
      renderStagesLevel();
    } else if (route.view === 'stage1') {
      renderStage1Level();
    } else if (route.view === 'wing') {
      renderWingLevel();
    } else if (route.view === 'matrix') {
      renderMatrixLevel();
    } else if (route.view === 'item') {
      renderItemSheetLevel();
    } else {
      route.view = 'stages';
      renderStagesLevel();
    }
    contentStageEl.scrollTop = 0;
  }

  function navigateTo(nextRoute) {
    route = Object.assign({
      view: 'stages',
      wingId: null,
      branchId: null,
      itemId: null
    }, nextRoute || {});
    renderCurrentRoute();
  }

  // ==========================================================================
  // نافذة «فلسفة العصب الناظم ومنطق تقسيمه الرباعي» (النص الكامل حرفياً)
  // ==========================================================================
  function populatePhilosophyModal() {
    if (!philBodyEl) return;
    const DATA = window.SPINE_DATA;
    const P = DATA.philosophy;

    const shariaRanksHtml = P.whyFour.sharia.ranks.map(r => `
      <div class="phil-rank-item">
        <span class="phil-rank-num">${escapeHtml(r.code)}</span>
        <div>
          <strong>${escapeHtml(r.name)}:</strong>
          <span>${escapeHtml(r.desc)}</span>
        </div>
      </div>
    `).join('');

    const milChainHtml = P.whyFour.military.chain.map((step, idx) => `
      <span class="phil-chain-step">
        <span class="phil-chain-idx">${toArNum(idx + 1)}</span>
        <span>${escapeHtml(step)}</span>
      </span>
      ${idx < P.whyFour.military.chain.length - 1 ? '<span class="phil-chain-arrow">←</span>' : ''}
    `).join('');

    const stagesSummaryHtml = (DATA.stages || []).map(s => `
      <div class="phil-stage-row">
        <div class="phil-stage-head">
          <span class="phil-stage-code">${escapeHtml(s.code)}</span>
          <strong>${escapeHtml(s.fullTitle)}</strong>
        </div>
        <p>${escapeHtml(s.description)}</p>
      </div>
    `).join('');

    philBodyEl.innerHTML = `
      <section class="phil-block">
        <div class="phil-sec-kicker">١. التعريف الجامع والوظيفة الحاكمة</div>
        <h3 class="phil-sec-title">${escapeHtml(P.whatIs.title)}</h3>
        <p class="phil-prose">${escapeHtml(P.whatIs.body)}</p>
      </section>

      <section class="phil-block">
        <div class="phil-sec-kicker">٢. التأصيل المنهجي للترتيب الرباعي</div>
        <h3 class="phil-sec-title">${escapeHtml(P.whyFour.title)}</h3>
        <p class="phil-prose">${escapeHtml(P.whyFour.intro)}</p>

        <div class="phil-pillars-grid">
          <div class="phil-pillar-card">
            <h4 class="phil-pillar-title">${escapeHtml(P.whyFour.sharia.title)}</h4>
            <p class="phil-pillar-lead">${escapeHtml(P.whyFour.sharia.lead)}</p>
            <div class="phil-ranks-list">
              ${shariaRanksHtml}
            </div>
          </div>

          <div class="phil-pillar-card">
            <h4 class="phil-pillar-title">${escapeHtml(P.whyFour.military.title)}</h4>
            <p class="phil-pillar-lead">${escapeHtml(P.whyFour.military.lead)}</p>
            <div class="phil-chain-box">
              ${milChainHtml}
            </div>
          </div>
        </div>
      </section>

      <section class="phil-block">
        <div class="phil-sec-kicker">٣. شرح المراحل الأربع للعصب الناظم</div>
        <div class="phil-stages-list">
          ${stagesSummaryHtml}
        </div>
      </section>
    `;
  }

  function openPhilosophy() {
    if (!philModalEl) return;
    philModalEl.classList.add('open');
  }

  function closePhilosophy() {
    if (!philModalEl) return;
    philModalEl.classList.remove('open');
  }

  // ==========================================================================
  // نافذة إضافة مادة مرجعية أو بطاقة قانون حاكم جديدة
  // ==========================================================================
  function openAddModal(opts) {
    if (!addModalEl) return;
    const options = opts || {};
    const mode = options.mode || (route.view === 'matrix' ? 'policy' : 'item');
    const wings = getMergedWings();

    const wingSelect = addModalEl.querySelector('#add-item-wing');
    const branchSelect = addModalEl.querySelector('#add-item-branch');

    if (wingSelect && branchSelect) {
      wingSelect.innerHTML = wings.map(w => `<option value="${escapeHtml(w.id)}">${escapeHtml(w.title)}</option>`).join('');
      const targetWingId = options.wingId || route.wingId || wings[0].id;
      wingSelect.value = targetWingId;

      const syncBranches = () => {
        const chosenWing = wings.find(w => w.id === wingSelect.value) || wings[0];
        branchSelect.innerHTML = chosenWing.branches.map(b =>
          `<option value="${escapeHtml(b.id)}">${escapeHtml(b.code)} — ${escapeHtml(b.title)}</option>`
        ).join('');
        if (options.branchId && chosenWing.branches.some(b => b.id === options.branchId)) {
          branchSelect.value = options.branchId;
        }
      };

      wingSelect.onchange = syncBranches;
      syncBranches();
    }

    switchAddTab(mode);
    addModalEl.classList.add('open');
  }

  function closeAddModal() {
    if (!addModalEl) return;
    addModalEl.classList.remove('open');
  }

  function switchAddTab(tabMode) {
    if (!addModalEl) return;
    addModalEl.querySelectorAll('[data-add-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.getAttribute('data-add-tab') === tabMode);
    });
    const itemForm = addModalEl.querySelector('#form-add-item');
    const policyForm = addModalEl.querySelector('#form-add-policy');
    if (itemForm) itemForm.hidden = tabMode !== 'item';
    if (policyForm) policyForm.hidden = tabMode !== 'policy';
  }

  function bindModals() {
    const topPhilBtn = document.getElementById('hv-top-phil-btn');
    if (topPhilBtn) {
      topPhilBtn.addEventListener('click', openPhilosophy);
    }

    const topAddBtn = document.getElementById('hv-top-add-btn');
    if (topAddBtn) {
      topAddBtn.addEventListener('click', () => openAddModal({}));
    }

    if (philModalEl) {
      philModalEl.querySelectorAll('[data-close-phil]').forEach(el => {
        el.addEventListener('click', closePhilosophy);
      });
    }

    if (addModalEl) {
      addModalEl.querySelectorAll('[data-close-add]').forEach(el => {
        el.addEventListener('click', closeAddModal);
      });

      addModalEl.querySelectorAll('[data-add-tab]').forEach(btn => {
        btn.addEventListener('click', () => switchAddTab(btn.getAttribute('data-add-tab')));
      });

      const itemForm = addModalEl.querySelector('#form-add-item');
      if (itemForm) {
        itemForm.addEventListener('submit', e => {
          e.preventDefault();
          const wingId = itemForm.querySelector('#add-item-wing').value;
          const branchId = itemForm.querySelector('#add-item-branch').value;
          const title = itemForm.querySelector('#add-item-title').value.trim();
          const tag = itemForm.querySelector('#add-item-tag').value.trim() || 'مادة مستقرأة';
          const witness = itemForm.querySelector('#add-item-witness').value.trim();
          const analysis = itemForm.querySelector('#add-item-analysis').value.trim();
          const derivedRule = itemForm.querySelector('#add-item-rule').value.trim();

          if (!title || !witness || !derivedRule) return;

          const newItem = {
            id: 'it-custom-' + Date.now(),
            wingId,
            branchId,
            title,
            tag,
            status: 'reviewed',
            witness,
            analysis: analysis || witness,
            derivedRule
          };

          userState.customItems.push(newItem);
          saveState();
          itemForm.reset();
          closeAddModal();
          navigateTo({ view: 'item', wingId, branchId, itemId: newItem.id });
        });
      }

      const policyForm = addModalEl.querySelector('#form-add-policy');
      if (policyForm) {
        policyForm.addEventListener('submit', e => {
          e.preventDefault();
          const title = policyForm.querySelector('#add-pol-title').value.trim();
          const ruleText = policyForm.querySelector('#add-pol-rule').value.trim();
          const shariaRef = policyForm.querySelector('#add-pol-sharia').value.trim() || 'قيد التوثيق';
          const militaryRef = policyForm.querySelector('#add-pol-mil').value.trim() || 'قيد التوثيق';
          const historyRef = policyForm.querySelector('#add-pol-hist').value.trim() || 'قيد التوثيق';
          const mandatoryPolicy = policyForm.querySelector('#add-pol-mandate').value.trim();
          const feedsNote = policyForm.querySelector('#add-pol-feeds').value.trim() || 'تغذي المراحل اللاحقة بعد اعتماد المرحلة الأولى.';

          if (!title || !ruleText || !mandatoryPolicy) return;

          const nextNum = getMergedPolicies().length + 1;
          const code = 'قانون ' + (nextNum < 10 ? '٠' + toArNum(nextNum) : toArNum(nextNum));

          userState.customPolicies.push({
            id: 'pol-custom-' + Date.now(),
            code,
            title,
            ruleText,
            shariaRef,
            militaryRef,
            historyRef,
            mandatoryPolicy,
            feedsNote
          });

          saveState();
          policyForm.reset();
          closeAddModal();
          navigateTo({ view: 'matrix' });
        });
      }
    }

    window.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        closePhilosophy();
        closeAddModal();
      }
    });
  }

  // ==========================================================================
  // التهيئة والتفعيل
  // ==========================================================================
  function init() {
    rootEl = document.getElementById('hierarchy-workspace');
    breadcrumbTrailEl = document.getElementById('hv-breadcrumb-trail');
    contentStageEl = document.getElementById('hv-content-stage');
    philModalEl = document.getElementById('philosophy-modal');
    philBodyEl = document.getElementById('philosophy-modal-body');
    addModalEl = document.getElementById('add-content-modal');

    loadState();
    populatePhilosophyModal();
    bindModals();
    renderCurrentRoute();
  }

  function activate(opts) {
    if (!rootEl) return;
    const options = opts || {};
    isActive = true;
    rootEl.classList.add('active');
    if (options.route) {
      navigateTo(options.route);
    } else {
      renderCurrentRoute();
    }
    if (options.openPhilosophy) {
      openPhilosophy();
    }
  }

  function deactivate() {
    if (!rootEl) return;
    isActive = false;
    rootEl.classList.remove('active');
    closePhilosophy();
    closeAddModal();
  }

  function setJumpToNetworkHandler(fn) {
    jumpToNetworkCallback = fn;
  }

  function openFromNeuralNode(node) {
    if (!node) {
      navigateTo({ view: 'stage1' });
      return;
    }
    if (node.policyId) {
      navigateTo({ view: 'matrix' });
      return;
    }
    const wingMap = {
      sharia: 'wing-sharia',
      military: 'wing-military',
      experiences: 'wing-experiences'
    };
    const wId = wingMap[node.wing] || 'wing-sharia';
    if (node.refItemId && node.refBranchId) {
      navigateTo({ view: 'item', wingId: wId, branchId: node.refBranchId, itemId: node.refItemId });
    } else {
      navigateTo({ view: 'wing', wingId: wId });
    }
  }

  return {
    init,
    activate,
    deactivate,
    navigateTo,
    openPhilosophy,
    openAddModal,
    setJumpToNetworkHandler,
    openFromNeuralNode,
    getMergedWings,
    getMergedPolicies
  };
})();
