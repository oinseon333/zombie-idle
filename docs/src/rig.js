// Character rigs built from crayon parts, plus a cache that turns drawings into Phaser textures and menu images.
window.ArtCache = {
  rigs: {}, weapons: {},
  hash(s) { let h = 7; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 9973; return h; },
  // id: 'p:<person>' or 'z:<zombie>'. Two drawings per rig (v0, v1) make the crayon lines "boil".
  rig(id) {
    if (this.rigs[id]) return this.rigs[id];
    const [t, k] = id.split(':'), h = this.hash(k) * 10;
    const make = v => t === 'p' ? Art.person(Art.PEOPLE[k] || Art.PEOPLE.soldier, h + v + 1)
      : Art.zombie(Art.ZOMBIES[k] || Art.ZOMBIES.z1, h + v + 1, k[0] === 'b' ? 2 : 1);
    // Paper cut-outs don't "boil": one drawing, each part cut out of coated paper (white margin + thickness).
    const v0 = make(0);
    for (const k of Object.keys(v0.parts)) { const p = v0.parts[k], r = Paper.cut(p.c, 6, 3); v0.parts[k] = { c: r.c, ax: p.ax + r.pad, ay: p.ay + r.pad }; }
    return (this.rigs[id] = { kind: v0.kind, m: v0.m || 1, v: [v0, v0] });
  },
  weapon(kind) {
    if (this.weapons[kind]) return this.weapons[kind];
    const w = Art.weapon(kind, 501), r = w.c.width > 2 ? Paper.cut(w.c, 4, 2) : { c: w.c, pad: 0 }, pw = { c: r.c, ax: w.ax + r.pad, ay: w.ay + r.pad };
    return (this.weapons[kind] = [pw, pw]);
  },
  // Register a canvas as a Phaser texture once (textures are shared by all scenes).
  tex(scene, key, make) { if (!scene.textures.exists(key)) scene.textures.addCanvas(key, make()); return key; },

  // Replace every menu image path with a crayon drawing (data URL).
  install() {
    const url = c => c.toDataURL();
    const I = (n, s = 64) => url(Art.icon(s, n));
    ASSETS.ui = {
      gold: I('gold'), gem: I('gem'), up: I('up'), idle: I('idle'), chest: I('chest'), close: I('close'), check: I('check'),
      badgeGun: I('badgeGun'), badgeMelee: I('badgeMelee'),
      btnYellow: url(Art.button(240, 90, '#f5c542', 1)), btnGray: url(Art.button(240, 90, '#b3a893', 2)),
      btnGreen: url(Art.button(240, 90, '#8fd45a', 3)), btnOrange: url(Art.button(240, 90, '#f59e4a', 4)),
      btnTab: url(Art.button(240, 90, '#6e5a45', 5)),
      // Each tab has its own colour.
      tab_stat: url(Art.button(240, 90, '#f5c542', 11)), tab_gem: url(Art.button(240, 90, '#b77ae8', 12)), tab_comp: url(Art.button(240, 90, '#5ab4ee', 13)),
      tab_rebirth: url(Art.button(240, 90, '#f0705e', 14)), tab_mode: url(Art.button(240, 90, '#66cc6e', 15)),
      panel: url(Art.panel(720, 150)), pill: url(Art.button(220, 60, '#fbf5e6', 6)), bar: url(Art.bar()),
    };
    for (const k of Object.keys(ASSETS.items)) ASSETS.items[k] = I(k, 96);
    for (const k of Object.keys(ASSETS.modes)) ASSETS.modes[k] = I(k, 96);
    for (const k of Object.keys(ASSETS.portraits)) ASSETS.portraits[k] = url(Art.portrait(k === 'hero' ? ASSETS.heroSkin : k));
  },
};

// Part layout: [x, y, rotation] of each part relative to the feet, for scale 1.
const RIG_LAYOUT = {
  person: { armB: [-16, -92, -0.25], legB: [-10, -46, 0.05], legF: [10, -46, -0.05], body: [0, -40, 0], head: [2, -98, 0], armF: [6, -90, 0] },
  zombie: { armB: [12, -92, 0.12], legB: [-10, -46, 0], legF: [10, -46, 0], body: [0, -40, -0.08], head: [-6, -100, -0.12], armF: [-2, -88, -0.05] },
};
const RIG_ORDER = ['armB', 'legB', 'legF', 'body', 'head', 'armF'];

