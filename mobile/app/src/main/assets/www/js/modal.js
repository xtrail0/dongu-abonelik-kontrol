(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});

  function escapeHTML(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  Dongu.escapeHTML = escapeHTML;

  let draft = null;
  let dayDetailDate = null;
  let mode = 'add'; // add | edit
  let editingId = null;
  let brandFilter = '';
  let onSavedCallback = null;
  let confirmDelete = false;
  let dayConfirmDeleteId = null;

  function getRoot() {
    return document.getElementById('modal-root');
  }

  function createEmptyDraft(prefill) {
    const p = prefill || {};
    const Store = Dongu.Store;
    const todayStr = Store.toDateStr(Store.startOfToday());
    return {
      brandId: p.brandId || '',
      name: p.name || '',
      plan: p.plan || '',
      price: p.price != null ? String(p.price) : '',
      currency: p.currency || 'TRY',
      cycle: p.cycle || 'monthly',
      billingDate: p.billingDate || todayStr,
      category: p.category || 'Video & Yayın',
      paymentMethod: p.paymentMethod || '',
      notes: p.notes || '',
      status: p.status === 'paused' ? 'paused' : 'active',
      customColor: p.customColor || '#0F766E'
    };
  }

  function renderBrandPickerHTML() {
    const services = Dongu.Catalog.SERVICES;
    const q = brandFilter.trim().toLocaleLowerCase('tr-TR');
    const filtered = q
      ? services.filter((s) => s.name.toLocaleLowerCase('tr-TR').includes(q) || s.category.toLocaleLowerCase('tr-TR').includes(q))
      : services;

    const customBtn =
      '<button type="button" class="brand-pick-btn' + (draft.brandId === '' ? ' active' : '') + '" data-modal-action="pick-brand" data-brand-id="">' +
      Dongu.Brands.renderBrandIcon('', { size: 'xs', name: draft.name || 'Özel', customColor: draft.customColor }) +
      '<span>Özel</span></button>';

    const items = filtered
      .map((s) => {
        const active = draft.brandId === s.id ? ' active' : '';
        return (
          '<button type="button" class="brand-pick-btn' + active + '" data-modal-action="pick-brand" data-brand-id="' + escapeHTML(s.id) + '">' +
          Dongu.Brands.renderBrandIcon(s.id, { size: 'xs', name: s.name }) +
          '<span>' + escapeHTML(s.name) + '</span>' +
          '</button>'
        );
      })
      .join('');

    return customBtn + items;
  }

  function renderTierChipsHTML() {
    if (!draft.brandId) return '';
    const service = Dongu.Catalog.getServiceById(draft.brandId);
    if (!service || !service.plans || !service.plans.length) return '';

    const chips = service.plans
      .map((plan, idx) => {
        const planCur = plan.currency || 'TRY';
        const isActive =
          draft.plan === plan.name &&
          String(Number(draft.price)) === String(plan.price) &&
          draft.cycle === plan.cycle &&
          (draft.currency || 'TRY') === planCur;
        const cycleShort = Dongu.Store.CYCLE_SHORT[plan.cycle] || '/ay';
        const priceText = Dongu.Store.formatAmount(plan.price, planCur, { trimZero: true });
        return (
          '<button type="button" class="tier-chip' + (isActive ? ' active' : '') + '" data-modal-action="pick-tier" data-tier-index="' + idx + '">' +
          '<span>' + escapeHTML(plan.name) + '</span>' +
          '<strong>' + escapeHTML(priceText) + '</strong>' +
          '<span class="text-muted">' + escapeHTML(cycleShort) + '</span>' +
          '</button>'
        );
      })
      .join('');

    return (
      '<div class="form-group">' +
      '<label class="form-label">Hazır Güncel Paketler</label>' +
      '<div class="tier-chips">' + chips + '</div>' +
      '</div>'
    );
  }

  function renderSwatchesHTML() {
    if (draft.brandId) return '';
    return (
      '<div class="form-group">' +
      '<label class="form-label">Simge Rengi</label>' +
      '<div class="swatch-row">' +
      Dongu.Brands.CUSTOM_SWATCHES.map((hex) => {
        const active = draft.customColor.toLowerCase() === hex.toLowerCase() ? ' active' : '';
        return '<button type="button" class="swatch-btn' + active + '" data-modal-action="pick-color" data-color="' + hex + '" style="background:' + hex + ';" aria-label="Renk ' + hex + '"></button>';
      }).join('') +
      '</div>' +
      '</div>'
    );
  }

  function renderModal(errorMsg) {
    const root = getRoot();
    if (!root || !draft) return;

    const title = mode === 'edit' ? 'Aboneliği Düzenle' : 'Abonelik Ekle';
    const submitLabel = mode === 'edit' ? 'Değişiklikleri Kaydet' : 'Aboneliği Kaydet';
    const categories = Dongu.Catalog.CATEGORIES;

    const categoryOpts = categories
      .map((cat) => '<option value="' + escapeHTML(cat) + '"' + (draft.category === cat ? ' selected' : '') + '>' + escapeHTML(cat) + '</option>')
      .join('');

    const errorHTML = errorMsg ? '<div class="form-error">' + escapeHTML(errorMsg) + '</div>' : '';

    const deleteHTML = mode === 'edit'
      ? (confirmDelete
        ? '<button type="button" class="btn btn-danger btn-sm" data-modal-action="confirm-delete">Evet, Sil</button>'
        : '<button type="button" class="btn btn-ghost btn-sm text-danger" data-modal-action="ask-delete">Sil</button>')
      : '<div></div>';

    const alreadyOpen = Boolean(root.querySelector('.modal-overlay.open'));
    root.innerHTML =
      '<div class="modal-overlay' + (alreadyOpen ? ' open' : '') + '" data-modal-overlay="true">' +
      '<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="modal-grabber-zone" data-sheet-drag="true" aria-hidden="true"><div class="modal-grabber"></div></div>' +
      '<div class="modal-header">' +
      '<div style="display:flex;align-items:center;gap:10px;min-width:0;">' +
      Dongu.Brands.renderBrandIcon(draft.brandId, { size: 'sm', name: draft.name || 'A', customColor: draft.customColor }) +
      '<h2 class="modal-title" id="modal-title">' + title + '</h2>' +
      '</div>' +
      '<button type="button" class="btn-icon" data-modal-action="close" aria-label="Kapat">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>' +
      '</button>' +
      '</div>' +
      '<form id="sub-form" class="modal-body" novalidate>' +
      errorHTML +
      '<div class="form-group">' +
      '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">' +
      '<label class="form-label" for="brand-search-input">Hizmet Seç (' + Dongu.Catalog.SERVICES.length + ' popüler servis)</label>' +
      '</div>' +
      '<input type="text" id="brand-search-input" class="input" placeholder="Spotify, Gemini, TorBox, Xbox, Discord ara..." value="' + escapeHTML(brandFilter) + '" autocomplete="off">' +
      '<div class="brand-picker-grid" id="brand-picker-grid">' + renderBrandPickerHTML() + '</div>' +
      '</div>' +
      renderTierChipsHTML() +
      '<div class="form-row">' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-name">Abonelik Adı *</label>' +
      '<input type="text" id="sub-name" name="name" class="input" placeholder="Örn: Spotify" value="' + escapeHTML(draft.name) + '" required>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-plan">Paket / Plan</label>' +
      '<input type="text" id="sub-plan" name="plan" class="input" placeholder="Örn: Bireysel" value="' + escapeHTML(draft.plan) + '">' +
      '</div>' +
      '</div>' +
      renderSwatchesHTML() +
      '<div class="form-row-3">' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-price">Tutar *</label>' +
      '<input type="number" id="sub-price" name="price" class="input tnum" step="0.01" min="0" inputmode="decimal" placeholder="115.00" value="' + escapeHTML(draft.price) + '" required>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-currency">Para Birimi</label>' +
      '<select id="sub-currency" name="currency" class="select">' +
      '<option value="TRY"' + (draft.currency === 'TRY' ? ' selected' : '') + '>TRY (₺)</option>' +
      '<option value="USD"' + (draft.currency === 'USD' ? ' selected' : '') + '>USD ($)</option>' +
      '<option value="EUR"' + (draft.currency === 'EUR' ? ' selected' : '') + '>EUR (€)</option>' +
      '</select>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-cycle">Döngü</label>' +
      '<select id="sub-cycle" name="cycle" class="select">' +
      '<option value="monthly"' + (draft.cycle === 'monthly' ? ' selected' : '') + '>Aylık</option>' +
      '<option value="yearly"' + (draft.cycle === 'yearly' ? ' selected' : '') + '>Yıllık</option>' +
      '<option value="quarterly"' + (draft.cycle === 'quarterly' ? ' selected' : '') + '>3 Aylık</option>' +
      '<option value="weekly"' + (draft.cycle === 'weekly' ? ' selected' : '') + '>Haftalık</option>' +
      '</select>' +
      '</div>' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-date">Yenileme / Başlangıç Tarihi *</label>' +
      '<input type="date" id="sub-date" name="billingDate" class="input tnum" value="' + escapeHTML(draft.billingDate) + '" required>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-category">Kategori</label>' +
      '<select id="sub-category" name="category" class="select">' + categoryOpts + '</select>' +
      '</div>' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-payment">Ödeme Yöntemi</label>' +
      '<input type="text" id="sub-payment" name="paymentMethod" class="input" placeholder="Sanal Kart, Kredi Kartı..." value="' + escapeHTML(draft.paymentMethod) + '">' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-status">Durum</label>' +
      '<select id="sub-status" name="status" class="select">' +
      '<option value="active"' + (draft.status === 'active' ? ' selected' : '') + '>Aktif</option>' +
      '<option value="paused"' + (draft.status === 'paused' ? ' selected' : '') + '>Duraklatıldı</option>' +
      '</select>' +
      '</div>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="sub-notes">Not (İsteğe bağlı)</label>' +
      '<textarea id="sub-notes" name="notes" class="textarea" placeholder="Hesap e-postası, paylaşım bilgisi veya hatırlatma...">' + escapeHTML(draft.notes) + '</textarea>' +
      '</div>' +
      '</form>' +
      '<div class="modal-footer">' +
      deleteHTML +
      '<div class="modal-footer-right">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-modal-action="close">Vazgeç</button>' +
      '<button type="submit" form="sub-form" class="btn btn-primary btn-sm">' + submitLabel + '</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>';

    root.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (!alreadyOpen) {
      requestAnimationFrame(() => {
        const ov = root.querySelector('.modal-overlay');
        if (ov) ov.classList.add('open');
      });
    }
  }

  function syncDraftFromForm() {
    const form = document.getElementById('sub-form');
    if (!form || !draft) return;
    const fields = ['name', 'plan', 'price', 'currency', 'cycle', 'billingDate', 'category', 'paymentMethod', 'status', 'notes'];
    fields.forEach((key) => {
      const el = form.elements[key];
      if (el) draft[key] = el.value;
    });
  }

  function renderDayDetailModal() {
    const root = getRoot();
    if (!root || !dayDetailDate) return;
    const Store = Dongu.Store;
    const settings = Store.getSettings();
    const dt = Store.parseDateStr(dayDetailDate) || Store.startOfToday();
    const map = Store.getMonthCashflowMap(dt.getFullYear(), dt.getMonth(), { includePaused: settings.showPausedInCalendar });
    const subs = map[dayDetailDate] || [];
    const total = subs
      .filter((s) => s.status === 'active')
      .reduce((acc, s) => acc + Store.toTRY(s.price, s.currency), 0);

    const bodyHTML = subs.length
      ? '<div>' +
        subs.map((s) => {
          const tryAmt = Store.toTRY(s.price, s.currency);
          const paused = s.status === 'paused';
          return (
            '<div class="inspector-item">' +
            Dongu.Brands.renderBrandIcon(s.brandId, { size: 'md', name: s.name, customColor: s.customColor, paused: paused }) +
            '<div class="inspector-item-body">' +
            '<div style="display:flex;align-items:flex-start;justify-content:space-between;gap:8px;">' +
            '<div style="min-width:0;">' +
            '<div style="font-size:14px;font-weight:700;display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span>' + escapeHTML(s.name) + '</span>' +
            (paused ? '<span class="badge badge-neutral">Duraklatıldı</span>' : '') +
            '</div>' +
            '<div class="sub-row-meta">' +
            (s.plan ? '<span>' + escapeHTML(s.plan) + '</span><span class="sub-row-dot">·</span>' : '') +
            '<span>' + escapeHTML(Store.CYCLE_LABELS[s.cycle]) + '</span>' +
            (s.paymentMethod ? '<span class="sub-row-dot">·</span><span>' + escapeHTML(s.paymentMethod) + '</span>' : '') +
            '</div>' +
            '</div>' +
            '<div class="sub-row-right">' +
            '<div class="sub-row-price">' + escapeHTML(Store.formatTRY(tryAmt)) + '</div>' +
            (s.currency !== 'TRY' ? '<div class="sub-row-cycle">' + escapeHTML(Store.formatAmount(s.price, s.currency)) + '</div>' : '') +
            '</div>' +
            '</div>' +
            '<div class="inspector-item-actions">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-modal-action="day-edit-sub" data-id="' + escapeHTML(s.id) + '">Düzenle</button>' +
            '<button type="button" class="btn btn-ghost btn-sm" data-modal-action="day-toggle-sub" data-id="' + escapeHTML(s.id) + '">' + (paused ? 'Devam Et' : 'Duraklat') + '</button>' +
            (dayConfirmDeleteId === s.id
              ? '<button type="button" class="btn btn-danger btn-sm" data-modal-action="day-confirm-delete" data-id="' + escapeHTML(s.id) + '">Evet, Sil</button>' +
                '<button type="button" class="btn btn-ghost btn-sm" data-modal-action="day-cancel-delete">Vazgeç</button>'
              : '<button type="button" class="btn btn-ghost btn-sm text-danger" data-modal-action="day-ask-delete" data-id="' + escapeHTML(s.id) + '">Sil</button>') +
            '</div>' +
            '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>'
      : '<div class="empty-state" style="padding:22px 10px;">' +
        '<div class="empty-state-icon">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><line x1="8" y1="2.5" x2="8" y2="6"/><line x1="16" y1="2.5" x2="16" y2="6"/><line x1="3" y1="9.5" x2="21" y2="9.5"/></svg>' +
        '</div>' +
        '<div class="empty-state-title">Bu gün ödeme yok</div>' +
        '<div class="empty-state-desc">Bu tarihe yeni bir abonelik yenilemesi ekleyebilirsiniz.</div>' +
        '</div>';

    const alreadyOpen = Boolean(root.querySelector('.modal-overlay.open'));
    root.innerHTML =
      '<div class="modal-overlay' + (alreadyOpen ? ' open' : '') + '" data-modal-overlay="true">' +
      '<div class="modal-panel" role="dialog" aria-modal="true" aria-labelledby="day-modal-title">' +
      '<div class="modal-grabber-zone" data-sheet-drag="true" aria-hidden="true"><div class="modal-grabber"></div></div>' +
      '<div class="modal-header">' +
      '<div>' +
      '<div class="hero-eyebrow">Seçili Gün</div>' +
      '<h2 class="modal-title" id="day-modal-title">' + escapeHTML(Store.formatDateTR(dt, true)) + '</h2>' +
      '</div>' +
      '<div style="display:flex;align-items:center;gap:12px;">' +
      '<div class="inspector-total" style="font-size:17px;">' + escapeHTML(Store.formatTRY(total)) + '</div>' +
      '<button type="button" class="btn-icon" data-modal-action="close" aria-label="Kapat">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><line x1="6" y1="6" x2="18" y2="18"/><line x1="18" y1="6" x2="6" y2="18"/></svg>' +
      '</button>' +
      '</div>' +
      '</div>' +
      '<div class="modal-body">' + bodyHTML + '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-modal-action="close">Kapat</button>' +
      '<div class="modal-footer-right">' +
      '<button type="button" class="btn btn-primary btn-sm" data-modal-action="day-add-sub" data-date="' + escapeHTML(dayDetailDate) + '">+ Bu Güne Ekle</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>';

    root.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    if (!alreadyOpen) {
      requestAnimationFrame(() => {
        const ov = root.querySelector('.modal-overlay');
        if (ov) ov.classList.add('open');
      });
    }
  }

  function openDayDetail(dateStr) {
    draft = null;
    editingId = null;
    confirmDelete = false;
    dayConfirmDeleteId = null;
    dayDetailDate = dateStr;
    renderDayDetailModal();
  }

  function openAdd(prefill, cb) {
    dayDetailDate = null;
    mode = 'add';
    editingId = null;
    confirmDelete = false;
    brandFilter = '';
    onSavedCallback = typeof cb === 'function' ? cb : null;
    draft = createEmptyDraft(prefill);
    renderModal('');
  }

  function openEdit(id, cb) {
    const sub = Dongu.Store.getSubscriptionById(id);
    if (!sub) return;
    dayDetailDate = null;
    mode = 'edit';
    editingId = id;
    confirmDelete = false;
    brandFilter = '';
    onSavedCallback = typeof cb === 'function' ? cb : null;
    draft = createEmptyDraft(sub);
    renderModal('');
  }

  function close() {
    const root = getRoot();
    if (root) {
      root.innerHTML = '';
      root.setAttribute('aria-hidden', 'true');
    }
    draft = null;
    dayDetailDate = null;
    editingId = null;
    confirmDelete = false;
    dayConfirmDeleteId = null;
    brandFilter = '';
    document.body.style.overflow = '';
    if (Dongu.App && typeof Dongu.App.onModalClosed === 'function') {
      Dongu.App.onModalClosed();
    }
  }

  function isOpen() {
    return Boolean(draft || dayDetailDate);
  }

  function bindEvents() {
    const root = getRoot();
    if (!root) return;

    root.addEventListener('click', (e) => {
      if (e.target.matches('[data-modal-overlay]')) {
        close();
        return;
      }

      const btn = e.target.closest('[data-modal-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-modal-action');

      if (action === 'close') {
        close();
      } else if (action === 'day-add-sub') {
        const dateStr = btn.getAttribute('data-date') || dayDetailDate;
        openAdd({ billingDate: dateStr }, (kind, sub) => {
          if (sub && Dongu.App && typeof Dongu.App.syncCalendarToDate === 'function') {
            Dongu.App.syncCalendarToDate(sub.billingDate);
          }
        });
      } else if (action === 'day-edit-sub') {
        openEdit(btn.getAttribute('data-id'));
      } else if (action === 'day-toggle-sub') {
        const updated = Dongu.Store.toggleStatus(btn.getAttribute('data-id'));
        if (updated && Dongu.App && Dongu.App.toast) {
          Dongu.App.toast(updated.name + (updated.status === 'active' ? ' aktif edildi.' : ' duraklatıldı.'));
        }
        renderDayDetailModal();
      } else if (action === 'day-ask-delete') {
        dayConfirmDeleteId = btn.getAttribute('data-id');
        renderDayDetailModal();
      } else if (action === 'day-cancel-delete') {
        dayConfirmDeleteId = null;
        renderDayDetailModal();
      } else if (action === 'day-confirm-delete') {
        const delId = btn.getAttribute('data-id');
        const sub = delId ? Dongu.Store.getSubscriptionById(delId) : null;
        dayConfirmDeleteId = null;
        if (delId) {
          Dongu.Store.deleteSubscription(delId);
          if (Dongu.App && Dongu.App.toast) {
            Dongu.App.toast((sub ? sub.name : 'Abonelik') + ' silindi.');
          }
          if (Dongu.App && typeof Dongu.App.refreshCalendarInPlace === 'function') {
            Dongu.App.refreshCalendarInPlace();
          }
        }
        renderDayDetailModal();
      } else if (action === 'pick-brand') {
        syncDraftFromForm();
        const bid = btn.getAttribute('data-brand-id') || '';
        draft.brandId = bid;
        if (bid) {
          const service = Dongu.Catalog.getServiceById(bid);
          if (service) {
            draft.name = service.name;
            draft.category = service.category;
            if (service.plans && service.plans.length) {
              const first = service.plans[0];
              draft.plan = first.name;
              draft.price = String(first.price);
              draft.cycle = first.cycle;
              draft.currency = first.currency || 'TRY';
            }
          }
        }
        renderModal('');
      } else if (action === 'pick-tier') {
        syncDraftFromForm();
        const service = Dongu.Catalog.getServiceById(draft.brandId);
        const idx = Number(btn.getAttribute('data-tier-index'));
        if (service && service.plans && service.plans[idx]) {
          const tier = service.plans[idx];
          draft.plan = tier.name;
          draft.price = String(tier.price);
          draft.cycle = tier.cycle;
          draft.currency = tier.currency || 'TRY';
        }
        renderModal('');
      } else if (action === 'pick-color') {
        syncDraftFromForm();
        draft.customColor = btn.getAttribute('data-color') || '#0F766E';
        renderModal('');
      } else if (action === 'ask-delete') {
        syncDraftFromForm();
        confirmDelete = true;
        renderModal('');
      } else if (action === 'confirm-delete') {
        if (editingId) {
          const sub = Dongu.Store.getSubscriptionById(editingId);
          Dongu.Store.deleteSubscription(editingId);
          const cb = onSavedCallback;
          close();
          if (Dongu.App && Dongu.App.toast) {
            Dongu.App.toast((sub ? sub.name : 'Abonelik') + ' silindi.');
          }
          if (cb) cb('deleted');
        }
      }
    });

    root.addEventListener('input', (e) => {
      if (e.target.id === 'brand-search-input') {
        brandFilter = e.target.value;
        const grid = document.getElementById('brand-picker-grid');
        if (grid) grid.innerHTML = renderBrandPickerHTML();
      }
    });

    root.addEventListener('submit', (e) => {
      if (e.target.id !== 'sub-form') return;
      e.preventDefault();
      syncDraftFromForm();

      const priceNum = Number(String(draft.price).replace(',', '.'));
      if (!String(draft.name || '').trim()) {
        renderModal('Lütfen bir abonelik adı girin.');
        return;
      }
      if (!Number.isFinite(priceNum) || priceNum < 0 || String(draft.price).trim() === '') {
        renderModal('Lütfen geçerli bir fiyat girin.');
        return;
      }
      if (!Dongu.Store.parseDateStr(draft.billingDate)) {
        renderModal('Lütfen geçerli bir yenileme tarihi seçin.');
        return;
      }

      const payload = {
        brandId: draft.brandId,
        name: draft.name.trim(),
        plan: draft.plan.trim(),
        price: priceNum,
        currency: draft.currency,
        cycle: draft.cycle,
        billingDate: draft.billingDate,
        category: draft.category,
        paymentMethod: draft.paymentMethod.trim(),
        notes: draft.notes.trim(),
        status: draft.status,
        customColor: draft.customColor
      };

      const res = mode === 'edit' && editingId
        ? Dongu.Store.updateSubscription(editingId, payload)
        : Dongu.Store.addSubscription(payload);

      if (!res.ok) {
        renderModal(res.error || 'Kayıt sırasında bir hata oluştu.');
        return;
      }

      const cb = onSavedCallback;
      const savedMode = mode;
      close();
      if (Dongu.App && Dongu.App.toast) {
        Dongu.App.toast(
          savedMode === 'edit'
            ? res.subscription.name + ' güncellendi.'
            : res.subscription.name + ' eklendi.'
        );
      }
      if (cb) cb(savedMode, res.subscription);
    });
  }

  let sheetDragCleanup = null;

  function bindSheetDrag() {
    const root = getRoot();
    if (!root) return;

    let drag = null;

    function isInteractive(target) {
      return Boolean(target && target.closest('button, a, input, select, textarea, label'));
    }

    root.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      const overlay = root.querySelector('.modal-overlay.open');
      const panel = root.querySelector('.modal-panel');
      if (!overlay || !panel) return;

      const grabZone = e.target.closest('[data-sheet-drag]');
      const headerZone = e.target.closest('.modal-header');
      const bodyZone = e.target.closest('.modal-body');

      if (!grabZone && !headerZone && !bodyZone) return;
      if (!grabZone && isInteractive(e.target)) return;

      // Body-initiated pull only activates when scrolled to top and dragging downward
      const fromBody = Boolean(bodyZone && !grabZone && !headerZone);
      if (fromBody && bodyZone.scrollTop > 2) return;

      drag = {
        pointerId: e.pointerId,
        panel: panel,
        overlay: overlay,
        startY: e.clientY,
        lastY: e.clientY,
        lastTime: performance.now(),
        vy: 0,
        dy: 0,
        active: !fromBody,
        fromBody: fromBody
      };

      if (drag.active) {
        panel.classList.add('is-dragging');
        overlay.classList.add('is-dragging');
        try { panel.setPointerCapture(e.pointerId); } catch (err) {}
      }
    });

    root.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const rawDy = e.clientY - drag.startY;

      if (!drag.active) {
        if (rawDy > 8) {
          drag.active = true;
          drag.startY = e.clientY;
          drag.panel.classList.add('is-dragging');
          drag.overlay.classList.add('is-dragging');
          try { drag.panel.setPointerCapture(e.pointerId); } catch (err) {}
        } else if (rawDy < -6) {
          drag = null;
          return;
        } else {
          return;
        }
      }

      const now = performance.now();
      const dt = Math.max(1, now - drag.lastTime);
      drag.vy = (e.clientY - drag.lastY) / dt;
      drag.lastY = e.clientY;
      drag.lastTime = now;

      const dy = rawDy >= 0 ? rawDy : rawDy * 0.16;
      drag.dy = dy;
      if (!drag.pendingRaf) {
        drag.pendingRaf = requestAnimationFrame(() => {
          if (!drag) return;
          drag.pendingRaf = null;
          const h = Math.max(200, drag.panel.offsetHeight || 400);
          const fade = Math.max(0.25, 1 - Math.max(0, drag.dy) / (h * 1.15));
          drag.panel.style.transform = 'translate3d(0, ' + drag.dy.toFixed(1) + 'px, 0)';
          drag.overlay.style.opacity = fade.toFixed(3);
        });
      }
      e.preventDefault();
    });

    function endSheetDrag(e) {
      if (!drag || (e && e.pointerId !== drag.pointerId)) return;
      const st = drag;
      drag = null;
      if (st.pendingRaf) {
        cancelAnimationFrame(st.pendingRaf);
        st.pendingRaf = null;
      }
      if (!st.active) return;

      try { st.panel.releasePointerCapture(st.pointerId); } catch (err) {}
      st.panel.classList.remove('is-dragging');
      st.overlay.classList.remove('is-dragging');

      const h = Math.max(200, st.panel.offsetHeight || 400);
      const shouldClose = st.dy >= Math.min(115, h * 0.28) || st.vy > 0.55;

      if (shouldClose) {
        st.panel.style.transition = 'transform 200ms cubic-bezier(0.32, 0.72, 0, 1)';
        st.overlay.style.transition = 'opacity 180ms ease';
        st.panel.style.transform = 'translate3d(0, 105%, 0)';
        st.overlay.style.opacity = '0';
        setTimeout(() => {
          close();
        }, 195);
      } else {
        st.panel.style.transition = 'transform 240ms cubic-bezier(0.22, 1.18, 0.36, 1)';
        st.overlay.style.transition = 'opacity 180ms ease';
        st.panel.style.transform = 'translate3d(0, 0, 0)';
        st.overlay.style.opacity = '';
        setTimeout(() => {
          if (st.panel) {
            st.panel.style.transition = '';
            st.panel.style.transform = '';
          }
          if (st.overlay) {
            st.overlay.style.transition = '';
          }
        }, 250);
      }
    }

    root.addEventListener('pointerup', endSheetDrag);
    root.addEventListener('pointercancel', endSheetDrag);
    void sheetDragCleanup;
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();
    bindSheetDrag();
  });

  Dongu.Modal = {
    openAdd: openAdd,
    openEdit: openEdit,
    openDayDetail: openDayDetail,
    close: close,
    isOpen: isOpen
  };
})(window);
