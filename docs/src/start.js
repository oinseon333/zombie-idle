// Start screen: crayon title, a city scene with the hero and a zombie, and the login buttons.
const L_ = (ko, en) => L(ko, en);   // L is shadowed by the layer list inside scene()
window.Start = {
  // Draw one rig (all parts in their standing pose) onto ctx, feet at (x, y).
  figure(ctx, id, x, y, scale, flip, weaponId) {
    const R = ArtCache.rig(id), L = RIG_LAYOUT[R.kind], m = R.m;
    ctx.save(); ctx.translate(x, y); ctx.scale(flip ? -scale : scale, scale);
    ctx.drawImage(Art.shadow(), -60 * m, -14 * m, 120 * m, 28 * m);
    for (const n of RIG_ORDER) {
      const pn = n.startsWith('leg') ? 'leg' : n, p = R.v[0].parts[pn], [px, py, r] = L[n];
      ctx.save(); ctx.translate(px * m, py * m); ctx.rotate(r); ctx.drawImage(p.c, -p.ax, -p.ay); ctx.restore();
      if (n === 'armF' && weaponId) {
        const w = ArtCache.weapon(Art.weaponKind(weaponId))[0];
        ctx.save(); ctx.translate(px * m + 34 * Math.cos(r), py * m + 34 * Math.sin(r)); ctx.rotate(Art.weaponKind(weaponId) === 'cross' ? -Math.PI / 2 : r); ctx.drawImage(w.c, -w.ax, -w.ay); ctx.restore();
      }
    }
    ctx.restore();
  },

  scene() {
    const c = Crayon.canvas(720, 1350), ctx = c.getContext('2d');
    const L = Art.themeLayers('city', false);
    // Tall like a phone screen: sky colour above, the scene in the middle, the street sheet continuing down.
    ctx.drawImage(L.sky, 0, 0, 720, 2, 0, 0, 720, 290);
    for (const k of ['sky', 'far', 'mid', 'ground']) ctx.drawImage(L[k], 0, 280);
    ctx.drawImage(L.ground, 0, 600, 720, 10, 0, 895, 720, 455);
    // Just the hero and one zombie, at in-game size, facing each other.
    this.figure(ctx, 'p:' + ASSETS.heroSkin, 250, 790, 0.58, false, 'guna_m4');
    this.figure(ctx, 'z:z1', 480, 796, 0.58, false);
    // Title cut out of paper, with a soft shadow.
    const t = Crayon.canvas(720, 280), tg = t.getContext('2d');
    Crayon.text(tg, L_('크레용', 'CRAYON'), 360, 110, 78, '#f5c542', { align: 'center', stroke: '#2a1d10' });
    Crayon.text(tg, L_('좀비 시티', 'ZOMBIE CITY'), 360, 215, LANG === 'ko' ? 96 : 88, '#8fd45a', { align: 'center', stroke: '#2a1d10' });
    const pc = Paper.cut(t, 8, 4, 10); ctx.drawImage(pc.c, -pc.pad, 20 - pc.pad);
    return c.toDataURL();
  },

  show(onStart) {
    const el = document.createElement('div');
    el.id = 'start';
    el.style.backgroundImage = `url(${this.scene()})`;
    document.getElementById('app').appendChild(el);
    const s = Auth.session, logged = s && (s.mode === 'guest' || Auth.isAccount());
    const btn = (id, cls, label) => `<button id="${id}" class="sbtn ${cls}">${label}</button>`;
    el.innerHTML = `<div class="sbox">${logged
      ? `<div class="slabel">${Auth.label()}</div>${btn('stGo', 'go', L('시작하기', 'Play'))}<a id="stSwitch" class="slink">${L('계정 바꾸기', 'Switch account')}</a>`
      : (Auth.ready() ? btn('stKakao', 'kakao', '<b>💬</b> 카카오로 시작하기') + btn('stGoogle', 'google', '<b>G</b> Google로 시작하기') : '') + btn('stGuest', 'guest', Auth.ready() ? L('게스트로 시작', 'Play as guest') : L('시작하기', 'Play'))}</div>`;
    const $ = id => document.getElementById(id);
    const go = async () => { Sound.unlock(); Sound.play('click'); el.querySelector('.sbox').innerHTML = `<div class="slabel">${L('불러오는 중...', 'Loading...')}</div>`; await onStart(); el.remove(); };
    const login = p => { if (!Auth.signIn(p)) { UI_toast(L('로그인 설정이 아직 안 되어 있어요. 게스트로 시작해 주세요.', 'Login is not set up yet. Please play as a guest.')); } };
    if (logged && !Auth.ready()) { $('stGo').onclick = go; $('stSwitch').remove(); }
    else if (logged) { $('stGo').onclick = go; $('stSwitch').onclick = () => { Auth.signOut(); el.remove(); this.show(onStart); }; }
    else { if (Auth.ready()) { $('stKakao').onclick = () => login('kakao'); $('stGoogle').onclick = () => login('google'); } $('stGuest').onclick = () => { Auth.guest(); go(); }; }
  },
};

function UI_toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(UI_toast.t); UI_toast.t = setTimeout(() => t.classList.remove('show'), 2600);
}

// Pick which save to play: the cloud copy if it is newer than this device's, then keep the cloud up to date.
async function syncSaveOnStart() {
  if (!Auth.isAccount()) return;
  const cloud = await Auth.cloudLoad().catch(() => null);
  const local = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null');
  if (cloud && cloud.data && (!local || (cloud.data.lastSeen || 0) > (local.lastSeen || 0))) localStorage.setItem(SAVE_KEY, JSON.stringify(cloud.data));
  else if (local) await Auth.cloudSave(local);
}
