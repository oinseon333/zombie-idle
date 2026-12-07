// Challenge battle scene: plays arena, world boss and tower fights on screen.
// The result (win/lose, damage, rewards) is decided first in modes.js; this scene shows that fight
// with real hits and crits, and guards make sure the picture always ends the way the result says.
const CH_BG = { arena: ['city', false], wb: ['volcano', false], tower: ['city', true] };
const OPP_SKINS = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'];
const OPP_WEAPONS = ['guna_m4', 'guna_mg', 'guna_shotgun', 'guna_snipe', 'gunb_pistol', 'gunb_revolver', 'gunb_submachinegun'];

class Challenge extends Phaser.Scene {
  constructor() { super('challenge'); }

  // cfg: { mode, title, result, onEnd } (+ opp for arena)
  init(cfg) { this.cfg = cfg; }

  create() {
    const c = this.cfg, r = c.result;
    this.speed = 1; this.elapsed = 0; this.done = false;
    this.limit = 30;
    const loc = CH_BG[c.mode];
    this.add.image(0, 0, ArtCache.tex(this, 'chbg_' + c.mode, () => Art.themeStill(loc[0], loc[1]))).setOrigin(0, 0).setDepth(-20);

    // My party: same places as the main battle.
    this.charK = 0.31;   // same small size as the main battle
    this.party = [];
    const hs = partySpot('hero'), h = this.makeSurvivor(ASSETS.heroSkin, jobDef().weapon, hs.x, hs.y, hs.scale);
    h.isHero = true; this.party.push(h);
    for (const cd of BAL.companions) {
      if (!S.comp[cd.id]) continue;
      const sp = partySpot(cd.id), s = this.makeSurvivor(cd.skin, cd.weapon, sp.x, sp.y, sp.scale);
      s.setDepth(sp.depth); s.compId = cd.id; this.party.push(s);
      if (cd.bigWeapon && s.wImg) s.wImg.setScale(cd.bigWeapon);
    }
    this.hero = h;
    this.stats = heroStats();
    const dps = partyDps();

    // Enemy side.
    this.enemies = [];
    this.dmgScale = 1;
    if (c.mode === 'arena') {
      const n = 1 + Math.min(3, this.party.length - 1);
      for (let i = 0; i < n; i++) {
        const slot = i === 0 ? { x: W - HERO_X + 40, y: 0 } : { x: W - BACK_SLOTS[i - 1].x + 40, y: BACK_SLOTS[i - 1].y };
        const s = this.makeSurvivor(Phaser.Utils.Array.GetRandom(OPP_SKINS), Phaser.Utils.Array.GetRandom(OPP_WEAPONS), slot.x, GROUND + slot.y, i === 0 ? 1.6 : 1.45);
        s.scaleX = -s.scaleX; s.atkTimer = 0.3 + Math.random() * 0.6; s.aspd = 0.8 + Math.random() * 0.4;
        this.enemies.push(s);
      }
      // Win: they fall in about 8 s and I would last 13 s. Lose: the other way round.
      const tKill = r.win ? 8 : 13, tDie = r.win ? 13 : 8;
      this.eHpMax = this.eHp = dps * tKill;
      this.eDps = this.stats.hp / tDie;
      this.limit = 20;
    } else {
      const f = c.floor || 1;
      const rig = c.mode === 'wb' ? ASSETS.spine.bosses[0] : ASSETS.spine.bosses[(f - 1) % ASSETS.spine.bosses.length];
      const z = new Rig(this, W + 100, GROUND + 8, 'z:' + rig);
      z.setScale(c.mode === 'wb' ? 0.55 : 0.41); z.setDepth(GROUND + 8);
      z.anims_ = this.animSet(z); z.play(z.anims_.walk, true); z.atkTimer = 1; z.isBoss = true;
      this.boss = z; this.enemies.push(z);
      if (c.mode === 'wb') {
        // The boss cannot die. Hits are scaled so 30 s add up to the damage the result says.
        this.dmgScale = r.dmg / Math.max(1, dps * 30);
        this.phase = dps * 6; this.eHpMax = this.phase; this.eHp = this.phase; this.total = 0; this.phaseN = 1;
        this.eDps = this.stats.hp * 0.04;
      } else {
        const e = towerEnemy(f);
        this.eHpMax = this.eHp = e.hp; this.eDps = e.atk;
      }
    }
    this.hp = this.hpMax = this.stats.hp;

    this.makeHud();
    this.cameras.main.fadeIn(250);
    Sound.setSong('boss');
  }

