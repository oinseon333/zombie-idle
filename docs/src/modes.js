// Challenge modes: arena, world boss, tower, weekly ranking, titles and the three mode shops.
// There is no server yet, so the other players in the ranking are simulated rivals.
// A real release replaces rivalScores() with scores from a ranking server.

const DAY = 864e5, WEEK = 7 * DAY;

window.MODES = {
  arena: { name: '아레나', cur: 'medal', curName: '메달', icon: 'trophy', stat: 'atk', triesPerDay: 5, extraGem: 30 },
  wb:    { name: '월드보스', cur: 'bcoin', curName: '보스 코인', icon: 'coin', stat: 'crit', triesPerDay: 3, extraGem: 50 },
  tower: { name: '탑', cur: 'tkey', curName: '탑 열쇠', icon: 'key', stat: 'hp', triesPerDay: 0, extraGem: 0 },
  // Titles go to the top 3 of each weekly ranking and last one week.
  // Their multiplier equals one rebirth item: 1st = 신화, 2nd = 전설, 3rd = 영웅.
  titleRarity: [4, 3, 2],
  titleNames: {
    arena: ['아레나 챔피언', '아레나 준우승', '아레나 3위'],
    wb:    ['보스 학살자', '보스 사냥꾼', '보스 추격자'],
    tower: ['탑의 정복자', '탑의 등반가', '탑의 도전자'],
  },
  // Weekly settlement rewards by rank (mode currency).
  rankReward: r => r === 1 ? 300 : r === 2 ? 220 : r === 3 ? 160 : r <= 10 ? 90 : r <= 30 ? 50 : 25,
  rivals: 49,
  shops: {
    arena: [
      { id: 'a_gem',    name: '보석 30개',       cost: 100, limit: 5, give: { gem: 30 } },
      { id: 'a_ticket', name: '무료 강화권 1장', cost: 300, limit: 2, give: { ticket: 1 } },
      { id: 'a_item',   name: '환생 아이템 상자', cost: 500, limit: 1, give: { item: 1 } },
    ],
    wb: [
      { id: 'b_gem',    name: '보석 50개',       cost: 150, limit: 5, give: { gem: 50 } },
      { id: 'b_rp',     name: '환생 포인트 1',   cost: 400, limit: 2, give: { rp: 1 } },
      { id: 'b_gem2',   name: '보석 40개',       cost: 120, limit: 5, give: { gem: 40 } },
    ],
    tower: [
      { id: 't_gem',    name: '보석 40개',       cost: 120, limit: 5, give: { gem: 40 } },
      { id: 't_ticket', name: '무료 강화권 1장', cost: 250, limit: 2, give: { ticket: 1 } },
      { id: 't_item',   name: '환생 아이템 상자', cost: 450, limit: 1, give: { item: 1 } },
    ],
  },
};

