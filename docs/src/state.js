// Player state, derived stats, rebirth and saving.
const SAVE_KEY = 'zombie-idle-save-v2';

function defaultState() {
  const lv = {};
  for (const k of Object.keys(BAL.stats)) lv[k] = 1;
  return {
    gold: 0, gem: 0,
    chapter: 1, stage: 1, kills: 0,
    bestChapter: 1,             // best chapter of this run
    allTimeBest: 1,
    speed: 1,
    bigV: 1,               // save uses the 10,000-level big-number balance
    hlv: 1, xp: 0, bestLv: 1,   // hero level (reset by rebirth), best level ever
    farming: false,
    lv,                         // gold track levels (start at Lv.1, reset by rebirth)
    glv: {}, everMax: {},       // permanent gem levels; stats whose gold track has ever hit set-1 max
    set2: false,                // set 2 opened (permanent)
    tickets: 0,                 // free level-up tickets (from challenge shops)
    gUp: { atk: 0, gold: 0, idle: 0, boss: 0 },
    heroGrade: 0,
    job: 'base',
    comp: {},                   // id -> { lv, grade, shards }
    rp: 0, rStats: { atk: 0, hp: 0, gold: 0, crit: 0, idle: 0 }, rebirths: 0, gemRebirths: 0,
    items: [],                  // { id, r (rarity index), v (multiplier) }
    modes: defaultModes(),      // arena / world boss / tower / ranking / titles (kept through rebirth)
    idleStart: Date.now(),
    lastSeen: Date.now(),
  };
}
window.S = defaultState();

function loadGame() {
  try {
    const d = JSON.parse(Platform.get(SAVE_KEY));
    if (!d) return;
    const def = defaultState();
    Object.assign(S, def, d);
    for (const k of ['lv', 'gUp', 'rStats']) S[k] = Object.assign(def[k], d[k]);
    S.glv = d.glv || {}; S.everMax = d.everMax || {};
    const dm = defaultModes(), m = d.modes || {};
    S.modes = Object.assign(dm, m);
    for (const k of ['cur', 'arena', 'wb', 'tower', 'week']) S.modes[k] = Object.assign(dm[k], m[k]);
    for (const o of Object.values(S.comp)) o.lv = Math.min(o.lv, BAL.compMaxLv);   // ally level cap 30 per grade
    // Old saves (level cap 100~400): move each level to the same spot on the 10,000-level track.
    if (!d.bigV) {
      const OLD = { atk: 400, hp: 400, aspd: 100, critC: 100, critD: 200, superC: 100, superD: 200, ultraC: 100, ultraD: 200 };
      for (const k in OLD) { const o = OLD[k], lv = S.lv[k] || 1;
        S.lv[k] = lv <= o ? 1 + Math.round((lv - 1) * (BAL.LV - 1) / (o - 1)) : BAL.LV + Math.round((lv - o) * (BAL.LV - 1) / (o - 1)); }
      S.gold *= BAL.M; S.bigV = 1;
    }
  } catch (e) { console.warn('save load failed', e); }
}
function saveGame() { S.lastSeen = Date.now(); Platform.set(SAVE_KEY, JSON.stringify(S)); }
function resetGame() { window.__noSave = true; Platform.remove(SAVE_KEY); setTimeout(() => location.reload(), 300); }

// ---------- tiers ----------
// A tier is done when every stat in it reaches its set-1 gold max in the current run (rebirth closes it again).
function tierDone(t) { return Object.keys(BAL.stats).filter(k => BAL.stats[k].tier === t).every(k => S.lv[k] >= BAL.stats[k].goldMax); }
function tierOpen(t) { return t <= 1 || tierDone(t - 1); }
// Stats count only when their tier is open.
function sv(key) { return tierOpen(BAL.stats[key].tier) ? statValue(key, S.lv[key], S.glv[key] || 0) : (key.endsWith('C') ? 0 : statValue(key, 1)); }
function goldMaxLv(key) { const m = BAL.stats[key].goldMax; return S.set2 ? m * 2 : m; }
function gemOpen(key) { return !!S.everMax[key]; }
function set1Progress() { const ks = Object.keys(BAL.stats); return { done: ks.filter(k => S.lv[k] >= BAL.stats[k].goldMax).length, total: ks.length }; }
// Call after any gold-track change: records first max per stat and opens set 2 when all of set 1 is maxed.
function checkMilestones() {
  let opened = false;
  for (const k of Object.keys(BAL.stats)) if (S.lv[k] >= BAL.stats[k].goldMax) S.everMax[k] = true;
  const p = set1Progress();
  if (!S.set2 && p.done === p.total) { S.set2 = true; opened = true; }
  return opened;
}