// A character: a Phaser container whose parts are moved every frame to play stand / walk / attack / hit / die.
// It answers the same calls the old skeleton objects did (play, addAnimation, timeScale, weapon).
class Rig extends Phaser.GameObjects.Container {
  constructor(scene, x, y, id, weaponId) {
    super(scene, x, y);
    scene.add.existing(this);
    scene.sys.updateList.add(this);
    this.id = id;
    this.R = ArtCache.rig(id);
    this.kind = this.R.kind; this.m = this.R.m;
    const s = ArtCache.tex(scene, 'fx_shadow', () => Art.shadow());
    this.add(scene.add.image(0, 2, s).setScale(0.62 * this.m, 0.7 * this.m));
    this.inner = new Phaser.GameObjects.Container(scene, 0, 0);
    this.add(this.inner);
    this.imgs = {}; this.keys = {};
    for (const name of RIG_ORDER) {
      const pn = name.startsWith('leg') ? 'leg' : name, p = this.R.v[0].parts[pn];
      const key = ArtCache.tex(scene, `${id}:${pn}`, () => p.c);
      this.keys[name] = [key, key];
      const img = scene.add.image(0, 0, this.keys[name][0]).setOrigin(p.ax / p.c.width, p.ay / p.c.height);
      this.imgs[name] = img; this.inner.add(img);
      if (name === 'armF' && this.kind === 'person') {
        this.wImg = scene.add.image(0, 0, '__DEFAULT').setVisible(false); this.inner.add(this.wImg);
        this.fImg = scene.add.image(0, 0, ArtCache.tex(scene, 'fx_flash', () => Art.flash())).setVisible(false); this.inner.add(this.fImg);
      }
    }
    this.timeScale = 1; this.clock = Math.random() * 10; this.boil = 0; this.v = 0; this.flashT = 0; this.tinted = false;
    this.st = { kind: 'stand', loop: true, t: 0 }; this._nx = null;
    this._weapon = null;
    if (weaponId) this.weapon = weaponId;
  }
  get weapon() { return this._weapon; }
  set weapon(id) {
    this._weapon = id;
    if (this.kind !== 'person') return;
    this.wk = Art.weaponKind(id); this.melee = !!id && id.startsWith('wq_');
    const w = ArtCache.weapon(this.wk);
    const wk = ArtCache.tex(this.scene, `w:${this.wk}`, () => w[0].c);
    this.wKeys = [wk, wk];
    this.wImg.setTexture(this.wKeys[0]).setOrigin(w[0].ax / w[0].c.width, w[0].ay / w[0].c.height).setVisible(this.wk !== 'none');
  }
  // How far above the feet the top of the head is, in screen pixels (for HP bars).
  headTop() {
    const [, hy] = RIG_LAYOUT[this.kind].head, hd = this.R.v[0].parts.head;
    return -(hy * this.m - hd.ay) * Math.abs(this.scaleY);
  }
  getAnimationList() { return ['stand', 'walk', 'attack', 'hit', 'die']; }
  play(name, loop) {
    const k = String(name).split('/').pop();
    this.st = { kind: k, loop: !!loop, t: 0 }; this._nx = null;
    if (k === 'hit') { this.flashT = 0.05; this.flap = 1; }
    return this;
  }
  addAnimation(track, name, loop) { this._nx = { kind: String(name).split('/').pop(), loop: !!loop, t: 0 }; }

