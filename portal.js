(function () {
  const arDigits = ["٠", "١", "٢", "٣", "٤", "٥", "٦", "٧", "٨", "٩"];
  function toAr(val) {
    return String(val).replace(/\d/g, function (d) {
      return arDigits[Number(d)];
    });
  }

  const CATEGORIES = [
    {
      id: "karama-map",
      orderLabel: "٠١",
      title: "منظومة خريطة يوم الكرامة وخريطة الحرية",
      latestBadge: "شاملة النموذج المحدّث",
      description:
        "كافة إصدارات الخريطة الجماهيرية التفاعلية؛ بدءاً من أحدث واجهة هبوط وتعهد ليوم الكرامة وحتى النسخة السحابية الأولى وواجهات الجيل الثاني للجمهور والإدارة.",
      versions: [
        {
          id: "karama-landing-latest",
          order: "الإصدار الأحدث",
          badgeText: "النسخة المعتمدة الأحدث",
          badgeType: "flagship",
          title: "واجهة خريطة يوم الكرامة — النموذج التفاعلي المحدّث",
          summary:
            "صفحة الهبوط التفاعلية الأحدث للتعهد بالمشاركة، مزودة بالعداد المتنامي، اختيار المحافظة والفئة، وبوابة الانتقال للدور الأكبر.",
          url: "./apps/karama-map-landing/",
          embeddable: true
        },
        {
          id: "karama-target-simulator",
          order: "أداة المحاكاة الخوارزمية",
          badgeText: "أداة تفاعلية معتمدة",
          badgeType: "live",
          title: "محاكي خوارزمية المستهدف المتصاعد — اختبار معادلة العداد الذكي",
          summary:
            "بيئة محاكاة تفاعلية لاختبار معادلة قفزات المستهدف المتصاعد وحماية الزخم النفسي عبر سيناريوهات الإقبال المختلفة والضبط اليدوي والآلي.",
          url: "./apps/karama-target-simulator/",
          embeddable: true
        },
        {
          id: "freedom-map-live-genz",
          order: "المنصة الحية الأولى",
          badgeText: "نسخة سحابية حية",
          badgeType: "live",
          title: "خريطة الحرية — المنصة السحابية الحية على الإنترنت",
          summary:
            "الموقع الحي المنشور سابقاً للمشاركة الجغرافية المباشرة وتوزيع المحافظات على مستوى الجمهورية.",
          url: "https://selimtheai27-commits.github.io/freedom-map-genz002/",
          embeddable: true
        },
        {
          id: "freedom-map-v2-public",
          order: "الجيل الثاني — جمهور",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "خريطة الحرية المطورة — واجهة الجمهور",
          summary:
            "واجهة التسجيل الجماهيري للجيل الثاني من الخريطة مع تقسيمات المراكز والأقسام وخيارات اللجان.",
          url: "./apps/freedom-map-v2-public/",
          embeddable: true
        },
        {
          id: "freedom-map-v2-admin",
          order: "الجيل الثاني — إدارة",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "خريطة الحرية المطورة — غرفة العمليات والإدارة المعزولة",
          summary:
            "لوحة المتابعة الإدارية والفرز الجغرافي الخاصة بالجيل الثاني من مشروع خريطة الحرية.",
          url: "./apps/freedom-map-v2-admin/",
          embeddable: true
        },
        {
          id: "freedom-map-dev-plan",
          order: "وثيقة التطوير",
          badgeText: "مرجع تفاعلي",
          badgeType: "doc",
          title: "خطة تطوير خريطة الحرية التفاعلية",
          summary:
            "الوثيقة البصرية التفاعلية الشارحة لمراحل تطوير الخريطة ومستهدفاتها الفنية والتشغيلية.",
          url: "./apps/freedom-map-dev-plan/",
          embeddable: true
        }
      ]
    },
    {
      id: "strategic-spine",
      orderLabel: "٠٢",
      title: "منصة العصب الناظم — برنامج العُقد العصبية",
      latestBadge: "النسخة السابعة ٠.٧",
      description:
        "الشبكة العصبية الاستراتيجية الحصرية في نسختها السابعة النظيفة المعتمدة، مع الأرشيف الكامل لكافة النسخ التطورية السابقة منذ التأسيس للمراجعة والمقارنة.",
      versions: [
        {
          id: "spine-07",
          order: "الإصدار السابع ٠.٧",
          badgeText: "النسخة المعتمدة الحالية",
          badgeType: "flagship",
          title: "العصب الناظم — النسخة السابعة بهندسة الفصل الاستراتيجي والتشغيلي وكروت المحاضر (٠.٧)",
          summary:
            "الهيكل المعماري المعتمد بثلاث طبقات: العُقد الاستراتيجية الصافية بالأعلى، المحطات التسع بالمنتصف، العُقد التشغيلية الصافية بالأسفل، وركن كروت الاجتماعات والمراجع المزود بأربعة وعشرين ملفاً أصلياً للتحميل المباشر.",
          url: "./apps/strategic-spine-07/",
          embeddable: true
        },
        {
          id: "spine-06",
          order: "الإصدار السادس ٠.٦",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "العصب الناظم — النسخة السادسة الموسعة (٠.٦)",
          summary:
            "الإصدار السادس الموسع للعُقد الاستراتيجية والواجهات البصرية قبل عملية التنقية التأسيسية.",
          url: "./apps/strategic-spine-06/",
          embeddable: true
        },
        {
          id: "spine-05",
          order: "الإصدار الخامس ٠.٥",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "العصب الناظم — النسخة الخامسة التراكمية (٠.٥)",
          summary:
            "نسخة البناء التراكمي الموسع للعُقد الاستراتيجية والروافد التحليلية المتشابكة.",
          url: "./apps/strategic-spine-05/",
          embeddable: true
        },
        {
          id: "spine-04",
          order: "الإصدار الرابع ٠.٤",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "العصب الناظم — النسخة الرابعة المعاد تنظيمها (٠.٤)",
          summary:
            "مرحلة إعادة هيكلة وتبويب محاور العصب الناظم وترتيب أبوابه الحاكمة.",
          url: "./apps/strategic-spine-04/",
          embeddable: true
        },
        {
          id: "spine-03",
          order: "الإصدار الثالث ٠.٣",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "العصب الناظم — النسخة الثالثة البصرية (٠.٣)",
          summary:
            "الإصدار الذي أُدخلت فيه الأغلفة الفنية المرسومة وتطوير تجربة التصفح التفاعلي.",
          url: "./apps/strategic-spine-03/",
          embeddable: true
        },
        {
          id: "spine-025",
          order: "الإصدار الانتقالي ٠.٢٥",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "العصب الناظم — النسخة الانتقالية (٠.٢٥)",
          summary:
            "الحلقة الوسيطة المطورة بين النواة الأولى والهيكل البصري الثالث للعُقد.",
          url: "./apps/strategic-spine-025/",
          embeddable: true
        },
        {
          id: "spine-01",
          order: "الإصدار الأول ٠.١",
          badgeText: "إصدار سابق مؤرشف",
          badgeType: "archive",
          title: "العصب الناظم — النسخة التأسيسية الأولى (٠.١)",
          summary:
            "النواة البرمجية الأولى لمنظومة البناء الاستراتيجي وشبكة العُقد.",
          url: "./apps/strategic-spine/",
          embeddable: true
        },
        {
          id: "command-pack-v1",
          order: "حزمة القيادة",
          badgeText: "إصدار خاص مؤرشف",
          badgeType: "archive",
          title: "حزمة القيادة والتنفيذ المتوازي",
          summary:
            "واجهة الربط التنفيذي المتوازي بين مسار العصب الناظم ومسار خريطة الحرية.",
          url: "./apps/command-pack-v1/",
          embeddable: true
        },
        {
          id: "spine-doc-interactive",
          order: "الوثيقة التفاعلية",
          badgeText: "إصدار وثائقي مؤرشف",
          badgeType: "doc",
          title: "وثيقة العصب الناظم — الإطار الاستراتيجي الحاكم",
          summary:
            "عرض قرائي تفاعلي مبوّب للإطار الاستراتيجي الحاكم لمنظومات الحراك والتغيير.",
          url: "./apps/maydan-strategic-spine-doc/",
          embeddable: true
        },
        {
          id: "spine-paper-final",
          order: "الورقة الختامية",
          badgeText: "إصدار وثائقي مؤرشف",
          badgeType: "doc",
          title: "الورقة الاستراتيجية الختامية لبناء العصب الناظم",
          summary:
            "الصياغة الختامية المجمعة للورقة الاستراتيجية التأسيسية لبناء العصب.",
          url: "./apps/maydan-spine-final/",
          embeddable: true
        },
        {
          id: "spine-paper-master",
          order: "ورقة المنهجية",
          badgeText: "إصدار تأسيسي مؤرشف",
          badgeType: "doc",
          title: "مدخل ومنهجية بناء العصب الناظم",
          summary:
            "النسخة المرجعية الأولى لمدخل ومنهجية التأسيس الاستراتيجي.",
          url: "./apps/maydan-spine-master-v1/",
          embeddable: true
        }
      ]
    },
    {
      id: "sync-meetings-studio",
      orderLabel: "٠٣",
      title: "استوديو العروض والاجتماعات المتزامنة",
      latestBadge: "مزامنة لحظية حية",
      description:
        "منصة إدارة وبث عروض الاجتماعات المتزامنة لحظياً بين المقدم والحضور عبر الهواتف والحواسيب، مع وصول مباشر لغرف العروض المحفوظة.",
      versions: [
        {
          id: "studio-cloud-live",
          order: "المنصة الرئيسية",
          badgeText: "النسخة السحابية المعتمدة",
          badgeType: "flagship",
          title: "استوديو الاجتماعات المتزامنة — المحرر ومنصة البث الحي",
          summary:
            "المنصة السحابية الحية لتحرير العروض وبث الشرائح ومزامنتها لحظياً مع الحضور عبر الهواتف والحواسيب.",
          url: "https://selimtheai27-commits.github.io/sync-deck-studio/",
          embeddable: false
        },
        {
          id: "studio-room-tech26",
          order: "اجتماع الفريق التقني",
          badgeText: "غرفة عرض جاهزة",
          badgeType: "live",
          title: "عرض اجتماع الفريق التقني — منظومة إدارة المهمات الثورية",
          summary:
            "فتح مباشر لغرفة شاشة المقدم لاجتماع الفريق التقني الشارح لرحلة المواطن ومحرك المهمات المشروط (الخميس ٢٦ نوفمبر).",
          url: "https://selimtheai27-commits.github.io/sync-deck-studio//?room=tech-26&view=presenter",
          embeddable: false
        },
        {
          id: "studio-room-spine01",
          order: "الاجتماع القيادي والإعلامي",
          badgeText: "غرفة عرض جاهزة",
          badgeType: "live",
          title: "عرض اجتماع التنسيق القيادي والإعلامي — مسارات يوم الكرامة",
          summary:
            "فتح مباشر لغرفة شاشة المقدم لاجتماع التنسيق القيادي والإعلامي ومرتكزات الإسنادات الأربعة (الأربعاء ٢٥ نوفمبر).",
          url: "https://selimtheai27-commits.github.io/sync-deck-studio//?room=spine-01&view=presenter",
          embeddable: false
        },
        {
          id: "studio-stage-tech26",
          order: "شاشة الجمهور المتزامنة",
          badgeText: "شاشة العرض الصافية",
          badgeType: "doc",
          title: "شاشة عرض الحضور الصافية — اجتماع منظومة إدارة المهمات",
          summary:
            "فتح واجهة العرض الصافية للمشاركين بدون ملاحظات المقدم، متزامنة لحظياً مع غرفة الاجتماع التقني.",
          url: "https://selimtheai27-commits.github.io/sync-deck-studio//?room=tech-26&view=stage",
          embeddable: false
        }
      ]
    },
    {
      id: "madyan-platform",
      orderLabel: "٠٤",
      title: "منصة مدين — محرك بناء العادات المؤسسية والموارد البشرية",
      latestBadge: "منصة سحابية حية",
      description:
        "المنصة التشغيلية الحية لمتابعة المناهج التدريبية، بناء العادات المؤسسية، النشرات الداخلية، وملاحق سياسات تنظيم التواصل الأسبوعي.",
      versions: [
        {
          id: "madyan-live",
          order: "المنصة الرئيسية",
          badgeText: "النسخة السحابية المعتمدة",
          badgeType: "flagship",
          title: "منصة مدين الحية — محرك بناء العادات المؤسسية",
          summary:
            "التطبيق السحابي الكامل لمتابعة المسارات التدريبية، المستخدمين، النشرات الدورية، ومؤشرات الالتزام المؤسسي.",
          url: "https://selimtheai27-commits.github.io/madyan-platform/",
          embeddable: false
        },
        {
          id: "madyan-comms-doc",
          order: "الملحق التنظيمي",
          badgeText: "وثيقة تفاعلية",
          badgeType: "doc",
          title: "ملحق سياسات تنظيم التواصل وبروتوكول الاجتماع الأسبوعي",
          summary:
            "الدليل التفاعلي المنظّم لقنوات التواصل المؤسسي وضوابط إدارة الاجتماعات الدورية.",
          url: "./apps/madyan-comms-policy/",
          embeddable: true
        }
      ]
    }
  ];

  const expandedSet = new Set();
  let searchQuery = "";

  const mountEl = document.getElementById("categories-mount");
  const emptySearchEl = document.getElementById("empty-search");
  const searchInput = document.getElementById("portal-search");
  const searchClearBtn = document.getElementById("search-clear");
  const statCategoriesEl = document.getElementById("stat-categories");
  const statVersionsEl = document.getElementById("stat-versions");
  const userDisplayEl = document.getElementById("user-display");

  const viewerOverlay = document.getElementById("viewer-overlay");
  const viewerFrame = document.getElementById("viewer-frame");
  const viewerTitle = document.getElementById("viewer-title");
  const viewerSwitcher = document.getElementById("viewer-switcher");
  const viewerExtLink = document.getElementById("viewer-ext-link");
  const viewerBackBtn = document.getElementById("viewer-back-btn");

  const totalVersionsCount = CATEGORIES.reduce(function (acc, c) {
    return acc + c.versions.length;
  }, 0);
  statCategoriesEl.textContent = toAr(CATEGORIES.length);
  statVersionsEl.textContent = toAr(totalVersionsCount);

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function matchesQuery(cat, ver, q) {
    if (!q) return true;
    const hay = (
      cat.title +
      " " +
      cat.description +
      " " +
      ver.title +
      " " +
      ver.summary +
      " " +
      ver.order +
      " " +
      ver.badgeText
    ).toLowerCase();
    return hay.indexOf(q) !== -1;
  }

  function renderPortal() {
    const q = searchQuery.trim().toLowerCase();
    let visibleCats = 0;
    const htmlParts = [];

    CATEGORIES.forEach(function (cat) {
      const filteredVersions = cat.versions.filter(function (v) {
        return matchesQuery(cat, v, q);
      });

      if (q && filteredVersions.length === 0) {
        return;
      }

      visibleCats += 1;
      const isExpanded = q ? true : expandedSet.has(cat.id);
      const primaryVer = cat.versions[0];
      const countAr = toAr(cat.versions.length);

      const versionsHtml = filteredVersions
        .map(function (ver, idx) {
          const isFirst = idx === 0 && !q;
          const viewerBtn = ver.embeddable
            ? '<button type="button" class="btn-ver-viewer" data-action="open-viewer" data-cat="' +
              escHtml(cat.id) +
              '" data-ver="' +
              escHtml(ver.id) +
              '">فتح داخل البوابة</button>'
            : "";

          const tabClass = ver.embeddable ? "btn-ver-tab" : "btn-ver-tab full-width";
          const tabLabel = ver.embeddable ? "تبويب مستقل ↗" : "فتح الموقع في تبويب مستقل ↗";

          return (
            '<article class="version-item' +
            (isFirst ? " is-flagship" : "") +
            '">' +
            "<div>" +
            '<div class="ver-top">' +
            '<span class="ver-badge ' +
            escHtml(ver.badgeType) +
            '">' +
            escHtml(ver.badgeText) +
            "</span>" +
            '<span class="ver-order">' +
            escHtml(ver.order) +
            "</span>" +
            "</div>" +
            '<h4 class="ver-title">' +
            escHtml(ver.title) +
            "</h4>" +
            '<p class="ver-summary">' +
            escHtml(ver.summary) +
            "</p>" +
            "</div>" +
            '<div class="ver-actions">' +
            viewerBtn +
            '<a class="' +
            tabClass +
            '" href="' +
            escHtml(ver.url) +
            '" target="_blank" rel="noopener noreferrer">' +
            tabLabel +
            "</a>" +
            "</div>" +
            "</article>"
          );
        })
        .join("");

      htmlParts.push(
        '<article class="category-card' +
          (isExpanded ? " expanded" : "") +
          '" data-cat-card="' +
          escHtml(cat.id) +
          '">' +
          '<div class="category-header" data-action="toggle-cat" data-cat="' +
          escHtml(cat.id) +
          '">' +
          '<div class="cat-index">' +
          escHtml(cat.orderLabel) +
          "</div>" +
          '<div class="cat-info">' +
          '<div class="cat-info-top">' +
          '<h3 class="cat-title">' +
          escHtml(cat.title) +
          "</h3>" +
          '<span class="cat-count-badge">' +
          countAr +
          (cat.versions.length > 2 ? " إصدارات محفوظة" : " إصداران محفوظان") +
          "</span>" +
          '<span class="cat-latest-pill">' +
          escHtml(cat.latestBadge) +
          "</span>" +
          "</div>" +
          '<p class="cat-desc">' +
          escHtml(cat.description) +
          "</p>" +
          "</div>" +
          '<div class="cat-actions">' +
          '<button type="button" class="btn-primary-launch" data-action="launch-latest" data-cat="' +
          escHtml(cat.id) +
          '">فتح النسخة الأحدث</button>' +
          '<button type="button" class="btn-expand-versions" data-action="toggle-cat-btn" data-cat="' +
          escHtml(cat.id) +
          '">' +
          "<span>" +
          (isExpanded ? "إخفاء سجل النسخ" : "كل النسخ السابقة (" + countAr + ")") +
          "</span>" +
          '<span class="chevron-icon">▼</span>' +
          "</button>" +
          "</div>" +
          "</div>" +
          '<div class="versions-drawer">' +
          '<div class="drawer-head">' +
          '<span class="drawer-head-title">سجل كافة النسخ والإصدارات المتعاقبة مرتبة من الأحدث إلى الأقدم:</span>' +
          "</div>" +
          '<div class="versions-grid">' +
          versionsHtml +
          "</div>" +
          "</div>" +
          "</article>"
      );
    });

    mountEl.innerHTML = htmlParts.join("");
    emptySearchEl.classList.toggle("visible", visibleCats === 0);
  }

  function findCategoryAndVersion(catId, verId) {
    const cat = CATEGORIES.find(function (c) {
      return c.id === catId;
    });
    if (!cat) return null;
    const ver = verId
      ? cat.versions.find(function (v) {
          return v.id === verId;
        })
      : cat.versions[0];
    if (!ver) return null;
    return { cat: cat, ver: ver };
  }

  function openInViewer(catId, verId) {
    const found = findCategoryAndVersion(catId, verId);
    if (!found) return;

    if (!found.ver.embeddable) {
      window.open(found.ver.url, "_blank", "noopener,noreferrer");
      return;
    }

    viewerTitle.textContent = found.ver.title;
    viewerExtLink.href = found.ver.url;
    viewerFrame.src = found.ver.url;

    const embeddableList = found.cat.versions.filter(function (v) {
      return v.embeddable;
    });

    viewerSwitcher.innerHTML = embeddableList
      .map(function (v) {
        const sel = v.id === found.ver.id ? " selected" : "";
        return (
          '<option value="' +
          escHtml(v.id) +
          '"' +
          sel +
          ">" +
          escHtml(v.order + " — " + v.title) +
          "</option>"
        );
      })
      .join("");
    viewerSwitcher.dataset.catId = found.cat.id;

    viewerOverlay.classList.add("active");
    viewerOverlay.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }

  function closeViewer() {
    viewerOverlay.classList.remove("active");
    viewerOverlay.setAttribute("aria-hidden", "true");
    viewerFrame.src = "about:blank";
    document.body.style.overflow = "";
  }

  viewerBackBtn.addEventListener("click", closeViewer);

  viewerSwitcher.addEventListener("change", function () {
    const catId = viewerSwitcher.dataset.catId;
    const verId = viewerSwitcher.value;
    if (catId && verId) {
      openInViewer(catId, verId);
    }
  });

  mountEl.addEventListener("click", function (e) {
    const launchBtn = e.target.closest('[data-action="launch-latest"]');
    if (launchBtn) {
      e.stopPropagation();
      const catId = launchBtn.getAttribute("data-cat");
      openInViewer(catId, null);
      return;
    }

    const viewerBtn = e.target.closest('[data-action="open-viewer"]');
    if (viewerBtn) {
      e.stopPropagation();
      openInViewer(viewerBtn.getAttribute("data-cat"), viewerBtn.getAttribute("data-ver"));
      return;
    }

    const toggleTarget =
      e.target.closest('[data-action="toggle-cat-btn"]') ||
      e.target.closest('[data-action="toggle-cat"]');

    if (toggleTarget) {
      const catId = toggleTarget.getAttribute("data-cat");
      if (expandedSet.has(catId)) {
        expandedSet.delete(catId);
      } else {
        expandedSet.add(catId);
      }
      renderPortal();
    }
  });

  document.getElementById("expand-all-btn").addEventListener("click", function () {
    CATEGORIES.forEach(function (c) {
      expandedSet.add(c.id);
    });
    renderPortal();
  });

  document.getElementById("collapse-all-btn").addEventListener("click", function () {
    expandedSet.clear();
    renderPortal();
  });

  searchInput.addEventListener("input", function () {
    searchQuery = searchInput.value;
    searchClearBtn.classList.toggle("visible", searchQuery.trim().length > 0);
    renderPortal();
  });

  searchClearBtn.addEventListener("click", function () {
    searchInput.value = "";
    searchQuery = "";
    searchClearBtn.classList.remove("visible");
    renderPortal();
  });

  // تحميل بيانات الجلسة النشطة
  const AUTH_ENDPOINT = "https://qvmfaaudskpxiacaxbpn.supabase.co/functions/v1/portal-auth";
  const TOKEN_KEY = "atlas_portal_token";
  const USER_KEY = "atlas_portal_user";

  function getPortalToken() {
    try { return localStorage.getItem(TOKEN_KEY) || ""; } catch (_) { return ""; }
  }

  function clearPortalSessionAndRedirect() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (_) {}
    window.location.replace("./login/");
  }

  try {
    const cachedUserRaw = localStorage.getItem(USER_KEY);
    if (cachedUserRaw) {
      const cachedUser = JSON.parse(cachedUserRaw);
      if (cachedUser && cachedUser.displayName) {
        userDisplayEl.textContent = cachedUser.displayName;
      }
    }
  } catch (_) {}

  (function verifyActivePortalSession() {
    const tok = getPortalToken();
    if (!tok) {
      clearPortalSessionAndRedirect();
      return;
    }
    fetch(AUTH_ENDPOINT + "?action=session", {
      headers: { Authorization: "Bearer " + tok }
    })
      .then(function (r) {
        if (r.status === 401) {
          clearPortalSessionAndRedirect();
          return null;
        }
        return r.json();
      })
      .then(function (data) {
        if (data && data.ok && data.displayName) {
          userDisplayEl.textContent = data.displayName;
        }
      })
      .catch(function () {});
  })();

  // تسجيل الخروج
  document.getElementById("logout-btn").addEventListener("click", async function () {
    try {
      await fetch(AUTH_ENDPOINT + "?action=logout", { method: "POST" });
    } catch (_) {}
    clearPortalSessionAndRedirect();
  });

  // نافذة تغيير كلمة المرور
  const passModal = document.getElementById("pass-modal");
  const passForm = document.getElementById("pass-form");
  const passMsg = document.getElementById("pass-modal-msg");
  const savePassBtn = document.getElementById("save-pass-btn");

  function closePassModal() {
    passModal.classList.remove("active");
    passModal.setAttribute("aria-hidden", "true");
    passForm.reset();
    passMsg.className = "modal-msg";
    passMsg.textContent = "";
  }

  document.getElementById("open-pass-modal").addEventListener("click", function () {
    passModal.classList.add("active");
    passModal.setAttribute("aria-hidden", "false");
  });

  document.getElementById("close-pass-modal").addEventListener("click", closePassModal);

  passModal.addEventListener("click", function (e) {
    if (e.target === passModal) closePassModal();
  });

  passForm.addEventListener("submit", async function (e) {
    e.preventDefault();
    passMsg.className = "modal-msg";
    const currentPassword = document.getElementById("current-pass").value;
    const newPassword = document.getElementById("new-pass").value;
    const confirmPassword = document.getElementById("confirm-pass").value;

    if (newPassword.length < 8) {
      passMsg.className = "modal-msg error";
      passMsg.textContent = "يجب ألا تقل كلمة المرور الجديدة عن ثمانية أحرف.";
      return;
    }
    if (newPassword !== confirmPassword) {
      passMsg.className = "modal-msg error";
      passMsg.textContent = "كلمتا المرور الجديدتان غير متطابقتين.";
      return;
    }

    const tok = getPortalToken();
    if (!tok) {
      clearPortalSessionAndRedirect();
      return;
    }

    savePassBtn.disabled = true;
    savePassBtn.textContent = "جاري التحديث...";

    try {
      const res = await fetch(AUTH_ENDPOINT + "?action=change-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: "Bearer " + tok
        },
        body: JSON.stringify({ currentPassword: currentPassword, newPassword: newPassword })
      });
      if (res.status === 401) {
        const errData = await res.json().catch(function () { return {}; });
        if (errData.message && errData.message.indexOf("الجلسة") !== -1) {
          clearPortalSessionAndRedirect();
          return;
        }
        passMsg.className = "modal-msg error";
        passMsg.textContent = errData.message || "كلمة المرور الحالية غير صحيحة.";
        return;
      }
      const data = await res.json().catch(function () {
        return {};
      });

      if (res.ok && data.ok) {
        passMsg.className = "modal-msg success";
        passMsg.textContent = "تم تحديث كلمة المرور بنجاح.";
        setTimeout(closePassModal, 1300);
      } else {
        passMsg.className = "modal-msg error";
        passMsg.textContent = data.message || "تعذر تحديث كلمة المرور.";
      }
    } catch {
      passMsg.className = "modal-msg error";
      passMsg.textContent = "تعذر الاتصال بالخادم السحابي.";
    } finally {
      savePassBtn.disabled = false;
      savePassBtn.textContent = "حفظ كلمة المرور";
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      if (viewerOverlay.classList.contains("active")) closeViewer();
      if (passModal.classList.contains("active")) closePassModal();
    }
  });

  renderPortal();
})();
