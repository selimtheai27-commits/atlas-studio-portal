// المنطق التفاعلي لواجهة خريطة يوم الكرامة (عرض اللون والنسبة المئوية فقط + تجربة هاتف بديهية)

const arDigits = new Intl.NumberFormat('ar-EG');

function toAr(num) {
  return arDigits.format(num);
}

const REGION_LABELS = {
  all: 'عموم الجمهورية',
  cairo: 'إقليم القاهرة الكبرى',
  delta: 'محافظات الدلتا',
  canal: 'مدن القناة وسيناء والبحر الأحمر',
  alex: 'الإسكندرية ومطروح',
  upper: 'محافظات صعيد مصر والوادي الجديد'
};

// النسب المئوية المرحلية للعرض التفاعلي (تُحفظ الأرقام المطلقة داخلياً ولا يظهر للجمهور سوى اللون والنسبة المئوية)
const INITIAL_GOVS = [
  { id: 'EG03', name_ar: 'بورسعيد', region: 'canal', pct: 62 },
  { id: 'EG04', name_ar: 'السويس', region: 'canal', pct: 53 },
  { id: 'EG02', name_ar: 'الإسكندرية', region: 'alex', pct: 41 },
  { id: 'EG01', name_ar: 'القاهرة', region: 'cairo', pct: 36 },
  { id: 'EG21', name_ar: 'الجيزة', region: 'cairo', pct: 33 },
  { id: 'EG12', name_ar: 'الدقهلية', region: 'delta', pct: 29 },
  { id: 'EG19', name_ar: 'الإسماعيلية', region: 'canal', pct: 27 },
  { id: 'EG13', name_ar: 'الشرقية', region: 'delta', pct: 24 },
  { id: 'EG16', name_ar: 'الغربية', region: 'delta', pct: 22 },
  { id: 'EG14', name_ar: 'القليوبية', region: 'cairo', pct: 21 },
  { id: 'EG17', name_ar: 'المنوفية', region: 'delta', pct: 19 },
  { id: 'EG11', name_ar: 'دمياط', region: 'delta', pct: 18 },
  { id: 'EG18', name_ar: 'البحيرة', region: 'delta', pct: 16 },
  { id: 'EG24', name_ar: 'المنيا', region: 'upper', pct: 15 },
  { id: 'EG25', name_ar: 'أسيوط', region: 'upper', pct: 14 },
  { id: 'EG15', name_ar: 'كفر الشيخ', region: 'delta', pct: 13 },
  { id: 'EG23', name_ar: 'الفيوم', region: 'upper', pct: 12 },
  { id: 'EG26', name_ar: 'سوهاج', region: 'upper', pct: 11 },
  { id: 'EG22', name_ar: 'بني سويف', region: 'upper', pct: 10 },
  { id: 'EG28', name_ar: 'أسوان', region: 'upper', pct: 10 },
  { id: 'EG29', name_ar: 'الأقصر', region: 'upper', pct: 9 },
  { id: 'EG27', name_ar: 'قنا', region: 'upper', pct: 8 },
  { id: 'EG31', name_ar: 'البحر الأحمر', region: 'canal', pct: 7 },
  { id: 'EG33', name_ar: 'مطروح', region: 'alex', pct: 6 },
  { id: 'EG32', name_ar: 'الوادي الجديد', region: 'upper', pct: 5 },
  { id: 'EG34', name_ar: 'شمال سيناء', region: 'canal', pct: 4 },
  { id: 'EG35', name_ar: 'جنوب سيناء', region: 'canal', pct: 4 }
];

const LIVE_TICKER_ITEMS = [
  'محافظة بورسعيد تتصدر مؤشر التقدم المرحلي اليوم بنسبة ٦٢٪ تليها السويس والإسكندرية — ارفع نسبة محافظتك الآن.',
  'انطلاق موجة الحشد الجغرافية لمحافظات الدلتا والصعيد — كل حضور مسجّل يرفع توهج محافظتك مباشرةً على الخريطة.',
  'ضمانة الأمان الكاملة: التسجيل يتم بمعرّف رمزي مستعار فقط دون اسم حقيقي أو رقم هاتف أو تتبع للموقع الجغرافي.',
  'احتفظ برمز الاسترداد السري عقب التسجيل؛ فهو مفتاح عبورك الآمن للمساحة التفاعلية القادمة الخاصة بمنطقتك.'
];

