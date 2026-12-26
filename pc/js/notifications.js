(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});
  const NOTIFIED_KEY = 'dongu_notified_keys_v1';

  let checkTimer = null;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function cleanSingleLine(str) {
    return String(str == null ? '' : str).replace(/[\t\r\n]+/g, ' ').trim();
  }

  function isDesktopIPC() {
    return Boolean(
      global.__DONGU_DESKTOP__ &&
      global.ipc &&
      typeof global.ipc.postMessage === 'function'
    );
  }

  function getNotifSettings() {
    const settings = Dongu.Store.getSettings();
    const n = settings && settings.notifications ? settings.notifications : {};
    return {
      enabled: Boolean(n.enabled),
      hour: Number.isInteger(n.hour) ? n.hour : 9,
      minute: Number.isInteger(n.minute) ? n.minute : 0,
      daysBefore: n.daysBefore === 1 || n.daysBefore === 3 ? n.daysBefore : 0
    };
  }

  function getPermissionStatus() {
    if (isDesktopIPC()) return 'native';
    if (!('Notification' in global)) return 'unsupported';
    if (global.Notification.permission === 'granted') return 'granted';
    if (global.Notification.permission === 'denied') return 'blocked';
    return 'prompt';
  }

  function loadNotifiedKeys() {
    try {
      const raw = global.localStorage.getItem(NOTIFIED_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveNotifiedKeys(keys) {
    try {
      global.localStorage.setItem(NOTIFIED_KEY, JSON.stringify(keys.slice(-80)));
    } catch (e) {}
  }

  function buildUpcomingSchedule(daysAhead) {
    const Store = Dongu.Store;
    const notif = getNotifSettings();
    const horizon = Number(daysAhead) > 0 ? Number(daysAhead) : 60;
    const today = Store.startOfToday();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + horizon + notif.daysBefore);

    const monthMaps = {};
    const items = [];

    const maxOffset = horizon + notif.daysBefore;
    for (let offset = 0; offset <= maxOffset; offset++) {
      const payDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset);
      if (payDate > end) break;
      const ymKey = payDate.getFullYear() + '-' + payDate.getMonth();
      if (!monthMaps[ymKey]) {
        monthMaps[ymKey] = Store.getMonthCashflowMap(payDate.getFullYear(), payDate.getMonth(), { includePaused: false });
      }
      const dateKey = Store.toDateStr(payDate);
      const subs = monthMaps[ymKey][dateKey];
      if (!subs || !subs.length) continue;

      const triggerDate = new Date(
        payDate.getFullYear(),
        payDate.getMonth(),
        payDate.getDate() - notif.daysBefore,
        notif.hour,
        notif.minute,
        0,
        0
      );
      const triggerDateStr = Store.toDateStr(triggerDate);
      if (triggerDate < today && triggerDateStr !== Store.toDateStr(today)) continue;

      const prefix = notif.daysBefore === 0
        ? 'Bugün'
        : (notif.daysBefore === 1 ? 'Yarın' : notif.daysBefore + ' gün sonra');

      let totalTRY = 0;
      for (let i = 0; i < subs.length; i++) {
        totalTRY += Store.toTRY(subs[i].price, subs[i].currency);
      }

      let title;
      let body;
      if (subs.length === 1) {
        const s = subs[0];
        const amt = Store.formatTRY(Store.toTRY(s.price, s.currency));
        title = prefix + ' Ödeme Günü: ' + s.name;
        body = amt + ' tutarında ' + s.name +
          (s.plan ? ' (' + s.plan + ')' : '') +
          ' ödemesi ' +
          (notif.daysBefore === 0 ? 'bugün yenileniyor.' : Store.formatDateTR(payDate, false) + ' tarihinde yenilenecek.');
      } else {
        title = prefix + ' ' + subs.length + ' Ödeme Var (' + Store.formatTRY(totalTRY) + ')';
        body = subs.map((s) => s.name + ' (' + Store.formatTRY(Store.toTRY(s.price, s.currency)) + ')').join(', ');
      }

      items.push({
        id: 2200 + items.length,
        triggerAt: triggerDate.getTime(),
        dateKey: dateKey,
        triggerDateStr: triggerDateStr,
        title: title,
        body: body,
        subsCount: subs.length,
        totalTRY: totalTRY,
        firstSubName: subs[0].name
      });
    }

    items.sort((a, b) => a.triggerAt - b.triggerAt);
    return items;
  }

  function getNextReminderPreview() {
    const Store = Dongu.Store;
    const notif = getNotifSettings();
    const list = buildUpcomingSchedule(60);
    const now = Date.now();
    const next = list.find((item) => item.triggerAt >= now - 60000);
    if (!next) return null;
    const dt = new Date(next.triggerAt);
    const timeText = pad2(notif.hour) + ':' + pad2(notif.minute);
    const label = next.subsCount > 1
      ? next.subsCount + ' ödeme (' + Store.formatTRY(next.totalTRY) + ')'
      : next.firstSubName;
    return Store.formatDateTR(dt, false) + ' ' + timeText + ' · ' + label;
  }

  function buildTestPayload() {
    const Store = Dongu.Store;
    const metrics = Store.getSummaryMetrics();
    if (metrics.upcoming && metrics.upcoming.length > 0) {
      const next = metrics.upcoming[0];
      const s = next.sub;
      return {
        title: 'Döngü — Test Bildirimi',
        body: 'Bildirimler çalışıyor. Sıradaki: ' + s.name + ' (' + Store.formatTRY(next.tryAmount) + ', ' + Store.formatDaysUntil(next.daysUntil) + ').'
      };
    }
    return {
      title: 'Döngü — Test Bildirimi',
      body: 'Ödeme günü bildirimleri başarıyla çalışıyor.'
    };
  }

  function toast(msg) {
    if (Dongu.App && typeof Dongu.App.toast === 'function') {
      Dongu.App.toast(msg);
    }
  }

  function fireSystemNotification(title, body) {
    const t = cleanSingleLine(title);
    const b = cleanSingleLine(body);
    if (isDesktopIPC()) {
      try {
        global.ipc.postMessage('NOTIFY\t' + t + '\t' + b);
        return true;
      } catch (e) {
        return false;
      }
    }
    if ('Notification' in global && global.Notification.permission === 'granted') {
      try {
        new global.Notification(t, { body: b, icon: './icons/icon.svg' });
        return true;
      } catch (e) {
        return false;
      }
    }
    return false;
  }

  function checkDueNow() {
    const notif = getNotifSettings();
    if (!notif.enabled) return;
    const status = getPermissionStatus();
    if (status !== 'native' && status !== 'granted') return;

    const todayStr = Dongu.Store.toDateStr(Dongu.Store.startOfToday());
    const now = Date.now();
    const list = buildUpcomingSchedule(14);
    const keys = loadNotifiedKeys();
    let changed = false;

    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      if (item.triggerDateStr !== todayStr) continue;
      if (now < item.triggerAt) continue;
      const dedupeKey = item.dateKey + '|' + notif.daysBefore;
      if (keys.indexOf(dedupeKey) >= 0) continue;

      if (fireSystemNotification(item.title, item.body)) {
        keys.push(dedupeKey);
        changed = true;
      }
    }

    if (changed) saveNotifiedKeys(keys);
  }

  function sync() {
    checkDueNow();
  }

  function setEnabled(enabled) {
    if (!enabled) {
      Dongu.Store.updateSettings({ notifications: { enabled: false } });
      toast('Ödeme bildirimleri kapatıldı.');
      return;
    }

    if (isDesktopIPC()) {
      Dongu.Store.updateSettings({ notifications: { enabled: true } });
      checkDueNow();
      toast('Ödeme günü bildirimleri açıldı.');
      return;
    }

    if (!('Notification' in global)) {
      toast('Bu tarayıcı bildirimleri desteklemiyor. EXE sürümünü kullanabilirsiniz.');
      Dongu.Store.updateSettings({ notifications: { enabled: false } });
      return;
    }

    if (global.Notification.permission === 'granted') {
      Dongu.Store.updateSettings({ notifications: { enabled: true } });
      checkDueNow();
      toast('Ödeme günü bildirimleri açıldı.');
      return;
    }

    if (global.Notification.permission === 'denied') {
      Dongu.Store.updateSettings({ notifications: { enabled: false } });
      toast('Tarayıcı bildirim izni kapalı. Site ayarlarından izin verin.');
      return;
    }

    global.Notification.requestPermission().then((perm) => {
      if (perm === 'granted') {
        Dongu.Store.updateSettings({ notifications: { enabled: true } });
        checkDueNow();
        toast('Ödeme günü bildirimleri açıldı.');
      } else {
        Dongu.Store.updateSettings({ notifications: { enabled: false } });
        toast('Bildirim izni verilmedi.');
      }
    }).catch(() => {
      Dongu.Store.updateSettings({ notifications: { enabled: false } });
      toast('Bildirim izni alınamadı.');
    });
  }

  function sendTest() {
    const payload = buildTestPayload();
    if (isDesktopIPC()) {
      const ok = fireSystemNotification(payload.title, payload.body);
      toast(ok ? 'Test bildirimi gönderildi.' : payload.title + ': ' + payload.body);
      return;
    }

    if (!('Notification' in global)) {
      toast(payload.title + ': ' + payload.body);
      return;
    }

    if (global.Notification.permission === 'granted') {
      fireSystemNotification(payload.title, payload.body);
      toast('Test bildirimi gönderildi.');
      return;
    }

    if (global.Notification.permission === 'denied') {
      toast('Tarayıcı izni kapalı. Uygulama içi önizleme: ' + payload.body);
      return;
    }

    global.Notification.requestPermission().then((perm) => {
      if (perm === 'granted') {
        fireSystemNotification(payload.title, payload.body);
        toast('Test bildirimi gönderildi.');
      } else {
        toast('İzin verilmedi. Önizleme: ' + payload.body);
      }
    }).catch(() => {
      toast(payload.title + ': ' + payload.body);
    });
  }

  function init() {
    checkDueNow();
    if (checkTimer) clearInterval(checkTimer);
    checkTimer = setInterval(checkDueNow, 60000);
  }

  Dongu.Notifications = {
    getPermissionStatus: getPermissionStatus,
    buildUpcomingSchedule: buildUpcomingSchedule,
    getNextReminderPreview: getNextReminderPreview,
    buildTestPayload: buildTestPayload,
    setEnabled: setEnabled,
    sendTest: sendTest,
    checkDueNow: checkDueNow,
    sync: sync,
    init: init
  };
})(window);
