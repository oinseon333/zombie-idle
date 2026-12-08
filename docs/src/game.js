// Battle scene: the party on the left auto-attacks zombies walking in from the right.
// HP bar colours: the stronger, the deeper the colour.
const BAR_COL = { hero: 0x2bd94f, nurse: 0xffb3d1, cook: 0x8fd3ff, police: 0x3d8bfd, strong: 0xff9a2e, hunter: 0xa855f7, red: 0xd92b4b,
  normal: 0xffd95a, elite: 0xff7a1a, boss: 0xc8102e };
// Party line-up, front to back, evenly spaced and slightly overlapping. The hero always stands at HERO_X.
// Size: the tank cook is the biggest, then the axe man; healer and sniper are small.
const PARTY_ORDER = ['cook', 'strong', 'hero', 'police', 'red', 'hunter', 'nurse'], PARTY_STEP = 36;
const PARTY_NUDGE = { red: 28, hero: 22, strong: 28, cook: 28 };
const PARTY_ROWS = [-36, 54, 4, -50, 46, -18, 30];   // up / middle / down zig-zag, from the front
const PARTY_SIZE = { cook: 1.95, strong: 1.75, hero: 1.6, police: 1.45, red: 1.45, hunter: 1.2, nurse: 1.2 };
function partySpot(id) {
  // Fixed spots from the full line-up: the hero never moves, each ally appears in its own place.
  const n = PARTY_ORDER.indexOf(id), i = n - PARTY_ORDER.indexOf('hero');
  const y = GROUND + PARTY_ROWS[n];
  const nudge = PARTY_NUDGE[id] || 0;   // a little down-left for a few members
  const dx = id === 'hero' ? 12 : 0, dy = id === 'strong' ? 10 : 0;   // hero a touch left, firefighter a touch lower
  return { x: HERO_X - i * PARTY_STEP - nudge - dx, y: y + nudge + dy, scale: PARTY_SIZE[id], depth: y + nudge + dy };   // lower on screen = drawn in front
}
const STOP = { normal: 42, elite: 46, boss: 66 };
const W = 720, H = 620, GROUND = 470, HERO_X = 172;
const BACK_SLOTS = [{ x: 76, y: -14 }, { x: 54, y: 13 }, { x: 34, y: -16 }, { x: 16, y: 15 }];
const TANK_SLOT = { x: 150, y: 10 }, FRONT_SLOTS = [{ x: 128, y: -12 }];   // the tank stands in front of everyone

class Battle extends Phaser.Scene {
  constructor() { super('battle'); }

  preload() {}

  create() {
    // Location map on top, street strip in front of it where the fight happens.
    ArtCache.tex(this, 'bar', () => Art.bar());
    this.charK = 0.31;   // party size on the main screen (the party fits in about 1/5 of the width)
    this.gspeed = speedMul();
    // 2.5D paper scenery: each layer slides at its own speed (far ones slower).
    this.BG_LAYERS = [['sky', 0], ['far', 0.25], ['mid', 0.55], ['ground', 1]];
    this.bgL = this.BG_LAYERS.map((l, i) => this.add.tileSprite(0, 0, W, H, '__DEFAULT').setOrigin(0, 0).setDepth(-24 + i));
    this.setBg();
    this.makeWeather(); this.applyWeather();
    this.zombies = [];
    this.party = [];
    this.hero = this.makeSurvivor(ASSETS.heroSkin, jobDef().weapon, HERO_X, GROUND, 1.6);
    this.hero.isHero = true;
    this.hero.melee = jobDef().melee;
    this.hero.bar = this.makeBar(HERO_X, GROUND - this.hero.headTop() + 2, BAR_COL.hero);   // just above the head
    this.party.push(this.hero);
    this.syncCompanions();
    this.spawnTimer = 0;
    this.spawned = 0;
    window.battle = this;
    this.startStage();
  }