const AppState = {
  govs: INITIAL_GOVS.map(g => ({ ...g })),
  selectedGovId: 'EG01',
  activeRegion: 'all',
  displayMode: 'live',
  searchQuery: '',
  macroVisitors: 284690,
  tickerIndex: 0,
  geojson: null,
  subdivisionsMap: {},
  currentUser: null
};

// السُلّم اللوني الحراري من الحالة الصفرية الأنيقة إلى التوهج المتقدم
function getThermalScale(pct, mode) {
  if (mode === 'zero' || pct <= 0) {
    return { fill: '#D8D1C7', label: 'الحالة الصفرية', textColor: '#57524B' };
  }
  if (pct >= 45) {
    return { fill: '#A61904', label: 'توهج متقدم', textColor: '#A61904' };
  }
  if (pct >= 25) {
    return { fill: '#FF441A', label: 'حشد نشط', textColor: '#FF441A' };
  }
  if (pct >= 12) {
    return { fill: '#FA7645', label: 'تفاعل متوسط', textColor: '#D94E1F' };
  }
  return { fill: '#F2AE8E', label: 'بداية التحرك', textColor: '#B85328' };
}

function buildEgyptPaths(geojson) {
  let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;

  function scan(coords) {
    for (const item of coords) {
      if (typeof item[0] === 'number') {
        const [lon, lat] = item;
        if (lon < minLon) minLon = lon;
        if (lon > maxLon) maxLon = lon;
        if (lat < minLat) minLat = lat;
        if (lat > maxLat) maxLat = lat;
      } else {
        scan(item);
      }
    }
  }

  for (const feat of geojson.features) {
    if (feat.geometry && feat.geometry.coordinates) {
      scan(feat.geometry.coordinates);
    }
  }

  const width = 660;
  const height = 600;
  const pad = 22;
  const lonSpan = maxLon - minLon || 1;
  const latSpan = maxLat - minLat || 1;

  function project([lon, lat]) {
    const x = pad + ((lon - minLon) / lonSpan) * (width - pad * 2);
    const y = pad + ((maxLat - lat) / latSpan) * (height - pad * 2);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }

  function ringsToD(rings) {
    return rings
      .map(ring => (ring.length ? 'M' + ring.map(project).join('L') + 'Z' : ''))
      .join(' ');
  }

  const paths = [];
  for (const feat of geojson.features) {
    const govId = feat.properties.governorateId;
    const geom = feat.geometry;
    let d = '';
    if (geom.type === 'Polygon') {
      d = ringsToD(geom.coordinates);
    } else if (geom.type === 'MultiPolygon') {
      d = geom.coordinates.map(ringsToD).join(' ');
    }
    paths.push({ govId, d, nameArabic: feat.properties.nameArabic });
  }

  return { width, height, paths };
}

let cachedMapGeometry = null;

