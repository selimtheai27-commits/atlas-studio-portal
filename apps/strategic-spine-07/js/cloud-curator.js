/* ==========================================================================
   أمين العصب السحابي (النسخة ٠.٧)
   يربط المنصة بجدول العُقد النخبوية المقترحة والمعتمدة، ويوفّر الاعتماد الفوري بضغطة زر
   ========================================================================== */

(function () {
  const SUPABASE_URL = 'https://qvmfaaudskpxiacaxbpn.supabase.co';
  const SUPABASE_ANON_KEY = 'sb_publishable_gI8IwaPlHai5Vjjv1o1urw_mGJ0KpkI';
  const CURATOR_KEY = 'spine-curator-v07-7d91e4a2b8c305f6e1294a8b3c7d0e5f';

  const arDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  const toAr = val => String(val).replace(/\d/g, d => arDigits[Number(d)]);
  const esc = s => String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

  let feedItems = [];
  let activeTab = 'proposed';
  let selectedId = null;
  let editingMode = false;

  const pillBtn = document.getElementById('btn-open-curator');
  const pillTxt = document.getElementById('curator-pill-txt');
  const backdropEl = document.getElementById('curator-backdrop');
  const sidebarEl = document.getElementById('curator-sidebar');
  const stageEl = document.getElementById('curator-stage');
  const tabProposedBtn = document.getElementById('curator-tab-proposed');
  const tabApprovedBtn = document.getElementById('curator-tab-approved');
  const approveAllBtn = document.getElementById('curator-approve-all');
  const closeBtn = document.getElementById('curator-close');

  if (!pillBtn || !backdropEl) return;

  async function callRpc(fnName, payload) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fnName}`, {
      method: 'POST',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return res.json();
  }

  function proposedList() {
    return feedItems.filter(i => i.curation_status === 'proposed');
  }

  function approvedList() {
    return feedItems.filter(i => i.curation_status === 'approved');
  }

  const menuCuratorBtn = document.getElementById('menu-btn-curator');

  function syncTopPill() {
    const pCount = proposedList().length;
    const aCount = approvedList().length;
    if (pCount > 0) {
      pillBtn.hidden = false;
      pillBtn.classList.add('has-proposals');
      pillTxt.textContent = `مقترحات (${toAr(pCount)})`;
    } else {
      pillBtn.hidden = true;
      pillBtn.classList.remove('has-proposals');
    }
    if (menuCuratorBtn) {
      menuCuratorBtn.textContent = pCount > 0
        ? `غرفة أمين العصب (${toAr(pCount)} مقترح) ✦`
        : (aCount > 0 ? `غرفة أمين العصب (${toAr(aCount)} معتمد) ✦` : 'غرفة أمين العصب السحابي ✦');
    }

    if (tabProposedBtn) tabProposedBtn.textContent = `بانتظار الاعتماد (${toAr(pCount)})`;
    if (tabApprovedBtn) tabApprovedBtn.textContent = `معتمدة ومندمجة (${toAr(aCount)})`;
    if (approveAllBtn) approveAllBtn.hidden = pCount < 2 || activeTab !== 'proposed';
  }

  function applyApprovedToNetwork() {
    const net = window.SpineNeuralNetwork;
    if (!net || typeof net.upsertCloudApprovedNode !== 'function') return;
    approvedList().forEach(item => {
      net.upsertCloudApprovedNode(item, { focus: false });
    });
  }

  async function refreshFeed(initialLoad) {
    try {
      const data = await callRpc('get_spine_curated_feed', { p_curator_key: CURATOR_KEY });
      if (!data || !data.ok || !Array.isArray(data.items)) return;
      feedItems = data.items;
      applyApprovedToNetwork();
      syncTopPill();
      if (backdropEl.classList.contains('open')) {
        renderModal();
      } else if (initialLoad && proposedList().length > 0 && window.SpineNeuralNetwork) {
        setTimeout(() => {
          window.SpineNeuralNetwork.showToast(
            `أعدّ أمين العصب ${toAr(proposedList().length)} عُقد مقترحة بانتظار اعتمادك`,
            {
              actionLabel: 'مراجعة واعتماد',
              duration: 7500,
              onAction: () => openModal('proposed')
            }
          );
        }, 1200);
      }
    } catch (_) {}
  }

  function openModal(tab) {
    if (tab) activeTab = tab;
    const list = activeTab === 'proposed' ? proposedList() : approvedList();
    if (!list.length && activeTab === 'proposed' && approvedList().length) {
      activeTab = 'approved';
    }
    const finalList = activeTab === 'proposed' ? proposedList() : approvedList();
    selectedId = finalList.length ? finalList[0].node_id : null;
    editingMode = false;
    backdropEl.classList.add('open');
    renderModal();
  }

  function closeModal() {
    backdropEl.classList.remove('open');
    editingMode = false;
  }

  function renderModal() {
    syncTopPill();
    tabProposedBtn.classList.toggle('active', activeTab === 'proposed');
    tabApprovedBtn.classList.toggle('active', activeTab === 'approved');

    const list = activeTab === 'proposed' ? proposedList() : approvedList();
    if (list.length && !list.some(i => i.node_id === selectedId)) {
      selectedId = list[0].node_id;
    }

    if (!list.length) {
      sidebarEl.innerHTML = `<div class="curator-empty">لا توجد عناصر في هذا التبويب حالياً.</div>`;
      stageEl.innerHTML = `
        <div class="curator-empty">
          <strong>${activeTab === 'proposed' ? 'لا توجد عُقد مقترحة معلّقة حالياً' : 'جميع العُقد المعتمدة مدمجة في خط الأساس'}</strong>
          <p>يمسح وكيل الأرشفة وأمين العصب الدوري كافة المحادثات والمحاضر والملفات دورياً، ولا يرفع إلى هذه الغرفة إلا الخلاصات الناضجة الحصرية للعصب الناظم مفصولةً بين الاستراتيجي العلوي والتشغيلي السفلي.</p>
        </div>`;
      return;
    }

    sidebarEl.innerHTML = list.map(item => {
      const isAct = item.node_id === selectedId;
      const badgeCls = item.curation_status === 'approved' ? 'clc-badge approved' : 'clc-badge';
      const badgeLbl = item.curation_status === 'approved'
        ? 'معتمدة بالشبكة'
        : (item.action_type === 'update_existing' ? 'ترقية عقدة قائمة' : 'عقدة نخبوية جديدة');
      return `
        <button type="button" class="curator-list-card${isAct ? ' active' : ''}" data-pick-node="${esc(item.node_id)}">
          <div class="clc-top">
            <span class="${badgeCls}">${esc(badgeLbl)}</span>
            <span class="clc-rank">رتبة ${toAr(item.rank || 3)}</span>
          </div>
          <div class="clc-title">${esc(item.title_ar)}</div>
        </button>`;
    }).join('');

    sidebarEl.querySelectorAll('[data-pick-node]').forEach(btn => {
      btn.addEventListener('click', () => {
        selectedId = btn.getAttribute('data-pick-node');
        editingMode = false;
        renderModal();
      });
    });

    const cur = list.find(i => i.node_id === selectedId) || list[0];
    const net = window.SpineNeuralNetwork;
    const parentNode = net && cur.parent_id ? net.getNodeById(cur.parent_id) : null;
    const parentTitle = parentNode ? (parentNode.short || parentNode.title) : cur.parent_id;
    const cleanSummary = String(cur.summary_ar || '').replace(/\[\[([^\]|]+?)(?:\|([^\]]+?))?\]\]/g, (_, id, lbl) => {
      if (lbl) return `«${lbl}»`;
      const n = net && net.getNodeById(id);
      return n ? `«${n.short || n.title}»` : id;
    });

    if (editingMode) {
      stageEl.innerHTML = `
        <div class="curator-rationale-box">
          <strong>تحرير الصياغة النخبوية قبل الاعتماد النهائي</strong>
          عدّل أي مفردة أو فقرة ثم اضغط «حفظ واعتماد في العصب» ليتم تحديثها سحابياً وغرسها في الشبكة فوراً.
        </div>
        <div class="curator-edit-form">
          <div>
            <label>العنوان الكامل للعقدة</label>
            <input id="ced-title" type="text" value="${esc(cur.title_ar)}" />
          </div>
          <div>
            <label>الاسم المختصر على الخريطة</label>
            <input id="ced-short" type="text" value="${esc(cur.short_ar)}" />
          </div>
          <div>
            <label>المتن المفصّل (يدعم روابط [[معرف|تسمية]])</label>
            <textarea id="ced-summary">${esc(cur.summary_ar)}</textarea>
          </div>
          <div>
            <label>القاعدة الحاكمة الختامية</label>
            <input id="ced-axiom" type="text" value="${esc(cur.axiom_ar)}" />
          </div>
        </div>
        <div class="curator-footer-bar">
          <button type="button" id="ced-cancel" class="curator-btn-secondary">إلغاء التعديل</button>
          <button type="button" id="ced-save-approve" class="curator-btn-approve">حفظ التعديلات واعتماد في العصب ✓</button>
        </div>
      `;
      document.getElementById('ced-cancel').addEventListener('click', () => {
        editingMode = false;
        renderModal();
      });
      document.getElementById('ced-save-approve').addEventListener('click', async () => {
        const patch = {
          title_ar: document.getElementById('ced-title').value.trim(),
          short_ar: document.getElementById('ced-short').value.trim(),
          summary_ar: document.getElementById('ced-summary').value.trim(),
          axiom_ar: document.getElementById('ced-axiom').value.trim()
        };
        await submitDecision(cur.node_id, 'approved', patch, true);
      });
      return;
    }

    const footerActions = cur.curation_status === 'proposed'
      ? `
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="cur-btn-approve" class="curator-btn-approve">اعتماد وغرس فوري في العصب ✓</button>
          <button type="button" id="cur-btn-edit" class="curator-btn-secondary">تعديل الصياغة قبل الاعتماد ✎</button>
        </div>
        <button type="button" id="cur-btn-reject" class="curator-btn-reject">استبعاد (يبقى في الأرشيف الخام فقط) ✕</button>
      `
      : `
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" id="cur-btn-locate" class="curator-btn-approve">فتح البطاقة على الخريطة ◎</button>
          <button type="button" id="cur-btn-edit" class="curator-btn-secondary">تعديل الصياغة ✎</button>
        </div>
        <span style="font-size:12.5px;color:#0f766e;font-weight:700;">✓ مندمجة حية في شبكة العصب الناظم</span>
      `;

    stageEl.innerHTML = `
      <div class="curator-rationale-box">
        <strong>مسوّغ أمين العصب النخبوي ومصادر الاستخلاص:</strong>
        ${esc(cur.curator_rationale_ar)}
      </div>
      <div class="curator-meta-strip">
        <span class="curator-chip">المحطة الأم: ${esc(parentTitle)}</span>
        <span class="curator-chip">${esc(cur.action_type === 'update_existing' ? 'تحديث عقدة قائمة' : 'عقدة نخبوية جديدة')}</span>
      </div>
      <div>
        <div class="curator-node-kind">${esc(cur.kind_ar)}</div>
        <h2 class="curator-node-title">${esc(cur.title_ar)}</h2>
      </div>
      <div class="curator-prose">${esc(cleanSummary)}</div>
      <div class="curator-axiom-box">
        <span>القاعدة الحاكمة المستخلصة</span>
        ${esc(cur.axiom_ar)}
      </div>
      <div class="curator-footer-bar">${footerActions}</div>
    `;

    const appBtn = document.getElementById('cur-btn-approve');
    if (appBtn) appBtn.addEventListener('click', () => submitDecision(cur.node_id, 'approved', null, true));

    const edBtn = document.getElementById('cur-btn-edit');
    if (edBtn) edBtn.addEventListener('click', () => { editingMode = true; renderModal(); });

    const rejBtn = document.getElementById('cur-btn-reject');
    if (rejBtn) rejBtn.addEventListener('click', () => submitDecision(cur.node_id, 'rejected', null, false));

    const locBtn = document.getElementById('cur-btn-locate');
    if (locBtn) locBtn.addEventListener('click', () => {
      const targetId = cur.action_type === 'update_existing' && cur.target_node_id ? cur.target_node_id : cur.node_id;
      closeModal();
      if (net) net.selectNode(targetId, true);
    });
  }

  async function submitDecision(nodeId, decision, patch, focusAfter) {
    try {
      const payload = {
        p_node_id: nodeId,
        p_decision: decision,
        p_curator_key: CURATOR_KEY,
        p_title_ar: patch ? patch.title_ar : null,
        p_short_ar: patch ? patch.short_ar : null,
        p_summary_ar: patch ? patch.summary_ar : null,
        p_axiom_ar: patch ? patch.axiom_ar : null,
        p_reviewer_note: null
      };
      const res = await callRpc('review_spine_curated_node', payload);
      if (!res || !res.ok) {
        if (window.SpineNeuralNetwork) window.SpineNeuralNetwork.showToast('تعذر حفظ القرار سحابياً');
        return;
      }
      const updated = res.item;
      const idx = feedItems.findIndex(i => i.node_id === nodeId);
      if (decision === 'rejected') {
        if (idx !== -1) feedItems.splice(idx, 1);
        editingMode = false;
        syncTopPill();
        renderModal();
        if (window.SpineNeuralNetwork) {
          window.SpineNeuralNetwork.showToast('استُبعد المقترح من العصب وبقي محفوظاً في الأرشيف الخام');
        }
        return;
      }

      if (idx !== -1) feedItems[idx] = updated;
      else feedItems.unshift(updated);

      editingMode = false;
      syncTopPill();

      const net = window.SpineNeuralNetwork;
      if (net && typeof net.upsertCloudApprovedNode === 'function') {
        const remaining = proposedList().length;
        if (focusAfter && remaining === 0) {
          closeModal();
          net.upsertCloudApprovedNode(updated, {
            focus: true,
            toast: 'تم اعتماد العقدة وغرسها حية في العصب الناظم ✓'
          });
        } else {
          net.upsertCloudApprovedNode(updated, {
            focus: false,
            toast: `اعتُمدت العقدة في العصب (${toAr(remaining)} متبقية للمراجعة)`
          });
          renderModal();
        }
      }
    } catch (_) {
      if (window.SpineNeuralNetwork) window.SpineNeuralNetwork.showToast('تعذر الاتصال بالسحابة أثناء الاعتماد');
    }
  }

  pillBtn.addEventListener('click', () => openModal(proposedList().length ? 'proposed' : 'approved'));
  if (menuCuratorBtn) {
    menuCuratorBtn.addEventListener('click', () => {
      const dm = document.getElementById('dock-more-menu');
      if (dm) dm.classList.remove('open');
      openModal(proposedList().length ? 'proposed' : 'approved');
    });
  }
  closeBtn.addEventListener('click', closeModal);
  backdropEl.addEventListener('click', e => { if (e.target === backdropEl) closeModal(); });
  tabProposedBtn.addEventListener('click', () => { activeTab = 'proposed'; editingMode = false; renderModal(); });
  tabApprovedBtn.addEventListener('click', () => { activeTab = 'approved'; editingMode = false; renderModal(); });

  approveAllBtn.addEventListener('click', async () => {
    const list = proposedList().slice();
    for (let i = 0; i < list.length; i++) {
      const isLast = i === list.length - 1;
      await submitDecision(list[i].node_id, 'approved', null, isLast);
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => refreshFeed(true));
  } else {
    refreshFeed(true);
  }
  setInterval(() => refreshFeed(false), 120000);
})();