  // Each chapter location is drawn the first time it is needed.
  // Which scenery and weather this chapter has: the 10 themes take turns, and each lap uses the next weather.
  sceneInfo() {
    const T = ASSETS.themes, i = S.chapter - 1, th = T[i % T.length], lap = Math.floor(i / T.length);
    return { th, wx: th.wx[lap % th.wx.length], lap };
  }
  // Paper layers of this chapter's scenery: sky, far, mid, ground (each drawn once, then kept as textures).
  bgKey() { const { th, wx } = this.sceneInfo(); return 'th_' + th.id + (wx.startsWith('night') ? '_n' : ''); }
  setBg() {
    const key = this.bgKey();
    if (this.bgNow === key) return false;
    const { th, wx } = this.sceneInfo(); let L = null;
    const make = n => () => (L = L || Art.themeLayers(th.id, wx.startsWith('night')))[n];
    this.BG_LAYERS.forEach(([n], i) => this.bgL[i].setTexture(ArtCache.tex(this, key + '_' + n, make(n))));
    this.bgNow = key;
    return true;
  }

  // Weather layer: dark sky for rain and storms, falling rain or snow, lightning flashes, beach waves.
  makeWeather() {
    this.waves = this.add.tileSprite(0, 414, W, 40, ArtCache.tex(this, 'waves', () => Art.waves())).setOrigin(0, 0).setDepth(-19);
    this.dim = this.add.rectangle(0, 0, W, H, 0x1a2436, 0).setOrigin(0, 0).setDepth(1500);
    this.wxG = this.add.graphics().setDepth(1600);
    this.flashR = this.add.rectangle(0, 0, W, H, 0xffffff, 0).setOrigin(0, 0).setDepth(1700);
    this.drops = [];
    for (let i = 0; i < 90; i++) this.drops.push({ x: Math.random() * W, y: Math.random() * H, v: 0.7 + Math.random() * 0.6, s: Math.random() * 6 });
    this.boltT = 3;
  }
  applyWeather() {
    const { th, wx } = this.sceneInfo();
    this.wx = wx.replace('night', '') || 'clear';   // rain / storm / snow / clear
    this.dim.fillAlpha = wx === 'storm' ? 0.32 : wx === 'rain' ? 0.18 : 0;
    this.waves.setVisible(th.id === 'beach');
    this.wxG.clear();
  }
  updateWeather(dt, rdt) {
    if (this.waves.visible) { this.waves.tilePositionX += 30 * dt; this.waves.y = 414 + Math.sin(this.time.now / 600) * 4; }
    const g = this.wxG, k = this.wx; g.clear();
    if (k === 'rain' || k === 'storm') {
      g.lineStyle(2, 0xc8dcff, 0.55);
      const n = k === 'storm' ? 90 : 55;
      for (let i = 0; i < n; i++) { const d = this.drops[i]; d.y += 900 * d.v * rdt; d.x -= 200 * d.v * rdt;
        if (d.y > H) { d.y = -20; d.x = Math.random() * (W + 100); } if (d.x < -20) d.x += W + 40;
        g.lineBetween(d.x, d.y, d.x + 5, d.y - 22); }
    } else if (k === 'snow') {
      g.fillStyle(0xffffff, 0.9);
      for (let i = 0; i < 70; i++) { const d = this.drops[i]; d.s += rdt * 1.5; d.y += 60 * d.v * rdt; d.x += Math.sin(d.s) * 25 * rdt;
        if (d.y > H) { d.y = -6; d.x = Math.random() * W; } g.fillCircle(d.x, d.y, 2 + d.v * 1.5); }
    }
    if (k === 'storm') {
      this.boltT -= rdt;
      if (this.boltT <= 0) {
        this.boltT = 3 + Math.random() * 5;
        this.flashR.fillAlpha = 0.7;
        this.tweens.add({ targets: this.flashR, fillAlpha: 0, duration: 450, ease: 'Quad.easeOut' });
        const x = 150 + Math.random() * 450, pts = [[x, 0]];
        for (let y = 40; y < 330; y += 40) pts.push([pts[pts.length - 1][0] + (Math.random() - 0.5) * 70, y]);
        const bolt = this.add.graphics().setDepth(1650); bolt.lineStyle(5, 0xfff8c0, 1); bolt.beginPath(); bolt.moveTo(...pts[0]); pts.forEach(p => bolt.lineTo(...p)); bolt.strokePath();
        this.tweens.add({ targets: bolt, alpha: 0, duration: 300, delay: 80, onComplete: () => bolt.destroy() });
        Sound.play('thunder');
      }
    }
  }

