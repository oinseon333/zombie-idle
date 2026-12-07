// Battle scene: the party on the left auto-attacks zombies walking in from the right.
const STOP = { normal: 42, elite: 46, boss: 66 };
const W = 720, H = 620, GROUND = 470, HERO_X = 100;
const BACK_SLOTS = [{ x: 76, y: -14 }, { x: 54, y: 13 }, { x: 34, y: -16 }, { x: 16, y: 15 }];
const FRONT_SLOTS = [{ x: 133, y: -12 }, { x: 145, y: 14 }];

class Battle extends Phaser.Scene {
  constructor() { super('battle'); }

  preload() {}

  create() {
    // Location map on top, street strip in front of it where the fight happens.
    ArtCache.tex(this, 'bar', () => Art.bar());
    this.charK = 0.36;   // character size on the main screen (half of the old 0.72)
    this.gspeed = S.speed || 1;
    this.bg = this.add.tileSprite(0, 0, W, H, this.bgKey()).setOrigin(0, 0).setDepth(-20);
    this.zombies = [];
    this.party = [];
    this.hero = this.makeSurvivor(ASSETS.heroSkin, jobDef().weapon, HERO_X, GROUND, 1.6);
    this.hero.isHero = true;
    this.hero.melee = jobDef().melee;
    this.hero.bar = this.makeBar(HERO_X, GROUND - 95, 0x4cff6a);
    this.party.push(this.hero);
    this.syncCompanions();
    this.spawnTimer = 0;
    this.spawned = 0;
    window.battle = this;
    this.startStage();
  }

