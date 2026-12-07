// Language: Korean for Korean browsers, English for everyone else (?lang=ko / ?lang=en forces one).
window.LANG = (() => {
  const q = new URLSearchParams(location.search).get('lang');
  if (q === 'ko' || q === 'en') return q;
  return (navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en';
})();
// L('한국어', 'English'): pick the text for the current language.
window.L = (ko, en) => (LANG === 'ko' ? ko : en);

// English names for the data tables (data.js and modes.js stay written in Korean).
window.I18N = {
  apply() {
    document.documentElement.lang = LANG;
    if (LANG === 'ko') return;
    const set = (obj, map, field = 'name') => { for (const k in map) if (obj[k]) obj[k][field] = map[k]; };
    set(BAL.stats, { atk: 'Attack', hp: 'HP', aspd: 'Attack Speed', critC: 'Crit Chance', critD: 'Crit Damage',
      superC: 'Super Crit Chance', superD: 'Super Crit Damage', ultraC: 'Ultra Crit Chance', ultraD: 'Ultra Crit Damage' });
    BAL.tierNames = ['Basic', 'Crit', 'Super Crit', 'Ultra Crit'];
    set(BAL.gemUpgrades, { atk: 'Attack Boost', gold: 'Gold Gain', idle: 'Idle Reward', boss: 'Boss Time Limit' });
    set(BAL.gemUpgrades, { atk: 'All attack', gold: 'Gold from zombies', idle: 'Idle reward gold', boss: 'Boss fight time' }, 'desc');
    BAL.gemUpgrades.boss.fmt = v => '+' + v + 's';
    ['Common', 'Rare', 'Epic', 'Legendary', 'Mythic'].forEach((n, i) => { BAL.grades[i].name = n; BAL.rarity[i].name = n; });
    set(BAL.jobs, { base: 'Survivor', gunner: 'Rifleman', sniper: 'Sniper', brawler: 'Vanguard', heavy: 'Heavy Gunner', ace: 'Legendary Marksman', berserk: 'Chainsaw Berserker' });
    set(BAL.jobs, { gunner: 'Rapid fire', sniper: 'Slow but deadly, Crit +10%', brawler: 'Melee, much more HP', heavy: 'Machine gun spray', ace: 'Crit +20%', berserk: 'Chainsaw, highest HP' }, 'desc');
    set(BAL.rStats, { atk: 'Fury', hp: 'Toughness', gold: 'Plunder', crit: 'Focus', idle: 'Patience' });
    set(BAL.rStats, { atk: 'Attack', hp: 'HP', gold: 'Gold gain', crit: 'All crit damage', idle: 'Idle reward gold' }, 'desc');
    const items = { bat: 'Baseball Bat', axe: 'Fire Axe', rifle: 'Sniper Rifle', ammo: 'Ammo Box', medkit: 'First Aid Kit', pills: 'Emergency Pills', snack: 'Snack Bag', belt: 'Bandolier', can: 'Canned Food' };
    for (const it of BAL.items) it.name = items[it.id] || it.name;
    BAL.statNames = { atk: 'Attack', hp: 'HP', gold: 'Gold', crit: 'Crit Damage', idle: 'Idle Reward' };
    const comps = {
      nurse: ['Hana', 'Nurse', "I'll take care of the wounded. Let's go together!"],
      cook: ['Chef Park', 'Cook', 'A kitchen knife is all I need. I\'ll lead the way.'],
      police: ['Officer Kang', 'Police', 'The station is gone. Now I protect you.'],
      strong: ['Big Ma', 'Gym Owner', 'Muscles never betray you. Not even zombies can win.'],
      hunter: ['Old Choi', 'Hunter', "I've hunted all my life. One shot is enough."],
      red: ['Red', 'Mercenary', 'Pay me later. Let\'s clean this place up first.'],
    };
    for (const c of BAL.companions) if (comps[c.id]) [c.name, c.job, c.line] = comps[c.id];
    Object.assign(MODES.arena, { name: 'Arena', curName: 'Medals' });
    Object.assign(MODES.wb, { name: 'World Boss', curName: 'Boss Coins' });
    Object.assign(MODES.tower, { name: 'Tower', curName: 'Tower Keys' });
    MODES.titleNames = { arena: ['Arena Champion', 'Arena Runner-up', 'Arena Third'], wb: ['Boss Slayer', 'Boss Hunter', 'Boss Chaser'], tower: ['Tower Conqueror', 'Tower Climber', 'Tower Challenger'] };
    const shop = { a_gem: '30 Gems', a_ticket: '1 Free Upgrade Ticket', a_item: 'Rebirth Item Box', b_gem: '50 Gems', b_rp: '1 Rebirth Point', b_shard: '5 Companion Shards',
      t_gem: '40 Gems', t_ticket: '1 Free Upgrade Ticket', t_item: 'Rebirth Item Box' };
    for (const m of ['arena', 'wb', 'tower']) for (const it of MODES.shops[m] || []) it.name = shop[it.id] || it.name;
    ['Easy', 'Normal', 'Hard'].forEach((n, i) => { ARENA_OPP[i].name = n; });
    // Static page text.
    const txt = { sndAcc: 'Account', bossBtn: 'Boss Fight', resetBtn: 'Start over' };
    for (const id in txt) { const el = document.getElementById(id); if (el) el.textContent = txt[id]; }
    const tabs = { stat: 'Upgrade', gem: 'Gems', comp: 'Allies', rebirth: 'Rebirth', mode: 'Challenge' };
    document.querySelectorAll('#tabs button').forEach(b => { b.textContent = tabs[b.dataset.tab] || b.textContent; });
    document.getElementById('resetBtn').onclick = () => { if (confirm('Erase all progress?')) resetGame(); };
    document.title = 'Crayon Zombie City';
  },
};
