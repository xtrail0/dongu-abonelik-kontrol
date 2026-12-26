(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});

  const VIEW_TITLES = {
    overview: 'Özet',
    calendar: 'Takvim',
    subscriptions: 'Abonelikler',
    catalog: 'Katalog',
    analytics: 'Analiz'
  };

  const SUN_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<circle cx="12" cy="12" r="4"/>' +
    '<path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4L6 18M18 6l1.4-1.4"/>' +
    '</svg>';

  const MOON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/>' +
    '</svg>';

  const today = Dongu.Store.startOfToday();
  const ui = {
    view: 'overview',
    calYear: today.getFullYear(),
    calMonth: today.getMonth(),
    selectedDateStr: Dongu.Store.toDateStr(today),
    subSearch: '',
    subCategory: 'Tümü',
    subSort: 'next',
    catSearch: '',
    catFilter: 'Tümü',
    calListSort: 'date',
    syncAuthMode: 'signin'
  };

  function getTheme() {
    return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
  }

  function applyTheme(theme) {
    const valid = theme === 'dark' ? 'dark' : 'light';
    const root = document.documentElement;
    root.classList.add('theme-switching');
    root.setAttribute('data-theme', valid);
    try {
      global.localStorage.setItem(Dongu.Store.THEME_KEY, valid);
    } catch (e) {}

    const meta = document.getElementById('meta-theme-color');
    if (meta) {
      meta.setAttribute('content', valid === 'dark' ? '#0E0E0F' : '#F6F5F2');
    }

    document.querySelectorAll('[data-action="set-theme"]').forEach((btn) => {
      const active = btn.getAttribute('data-theme') === valid;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
    });

    const mobileBtn = document.getElementById('mobile-theme-btn');
    if (mobileBtn) {
      mobileBtn.innerHTML = valid === 'dark' ? SUN_SVG : MOON_SVG;
      mobileBtn.setAttribute('aria-label', valid === 'dark' ? 'Gündüz moduna geç' : 'Karanlık moduna geç');
    }

    const gateThemeBtn = document.getElementById('auth-gate-theme-btn');
    if (gateThemeBtn) {
      gateThemeBtn.innerHTML = valid === 'dark' ? SUN_SVG : MOON_SVG;
      gateThemeBtn.setAttribute('aria-label', valid === 'dark' ? 'Gündüz moduna geç' : 'Karanlık moduna geç');
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        root.classList.remove('theme-switching');
      });
    });
  }

  function toast(message) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    container.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 180ms ease';
      setTimeout(() => {
        if (el.parentNode) el.parentNode.removeChild(el);
      }, 200);
    }, 2600);
  }

  let pillGlideTimer = null;
  let lastPillView = null;
  let isNavScrubbing = false;

  function syncMobileNavPill(animate) {
    if (isNavScrubbing) return;
    const nav = document.getElementById('mobile-nav');
    const pill = document.getElementById('mobile-nav-pill');
    if (!nav || !pill) return;
    const activeBtn = nav.querySelector('.mobile-nav-item.active');
    if (!activeBtn) return;

    const targetLeft = activeBtn.offsetLeft;
    const targetWidth = activeBtn.offsetWidth;
    if (targetWidth <= 0) return;

    if (!animate) {
      const prevTransition = pill.style.transition;
      pill.style.transition = 'none';
      pill.style.width = targetWidth + 'px';
      pill.style.transform = 'translate3d(' + targetLeft + 'px, 0, 0)';
      pill.getBoundingClientRect();
      pill.style.transition = prevTransition || '';
      lastPillView = ui.view;
      return;
    }

    const changed = lastPillView !== null && lastPillView !== ui.view;
    lastPillView = ui.view;

    pill.style.width = targetWidth + 'px';
    pill.style.transform = 'translate3d(' + targetLeft + 'px, 0, 0)';

    if (changed) {
      pill.classList.add('is-gliding');
      if (pillGlideTimer) clearTimeout(pillGlideTimer);
      pillGlideTimer = setTimeout(() => {
        pill.classList.remove('is-gliding');
        pillGlideTimer = null;
      }, 170);

      activeBtn.classList.remove('pop');
      activeBtn.getBoundingClientRect();
      activeBtn.classList.add('pop');
    }
  }

  function bindLiquidNavScrub() {
    const nav = document.getElementById('mobile-nav');
    const pill = document.getElementById('mobile-nav-pill');
    if (!nav || !pill) return;
    const pillInner = pill.querySelector('.mobile-nav-pill-inner');

    let scrub = null;
    let scrubRaf = null;
    let currentX = 0;
    let targetX = 0;
    let currentStretch = 0;

    function clearScrubHover() {
      nav.querySelectorAll('.mobile-nav-item.is-scrub-hover').forEach((el) => {
        el.classList.remove('is-scrub-hover');
      });
    }

    function stopScrubLoop() {
      if (scrubRaf !== null) {
        cancelAnimationFrame(scrubRaf);
        scrubRaf = null;
      }
    }

    function stepScrub() {
      if (!scrub || !scrub.activeDrag) {
        scrubRaf = null;
        return;
      }
      const dx = targetX - currentX;
      currentX += dx * 0.34;
      const desiredStretch = Math.min(0.22, Math.abs(dx) * 0.011);
      currentStretch += (desiredStretch - currentStretch) * 0.28;

      pill.style.transform = 'translate3d(' + currentX.toFixed(1) + 'px, 0, 0)';
      if (pillInner) {
        const sx = 1.06 + currentStretch;
        const sy = 1.03 - currentStretch * 0.42;
        pillInner.style.transform = 'scaleX(' + sx.toFixed(3) + ') scaleY(' + sy.toFixed(3) + ')';
      }
      scrubRaf = requestAnimationFrame(stepScrub);
    }

    function getItemAtX(clientX) {
      const items = nav.querySelectorAll('.mobile-nav-item');
      for (let i = 0; i < items.length; i++) {
        const r = items[i].getBoundingClientRect();
        if (clientX >= r.left && clientX <= r.right) return items[i];
      }
      if (!items.length) return null;
      const firstR = items[0].getBoundingClientRect();
      return clientX < firstR.left ? items[0] : items[items.length - 1];
    }

    nav.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button !== 0 && e.pointerType === 'mouse') return;
      const btn = e.target.closest('.mobile-nav-item');
      if (!btn) return;
      scrub = {
        pointerId: e.pointerId,
        startX: e.clientX,
        activeDrag: false,
        lastView: ui.view
      };
    });

    nav.addEventListener('pointermove', (e) => {
      if (!scrub || e.pointerId !== scrub.pointerId) return;
      const navRect = nav.getBoundingClientRect();
      const firstItem = nav.querySelector('.mobile-nav-item');
      const itemW = firstItem ? firstItem.offsetWidth : 70;
      const minX = 5;
      const maxX = Math.max(minX, navRect.width - itemW - 5);
      const rawX = e.clientX - navRect.left - itemW / 2;
      const clampedX = Math.max(minX, Math.min(maxX, rawX));

      const dx = Math.abs(e.clientX - scrub.startX);
      if (!scrub.activeDrag && dx > 8) {
        scrub.activeDrag = true;
        isNavScrubbing = true;
        const activeBtn = nav.querySelector('.mobile-nav-item.active');
        currentX = activeBtn ? activeBtn.offsetLeft : clampedX;
        targetX = clampedX;
        currentStretch = 0;
        pill.style.width = itemW + 'px';
        pill.classList.add('is-scrubbing');
        try { nav.setPointerCapture(e.pointerId); } catch (err) {}
        stopScrubLoop();
        scrubRaf = requestAnimationFrame(stepScrub);
      }
      if (!scrub.activeDrag) return;

      targetX = clampedX;
      const hovered = getItemAtX(e.clientX);
      if (hovered) {
        clearScrubHover();
        hovered.classList.add('is-scrub-hover');
        const hv = hovered.getAttribute('data-view');
        if (hv && hv !== scrub.lastView) {
          scrub.lastView = hv;
          ui.view = hv;
          requestAnimationFrame(() => {
            if (!scrub || scrub.lastView !== hv) return;
            renderMain();
          });
        }
      }
      e.preventDefault();
    });

    function endScrub(e) {
      if (!scrub || (e && e.pointerId !== scrub.pointerId)) return;
      const wasDrag = scrub.activeDrag;
      const pid = scrub.pointerId;
      scrub = null;
      stopScrubLoop();
      clearScrubHover();
      if (pillInner) pillInner.style.transform = '';
      if (wasDrag) {
        isNavScrubbing = false;
        try { nav.releasePointerCapture(pid); } catch (err) {}
        pill.classList.remove('is-scrubbing');
        syncMobileNavPill(true);
      }
    }

    nav.addEventListener('pointerup', endScrub);
    nav.addEventListener('pointercancel', endScrub);
    global.addEventListener('resize', () => syncMobileNavPill(false));
  }

  function updateShellChrome(animatePill) {
    const metrics = Dongu.Store.getSummaryMetrics();
    const monthlyEl = document.getElementById('sidebar-monthly-total');
    const metaEl = document.getElementById('sidebar-active-meta');
    const countEl = document.getElementById('nav-sub-count');
    const catCountEl = document.getElementById('nav-cat-count');
    const mobileTitle = document.getElementById('mobile-page-title');

    if (monthlyEl) monthlyEl.textContent = Dongu.Store.formatTRY(metrics.monthlyNormalized);
    if (metaEl) metaEl.textContent = metrics.activeCount + ' aktif abonelik';
    if (countEl) countEl.textContent = String(metrics.totalCount);
    if (catCountEl) catCountEl.textContent = String(Dongu.Catalog.SERVICES.length);
    if (mobileTitle) mobileTitle.textContent = VIEW_TITLES[ui.view] || 'Döngü';

    document.querySelectorAll('[data-action="navigate"]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-view') === ui.view);
    });
    syncMobileNavPill(Boolean(animatePill));
  }

  function animateHeroTotal(amountText, subtitle, dir) {
    const amtEl = document.getElementById('cal-hero-amount');
    const subEl = document.getElementById('cal-hero-sub');
    if (subEl) subEl.textContent = subtitle;
    if (!amtEl) return;

    const outAnim = dir >= 0 ? 'calOdometerOutUp' : 'calOdometerOutDown';
    const inAnim = dir >= 0 ? 'calOdometerInUp' : 'calOdometerInDown';

    amtEl.style.animation = outAnim + ' 160ms cubic-bezier(0.4, 0, 1, 1) forwards';
    setTimeout(() => {
      amtEl.textContent = amountText;
      amtEl.style.animation = inAnim + ' 260ms cubic-bezier(0.22, 1, 0.36, 1) forwards';
    }, 150);
  }

  let pendingRenderAfterModal = false;
  let catalogScrollLastY = 0;
  let catalogScrollAcc = 0;

  function refreshCalendarInPlace() {
    if (ui.view !== 'calendar') return;
    const sheetEl = document.getElementById('cal-sheet-current');
    if (sheetEl && Dongu.Views.renderCalendarSheet) {
      sheetEl.innerHTML = Dongu.Views.renderCalendarSheet(ui.calYear, ui.calMonth, ui.selectedDateStr);
    }
    if (Dongu.Views.getCalendarHeroData) {
      const hero = Dongu.Views.getCalendarHeroData(ui.calYear, ui.calMonth);
      const amtEl = document.getElementById('cal-hero-amount');
      const subEl = document.getElementById('cal-hero-sub');
      if (amtEl) amtEl.textContent = hero.amountText;
      if (subEl) subEl.textContent = hero.subtitle;
    }
    const listEl = document.getElementById('cal-month-list');
    if (listEl && Dongu.Views.renderMonthSubscriptionsList) {
      listEl.innerHTML = Dongu.Views.renderMonthSubscriptionsList(ui.calYear, ui.calMonth, ui.calListSort);
    }
    updateShellChrome(false);
  }

  function syncCalendarToDate(dateStr) {
    const dt = Dongu.Store.parseDateStr(dateStr);
    if (!dt) return;
    ui.selectedDateStr = dateStr;
    if (ui.view === 'calendar') {
      ui.calYear = dt.getFullYear();
      ui.calMonth = dt.getMonth();
      refreshCalendarInPlace();
    }
  }

  function onModalClosed() {
    if (!pendingRenderAfterModal) return;
    pendingRenderAfterModal = false;
    if (ui.view === 'calendar') {
      refreshCalendarInPlace();
    } else {
      renderMain();
    }
  }

  function bindCatalogStickyHeader() {
    global.addEventListener('scroll', () => {
      if (ui.view !== 'catalog') return;
      const bar = document.getElementById('catalog-sticky-bar');
      if (!bar) return;
      const y = global.scrollY || document.documentElement.scrollTop || 0;
      const dy = y - catalogScrollLastY;
      catalogScrollLastY = y;

      const searchFocused = document.activeElement && document.activeElement.id === 'cat-search-input';
      if (y <= 28 || searchFocused) {
        catalogScrollAcc = 0;
        bar.classList.remove('is-hidden');
        return;
      }

      if ((dy > 0 && catalogScrollAcc < 0) || (dy < 0 && catalogScrollAcc > 0)) {
        catalogScrollAcc = 0;
      }
      catalogScrollAcc += dy;

      if (catalogScrollAcc > 18 && y > 72) {
        bar.classList.add('is-hidden');
      } else if (catalogScrollAcc < -12) {
        bar.classList.remove('is-hidden');
      }
    }, { passive: true });
  }

  function renderMain(preserveFocusId) {
    const main = document.getElementById('app-main');
    if (!main) return;
    const renderer = Dongu.Views[ui.view] || Dongu.Views.overview;
    let cursorPos = null;

    if (preserveFocusId) {
      const active = document.getElementById(preserveFocusId);
      if (active && typeof active.selectionStart === 'number') {
        cursorPos = active.selectionStart;
      }
    }

    main.innerHTML = renderer(ui);
    updateShellChrome(lastPillView !== ui.view);
    catalogScrollLastY = global.scrollY || document.documentElement.scrollTop || 0;
    catalogScrollAcc = 0;

    if (ui.view === 'calendar' && Dongu.CalendarPeel) {
      const stage = document.getElementById('cal-stage');
      if (stage) {
        Dongu.CalendarPeel.attach(stage, {
          renderTargetSheet: function (dir, targetOverride) {
            const target = targetOverride || getOffsetMonth(ui.calYear, ui.calMonth, dir);
            return Dongu.Views.renderCalendarSheet(target.year, target.month, ui.selectedDateStr);
          },
          onCommit: function (dir, sheetEl, targetOverride) {
            const target = targetOverride || getOffsetMonth(ui.calYear, ui.calMonth, dir);
            ui.calYear = target.year;
            ui.calMonth = target.month;
            if (sheetEl) {
              sheetEl.innerHTML = Dongu.Views.renderCalendarSheet(ui.calYear, ui.calMonth, ui.selectedDateStr);
            }
            if (Dongu.Views.getCalendarHeroData) {
              const hero = Dongu.Views.getCalendarHeroData(ui.calYear, ui.calMonth);
              animateHeroTotal(hero.amountText, hero.subtitle, dir);
            }
            const listEl = document.getElementById('cal-month-list');
            if (listEl && Dongu.Views.renderMonthSubscriptionsList) {
              listEl.innerHTML = Dongu.Views.renderMonthSubscriptionsList(ui.calYear, ui.calMonth, ui.calListSort);
            }
            if (!sheetEl) renderMain();
          }
        });
      }
    }

    if (preserveFocusId) {
      const next = document.getElementById(preserveFocusId);
      if (next) {
        next.focus();
        if (cursorPos !== null && typeof next.setSelectionRange === 'function') {
          try { next.setSelectionRange(cursorPos, cursorPos); } catch (e) {}
        }
      }
    }
  }

  function navigate(view) {
    if (!Dongu.Views[view]) return;
    ui.view = view;
    renderMain();
    window.scrollTo({ top: 0, behavior: 'auto' });
    catalogScrollLastY = 0;
    catalogScrollAcc = 0;
  }

  function getOffsetMonth(year, month, delta) {
    let m = month + delta;
    let y = year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    return { year: y, month: m };
  }

  const RATES_CHECK_KEY = 'dongu_rates_last_check_v1';
  const RATES_AUTO_INTERVAL_MS = 24 * 60 * 60 * 1000;
  let ratesFetching = false;

  function getLastRatesCheckTs() {
    let saved = 0;
    try {
      saved = Number(global.localStorage.getItem(RATES_CHECK_KEY)) || 0;
    } catch (e) {}
    const fromSettings = Number(Dongu.Store.getSettings().ratesUpdatedAt) || 0;
    return Math.max(saved, fromSettings);
  }

  function saveLastRatesCheckTs(ts) {
    try {
      global.localStorage.setItem(RATES_CHECK_KEY, String(ts));
    } catch (e) {}
  }

  async function fetchRatesFrom(url) {
    let ctrl = null;
    let timer = null;
    try {
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController();
        timer = setTimeout(() => ctrl.abort(), 8000);
      }
      const res = await global.fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
      if (timer) clearTimeout(timer);
      if (!res.ok) return null;
      const data = await res.json();
      if (!data || !data.rates) return null;
      const rUsd = Number(data.rates.USD);
      const rEur = Number(data.rates.EUR);
      if (!(rUsd > 0 && rEur > 0)) return null;
      const usd = Math.round((1 / rUsd) * 100) / 100;
      const eur = Math.round((1 / rEur) * 100) / 100;
      if (!(usd > 1 && usd < 5000 && eur > 1 && eur < 5000)) return null;
      return { USD: usd, EUR: eur };
    } catch (e) {
      if (timer) clearTimeout(timer);
      return null;
    }
  }

  async function refreshExchangeRates(opts) {
    const silent = Boolean(opts && opts.silent);
    if (ratesFetching) return;
    ratesFetching = true;
    const btn = !silent ? document.getElementById('btn-refresh-rates') : null;
    const prevHtml = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.classList.add('btn-spin');
      const span = btn.querySelector('span');
      if (span) span.textContent = 'Kontrol ediliyor...';
    }

    let next = await fetchRatesFrom('https://api.frankfurter.dev/v1/latest?base=TRY&symbols=USD,EUR');
    if (!next) {
      next = await fetchRatesFrom('https://open.er-api.com/v6/latest/TRY');
    }

    ratesFetching = false;
    if (!next) {
      if (btn) {
        btn.disabled = false;
        btn.classList.remove('btn-spin');
        btn.innerHTML = prevHtml;
      }
      if (!silent) toast('Kurlar alınamadı. İnternet bağlantınızı kontrol edin.');
      return;
    }

    const now = Date.now();
    saveLastRatesCheckTs(now);
    const settings = Dongu.Store.getSettings();
    const cur = settings.rates;
    const changed = Math.abs(cur.USD - next.USD) >= 0.01 || Math.abs(cur.EUR - next.EUR) >= 0.01;
    if (!silent || changed || !(settings.ratesUpdatedAt > 0)) {
      Dongu.Store.updateSettings({
        rates: { TRY: 1, USD: next.USD, EUR: next.EUR },
        ratesUpdatedAt: now
      });
    }
    if (!silent) {
      const usdTxt = next.USD.toFixed(2).replace('.', ',');
      const eurTxt = next.EUR.toFixed(2).replace('.', ',');
      toast(
        changed
          ? 'Kurlar güncellendi: 1 USD = ₺' + usdTxt + ' · 1 EUR = ₺' + eurTxt
          : 'Kurlar zaten güncel (1 USD = ₺' + usdTxt + ' · 1 EUR = ₺' + eurTxt + ').'
      );
    }
  }

  function maybeAutoRefreshRates() {
    if (global.navigator && global.navigator.onLine === false) return;
    if (Date.now() - getLastRatesCheckTs() < RATES_AUTO_INTERVAL_MS) return;
    refreshExchangeRates({ silent: true });
  }

  function syncUpdateButtons(st) {
    const show = Boolean(st && st.hasUpdate);
    const sideBtn = document.getElementById('sidebar-update-btn');
    const sideVer = document.getElementById('sidebar-update-ver');
    if (sideBtn) {
      sideBtn.hidden = !show;
      if (sideVer && st.latestVersion) sideVer.textContent = 'v' + st.latestVersion;
    }
    const topBtn = document.getElementById('mobile-update-btn');
    if (topBtn) {
      topBtn.hidden = !show;
      if (show && st.latestVersion) {
        topBtn.setAttribute('aria-label', 'v' + st.latestVersion + ' güncellemesi hazır');
      }
    }
  }

  function renderAuthGate() {
    const root = document.getElementById('auth-gate-root');
    if (!root || !Dongu.Views.authGate) return;
    if (Dongu.Sync && !Dongu.Sync.hasCompletedOnboarding()) {
      root.innerHTML = Dongu.Views.authGate(ui);
      root.setAttribute('aria-hidden', 'false');
      const gateThemeBtn = document.getElementById('auth-gate-theme-btn');
      if (gateThemeBtn) {
        const isDark = getTheme() === 'dark';
        gateThemeBtn.innerHTML = isDark ? SUN_SVG : MOON_SVG;
      }
    } else {
      root.innerHTML = '';
      root.setAttribute('aria-hidden', 'true');
    }
  }

  function dismissAuthGate() {
    const root = document.getElementById('auth-gate-root');
    const gate = document.getElementById('auth-gate');
    if (!root || !gate) {
      if (root) {
        root.innerHTML = '';
        root.setAttribute('aria-hidden', 'true');
      }
      return;
    }
    gate.classList.add('is-leaving');
    setTimeout(() => {
      root.innerHTML = '';
      root.setAttribute('aria-hidden', 'true');
      syncMobileNavPill(false);
    }, 210);
  }

  function isAuthGateOpen() {
    const root = document.getElementById('auth-gate-root');
    return Boolean(root && root.getAttribute('aria-hidden') === 'false' && root.innerHTML);
  }

  function bindEvents() {
    // Global click delegation
    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const action = el.getAttribute('data-action');

      if (action === 'navigate') {
        navigate(el.getAttribute('data-view'));
      } else if (action === 'set-theme') {
        applyTheme(el.getAttribute('data-theme'));
      } else if (action === 'toggle-theme') {
        applyTheme(getTheme() === 'dark' ? 'light' : 'dark');
      } else if (action === 'open-add-modal') {
        const preDate = el.getAttribute('data-date') || Dongu.Store.toDateStr(Dongu.Store.startOfToday());
        Dongu.Modal.openAdd({ billingDate: preDate }, (kind, sub) => {
          if (sub && ui.view === 'calendar') {
            ui.selectedDateStr = sub.billingDate;
            const dt = Dongu.Store.parseDateStr(sub.billingDate);
            if (dt) {
              ui.calYear = dt.getFullYear();
              ui.calMonth = dt.getMonth();
            }
          }
          renderMain();
        });
      } else if (action === 'add-from-catalog') {
        const sid = el.getAttribute('data-service-id');
        const pidx = Number(el.getAttribute('data-plan-index'));
        const service = Dongu.Catalog.getServiceById(sid);
        if (service && service.plans && service.plans[pidx]) {
          const plan = service.plans[pidx];
          Dongu.Modal.openAdd({
            brandId: service.id,
            name: service.name,
            plan: plan.name,
            price: plan.price,
            currency: plan.currency || 'TRY',
            cycle: plan.cycle,
            category: service.category,
            billingDate: Dongu.Store.toDateStr(Dongu.Store.startOfToday())
          });
        }
      } else if (action === 'edit-sub') {
        Dongu.Modal.openEdit(el.getAttribute('data-id'));
      } else if (action === 'toggle-sub') {
        const updated = Dongu.Store.toggleStatus(el.getAttribute('data-id'));
        if (updated) {
          toast(updated.name + (updated.status === 'active' ? ' aktif edildi.' : ' duraklatıldı.'));
        }
      } else if (action === 'delete-sub') {
        const id = el.getAttribute('data-id');
        const sub = Dongu.Store.getSubscriptionById(id);
        if (!sub) return;
        if (global.confirm('"' + sub.name + '" aboneliğini silmek istediğinize emin misiniz?')) {
          Dongu.Store.deleteSubscription(id);
          toast(sub.name + ' silindi.');
        }
      } else if (action === 'clear-demo') {
        Dongu.Store.clearDemoSubscriptions();
        toast('Örnek abonelikler temizlendi.');
      } else if (action === 'dismiss-demo') {
        Dongu.Store.dismissDemoBanner();
      } else if (action === 'cal-prev') {
        if (!Dongu.CalendarPeel || !Dongu.CalendarPeel.turn(-1)) {
          const target = getOffsetMonth(ui.calYear, ui.calMonth, -1);
          ui.calYear = target.year; ui.calMonth = target.month;
          renderMain();
        }
      } else if (action === 'cal-next') {
        if (!Dongu.CalendarPeel || !Dongu.CalendarPeel.turn(1)) {
          const target = getOffsetMonth(ui.calYear, ui.calMonth, 1);
          ui.calYear = target.year; ui.calMonth = target.month;
          renderMain();
        }
      } else if (action === 'toggle-cal-sort') {
        ui.calListSort = ui.calListSort === 'amount' ? 'date' : 'amount';
        const listEl = document.getElementById('cal-month-list');
        if (listEl && Dongu.Views.renderMonthSubscriptionsList) {
          listEl.innerHTML = Dongu.Views.renderMonthSubscriptionsList(ui.calYear, ui.calMonth, ui.calListSort);
        }
      } else if (action === 'open-day-detail') {
        const ds = el.getAttribute('data-date');
        if (ds) {
          ui.selectedDateStr = ds;
          Dongu.Modal.openDayDetail(ds);
        }
      } else if (action === 'cal-today') {
        const now = Dongu.Store.startOfToday();
        const ny = now.getFullYear();
        const nm = now.getMonth();
        const curKey = ui.calYear * 12 + ui.calMonth;
        const nowKey = ny * 12 + nm;
        ui.selectedDateStr = Dongu.Store.toDateStr(now);
        if (curKey === nowKey) return;
        const dir = nowKey > curKey ? 1 : -1;
        if (!Dongu.CalendarPeel || !Dongu.CalendarPeel.turnTo(ny, nm, dir)) {
          ui.calYear = ny;
          ui.calMonth = nm;
          refreshCalendarInPlace();
        }
      } else if (action === 'select-cal-date') {
        if (Dongu.CalendarPeel && Dongu.CalendarPeel.shouldSuppressClick()) return;
        const ds = el.getAttribute('data-date');
        if (ds) {
          ui.selectedDateStr = ds;
          const dt = Dongu.Store.parseDateStr(ds);
          if (dt && (dt.getFullYear() !== ui.calYear || dt.getMonth() !== ui.calMonth)) {
            ui.calYear = dt.getFullYear();
            ui.calMonth = dt.getMonth();
            refreshCalendarInPlace();
          }
          Dongu.Modal.openDayDetail(ds);
        }
      } else if (action === 'jump-calendar-date') {
        const ds = el.getAttribute('data-date');
        if (ds) {
          const dt = Dongu.Store.parseDateStr(ds);
          if (dt) {
            ui.calYear = dt.getFullYear();
            ui.calMonth = dt.getMonth();
            ui.selectedDateStr = ds;
          }
        }
        navigate('calendar');
      } else if (action === 'jump-month') {
        const y = Number(el.getAttribute('data-year'));
        const m = Number(el.getAttribute('data-month'));
        if (Number.isFinite(y) && Number.isFinite(m)) {
          ui.calYear = y;
          ui.calMonth = m;
          ui.selectedDateStr = Dongu.Store.toDateStr(new Date(y, m, 1));
          navigate('calendar');
        }
      } else if (action === 'filter-sub-cat') {
        ui.subCategory = el.getAttribute('data-cat') || 'Tümü';
        renderMain();
      } else if (action === 'filter-cat-cat') {
        ui.catFilter = el.getAttribute('data-cat') || 'Tümü';
        renderMain();
      } else if (action === 'open-update-modal') {
        if (Dongu.Updater) Dongu.Updater.openModal();
      } else if (action === 'check-update') {
        if (Dongu.Updater) Dongu.Updater.checkForUpdates({ manual: true });
      } else if (action === 'refresh-rates') {
        refreshExchangeRates({ silent: false });
      } else if (action === 'reset-data') {
        if (global.confirm('Tüm kayıtlı abonelikler silinsin mi? Bu işlem geri alınamaz.')) {
          Dongu.Store.resetAllData(false);
          toast('Tüm veriler sıfırlandı.');
        }
      } else if (action === 'test-notification') {
        if (Dongu.Notifications) {
          Dongu.Notifications.sendTest();
        }
      } else if (action === 'set-sync-mode') {
        ui.syncAuthMode = el.getAttribute('data-mode') === 'signup' ? 'signup' : 'signin';
        if (Dongu.Sync) Dongu.Sync.cancelPendingVerification();
        if (isAuthGateOpen()) renderAuthGate();
        else renderMain();
      } else if (action === 'continue-as-guest') {
        if (Dongu.Sync) Dongu.Sync.markOnboardingDone('guest');
        dismissAuthGate();
        toast('Misafir olarak devam ediliyor.');
      } else if (action === 'resend-otp') {
        if (Dongu.Sync) {
          Dongu.Sync.resendSignUpCode().then((res) => {
            if (res && res.ok) toast('Yeni doğrulama kodu gönderildi.');
          });
        }
      } else if (action === 'cancel-otp') {
        if (Dongu.Sync) Dongu.Sync.cancelPendingVerification();
        if (isAuthGateOpen()) renderAuthGate();
        else renderMain();
      } else if (action === 'sync-now') {
        if (Dongu.Sync) Dongu.Sync.syncNow({ silent: false });
      } else if (action === 'sync-signout') {
        if (Dongu.Sync) {
          Dongu.Sync.signOut().then(() => {
            toast('Hesaptan çıkış yapıldı. Yerel verileriniz korundu.');
          });
        }
      }
    });

    // Live inputs
    document.addEventListener('input', (e) => {
      if (e.target.id === 'sub-search-input') {
        ui.subSearch = e.target.value;
        renderMain('sub-search-input');
      } else if (e.target.id === 'cat-search-input') {
        ui.catSearch = e.target.value;
        renderMain('cat-search-input');
      }
    });

    document.addEventListener('change', (e) => {
      if (e.target.id === 'sub-sort-select') {
        ui.subSort = e.target.value;
        renderMain();
      } else if (e.target.matches('[data-action="toggle-paused-cal"]')) {
        Dongu.Store.updateSettings({ showPausedInCalendar: Boolean(e.target.checked) });
      } else if (e.target.id === 'setting-notif-enabled') {
        if (Dongu.Notifications) {
          Dongu.Notifications.setEnabled(Boolean(e.target.checked));
        }
      } else if (e.target.id === 'setting-notif-days') {
        const d = Number(e.target.value);
        Dongu.Store.updateSettings({ notifications: { daysBefore: d === 1 || d === 3 ? d : 0 } });
        toast('Bildirim zamanı güncellendi.');
      } else if (e.target.id === 'setting-notif-time') {
        const parts = String(e.target.value || '09:00').split(':');
        const h = Number(parts[0]);
        const m = Number(parts[1]);
        Dongu.Store.updateSettings({
          notifications: {
            hour: Number.isFinite(h) && h >= 0 && h <= 23 ? h : 9,
            minute: Number.isFinite(m) && m >= 0 && m <= 59 ? m : 0
          }
        });
        toast('Bildirim zamanı güncellendi.');
      }
    });

    // Forms submit
    document.addEventListener('submit', (e) => {
      if (e.target.id === 'sync-otp-form') {
        e.preventDefault();
        if (!Dongu.Sync) return;
        const otpEl = document.getElementById('sync-otp-input');
        const code = otpEl ? otpEl.value : '';
        const pendingEmail = Dongu.Sync.getStatus().pendingEmail;
        Dongu.Sync.verifySignUpCode(pendingEmail, code).then((res) => {
          if (res && res.ok) {
            dismissAuthGate();
            toast('Hesap doğrulandı ve eşitlendi.');
            renderMain();
          }
        });
        return;
      }
      if (e.target.id === 'sync-auth-form') {
        e.preventDefault();
        if (!Dongu.Sync) return;
        const emailEl = document.getElementById('sync-email');
        const passEl = document.getElementById('sync-password');
        const email = emailEl ? emailEl.value : '';
        const pass = passEl ? passEl.value : '';
        const mode = e.target.getAttribute('data-mode') === 'signup' ? 'signup' : 'signin';
        const op = mode === 'signup' ? Dongu.Sync.signUp(email, pass) : Dongu.Sync.signIn(email, pass);
        op.then((res) => {
          if (res && res.ok) {
            if (res.needsConfirmation) {
              toast('Doğrulama kodu e-postanıza gönderildi.');
              if (isAuthGateOpen()) renderAuthGate();
              else renderMain();
              const otpInput = document.getElementById('sync-otp-input');
              if (otpInput) otpInput.focus();
            } else {
              dismissAuthGate();
              toast(mode === 'signup' ? 'Hesap oluşturuldu ve eşitlendi.' : 'Giriş yapıldı ve eşitlendi.');
              renderMain();
            }
          }
        });
        return;
      }
      if (e.target.id !== 'settings-form') return;
      e.preventDefault();
      const budgetVal = Number(document.getElementById('setting-budget').value);
      const usdVal = Number(document.getElementById('setting-usd').value);
      const eurVal = Number(document.getElementById('setting-eur').value);

      Dongu.Store.updateSettings({
        monthlyBudget: Number.isFinite(budgetVal) && budgetVal >= 0 ? budgetVal : 0,
        rates: {
          TRY: 1,
          USD: Number.isFinite(usdVal) && usdVal > 0 ? usdVal : 51.47,
          EUR: Number.isFinite(eurVal) && eurVal > 0 ? eurVal : 55.15
        }
      });
      toast('Bütçe ve kur ayarları kaydedildi.');
    });

    // Keyboard shortcuts (PC ergonomics)
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && Dongu.Updater && Dongu.Updater.isModalOpen()) {
        Dongu.Updater.closeModal();
        return;
      }
      if (e.key === 'Escape' && Dongu.Modal && Dongu.Modal.isOpen()) {
        Dongu.Modal.close();
        return;
      }
      if (Dongu.Modal && Dongu.Modal.isOpen()) return;
      const tag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || (e.target && e.target.isContentEditable)) return;

      if ((e.key === 'n' || e.key === 'N') && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        Dongu.Modal.openAdd({ billingDate: ui.selectedDateStr || Dongu.Store.toDateStr(Dongu.Store.startOfToday()) });
      }
    });
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const proto = global.location.protocol;
    if (proto !== 'http:' && proto !== 'https:') return;

    const host = global.location.hostname;
    const isLocal = host === 'localhost' || host === '127.0.0.1' || host === '[::1]';

    if (isLocal) {
      // Unregister stale local service workers & purge old caches so baslat.bat always serves fresh code
      const hadController = Boolean(navigator.serviceWorker.controller);
      Promise.all([
        navigator.serviceWorker.getRegistrations().then((regs) =>
          Promise.all(regs.map((r) => r.unregister()))
        ),
        global.caches
          ? global.caches.keys().then((keys) =>
              Promise.all(keys.filter((k) => k.indexOf('dongu') === 0).map((k) => global.caches.delete(k)))
            )
          : Promise.resolve()
      ]).then(() => {
        if (hadController) {
          try {
            if (!sessionStorage.getItem('dongu_sw_cleared')) {
              sessionStorage.setItem('dongu_sw_cleared', '1');
              global.location.reload();
            }
          } catch (e) {}
        }
      }).catch(() => {});
      return;
    }

    global.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  function init() {
    applyTheme(getTheme());
    bindEvents();
    bindLiquidNavScrub();
    bindCatalogStickyHeader();
    Dongu.Store.subscribe((state, meta) => {
      if (Dongu.Notifications) Dongu.Notifications.sync();
      if (Dongu.Sync && (!meta || !meta.fromSync)) Dongu.Sync.schedulePush();
      if (Dongu.Modal.isOpen()) {
        pendingRenderAfterModal = true;
        if (ui.view === 'calendar') refreshCalendarInPlace();
        else updateShellChrome();
      } else if (ui.view === 'calendar') {
        refreshCalendarInPlace();
      } else {
        renderMain();
      }
    });
    if (Dongu.Sync) {
      Dongu.Sync.onStatusChange(() => {
        const activeId = document.activeElement ? document.activeElement.id : '';
        const typingAuth = activeId === 'sync-email' || activeId === 'sync-password' || activeId === 'sync-otp-input';
        if (isAuthGateOpen()) {
          if (Dongu.Sync.hasCompletedOnboarding()) {
            dismissAuthGate();
          } else if (!typingAuth) {
            renderAuthGate();
          }
          return;
        }
        if (ui.view !== 'analytics' || Dongu.Modal.isOpen() || typingAuth) return;
        renderMain();
      });
    }
    if (Dongu.Sync) Dongu.Sync.init();
    if (Dongu.Updater) {
      Dongu.Updater.onChange((st) => {
        syncUpdateButtons(st);
        if (ui.view === 'analytics' && !Dongu.Modal.isOpen() && !isAuthGateOpen()) {
          const activeId = document.activeElement ? document.activeElement.id : '';
          if (activeId !== 'setting-budget' && activeId !== 'setting-usd' && activeId !== 'setting-eur') {
            renderMain();
          }
        }
      });
      Dongu.Updater.init();
    }
    renderMain();
    renderAuthGate();
    if (Dongu.Notifications) Dongu.Notifications.init();
    setTimeout(maybeAutoRefreshRates, 2200);
    setInterval(maybeAutoRefreshRates, 60 * 60 * 1000);
    requestAnimationFrame(() => syncMobileNavPill(false));
    registerServiceWorker();
  }

  Dongu.App = {
    init: init,
    navigate: navigate,
    refresh: renderMain,
    refreshCalendarInPlace: refreshCalendarInPlace,
    syncCalendarToDate: syncCalendarToDate,
    onModalClosed: onModalClosed,
    toast: toast,
    setTheme: applyTheme
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