function renderEgyptMap() {
  if (!AppState.geojson) return;
  const svgEl = document.getElementById('egypt-map-svg');
  if (!cachedMapGeometry) {
    cachedMapGeometry = buildEgyptPaths(AppState.geojson);
    svgEl.setAttribute('viewBox', `0 0 ${cachedMapGeometry.width} ${cachedMapGeometry.height}`);
  }

  const lookup = Object.fromEntries(AppState.govs.map(g => [g.id, g]));
  const tooltip = document.getElementById('map-tooltip');

  svgEl.innerHTML = cachedMapGeometry.paths
    .map(p => {
      const gov = lookup[p.govId] || { id: p.govId, name_ar: p.nameArabic, pct: 5, region: 'all' };
      const shownPct = AppState.displayMode === 'zero' ? 0 : gov.pct;
      const thermal = getThermalScale(shownPct, AppState.displayMode);
      const isSelected = p.govId === AppState.selectedGovId;
      const isDimmed = AppState.activeRegion !== 'all' && gov.region !== AppState.activeRegion;

      return `<path
        class="gov-path ${isSelected ? 'active' : ''} ${isDimmed ? 'dimmed' : ''}"
        data-gov-id="${p.govId}"
        d="${p.d}"
        fill="${thermal.fill}"
        aria-label="محافظة ${gov.name_ar} — ${toAr(shownPct)}٪"
      ></path>`;
    })
    .join('');

  svgEl.querySelectorAll('.gov-path').forEach(pathEl => {
    const gid = pathEl.getAttribute('data-gov-id');
    const gov = lookup[gid];

    pathEl.addEventListener('mouseenter', () => {
      if (!gov) return;
      const shownPct = AppState.displayMode === 'zero' ? 0 : gov.pct;
      tooltip.innerHTML = `<span>محافظة ${gov.name_ar}</span><b>${toAr(shownPct)}٪</b>`;
      tooltip.classList.add('visible');
    });

    pathEl.addEventListener('mouseleave', () => {
      tooltip.classList.remove('visible');
    });

    pathEl.addEventListener('click', () => {
      selectGovernorate(gid, true);
    });
  });
}

function renderInspectorAndLeaderboard() {
  const gov = AppState.govs.find(g => g.id === AppState.selectedGovId) || AppState.govs[0];
  if (!gov) return;

  const shownPct = AppState.displayMode === 'zero' ? 0 : gov.pct;
  const thermal = getThermalScale(shownPct, AppState.displayMode);

  document.getElementById('sel-gov-title').textContent = `محافظة ${gov.name_ar}`;
  document.getElementById('sel-gov-dot').style.background = thermal.fill;
  document.getElementById('sel-gov-status-text').textContent = thermal.label;
  document.getElementById('sel-gov-pct-val').textContent = `${toAr(shownPct)}٪`;
  document.getElementById('sel-gov-pct-val').style.color = AppState.displayMode === 'zero' ? '#57524B' : 'var(--vermilion)';
  document.getElementById('sel-gov-progress-fill').style.width = `${Math.min(100, Math.max(shownPct, AppState.displayMode === 'zero' ? 0 : 4))}%`;
  document.getElementById('gov-direct-register-btn').textContent = `تأكيد حضورك في محافظة ${gov.name_ar} الآن`;

  const subs = (AppState.subdivisionsMap[gov.id] || []).slice(0, 6);
  const centersEl = document.getElementById('sel-gov-centers-tags');
  if (subs.length) {
    centersEl.innerHTML = subs.map(s => `<span class="center-tag">${s.nameArabic}</span>`).join('');
  } else {
    centersEl.innerHTML = `<span class="center-tag">المركز الرئيسي بالمحافظة</span>`;
  }

  // لوحة التنافس والترتيب بالنسبة المئوية فقط
  const q = AppState.searchQuery.trim();
  const sorted = AppState.govs
    .filter(g => (AppState.activeRegion === 'all' || g.region === AppState.activeRegion) && (!q || g.name_ar.includes(q)))
    .slice()
    .sort((a, b) => b.pct - a.pct);

  const pillsContainer = document.getElementById('gov-leaderboard-pills');
  pillsContainer.innerHTML = sorted
    .map(g => {
      const pVal = AppState.displayMode === 'zero' ? 0 : g.pct;
      const isAct = g.id === AppState.selectedGovId;
      return `<button type="button" class="gov-rank-pill ${isAct ? 'active' : ''}" data-pill-gov="${g.id}">
        <span>${g.name_ar}</span>
        <b>${toAr(pVal)}٪</b>
      </button>`;
    })
    .join('');

  pillsContainer.querySelectorAll('.gov-rank-pill').forEach(btn => {
    btn.addEventListener('click', () => {
      selectGovernorate(btn.getAttribute('data-pill-gov'), false);
    });
  });

  // تحديث أعلى محافظة في بطاقة المؤشر العام
  const topGov = AppState.govs.slice().sort((a, b) => b.pct - a.pct)[0];
  if (topGov) {
    const topP = AppState.displayMode === 'zero' ? 0 : topGov.pct;
    document.getElementById('top-gov-highlight').textContent = `${topGov.name_ar} · ${toAr(topP)}٪`;
  }
}

