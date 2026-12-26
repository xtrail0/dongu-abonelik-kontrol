(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});

  const STORAGE_KEY = 'dongu_state_v1';
  const THEME_KEY = 'dongu_theme';

  const MONTH_NAMES = [
    'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
    'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];
  const MONTH_SHORT = [
    'Oca', 'Şub', 'Mar', 'Nis', 'May', 'Haz',
    'Tem', 'Ağu', 'Eyl', 'Eki', 'Kas', 'Ara'
  ];
  const WEEKDAYS_SHORT = ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'];

  const CYCLE_LABELS = {
    weekly: 'Haftalık',
    monthly: 'Aylık',
    quarterly: '3 Aylık',
    yearly: 'Yıllık'
  };

  const CYCLE_SHORT = {
    weekly: '/hf',
    monthly: '/ay',
    quarterly: '/3 ay',
    yearly: '/yıl'
  };

  const CURRENCY_SYMBOLS = {
    TRY: '₺',
    USD: '$',
    EUR: '€'
  };

  const DEFAULT_SETTINGS = {
    monthlyBudget: 2500,
    rates: { TRY: 1, USD: 51.47, EUR: 55.15 },
    showPausedInCalendar: true,
    demoBannerDismissed: false,
    notifications: {
      enabled: false,
      hour: 9,
      minute: 0,
      daysBefore: 0
    }
  };

  function hasNativeBridge() {
    return Boolean(
      global.AndroidBridge &&
      typeof global.AndroidBridge.loadState === 'function' &&
      typeof global.AndroidBridge.saveState === 'function'
    );
  }

  /* ---------- Local Date Helpers ---------- */

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function toDateStr(date) {
    return date.getFullYear() + '-' + pad2(date.getMonth() + 1) + '-' + pad2(date.getDate());
  }

  function parseDateStr(str) {
    if (!str || typeof str !== 'string') return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
    if (!match) return null;
    const y = Number(match[1]);
    const m = Number(match[2]) - 1;
    const d = Number(match[3]);
    const dt = new Date(y, m, d);
    if (dt.getFullYear() !== y || dt.getMonth() !== m || dt.getDate() !== d) {
      return null;
    }
    return dt;
  }

  function startOfToday() {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  }

  function daysInMonth(year, monthIndex) {
    return new Date(year, monthIndex + 1, 0).getDate();
  }

  function diffDays(a, b) {
    const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
    const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
    return Math.round((utcA - utcB) / 86400000);
  }

  function formatDateTR(dateOrStr, includeYear) {
    const dt = typeof dateOrStr === 'string' ? parseDateStr(dateOrStr) : dateOrStr;
    if (!dt) return '';
    const base = dt.getDate() + ' ' + MONTH_NAMES[dt.getMonth()];
    return includeYear ? base + ' ' + dt.getFullYear() : base;
  }

  function formatMonthYear(year, monthIndex) {
    return MONTH_NAMES[monthIndex] + ' ' + year;
  }

  /* ---------- Currency & Formatting ---------- */

  const tryFormatterFull = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

  const tryFormatterInt = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0
  });

  function formatAmount(amount, currency, opts) {
    const value = Number(amount) || 0;
    const sym = CURRENCY_SYMBOLS[currency || 'TRY'] || '₺';
    const compact = opts && opts.compact;
    if (compact) {
      const hasFrac = Math.abs(value - Math.round(value)) > 0.004;
      if (value >= 1000 || !hasFrac) {
        return sym + tryFormatterInt.format(Math.round(value));
      }
      return sym + tryFormatterFull.format(value);
    }
    const isWhole = opts && opts.trimZero && Math.abs(value - Math.round(value)) < 0.004;
    return sym + (isWhole ? tryFormatterInt.format(Math.round(value)) : tryFormatterFull.format(value));
  }

  function formatTRY(amount, opts) {
    return formatAmount(amount, 'TRY', opts);
  }

  function formatDaysUntil(days) {
    if (days === 0) return 'Bugün';
    if (days === 1) return 'Yarın';
    if (days < 0) return Math.abs(days) + ' gün geçti';
    return days + ' gün';
  }

  /* ---------- Starter Demo Data ---------- */

  function makeDateInCurrentMonth(day) {
    const now = startOfToday();
    const clamped = Math.min(day, daysInMonth(now.getFullYear(), now.getMonth()));
    return toDateStr(new Date(now.getFullYear(), now.getMonth(), clamped));
  }

  function buildDemoSubscriptions() {
    return [
      {
        id: 'demo-spotify',
        brandId: 'spotify',
        name: 'Spotify',
        plan: 'Bireysel',
        price: 115,
        currency: 'TRY',
        cycle: 'monthly',
        billingDate: makeDateInCurrentMonth(4),
        category: 'Müzik',
        paymentMethod: 'Sanal Kart',
        notes: 'Örnek abonelik — düzenleyebilir veya silebilirsiniz.',
        status: 'active',
        customColor: '#1DB954',
        isDemo: true
      },
      {
        id: 'demo-youtube',
        brandId: 'youtube',
        name: 'YouTube Premium',
        plan: 'Bireysel',
        price: 119.99,
        currency: 'TRY',
        cycle: 'monthly',
        billingDate: makeDateInCurrentMonth(11),
        category: 'Video & Yayın',
        paymentMethod: 'Kredi Kartı',
        notes: 'Reklamsız izleme ve YouTube Music dahil.',
        status: 'active',
        customColor: '#FF0000',
        isDemo: true
      },
      {
        id: 'demo-gemini',
        brandId: 'gemini',
        name: 'Google AI (Gemini)',
        plan: 'Google AI Pro',
        price: 869.99,
        currency: 'TRY',
        cycle: 'monthly',
        billingDate: makeDateInCurrentMonth(18),
        category: 'Yapay Zeka',
        paymentMethod: 'Kredi Kartı',
        notes: 'Google One ve Gemini Pro erişimi.',
        status: 'active',
        customColor: '#1A73E8',
        isDemo: true
      },
      {
        id: 'demo-xbox',
        brandId: 'xbox',
        name: 'Xbox Game Pass',
        plan: 'PC Game Pass',
        price: 419,
        currency: 'TRY',
        cycle: 'monthly',
        billingDate: makeDateInCurrentMonth(24),
        category: 'Oyun',
        paymentMethod: 'Sanal Kart',
        notes: 'PC oyun kütüphanesi.',
        status: 'active',
        customColor: '#107C10',
        isDemo: true
      },
      {
        id: 'demo-discord',
        brandId: 'discord',
        name: 'Discord Nitro',
        plan: 'Nitro Tam Paket',
        price: 505,
        currency: 'TRY',
        cycle: 'monthly',
        billingDate: makeDateInCurrentMonth(27),
        category: 'Sosyal & İletişim',
        paymentMethod: 'Sanal Kart',
        notes: 'HD yayın ve sunucu takviyeleri.',
        status: 'active',
        customColor: '#5865F2',
        isDemo: true
      }
    ];
  }

  /* ---------- Persistence (Native SharedPreferences + localStorage fallback) ---------- */

  function genId() {
    if (global.crypto && typeof global.crypto.randomUUID === 'function') {
      return global.crypto.randomUUID();
    }
    return 'sub-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function sanitizeSub(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const name = String(raw.name || '').trim();
    const price = Number(raw.price);
    const billingDate = parseDateStr(raw.billingDate) ? raw.billingDate.trim() : toDateStr(startOfToday());
    if (!name || !Number.isFinite(price) || price < 0) return null;

    const currency = CURRENCY_SYMBOLS[raw.currency] ? raw.currency : 'TRY';
    const cycle = CYCLE_LABELS[raw.cycle] ? raw.cycle : 'monthly';
    const status = raw.status === 'paused' ? 'paused' : 'active';

    return {
      id: raw.id ? String(raw.id) : genId(),
      brandId: raw.brandId ? String(raw.brandId) : '',
      name: name.slice(0, 80),
      plan: String(raw.plan || '').trim().slice(0, 80),
      price: Math.round(price * 100) / 100,
      currency: currency,
      cycle: cycle,
      billingDate: billingDate,
      category: String(raw.category || 'Diğer').trim() || 'Diğer',
      paymentMethod: String(raw.paymentMethod || '').trim().slice(0, 60),
      notes: String(raw.notes || '').trim().slice(0, 400),
      status: status,
      customColor: String(raw.customColor || '#0F766E'),
      isDemo: Boolean(raw.isDemo)
    };
  }

  function sanitizeSettings(raw) {
    const src = raw && typeof raw === 'object' ? raw : {};
    const ratesRaw = src.rates && typeof src.rates === 'object' ? src.rates : {};
    const usd = Number(ratesRaw.USD);
    const eur = Number(ratesRaw.EUR);
    const budget = Number(src.monthlyBudget);
    const notifRaw = src.notifications && typeof src.notifications === 'object' ? src.notifications : {};
    const hour = Math.floor(Number(notifRaw.hour));
    const minute = Math.floor(Number(notifRaw.minute));
    const daysBefore = Number(notifRaw.daysBefore);

    return {
      monthlyBudget: Number.isFinite(budget) && budget >= 0 ? budget : DEFAULT_SETTINGS.monthlyBudget,
      rates: {
        TRY: 1,
        USD: Number.isFinite(usd) && usd > 0 ? usd : DEFAULT_SETTINGS.rates.USD,
        EUR: Number.isFinite(eur) && eur > 0 ? eur : DEFAULT_SETTINGS.rates.EUR
      },
      showPausedInCalendar: src.showPausedInCalendar !== false,
      demoBannerDismissed: Boolean(src.demoBannerDismissed),
      notifications: {
        enabled: Boolean(notifRaw.enabled),
        hour: Number.isFinite(hour) && hour >= 0 && hour <= 23 ? hour : 9,
        minute: Number.isFinite(minute) && minute >= 0 && minute <= 59 ? minute : 0,
        daysBefore: daysBefore === 1 || daysBefore === 3 ? daysBefore : 0
      }
    };
  }

  function readRawStorage() {
    if (hasNativeBridge()) {
      try {
        const nativeRaw = global.AndroidBridge.loadState();
        if (nativeRaw && nativeRaw.length > 0) return nativeRaw;
      } catch (e) {}
    }
    try {
      return global.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      return null;
    }
  }

  function saveState(nextState) {
    const serialized = JSON.stringify(nextState);
    if (hasNativeBridge()) {
      try {
        global.AndroidBridge.saveState(serialized);
      } catch (e) {}
    }
    try {
      global.localStorage.setItem(STORAGE_KEY, serialized);
    } catch (e) {}
  }

  function loadState() {
    try {
      const raw = readRawStorage();
      if (!raw) {
        const fresh = {
          subscriptions: buildDemoSubscriptions(),
          settings: sanitizeSettings(DEFAULT_SETTINGS)
        };
        saveState(fresh);
        return fresh;
      }
      const parsed = JSON.parse(raw);
      const subs = Array.isArray(parsed.subscriptions)
        ? parsed.subscriptions.map(sanitizeSub).filter(Boolean)
        : [];
      return {
        subscriptions: subs,
        settings: sanitizeSettings(parsed.settings)
      };
    } catch (err) {
      return {
        subscriptions: buildDemoSubscriptions(),
        settings: sanitizeSettings(DEFAULT_SETTINGS)
      };
    }
  }

  let state = loadState();
  const listeners = [];

  function notify() {
    saveState(state);
    for (let i = 0; i < listeners.length; i++) {
      try { listeners[i](state); } catch (err) {}
    }
  }

  function subscribe(fn) {
    listeners.push(fn);
    return function unsubscribe() {
      const idx = listeners.indexOf(fn);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }

  /* ---------- Financial Conversions ---------- */

  function toTRY(amount, currency) {
    const val = Number(amount) || 0;
    const rate = state.settings.rates[currency || 'TRY'] || 1;
    return val * rate;
  }

  function getMonthlyEquivalentTRY(sub) {
    const base = toTRY(sub.price, sub.currency);
    switch (sub.cycle) {
      case 'weekly': return base * (52 / 12);
      case 'quarterly': return base / 3;
      case 'yearly': return base / 12;
      case 'monthly':
      default:
        return base;
    }
  }

  function getYearlyEquivalentTRY(sub) {
    return getMonthlyEquivalentTRY(sub) * 12;
  }

  /* ---------- Accurate Local Recurrence Engine ---------- */

  function getOccurrencesInMonth(sub, year, monthIndex) {
    const anchor = parseDateStr(sub.billingDate);
    if (!anchor) return [];
    const ay = anchor.getFullYear();
    const am = anchor.getMonth();
    const ad = anchor.getDate();
    const maxDay = daysInMonth(year, monthIndex);

    if (sub.cycle === 'monthly') {
      return [new Date(year, monthIndex, Math.min(ad, maxDay))];
    }

    if (sub.cycle === 'yearly') {
      if (monthIndex !== am) return [];
      return [new Date(year, monthIndex, Math.min(ad, maxDay))];
    }

    if (sub.cycle === 'quarterly') {
      const monthDiff = (year - ay) * 12 + (monthIndex - am);
      const mod = ((monthDiff % 3) + 3) % 3;
      if (mod !== 0) return [];
      return [new Date(year, monthIndex, Math.min(ad, maxDay))];
    }

    if (sub.cycle === 'weekly') {
      const results = [];
      const firstOfMonth = new Date(year, monthIndex, 1);
      const lastOfMonth = new Date(year, monthIndex, maxDay);
      const deltaDays = diffDays(firstOfMonth, anchor);
      const remainder = ((deltaDays % 7) + 7) % 7;
      const offsetToFirst = remainder === 0 ? 0 : 7 - remainder;
      let cursor = new Date(firstOfMonth.getFullYear(), firstOfMonth.getMonth(), firstOfMonth.getDate() + offsetToFirst);
      while (cursor <= lastOfMonth) {
        results.push(new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate()));
        cursor = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + 7);
      }
      return results;
    }

    return [new Date(year, monthIndex, Math.min(ad, maxDay))];
  }

  function getNextRenewalDate(sub, fromDate) {
    const start = fromDate
      ? new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate())
      : startOfToday();

    let y = start.getFullYear();
    let m = start.getMonth();
    for (let i = 0; i < 14; i++) {
      const occ = getOccurrencesInMonth(sub, y, m);
      for (let j = 0; j < occ.length; j++) {
        if (occ[j] >= start) return occ[j];
      }
      m += 1;
      if (m > 11) {
        m = 0;
        y += 1;
      }
    }
    return parseDateStr(sub.billingDate) || start;
  }

  function getMonthCashflowMap(year, monthIndex, opts) {
    const includePaused = opts && typeof opts.includePaused === 'boolean'
      ? opts.includePaused
      : state.settings.showPausedInCalendar;
    const map = {};

    for (let i = 0; i < state.subscriptions.length; i++) {
      const sub = state.subscriptions[i];
      if (!includePaused && sub.status === 'paused') continue;
      const dates = getOccurrencesInMonth(sub, year, monthIndex);
      for (let j = 0; j < dates.length; j++) {
        const key = toDateStr(dates[j]);
        if (!map[key]) map[key] = [];
        map[key].push(sub);
      }
    }

    Object.keys(map).forEach((key) => {
      map[key].sort((a, b) => {
        if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
        return toTRY(b.price, b.currency) - toTRY(a.price, a.currency);
      });
    });

    return map;
  }

  function getMonthActualTotalTRY(year, monthIndex) {
    let total = 0;
    for (let i = 0; i < state.subscriptions.length; i++) {
      const sub = state.subscriptions[i];
      if (sub.status !== 'active') continue;
      const dates = getOccurrencesInMonth(sub, year, monthIndex);
      total += dates.length * toTRY(sub.price, sub.currency);
    }
    return total;
  }

  function getRemainingThisMonthTRY() {
    const today = startOfToday();
    const y = today.getFullYear();
    const m = today.getMonth();
    let total = 0;
    let count = 0;
    for (let i = 0; i < state.subscriptions.length; i++) {
      const sub = state.subscriptions[i];
      if (sub.status !== 'active') continue;
      const dates = getOccurrencesInMonth(sub, y, m);
      for (let j = 0; j < dates.length; j++) {
        if (dates[j] >= today) {
          total += toTRY(sub.price, sub.currency);
          count += 1;
        }
      }
    }
    return { total: total, count: count };
  }

  function getSummaryMetrics() {
    const active = state.subscriptions.filter((s) => s.status === 'active');
    const paused = state.subscriptions.filter((s) => s.status === 'paused');
    const monthlyNormalized = active.reduce((acc, s) => acc + getMonthlyEquivalentTRY(s), 0);
    const yearlyProjected = monthlyNormalized * 12;
    const today = startOfToday();
    const thisMonthActual = getMonthActualTotalTRY(today.getFullYear(), today.getMonth());
    const remaining = getRemainingThisMonthTRY();
    const hasDemo = state.subscriptions.some((s) => s.isDemo);

    const upcoming = active
      .map((sub) => {
        const nextDate = getNextRenewalDate(sub, today);
        return {
          sub: sub,
          nextDate: nextDate,
          dateStr: toDateStr(nextDate),
          daysUntil: diffDays(nextDate, today),
          tryAmount: toTRY(sub.price, sub.currency)
        };
      })
      .sort((a, b) => a.daysUntil - b.daysUntil || b.tryAmount - a.tryAmount);

    return {
      activeCount: active.length,
      pausedCount: paused.length,
      totalCount: state.subscriptions.length,
      monthlyNormalized: monthlyNormalized,
      thisMonthActual: thisMonthActual,
      yearlyProjected: yearlyProjected,
      remainingTotal: remaining.total,
      remainingCount: remaining.count,
      hasDemo: hasDemo,
      upcoming: upcoming
    };
  }

  function get12MonthProjection() {
    const today = startOfToday();
    const bars = [];
    for (let i = 0; i < 12; i++) {
      const dt = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const y = dt.getFullYear();
      const m = dt.getMonth();
      const total = getMonthActualTotalTRY(y, m);
      bars.push({
        year: y,
        month: m,
        label: MONTH_SHORT[m],
        fullLabel: formatMonthYear(y, m),
        total: total,
        isCurrent: i === 0
      });
    }
    return bars;
  }

  function getCategoryBreakdown() {
    const active = state.subscriptions.filter((s) => s.status === 'active');
    const totals = {};
    const counts = {};
    let grand = 0;
    active.forEach((sub) => {
      const cat = sub.category || 'Diğer';
      const val = getMonthlyEquivalentTRY(sub);
      totals[cat] = (totals[cat] || 0) + val;
      counts[cat] = (counts[cat] || 0) + 1;
      grand += val;
    });

    return Object.keys(totals)
      .map((category) => ({
        category: category,
        amount: totals[category],
        count: counts[category],
        share: grand > 0 ? (totals[category] / grand) * 100 : 0,
        color: Dongu.Catalog ? Dongu.Catalog.getCategoryColor(category) : '#0F766E'
      }))
      .sort((a, b) => b.amount - a.amount);
  }

  /* ---------- CRUD ---------- */

  function getSubscriptions() { return state.subscriptions.slice(); }
  function getSubscriptionById(id) { return state.subscriptions.find((s) => s.id === id) || null; }
  function getSettings() { return state.settings; }

  function addSubscription(data) {
    const clean = sanitizeSub(Object.assign({}, data, { id: genId(), isDemo: false }));
    if (!clean) return { ok: false, error: 'Lütfen geçerli bir abonelik adı ve fiyat girin.' };
    state = { subscriptions: [clean].concat(state.subscriptions), settings: state.settings };
    notify();
    return { ok: true, subscription: clean };
  }

  function updateSubscription(id, patch) {
    const idx = state.subscriptions.findIndex((s) => s.id === id);
    if (idx === -1) return { ok: false, error: 'Abonelik bulunamadı.' };
    const merged = Object.assign({}, state.subscriptions[idx], patch, { id: id, isDemo: false });
    const clean = sanitizeSub(merged);
    if (!clean) return { ok: false, error: 'Lütfen geçerli bilgiler girin.' };
    const copy = state.subscriptions.slice();
    copy[idx] = clean;
    state = { subscriptions: copy, settings: state.settings };
    notify();
    return { ok: true, subscription: clean };
  }

  function toggleStatus(id) {
    const sub = getSubscriptionById(id);
    if (!sub) return null;
    const nextStatus = sub.status === 'active' ? 'paused' : 'active';
    const idx = state.subscriptions.findIndex((s) => s.id === id);
    const copy = state.subscriptions.slice();
    copy[idx] = Object.assign({}, sub, { status: nextStatus });
    state = { subscriptions: copy, settings: state.settings };
    notify();
    return copy[idx];
  }

  function deleteSubscription(id) {
    const exists = state.subscriptions.some((s) => s.id === id);
    if (!exists) return false;
    state = {
      subscriptions: state.subscriptions.filter((s) => s.id !== id),
      settings: state.settings
    };
    notify();
    return true;
  }

  function clearDemoSubscriptions() {
    state = {
      subscriptions: state.subscriptions.filter((s) => !s.isDemo),
      settings: Object.assign({}, state.settings, { demoBannerDismissed: true })
    };
    notify();
  }

  function dismissDemoBanner() {
    state = {
      subscriptions: state.subscriptions,
      settings: Object.assign({}, state.settings, { demoBannerDismissed: true })
    };
    notify();
  }

  function updateSettings(patch) {
    const next = sanitizeSettings(Object.assign({}, state.settings, patch, {
      rates: Object.assign({}, state.settings.rates, patch && patch.rates),
      notifications: Object.assign({}, state.settings.notifications, patch && patch.notifications)
    }));
    state = { subscriptions: state.subscriptions, settings: next };
    notify();
    return next;
  }

  function exportJSON() {
    return JSON.stringify(
      {
        app: 'dongu-mobile',
        version: 1,
        exportedAt: new Date().toISOString(),
        subscriptions: state.subscriptions,
        settings: state.settings
      },
      null,
      2
    );
  }

  function importJSON(text) {
    try {
      const parsed = JSON.parse(String(text || '').trim());
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.subscriptions)) {
        return { ok: false, error: 'Geçersiz yedek formatı. "subscriptions" listesi bulunamadı.' };
      }
      const subs = parsed.subscriptions.map(sanitizeSub).filter(Boolean);
      const settings = sanitizeSettings(parsed.settings || state.settings);
      state = { subscriptions: subs, settings: settings };
      notify();
      return { ok: true, count: subs.length };
    } catch (err) {
      return { ok: false, error: 'JSON metni okunamadı. Lütfen geçerli bir yedek yapıştırın.' };
    }
  }

  function resetAllData(withDemos) {
    state = {
      subscriptions: withDemos ? buildDemoSubscriptions() : [],
      settings: sanitizeSettings(DEFAULT_SETTINGS)
    };
    notify();
  }

  Dongu.Store = {
    THEME_KEY: THEME_KEY,
    MONTH_NAMES: MONTH_NAMES,
    MONTH_SHORT: MONTH_SHORT,
    WEEKDAYS_SHORT: WEEKDAYS_SHORT,
    CYCLE_LABELS: CYCLE_LABELS,
    CYCLE_SHORT: CYCLE_SHORT,
    CURRENCY_SYMBOLS: CURRENCY_SYMBOLS,
    toDateStr: toDateStr,
    parseDateStr: parseDateStr,
    startOfToday: startOfToday,
    daysInMonth: daysInMonth,
    diffDays: diffDays,
    formatDateTR: formatDateTR,
    formatMonthYear: formatMonthYear,
    formatAmount: formatAmount,
    formatTRY: formatTRY,
    formatDaysUntil: formatDaysUntil,
    toTRY: toTRY,
    getMonthlyEquivalentTRY: getMonthlyEquivalentTRY,
    getYearlyEquivalentTRY: getYearlyEquivalentTRY,
    getOccurrencesInMonth: getOccurrencesInMonth,
    getNextRenewalDate: getNextRenewalDate,
    getMonthCashflowMap: getMonthCashflowMap,
    getMonthActualTotalTRY: getMonthActualTotalTRY,
    getSummaryMetrics: getSummaryMetrics,
    get12MonthProjection: get12MonthProjection,
    getCategoryBreakdown: getCategoryBreakdown,
    getSubscriptions: getSubscriptions,
    getSubscriptionById: getSubscriptionById,
    getSettings: getSettings,
    subscribe: subscribe,
    addSubscription: addSubscription,
    updateSubscription: updateSubscription,
    toggleStatus: toggleStatus,
    deleteSubscription: deleteSubscription,
    clearDemoSubscriptions: clearDemoSubscriptions,
    dismissDemoBanner: dismissDemoBanner,
    updateSettings: updateSettings,
    exportJSON: exportJSON,
    importJSON: importJSON,
    resetAllData: resetAllData
  };
})(window);