  preUpdate(time, delta) {
    if (!this.active) return;
    const dt = (window.HITSTOP > 0 ? 0 : delta / 1000) * this.timeScale * (this.scene.gspeed || 1);
    this.clock += dt; this.st.t += dt;
    const st = this.st, s = st.t, T = this.clock, person = this.kind === 'person', m = this.m;
    const dur = { attack: person ? (this.wk === 'cross' ? 0.7 : this.melee ? 0.32 : 0.26) : 0.42, hit: 0.24 }[st.kind];
    if (!st.loop && dur && s >= dur) { this.st = this._nx || { kind: 'stand', loop: true, t: 0 }; this.st.t = 0; this._nx = null; }

    // Crayon "boil": swap between the two drawings.
    this.boil += dt;
    if (this.boil > 0.22) {
      this.boil = 0; this.v ^= 1;
      for (const n of RIG_ORDER) this.imgs[n].setTexture(this.keys[n][this.v]);
      if (this.wKeys && this.wk !== 'none') this.wImg.setTexture(this.wKeys[this.v]);
    }
    // Hit flash.
    if (this.flashT > 0) { this.flashT -= delta / 1000; if (!this.tinted) { this.tinted = true; for (const n of RIG_ORDER) this.imgs[n].setTintFill(0xffffff); } }
    else if (this.tinted) { this.tinted = false; for (const n of RIG_ORDER) this.imgs[n].clearTint(); }

    let bob = Math.sin(T * 3) * 2, sw = 0, armR = 0, armDx = 0, lean = 0, leanX = 0, rot = 0, flash = false;
    const k = this.st.kind, p = this.st.t;
    if (k === 'walk') { sw = Math.sin(T * 7) * 0.45; bob = Math.abs(Math.sin(T * 7)) * 3; }
    else if (k === 'attack') {
      if (!person) { const l = Math.sin(Math.min(1, p / 0.42) * Math.PI); armR = 0.45 * l; leanX = -10 * l; lean = -0.08 * l; }
      else if (this.wk === 'cross') { const l = Math.sin(Math.min(1, p / 0.7) * Math.PI); armR = -1.6 * l; bob -= 8 * l; }   // healer lifts the cross up, then lowers it
      else if (this.melee) { const q = Math.min(1, p / 0.3); armR = q < 0.35 ? -1.5 * (q / 0.35) : -1.5 + 2.1 * ((q - 0.35) / 0.65); leanX = 4 * Math.sin(q * Math.PI); }
      else { const q = Math.max(0, 1 - p / 0.22); armR = -0.3 * q; armDx = -6 * q; flash = p < 0.07; }
    } else if (k === 'hit') { const l = Math.sin(Math.min(1, p / 0.24) * Math.PI); leanX = (person ? -8 : 10) * l; lean = (person ? -0.12 : 0.14) * l; }
    else if (k === 'die') { const q = Math.min(1, p / 0.45); rot = (person ? -1.45 : 1.45) * q * q; bob = 0; }

    const L = RIG_LAYOUT[this.kind];
    this.inner.setRotation(rot); this.inner.x = leanX * m;
    // Paper flap when hit: the cut-out bends back and forth and settles.
    if (this.flap > 0) { this.flap = Math.max(0, this.flap - delta / 1000 * 3); this.inner.scaleX = 1 - Math.sin((1 - this.flap) * Math.PI * 4) * 0.14 * this.flap; }
    else this.inner.scaleX = 1;
    for (const n of RIG_ORDER) {
      const [x, y, r] = L[n], img = this.imgs[n];
      const up = n.startsWith('leg') ? 0 : bob;
      let rr = r;
      if (n === 'legB') rr += sw; if (n === 'legF') rr -= sw;
      if (n === 'body' || n === 'head') rr += lean;
      if (n === 'armF') rr += armR;
      if (n === 'armB') rr += armR * 0.6 + lean;
      img.setPosition((x + (n === 'armF' ? armDx : 0)) * m, (y + up) * m).setRotation(rr);
    }
    if (this.wImg && this.wk !== 'none') {
      const a = this.imgs.armF, r = a.rotation, hx = 34, hy = 2;
      const wx = a.x + (hx * Math.cos(r) - hy * Math.sin(r)), wy = a.y + (hx * Math.sin(r) + hy * Math.cos(r));
      this.wImg.setPosition(wx, wy).setRotation(this.wk === 'cross' ? -Math.PI / 2 : r);   // the cross is always held upright
      const mz = Art.MUZZLE[this.wk];
      if (mz && flash) { this.fImg.setVisible(true).setPosition(wx + mz[0] * Math.cos(r) - mz[1] * Math.sin(r), wy + mz[0] * Math.sin(r) + mz[1] * Math.cos(r)); }
      else this.fImg.setVisible(false);
    }
  }

  // Burst into paper pieces: every part flies off, spinning and turning over, and fades away in a white puff.
  burst() {
    const sc = this.scene, d = this.depth + 1, k = Math.abs(this.scaleX);
    const pf = ArtCache.tex(sc, 'fx_puff', () => Paper.puff());
    const body = this.imgs.body.getWorldTransformMatrix();
    for (const n of RIG_ORDER) {
      const img = this.imgs[n], mt = img.getWorldTransformMatrix();
      const s = sc.add.image(mt.tx, mt.ty, img.texture.key).setOrigin(img.originX, img.originY).setRotation(mt.rotation).setScale(mt.scaleX, mt.scaleY).setDepth(d);
      sc.tweens.add({ targets: s, x: s.x + Phaser.Math.Between(40, 170) * k, y: s.y - Phaser.Math.Between(30, 150) * k,
        rotation: s.rotation + Phaser.Math.FloatBetween(-5, 5), scaleX: -s.scaleX * 0.9, scaleY: s.scaleY * 1.15, alpha: 0,
        duration: Phaser.Math.Between(420, 560), ease: 'Quad.easeOut', onComplete: () => s.destroy() });
    }
    const p = sc.add.image(body.tx, body.ty, pf).setDepth(d + 1).setScale(0.6 * k * this.m).setAlpha(0.95);
    sc.tweens.add({ targets: p, scale: 2.2 * k * this.m, alpha: 0, duration: 450, ease: 'Quad.easeOut', onComplete: () => p.destroy() });
    const cols = ['#fbf8f1', '#e9e2d0', '#9ac07a'];
    for (let i = 0; i < 8; i++) {
      const c = sc.add.image(body.tx, body.ty, ArtCache.tex(sc, 'fx_chip' + (i % 3), () => Paper.chip(cols[i % 3]))).setDepth(d + 1).setScale(k * 1.6);
      sc.tweens.add({ targets: c, x: c.x + Phaser.Math.Between(-60, 180) * k, y: c.y + Phaser.Math.Between(-160, 40) * k, rotation: Phaser.Math.FloatBetween(-8, 8),
        scaleX: -c.scaleX, alpha: 0, duration: Phaser.Math.Between(350, 600), onComplete: () => c.destroy() });
    }
    this.destroy();
  }
}
