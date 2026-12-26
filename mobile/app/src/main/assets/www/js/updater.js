(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});

  const FALLBACK_VERSION = '1.1.2';
  const PLATFORM = 'mobile';
  const ASSET_NAME = 'Dongu-Mobil.apk';
  const LATEST_API = 'https://api.github.com/repos/xtrail0/dongu-abonelik-kontrol/releases/latest';
  const RELEASES_URL = 'https://github.com/xtrail0/dongu-abonelik-kontrol/releases/latest';

  const esc = function (s) {
    return Dongu.escapeHTML ? Dongu.escapeHTML(s) : String(s == null ? '' : s);
  };

  function getCurrentVersion() {
    if (global.AndroidBridge && typeof global.AndroidBridge.getAppVersion === 'function') {
      try {
        const v = String(global.AndroidBridge.getAppVersion() || '').replace(/^[vV]/, '').trim();
        if (v) return v;
      } catch (e) {}
    }
    return FALLBACK_VERSION;
  }

  let state = {
    checking: false,
    checked: false,
    hasUpdate: false,
    currentVersion: getCurrentVersion(),
    latestVersion: '',
    title: '',
    notes: [],
    publishedAt: '',
    downloadUrl: RELEASES_URL,
    releaseUrl: RELEASES_URL,
    assetName: ASSET_NAME,
    assetSize: 0,
    error: ''
  };

  let listeners = [];
  let modalOpen = false;
  let bound = false;

  function notify() {
    const snap = getStatus();
    listeners.forEach((fn) => {
      try { fn(snap); } catch (e) {}
    });
  }

  function getStatus() {
    return Object.assign({}, state, {
      notes: state.notes.slice()
    });
  }

  function onChange(fn) {
    if (typeof fn === 'function') listeners.push(fn);
  }

  function parseVersionParts(v) {
    return String(v || '')
      .replace(/^[vV]/, '')
      .trim()
      .split('.')
      .map((part) => {
        const m = /^(\d+)/.exec(part);
        return m ? parseInt(m[1], 10) : 0;
      });
  }

  function compareVersions(a, b) {
    const pa = parseVersionParts(a);
    const pb = parseVersionParts(b);
    const len = Math.max(pa.length, pb.length, 3);
    for (let i = 0; i < len; i++) {
      const av = pa[i] || 0;
      const bv = pb[i] || 0;
      if (av > bv) return 1;
      if (av < bv) return -1;
    }
    return 0;
  }

  function parseChangelog(body) {
    const raw = String(body || '').replace(/\r\n/g, '\n').trim();
    if (!raw) return ['Yeni sürüm hazır.'];
    const items = [];
    raw.split('\n').forEach((line) => {
      let clean = line.trim();
      if (!clean) return;
      clean = clean.replace(/^#{1,6}\s+/, '');
      clean = clean.replace(/^[-*•]\s+/, '');
      clean = clean.replace(/\*\*([^*]+)\*\*/g, '$1');
      clean = clean.replace(/`([^`]+)`/g, '$1');
      clean = clean.trim();
      if (clean) items.push(clean);
    });
    return items.length ? items : ['Yeni sürüm hazır.'];
  }

  function formatBytes(bytes) {
    const n = Number(bytes) || 0;
    if (n <= 0) return '';
    if (n >= 1048576) return (n / 1048576).toFixed(1).replace('.', ',') + ' MB';
    return Math.round(n / 1024) + ' KB';
  }

  function formatReleaseDate(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  }

  function toast(msg) {
    if (Dongu.App && typeof Dongu.App.toast === 'function') {
      Dongu.App.toast(msg);
    }
  }

  async function checkForUpdates(opts) {
    const manual = Boolean(opts && opts.manual);
    if (state.checking) return getStatus();

    const currentVer = getCurrentVersion();
    state = Object.assign({}, state, {
      checking: true,
      currentVersion: currentVer,
      error: ''
    });
    notify();

    let ctrl = null;
    let timer = null;
    try {
      if (typeof AbortController !== 'undefined') {
        ctrl = new AbortController();
        timer = setTimeout(() => ctrl.abort(), 9000);
      }
      const res = await global.fetch(LATEST_API, {
        headers: { Accept: 'application/vnd.github+json' },
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      });
      if (timer) clearTimeout(timer);

      if (!res.ok) {
        throw new Error('HTTP ' + res.status);
      }
      const data = await res.json();
      const rawTag = String(data.tag_name || '').trim();
      const latestVer = rawTag.replace(/^[vV]/, '').trim();
      if (!latestVer) throw new Error('Sürüm bilgisi alınamadı');

      const assets = Array.isArray(data.assets) ? data.assets : [];
      const matched = assets.find((a) => a && a.name === ASSET_NAME);
      const releaseUrl = data.html_url || RELEASES_URL;
      const downloadUrl = (matched && matched.browser_download_url) ? matched.browser_download_url : releaseUrl;
      const hasUpdate = compareVersions(latestVer, currentVer) > 0;

      state = {
        checking: false,
        checked: true,
        hasUpdate: hasUpdate,
        currentVersion: currentVer,
        latestVersion: latestVer,
        title: String(data.name || ('Döngü v' + latestVer)),
        notes: parseChangelog(data.body),
        publishedAt: formatReleaseDate(data.published_at),
        downloadUrl: downloadUrl,
        releaseUrl: releaseUrl,
        assetName: matched ? matched.name : ASSET_NAME,
        assetSize: matched ? Number(matched.size) || 0 : 0,
        error: ''
      };
      notify();

      if (manual) {
        if (hasUpdate) {
          toast('Yeni sürüm hazır: v' + latestVer);
          openModal();
        } else {
          toast('Uygulama güncel (v' + currentVer + ').');
        }
      }
    } catch (err) {
      if (timer) clearTimeout(timer);
      state = Object.assign({}, state, {
        checking: false,
        checked: true,
        error: 'Güncelleme kontrol edilemedi. İnternet bağlantınızı kontrol edin.'
      });
      notify();
      if (manual) toast(state.error);
    }
    return getStatus();
  }

  function startDownload() {
    const url = state.downloadUrl || state.releaseUrl || RELEASES_URL;
    if (global.AndroidBridge && typeof global.AndroidBridge.openExternalUrl === 'function') {
      try {
        global.AndroidBridge.openExternalUrl(url);
        toast('APK indiriliyor... İndirme bitince dokunup kurabilirsiniz.');
        closeModal();
        return;
      } catch (e) {}
    }
    try {
      global.open(url, '_blank', 'noopener');
      toast('İndirme sayfası açıldı.');
    } catch (e) {
      toast('Bağlantı açılamadı.');
    }
    closeModal();
  }

  function renderModal() {
    const root = document.getElementById('update-modal-root');
    if (!root) return;

    const sizeText = formatBytes(state.assetSize);
    const metaParts = [];
    if (state.publishedAt) metaParts.push(esc(state.publishedAt));
    if (sizeText) metaParts.push(esc(state.assetName + ' · ' + sizeText));

    const notesHTML = (state.notes.length ? state.notes : ['Yeni sürüm hazır.'])
      .map((line) => '<li>' + esc(line) + '</li>')
      .join('');

    root.innerHTML =
      '<div class="modal-overlay" data-update-action="backdrop">' +
      '<div class="modal-panel update-modal-panel" role="dialog" aria-modal="true" aria-labelledby="update-modal-title">' +
      '<div class="modal-grabber-zone" aria-hidden="true"><div class="modal-grabber"></div></div>' +
      '<div class="modal-header">' +
      '<div>' +
      '<h2 class="modal-title" id="update-modal-title">' + (state.hasUpdate ? 'Yeni Güncelleme Mevcut' : 'Sürüm Bilgisi') + '</h2>' +
      '<div class="update-meta-row">' +
      '<span class="update-ver-pill">v' + esc(state.currentVersion) + '</span>' +
      (state.latestVersion
        ? '<span class="text-muted">→</span><span class="update-ver-pill is-new">v' + esc(state.latestVersion) + '</span>'
        : '') +
      '</div>' +
      '</div>' +
      '<button type="button" class="btn-icon" data-update-action="close" aria-label="Kapat">' +
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>' +
      '</button>' +
      '</div>' +
      '<div class="modal-body stack">' +
      (metaParts.length ? '<p class="text-muted" style="font-size:12px;">' + metaParts.join(' · ') + '</p>' : '') +
      '<div class="update-notes-box">' +
      '<div class="update-notes-title">Neler Güncellendi?</div>' +
      '<ul class="update-notes-list">' + notesHTML + '</ul>' +
      '</div>' +
      '<p class="field-hint">İndirme tarayıcıda başlar. İndirme bitince <strong>' + esc(ASSET_NAME) + '</strong> dosyasına dokunarak verileriniz silinmeden güncelleyebilirsiniz.</p>' +
      '</div>' +
      '<div class="modal-footer">' +
      '<button type="button" class="btn btn-secondary btn-sm" data-update-action="close">Daha Sonra</button>' +
      (state.hasUpdate
        ? '<button type="button" class="btn btn-primary btn-sm" data-update-action="download">İndir ve Güncelle</button>'
        : '') +
      '</div>' +
      '</div>' +
      '</div>';
    root.setAttribute('aria-hidden', 'false');
    requestAnimationFrame(() => {
      const ov = root.querySelector('.modal-overlay');
      if (ov && modalOpen) ov.classList.add('open');
    });
  }

  function openModal() {
    modalOpen = true;
    renderModal();
  }

  function closeModal() {
    modalOpen = false;
    const root = document.getElementById('update-modal-root');
    if (!root) return;
    const ov = root.querySelector('.modal-overlay');
    if (ov) ov.classList.remove('open');
    setTimeout(() => {
      if (!modalOpen) {
        root.innerHTML = '';
        root.setAttribute('aria-hidden', 'true');
      }
    }, 190);
  }

  function isModalOpen() {
    return modalOpen;
  }

  function bindModalEvents() {
    if (bound) return;
    const root = document.getElementById('update-modal-root');
    if (!root) return;
    bound = true;
    root.addEventListener('click', (e) => {
      if (e.target && e.target.getAttribute('data-update-action') === 'backdrop') {
        closeModal();
        return;
      }
      const btn = e.target.closest('[data-update-action]');
      if (!btn) return;
      const action = btn.getAttribute('data-update-action');
      if (action === 'close') closeModal();
      else if (action === 'download') startDownload();
    });
  }

  function init() {
    bindModalEvents();
    setTimeout(() => {
      checkForUpdates({ manual: false });
    }, 1500);
  }

  Dongu.Updater = {
    PLATFORM: PLATFORM,
    getStatus: getStatus,
    getCurrentVersion: getCurrentVersion,
    onChange: onChange,
    checkForUpdates: checkForUpdates,
    openModal: openModal,
    closeModal: closeModal,
    isModalOpen: isModalOpen,
    startDownload: startDownload,
    formatBytes: formatBytes,
    init: init
  };
})(window);