  // Survivor: a crayon rig holding its weapon.
  makeSurvivor(skin, weapon, x, y, scale) {
    const s = new Rig(this, x, y, 'p:' + skin, weapon);
    s.setScale(scale * (this.charK || 0.72));
    s.setDepth(y);
    s.extraFaces = [];
    s.atkTimer = Math.random() * 0.5;
    this.survAnim(s, 'stand', true);
    return s;
  }
  survAnim(s, kind, loop) {
    s.play(`${s.weapon}/${kind}`, loop);
    if (!loop) s.addAnimation(0, `${s.weapon}/stand`, true, 0);
  }
  // Job change: swap the hero's weapon animations.
  applyJob() {
    const j = jobDef(), h = this.hero;
    h.weapon = j.weapon; h.melee = j.melee;
    this.survAnim(h, 'stand', true);
    this.floatText(HERO_X, GROUND - 100, j.name + '!', '#ffe14a', true);
  }
  hideExtraFaces() {
    for (const s of this.party) for (const sl of s.extraFaces) sl.attachment = null;
  }

  // Add companions that have joined but are not on the field yet.
  syncCompanions() {
    for (const c of BAL.companions) {
      if (!S.comp[c.id] || this.party.find(p => p.compId === c.id)) continue;
      const spot = partySpot(c.id);
      const s = this.makeSurvivor(c.skin, c.weapon, spot.x, spot.y, spot.scale);
      s.compId = c.id;
      s.melee = c.melee; s.healer = !!c.healer; s.healT = 3;
      if (c.bigWeapon && s.wImg) s.wImg.setScale(c.bigWeapon);   // the big fire axe
      const cs = compStats(c.id); s.hpMax = s.hp = cs.hp;
      s.bar = this.makeBar(spot.x, 0, BAR_COL[c.id] || 0x7cf7ff); s.bar.back.setDisplaySize(42, 7); s.bar.fill.setDisplaySize(42, 7);
      s.bar.set = function (q) { this.fill.displayWidth = 42 * Math.max(0, q); };
      s.bar.move = function (x, y) { this.back.setPosition(x, y); this.fill.setPosition(x - 21, y); };
      this.party.push(s);
      this.floatText(spot.x, GROUND - 80, c.name + L(' 합류!', ' joined!'), '#7cf7ff', true);
    }
    this.layoutParty();
  }
  // Put everyone on their spot (spots shift when a new companion joins), with the HP bar just above the head.
  layoutParty() {
    for (const p of this.party) {
      const sp = partySpot(p.isHero ? 'hero' : p.compId);
      p.setPosition(sp.x, sp.y).setScale(sp.scale * (this.charK || 0.72)).setDepth(sp.depth);
      if (p.bar) p.bar.move(sp.x, sp.y - p.headTop() + 2);
    }
  }
  // The front line: the furthest-forward member still standing (zombies stop there and hit that one).
  frontMember() { return this.party.filter(p => !p.down && !p.dead).sort((a, b) => b.x - a.x)[0] || this.hero; }
  frontX() { return this.frontMember().x; }
  // Who a new zombie goes for: anyone standing; the tank draws them 3x as often.
  pickTarget() {
    const up = this.party.filter(p => !p.down && !p.dead);
    if (!up.length) return this.hero;
    const w = up.map(p => (p.compId && compDef(p.compId).tank ? 3 : 1)), sum = w.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < up.length; i++) { r -= w[i]; if (r <= 0) return up[i]; }
    return up[0];
  }
  // A companion knocked out: lies down until the next stage.
  compDown(p) {
    p.down = true; p.hp = 0; this.survAnim(p, 'die', false);
    this.tweens.add({ targets: p, alpha: 0.45, duration: 400 });
    this.floatText(p.x, GROUND - 80, L('쓰러짐!', 'Down!'), '#ff8888');
  }
  // Every stage starts with the whole party on its feet at full HP.
  reviveParty() {
    for (const p of this.party) {
      if (p.isHero) continue;
      const cs = compStats(p.compId); p.hpMax = p.hp = cs.hp;
      if (p.down) { p.down = false; p.alpha = 1; this.survAnim(p, 'stand', true); }
    }
  }
  // Healer: every 10 s heals the most hurt member by heal%, and the whole party by aoe% from grade 1.
  healTick(p, dt) {
    p.healT -= dt;
    if (p.healT > 0) return;
    const up = this.party.filter(m => !m.down && !m.dead && m.hpMax);
    const hurt = up.filter(m => m.hp < m.hpMax).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax)[0];
    if (!hurt) { p.healT = 0.5; return; }
    const cs = compStats(p.compId);
    p.healT = 10;
    this.survAnim(p, 'attack', false);
    const give = (m, pct) => { const n = Math.min(m.hpMax - m.hp, m.hpMax * pct / 100); if (n <= 0) return; m.hp += n; this.floatText(m.x, GROUND - 100, '+' + fmtNum(n), '#7dff7a'); m.flashT = 0; };
    give(hurt, cs.heal);
    if (cs.aoe) for (const m of up) give(m, cs.aoe);
    const ring = this.add.circle(hurt.x, GROUND - 40, 20, 0x7dff7a, 0.35).setDepth(1400);
    this.tweens.add({ targets: ring, scale: cs.aoe ? 6 : 2.5, alpha: 0, duration: 500, onComplete: () => ring.destroy() });
    Sound.play('upgrade');
  }

  makeBar(x, y, color) {
    const back = this.add.image(x, y, 'bar').setDisplaySize(70, 10).setTint(0x222222).setDepth(2000);
    const fill = this.add.image(x - 35, y, 'bar').setOrigin(0, 0.5).setDisplaySize(70, 10).setTint(color).setDepth(2001);
    return { back, fill, set(p) { fill.displayWidth = 70 * Math.max(0, p); }, move(nx, ny) { back.setPosition(nx, ny); fill.setPosition(nx - 35, ny); }, destroy() { back.destroy(); fill.destroy(); } };
  }

  isBoss() { return S.stage === BAL.stagesPerChapter && !S.farming; }

  startStage() {
    this.extUsed = false;
    this.zombies.forEach(z => this.killZombie(z, false));
    this.zombies = [];
    this.spawned = 0;
    S.kills = 0;
    const st = heroStats();
    this.bossTimeMax = st.bossTime;
    this.bossTimeLeft = this.isBoss() ? st.bossTime : 0;
    if (this.setBg()) {
      this.applyWeather();
      const { th, wx } = this.sceneInfo(), icon = { day: '☀', night: '🌙', rain: '🌧', storm: '⛈', snow: '❄', nightsnow: '❄' }[wx];
      this.floatText(W / 2, 150, `${icon} ${L(th.ko, th.en)}`, '#ffffff', true);
    }
    this.hero.hpMax = st.hp; this.hero.hp = st.hp;
    this.reviveParty();
    if (this.isBoss()) { this.spawnZombie('boss'); Sound.play('boss'); this.cameras.main.shake(400, 0.006); }
    Sound.setSong(this.isBoss() ? 'boss' : 'normal');
    UI.refresh();
  }

  spawnZombie(type) {
    const A = ASSETS, ch = S.chapter, stg = S.stage;
    let rig = Phaser.Utils.Array.GetRandom(A.zombieSkins), scale = 0.58, mul = { hp: 1, atk: 1, gold: 1 };
    if (type === 'boss') { rig = A.spine.bosses[(ch - 1) % A.spine.bosses.length]; scale = 0.38; mul = BAL.bossMul; }
    else if (type === 'elite') { rig = A.spine.elites[(ch + this.spawned) % A.spine.elites.length]; scale = 0.66; mul = BAL.eliteMul; }
    const y = type === 'boss' ? GROUND + 8 : GROUND + Phaser.Math.Between(-12, 12);
    const z = new Rig(this, W - (type === 'boss' ? 130 : 100), y, 'z:' + rig);   // appears just inside the right edge, facing the party
    z.setScale(scale);
    z.alpha = 0; this.tweens.add({ targets: z, alpha: 1, duration: 250 });
    z.setDepth(y);
    z.anims_ = this.animSet(z);
    z.play(z.anims_.walk, true);
    z.type_ = type;
    const cu = BAL.catchUp(heroStats(), ch, stg);   // hero only: allies add on top, so a new ally is felt   // zombies keep up when the hero outgrows the chapter
    z.hpMax = z.hp = BAL.zombieHp(ch, stg) * mul.hp * cu.hp;
    z.atk = BAL.zombieAtk(ch, stg) * mul.atk * cu.atk;
    z.gold = BAL.zombieGold(ch, stg) * mul.gold;
    z.atkTimer = 0; z.dead = false; z.reached = false;
    z.barY = z.headTop() - 2;   // HP bar sits just above the head
    z.bar = this.makeBar(z.x, y - z.barY, BAR_COL[type]);
    this.zombies.push(z);
    this.spawned++;
  }

  // Rigs name animations differently (walk vs walk1); pick what exists.
  animSet(z) {
    const list = z.getAnimationList();
    const pick = k => list.find(a => a === k) || list.find(a => a.startsWith(k)) || list[0];
    return { walk: pick('walk'), attack: pick('attack'), hit: pick('hit'), stand: pick('stand'), die: list.includes('die') ? 'die' : null };
  }

  killZombie(z, reward) {
    if (z.dead) return;
    z.dead = true;
    z.bar.destroy();
    if (reward) {
      const g = Math.ceil(z.gold * heroStats().goldMul);
      S.gold += g;
      this.floatText(z.x, z.y - 60, '+' + fmtNum(g), '#ffd84a');
      Sound.play('zdie'); Sound.play('coin');
    }
    if (reward) z.burst();          // paper burst: pieces fly off and fade in a white puff
    else this.fadeOut(z);
  }
  fadeOut(z) { this.tweens.add({ targets: z, alpha: 0, duration: 300, onComplete: () => z.destroy() }); }

  floatText(x, y, msg, color, big) {
    const t = this.add.text(x, y, msg, { fontFamily: 'sans-serif', fontSize: big ? '30px' : '22px', fontStyle: 'bold', color, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(3000);
    this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  update(time, deltaMs) {
    if (this.wxG) this.updateWeather(Math.min(deltaMs / 1000, 0.1) * speedMul(), Math.min(deltaMs / 1000, 0.1));
    if (UI.paused()) return;    // popups pause the fight
    if (window.HITSTOP > 0) { window.HITSTOP -= deltaMs; return; }   // hit-stop after big crits
    this.gspeed = speedMul();
    const dt = Math.min(deltaMs / 1000, 0.1) * this.gspeed;
    const h = this.hero;
    const st = heroStats();
    const alive = this.zombies.filter(z => !z.dead);
    this.hideExtraFaces();

    // Spawning (normal stages only).
    if (!this.isBoss() && this.spawned < BAL.killsPerStage) {
      this.spawnTimer -= dt;
      if (this.spawnTimer <= 0 && alive.length < 4) {
        const elite = S.chapter >= 2 && this.spawned === BAL.killsPerStage - 1;
        this.spawnZombie(elite ? 'elite' : 'normal');
        this.spawnTimer = 0.9;
      }
    }

    // Zombies walk, then attack the party when they reach the front line.
    for (const z of alive) {
      // Each zombie picks someone to go for and walks to them, up or down the street as needed.
      if (!z.tgt || z.tgt.down || z.tgt.dead || !z.tgt.active) { z.tgt = this.pickTarget(); }
      const t = z.tgt, stop = t.x + (z.type_ === 'boss' ? STOP.boss : z.type_ === 'elite' ? STOP.elite : STOP.normal);   // hand touches the body
      const sp = BAL.zombieSpeed * (z.type_ === 'boss' ? 0.6 : 1) * dt, dy = t.y - z.y;
      if (Math.abs(dy) > 0.5) { z.y += Math.sign(dy) * Math.min(Math.abs(dy), sp * 0.6); z.setDepth(z.y); }
      if (z.x > stop + 2) { z.x -= sp; }
      else if (z.x < stop - 30) { z.x += sp; }   // its target fell and the next one is further forward
      else {
        if (!z.reached) { z.reached = true; z.play(z.anims_.stand, true); }
        z.atkTimer -= dt;
        if (z.atkTimer <= 0 && !h.dead) {
          z.atkTimer = 1.2;
          z.play(z.anims_.attack, false); z.addAnimation(0, z.anims_.stand, true, 0);
          t.hp -= z.atk;
          this.floatText(t.x, t.y - 90, '-' + fmtNum(z.atk), '#ff6666');
          t.flashT = 0.06; Sound.play('hurt');
          if (t.compId) {
            const cs = compStats(t.compId);
            if (cs.reflect) this.hit(z, z.atk * cs.reflect / 100, 0, false);   // tank: damage reflect
            if (cs.rageCd && t.hp > 0 && t.hp < t.hpMax * 0.3 && !(t.rageCdT > 0)) {   // firefighter rage
              t.rageT = 10; t.rageCdT = cs.rageCd;
              this.floatText(t.x, t.y - 120, L('분노! 공격력 x1.5', 'Rage! ATK x1.5'), '#ff5533', true);
            }
          }
          if (t.hp <= 0) { if (t.isHero) this.heroDown(); else this.compDown(t); }
        }
      }
      z.bar.move(z.x, z.y - z.barY);
      z.bar.set(z.hp / z.hpMax);
    }

    // While nobody is fighting at the front, the street scrolls and the party walks.
    const moving = !h.dead && !alive.some(z => z.reached);
    if (moving) this.BG_LAYERS.forEach(([, v], i) => { this.bgL[i].tilePositionX += 60 * v * dt; });
    for (const p of this.party) {
      if (p.down) continue;
      const k = p.st.kind;
      if (moving && k === 'stand') this.survAnim(p, 'walk', true);
      else if (!moving && k === 'walk') this.survAnim(p, 'stand', true);
    }

    // Party attacks. Gunners hit the closest zombie on screen; melee only hits zombies at the front line.
    if (!h.dead) {
      for (const p of this.party) {
        if (p.down) continue;
        if (p.healer) { this.healTick(p, dt); continue; }   // the healer never attacks
        if (p.rageCdT > 0) p.rageCdT -= dt;
        if (p.rageT > 0) { p.rageT -= dt; p.angle = Math.sin(this.time.now / 40) * 2; if (p.rageT <= 0) p.angle = 0; }
        p.atkTimer -= dt;
        if (p.atkTimer > 0) continue;
        const pool = alive.filter(z => !z.dead && z.x < W + 30 && (!p.melee || z.reached || z.x < p.x + 80));
        const target = pool.sort((a, b) => a.x - b.x)[0];
        if (!target) continue;
        let atk, aspd, cs = null;
        if (p.isHero) { atk = st.atk; aspd = st.aspd; } else { cs = compStats(p.compId); atk = cs.atk; aspd = cs.aspd; }
        if (p.rageT > 0) atk *= 1.5;
        p.atkTimer = 1 / aspd;
        this.survAnim(p, 'attack', false);
        Sound.gun(p.wk);
        const c = rollCrit(st);
        this.hit(target, atk * c.mul, c.level, p.isHero);
        // Shotgun pellets: the same shot also hits the next zombies in line.
        const pel = !p.isHero && compDef(p.compId).pellets;
        if (pel) pool.filter(z => z !== target && !z.dead).slice(0, pel - 1).forEach(z => this.hit(z, atk * c.mul, c.level, false));
        // Shotgun burst: by chance, two more quick shots.
        if (cs && cs.burst && Math.random() * 100 < cs.burst) {
          this.floatText(p.x, p.y - 110, L('연사!', 'Burst!'), '#ffd84a');
          for (const d of [150, 300]) this.time.delayedCall(d, () => {
            if (p.down || h.dead) return;
            this.survAnim(p, 'attack', false); Sound.gun(p.wk);
            pool.filter(z => !z.dead).slice(0, pel).forEach(z => this.hit(z, atk, 0, false));
          });
        }
        // Hero: a second shot right after the first, up to 50% damage.
        const two = p.isHero && heroSecondShot();
        if (two) this.time.delayedCall(120, () => {
          const z = target.dead ? pool.find(q => !q.dead) : target;
          if (!z || h.dead) return;
          Sound.gun(p.wk); this.hit(z, atk * c.mul * two / 100, c.level, true);
        });
      }
    }
    h.bar.set(h.hp / h.hpMax);
    for (const p of this.party) if (p.bar) p.bar.set(p.hp / p.hpMax);

    // Boss timer.
    if (this.isBoss() && !h.dead) {
      this.bossTimeLeft -= dt;
      if (this.bossTimeLeft <= 0) this.bossFailed();
    }
    UI.tick(this);
  }

  // level: 0 normal, 1 crit, 2 super crit, 3 ultra crit.
  hit(z, dmg, level, fromHero) {
    if (z.dead) return;
    z.hp -= dmg;
    const x = z.x + Phaser.Math.Between(-20, 20), y = z.y - z.barY * 0.55 - Phaser.Math.Between(0, 25);
    if (level === 0) this.floatText(x, y, fmtNum(dmg), fromHero ? '#ffffff' : '#9be7ff');
    else this.critText(x, y, dmg, level);
    this.impact(z, x, y + 30, level);
    Sound.play(['hit', 'crit', 'super', 'ultra'][level]);
    if (z.hp <= 0) { this.killZombie(z, true); S.kills++; this.onKill(); }
    else if (z.type_ !== 'boss' && fromHero) { z.play(z.anims_.hit, false); z.addAnimation(0, z.reached ? z.anims_.stand : z.anims_.walk, true, 0); }
  }

  // Hit feel: white flash, knockback, crayon splat, hit-stop and shake that grow with the crit level.
  impact(z, x, y, level) {
    z.flashT = 0.05 + level * 0.02;
    if (z.type_ !== 'boss') z.x += 4 + level * 6;
    const k = ArtCache.tex(this, 'fx_splat', () => Art.splat('#7fb04a')), sp = ArtCache.tex(this, 'fx_spark', () => Art.flash(77));
    const s = this.add.image(x, y, k).setDepth(2500).setScale(0.35 + level * 0.25).setRotation(Math.random() * 6.28).setAlpha(0.95);
    this.tweens.add({ targets: s, scale: s.scale * 1.6, alpha: 0, duration: 260 + level * 80, onComplete: () => s.destroy() });
    if (level > 0) {
      const f = this.add.image(x, y - 10, sp).setDepth(2501).setScale(0.6 + level * 0.5);
      this.tweens.add({ targets: f, scale: f.scale * 1.5, alpha: 0, duration: 180, onComplete: () => f.destroy() });
      window.HITSTOP = Math.max(window.HITSTOP || 0, [0, 28, 60, 110][level]);
      if (level === 1) this.cameras.main.shake(70, 0.003);
    }
  }

  critText(x, y, dmg, level) {
    const style = [null,
      { color: '#ff4040', label: L('치명타 ', 'CRIT ') },
      { color: '#ff8a1e', label: L('슈퍼 ', 'SUPER ') },
      { color: '#a64dff', label: L('울트라 ', 'ULTRA ') }][level];
    // Same size for all; crit texts still on screen stack upward, one line each.
    this.critStack = (this.critStack || []).filter(t => t.active);
    const n = this.critStack.length;
    x = Phaser.Math.Clamp(x, 130, W - 130);
    const t = this.add.text(x, y - n * 36, style.label + fmtNum(dmg), { fontFamily: "'Arial Black', 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif", fontSize: '30px', fontStyle: 'bold', color: style.color, stroke: '#000', strokeThickness: 8 }).setOrigin(0.5).setDepth(3000 + n).setScale(0.5);
    t.setShadow(2, 3, 'rgba(0,0,0,0.6)', 0, true, true);
    this.critStack.push(t);
    this.tweens.add({ targets: t, scale: 1, duration: 120, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: t.y - 40, alpha: 0, delay: 500, duration: 600, onComplete: () => t.destroy() });
    if (level === 3) this.cameras.main.shake(250, 0.012);
    else if (level === 2) this.cameras.main.shake(120, 0.005);
  }

  onKill() {
    const boss = this.isBoss();
    const xp = BAL.xpKill(S.chapter, S.stage) * (boss ? BAL.xpBossMul : 1);
    const wasReady = canRebirth();
    if (addXp(xp) > 0) {
      const lu = document.getElementById('lvUp');   // big flashing LEVEL UP! under the level bar (restart the animation)
      lu.classList.remove('on'); void lu.offsetWidth; lu.classList.add('on');
      Sound.play('level');
      const st = heroStats(); this.hero.hpMax = st.hp; this.hero.hp = st.hp;
      if (!wasReady && canRebirth()) UI.rebirthReady();
      if (jobChoices().length) UI.jobReady();
    }
    if (boss) {
      const gems = BAL.bossGems(S.chapter);
      S.gem += gems;
      this.floatText(W / 2, 170, L(`챕터 ${S.chapter} 클리어!`, `Chapter ${S.chapter} clear!`), '#ffe14a', true);
      this.floatText(W / 2, 215, L(`보석 +${gems}`, `Gems +${gems}`), '#ff8af5', false);
      S.chapter++; S.stage = 1;
      Platform.showAd('midgame');   // natural break between chapters (CrazyGames only; it limits how often)
      S.bestChapter = Math.max(S.bestChapter, S.chapter);
      S.allTimeBest = Math.max(S.allTimeBest, S.chapter);
      this.time.delayedCall(900, () => { this.startStage(); UI.checkCompanions(); });
    } else if (S.kills >= BAL.killsPerStage) {
      if (!S.farming) S.stage++;   // when farming, repeat stage 9 for gold until the player retries the boss
      this.time.delayedCall(500, () => this.startStage());
    }
    UI.refresh();
  }

  heroDown() {
    const h = this.hero;
    h.dead = true;
    h.play(`${h.weapon}/die`, false);
    this.time.delayedCall(1500, () => {
      h.dead = false;
      this.survAnim(h, 'stand', true);
      if (this.isBoss()) this.bossFailed();
      else { S.stage = Math.max(1, S.stage - 1); this.startStage(); }
    });
  }

  bossFailed() {
    // Once per boss fight: pay gems for 10 more seconds.
    const X = BAL.gemShop.bossExtend;
    if (!this.extUsed && S.gem >= X.cost) {
      this.extUsed = true; this.bossTimeLeft = 0.01;
      UI.openModal(`<div class="m-title">${L('보스 시간 종료!', 'Time is up!')}</div>
        <div class="m-sub">${L(`보석 ${X.cost}개로 ${X.sec}초 더 싸울까요?`, `Spend ${X.cost} gems for ${X.sec} more seconds?`)}</div>
        <div class="m-btns"><button class="mbtn" id="extYes" style="background-image:url(${ASSETS.ui.btnYellow})">${img(ASSETS.ui.gem)} ${X.cost} · +${X.sec}${L('초', 's')}</button>
        <button class="mbtn" id="extNo" style="background-image:url(${ASSETS.ui.btnGray})">${L('포기', 'Give up')}</button></div>`, false);
      document.getElementById('extYes').onclick = () => { S.gem -= X.cost; this.bossTimeLeft = X.sec; UI.closeModal(); saveGame(); };
      document.getElementById('extNo').onclick = () => { UI.closeModal(); this.bossFailed(); };
      return;
    }
    this.floatText(W / 2, 200, L('보스 도전 실패', 'Boss fight failed'), '#ff6666', true);
    S.farming = true;
    S.stage = BAL.stagesPerChapter - 1;
    this.startStage();
  }

  retryBoss() {
    if (!S.farming) return;
    S.farming = false;
    S.stage = BAL.stagesPerChapter;
    this.startStage();
  }
}