  // ---------- HUD ----------
  makeHud() {
    const c = this.cfg, D = 4000;
    this.add.rectangle(W / 2, 0, W, 110, 0x000000, 0.55).setOrigin(0.5, 0).setDepth(D);
    this.add.text(W / 2, 14, c.title, { fontFamily: 'sans-serif', fontSize: '24px', fontStyle: '900', color: '#ffe14a', stroke: '#000', strokeThickness: 5 }).setOrigin(0.5, 0).setDepth(D + 1);
    this.timerT = this.add.text(W / 2, 48, '', { fontFamily: 'sans-serif', fontSize: '20px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 4 }).setOrigin(0.5, 0).setDepth(D + 1);
    const bar = (x, color, label, alignRight) => {
      const back = this.add.image(x, 86, 'bar').setDisplaySize(260, 16).setTint(0x222222).setDepth(D + 1);
      const fill = this.add.image(x - 130, 86, 'bar').setOrigin(0, 0.5).setDisplaySize(260, 16).setTint(color).setDepth(D + 2);
      const t = this.add.text(alignRight ? x + 130 : x - 130, 64, label, { fontFamily: 'sans-serif', fontSize: '15px', fontStyle: 'bold', color: '#fff', stroke: '#000', strokeThickness: 3 }).setOrigin(alignRight ? 1 : 0, 0).setDepth(D + 2);
      return { set: p => { fill.displayWidth = 260 * Phaser.Math.Clamp(p, 0, 1); }, text: t };
    };
    this.myBar = bar(160, 0x4cff6a, L('우리 팀', 'My team'), false);
    this.enBar = bar(W - 160, 0xff3355, c.mode === 'arena' ? L('상대 팀', 'Rivals') : c.mode === 'wb' ? L('월드보스', 'World Boss') : L(`${c.floor}층 보스`, `Floor ${c.floor} Boss`), true);
    // Speed and skip buttons.
    const btn = (x, label, fn) => {
      const t = this.add.text(x, H - 30, label, { fontFamily: 'sans-serif', fontSize: '20px', fontStyle: '900', color: '#3a2a10', backgroundColor: '#f5c542', padding: { x: 14, y: 6 } })
        .setOrigin(0.5).setDepth(D + 3).setInteractive({ useHandCursor: true });
      t.on('pointerdown', fn); return t;
    };
    this.speedBtn = btn(W - 170, L('속도 x1', 'Speed x1'), () => { this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 4 : 1; this.speedBtn.setText(L('속도 x', 'Speed x') + this.speed); this.applySpeed(); });
    btn(W - 60, L('건너뛰기', 'Skip'), () => this.finish(true));
  }
  applySpeed() {
    for (const s of [...this.party, ...this.enemies]) if (s.active) s.timeScale = this.speed;
    this.tweens.timeScale = this.speed;
  }

  hideExtraFaces() {
    for (const s of [...this.party, ...this.enemies]) if (s.extraFaces && s.active) for (const sl of s.extraFaces) sl.attachment = null;
  }

  // ---------- fight loop ----------
  update(t, deltaMs) {
    if (this.done) return;
    const dt = Math.min(deltaMs / 1000, 0.1) * this.speed, c = this.cfg, r = c.result;
    this.elapsed += dt;
    this.hideExtraFaces();

    // Bosses walk in first.
    let ready = true;
    if (this.boss) {
      const stop = Math.max(...this.party.map(p => p.x)) + (c.mode === 'wb' ? 150 : 105);
      if (this.boss.x > stop) { this.boss.x -= 260 * dt; ready = false; }
      else if (!this.boss.reached) { this.boss.reached = true; this.boss.play(this.boss.anims_.stand, true); }
    }
    if (!ready) { this.elapsed = Math.max(0, this.elapsed - dt); return this.drawHud(); }

    // My party attacks.
    for (const p of this.party) {
      const cd = !p.isHero && compDef(p.compId);
      if (cd && cd.healer) {   // the healer heals the team instead of attacking
        p.healT = (p.healT ?? 3) - dt;
        if (p.healT <= 0 && this.hp < this.hpMax) { const cs = compStats(p.compId); p.healT = 10; this.hp = Math.min(this.hpMax, this.hp + this.hpMax * (cs.heal + cs.aoe) / 100); this.survAnim(p, 'attack', false); }
        continue;
      }
      p.atkTimer -= dt;
      if (p.atkTimer > 0) continue;
      let atk, aspd;
      if (p.isHero) { atk = this.stats.atk; aspd = this.stats.aspd; } else { const cs = compStats(p.compId); atk = cs.atk; aspd = cs.aspd; }
      p.atkTimer = 1 / aspd;
      this.survAnim(p, 'attack', false);
      Sound.gun(p.wk);
      const cr = rollCrit(this.stats);
      this.dealToEnemy(atk * cr.mul * this.dmgScale * (p.isHero ? 1 + heroSecondShot() / 100 : 1), cr.level, p.isHero);   // hero: + second shot
    }

    // Enemy attacks (the arena team shares one attack budget; bosses hit about once a second).
    const shooters = this.enemies.filter(e => e.active);
    for (const e of shooters) {
      e.atkTimer -= dt;
      if (e.atkTimer > 0) continue;
      const interval = e.isBoss ? (c.mode === 'wb' ? 1.5 : 1) : 1 / e.aspd;
      e.atkTimer = interval;
      if (e.isBoss) { e.play(e.anims_.attack, false); e.addAnimation(0, e.anims_.stand, true, 0); }
      else this.survAnim(e, 'attack', false);
      const share = e.isBoss ? 1 : 1 / shooters.length;
      this.dealToMe(this.eDps * interval * (e.isBoss ? 1 : share * (e.aspd || 1) * shooters.length / shooters.reduce((a, x) => a + (x.aspd || 1), 0)));
    }

    // Guards: the picture must end the way the result says.
    const win = c.mode === 'wb' ? true : r.win;
    if (win && this.hp < this.hpMax * 0.05) this.hp = this.hpMax * 0.05;
    if (!win && c.mode !== 'wb' && this.eHp < this.eHpMax * 0.04) this.eHp = this.eHpMax * 0.04;
    if (c.mode === 'tower' && win && this.elapsed >= Math.min(r.killT + 0.5, this.limit - 0.3) && this.eHp > 0) this.eHp = 0;

    // End conditions.
    if (c.mode === 'wb') { if (this.elapsed >= this.limit) this.finish(false); }
    else if (this.eHp <= 0) this.finish(false);
    else if (this.hp <= 0 || this.elapsed >= this.limit) this.finish(false);
    this.drawHud();
  }

  dealToEnemy(dmg, level, fromHero) {
    const c = this.cfg;
    const alive = this.enemies.filter(e => e.active);
    if (!alive.length) return;
    const e = alive[Math.floor(Math.random() * alive.length)];
    const x = e.x + Phaser.Math.Between(-30, 30), y = e.y - (e.isBoss ? 110 : 50) - Phaser.Math.Between(0, 40);
    if (level === 0) this.floatText(x, y, fmtNum(dmg), fromHero ? '#ffffff' : '#9be7ff');
    else this.critText(x, y, dmg, level);
    e.flashT = 0.05 + level * 0.02;
    Sound.play(['hit', 'crit', 'super', 'ultra'][level]);
    if (!e.isBoss && fromHero && e.weapon) { this.survAnim(e, 'hit', false); }
    if (c.mode === 'wb') {
      this.total += dmg; this.eHp -= dmg;
      while (this.eHp <= 0) {   // a new health bar for every phase the party breaks
        this.phaseN++; this.eHp += this.phase;
        this.floatText(W - 160, 130, L(`${this.phaseN}단계 돌입!`, `Phase ${this.phaseN}!`), '#ff8af5', true);
      }
    } else this.eHp = Math.max(0, this.eHp - dmg);
  }

  dealToMe(dmg) {
    this.hp -= dmg;
    this.floatText(HERO_X, GROUND - 90, '-' + fmtNum(dmg), '#ff6666');
    this.hero.flashT = 0.06; Sound.play('hurt');
  }

  drawHud() {
    const c = this.cfg, left = Math.max(0, this.limit - this.elapsed);
    this.timerT.setText(L(`남은 시간 ${left.toFixed(1)}초`, `Time left ${left.toFixed(1)}s`));
    this.myBar.set(this.hp / this.hpMax);
    this.enBar.set(this.eHp / this.eHpMax);
    if (c.mode === 'wb') this.enBar.text.setText(L(`월드보스 ${this.phaseN}단계 · 누적 ${fmtNum(this.total)}`, `World Boss phase ${this.phaseN} · total ${fmtNum(this.total)}`));
  }

  // ---------- ending ----------
  finish(skipped) {
    if (this.done) return;
    this.done = true;
    const c = this.cfg, r = c.result;
    const win = c.mode === 'wb' ? true : r.win;
    if (c.mode === 'wb') { this.total = r.dmg; this.drawHud(); }
    if (win && c.mode !== 'wb') { this.eHp = 0; for (const e of this.enemies) this.downEnemy(e); }
    if (!win) { this.hp = 0; this.hero.play(`${this.hero.weapon}/die`, false); }
    this.drawHud();
    const msg = c.mode === 'wb' ? L('공격 종료!', 'Time up!') : win ? L('승리!', 'Victory!') : L('패배', 'Defeat');
    Sound.play(win ? 'win' : 'lose');
    const t = this.add.text(W / 2, H / 2 - 40, msg, { fontFamily: 'sans-serif', fontSize: '64px', fontStyle: '900', color: win ? '#ffe14a' : '#ff6666', stroke: '#000', strokeThickness: 8 })
      .setOrigin(0.5).setDepth(5000).setScale(0.3);
    this.tweens.timeScale = 1;
    this.tweens.add({ targets: t, scale: 1, duration: 300, ease: 'Back.Out' });
    this.time.delayedCall(skipped ? 700 : 1400, () => {
      this.cameras.main.fadeOut(200);
      this.time.delayedCall(220, () => { const end = c.onEnd; Fight.close(); Sound.setSong(battle.isBoss() ? 'boss' : 'normal'); end && end(); });
    });
  }
  downEnemy(e) {
    if (!e.active) return;
    if (e.isBoss) { if (e.bar) e.bar.destroy && e.bar.destroy(); e.burst(); }
    else { e.play(`${e.weapon}/die`, false); }
  }
}
// Borrow the drawing helpers from the main battle scene.
for (const m of ['makeSurvivor', 'survAnim', 'floatText', 'critText', 'animSet']) Challenge.prototype[m] = Battle.prototype[m];

// Starts and stops the challenge scene over the main battle.
window.Fight = {
  active: false,
  start(cfg) {
    const g = window.battle.game;
    this.active = true;
    document.body.classList.add('fighting');
    window.HITSTOP = 0;
    g.scene.pause('battle');
    g.scene.start('challenge', cfg);
  },
  close() {
    const g = window.battle.game;
    g.scene.stop('challenge');
    g.scene.resume('battle');
    this.active = false;
    document.body.classList.remove('fighting');
  },
};