// ---------- multipliers ----------
function rMul(key) { return Math.pow(BAL.rStats[key].step, S.rStats[key]); }
function itemMul(stat) { return bigMul(stat, titleMul(stat) * S.items.reduce((m, it) => (BAL.items.find(d => d.id === it.id).stat === stat ? m * it.v : m), 1)); }
function jobDef() { return BAL.jobs[S.job]; }

function heroStats() {
  const g = BAL.grades[S.heroGrade].mul * Math.pow(BAL.levelStep, S.hlv - 1), j = jobDef();
  const critAll = rMul('crit') * itemMul('crit');
  return {
    atk: sv('atk') * g * j.atk * (1 + gemValue('atk', S.gUp.atk) / 100) * rMul('atk') * itemMul('atk'),
    hp: sv('hp') * g * j.hp * rMul('hp') * itemMul('hp'),
    aspd: sv('aspd') * j.aspd,
    critC: Math.min(100, sv('critC') + (tierOpen(1) ? j.crit : 0)),
    critD: sv('critD') * critAll,
    superC: tierOpen(2) ? Math.min(100, sv('superC')) : 0,
    superD: sv('superD') * critAll,
    ultraC: tierOpen(3) ? Math.min(100, sv('ultraC')) : 0,
    ultraD: sv('ultraD') * critAll,
    goldMul: (1 + gemValue('gold', S.gUp.gold) / 100) * rMul('gold') * itemMul('gold'),
    bossTime: BAL.bossTime + gemValue('boss', S.gUp.boss),
  };
}
// Roll one hit: returns { mul, level } where level 0..3 = normal, crit, super, ultra.
function rollCrit(st) {
  if (Math.random() * 100 >= st.critC) return { mul: 1, level: 0 };
  if (Math.random() * 100 >= st.superC) return { mul: st.critD, level: 1 };
  if (Math.random() * 100 >= st.ultraC) return { mul: st.critD * st.superD, level: 2 };
  return { mul: st.critD * st.superD * st.ultraD, level: 3 };
}

// ---------- companions ----------
function compDef(id) { return BAL.companions.find(c => c.id === id); }
function compStats(id) {
  const c = compDef(id), st = S.comp[id], h = heroStats(), M = BAL.compMaxLv;
  const n = st.grade * M + st.lv;                                   // levels over all grades
  // Specials open at grade 1 and grow with the level; full power only at the top grade, Lv.30.
  const p = st.grade ? ((st.grade - 1) * M + st.lv) / ((BAL.grades.length - 1) * M) : 0;
  const on = st.grade > 0;
  // Attack per hit = atkPct% of the hero's attack at Lv.1, growing to 1.5x that at Lv.30
  // (tank 20%->30%, police 40%->60%, firefighter 60%->90%, sniper 150%->225%, machine gun 10%->15%).
  const top = c.atkPct * 1.5;
  const share = (c.atkPct + (top - c.atkPct) * Math.min(1, n / M)) / 100;   // full at the first Lv.30, kept after grade-ups
  let atk = c.healer ? 0 : h.atk * share, aspd = c.aspd;
  if (on && c.id === 'hunter') atk *= 1.1 + 0.4 * p;                // sniper: x1.1 -> x1.5
  if (on && c.id === 'red') aspd *= 1 + 0.3 * p;                    // machine gun: fire rate up to +30%
  const r1 = v => Math.round(v * 10) / 10;
  return { share: Math.round(share * 1000) / 10, atk, aspd,
    hp: h.hp * c.hpPct / 100,   // HP follows the hero: 80% (sniper) ~ 300% (tank)
    heal: c.healer ? r1(10 + 5 * Math.min(1, n / M)) : 0,           // healer: 10% at Lv.1 -> 15% at Lv.30
    aoe: c.healer && on ? r1(0.5 + 5.5 * p) : 0,                     // party-wide heal 0.5% -> 6%
    reflect: c.tank && on ? r1(0.5 + 14.5 * p) : 0,                  // tank: reflects 0.5% -> 15% of damage taken
    burst: c.pellets && on ? r1(0.5 + 5.5 * p) : 0,                  // shotgun: chance to fire 2 quick extra shots
    rageCd: c.id === 'strong' && on ? r1(20 - 10 * p) : 0 };         // firefighter: x1.5 attack for 10 s below 30% HP
}
// Hero: every shot is followed by a second one; its damage grows with level up to 50% (Lv.200).
function heroSecondShot() { return Math.min(50, Math.round(S.hlv / 4)); }
function pendingCompanions() { return BAL.companions.filter(c => !S.comp[c.id] && S.allTimeBest >= c.chapter); }
function joinCompanion(id) { S.comp[id] = { lv: 0, grade: 0, shards: 0 }; }
function giveShards(n) {
  const owned = Object.keys(S.comp);
  for (let i = 0; i < n && owned.length; i++) S.comp[owned[Math.floor(Math.random() * owned.length)]].shards++;
}