function selectGovernorate(govId, showMobileToast = false) {
  AppState.selectedGovId = govId;
  renderEgyptMap();
  renderInspectorAndLeaderboard();

  const footerPicker = document.getElementById('footer-gov-picker');
  if (footerPicker) footerPicker.value = govId;

  if (showMobileToast) {
    const gov = AppState.govs.find(g => g.id === govId);
    if (gov) {
      const shownPct = AppState.displayMode === 'zero' ? 0 : gov.pct;
      document.getElementById('mfb-gov-name').textContent = `محافظة ${gov.name_ar}`;
      document.getElementById('mfb-gov-pct').textContent = `نسبة التقدم المرحلي: ${toAr(shownPct)}٪`;
      document.getElementById('mobile-gov-bar').classList.add('visible');
    }
  }
}

window.dismissMobileBar = function () {
  document.getElementById('mobile-gov-bar').classList.remove('visible');
};

window.setMapDisplayMode = function (mode) {
  AppState.displayMode = mode;
  document.getElementById('mode-live-btn').classList.toggle('active', mode === 'live');
  document.getElementById('mode-zero-btn').classList.toggle('active', mode === 'zero');
  renderEgyptMap();
  renderInspectorAndLeaderboard();
};

function setupRegionFilters() {
  const buttons = document.querySelectorAll('#region-filters-bar .region-chip');
  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      buttons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const region = btn.getAttribute('data-region');
      AppState.activeRegion = region;
      document.getElementById('active-region-label').textContent = `النطاق المعروض: ${REGION_LABELS[region] || 'عموم الجمهورية'}`;

      if (region !== 'all') {
        const firstInRegion = AppState.govs.find(g => g.region === region);
        if (firstInRegion) AppState.selectedGovId = firstInRegion.id;
      }
      renderEgyptMap();
      renderInspectorAndLeaderboard();
    });
  });
}

// شريط النبض العلوي المتحرك
function updateTickerDisplay() {
  const el = document.getElementById('live-ticker-text');
  el.style.opacity = '0';
  setTimeout(() => {
    el.textContent = LIVE_TICKER_ITEMS[AppState.tickerIndex];
    el.style.opacity = '1';
  }, 180);
}

function setupTicker() {
  document.getElementById('ticker-next-btn').addEventListener('click', () => {
    AppState.tickerIndex = (AppState.tickerIndex + 1) % LIVE_TICKER_ITEMS.length;
    updateTickerDisplay();
  });
  document.getElementById('ticker-prev-btn').addEventListener('click', () => {
    AppState.tickerIndex = (AppState.tickerIndex - 1 + LIVE_TICKER_ITEMS.length) % LIVE_TICKER_ITEMS.length;
    updateTickerDisplay();
  });
  setInterval(() => {
    AppState.tickerIndex = (AppState.tickerIndex + 1) % LIVE_TICKER_ITEMS.length;
    updateTickerDisplay();
  }, 6500);
}

// توليد رمز استرداد سري عربي خالص بلا حروف لاتينية وبلا فواصل آلاف
const plainArDigits = new Intl.NumberFormat('ar-EG', { useGrouping: false });
function generateArabicRecoveryCode() {
  const part1 = Math.floor(1000 + Math.random() * 9000);
  const part2 = Math.floor(100 + Math.random() * 900);
  return `كرامة-${plainArDigits.format(part1)}-${plainArDigits.format(part2)}`;
}

