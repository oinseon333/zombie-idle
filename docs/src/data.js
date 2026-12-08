// Balance numbers and formulas. Tune the game here.
// Every leveled stat starts at Lv.1 (gold, reset by rebirth). Gem levels are separate and permanent.
window.BAL = {
  // Big numbers: K = how many times faster every growth curve runs (numbers get more digits),
  // M = base size of attack, HP and gold, LV = gold level cap of every stat. Applied once by scaleBalance() below.
  K: 2, KZ: 1.6, M: 10, LV: 10000, costMul: 0.02,   // costMul tuned so set 1 is done in about 6 days   // KZ: zombie growth (a bit under K, because crit and attack speed are not scaled)
  stagesPerChapter: 10,
  killsPerStage: 6,
  bossTime: 30,
  // Toughness: zombies are made sturdy enough to reach the party (so HP, melee and the healer matter).
  // It eases in smoothly over chapters 1-4 (40 stages, no jumps), full value from chapter 5 on.
  zTough: (ch, st) => ch >= 5 ? 300 : Math.pow(300, Math.pow(((ch - 1) * 10 + st - 1) / 39, 1.15)),
  zombieHp: (ch, st) => 20 * BAL.M * Math.pow(1.55, BAL.KZ * (ch - 1)) * Math.pow(1.08, BAL.KZ * (st - 1)) * BAL.zTough(ch, st),
  zombieAtk: (ch, st) => 4 * BAL.M * Math.pow(1.42, BAL.KZ * (ch - 1)) * Math.pow(1.05, BAL.KZ * (st - 1)) * Math.max(1, BAL.zTough(ch, st) / 2),
  zombieGold: (ch, st) => Math.ceil(3 * BAL.M * Math.pow(1.5, BAL.K * (ch - 1)) * Math.pow(1.06, BAL.K * (st - 1))),
  bossMul: { hp: 12, atk: 2.5, gold: 10 },
  eliteMul: { hp: 3, atk: 1.5, gold: 3 },
  bossGems: ch => 2 + Math.floor(ch / 5),
  zombieSpeed: 55,

  // kind 'mul': value = base * goldStep^(lv-1) * gemStep^glv
  // kind 'add': value = base + goldStep*(lv-1) + gemStep*glv   (glv = permanent gem levels, max gemMax)
  // tier: 0 = basic, 1 = crit, 2 = super crit, 3 = ultra crit. Super opens when crit chance and damage reach
  // their gold max in the current run; ultra likewise after super. Rebirth resets gold levels, so they close again.
  stats: {
    atk:  { name: '공격력', tier: 0, kind: 'mul', base: 10,  goldStep: 1.05, goldMax: 400, gemStep: 1.12, gemMax: 300, cost: 8,    grow: 1.06, gem: 3, gemGrow: 1, fmt: v => fmtNum(v) },
    hp:   { name: '체력',   tier: 0, kind: 'mul', base: 100, goldStep: 1.05, goldMax: 400, gemStep: 1.12, gemMax: 300, cost: 8,    grow: 1.06, gem: 3, gemGrow: 1, fmt: v => fmtNum(v) },
    aspd: { name: '공격 속도', tier: 0, kind: 'add', base: 1.0, goldStep: 0.01, goldMax: 100, gemStep: 0.02, gemMax: 100, cost: 40, grow: 1.16, gem: 5, gemGrow: 1, fmt: v => v.toFixed(4) + L('/초', '/s') },
    critC:  { name: '치명타 확률',       tier: 1, kind: 'add', base: 0, goldStep: 0.5, goldMax: 100, gemStep: 0.5, gemMax: 100, cost: 60,  grow: 1.13, gem: 5, gemGrow: 1, fmt: v => v.toFixed(3) + '%' },
    critD:  { name: '치명타 피해',       tier: 1, kind: 'add', base: 2, goldStep: 0.05, goldMax: 200, gemStep: 0.2, gemMax: 150, cost: 80, grow: 1.085, gem: 5, gemGrow: 1, fmt: v => 'x' + v.toFixed(3) },
    superC: { name: '슈퍼 치명타 확률',  tier: 2, kind: 'add', base: 0, goldStep: 0.2, goldMax: 100, gemStep: 0.3, gemMax: 100, cost: 3.2e5,  grow: 1.1, gem: 10, gemGrow: 2, fmt: v => v.toFixed(3) + '%' },
    superD: { name: '슈퍼 치명타 피해',  tier: 2, kind: 'add', base: 20, goldStep: 0.5, goldMax: 200, gemStep: 2, gemMax: 150,   cost: 3.2e5, grow: 1.05, gem: 10, gemGrow: 2, fmt: v => 'x' + fmtNum(v) },
    ultraC: { name: '울트라 치명타 확률', tier: 3, kind: 'add', base: 0, goldStep: 0.1, goldMax: 100, gemStep: 0.15, gemMax: 100, cost: 1.9e7, grow: 1.1, gem: 20, gemGrow: 3, fmt: v => v.toFixed(3) + '%' },
    ultraD: { name: '울트라 치명타 피해', tier: 3, kind: 'add', base: 500, goldStep: 10, goldMax: 200, gemStep: 50, gemMax: 150, cost: 1.9e7, grow: 1.05, gem: 20, gemGrow: 3, fmt: v => 'x' + fmtNum(v) },
  },
  tierNames: ['기본', '치명타', '슈퍼 치명타', '울트라 치명타'],
  // Set 2 opens when every stat of set 1 reaches its gold max at the same time (about a week of steady play).
  // Set 2 adds goldMax more gold levels per stat with a sharp cost jump.
  set2: { costJump: 1000, grow: 1.25 },

  // Gem shop: gold chest (2 hours of gold at the current stage), +10 s when a boss fight runs out, 2x speed for 2 hours.
  gemShop: { chest: { cost: 30, hours: 2 }, bossExtend: { cost: 10, sec: 10 }, boost: { cost: 30, minutes: 120, mul: 2 } },
  // Gem-only boosts.
  gemUpgrades: {
    atk:  { name: '공격력 증폭', desc: '모든 공격력', per: 10, cost: 15, step: 5, fmt: v => '+' + v + '%' },
    gold: { name: '골드 획득량', desc: '좀비 처치 골드', per: 10, cost: 15, step: 5, fmt: v => '+' + v + '%' },
    idle: { name: '방치 보상', desc: '방치 보상 골드', per: 20, cost: 20, step: 8, fmt: v => '+' + v + '%' },
    boss: { name: '보스 제한시간', desc: '보스전 시간', per: 1, cost: 20, step: 10, max: 30, fmt: v => '+' + v + '초' },
  },

  // Idle reward: gold is fine, gems are only a trickle.
  idle: { maxHours: 8, killsPerHour: 450, gemsPerHour: 1.5, shardsPerHour: 0.5, autoPopupMinutes: 5,
    perRebirth: 0.15,          // idle reward x(1 + 0.15 per rebirth)
    perLevel: 0.005 },         // and x(1 + 0.005 per hero level)


  grades: [
    { name: '일반', color: '#9aa0a6', mul: 1 },
    { name: '희귀', color: '#3d8bfd', mul: 1.2 },
    { name: '영웅', color: '#a855f7', mul: 1.5 },
    { name: '전설', color: '#f59e0b', mul: 2 },
    { name: '신화', color: '#ef4444', mul: 3 },
  ],
  heroGradeCost: [60, 200, 600, 1800],
  compGradeCost: [150, 450, 1300, 4000],   // gems; needs Lv.30 of the current grade, then the level starts over
  compMaxLv: 30,
  bossShards: [0, 2],
  // n = levels over all grades; one level costs as much gold as ~40 zombies of the chapter n chapters after joining,
  // so Lv.30 of the first grade comes about 30 chapters after the ally joins.
  compLevelCost: (lv, c, grade = 0) => Math.ceil(40 * BAL.zombieGold(c.chapter + grade * 30 + lv, 1)),

  // Job change: first at hero level 100, second at level 250 (best level ever). Kept through rebirth.
  jobs: {
    base: { name: '생존자', weapon: 'gunb_pistol', melee: false, atk: 1, hp: 1, aspd: 1, crit: 0 },
    gunner:  { name: '돌격소총병', tier: 1, from: 'base', weapon: 'guna_m4', melee: false, atk: 1.3, hp: 1.2, aspd: 1.3, crit: 0, desc: '빠른 연사' },
    sniper:  { name: '저격수', tier: 1, from: 'base', weapon: 'guna_snipe', melee: false, atk: 2, hp: 1, aspd: 0.6, crit: 10, desc: '느리지만 강한 한 발, 치명타 +10%' },
    brawler: { name: '돌격대', tier: 1, from: 'base', weapon: 'wq_samuraisword', melee: true, atk: 1.4, hp: 1.8, aspd: 1.1, crit: 0, desc: '근접 공격, 체력 대폭 증가' },
    heavy:   { name: '중화기 사수', tier: 2, from: 'gunner', weapon: 'guna_mg', melee: false, atk: 1.4, hp: 1.5, aspd: 1.8, crit: 0, desc: '기관총 난사' },
    ace:     { name: '전설의 명사수', tier: 2, from: 'sniper', weapon: 'guna_snipe', melee: false, atk: 3.6, hp: 1.2, aspd: 0.7, crit: 20, desc: '치명타 +20%' },
    berserk: { name: '전기톱 광전사', tier: 2, from: 'brawler', weapon: 'wq_clz', melee: true, atk: 1.8, hp: 3, aspd: 1.4, crit: 5, desc: '전기톱, 체력 최강' },
  },
  jobLevels: [0, 100, 250],

  // Hero level: XP from kills. Each level multiplies attack and HP.
  xpKill: (ch, st) => Math.ceil(4 * Math.pow(1.42, ch - 1) * Math.pow(1.04, st - 1)),
  xpBossMul: 15,
  // Catch-up. Levels, jobs, grades, gem stats, rebirths and items can make the hero far stronger than the
  // chapter. Then zombies grow along: a zombie takes ~T s of the hero's own damage (crits included; allies are
  // not counted, so every ally that joins or grades up really speeds the party up) and the
  // hero survives ~H hits. T rises 2 s -> 4 s and H falls 80 -> 40 over chapters 1-10, so it tightens gradually.
  // A stronger hero is still a bit faster (10x -> 1.1x, 10^20x -> 3x).
  catchUp: (h, ch, st, dps) => {
    const k = Math.min(1, (ch - 1) / 9), T = 2 + 2 * k, H = 80 - 40 * k;
    const f = r => r <= 1 ? 1 : r / (1 + 0.1 * Math.log10(r));
    return { hp: f((dps || h.atk * h.aspd * avgCrit(h)) * T / BAL.zombieHp(ch, st)),
             atk: f(h.hp / (BAL.zombieAtk(ch, st) * H)) };
  },
  xpNeed: lv => Math.ceil(300 * Math.pow(1.036, lv - 1)),
  levelStep: 1.01,

  // Rebirth: opens at hero level 200, then +10 levels each time (200, 210, 220, ...).
  // Rebirth resets hero level to 1. Each rebirth adds +10% XP (compounding) and a few rebirth points,
  // tuned so the previous rebirth level is reached about 1.1x faster.
  rebirthLevel: n => 200 + 10 * n,
  rebirthXpStep: 1.1,
  rebirthPoints: n => 2 + Math.floor(n / 3),
  gemRebirthCost: n => Math.ceil(300 * Math.pow(1.4, n)),     // keeps progress, costs gems
  rebirthItems: n => 1 + Math.floor(n / 2),
  // Rebirth stats bought with rebirth points (1 point per level): value multiplies by step^lv.
  rStats: {
    atk:  { name: '분노', desc: '공격력', step: 1.05 },
    hp:   { name: '강인함', desc: '체력', step: 1.05 },
    gold: { name: '약탈', desc: '골드 획득', step: 1.06 },
    crit: { name: '집중', desc: '모든 치명타 피해', step: 1.05 },
    idle: { name: '인내', desc: '방치 보상 골드', step: 1.1 },
  },
  // Rebirth items: each owned item multiplies its stat. Rarity sets the value.
  rarity: [
    { name: '일반', color: '#9aa0a6', mul: 1.01, w: 55 },
    { name: '희귀', color: '#3d8bfd', mul: 1.02, w: 27 },
    { name: '영웅', color: '#a855f7', mul: 1.04, w: 12 },
    { name: '전설', color: '#f59e0b', mul: 1.08, w: 5 },
    { name: '신화', color: '#ef4444', mul: 1.15, w: 1 },
  ],
  items: [
    { id: 'bat',    name: '야구방망이', stat: 'atk' },
    { id: 'axe',    name: '소방 도끼', stat: 'atk' },
    { id: 'rifle',  name: '저격총', stat: 'crit' },
    { id: 'ammo',   name: '탄약 상자', stat: 'crit' },
    { id: 'medkit', name: '구급상자', stat: 'hp' },
    { id: 'pills',  name: '비상약', stat: 'hp' },
    { id: 'snack',  name: '과자 봉지', stat: 'gold' },
    { id: 'belt',   name: '탄띠', stat: 'gold' },
    { id: 'can',    name: '통조림', stat: 'idle' },
  ],
  statNames: { atk: '공격력', hp: '체력', gold: '골드', crit: '치명타 피해', idle: '방치 보상' },

  companions: [
    { id: 'nurse', atkPct: 0, hpPct: 100,  name: '하나',   job: '간호사', skin: 'nurse',       weapon: 'wq_cross',                melee: false, healer: true, ratio: 0.35, aspd: 0.9, chapter: 3,  line: '다친 사람은 제가 맡을게요. 같이 가요!' },
    { id: 'cook', atkPct: 20, hpPct: 300,   name: '박주방', job: '요리사', skin: 'cook',        weapon: 'wq_cleaver', melee: true,  tank: true, ratio: 0.2, aspd: 1.2, chapter: 6,  line: '식칼 하나면 충분하지. 앞장서겠어.' },
    { id: 'police', atkPct: 40, hpPct: 130, name: '강보안', job: '경찰',   skin: 'police',      weapon: 'guna_shotgun',    melee: false, pellets: 3, ratio: 0.5, aspd: 0.5, chapter: 10, line: '경찰서는 끝났어. 이제 너희를 지킨다.' },
    { id: 'strong', atkPct: 60, hpPct: 200, name: '마동철', job: '소방관', skin: 'strongblack', weapon: 'wq_extinguisher', melee: true,  bigWeapon: 1.3, ratio: 1.3, aspd: 0.8, chapter: 15, line: '불길보다 좀비가 쉽지. 다 비켜!' },
    { id: 'hunter', atkPct: 150, hpPct: 80, name: '최노인', job: '사냥꾼', skin: 'man5',        weapon: 'guna_snipe',      melee: false, ratio: 5,   aspd: 0.25, chapter: 20, line: '사냥이라면 평생 해 왔지. 한 발이면 돼.' },
    { id: 'red', atkPct: 10, hpPct: 110,    name: '레드',   job: '용병',   skin: 'woman5',      weapon: 'guna_mg',         melee: false, ratio: 0.15, aspd: 4, chapter: 30, line: '보수는 나중에. 일단 쓸어버리자.' },
  ],
};