// ---------- jobs ----------
function jobChoices() {
  const cur = BAL.jobs[S.job], tier = cur.tier || 0;
  if (tier >= 2 || S.bestLv < BAL.jobLevels[tier + 1]) return [];
  return Object.entries(BAL.jobs).filter(([, j]) => j.tier === tier + 1 && j.from === S.job).map(([k]) => k);
}

// ---------- idle reward ----------
function idleReward() {
  const I = BAL.idle;
  const sec = Math.min((Date.now() - S.idleStart) / 1000, I.maxHours * 3600), hours = sec / 3600;
  const scale = (1 + I.perRebirth * rebirthCount()) * (1 + I.perLevel * S.hlv);
  const goldMul = (1 + gemValue('idle', S.gUp.idle) / 100) * heroStats().goldMul * rMul('idle') * itemMul('idle') * scale;
  return {
    sec, full: sec >= I.maxHours * 3600,
    gold: Math.floor(I.killsPerHour * BAL.zombieGold(S.bestChapter, 5) * hours * goldMul),
    gem: Math.floor(I.gemsPerHour * hours * scale),
  };
}

// ---------- rebirth ----------
function rollItem() {
  const R = BAL.rarity, tot = R.reduce((a, r) => a + r.w, 0);
  let x = Math.random() * tot, r = 0;
  while (x >= R[r].w) { x -= R[r].w; r++; }
  const def = BAL.items[Math.floor(Math.random() * BAL.items.length)];
  const v = 1 + (R[r].mul - 1) * (0.85 + Math.random() * 0.3);
  return { id: def.id, r, v: Math.round(v * 1000) / 1000 };
}
function rebirthCount() { return S.rebirths + S.gemRebirths; }
function rebirthLevel() { return BAL.rebirthLevel(rebirthCount()); }
function xpMul() { return 1 + (BAL.rebirthXpStep - 1) * rebirthCount(); }   // +10% per rebirth (added, not compounded)
function rebirthPreview() { const n = rebirthCount(); return { rp: BAL.rebirthPoints(n), items: BAL.rebirthItems(n), next: BAL.rebirthLevel(n + 1) }; }
function canRebirth() { return S.hlv >= rebirthLevel(); }
// Add XP; returns number of levels gained.
function addXp(n) {
  S.xp += n * xpMul();
  let up = 0;
  while (S.xp >= BAL.xpNeed(S.hlv)) { S.xp -= BAL.xpNeed(S.hlv); S.hlv++; up++; }
  S.bestLv = Math.max(S.bestLv, S.hlv);
  return up;
}

// keep=true: paid with gems, progress is kept.
function doRebirth(keep) {
  const p = rebirthPreview();
  const got = [];
  for (let i = 0; i < p.items; i++) { const it = rollItem(); S.items.push(it); got.push(it); }
  S.rp += p.rp;
  if (keep) {
    S.gem -= BAL.gemRebirthCost(S.gemRebirths);
    S.gemRebirths++;
  } else {
    // Gold progress resets; gems and everything bought with gems stay.
    const def = defaultState();
    S.gold = 0; S.chapter = 1; S.stage = 1; S.kills = 0; S.bestChapter = 1; S.farming = false;
    S.hlv = 1; S.xp = 0;
    S.lv = def.lv;
    S.rebirths++;
  }
  saveGame();
  return { rp: p.rp, items: got };
}

// Free ticket: +25 gold-track levels on one stat, no cost (capped at the open gold max).
const TICKET_LEVELS = 25;
function useTicket(key) {
  if (S.tickets < 1 || S.lv[key] >= goldMaxLv(key) || !tierOpen(BAL.stats[key].tier)) return false;
  S.tickets--;
  S.lv[key] = Math.min(goldMaxLv(key), S.lv[key] + TICKET_LEVELS);
  return true;
}

// ---------- gem shop ----------
function chestGold() { return Math.ceil(BAL.idle.killsPerHour * BAL.gemShop.chest.hours * BAL.zombieGold(S.chapter, S.stage) * heroStats().goldMul); }
function boostLeft() { return Math.max(0, (S.boostUntil || 0) - Date.now()); }   // ms of 2x speed left
function speedMul() { return (S.speed || 1) * (boostLeft() > 0 ? BAL.gemShop.boost.mul : 1); }
