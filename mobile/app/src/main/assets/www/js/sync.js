(function (global) {
  'use strict';

  const Dongu = (global.Dongu = global.Dongu || {});

  const SUPABASE_URL = 'https://gplpdfxvnirfnvfbpgxo.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_Wo1TQg5QZ4WDXpxf-i_cNA_xXa2rfJA';
  const SESSION_KEY = 'dongu_sync_session_v1';

  let session = null;
  let status = {
    state: 'idle', // idle | syncing | synced | error | offline
    lastSyncedAt: 0,
    error: '',
    notice: ''
  };
  let inFlight = null;
  let pushTimer = null;
  let pollTimer = null;
  const listeners = [];

  function hasNativeSessionBridge() {
    return Boolean(
      global.AndroidBridge &&
      typeof global.AndroidBridge.loadSyncSession === 'function' &&
      typeof global.AndroidBridge.saveSyncSession === 'function'
    );
  }

  function loadSession() {
    try {
      let raw = '';
      if (hasNativeSessionBridge()) {
        raw = global.AndroidBridge.loadSyncSession() || '';
      }
      if (!raw) {
        raw = global.localStorage.getItem(SESSION_KEY) || '';
      }
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !parsed.access_token || !parsed.user || !parsed.user.id) return null;
      return parsed;
    } catch (e) {
      return null;
    }
  }

  function saveSession(next) {
    session = next || null;
    const serialized = session ? JSON.stringify(session) : '';
    if (hasNativeSessionBridge()) {
      try { global.AndroidBridge.saveSyncSession(serialized); } catch (e) {}
    }
    try {
      if (session) {
        global.localStorage.setItem(SESSION_KEY, serialized);
      } else {
        global.localStorage.removeItem(SESSION_KEY);
      }
    } catch (e) {}
  }

  function normalizeSession(data) {
    if (!data || !data.access_token || !data.user || !data.user.id) return null;
    const expiresIn = Number(data.expires_in) || 3600;
    const expiresAt = Number(data.expires_at) || Math.floor(Date.now() / 1000) + expiresIn;
    return {
      access_token: String(data.access_token),
      refresh_token: String(data.refresh_token || ''),
      expires_at: expiresAt,
      user: {
        id: String(data.user.id),
        email: String(data.user.email || '')
      }
    };
  }

  function emitStatus() {
    const snap = getStatus();
    for (let i = 0; i < listeners.length; i++) {
      try { listeners[i](snap); } catch (e) {}
    }
  }

  function setStatus(patch) {
    status = Object.assign({}, status, patch);
    emitStatus();
  }

  function getStatus() {
    return {
      signedIn: Boolean(session && session.access_token && session.user && session.user.id),
      email: session && session.user ? session.user.email : '',
      state: status.state,
      lastSyncedAt: status.lastSyncedAt,
      error: status.error,
      notice: status.notice
    };
  }

  function onStatusChange(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function unsubscribe() {
      const idx = listeners.indexOf(fn);
      if (idx >= 0) listeners.splice(idx, 1);
    };
  }

  function authHeaders(accessToken, extra) {
    const headers = {
      'Content-Type': 'application/json',
      apikey: SUPABASE_KEY,
      Authorization: 'Bearer ' + (accessToken || SUPABASE_KEY)
    };
    if (extra) {
      for (const k in extra) {
        if (Object.prototype.hasOwnProperty.call(extra, k)) headers[k] = extra[k];
      }
    }
    return headers;
  }

  function mapAuthError(msg) {
    const text = String(msg || '');
    const lower = text.toLowerCase();
    if (lower.includes('invalid login credentials')) return 'E-posta veya şifre hatalı.';
    if (lower.includes('email not confirmed')) return 'Önce e-postanıza gelen doğrulama bağlantısına tıklayın.';
    if (lower.includes('user already registered') || lower.includes('already exists')) return 'Bu e-posta zaten kayıtlı. Giriş Yap sekmesini kullanın.';
    if (lower.includes('password should be at least')) return 'Şifre en az 6 karakter olmalıdır.';
    if (lower.includes('rate limit') || lower.includes('too many')) return 'Çok fazla deneme yapıldı. Biraz bekleyip tekrar deneyin.';
    if (lower.includes('invalid format') || lower.includes('unable to validate email')) return 'Geçerli bir e-posta adresi girin.';
    if (lower.includes('failed to fetch') || lower.includes('networkerror')) return 'İnternet bağlantısı kurulamadı.';
    return text || 'İşlem sırasında bir hata oluştu.';
  }

  async function refreshSession() {
    if (!session || !session.refresh_token) return false;
    try {
      const res = await global.fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: authHeaders(null),
        body: JSON.stringify({ refresh_token: session.refresh_token })
      });
      if (!res.ok) return false;
      const data = await res.json();
      const next = normalizeSession(data);
      if (!next) return false;
      saveSession(next);
      return true;
    } catch (e) {
      return false;
    }
  }

  async function ensureFreshSession() {
    if (!session || !session.access_token) return false;
    const nowSec = Math.floor(Date.now() / 1000);
    if (session.expires_at && session.expires_at - nowSec < 90) {
      const refreshed = await refreshSession();
      if (!refreshed) {
        if (global.navigator && global.navigator.onLine === false) {
          setStatus({ state: 'offline', error: '' });
          return false;
        }
        return false;
      }
    }
    return true;
  }

  async function signUp(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setStatus({ error: 'Geçerli bir e-posta adresi girin.', notice: '' });
      return { ok: false, error: 'Geçerli bir e-posta adresi girin.' };
    }
    if (cleanPass.length < 6) {
      setStatus({ error: 'Şifre en az 6 karakter olmalıdır.', notice: '' });
      return { ok: false, error: 'Şifre en az 6 karakter olmalıdır.' };
    }

    setStatus({ state: 'syncing', error: '', notice: '' });
    try {
      const res = await global.fetch(SUPABASE_URL + '/auth/v1/signup', {
        method: 'POST',
        headers: authHeaders(null),
        body: JSON.stringify({ email: cleanEmail, password: cleanPass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = mapAuthError(data.msg || data.error_description || data.message || data.error);
        setStatus({ state: 'error', error: errMsg, notice: '' });
        return { ok: false, error: errMsg };
      }

      const next = normalizeSession(data);
      if (next) {
        saveSession(next);
        setStatus({ state: 'synced', error: '', notice: '' });
        await syncNow({ silent: true });
        return { ok: true, needsConfirmation: false };
      }

      const confirmMsg = 'Doğrulama e-postası gönderildi. E-postadaki bağlantıyı onayladıktan sonra Giriş Yap sekmesinden giriş yapın.';
      setStatus({ state: 'idle', error: '', notice: confirmMsg });
      return { ok: true, needsConfirmation: true };
    } catch (e) {
      const errMsg = mapAuthError(e && e.message);
      setStatus({ state: 'error', error: errMsg, notice: '' });
      return { ok: false, error: errMsg };
    }
  }

  async function signIn(email, password) {
    const cleanEmail = String(email || '').trim().toLowerCase();
    const cleanPass = String(password || '');
    if (!cleanEmail || !cleanPass) {
      setStatus({ error: 'E-posta ve şifre gerekli.', notice: '' });
      return { ok: false, error: 'E-posta ve şifre gerekli.' };
    }

    setStatus({ state: 'syncing', error: '', notice: '' });
    try {
      const res = await global.fetch(SUPABASE_URL + '/auth/v1/token?grant_type=password', {
        method: 'POST',
        headers: authHeaders(null),
        body: JSON.stringify({ email: cleanEmail, password: cleanPass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = mapAuthError(data.msg || data.error_description || data.message || data.error);
        setStatus({ state: 'error', error: errMsg, notice: '' });
        return { ok: false, error: errMsg };
      }

      const next = normalizeSession(data);
      if (!next) {
        setStatus({ state: 'error', error: 'Oturum açılamadı.', notice: '' });
        return { ok: false, error: 'Oturum açılamadı.' };
      }

      saveSession(next);
      setStatus({ state: 'syncing', error: '', notice: '' });
      await syncNow({ silent: false });
      return { ok: true };
    } catch (e) {
      const errMsg = mapAuthError(e && e.message);
      setStatus({ state: 'error', error: errMsg, notice: '' });
      return { ok: false, error: errMsg };
    }
  }

  async function signOut() {
    if (pushTimer) {
      clearTimeout(pushTimer);
      pushTimer = null;
    }
    const token = session && session.access_token;
    saveSession(null);
    setStatus({ state: 'idle', lastSyncedAt: 0, error: '', notice: '' });
    if (token) {
      try {
        await global.fetch(SUPABASE_URL + '/auth/v1/logout', {
          method: 'POST',
          headers: authHeaders(token)
        });
      } catch (e) {}
    }
  }

  async function performSync(isRetry) {
    if (!session || !session.access_token || !session.user) return { ok: false };
    if (global.navigator && global.navigator.onLine === false) {
      setStatus({ state: 'offline', error: '' });
      return { ok: false, offline: true };
    }

    const fresh = await ensureFreshSession();
    if (!fresh) {
      if (global.navigator && global.navigator.onLine === false) {
        setStatus({ state: 'offline', error: '' });
        return { ok: false, offline: true };
      }
      saveSession(null);
      setStatus({ state: 'error', error: 'Oturum süresi doldu, tekrar giriş yapın.', notice: '' });
      return { ok: false, authExpired: true };
    }

    setStatus({ state: 'syncing', error: '' });
    const uid = encodeURIComponent(session.user.id);

    try {
      const getRes = await global.fetch(
        SUPABASE_URL + '/rest/v1/user_sync_state?select=payload,client_updated_at&user_id=eq.' + uid,
        {
          method: 'GET',
          headers: authHeaders(session.access_token, { Accept: 'application/json' })
        }
      );

      if (getRes.status === 401 && !isRetry) {
        const refreshed = await refreshSession();
        if (refreshed) return performSync(true);
        saveSession(null);
        setStatus({ state: 'error', error: 'Oturum süresi doldu, tekrar giriş yapın.', notice: '' });
        return { ok: false, authExpired: true };
      }

      if (!getRes.ok) {
        const errBody = await getRes.text().catch(() => '');
        setStatus({ state: 'error', error: 'Sunucu hatası (' + getRes.status + '): ' + (errBody.slice(0, 80) || 'Eşitleme başarısız.') });
        return { ok: false };
      }

      const rows = await getRes.json();
      let remoteChanged = false;
      if (Array.isArray(rows) && rows.length > 0 && rows[0] && rows[0].payload) {
        const mergeRes = Dongu.Store.mergeRemotePayload(rows[0].payload);
        remoteChanged = Boolean(mergeRes && mergeRes.changed);
      }

      const payload = Dongu.Store.getSyncPayload();
      const postRes = await global.fetch(
        SUPABASE_URL + '/rest/v1/user_sync_state?on_conflict=user_id',
        {
          method: 'POST',
          headers: authHeaders(session.access_token, {
            Prefer: 'resolution=merge-duplicates,return=minimal'
          }),
          body: JSON.stringify({
            user_id: session.user.id,
            payload: payload,
            client_updated_at: new Date().toISOString()
          })
        }
      );

      if (postRes.status === 401 && !isRetry) {
        const refreshed = await refreshSession();
        if (refreshed) return performSync(true);
        saveSession(null);
        setStatus({ state: 'error', error: 'Oturum süresi doldu, tekrar giriş yapın.', notice: '' });
        return { ok: false, authExpired: true };
      }

      if (!postRes.ok) {
        setStatus({ state: 'error', error: 'Veri gönderilemedi (' + postRes.status + ').' });
        return { ok: false };
      }

      setStatus({ state: 'synced', lastSyncedAt: Date.now(), error: '', notice: '' });
      return { ok: true, remoteChanged: remoteChanged };
    } catch (e) {
      const offline = global.navigator && global.navigator.onLine === false;
      setStatus({
        state: offline ? 'offline' : 'error',
        error: offline ? '' : 'Bağlantı kurulamadı. İnternet erişiminizi kontrol edin.'
      });
      return { ok: false };
    }
  }

  function syncNow(opts) {
    if (!session || !session.access_token) return Promise.resolve({ ok: false });
    if (inFlight) return inFlight;
    const quiet = opts && opts.silent;
    inFlight = performSync(false).then((res) => {
      inFlight = null;
      if (!quiet && Dongu.App && typeof Dongu.App.toast === 'function') {
        if (res && res.ok) Dongu.App.toast('Bulut senkronizasyonu tamamlandı.');
        else if (res && res.offline) Dongu.App.toast('Çevrimdışısınız. İnternet gelince eşitlenir.');
      }
      return res;
    }, () => {
      inFlight = null;
      return { ok: false };
    });
    return inFlight;
  }

  function schedulePush() {
    if (!session || !session.access_token) return;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = null;
      syncNow({ silent: true });
    }, 1200);
  }

  function init() {
    session = loadSession();
    global.addEventListener('online', () => {
      if (session) syncNow({ silent: true });
    });
    global.addEventListener('focus', () => {
      if (session) syncNow({ silent: true });
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && session) {
        syncNow({ silent: true });
      }
    });

    if (pollTimer) clearInterval(pollTimer);
    pollTimer = setInterval(() => {
      if (session && document.visibilityState === 'visible') {
        syncNow({ silent: true });
      }
    }, 30000);

    if (session) {
      syncNow({ silent: true });
    }
  }

  Dongu.Sync = {
    getStatus: getStatus,
    onStatusChange: onStatusChange,
    signUp: signUp,
    signIn: signIn,
    signOut: signOut,
    syncNow: syncNow,
    schedulePush: schedulePush,
    init: init
  };
})(window);