// Turn the hand-tuned table above into the big-number version (keeps every ratio, so the pacing stays the same).
(function scaleBalance() {
  const { K, M, LV } = BAL, P = Math.pow;
  for (const s of Object.values(BAL.stats)) {
    const f = (s.goldMax - 1) / (LV - 1);          // one old level = this many new levels
    if (s.kind === 'mul') { s.goldStep = P(s.goldStep, f * K); s.gemStep = P(s.gemStep, K); s.base *= M; }
    else s.goldStep *= f;                            // same max value, just split into finer levels
    s.cost = 8 * M * P(s.cost / 8, K) * f * BAL.costMul;         // f: a level is f of an old level, so it costs f as much
    s.grow = P(s.grow, f * K);
    s.set2grow = P(BAL.set2.grow, f * K);
    s.goldMax = LV;
  }
  BAL.set2.costJump = P(BAL.set2.costJump, K);
  for (const m of [BAL.bossMul, BAL.eliteMul]) for (const k in m) m[k] = P(m[k], K);
  BAL.bossMul.hp = 4; BAL.eliteMul.hp = 2.5;   // zombies are tough now, so bosses and elites need a smaller extra
  // Grades and jobs are plain percentage boosts (not scaled), so they never blow past the zombies.
  BAL.levelStep = P(BAL.levelStep, K);
  for (const k of ['atk', 'hp', 'gold', 'idle']) BAL.rStats[k].step = P(BAL.rStats[k].step, K);
})();
// Items and titles multiply attack, HP and gold K times as strongly (crit stays as it is).
function bigMul(stat, v) { return stat === 'crit' ? v : Math.pow(v, BAL.K); }