function populateGovSelects(preselectedId) {
  const regGov = document.getElementById('reg-gov');
  const regCenter = document.getElementById('reg-center');
  const footerPicker = document.getElementById('footer-gov-picker');

  const alphaGovs = AppState.govs.slice().sort((a, b) => a.name_ar.localeCompare(b.name_ar, 'ar'));
  const optionsHtml = alphaGovs.map(g => `<option value="${g.id}">محافظة ${g.name_ar}</option>`).join('');

  regGov.innerHTML = optionsHtml;
  if (footerPicker && !footerPicker.innerHTML) {
    footerPicker.innerHTML = optionsHtml;
  }

  const chosen = preselectedId || AppState.selectedGovId || 'EG01';
  regGov.value = chosen;
  if (footerPicker) footerPicker.value = chosen;

  function syncCenters() {
    const gid = regGov.value;
    const subs = AppState.subdivisionsMap[gid] || [];
    if (subs.length) {
      regCenter.innerHTML = subs.map(s => `<option value="${s.id}">${s.nameArabic}</option>`).join('');
    } else {
      regCenter.innerHTML = `<option value="main">المركز الرئيسي</option>`;
    }
  }

  regGov.onchange = syncCenters;
  syncCenters();
}

window.openRegistrationModal = function (govId) {
  dismissMobileBar();
  populateGovSelects(govId || AppState.selectedGovId);
  document.getElementById('reg-error-banner').style.display = 'none';
  document.getElementById('registration-modal').classList.add('open');
};

window.closeRegistrationModal = function () {
  document.getElementById('registration-modal').classList.remove('open');
};

window.openRegistrationFromFooter = function () {
  const chosenGov = document.getElementById('footer-gov-picker').value;
  selectGovernorate(chosenGov, false);
  openRegistrationModal(chosenGov);
};

window.closePledgeCompleteModal = function () {
  document.getElementById('pledge-complete-modal').classList.remove('open');
};

window.openRecoveryModal = function () {
  document.getElementById('rec-error-banner').style.display = 'none';
  document.getElementById('rec-success-banner').style.display = 'none';
  document.getElementById('recovery-modal').classList.add('open');
};

window.closeRecoveryModal = function () {
  document.getElementById('recovery-modal').classList.remove('open');
};

window.copyRecoveryCode = async function () {
  const codeText = document.getElementById('generated-recovery-code').textContent;
  const btn = document.getElementById('copy-recovery-btn');
  try {
    await navigator.clipboard.writeText(codeText);
    btn.textContent = '✓ تم نسخ الرمز السري بنجاح';
    setTimeout(() => {
      btn.textContent = 'نسخ الرمز السري بضغطة واحدة';
    }, 2600);
  } catch (_) {
    btn.textContent = `الرمز: ${codeText}`;
  }
};

function updateNavUserSlot() {
  const slot = document.getElementById('nav-user-slot');
  if (AppState.currentUser) {
    slot.innerHTML = `<span class="trust-pill" style="margin:0;"><i style="background:var(--vermilion);"></i>${AppState.currentUser.alias}</span>`;
  } else {
    slot.innerHTML = `<button type="button" class="btn btn-outline" onclick="openRecoveryModal()">استعادة حسابي</button>`;
  }
}

