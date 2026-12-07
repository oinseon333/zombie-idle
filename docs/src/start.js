// Start screen: crayon title, a city scene with the hero and a zombie, and the login buttons.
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
        const w = Art.weapon(Art.weaponKind(weaponId), 501);
        ctx.save(); ctx.translate(px * m + 34 * Math.cos(r), py * m + 34 * Math.sin(r)); ctx.rotate(r); ctx.drawImage(w.c, -w.ax, -w.ay); ctx.restore();
      }
    }
    ctx.restore();
  },

  scene() {
    const c = Crayon.canvas(720, 1350), ctx = c.getContext('2d');
    const bg = Art.background('plaza', 720, 620, 23);
    ctx.fillStyle = '#2b2622'; ctx.fillRect(0, 0, 720, 1350);   // tall like a phone screen, so it is not stretched
    ctx.drawImage(bg, 0, 280, 720, 620);
    ctx.fillStyle = '#5b5248'; ctx.fillRect(0, 900, 720, 450);   // street continues down
    Crayon.setSeed(77);
    for (let i = 0; i < 9; i++) Crayon.line(ctx, [[i * 90 + 10, 980], [i * 90 + 60, 980]], '#e9dfc8', 6, false);
    // Everyone at in-game size: the hero and all companions on the left, every zombie, elite and boss on the right.
    const F = [['p:' + ASSETS.heroSkin, 176, 826, 0.58, 'guna_m4'],
      ...BAL.companions.map((c, i) => ['p:' + c.skin, [141, 221, 114, 238, 86, 60][i], [810, 814, 838, 840, 806, 832][i], 0.52, c.weapon]),
      ['z:b1', 455, 772, 0.38], ['z:b2', 565, 766, 0.38], ['z:b3', 670, 774, 0.38],
      ['z:e1', 405, 796, 0.66], ['z:e2', 515, 792, 0.66], ['z:e3', 620, 798, 0.66],
      ...['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8'].map((z, i) => ['z:' + z, 345 + i * 46, i % 2 ? 844 : 820, 0.58])];
    F.sort((a, b) => a[2] - b[2]).forEach(([id, x, y, sc, w]) => this.figure(ctx, id, x, y, sc, false, w));
    // Title: two crayon lines with a thick dark outline.
    Crayon.text(ctx, L('크레용', 'CRAYON'), 360, 130, 78, '#f5c542', { align: 'center', stroke: '#2a1d10' });
    Crayon.text(ctx, L('좀비 시티', 'ZOMBIE CITY'), 360, 235, LANG === 'ko' ? 96 : 88, '#8fd45a', { align: 'center', stroke: '#2a1d10' });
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