// ---------- leveled stat helpers ----------
// Gold track (lv, starts at 1, reset by rebirth): set 1 = Lv.1..goldMax, set 2 = goldMax+1..goldMax*2 (after set 2 opens).
// Gem track (glv, starts at 0, kept forever): opens for a stat once its gold track has reached goldMax.
function statValue(key, lv, glv = 0) {
  const s = BAL.stats[key];
  return s.kind === 'mul' ? s.base * Math.pow(s.goldStep, lv - 1) * Math.pow(s.gemStep, glv) : s.base + s.goldStep * (lv - 1) + s.gemStep * glv;
}
function goldCostAt(key, lv) {
  const s = BAL.stats[key];
  if (lv < s.goldMax) return Math.ceil(s.cost * Math.pow(s.grow, lv - 1));
  return Math.ceil(s.cost * Math.pow(s.grow, s.goldMax - 2) * BAL.set2.costJump * Math.pow(s.set2grow, lv - s.goldMax));
}
function gemCostAt(key, glv) { const s = BAL.stats[key]; return s.gem + s.gemGrow * glv; }
function gemValue(key, lv) { return BAL.gemUpgrades[key].per * lv; }
function gemCost(key, lv) { const u = BAL.gemUpgrades[key]; return u.cost + u.step * lv; }

// ---------- number formats: K, M, B, then aa..az, ba..bz, ... ----------
function fmtNum(n) {
  if (!isFinite(n)) return '∞';
  if (n < 1000) return n < 10 && n % 1 ? n.toFixed(1) : Math.floor(n).toString();
  const i = Math.floor(Math.log10(n) / 3);
  const v = n / Math.pow(1000, i);
  let u;
  if (i <= 3) u = ['K', 'M', 'B'][i - 1];
  else { const k = i - 4; u = String.fromCharCode(97 + Math.floor(k / 26) % 26) + String.fromCharCode(97 + (k % 26)); }
  return (v < 10 ? v.toFixed(2) : v < 100 ? v.toFixed(1) : Math.floor(v)) + u;
}
function fmtTime(sec) {
  sec = Math.floor(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? L(`${h}시간 ${m}분`, `${h}h ${m}m`) : m ? L(`${m}분 ${s}초`, `${m}m ${s}s`) : L(`${s}초`, `${s}s`);
}