function setupForms() {
  document.getElementById('registration-form').addEventListener('submit', e => {
    e.preventDefault();
    const alias = document.getElementById('reg-alias').value.trim();
    const pass = document.getElementById('reg-pass').value;
    const govId = document.getElementById('reg-gov').value;
    const centerSel = document.getElementById('reg-center');
    const centerName = centerSel.options[centerSel.selectedIndex]?.textContent || '';
    const ageGroup = document.getElementById('reg-age').value;
    const errEl = document.getElementById('reg-error-banner');

    if (alias.length < 3) {
      errEl.textContent = 'يرجى اختيار اسم رمزي لا يقل عن ٣ أحرف.';
      errEl.style.display = 'block';
      return;
    }
    if (pass.length < 6) {
      errEl.textContent = 'كلمة المرور المبسطة يجب ألا تقل عن ٦ أحرف أو أرقام.';
      errEl.style.display = 'block';
      return;
    }

    const recoveryCode = generateArabicRecoveryCode();
    const gov = AppState.govs.find(g => g.id === govId);
    if (gov) {
      gov.pct = Math.min(99, gov.pct + 1);
    }
    AppState.displayMode = 'live';
    document.getElementById('mode-live-btn').classList.add('active');
    document.getElementById('mode-zero-btn').classList.remove('active');

    AppState.macroVisitors += 1;
    document.getElementById('macro-visitor-counter').textContent = toAr(AppState.macroVisitors);

    const accountRecord = { alias, pass, govId, centerName, ageGroup, recoveryCode };
    AppState.currentUser = accountRecord;
    try {
      const vault = JSON.parse(localStorage.getItem('karama_demo_accounts') || '[]');
      vault.push(accountRecord);
      localStorage.setItem('karama_demo_accounts', JSON.stringify(vault));
      localStorage.setItem('karama_active_user', JSON.stringify(accountRecord));
    } catch (_) {}

    updateNavUserSlot();
    selectGovernorate(govId, false);
    closeRegistrationModal();

    const govLabel = gov ? gov.name_ar : 'محافظتك';
    const newPct = gov ? gov.pct : 25;
    document.getElementById('pledge-gov-badge').textContent = `✓ تم تثبيت حضورك في محافظة ${govLabel} (${centerName})`;
    document.getElementById('pledge-pct-summary').textContent = `ارتفعت نسبة التقدم المرحلي في محافظة ${govLabel} الآن إلى ${toAr(newPct)}٪.`;
    document.getElementById('generated-recovery-code').textContent = recoveryCode;
    document.getElementById('pledge-complete-modal').classList.add('open');
  });

  document.getElementById('recovery-form').addEventListener('submit', e => {
    e.preventDefault();
    const alias = document.getElementById('rec-alias').value.trim();
    const secret = document.getElementById('rec-secret').value.trim();
    const newPass = document.getElementById('rec-new-pass').value;
    const errEl = document.getElementById('rec-error-banner');
    const okEl = document.getElementById('rec-success-banner');
    errEl.style.display = 'none';
    okEl.style.display = 'none';

    try {
      const vault = JSON.parse(localStorage.getItem('karama_demo_accounts') || '[]');
      const found = vault.find(acc => acc.alias === alias && acc.recoveryCode === secret);
      if (!found) {
        errEl.textContent = 'تأكد من تطابق الاسم الرمزي ورمز الاسترداد السري.';
        errEl.style.display = 'block';
        return;
      }
      found.pass = newPass;
      localStorage.setItem('karama_demo_accounts', JSON.stringify(vault));
      localStorage.setItem('karama_active_user', JSON.stringify(found));
      AppState.currentUser = found;
      updateNavUserSlot();
      okEl.textContent = '✓ تم تحديث كلمة المرور واستعادة حسابك بنجاح!';
      okEl.style.display = 'block';
    } catch (_) {
      errEl.textContent = 'تعذر التحقق من البيانات المحفوظة محلياً.';
      errEl.style.display = 'block';
    }
  });
}

// إغلاق النوافذ عند الضغط خارجها أو بمفتاح الهروب
function setupModalDismiss() {
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) backdrop.classList.remove('open');
    });
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.open').forEach(b => b.classList.remove('open'));
    }
  });
}

window.addEventListener('DOMContentLoaded', () => {
  AppState.geojson = window.EGYPT_GEOJSON || null;
  AppState.subdivisionsMap = window.EGYPT_SUBDIVISIONS || {};

  try {
    const saved = localStorage.getItem('karama_active_user');
    if (saved) AppState.currentUser = JSON.parse(saved);
  } catch (_) {}

  updateNavUserSlot();
  populateGovSelects('EG01');
  renderEgyptMap();
  renderInspectorAndLeaderboard();
  setupRegionFilters();
  setupTicker();
  setupForms();
  setupModalDismiss();

  document.getElementById('gov-search-field').addEventListener('input', e => {
    AppState.searchQuery = e.target.value;
    renderInspectorAndLeaderboard();
  });

  // نبض حي هادئ لعداد الزوار العام لإبراز حيوية المتابعة
  setInterval(() => {
    AppState.macroVisitors += Math.floor(1 + Math.random() * 3);
    const el = document.getElementById('macro-visitor-counter');
    if (el) el.textContent = toAr(AppState.macroVisitors);
  }, 4800);
});