// ---------- week clock ----------
// The week starts Monday 00:00 local time, so settlement happens at Sunday midnight.
function weekStart(t = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
function weekProgress() { return Math.min(1, (Date.now() - weekStart()) / WEEK); }
function todayKey() { return new Date().toDateString(); }

function defaultModes() {
  return {
    cur: { medal: 0, bcoin: 0, tkey: 0 },
    arena: { pts: 1000, tries: 0, day: '' },
    wb: { dmg: 0, tries: 0, day: '' },
    tower: { floor: 0 },
    week: { start: 0, ref: null, bought: {} },
    titles: [],          // { mode, rank, until }
  };
}

// ---------- power ----------
// Average damage multiplier from all crit tiers.
function avgCrit(st) {
  const c = st.critC / 100, s = st.superC / 100, u = st.ultraC / 100;
  return 1 - c + c * ((1 - s) * st.critD + s * ((1 - u) * st.critD * st.superD + u * st.critD * st.superD * st.ultraD));
}
function partyDps() {
  const st = heroStats();
  let d = st.atk * st.aspd * (1 + heroSecondShot() / 100);
  for (const id of Object.keys(S.comp)) { const c = compStats(id); d += c.atk * c.aspd; }
  return d * avgCrit(st);
}
function combatPower() { return partyDps() * heroStats().hp; }

// ---------- daily tries ----------
function triesLeft(m) {
  const o = M()[m];
  if (o.day !== todayKey()) { o.day = todayKey(); o.tries = 0; }
  return MODES[m].triesPerDay - o.tries;
}
function M() { return S.modes; }

// ---------- arena ----------
// Three opponents: easy / even / hard. Harder ones give more points and medals.
const ARENA_OPP = [
  { name: '쉬움', f: 0.8, win: 12, medal: 6 },
  { name: '보통', f: 1.0, win: 20, medal: 9 },
  { name: '어려움', f: 1.25, win: 30, medal: 14 },
];
function arenaFight(i, payGem) {
  if (triesLeft('arena') <= 0) {
    if (!payGem || S.gem < MODES.arena.extraGem) return null;
    S.gem -= MODES.arena.extraGem;
  } else M().arena.tries++;
  const o = ARENA_OPP[i], p = 1 / (1 + Math.pow(o.f, 4));
  const win = Math.random() < p;
  const pts = win ? o.win : -6, medal = win ? o.medal : 2;
  M().arena.pts = Math.max(0, M().arena.pts + pts);
  M().cur.medal += medal;
  return { win, pts, medal, chance: Math.round(p * 100) };
}

// ---------- world boss ----------
// A 30 second fight. Total weekly damage is the ranking score.
function wbFight(payGem) {
  if (triesLeft('wb') <= 0) {
    if (!payGem || S.gem < MODES.wb.extraGem) return null;
    S.gem -= MODES.wb.extraGem;
  } else M().wb.tries++;
  const dmg = partyDps() * 30 * (0.9 + Math.random() * 0.2);
  M().wb.dmg += dmg;
  const coin = 10 + 2 * Math.floor(Math.log10(Math.max(10, dmg)));
  M().cur.bcoin += coin;
  return { dmg, coin };
}

// ---------- tower ----------
// Floor f is the chapter-f boss made 1.5x stronger. Win if the party kills it before dying or before 30 s.
function towerEnemy(f) {
  const t = BAL.zTough(f, 10);   // tower keeps its old difficulty (the new zombie toughness is not applied here)
  return { hp: BAL.zombieHp(f, 10) / t * Math.pow(12, BAL.K) * 1.5, atk: BAL.zombieAtk(f, 10) / Math.max(1, t / 2) * BAL.bossMul.atk * 1.5 };
}
// Highest floor the party could clear right now (used to place tower rivals fairly).
function towerReach() {
  const dps = partyDps(), hp = heroStats().hp;
  let f = 0;
  while (f < 5000) { const e = towerEnemy(f + 1); if (e.hp / dps > Math.min(30, hp / e.atk)) break; f++; }
  return f;
}
function towerFight() {
  const f = M().tower.floor + 1, e = towerEnemy(f), st = heroStats();
  const killT = e.hp / partyDps(), dieT = st.hp / e.atk;
  const win = killT <= Math.min(30, dieT);
  let key = 0;
  if (win) { M().tower.floor = f; key = 5 + Math.floor(f / 5); M().cur.tkey += key; }
  return { win, floor: f, key, killT, dieT };
}

// ---------- ranking ----------
const RIVAL_NAMES_EN = ['SurvivorKing', 'ZedHunter', 'DawnPatrol', 'ShieldGuy', 'RoofKeeper', 'MartRaider', 'NightShift', 'BulletPost', 'CityEscape', 'IronGate',
  'ER_Doc', 'RescueChief', 'FireAxe', 'RadioMan', 'SubwayRat', 'StoreKing', 'GuardK', 'CamperVan', 'Signalman', 'Barricade',
  'LastOne', 'GasMask', 'Skyscraper', 'FiremanJ', 'AlleyBoss', 'BikeGuy', 'SniperA', 'AmmoDealer', 'DocWho', 'Backpacker',
  'BlockLeader', 'HeliPilot', 'Refugee', 'FoodRunner', 'Toolbox', 'BaseballClub', 'TaekwondoKid', 'PoliceCadet', 'HarborKeeper', 'LastBus',
  'Insomniac', 'Flashlight', 'Watchman', 'WaterTank', 'GasStation', 'Librarian', 'Mechanic', 'Courier', 'GymBoss'];
const RIVAL_NAMES = ['생존왕', '좀비헌터', '새벽순찰', '방패아재', '옥상지기', '마트털이', '야간근무', '총알배달', '도시탈출', '철문수비',
  '응급실', '구조대장', '불꽃도끼', '라디오맨', '지하철역', '편의점왕', '경비원K', '캠핑카', '무전병', '바리케이드',
  '최후의1인', '방독면', '고층빌딩', '소방관J', '골목대장', '자전거맨', '저격수A', '탄약상', '의사선생', '배낭여행',
  '아파트반장', '헬기조종사', '피난민', '식량담당', '공구상자', '야구부', '태권도장', '경찰학교', '항구지기', '마지막버스',
  '불면증', '손전등', '방범대', '물탱크', '주유소', '도서관장', '정비공', '택배기사', '체육관장'];

// Each week the rivals get a target score based on the player's strength at the start of the week.
// Rival scores grow over the week, so the ranking moves as the week goes on.
function makeWeekRef() {
  const perTry = partyDps() * 30;
  const spread = i => 2.3 * Math.pow(0.93, i);   // rival i reaches spread(i) times the player's expected score
  return {
    wbBase: perTry * 21 * 3,
    towerBase: Math.max(M().tower.floor, towerReach()),
    arenaMul: Array.from({ length: MODES.rivals }, (_, i) => spread(i) * (0.95 + Math.random() * 0.1)),
    towerAdd: Array.from({ length: MODES.rivals }, (_, i) => Math.round(36 * Math.pow(0.92, i) - 6 + Math.random() * 3)),
  };
}
function rivalScore(mode, i, t) {
  const r = M().week.ref;
  if (mode === 'arena') return Math.round(1000 + 120 * r.arenaMul[i] * t);
  if (mode === 'wb') return r.wbBase * r.arenaMul[i] * t;
  return Math.max(0, r.towerBase + Math.round(r.towerAdd[i] * t));
}
function myScore(mode) { return mode === 'arena' ? M().arena.pts : mode === 'wb' ? M().wb.dmg : M().tower.floor; }
function ranking(mode, t = weekProgress()) {
  const list = (LANG === 'ko' ? RIVAL_NAMES : RIVAL_NAMES_EN).slice(0, MODES.rivals).map((name, i) => ({ name, score: rivalScore(mode, i, t) }));
  list.push({ name: L('나', 'You'), score: myScore(mode), me: true });
  list.sort((a, b) => b.score - a.score || (a.me ? -1 : 1));
  return list;
}
function myRank(mode, t) { return ranking(mode, t).findIndex(e => e.me) + 1; }

// ---------- titles ----------
function activeTitles() { return M().titles.filter(t => t.until > Date.now()); }
function titleMul(stat) {
  return activeTitles().reduce((m, t) => (MODES[t.mode].stat === stat ? m * BAL.rarity[MODES.titleRarity[t.rank - 1]].mul : m), 1);
}
function titleName(t) { return MODES.titleNames[t.mode][t.rank - 1]; }

// ---------- weekly settlement ----------
// Called on load and every few seconds. Returns the settlement result once when a new week begins.
function checkWeek() {
  const w = M().week, now = weekStart();
  if (!w.ref) { w.start = now; w.ref = makeWeekRef(); return null; }
  if (w.start === now) return null;
  const res = [];
  for (const mode of ['arena', 'wb', 'tower']) {
    const rank = myRank(mode, 1), reward = MODES.rankReward(rank);
    M().cur[MODES[mode].cur] += reward;
    if (rank <= 3) M().titles.push({ mode, rank, until: now + WEEK });
    res.push({ mode, rank, reward });
  }
  M().titles = M().titles.filter(t => t.until > Date.now());
  M().arena.pts = 1000; M().wb.dmg = 0;
  w.start = now; w.bought = {}; w.ref = makeWeekRef();
  return res;
}

// ---------- mode shops ----------
function modeBuy(mode, id) {
  const item = MODES.shops[mode].find(x => x.id === id), cur = MODES[mode].cur;
  const n = M().week.bought[id] || 0;
  if (!item || n >= item.limit || M().cur[cur] < item.cost) return null;
  M().cur[cur] -= item.cost; M().week.bought[id] = n + 1;
  const g = item.give;
  if (g.gem) S.gem += g.gem;
  if (g.ticket) S.tickets += g.ticket;
  if (g.rp) S.rp += g.rp;
  if (g.shards) giveShards(g.shards);
  let it = null;
  if (g.item) { it = rollItem(); S.items.push(it); }
  return { item, got: it };
}
