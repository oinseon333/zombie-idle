// Accounts: Kakao / Google login through Supabase Auth, plus cloud save. Guest mode needs none of this.
// It talks to Supabase with plain fetch calls, so no extra library is loaded.
window.Auth = (() => {
  const KEY = 'zombie-auth-v1';
  const cfg = () => window.CONFIG || {};
  const ready = () => window.PLATFORM !== 'crazygames' && !!(cfg().SUPABASE_URL && cfg().SUPABASE_ANON_KEY);   // no outside logins on CrazyGames
  let sess = JSON.parse(localStorage.getItem(KEY) || 'null');   // { access_token, refresh_token, expires_at, user, mode }
  const store = () => localStorage.setItem(KEY, JSON.stringify(sess));

  const headers = (json = true) => Object.assign({ apikey: cfg().SUPABASE_ANON_KEY, Authorization: 'Bearer ' + (sess && sess.access_token) },
    json ? { 'Content-Type': 'application/json' } : {});

  // After Kakao/Google login, Supabase sends the player back with the tokens in the address (#access_token=...).
  async function handleRedirect() {
    if (!location.hash.includes('access_token=')) return false;
    const p = new URLSearchParams(location.hash.slice(1));
    history.replaceState(null, '', location.pathname + location.search);
    sess = { access_token: p.get('access_token'), refresh_token: p.get('refresh_token'),
      expires_at: Date.now() + (+p.get('expires_in') || 3600) * 1000, mode: 'account' };
    try {
      const r = await fetch(cfg().SUPABASE_URL + '/auth/v1/user', { headers: headers(false) });
      if (!r.ok) throw new Error('user ' + r.status);
      sess.user = await r.json();
      store();
      return true;
    } catch (e) { console.warn('login failed', e); sess = null; store(); return false; }
  }

  function signIn(provider) {
    if (!ready()) return false;
    const back = location.origin + location.pathname;
    location.href = `${cfg().SUPABASE_URL}/auth/v1/authorize?provider=${provider}&redirect_to=${encodeURIComponent(back)}`;
    return true;
  }
  function guest() { sess = { mode: 'guest' }; store(); }
  function signOut() { sess = null; store(); }

  async function refresh() {
    if (!sess || !sess.refresh_token) return false;
    const r = await fetch(cfg().SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: cfg().SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: sess.refresh_token }) });
    if (!r.ok) return false;
    const d = await r.json();
    Object.assign(sess, { access_token: d.access_token, refresh_token: d.refresh_token, expires_at: Date.now() + d.expires_in * 1000 });
    if (d.user) sess.user = d.user;
    store();
    return true;
  }
  async function call(path, opt = {}) {
    if (sess.expires_at - Date.now() < 60e3) await refresh();
    let r = await fetch(cfg().SUPABASE_URL + path, Object.assign({ headers: headers() }, opt));
    if (r.status === 401 && await refresh()) r = await fetch(cfg().SUPABASE_URL + path, Object.assign({ headers: headers() }, opt));
    return r;
  }

  // ---------- cloud save (table "saves": user_id, data, updated_at) ----------
  const isAccount = () => ready() && sess && sess.mode === 'account' && sess.user;
  async function cloudLoad() {
    if (!isAccount()) return null;
    const r = await call(`/rest/v1/saves?user_id=eq.${sess.user.id}&select=data,updated_at`);
    if (!r.ok) return null;
    const rows = await r.json();
    return rows[0] || null;
  }
  let saving = false;
  async function cloudSave(data, keepalive = false) {
    if (!isAccount() || saving) return false;
    saving = true;
    try {
      const r = await call('/rest/v1/saves', { method: 'POST', keepalive,
        headers: Object.assign(headers(), { Prefer: 'resolution=merge-duplicates' }),
        body: JSON.stringify({ user_id: sess.user.id, data, updated_at: new Date().toISOString() }) });
      return r.ok;
    } catch (e) { return false; } finally { saving = false; }
  }

  function label() {
    if (!sess) return L('로그인 안 함', 'Not signed in');
    if (sess.mode === 'guest') return L('게스트 (이 기기에만 저장)', 'Guest (saved on this device)');
    const u = sess.user || {}, m = u.user_metadata || {}, prov = (u.app_metadata || {}).provider;
    return `${prov === 'kakao' ? 'Kakao' : prov === 'google' ? 'Google' : ''} · ${m.name || m.full_name || m.nickname || u.email || L('내 계정', 'My account')}`;
  }

  return { ready, handleRedirect, signIn, guest, signOut, cloudLoad, cloudSave, isAccount, label, get session() { return sess; } };
})();
