(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});
  const esc = function (s) {
    return Dongu.escapeHTML ? Dongu.escapeHTML(s) : String(s == null ? '' : s);
  };

  /* ---------- Shared Inline Icons (1.75px stroke) ---------- */
  const ICONS = {
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
    chevLeft: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>',
    chevRight: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>',
    search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><line x1="20" y1="20" x2="16.2" y2="16.2"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="7 5 19 12 7 19 7 5"/></svg>',
    trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="17" rx="2"/><line x1="8" y1="2.5" x2="8" y2="6"/><line x1="16" y1="2.5" x2="16" y2="6"/><line x1="3" y1="9.5" x2="21" y2="9.5"/></svg>',
    download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>',
    upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>',
    copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>',
    bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
    cloud: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.5 19H7a4 4 0 0 1-.4-7.98A5.5 5.5 0 0 1 17.3 9.2 4.2 4.2 0 0 1 17.5 19z"/></svg>',
    refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>'
  };

  function getCountdownBadge(daysUntil) {
    const label = Dongu.Store.formatDaysUntil(daysUntil);
    if (daysUntil <= 1) return '<span class="badge badge-danger">' + esc(label) + '</span>';
    if (daysUntil <= 3) return '<span class="badge badge-warn">' + esc(label) + '</span>';
    return '<span class="badge badge-neutral">' + esc(label) + '</span>';
  }

  function buildCalendarCells(year, monthIndex) {
    const first = new Date(year, monthIndex, 1);
    // Monday = 0 ... Sunday = 6
    const startOffset = (first.getDay() + 6) % 7;
    const totalDays = Dongu.Store.daysInMonth(year, monthIndex);
    const prevMonth = monthIndex === 0 ? 11 : monthIndex - 1;
    const prevYear = monthIndex === 0 ? year - 1 : year;
    const prevDays = Dongu.Store.daysInMonth(prevYear, prevMonth);

    const cells = [];
    for (let i = startOffset - 1; i >= 0; i--) {
      const dt = new Date(prevYear, prevMonth, prevDays - i);
      cells.push({ date: dt, dateStr: Dongu.Store.toDateStr(dt), day: dt.getDate(), outside: true });
    }
    for (let d = 1; d <= totalDays; d++) {
      const dt = new Date(year, monthIndex, d);
      cells.push({ date: dt, dateStr: Dongu.Store.toDateStr(dt), day: d, outside: false });
    }
    const nextMonth = monthIndex === 11 ? 0 : monthIndex + 1;
    const nextYear = monthIndex === 11 ? year + 1 : year;
    let nextDay = 1;
    while (cells.length < 42) {
      const dt = new Date(nextYear, nextMonth, nextDay);
      cells.push({ date: dt, dateStr: Dongu.Store.toDateStr(dt), day: nextDay, outside: true });
      nextDay += 1;
    }
    return cells;
  }

  /* =========================================================
     1. OVERVIEW VIEW
     ========================================================= */
  function renderOverview() {
    const Store = Dongu.Store;
    const metrics = Store.getSummaryMetrics();
    const settings = Store.getSettings();
    const today = Store.startOfToday();
    const todayStr = Store.toDateStr(today);
    const calMap = Store.getMonthCashflowMap(today.getFullYear(), today.getMonth(), { includePaused: false });
    const categories = Store.getCategoryBreakdown();

    const budget = Number(settings.monthlyBudget) || 0;
    const budgetPct = budget > 0 ? Math.min(100, (metrics.monthlyNormalized / budget) * 100) : 0;
    const budgetClass = budget > 0 && metrics.monthlyNormalized > budget ? 'over' : (budgetPct >= 80 ? 'warn' : '');

    const demoBannerHTML = metrics.hasDemo && !settings.demoBannerDismissed
      ? '<div class="notice-banner">' +
        '<span>Başlangıç için 5 popüler örnek abonelik yüklendi. Düzenleyebilir veya tek tıkla temizleyebilirsiniz.</span>' +
        '<div class="notice-banner-actions">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="clear-demo">Örnekleri Temizle</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="dismiss-demo">Gizle</button>' +
        '</div>' +
        '</div>'
      : '';

    const budgetHTML = budget > 0
      ? '<div class="budget-bar-wrap">' +
        '<div class="budget-bar-head">' +
        '<span>Aylık bütçe kullanımı (' + esc(Store.formatTRY(budget, { compact: true })) + ')</span>' +
        '<strong class="tnum ' + (metrics.monthlyNormalized > budget ? 'text-danger' : '') + '">%' + Math.round((metrics.monthlyNormalized / budget) * 100) + '</strong>' +
        '</div>' +
        '<div class="budget-track"><div class="budget-fill ' + budgetClass + '" style="width:' + budgetPct.toFixed(1) + '%;"></div></div>' +
        '</div>'
      : '';

    const upcomingItems = metrics.upcoming.slice(0, 6);
    const upcomingHTML = upcomingItems.length
      ? '<div class="sub-list">' +
        upcomingItems.map((item) => {
          const s = item.sub;
          const origPrice = s.currency !== 'TRY'
            ? ' <span class="text-muted">(' + esc(Store.formatAmount(s.price, s.currency)) + ')</span>'
            : '';
          return (
            '<div class="sub-row">' +
            Dongu.Brands.renderBrandIcon(s.brandId, { size: 'md', name: s.name, customColor: s.customColor }) +
            '<div class="sub-row-info">' +
            '<div class="sub-row-title">' +
            '<span class="sub-row-name">' + esc(s.name) + '</span>' +
            getCountdownBadge(item.daysUntil) +
            '</div>' +
            '<div class="sub-row-meta">' +
            '<span>' + esc(Store.formatDateTR(item.nextDate, false)) + '</span>' +
            (s.plan ? '<span class="sub-row-dot">·</span><span>' + esc(s.plan) + '</span>' : '') +
            '</div>' +
            '</div>' +
            '<div class="sub-row-right">' +
            '<div class="sub-row-price">' + esc(Store.formatTRY(item.tryAmount)) + '</div>' +
            '<div class="sub-row-cycle">' + esc(Store.CYCLE_LABELS[s.cycle]) + origPrice + '</div>' +
            '</div>' +
            '</div>'
          );
        }).join('') +
        '</div>'
      : '<div class="empty-state">' +
        '<div class="empty-state-icon">' + ICONS.calendar + '</div>' +
        '<div class="empty-state-title">Aktif abonelik yok</div>' +
        '<div class="empty-state-desc">Katalogdan popüler servisleri seçebilir veya yeni bir abonelik ekleyebilirsiniz.</div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="navigate" data-view="catalog">Kataloğa Git</button>' +
        '</div>';

    // Mini Calendar for current month
    const cells = buildCalendarCells(today.getFullYear(), today.getMonth());
    const miniCalHTML =
      '<div class="mini-cal-grid">' +
      Store.WEEKDAYS_SHORT.map((w) => '<div class="mini-cal-weekday">' + w + '</div>').join('') +
      cells.map((c) => {
        const subs = calMap[c.dateStr] || [];
        const isToday = c.dateStr === todayStr;
        const cls = 'mini-cal-cell' +
          (c.outside ? ' is-outside' : '') +
          (isToday ? ' is-today' : '') +
          (subs.length ? ' has-subs' : '');
        const dots = subs.slice(0, 3).map((s) => {
          const color = Dongu.Brands.getBrandColor(s.brandId, s.customColor);
          return '<span class="mini-cal-dot" style="background:' + (isToday ? 'currentColor' : esc(color)) + ';"></span>';
        }).join('');
        return (
          '<button type="button" class="' + cls + '" data-action="jump-calendar-date" data-date="' + c.dateStr + '" aria-label="' + esc(Store.formatDateTR(c.date, true)) + '">' +
          '<span>' + c.day + '</span>' +
          '<span class="mini-cal-dots">' + dots + '</span>' +
          '</button>'
        );
      }).join('') +
      '</div>';

    const catHTML = categories.length
      ? '<div class="stack">' +
        '<div class="segmented-bar">' +
        categories.map((c) => '<div class="segmented-bar-piece" style="width:' + Math.max(c.share, 2).toFixed(1) + '%;background:' + esc(c.color) + ';" title="' + esc(c.category) + ': ' + esc(Store.formatTRY(c.amount)) + '"></div>').join('') +
        '</div>' +
        '<div>' +
        categories.slice(0, 5).map((c) => (
          '<div class="cat-row">' +
          '<span class="cat-dot" style="background:' + esc(c.color) + ';"></span>' +
          '<span style="flex:1;min-width:0;font-weight:500;">' + esc(c.category) + '</span>' +
          '<span class="text-muted tnum">%' + Math.round(c.share) + '</span>' +
          '<strong class="tnum" style="min-width:78px;text-align:right;">' + esc(Store.formatTRY(c.amount)) + '</strong>' +
          '</div>'
        )).join('') +
        '</div>' +
        '</div>'
      : '<p class="text-secondary" style="font-size:13px;">Kategori dağılımı görmek için aktif abonelik ekleyin.</p>';

    return (
      '<section class="stack-lg view-enter">' +
      '<div class="page-head">' +
      '<div class="page-head-row">' +
      '<div>' +
      '<h1 class="page-title">Özet</h1>' +
      '<p class="page-subtitle">' + esc(Store.formatMonthYear(today.getFullYear(), today.getMonth())) + ' dönemi abonelik özeti</p>' +
      '</div>' +
      '<button type="button" class="btn btn-primary desktop-only" data-action="open-add-modal">' + ICONS.plus + '<span>Abonelik Ekle</span></button>' +
      '</div>' +
      '</div>' +
      demoBannerHTML +
      '<div class="card hero-card">' +
      '<div class="hero-top">' +
      '<div>' +
      '<div class="hero-eyebrow">Aylık Normalize Harcama</div>' +
      '<div class="hero-amount">' + esc(Store.formatTRY(metrics.monthlyNormalized)) + '<span class="hero-amount-unit">/ay</span></div>' +
      '</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="navigate" data-view="calendar">' + ICONS.calendar + '<span>Takvimi Aç</span></button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="navigate" data-view="catalog">Katalog</button>' +
      '</div>' +
      '</div>' +
      budgetHTML +
      '<div class="hero-stats">' +
      '<div>' +
      '<div class="hero-stat-label">Bu Ay Toplam</div>' +
      '<div class="hero-stat-value">' + esc(Store.formatTRY(metrics.thisMonthActual)) + '</div>' +
      '</div>' +
      '<div>' +
      '<div class="hero-stat-label">Kalan Ödeme</div>' +
      '<div class="hero-stat-value">' + esc(Store.formatTRY(metrics.remainingTotal)) + '</div>' +
      '</div>' +
      '<div>' +
      '<div class="hero-stat-label">Yıllık Tahmin</div>' +
      '<div class="hero-stat-value">' + esc(Store.formatTRY(metrics.yearlyProjected, { compact: true })) + '</div>' +
      '</div>' +
      '<div>' +
      '<div class="hero-stat-label">Aktif / Duraklatılan</div>' +
      '<div class="hero-stat-value">' + metrics.activeCount + ' / ' + metrics.pausedCount + '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="overview-grid">' +
      '<div class="card">' +
      '<div class="card-head">' +
      '<h2 class="card-title">Yaklaşan Ödemeler</h2>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="navigate" data-view="subscriptions">Tümü</button>' +
      '</div>' +
      upcomingHTML +
      '</div>' +
      '<div class="stack">' +
      '<div class="card card-compact">' +
      '<div class="card-head">' +
      '<h2 class="card-title">' + esc(Store.MONTH_NAMES[today.getMonth()]) + ' Takvimi</h2>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="navigate" data-view="calendar">Genişlet</button>' +
      '</div>' +
      miniCalHTML +
      '</div>' +
      '<div class="card card-compact">' +
      '<div class="card-head">' +
      '<h2 class="card-title">Kategori Dağılımı</h2>' +
      '<button type="button" class="btn btn-ghost btn-sm" data-action="navigate" data-view="analytics">Analiz</button>' +
      '</div>' +
      catHTML +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>'
    );
  }

  /* =========================================================
     2. CALENDAR-ONLY VIEW (CORNER-GRAB PAGE PEEL)
     ========================================================= */
  /* =========================================================
     2. SPIRAL SUBSCRIPTION CALENDAR (@marten_maxxx style)
     ========================================================= */
  const WEEKDAYS_FULL = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];

  function renderSpiralSVG() {
    const count = 12;
    const vbW = 640;
    const vbH = 34;
    let rings = '';
    for (let i = 0; i < count; i++) {
      const cx = (i + 0.5) * (vbW / count);
      const rx = cx.toFixed(1);
      rings +=
        '<ellipse cx="' + rx + '" cy="24" rx="6.2" ry="3.8" fill="var(--bg)" stroke="var(--border-strong)" stroke-width="1"/>' +
        '<rect x="' + (cx - 3.0).toFixed(1) + '" y="4.5" width="7.2" height="22" rx="3.6" fill="#000000" fill-opacity="0.16"/>' +
        '<rect x="' + (cx - 3.8).toFixed(1) + '" y="1.5" width="7.6" height="23" rx="3.8" fill="url(#spiral-metal)" stroke="rgba(0,0,0,0.22)" stroke-width="0.65"/>' +
        '<line x1="' + (cx - 1.5).toFixed(1) + '" y1="4.8" x2="' + (cx - 1.5).toFixed(1) + '" y2="21.0" stroke="#FFFFFF" stroke-opacity="0.72" stroke-width="1.2" stroke-linecap="round"/>';
    }
    return (
      '<svg class="cal-spiral-bar" viewBox="0 0 ' + vbW + ' ' + vbH + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs>' +
      '<linearGradient id="spiral-metal" x1="0" y1="0" x2="1" y2="0">' +
      '<stop offset="0%" stop-color="#6E7278"/>' +
      '<stop offset="28%" stop-color="#F2F3F5"/>' +
      '<stop offset="56%" stop-color="#A6ABB3"/>' +
      '<stop offset="82%" stop-color="#E5E7EB"/>' +
      '<stop offset="100%" stop-color="#52565E"/>' +
      '</linearGradient>' +
      '</defs>' +
      rings +
      '</svg>'
    );
  }

  function getCalendarHeroData(year, month) {
    const Store = Dongu.Store;
    const today = Store.startOfToday();
    const curKey = today.getFullYear() * 12 + today.getMonth();
    const targetKey = year * 12 + month;

    if (targetKey === curKey) {
      const rem = Store.getSummaryMetrics().remainingTotal;
      return {
        amountText: Store.formatTRY(rem),
        subtitle: rem > 0 ? 'Bu ay kalan ödeme' : 'Bu ayki ödemeler tamamlandı'
      };
    }

    const total = Store.getMonthActualTotalTRY(year, month);
    const monName = Store.MONTH_NAMES[month];
    return {
      amountText: Store.formatTRY(total),
      subtitle: targetKey > curKey ? (monName + ' ayında ödenecek') : (monName + ' ayı toplamı')
    };
  }

  function renderCalendarSheet(year, month, selectedDateStr) {
    const Store = Dongu.Store;
    const settings = Store.getSettings();
    const today = Store.startOfToday();
    const todayStr = Store.toDateStr(today);
    const isCurrentMonth = year === today.getFullYear() && month === today.getMonth();

    const calMap = Store.getMonthCashflowMap(year, month, { includePaused: settings.showPausedInCalendar });
    const cells = buildCalendarCells(year, month);

    const gridHTML = cells.map((c) => {
      const subs = calMap[c.dateStr] || [];
      const isToday = c.dateStr === todayStr;
      const isPast = c.date < today;
      const isMulti = subs.length > 1;
      const cls = 'cal-cell' +
        (c.outside ? ' is-outside' : '') +
        (isToday ? ' is-today' : '') +
        (subs.length ? ' has-sub' : '') +
        (isMulti ? ' has-multi' : '');

      if (subs.length) {
        const paidCheck = isPast && subs.some((s) => s.status === 'active')
          ? '<span class="cal-paid-check" aria-hidden="true">✓</span>'
          : '';
        const namesLabel = subs.map((s) => s.name).join(', ');
        const fullLabel = Store.formatDateTR(c.date, true) + ' — ' + namesLabel;

        if (!isMulti) {
          const primary = subs[0];
          return (
            '<button type="button" class="' + cls + '" data-action="select-cal-date" data-date="' + c.dateStr + '" aria-label="' + esc(fullLabel) + '" title="' + esc(fullLabel) + '">' +
            '<span class="cal-icon-wrap">' +
            Dongu.Brands.renderBrandIcon(primary.brandId, {
              size: 'md',
              name: primary.name,
              customColor: primary.customColor,
              paused: primary.status === 'paused'
            }) +
            '<span class="cal-icon-badge">' + paidCheck + c.day + '</span>' +
            '</span>' +
            '</button>'
          );
        }

        const visibleSubs = subs.slice(0, 5);
        const overflowCount = subs.length - visibleSubs.length;
        const stackHTML = visibleSubs.map((sub, idx) => (
          '<span class="cal-stack-item cal-stack-i' + idx + '">' +
          Dongu.Brands.renderBrandIcon(sub.brandId, {
            size: 'sm',
            name: sub.name,
            customColor: sub.customColor,
            paused: sub.status === 'paused'
          }) +
          '</span>'
        )).join('');
        const moreBadge = overflowCount > 0
          ? '<span class="cal-icon-more">+' + overflowCount + '</span>'
          : '';

        return (
          '<button type="button" class="' + cls + '" data-action="select-cal-date" data-date="' + c.dateStr + '" aria-label="' + esc(fullLabel) + '" title="' + esc(fullLabel) + '">' +
          '<span class="cal-icon-wrap cal-icon-stack cal-stack-' + visibleSubs.length + '">' +
          stackHTML +
          moreBadge +
          '<span class="cal-icon-badge">' + paidCheck + c.day + '</span>' +
          '</span>' +
          '</button>'
        );
      }

      return (
        '<button type="button" class="' + cls + '" data-action="select-cal-date" data-date="' + c.dateStr + '" aria-label="' + esc(Store.formatDateTR(c.date, true)) + '">' +
        '<span class="cal-day-num">' + c.day + '</span>' +
        '</button>'
      );
    }).join('');

    return (
      '<div class="cal-toolbar">' +
      '<div class="cal-month-heading">' +
      '<h2 class="cal-month-title"><span class="cal-h-month">' + esc(Store.MONTH_NAMES[month]) + '</span> <span class="cal-h-year">' + year + '</span></h2>' +
      '</div>' +
      '<div class="cal-controls-right">' +
      (!isCurrentMonth ? '<button type="button" class="btn btn-secondary btn-sm" style="height:28px;padding:0 11px;font-size:12px;border-radius:999px;margin-right:4px;" data-action="cal-today">Bugün</button>' : '') +
      '<button type="button" class="cal-nav-btn" data-action="cal-prev" aria-label="Önceki ay" title="Önceki ay">' + ICONS.chevLeft + '</button>' +
      '<button type="button" class="cal-nav-btn" data-action="cal-next" aria-label="Sonraki ay" title="Sonraki ay">' + ICONS.chevRight + '</button>' +
      '</div>' +
      '</div>' +
      '<div class="cal-weekdays">' +
      Store.WEEKDAYS_SHORT.map((w) => '<div class="cal-weekday">' + w + '</div>').join('') +
      '</div>' +
      '<div class="cal-grid">' + gridHTML + '</div>'
    );
  }

  function renderMonthSubscriptionsList(year, month, sortMode) {
    const Store = Dongu.Store;
    const settings = Store.getSettings();
    const calMap = Store.getMonthCashflowMap(year, month, { includePaused: settings.showPausedInCalendar });
    const mode = sortMode === 'amount' ? 'amount' : 'date';
    const items = [];

    Object.keys(calMap).sort().forEach((dateStr) => {
      const dt = Store.parseDateStr(dateStr);
      if (!dt) return;
      calMap[dateStr].forEach((sub) => {
        items.push({ dateStr: dateStr, dt: dt, sub: sub, tryAmt: Store.toTRY(sub.price, sub.currency) });
      });
    });

    if (mode === 'amount') {
      items.sort((a, b) => b.tryAmt - a.tryAmt || a.dt - b.dt);
    }

    const sortLabel = mode === 'amount' ? 'Tutara göre' : 'Tarihe göre';
    const headHTML =
      '<div class="cal-month-list-head">' +
      '<span class="cal-month-list-title">' + esc(Store.MONTH_NAMES[month]) + ' Ödemeleri</span>' +
      '<button type="button" class="cal-sort-pill" data-action="toggle-cal-sort">' +
      '<span>' + sortLabel + '</span>' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"/></svg>' +
      '</button>' +
      '</div>';

    if (!items.length) {
      return (
        headHTML +
        '<div class="card empty-state" style="padding:24px 12px;">' +
        '<div class="empty-state-icon">' + ICONS.calendar + '</div>' +
        '<div class="empty-state-title">Bu ay ödeme yok</div>' +
        '<div class="empty-state-desc">Takvimden bir güne tıklayarak abonelik ekleyebilirsiniz.</div>' +
        '</div>'
      );
    }

    const rowsHTML = items.map((item) => {
      const s = item.sub;
      const paused = s.status === 'paused';
      const dateSub = WEEKDAYS_FULL[item.dt.getDay()] + ', ' + item.dt.getDate() + ' ' + Store.MONTH_SHORT[item.dt.getMonth()];
      return (
        '<button type="button" class="cal-month-row' + (paused ? ' paused' : '') + '" data-action="open-day-detail" data-date="' + item.dateStr + '">' +
        Dongu.Brands.renderBrandIcon(s.brandId, { size: 'md', name: s.name, customColor: s.customColor, paused: paused }) +
        '<div class="sub-row-info">' +
        '<div class="sub-row-title">' +
        '<span class="sub-row-name">' + esc(s.name) + '</span>' +
        (paused ? '<span class="badge badge-neutral">Duraklatıldı</span>' : '') +
        '</div>' +
        '<div class="sub-row-meta"><span>' + esc(dateSub) + '</span></div>' +
        '</div>' +
        '<div class="sub-row-right">' +
        '<div class="sub-row-price">' + esc(Store.formatTRY(item.tryAmt)) + '</div>' +
        (s.currency !== 'TRY' ? '<div class="sub-row-cycle">' + esc(Store.formatAmount(s.price, s.currency)) + '</div>' : '') +
        '</div>' +
        '</button>'
      );
    }).join('');

    return headHTML + rowsHTML;
  }

  function renderCalendar(ui) {
    const hero = getCalendarHeroData(ui.calYear, ui.calMonth);
    return (
      '<section class="cal-only-wrap view-enter">' +
      '<div class="cal-hero">' +
      '<div class="cal-hero-amount-slot">' +
      '<span class="cal-hero-amount" id="cal-hero-amount">' + esc(hero.amountText) + '</span>' +
      '</div>' +
      '<div class="cal-hero-sub" id="cal-hero-sub">' + esc(hero.subtitle) + '</div>' +
      '</div>' +
      '<div class="cal-stage-wrap">' +
      '<div class="cal-stage" id="cal-stage">' +
      '<div class="cal-sheet cal-sheet-under" id="cal-sheet-under" aria-hidden="true"></div>' +
      '<div class="cal-sheet" id="cal-sheet-current">' +
      renderCalendarSheet(ui.calYear, ui.calMonth, ui.selectedDateStr) +
      '</div>' +
      '<svg class="cal-peel-svg" id="cal-peel-svg" aria-hidden="true"></svg>' +
      renderSpiralSVG() +
      '<div class="cal-grab-strip" data-peel-grab="true" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="cal-stack-edge cal-stack-edge-1" aria-hidden="true"></div>' +
      '<div class="cal-stack-edge cal-stack-edge-2" aria-hidden="true"></div>' +
      '</div>' +
      '<div class="cal-month-list-panel" id="cal-month-list">' +
      renderMonthSubscriptionsList(ui.calYear, ui.calMonth, ui.calListSort) +
      '</div>' +
      '</section>'
    );
  }

  /* =========================================================
     3. SUBSCRIPTIONS LIST VIEW
     ========================================================= */
  function renderSubscriptions(ui) {
    const Store = Dongu.Store;
    const allSubs = Store.getSubscriptions();
    const today = Store.startOfToday();
    const q = (ui.subSearch || '').trim().toLocaleLowerCase('tr-TR');
    const cat = ui.subCategory || 'Tümü';
    const sort = ui.subSort || 'next';

    const filtered = allSubs.filter((s) => {
      if (cat !== 'Tümü' && s.category !== cat) return false;
      if (!q) return true;
      return (
        s.name.toLocaleLowerCase('tr-TR').includes(q) ||
        (s.plan || '').toLocaleLowerCase('tr-TR').includes(q) ||
        (s.category || '').toLocaleLowerCase('tr-TR').includes(q)
      );
    });

    const decorated = filtered.map((s) => {
      const nextDate = Store.getNextRenewalDate(s, today);
      return {
        sub: s,
        nextDate: nextDate,
        daysUntil: Store.diffDays(nextDate, today),
        monthlyTRY: Store.getMonthlyEquivalentTRY(s)
      };
    });

    decorated.sort((a, b) => {
      if (sort === 'price_desc') return b.monthlyTRY - a.monthlyTRY;
      if (sort === 'price_asc') return a.monthlyTRY - b.monthlyTRY;
      if (sort === 'name') return a.sub.name.localeCompare(b.sub.name, 'tr');
      return a.daysUntil - b.daysUntil;
    });

    const activeList = decorated.filter((x) => x.sub.status === 'active');
    const pausedList = decorated.filter((x) => x.sub.status === 'paused');

    function renderSubCard(item) {
      const s = item.sub;
      const paused = s.status === 'paused';
      const tryMonthly = item.monthlyTRY;
      const showMonthlyEq = s.cycle !== 'monthly';
      return (
        '<div class="sub-row sub-row-card' + (paused ? ' paused' : '') + '">' +
        Dongu.Brands.renderBrandIcon(s.brandId, { size: 'md', name: s.name, customColor: s.customColor, paused: paused }) +
        '<div class="sub-row-info">' +
        '<div class="sub-row-title">' +
        '<span class="sub-row-name">' + esc(s.name) + '</span>' +
        (paused ? '<span class="badge badge-neutral">Duraklatıldı</span>' : getCountdownBadge(item.daysUntil)) +
        '</div>' +
        '<div class="sub-row-meta">' +
        (s.plan ? '<span>' + esc(s.plan) + '</span><span class="sub-row-dot">·</span>' : '') +
        '<span>' + esc(s.category) + '</span>' +
        '<span class="sub-row-dot">·</span>' +
        '<span>Sonraki: ' + esc(Store.formatDateTR(item.nextDate, false)) + '</span>' +
        '</div>' +
        '</div>' +
        '<div class="sub-row-right">' +
        '<div class="sub-row-price">' + esc(Store.formatAmount(s.price, s.currency)) + '</div>' +
        '<div class="sub-row-cycle">' + esc(Store.CYCLE_LABELS[s.cycle]) + (showMonthlyEq ? ' · ~' + esc(Store.formatTRY(tryMonthly, { compact: true })) + '/ay' : '') + '</div>' +
        '</div>' +
        '<div class="sub-row-actions">' +
        '<button type="button" class="btn-icon" data-action="toggle-sub" data-id="' + esc(s.id) + '" title="' + (paused ? 'Devam Ettir' : 'Duraklat') + '" aria-label="' + (paused ? 'Devam Ettir' : 'Duraklat') + '">' + (paused ? ICONS.play : ICONS.pause) + '</button>' +
        '<button type="button" class="btn-icon" data-action="edit-sub" data-id="' + esc(s.id) + '" title="Düzenle" aria-label="Düzenle">' + ICONS.edit + '</button>' +
        '<button type="button" class="btn-icon text-danger" data-action="delete-sub" data-id="' + esc(s.id) + '" title="Sil" aria-label="Sil">' + ICONS.trash + '</button>' +
        '</div>' +
        '</div>'
      );
    }

    const filterCats = ['Tümü'].concat(Dongu.Catalog.CATEGORIES);
    const pillsHTML = filterCats.map((c) => (
      '<button type="button" class="pill' + (cat === c ? ' active' : '') + '" data-action="filter-sub-cat" data-cat="' + esc(c) + '">' + esc(c) + '</button>'
    )).join('');

    const contentHTML = (activeList.length || pausedList.length)
      ? (activeList.length ? '<div><h2 class="card-title" style="margin-bottom:10px;">Aktif (' + activeList.length + ')</h2>' + activeList.map(renderSubCard).join('') + '</div>' : '') +
        (pausedList.length ? '<div style="margin-top:8px;"><h2 class="card-title text-secondary" style="margin-bottom:10px;">Duraklatılan (' + pausedList.length + ')</h2>' + pausedList.map(renderSubCard).join('') + '</div>' : '')
      : '<div class="card empty-state">' +
        '<div class="empty-state-icon">' + ICONS.search + '</div>' +
        '<div class="empty-state-title">Sonuç bulunamadı</div>' +
        '<div class="empty-state-desc">Filtreleri temizleyin veya yeni bir abonelik ekleyin.</div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="open-add-modal">Abonelik Ekle</button>' +
        '</div>';

    return (
      '<section class="stack-lg view-enter">' +
      '<div class="page-head">' +
      '<div class="page-head-row">' +
      '<div>' +
      '<h1 class="page-title">Abonelikler</h1>' +
      '<p class="page-subtitle">' + allSubs.length + ' kayıtlı abonelik</p>' +
      '</div>' +
      '<button type="button" class="btn btn-primary desktop-only" data-action="open-add-modal">' + ICONS.plus + '<span>Abonelik Ekle</span></button>' +
      '</div>' +
      '</div>' +
      '<div class="filter-bar">' +
      '<div class="search-row">' +
      '<div class="search-input-wrap">' +
      ICONS.search +
      '<input type="search" id="sub-search-input" class="input" placeholder="Abonelik veya paket ara..." value="' + esc(ui.subSearch || '') + '">' +
      '</div>' +
      '<select id="sub-sort-select" class="select select-inline" aria-label="Sıralama">' +
      '<option value="next"' + (sort === 'next' ? ' selected' : '') + '>Yaklaşan Tarih</option>' +
      '<option value="price_desc"' + (sort === 'price_desc' ? ' selected' : '') + '>Tutar (Azalan)</option>' +
      '<option value="price_asc"' + (sort === 'price_asc' ? ' selected' : '') + '>Tutar (Artan)</option>' +
      '<option value="name"' + (sort === 'name' ? ' selected' : '') + '>Ada Göre (A-Z)</option>' +
      '</select>' +
      '</div>' +
      '<div class="pills-scroll">' + pillsHTML + '</div>' +
      '</div>' +
      contentHTML +
      '</section>'
    );
  }

  /* =========================================================
     4. CATALOG VIEW (24 RESEARCHED 2026 TURKEY SERVICES)
     ========================================================= */
  function renderCatalog(ui) {
    const Store = Dongu.Store;
    const services = Dongu.Catalog.SERVICES;
    const q = (ui.catSearch || '').trim().toLocaleLowerCase('tr-TR');
    const cat = ui.catFilter || 'Tümü';

    const filtered = services.filter((s) => {
      if (cat !== 'Tümü' && s.category !== cat) return false;
      if (!q) return true;
      return (
        s.name.toLocaleLowerCase('tr-TR').includes(q) ||
        s.category.toLocaleLowerCase('tr-TR').includes(q) ||
        s.plans.some((p) => p.name.toLocaleLowerCase('tr-TR').includes(q))
      );
    });

    const filterCats = ['Tümü'].concat(Dongu.Catalog.CATEGORIES.filter((c) => c !== 'Diğer'));
    const pillsHTML = filterCats.map((c) => (
      '<button type="button" class="pill' + (cat === c ? ' active' : '') + '" data-action="filter-cat-cat" data-cat="' + esc(c) + '">' + esc(c) + '</button>'
    )).join('');

    const cardsHTML = filtered.length
      ? '<div class="catalog-grid">' +
        filtered.map((s) => {
          const plansHTML = s.plans.map((p, idx) => {
            const pCur = p.currency || 'TRY';
            const nativeLabel = Store.formatAmount(p.price, pCur, { trimZero: true });
            const tryHint = pCur !== 'TRY'
              ? '<span class="plan-chip-try">~' + esc(Store.formatTRY(Store.toTRY(p.price, pCur), { compact: true })) + '</span>'
              : '';
            return (
              '<button type="button" class="plan-chip" data-action="add-from-catalog" data-service-id="' + esc(s.id) + '" data-plan-index="' + idx + '">' +
              '<span class="plan-chip-name">' + esc(p.name) + '</span>' +
              '<span class="plan-chip-price-wrap">' +
              tryHint +
              '<span class="plan-chip-price">' + esc(nativeLabel) + '<span class="plan-chip-cycle">' + esc(Store.CYCLE_SHORT[p.cycle] || '/ay') + '</span></span>' +
              '</span>' +
              '</button>'
            );
          }).join('');
          return (
            '<article class="catalog-card">' +
            '<div class="catalog-card-top">' +
            Dongu.Brands.renderBrandIcon(s.id, { size: 'lg', name: s.name }) +
            '<div style="min-width:0;">' +
            '<h2 class="catalog-card-title">' + esc(s.name) + '</h2>' +
            '<div class="catalog-card-cat">' + esc(s.category) + '</div>' +
            '</div>' +
            '</div>' +
            '<div class="catalog-plans">' + plansHTML + '</div>' +
            '</article>'
          );
        }).join('') +
        '</div>'
      : '<div class="card empty-state">' +
        '<div class="empty-state-icon">' + ICONS.search + '</div>' +
        '<div class="empty-state-title">Hizmet bulunamadı</div>' +
        '<div class="empty-state-desc">Özel abonelik olarak kendiniz ekleyebilirsiniz.</div>' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="open-add-modal">Özel Abonelik Ekle</button>' +
        '</div>';

    return (
      '<section class="stack-lg view-enter">' +
      '<div class="page-head">' +
      '<div class="page-head-row">' +
      '<div>' +
      '<h1 class="page-title">Katalog</h1>' +
      '<p class="page-subtitle">Güncel Türkiye ve döviz fiyatlarıyla ' + services.length + ' popüler servis — bir pakete tıklayarak ekleyin</p>' +
      '</div>' +
      '<button type="button" class="btn btn-primary desktop-only" data-action="open-add-modal">' + ICONS.plus + '<span>Özel Abonelik Ekle</span></button>' +
      '</div>' +
      '</div>' +
      '<div class="catalog-sticky-bar" id="catalog-sticky-bar">' +
      '<div class="filter-bar">' +
      '<div class="search-row">' +
      '<div class="search-input-wrap">' +
      ICONS.search +
      '<input type="search" id="cat-search-input" class="input" placeholder="Spotify, YouTube, Gemini, TorBox, Xbox..." value="' + esc(ui.catSearch || '') + '">' +
      '</div>' +
      '</div>' +
      '<div class="pills-scroll">' + pillsHTML + '</div>' +
      '</div>' +
      '</div>' +
      cardsHTML +
      '<p class="field-hint">Not: Fiyatlar 2026 sonu itibarıyla araştırılan ortalama Türkiye tarifeleridir. Kur, kampanya ve mağaza (App Store/Google Play/Web) farklarına göre eklerken düzenleyebilirsiniz.</p>' +
      '</section>'
    );
  }

  /* =========================================================
     5. ANALYTICS & SETTINGS VIEW
     ========================================================= */
  function renderSyncAuthBlock(ui, opts) {
    const isGate = Boolean(opts && opts.isGate);
    const syncSt = Dongu.Sync ? Dongu.Sync.getStatus() : { signedIn: false, email: '', state: 'idle', lastSyncedAt: 0, error: '', notice: '', pendingEmail: '' };
    const authMode = ui && ui.syncAuthMode === 'signup' ? 'signup' : 'signin';
    const busy = syncSt.state === 'syncing';
    const fullCls = isGate ? ' auth-btn-full' : '';

    if (syncSt.pendingEmail) {
      return (
        '<div class="stack">' +
        (syncSt.error ? '<div class="form-error">' + esc(syncSt.error) + '</div>' : '') +
        (syncSt.notice ? '<div class="sync-notice">' + esc(syncSt.notice) + '</div>' : '') +
        '<div class="field-hint" style="font-size:12.5px;color:var(--ink-secondary);">Doğrulama adresi: <strong>' + esc(syncSt.pendingEmail) + '</strong></div>' +
        '<form id="sync-otp-form" class="stack">' +
        '<div class="form-group">' +
        '<label class="form-label" for="sync-otp-input">E-postadaki Doğrulama Kodu</label>' +
        '<input type="text" id="sync-otp-input" class="input otp-input" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="••••••" required>' +
        '</div>' +
        '<button type="submit" class="btn btn-primary btn-sm' + fullCls + '"' + (busy ? ' disabled' : '') + '>' + (busy ? 'Doğrulanıyor...' : 'Kodu Doğrula ve Devam Et') + '</button>' +
        '</form>' +
        '<div class="sync-actions" style="justify-content:space-between;">' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="resend-otp"' + (busy ? ' disabled' : '') + '>Kodu Tekrar Gönder</button>' +
        '<button type="button" class="btn btn-ghost btn-sm" data-action="cancel-otp">Geri Dön</button>' +
        '</div>' +
        '</div>'
      );
    }

    const fieldsHTML = isGate
      ? '<div class="form-group">' +
        '<label class="form-label" for="sync-email">E-posta</label>' +
        '<input type="email" id="sync-email" name="email" class="input" placeholder="ornek@mail.com" autocomplete="email" required>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="sync-password">Şifre</label>' +
        '<input type="password" id="sync-password" name="password" class="input" placeholder="En az 6 karakter" minlength="6" autocomplete="' + (authMode === 'signup' ? 'new-password' : 'current-password') + '" required>' +
        '</div>'
      : '<div class="form-row">' +
        '<div class="form-group">' +
        '<label class="form-label" for="sync-email">E-posta</label>' +
        '<input type="email" id="sync-email" name="email" class="input" placeholder="ornek@mail.com" autocomplete="email" required>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label" for="sync-password">Şifre</label>' +
        '<input type="password" id="sync-password" name="password" class="input" placeholder="En az 6 karakter" minlength="6" autocomplete="' + (authMode === 'signup' ? 'new-password' : 'current-password') + '" required>' +
        '</div>' +
        '</div>';

    return (
      '<div class="stack">' +
      '<div class="sync-mode-tabs" role="tablist" aria-label="Hesap modu" style="' + (isGate ? 'width:100%;' : '') + '">' +
      '<button type="button" class="sync-mode-tab' + (authMode === 'signin' ? ' active' : '') + '" data-action="set-sync-mode" data-mode="signin">Giriş Yap</button>' +
      '<button type="button" class="sync-mode-tab' + (authMode === 'signup' ? ' active' : '') + '" data-action="set-sync-mode" data-mode="signup">Kayıt Ol</button>' +
      '</div>' +
      (syncSt.error ? '<div class="form-error">' + esc(syncSt.error) + '</div>' : '') +
      (syncSt.notice ? '<div class="sync-notice">' + esc(syncSt.notice) + '</div>' : '') +
      '<form id="sync-auth-form" class="stack" data-mode="' + authMode + '">' +
      fieldsHTML +
      '<div class="sync-actions">' +
      '<button type="submit" class="btn btn-primary btn-sm' + fullCls + '"' + (busy ? ' disabled' : '') + '>' + ICONS.cloud + '<span>' + (busy ? 'İşleniyor...' : (authMode === 'signup' ? 'Kayıt Ol ve Eşitle' : 'Giriş Yap ve Eşitle')) + '</span></button>' +
      '</div>' +
      '</form>' +
      '</div>'
    );
  }

  function renderAuthGate(ui) {
    return (
      '<div class="auth-gate" id="auth-gate">' +
      '<button type="button" class="btn-icon btn-icon-bordered auth-gate-theme" data-action="toggle-theme" id="auth-gate-theme-btn" aria-label="Temayı değiştir"></button>' +
      '<div class="auth-gate-card">' +
      '<div class="auth-gate-head">' +
      '<img src="./icons/icon.svg" alt="Döngü" class="brand-mark" width="44" height="44">' +
      '<h1 class="auth-gate-title">Döngü</h1>' +
      '<p class="auth-gate-sub">Aboneliklerini PC ve telefonda otomatik eşitlemek için giriş yap veya hesap oluştur.</p>' +
      '</div>' +
      renderSyncAuthBlock(ui, { isGate: true }) +
      '<div class="auth-divider">veya</div>' +
      '<button type="button" class="btn btn-secondary auth-btn-full" data-action="continue-as-guest">Misafir Olarak Devam Et</button>' +
      '<p class="auth-gate-hint">Hesap açmadan cihaz içinde kullanabilir, dilediğin zaman Analiz sekmesinden giriş yapabilirsin.</p>' +
      '</div>' +
      '</div>'
    );
  }

  function renderAnalytics(ui) {
    const Store = Dongu.Store;
    const settings = Store.getSettings();
    const syncSt = Dongu.Sync ? Dongu.Sync.getStatus() : { signedIn: false, email: '', state: 'idle', lastSyncedAt: 0, error: '', notice: '', pendingEmail: '' };
    const syncBadge = !syncSt.signedIn
      ? (syncSt.pendingEmail ? '<span class="badge badge-warn">Kod Bekleniyor</span>' : '<span class="badge badge-neutral">Bağlı Değil</span>')
      : (syncSt.state === 'syncing'
        ? '<span class="badge badge-warn">Eşitleniyor...</span>'
        : (syncSt.state === 'offline'
          ? '<span class="badge badge-neutral">Çevrimdışı</span>'
          : (syncSt.state === 'error'
            ? '<span class="badge badge-danger">Hata</span>'
            : '<span class="badge badge-accent">Eşitlendi</span>')));
    const lastSyncText = syncSt.lastSyncedAt > 0
      ? 'Son eşitleme: ' + new Date(syncSt.lastSyncedAt).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
      : 'Henüz eşitlenmedi';
    const syncBodyHTML = syncSt.signedIn
      ? '<div class="stack">' +
        (syncSt.error ? '<div class="form-error">' + esc(syncSt.error) + '</div>' : '') +
        '<div class="sync-user-row">' +
        '<div>' +
        '<div class="sync-user-email">' + esc(syncSt.email) + '</div>' +
        '<div class="sync-user-meta">' + esc(lastSyncText) + '</div>' +
        '</div>' +
        '<div class="sync-actions">' +
        '<button type="button" class="btn btn-primary btn-sm" data-action="sync-now"' + (syncSt.state === 'syncing' ? ' disabled' : '') + '>' + ICONS.refresh + '<span>Şimdi Eşitle</span></button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-action="sync-signout">Çıkış Yap</button>' +
        '</div>' +
        '</div>' +
        '<p class="field-hint">Eklediğiniz, düzenlediğiniz veya sildiğiniz abonelikler aynı hesapla giriş yapılan PC ve telefon arasında otomatik eşitlenir. Bildirim saati her cihazda ayrı tutulur.</p>' +
        '</div>'
      : '<div class="stack">' +
        renderSyncAuthBlock(ui, { isGate: false }) +
        '<p class="field-hint">Herkes kendi ücretsiz hesabını oluşturup PC ve telefon arasında otomatik senkronize edebilir. Veriler kullanıcı başına izole saklanır.</p>' +
        '</div>';
    const metrics = Store.getSummaryMetrics();
    const bars = Store.get12MonthProjection();
    const categories = Store.getCategoryBreakdown();
    const maxVal = Math.max(100, ...bars.map((b) => b.total));
    const projectedTotal12 = bars.reduce((a, b) => a + b.total, 0);

    // SVG 12-Month Projection Chart
    const svgW = 680;
    const svgH = 228;
    const padL = 10;
    const padR = 10;
    const padT = 26;
    const padB = 30;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;
    const slotW = plotW / bars.length;
    const barW = Math.min(34, slotW * 0.62);

    const chartBars = bars.map((b, i) => {
      const h = b.total > 0 ? Math.max(5, (b.total / maxVal) * plotH) : 2;
      const x = padL + i * slotW + (slotW - barW) / 2;
      const y = padT + plotH - h;
      const cx = x + barW / 2;
      const shortVal = b.total >= 1000
        ? (b.total / 1000).toFixed(1).replace('.', ',') + 'B'
        : Math.round(b.total).toString();

      return (
        '<g data-action="jump-month" data-year="' + b.year + '" data-month="' + b.month + '">' +
        '<title>' + esc(b.fullLabel) + ': ' + esc(Store.formatTRY(b.total)) + '</title>' +
        '<rect class="bar-chart-rect' + (b.isCurrent ? ' is-current' : '') + '" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + barW.toFixed(1) + '" height="' + h.toFixed(1) + '" rx="6"/>' +
        (b.total > 0 ? '<text class="bar-chart-val" x="' + cx.toFixed(1) + '" y="' + (y - 6).toFixed(1) + '" text-anchor="middle">' + esc(shortVal) + '</text>' : '') +
        '<text class="bar-chart-label" x="' + cx.toFixed(1) + '" y="' + (svgH - 8) + '" text-anchor="middle">' + esc(b.label) + '</text>' +
        '</g>'
      );
    }).join('');

    const catBreakdownHTML = categories.length
      ? '<div class="stack">' +
        '<div class="segmented-bar" style="height:12px;">' +
        categories.map((c) => '<div class="segmented-bar-piece" style="width:' + Math.max(c.share, 2).toFixed(1) + '%;background:' + esc(c.color) + ';"></div>').join('') +
        '</div>' +
        '<div>' +
        categories.map((c) => (
          '<div class="cat-row">' +
          '<span class="cat-dot" style="background:' + esc(c.color) + ';"></span>' +
          '<div style="flex:1;min-width:0;">' +
          '<div style="font-weight:600;">' + esc(c.category) + '</div>' +
          '<div class="text-muted" style="font-size:11px;">' + c.count + ' aktif abonelik</div>' +
          '</div>' +
          '<span class="text-muted tnum">%' + Math.round(c.share) + '</span>' +
          '<strong class="tnum" style="min-width:84px;text-align:right;">' + esc(Store.formatTRY(c.amount)) + '</strong>' +
          '</div>'
        )).join('') +
        '</div>' +
        '</div>'
      : '<p class="text-secondary" style="font-size:13px;">Henüz aktif abonelik bulunmuyor.</p>';

    const notif = settings.notifications || { enabled: false, hour: 9, minute: 0, daysBefore: 0 };
    const pad2 = (n) => (n < 10 ? '0' + n : String(n));
    const notifTimeValue = pad2(Number.isInteger(notif.hour) ? notif.hour : 9) + ':' + pad2(Number.isInteger(notif.minute) ? notif.minute : 0);
    const notifPerm = Dongu.Notifications ? Dongu.Notifications.getPermissionStatus() : 'unsupported';
    const notifPreview = notif.enabled && Dongu.Notifications ? Dongu.Notifications.getNextReminderPreview() : null;
    const notifHint = !notif.enabled
      ? 'İsteğe bağlıdır. Açıldığında belirlediğiniz saatte ödeme günü hatırlatması gönderilir.'
      : (notifPerm === 'blocked'
        ? 'Bildirim izni kapalı. Tarayıcı veya sistem ayarlarından izin verin.'
        : (notifPreview ? 'Sıradaki bildirim: ' + notifPreview : 'Önümüzdeki 60 gün içinde planlanmış aktif ödeme yok.'));

    const upd = Dongu.Updater ? Dongu.Updater.getStatus() : { checking: false, checked: false, hasUpdate: false, currentVersion: '1.1.2', latestVersion: '', notes: [], error: '' };
    const updBadge = upd.checking
      ? '<span class="badge badge-warn">Kontrol ediliyor</span>'
      : (upd.hasUpdate
        ? '<span class="badge badge-accent">Yeni: v' + esc(upd.latestVersion) + '</span>'
        : (upd.error
          ? '<span class="badge badge-danger">Bağlantı yok</span>'
          : '<span class="badge badge-neutral">' + (upd.checked ? 'Güncel' : 'v' + esc(upd.currentVersion)) + '</span>'));
    const updNotesHTML = upd.hasUpdate && upd.notes.length
      ? '<div class="update-notes-box">' +
        '<div class="update-notes-title">v' + esc(upd.latestVersion) + ' ile gelenler</div>' +
        '<ul class="update-notes-list">' + upd.notes.map((n) => '<li>' + esc(n) + '</li>').join('') + '</ul>' +
        '</div>'
      : '';
    const ratesTimeText = settings.ratesUpdatedAt > 0
      ? 'Son güncelleme: ' + new Date(settings.ratesUpdatedAt).toLocaleString('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + ' · Günde 1 kez otomatik kontrol edilir.'
      : 'Kurlar günde 1 kez otomatik kontrol edilir; isterseniz "Kurları Güncelle" ile hemen yenileyebilirsiniz.';

    return (
      '<section class="stack-lg view-enter">' +
      '<div class="page-head">' +
      '<div class="page-head-row">' +
      '<div>' +
      '<h1 class="page-title">Analiz & Ayarlar</h1>' +
      '<p class="page-subtitle">12 aylık nakit akışı tahmini, döviz kurları ve bulut senkronizasyonu</p>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="kpi-strip">' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">Aylık Normalize</div>' +
      '<div class="kpi-value">' + esc(Store.formatTRY(metrics.monthlyNormalized)) + '</div>' +
      '<div class="kpi-sub">Tüm döngülerin aylık ortalaması</div>' +
      '</div>' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">Önümüzdeki 12 Ay</div>' +
      '<div class="kpi-value">' + esc(Store.formatTRY(projectedTotal12, { compact: true })) + '</div>' +
      '<div class="kpi-sub">Yıllık yenileme sıçramaları dahil</div>' +
      '</div>' +
      '<div class="kpi-card">' +
      '<div class="kpi-label">Günlük Maliyet</div>' +
      '<div class="kpi-value">' + esc(Store.formatTRY(metrics.monthlyNormalized / 30)) + '</div>' +
      '<div class="kpi-sub">' + metrics.activeCount + ' aktif abonelik</div>' +
      '</div>' +
      '</div>' +
      '<div class="analytics-grid">' +
      '<div class="card">' +
      '<div class="card-head">' +
      '<div>' +
      '<h2 class="card-title">12 Aylık Ödeme Projeksiyonu</h2>' +
      '<p class="card-meta">Bir çubuğa tıklayarak o ayın takvimine gidebilirsiniz</p>' +
      '</div>' +
      '</div>' +
      '<div class="chart-wrap">' +
      '<svg class="bar-chart-svg" viewBox="0 0 ' + svgW + ' ' + svgH + '" role="img" aria-label="12 aylık ödeme projeksiyonu">' +
      '<line x1="' + padL + '" y1="' + (padT + plotH) + '" x2="' + (svgW - padR) + '" y2="' + (padT + plotH) + '" stroke="var(--border)" stroke-width="1"/>' +
      chartBars +
      '</svg>' +
      '</div>' +
      '</div>' +
      '<div class="card">' +
      '<div class="card-head">' +
      '<h2 class="card-title">Kategori Dağılımı</h2>' +
      '<span class="card-meta">Aylık TRY</span>' +
      '</div>' +
      catBreakdownHTML +
      '</div>' +
      '</div>' +
      '<div class="card sync-card">' +
      '<div class="card-head">' +
      '<div>' +
      '<h2 class="card-title">Bulut Senkronizasyonu (PC ↔ Mobil)</h2>' +
      '<p class="card-meta">Otomatik iki yönlü eşitleme ve çakışma koruması</p>' +
      '</div>' +
      syncBadge +
      '</div>' +
      syncBodyHTML +
      '</div>' +
      '<div class="card notif-card">' +
      '<div class="card-head">' +
      '<div>' +
      '<h2 class="card-title">Ödeme Bildirimleri</h2>' +
      '<p class="card-meta">Abonelik yenileme günlerinde isteğe bağlı hatırlatma</p>' +
      '</div>' +
      '<span class="badge ' + (notif.enabled ? 'badge-accent' : 'badge-neutral') + '">' + (notif.enabled ? 'Aktif' : 'Kapalı') + '</span>' +
      '</div>' +
      '<div class="stack">' +
      '<label class="switch-row" for="setting-notif-enabled">' +
      '<div class="switch-row-text">' +
      '<span class="switch-row-title">Ödeme günlerinde bildirim gönder</span>' +
      '<span class="switch-row-desc">' + esc(notifHint) + '</span>' +
      '</div>' +
      '<span class="switch">' +
      '<input type="checkbox" id="setting-notif-enabled"' + (notif.enabled ? ' checked' : '') + '>' +
      '<span class="switch-track"><span class="switch-thumb"></span></span>' +
      '</span>' +
      '</label>' +
      '<div class="form-row notif-fields' + (notif.enabled ? '' : ' is-disabled') + '">' +
      '<div class="form-group">' +
      '<label class="form-label" for="setting-notif-days">Zamanlama</label>' +
      '<select id="setting-notif-days" class="select"' + (notif.enabled ? '' : ' disabled') + '>' +
      '<option value="0"' + (notif.daysBefore === 0 ? ' selected' : '') + '>Ödeme günü</option>' +
      '<option value="1"' + (notif.daysBefore === 1 ? ' selected' : '') + '>1 gün önce</option>' +
      '<option value="3"' + (notif.daysBefore === 3 ? ' selected' : '') + '>3 gün önce</option>' +
      '</select>' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="setting-notif-time">Bildirim Saati</label>' +
      '<input type="time" id="setting-notif-time" class="input tnum" value="' + esc(notifTimeValue) + '"' + (notif.enabled ? '' : ' disabled') + '>' +
      '</div>' +
      '</div>' +
      '<div class="notif-actions">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="test-notification">' + ICONS.bell + '<span>Bildirim Test Et</span></button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '<div class="settings-grid">' +
      '<div class="card">' +
      '<div class="card-head">' +
      '<h2 class="card-title">Bütçe & Döviz Kurları</h2>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-action="refresh-rates" id="btn-refresh-rates">' + ICONS.refresh + '<span>Kurları Güncelle</span></button>' +
      '</div>' +
      '<form id="settings-form" class="stack">' +
      '<div class="form-group">' +
      '<label class="form-label" for="setting-budget">Aylık Hedef Bütçe (₺)</label>' +
      '<input type="number" id="setting-budget" class="input tnum" min="0" step="50" value="' + esc(settings.monthlyBudget) + '">' +
      '<span class="field-hint">0 girerseniz bütçe çubuğu gizlenir.</span>' +
      '</div>' +
      '<div class="form-row">' +
      '<div class="form-group">' +
      '<label class="form-label" for="setting-usd">1 USD (₺)</label>' +
      '<input type="number" id="setting-usd" class="input tnum" min="0.01" step="0.01" value="' + esc(settings.rates.USD) + '">' +
      '</div>' +
      '<div class="form-group">' +
      '<label class="form-label" for="setting-eur">1 EUR (₺)</label>' +
      '<input type="number" id="setting-eur" class="input tnum" min="0.01" step="0.01" value="' + esc(settings.rates.EUR) + '">' +
      '</div>' +
      '</div>' +
      '<span class="field-hint">' + esc(ratesTimeText) + '</span>' +
      '<div>' +
      '<button type="submit" class="btn btn-primary btn-sm">Ayarları Kaydet</button>' +
      '</div>' +
      '</form>' +
      '</div>' +
      '<div class="card">' +
      '<div class="card-head">' +
      '<div>' +
      '<h2 class="card-title">Uygulama & Güncelleme</h2>' +
      '<p class="card-meta">Mevcut sürüm: v' + esc(upd.currentVersion) + '</p>' +
      '</div>' +
      updBadge +
      '</div>' +
      '<div class="stack">' +
      (upd.error ? '<div class="form-error">' + esc(upd.error) + '</div>' : '') +
      updNotesHTML +
      (!upd.hasUpdate ? '<p class="text-secondary" style="font-size:12.5px;">Yeni bir sürüm yayınlandığında üst barda güncelleme butonu ve değişiklik özeti görünür.</p>' : '') +
      '<div class="update-card-actions">' +
      '<div class="update-card-btns">' +
      (upd.hasUpdate ? '<button type="button" class="btn btn-primary btn-sm" data-action="open-update-modal">Güncelle</button>' : '') +
      '<button type="button" class="btn btn-secondary btn-sm' + (upd.checking ? ' btn-spin' : '') + '" data-action="check-update"' + (upd.checking ? ' disabled' : '') + '>' + ICONS.refresh + '<span>' + (upd.checking ? 'Kontrol ediliyor...' : 'Güncellemeleri Kontrol Et') + '</span></button>' +
      '</div>' +
      '<button type="button" class="btn btn-ghost btn-sm text-danger" data-action="reset-data">Verileri Sıfırla</button>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</div>' +
      '</section>'
    );
  }

  Dongu.Views = {
    overview: renderOverview,
    calendar: renderCalendar,
    getCalendarHeroData: getCalendarHeroData,
    renderCalendarSheet: renderCalendarSheet,
    renderMonthSubscriptionsList: renderMonthSubscriptionsList,
    subscriptions: renderSubscriptions,
    catalog: renderCatalog,
    analytics: renderAnalytics,
    authGate: renderAuthGate
  };
})(window);