  // Each chapter location is drawn the first time it is needed.
  bgKey() { const b = ASSETS.backgrounds, loc = b[(S.chapter - 1) % b.length]; return ArtCache.tex(this, 'bgl_' + loc, () => Art.loopBackground(loc)); }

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
    let back = 0, front = 0;
    for (const c of BAL.companions) {
      if (!S.comp[c.id]) continue;
      const exists = this.party.find(p => p.compId === c.id);
      const slot = c.melee ? FRONT_SLOTS[front++ % FRONT_SLOTS.length] : BACK_SLOTS[back++ % BACK_SLOTS.length];
      if (exists) continue;
      const s = this.makeSurvivor(c.skin, c.weapon, slot.x, GROUND + slot.y, 1.45);
      s.compId = c.id;
      s.melee = c.melee;
      this.party.push(s);
      this.floatText(slot.x, GROUND - 80, c.name + L(' 합류!', ' joined!'), '#7cf7ff', true);
    }
  }
  frontX() { return Math.max(...this.party.map(p => p.x)); }

  makeBar(x, y, color) {
    const back = this.add.image(x, y, 'bar').setDisplaySize(70, 10).setTint(0x222222).setDepth(2000);
    const fill = this.add.image(x - 35, y, 'bar').setOrigin(0, 0.5).setDisplaySize(70, 10).setTint(color).setDepth(2001);
    return { back, fill, set(p) { fill.displayWidth = 70 * Math.max(0, p); }, move(nx, ny) { back.setPosition(nx, ny); fill.setPosition(nx - 35, ny); }, destroy() { back.destroy(); fill.destroy(); } };
  }

  isBoss() { return S.stage === BAL.stagesPerChapter && !S.farming; }

  startStage() {
    this.zombies.forEach(z => this.killZombie(z, false));
    this.zombies = [];
    this.spawned = 0;
    S.kills = 0;
    const st = heroStats();
    this.bossTimeMax = st.bossTime;
    this.bossTimeLeft = this.isBoss() ? st.bossTime : 0;
    if (this.bg.texture.key !== this.bgKey()) this.bg.setTexture(this.bgKey());
    this.hero.hpMax = st.hp; this.hero.hp = st.hp;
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
    z.hpMax = z.hp = BAL.zombieHp(ch, stg) * mul.hp;
    z.atk = BAL.zombieAtk(ch, stg) * mul.atk;
    z.gold = BAL.zombieGold(ch, stg) * mul.gold;
    z.atkTimer = 0; z.dead = false; z.reached = false;
    z.barY = type === "boss" ? 160 : type === "elite" ? 105 : 95;
    z.bar = this.makeBar(z.x, y - z.barY, type === 'boss' ? 0xff3355 : 0xff8844);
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
      const k = ArtCache.tex(this, 'fx_splat', () => Art.splat('#7fb04a'));
      const s = this.add.image(z.x, z.y - 40, k).setDepth(2400).setScale(z.type_ === 'boss' ? 2.4 : 1.1);
      this.tweens.add({ targets: s, scale: s.scale * 1.5, alpha: 0, duration: 450, onComplete: () => s.destroy() });
    }
    if (z.anims_.die && reward) { z.play(z.anims_.die, false); this.time.delayedCall(700, () => this.fadeOut(z)); }
    else this.fadeOut(z);
  }
  fadeOut(z) { this.tweens.add({ targets: z, alpha: 0, duration: 300, onComplete: () => z.destroy() }); }

  floatText(x, y, msg, color, big) {
    const t = this.add.text(x, y, msg, { fontFamily: 'sans-serif', fontSize: big ? '30px' : '22px', fontStyle: 'bold', color, stroke: '#000', strokeThickness: 4 }).setOrigin(0.5).setDepth(3000);
    this.tweens.add({ targets: t, y: y - 50, alpha: 0, duration: 900, onComplete: () => t.destroy() });
  }

  update(time, deltaMs) {
    if (UI.paused()) return;    // popups pause the fight
    if (window.HITSTOP > 0) { window.HITSTOP -= deltaMs; return; }   // hit-stop after big crits
    this.gspeed = S.speed || 1;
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
    const front = this.frontX();
    for (const z of alive) {
      const stop = front + (z.type_ === 'boss' ? STOP.boss : z.type_ === 'elite' ? STOP.elite : STOP.normal);   // zombie's hand touches the front body
      if (z.x > stop) { z.x -= BAL.zombieSpeed * (z.type_ === 'boss' ? 0.6 : 1) * dt; }
      else {
        if (!z.reached) { z.reached = true; z.play(z.anims_.stand, true); }
        z.atkTimer -= dt;
        if (z.atkTimer <= 0 && !h.dead) {
          z.atkTimer = 1.2;
          z.play(z.anims_.attack, false); z.addAnimation(0, z.anims_.stand, true, 0);
          h.hp -= z.atk;
          this.floatText(HERO_X, GROUND - 90, '-' + fmtNum(z.atk), '#ff6666');
          h.flashT = 0.06; Sound.play('hurt');
          if (h.hp <= 0) this.heroDown();
        }
      }
      z.bar.move(z.x, z.y - z.barY);
      z.bar.set(z.hp / z.hpMax);
    }

    // While nobody is fighting at the front, the street scrolls and the party walks.
    const moving = !h.dead && !alive.some(z => z.reached);
    if (moving) this.bg.tilePositionX += 60 * dt;
    for (const p of this.party) {
      const k = p.st.kind;
      if (moving && k === 'stand') this.survAnim(p, 'walk', true);
      else if (!moving && k === 'walk') this.survAnim(p, 'stand', true);
    }

    // Party attacks. Gunners hit the closest zombie on screen; melee only hits zombies at the front line.
    if (!h.dead) {
      for (const p of this.party) {
        p.atkTimer -= dt;
        if (p.atkTimer > 0) continue;
        const pool = alive.filter(z => !z.dead && z.x < W + 30 && (!p.melee || z.reached || z.x < p.x + 80));
        const target = pool.sort((a, b) => a.x - b.x)[0];
        if (!target) continue;
        let atk, aspd;
        if (p.isHero) { atk = st.atk; aspd = st.aspd; } else { const cs = compStats(p.compId); atk = cs.atk; aspd = cs.aspd; }
        p.atkTimer = 1 / aspd;
        this.survAnim(p, 'attack', false);
        Sound.gun(p.wk);
        const c = rollCrit(st);
        this.hit(target, atk * c.mul, c.level, p.isHero);
      }
    }
    h.bar.set(h.hp / h.hpMax);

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
      { color: '#ff4040', size: 26, label: L('치명타 ', 'CRIT ') },
      { color: '#c46bff', size: 34, label: L('슈퍼 ', 'SUPER ') },
      { color: '#ffd700', size: 44, label: L('울트라 ', 'ULTRA ') }][level];
    x = Phaser.Math.Clamp(x, 60 + level * 50, W - 60 - level * 50);
    const t = this.add.text(x, y - level * 8, style.label + fmtNum(dmg), { fontFamily: 'sans-serif', fontSize: style.size + 'px', fontStyle: '900', color: style.color, stroke: '#000', strokeThickness: 5 }).setOrigin(0.5).setDepth(3000 + level).setScale(0.5);
    this.tweens.add({ targets: t, scale: 1, duration: 120, ease: 'Back.Out' });
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, delay: 350 + level * 150, duration: 700, onComplete: () => t.destroy() });
    if (level === 3) this.cameras.main.shake(250, 0.012);
    else if (level === 2) this.cameras.main.shake(120, 0.005);
  }

  onKill() {
    const boss = this.isBoss();
    const xp = BAL.xpKill(S.chapter, S.stage) * (boss ? BAL.xpBossMul : 1);
    const wasReady = canRebirth();
    if (addXp(xp) > 0) {
      this.floatText(HERO_X, GROUND - 110, 'LEVEL UP! Lv.' + S.hlv, '#7dff7a', true);
      Sound.play('level');
      const st = heroStats(); this.hero.hpMax = st.hp; this.hero.hp = st.hp;
      if (!wasReady && canRebirth()) UI.rebirthReady();
      if (jobChoices().length) UI.jobReady();
    }
    if (boss) {
      const gems = BAL.bossGems(S.chapter);
      S.gem += gems;
      const [a, b] = BAL.bossShards;
      const n = Phaser.Math.Between(a, b); giveShards(n);
      this.floatText(W / 2, 170, L(`챕터 ${S.chapter} 클리어!`, `Chapter ${S.chapter} clear!`), '#ffe14a', true);
      this.floatText(W / 2, 215, L(`보석 +${gems}`, `Gems +${gems}`), '#ff8af5', false);
      if (n && Object.keys(S.comp).length) this.floatText(W / 2, 245, L('동료 조각 획득', 'Ally shards found'), '#7cf7ff', false);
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
