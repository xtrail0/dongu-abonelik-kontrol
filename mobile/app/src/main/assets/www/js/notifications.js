(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});
  let pendingEnable = false;

  function pad2(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function hasNativeNotifications() {
    return Boolean(
      global.AndroidBridge &&
      typeof global.AndroidBridge.syncNotifications === 'function'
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
    if (hasNativeNotifications() && typeof global.AndroidBridge.getNotificationPermissionStatus === 'function') {
      try {
        return String(global.AndroidBridge.getNotificationPermissionStatus() || 'prompt');
      } catch (e) {}
    }
    if (!('Notification' in global)) return 'unsupported';
    if (global.Notification.permission === 'granted') return 'granted';
    if (global.Notification.permission === 'denied') return 'blocked';
    return 'prompt';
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

  function sync() {
    if (!hasNativeNotifications()) return;
    const notif = getNotifSettings();
    const now = Date.now();
    const items = buildUpcomingSchedule(60)
      .filter((item) => item.triggerAt > now - 60000)
      .slice(0, 20)
      .map((item) => ({
        id: item.id,
        triggerAt: item.triggerAt,
        title: item.title,
        body: item.body
      }));
    try {
      global.AndroidBridge.syncNotifications(Boolean(notif.enabled), JSON.stringify(items));
    } catch (e) {}
  }

  function setEnabled(enabled) {
    if (!enabled) {
      pendingEnable = false;
      Dongu.Store.updateSettings({ notifications: { enabled: false } });
      sync();
      toast('Ödeme bildirimleri kapatıldı.');
      return;
    }

    if (hasNativeNotifications()) {
      const status = getPermissionStatus();
      if (status === 'blocked') {
        Dongu.Store.updateSettings({ notifications: { enabled: false } });
        if (typeof global.AndroidBridge.openNotificationSettings === 'function') {
          try { global.AndroidBridge.openNotificationSettings(); } catch (e) {}
        }
        toast('Bildirim izni kapalı; telefon ayarlarından izin verin.');
        return;
      }
      if (status === 'prompt' && typeof global.AndroidBridge.requestNotificationPermission === 'function') {
        pendingEnable = true;
        try {
          global.AndroidBridge.requestNotificationPermission();
        } catch (e) {
          pendingEnable = false;
        }
        return;
      }
      Dongu.Store.updateSettings({ notifications: { enabled: true } });
      sync();
      toast('Ödeme günü bildirimleri açıldı.');
      return;
    }

    // Simulator / browser fallback
    if ('Notification' in global && global.Notification.permission === 'default') {
      global.Notification.requestPermission().then(() => {
        Dongu.Store.updateSettings({ notifications: { enabled: true } });
        toast('Ödeme günü bildirimleri açıldı.');
      }).catch(() => {
        Dongu.Store.updateSettings({ notifications: { enabled: true } });
        toast('Ödeme günü bildirimleri açıldı.');
      });
      return;
    }
    Dongu.Store.updateSettings({ notifications: { enabled: true } });
    toast('Ödeme günü bildirimleri açıldı.');
  }

  function sendTest() {
    const payload = buildTestPayload();
    if (hasNativeNotifications() && typeof global.AndroidBridge.sendTestNotification === 'function') {
      const status = getPermissionStatus();
      try {
        global.AndroidBridge.sendTestNotification(payload.title, payload.body);
      } catch (e) {}
      if (status === 'granted') {
        toast('Test bildirimi gönderildi.');
      } else if (status === 'blocked') {
        toast('Bildirim izni kapalı; telefon ayarlarından izin verin.');
      }
      return;
    }

    if ('Notification' in global && global.Notification.permission === 'granted') {
      try {
        new global.Notification(payload.title, { body: payload.body });
        toast('Test bildirimi gönderildi.');
        return;
      } catch (e) {}
    }

    toast(payload.title + ': ' + payload.body);
  }

  function onNativePermissionResult(granted) {
    const ok = Boolean(granted);
    if (pendingEnable) {
      pendingEnable = false;
      Dongu.Store.updateSettings({ notifications: { enabled: ok } });
      sync();
      toast(ok ? 'Ödeme günü bildirimleri açıldı.' : 'Bildirim izni verilmedi.');
    } else {
      sync();
      if (!ok) {
        toast('Bildirim izni verilmedi.');
      }
    }
    if (Dongu.App && typeof Dongu.App.refresh === 'function') {
      Dongu.App.refresh();
    }
  }

  function init() {
    sync();
  }

  Dongu.Notifications = {
    getPermissionStatus: getPermissionStatus,
    buildUpcomingSchedule: buildUpcomingSchedule,
    getNextReminderPreview: getNextReminderPreview,
    buildTestPayload: buildTestPayload,
    setEnabled: setEnabled,
    sendTest: sendTest,
    onNativePermissionResult: onNativePermissionResult,
    sync: sync,
    init: init
  };
})(window);
