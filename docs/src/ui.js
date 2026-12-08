// HTML interface around the battle canvas: currencies, level, tabs, popups.
const $ = id => document.getElementById(id);
const img = (src, cls = '') => `<img src="${src}" class="${cls}">`;
const btnBg = ok => `background-image:url(${ok ? ASSETS.ui.btnYellow : ASSETS.ui.btnGray})`;
const TABS = ['stat', 'gem', 'comp', 'rebirth', 'mode'];

// x1.3 -> '+30%', x0.6 -> '-40%'
const pct = m => (m >= 1 ? '+' : '') + Math.round((m - 1) * 100) + '%';
window.UI = {
  tab: 'stat',
  mtab: 'arena',        // challenge sub tab
  rmode: 'arena',       // ranking board shown
  mult: 1,              // buy multiplier for leveled stats: 1, 10, 100 or 0 (= max)

  init() {
    const U = ASSETS.ui;
    document.querySelectorAll('[data-icon]').forEach(el => { el.src = U[el.dataset.icon]; });
    document.querySelectorAll('[data-bg]').forEach(el => { el.style.backgroundImage = `url(${U[el.dataset.bg]})`; });
    document.querySelectorAll('#tabs button').forEach(b => { b.onclick = () => { if (window.Fight && Fight.active) return; this.tab = b.dataset.tab; this.render(); }; });
    $('bossBtn').onclick = () => window.battle && battle.retryBoss();
    $('idleBtn').onclick = () => this.openIdle(false);
    // Game speed: x1 -> x1.5 -> x2 (x2 opens at chapter 30).
    const spd = () => { const b = boostLeft(); $('spdBtn').textContent = 'x' + speedMul() + (b ? ' ⚡' + Math.ceil(b / 60000) + L('분', 'm') : ''); };
    this.spd = spd;
    $('spdBtn').onclick = () => {
      const cur = S.speed || 1;
      if (cur === 1) S.speed = 1.5;
      else if (cur === 1.5 && S.allTimeBest >= 30) S.speed = 2;
      else { if (cur === 1.5) this.toast(L('x2 배속은 챕터 30부터 열려요', 'x2 speed unlocks at chapter 30')); S.speed = 1; }
      Sound.play('click'); spd(); saveGame();
    };
    spd();
    $('modal').onclick = e => { if (e.target.id === 'modal' && this.modalClosable) this.closeModal(); };
    $('list').addEventListener('pointerdown', () => { this._press = true; });
    const release = () => { if (!this._press) return; this._press = false; if (this._dirty) { this._dirty = false; setTimeout(() => this.render(), 30); } };
    window.addEventListener('pointerup', release); window.addEventListener('pointercancel', release);
    $('list').onclick = e => { const b = e.target.closest('button[data-act]'); if (b && !b.disabled) this.act(b.dataset.act, b.dataset.key); };
    // Sound toggles in the top bar.
    const snd = (id, k, on, off) => { const b = $(id); const show = () => { b.textContent = Sound.pref[k] ? on : off; b.classList.toggle('off', !Sound.pref[k]); };
      b.onclick = () => { Sound.unlock(); Sound.setPref(k, !Sound.pref[k]); show(); }; show(); };
    snd('sndBgm', 'bgm', L('♪ 음악', '♪ Music'), L('♪ 꺼짐', '♪ Off')); snd('sndSfx', 'sfx', L('효과음', 'SFX'), L('효과음 꺼짐', 'SFX off'));
    if (!Auth.ready()) $('sndAcc').style.display = 'none';   // account button appears once login is set up
    $('sndAcc').onclick = () => { if (!(window.Fight && Fight.active)) this.accountPopup(); };
    checkMilestones();
    const wk = checkWeek(); if (wk) setTimeout(() => this.weekPopup(wk), 800);
    this.render();
  },

  // ---------- tab content ----------
  render() {
    // While a finger is on the list, wait: redrawing would replace the button under it and the tap would be lost.
    if (this._press) { this._dirty = true; return; }
    document.querySelectorAll('#tabs button').forEach(b => {
      const on = b.dataset.tab === this.tab;
      b.style.backgroundImage = `url(${ASSETS.ui['tab_' + b.dataset.tab] || ASSETS.ui.btnTab})`;
      b.classList.toggle('on', on);   // the open tab is bright and raised, the others are the same colour but dim
      b.classList.toggle('dot', (b.dataset.tab === 'rebirth' && (canRebirth() || jobChoices().length > 0)));
    });
    const f = { stat: 'statTab', gem: 'gemTab', comp: 'compTab', rebirth: 'rebirthTab', mode: 'modeTab' }[this.tab];
    $('list').innerHTML = this[f]();
    this.refreshTop();
  },

  row(left, right, extraCls = '') {
    return `<div class="row ${extraCls}" style="background-image:url(${ASSETS.ui.panel})">${left}<div class="info-r">${right}</div></div>`;
  },
  btn(act, key, icon, label, ok) {
    return `<button class="buy" data-act="${act}" data-key="${key}" style="${btnBg(ok)}" ${ok ? '' : 'disabled'}>${icon ? img(icon) : ''}<span>${label}</span></button>`;
  },
  head(text, sub = '') { return `<div class="sec">${text}${sub ? `<span>${sub}</span>` : ''}</div>`; },

  // Gold track: how many levels the current multiplier buys and the total gold cost.
  plan(key) {
    const want = this.mult || 1e9, cap = goldMaxLv(key);
    let lv = S.lv[key], n = 0, total = 0;
    while (n < want && lv < cap) {
      const c = goldCostAt(key, lv);
      if (this.mult === 0 && total + c > S.gold) break;
      total += c; lv++; n++;
    }
    if (n === 0) return S.lv[key] < cap ? { n: 1, total: goldCostAt(key, S.lv[key]) } : null;
    return { n, total };
  },

  statTab() {
    const mults = [[1, 'x1'], [10, 'x10'], [100, 'x100'], [0, L('최대', 'Max')]];
    const sp = set1Progress();
    let out = `<div class="setinfo">${S.set2 ? L('<b>2세트 개방!</b> 골드 강화 최대 레벨이 2배가 되었어요 (비용 급증)', '<b>Set 2 open!</b> Gold upgrade cap doubled (costs jump)') : L(`<b>1세트</b> ${sp.done}/${sp.total} 능력치 최대 · 모두 최대로 올리면 2세트가 열려요`, `<b>Set 1</b> ${sp.done}/${sp.total} stats maxed · max them all to open Set 2`)}</div>`;
    if (S.tickets > 0) out += `<div class="setinfo ticket">${L(`무료 강화권 ${S.tickets}장 · 능력치 옆 [무료권]을 누르면 +${TICKET_LEVELS}레벨`, `${S.tickets} free upgrade tickets · tap [Ticket] next to a stat for +${TICKET_LEVELS} levels`)}</div>`;
    out += `<div class="mults">${mults.map(([m, l]) => `<button data-act="mult" data-key="${m}" class="${this.mult === m ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    for (let t = 0; t <= 3; t++) {
      const open = tierOpen(t);
      const keys = Object.keys(BAL.stats).filter(k => BAL.stats[k].tier === t);
      out += this.head(BAL.tierNames[t], open ? (t > 0 && tierDone(t) ? L('완료', 'Done') : '') : L(`이번 판에서 ${BAL.tierNames[t - 1]} 골드 강화를 끝까지 올리면 열려요`, `Opens when ${BAL.tierNames[t - 1]} gold upgrades are maxed this run`));
      for (const key of keys) {
        const s = BAL.stats[key], lv = S.lv[key], glv = S.glv[key] || 0, cap = goldMaxLv(key), p = this.plan(key);
        const now = statValue(key, lv, glv);
        const next = p ? statValue(key, Math.min(cap, lv + p.n), glv) : null;
        const ok = open && p && S.gold >= p.total;
        const setTag = S.set2 && lv >= s.goldMax ? `<span class="settag">${L('2세트', 'Set 2')}</span>` : '';
        const gOpen = gemOpen(key), gMax = glv >= s.gemMax, gc = gemCostAt(key, glv);
        let right = this.btn('stat', key, ASSETS.ui.gold, !p ? L('최대', 'Max') : (p.n > 1 ? `+${p.n} ` : '') + fmtNum(p.total), ok);
        right += gOpen ? this.btn('gemStat', key, ASSETS.ui.gem, gMax ? L('최대', 'Max') : fmtNum(gc), !gMax && S.gem >= gc)
                       : `<div class="lockhint">${L(`보석: 골드 Lv.${s.goldMax} 달성 시`, `Gems: at gold Lv.${s.goldMax}`)}</div>`;
        if (S.tickets > 0 && open && lv < cap) right += this.btn('ticket', key, null, L('무료권', 'Ticket'), true);
        out += this.row(
          `<div class="info"><b>${s.name}</b> <span class="lv">Lv.${lv}/${cap}</span>${setTag}${glv ? `<span class="gemzone">${L('보석', 'Gem')} +${glv}</span>` : ''}
           <div class="val">${s.fmt(now)}${next !== null ? ' → ' + s.fmt(next) : L(' (최대)', ' (max)')}</div>
           <div class="val small">${L('보석 레벨은 환생해도 유지', 'Gem levels stay after rebirth')} (${glv}/${s.gemMax})</div></div>`, right, open ? '' : 'dim');
      }
    }
    return out;
  },

  gemTab() {
    const G = BAL.gemShop, bl = boostLeft();
    const shop = this.head(L('보석 상점', 'Gem Shop')) +
      this.row(`<div class="info"><b>${L('골드 상자', 'Gold chest')}</b><div class="val">${L(`지금 스테이지에서 ${G.chest.hours}시간 동안 버는 골드를 바로 받아요`, `${G.chest.hours} hours of gold here`)}</div><div class="val">${L('받는 골드', 'Gold')} <b>${fmtNum(chestGold())}</b></div></div>`,
        this.btn('gchest', 'chest', ASSETS.ui.gem, fmtNum(G.chest.cost), S.gem >= G.chest.cost)) +
      this.row(`<div class="info"><b>${L('2배속 부스터', '2x speed boost')}</b><div class="val">${L(`${G.boost.minutes / 60}시간 동안 전투 속도 x${G.boost.mul} (배속 버튼과 곱해져요)`, `x${G.boost.mul} battle speed for ${G.boost.minutes / 60} h (stacks with the speed button)`)}${bl ? L(` · 남은 시간 ${Math.ceil(bl / 60000)}분`, ` · ${Math.ceil(bl / 60000)} min left`) : ''}</div></div>`,
        this.btn('gboost', 'boost', ASSETS.ui.gem, fmtNum(G.boost.cost), S.gem >= G.boost.cost)) +
      this.row(`<div class="info"><b>${L('보스 시간 연장', 'Boss time extension')}</b><div class="val">${L(`보스전 시간이 끝나면 보석 ${G.bossExtend.cost}개로 ${G.bossExtend.sec}초 더 (보스마다 1번)`, `When a boss fight times out: ${G.bossExtend.cost} gems for ${G.bossExtend.sec} more seconds (once per fight)`)}</div></div>`, '');
    return shop + this.head(L('보석 강화', 'Gem Upgrades'), L('보석은 보스·방치 보상·도전 상점에서 얻어요', 'Gems come from bosses, idle rewards and challenge shops')) + Object.keys(BAL.gemUpgrades).map(key => {
      const u = BAL.gemUpgrades[key], lv = S.gUp[key], maxed = u.max && gemValue(key, lv) >= u.max, c = gemCost(key, lv);
      const val = `${u.desc} ${u.fmt(gemValue(key, lv))}` + (maxed ? L(' (최대)', ' (max)') : ' → ' + u.fmt(gemValue(key, lv + 1)));
      return this.row(`<div class="info"><b>${u.name}</b> <span class="lv">Lv.${lv}</span><div class="val">${val}</div></div>`,
        this.btn('gem', key, ASSETS.ui.gem, maxed ? L('최대', 'Max') : fmtNum(c), !maxed && S.gem >= c));
    }).join('');
  },

  gradeTag(g) { const G = BAL.grades[g]; return `<span class="grade" style="background:${G.color}">${G.name}</span>`; },

  compTab() {
    const P = ASSETS.portraits;
    const hg = S.heroGrade, hMax = hg >= BAL.grades.length - 1, hc = BAL.heroGradeCost[hg], st = heroStats();
    let out = this.head(L('주인공', 'Hero'));
    out += this.row(
      `${img(P.hero, 'portrait')}<div class="info"><b>${jobDef().name}</b> <span class="lv">Lv.${S.hlv}</span> ${this.gradeTag(hg)}
       <div class="val">${L('공격력', 'Attack')} ${fmtNum(st.atk)} · ${L('체력', 'HP')} ${fmtNum(st.hp)} · ${L('2연발', '2nd shot')} ${heroSecondShot()}%</div>
       <div class="val small">${L('등급 보너스', 'Grade bonus')} ${pct(BAL.grades[hg].mul)}${hMax ? '' : ' → ' + pct(BAL.grades[hg + 1].mul)}</div></div>`,
      this.btn('heroGrade', 'hero', ASSETS.ui.gem, hMax ? L('최고 등급', 'Top grade') : L(`등급업 ${hc}`, `Grade up ${hc}`), !hMax && S.gem >= hc));
    out += this.head(L('동료', 'Allies'), L('Lv.30이 되면 보석으로 등급업, 레벨은 처음부터', 'At Lv.30, grade up with gems; level starts over'));
    for (const c of BAL.companions) {
      const own = S.comp[c.id];
      if (!own) { out += this.row(`${img(P[c.skin], 'portrait locked')}<div class="info"><b>???</b><div class="val">${L(`챕터 ${c.chapter}에서 만날 수 있어요`, `Meet at chapter ${c.chapter}`)}</div></div>`, '', 'dim'); continue; }
      const cs = compStats(c.id), M = BAL.compMaxLv, lc = BAL.compLevelCost(own.lv, c, own.grade);
      const gMax = own.grade >= BAL.grades.length - 1, gc = BAL.compGradeCost[own.grade], lvFull = own.lv >= M;
      const sp = c.healer ? (cs.aoe ? L(`광역힐 ${cs.aoe}%`, `Party heal ${cs.aoe}%`) : '')
        : !own.grade ? '' : c.tank ? L(`피해 반사 ${cs.reflect}%`, `Reflect ${cs.reflect}%`)
        : c.pellets ? L(`연사 확률 ${cs.burst}%`, `Burst ${cs.burst}%`)
        : c.id === 'red' ? L(`공속 x${(cs.aspd / c.aspd).toFixed(2)}`, `Fire rate x${(cs.aspd / c.aspd).toFixed(2)}`)
        : c.id === 'hunter' ? L(`공격력 x${(1.1 + 0.4 * ((own.grade - 1) * M + own.lv) / ((BAL.grades.length - 1) * M)).toFixed(2)}`, 'ATK bonus')
        : c.id === 'strong' ? L(`체력 30% 미만 10초 공격력 x1.5 · 쿨 ${cs.rageCd}초`, `Rage x1.5 · CD ${cs.rageCd}s`) : '';
      out += this.row(
        `${img(P[c.skin], 'portrait')}<div class="info"><b>${c.name}</b> <span class="lv">${c.job} Lv.${own.lv}/${M}</span> ${this.gradeTag(own.grade)}
         <div class="val">${c.healer ? L(`힐러 · 10초마다 ${cs.heal}% 회복`, `Healer · heals ${cs.heal}% every 10s`)
           : `${c.melee ? L('근접', 'Melee') : L('원거리', 'Ranged')} · ${L('공격력', 'Attack')} ${fmtNum(cs.atk)} (${L('주인공의', 'hero')} ${cs.share}%) · ${cs.aspd.toFixed(2)}${L('발/초', '/s')}`} · ${L('체력', 'HP')} ${fmtNum(cs.hp)}</div>
         <div class="val small">${sp ? '★ ' + sp : L('희귀 등급부터 특수 능력', 'Special from Rare grade')}</div></div>`,
        (lvFull ? this.btn('compLv', c.id, null, L('최대', 'Max'), false) : this.btn('compLv', c.id, ASSETS.ui.gold, fmtNum(lc), S.gold >= lc)) +
        this.btn('compGrade', c.id, lvFull && !gMax ? ASSETS.ui.gem : null, gMax ? L('최고', 'Top') : lvFull ? fmtNum(gc) : L(`Lv.30에 등급업 (${fmtNum(gc)})`, `Grade up at Lv.30 (${fmtNum(gc)})`), !gMax && lvFull && S.gem >= gc));
    }
    return out;
  },

  rebirthTab() {
    const need = rebirthLevel(), pv = rebirthPreview(), ready = canRebirth();
    const gc = BAL.gemRebirthCost(S.gemRebirths);
    let out = this.head(L('환생', 'Rebirth'), L(`지금까지 ${rebirthCount()}번`, `${rebirthCount()} so far`));
    out += `<div class="guide" style="background-image:url(${ASSETS.ui.panel})">
      <b>${ready ? L('환생할 수 있어요!', 'You can rebirth!') : L(`주인공 Lv.${need}에 환생이 열려요`, `Rebirth opens at hero Lv.${need}`)}</b>
      <div class="xpbar"><div style="width:${Math.min(100, S.hlv / need * 100)}%"></div><span>Lv.${S.hlv} / ${need}</span></div>
      <ul>
        <li>${L(`보상: 환생 포인트 <b>${pv.rp}</b>, 환생 아이템 <b>${pv.items}개</b>, 경험치 영구 +10%`, `Rewards: <b>${pv.rp}</b> rebirth points, <b>${pv.items}</b> rebirth items, permanent +10% XP`)}</li>
        <li>${L('일반 환생: 레벨·챕터·골드·골드 강화가 <b>처음(Lv.1)으로</b> 돌아가요. 보석과 보석 강화는 그대로!', 'Normal rebirth: level, chapter, gold and gold upgrades go <b>back to Lv.1</b>. Gems and gem upgrades stay!')}</li>
        <li>${L(`보석 환생: <b>초기화 없이</b> 보상만 받아요 (보석 ${fmtNum(gc)})`, `Gem rebirth: get the rewards <b>without resetting</b> (${fmtNum(gc)} gems)`)}</li>
        <li>${L(`다음 환생은 Lv.${pv.next}에 열려요. 동료·등급·전직·환생 보상은 유지돼요`, `Next rebirth opens at Lv.${pv.next}. Allies, grades, jobs and rebirth rewards stay`)}</li>
      </ul>
      <div class="m-btns">
        <button class="mbtn" data-act="rebirth" data-key="reset" style="background-image:url(${ASSETS.ui.btnOrange})" ${ready ? '' : 'disabled'}>${L('환생하기', 'Rebirth')}</button>
        <button class="mbtn" data-act="rebirth" data-key="keep" style="background-image:url(${ASSETS.ui.btnGreen})" ${ready && S.gem >= gc ? '' : 'disabled'}>${img(ASSETS.ui.gem, 'ad')}${fmtNum(gc)}</button>
      </div></div>`;

    // Job change.
    const choices = jobChoices(), tier = jobDef().tier || 0;
    out += this.head(L('전직', 'Job'), L(`현재: ${jobDef().name}`, `Now: ${jobDef().name}`));
    if (choices.length) {
      for (const k of choices) {
        const j = BAL.jobs[k];
        out += this.row(`<div class="info"><b>${j.name}</b><div class="val">${L('공격력', 'Attack')} ${pct(j.atk)} · ${L('체력', 'HP')} ${pct(j.hp)} · ${L('공속', 'Speed')} ${pct(j.aspd)}</div><div class="val small">${j.desc}</div></div>`,
          this.btn('job', k, null, L('전직', 'Change'), true));
      }
    } else if (tier < 2) {
      out += this.row(`<div class="info"><div class="val">${L(`최고 레벨 Lv.${BAL.jobLevels[tier + 1]}을 달성하면 ${tier + 1}차 전직을 할 수 있어요 (지금 최고 Lv.${S.bestLv})`, `Reach best Lv.${BAL.jobLevels[tier + 1]} to unlock job tier ${tier + 1} (best now Lv.${S.bestLv})`)}</div></div>`, '', 'dim');
    }

    // Rebirth stats.
    out += this.head(L('환생 스탯', 'Rebirth Stats'), L(`포인트 ${S.rp}`, `${S.rp} points`));
    for (const k of Object.keys(BAL.rStats)) {
      const r = BAL.rStats[k], lv = S.rStats[k];
      out += this.row(`<div class="info"><b>${r.name}</b> <span class="lv">Lv.${lv}</span><div class="val">${r.desc} x${fmtMul(rMul(k))} → x${fmtMul(rMul(k) * r.step)}</div></div>`,
        this.btn('rStat', k, null, L('1포인트', '1 point'), S.rp >= 1));
    }

    // Rebirth items, grouped by item and rarity.
    out += this.head(L('환생 아이템', 'Rebirth Items'), L(`${S.items.length}개 · 효과는 서로 곱해져요`, `${S.items.length} · effects multiply`));
    if (!S.items.length) out += this.row(`<div class="info"><div class="val">${L('환생하면 아이템을 얻어요', 'Rebirth to get items')}</div></div>`, '', 'dim');
    const totals = {};
    for (const it of S.items) { const d = BAL.items.find(x => x.id === it.id); totals[d.stat] = (totals[d.stat] || 1) * it.v; }
    if (S.items.length) out += `<div class="itemsum">${Object.entries(totals).map(([k, v]) => `${BAL.statNames[k]} x${fmtMul(v)}`).join(' · ')}</div>`;
    out += `<div class="items">${S.items.slice().sort((a, b) => b.r - a.r).map(it => {
      const d = BAL.items.find(x => x.id === it.id), R = BAL.rarity[it.r];
      return `<div class="item" style="border-color:${R.color}">${img(ASSETS.items[it.id])}<div>${d.name}</div><small style="color:${R.color}">${R.name}</small><small>${BAL.statNames[d.stat]} x${it.v.toFixed(3)}</small></div>`;
    }).join('')}</div>`;
    return out;
  },

  async act(act, key) {
    if (window.Fight && Fight.active) return;
    Sound.play(['stat', 'gemStat', 'ticket', 'gem', 'compLv', 'rStat', 'mbuy'].includes(act) ? 'upgrade' : 'click');
    if (act === 'mult') { this.mult = +key; return this.render(); }
    if (act === 'stat' || act === 'gemStat' || act === 'ticket') {
      if (act === 'stat') {
        const p = this.plan(key); if (!p || S.gold < p.total) return;
        S.gold -= p.total; S.lv[key] += p.n;
      } else if (act === 'gemStat') {
        const c = gemCostAt(key, S.glv[key] || 0);
        if (!gemOpen(key) || S.gem < c || (S.glv[key] || 0) >= BAL.stats[key].gemMax) return;
        S.gem -= c; S.glv[key] = (S.glv[key] || 0) + 1;
      } else if (!useTicket(key)) return;
      if (key === 'hp' && window.battle) { const h = battle.hero, d = heroStats().hp - h.hpMax; h.hpMax += d; h.hp += d; }
      if (checkMilestones()) this.set2Popup();
    } else if (act === 'gchest') {
      const c = BAL.gemShop.chest.cost; if (S.gem < c) return;
      const g = chestGold(); S.gem -= c; S.gold += g;
      this.toast(L(`골드 +${fmtNum(g)}`, `Gold +${fmtNum(g)}`));
    } else if (act === 'gboost') {
      const B = BAL.gemShop.boost; if (S.gem < B.cost) return;
      S.gem -= B.cost; S.boostUntil = Math.max(Date.now(), S.boostUntil || 0) + B.minutes * 60000;
      this.spd && this.spd(); this.toast(L(`2배속 부스터 ${B.minutes / 60}시간!`, `2x speed for ${B.minutes / 60} h!`));
    } else if (act === 'gem') {
      const c = gemCost(key, S.gUp[key]); if (S.gem < c) return;
      S.gem -= c; S.gUp[key]++;
    } else if (act === 'heroGrade') {
      const c = BAL.heroGradeCost[S.heroGrade]; if (S.gem < c) return;
      S.gem -= c; S.heroGrade++;
      this.toast(L(`주인공이 ${BAL.grades[S.heroGrade].name} 등급이 되었어요!`, `Hero is now ${BAL.grades[S.heroGrade].name}!`));
    } else if (act === 'compLv') {
      const o = S.comp[key], c = BAL.compLevelCost(o.lv, compDef(key), o.grade); if (S.gold < c || o.lv >= BAL.compMaxLv) return;
      S.gold -= c; o.lv++;
    } else if (act === 'compGrade') {
      const o = S.comp[key], c = BAL.compGradeCost[o.grade]; if (S.gem < c || o.lv < BAL.compMaxLv || o.grade >= BAL.grades.length - 1) return;
      S.gem -= c; o.grade++; o.lv = 0;
      this.toast(L(`${compDef(key).name}이(가) ${BAL.grades[o.grade].name} 등급이 되었어요!`, `${compDef(key).name} is now ${BAL.grades[o.grade].name}!`));
    } else if (act === 'rebirth') {
      return this.confirmRebirth(key === 'keep');
    } else if (act === 'job') {
      S.job = key; window.battle && battle.applyJob();
      this.toast(L(`${BAL.jobs[key].name}(으)로 전직했어요!`, `You are now a ${BAL.jobs[key].name}!`));
    } else if (act === 'rStat') {
      if (S.rp < 1) return; S.rp--; S.rStats[key]++;
    } else if (act === 'mtab') { this.mtab = key;
    } else if (act === 'rmode') { this.rmode = key;
    } else if (act === 'arena' || act === 'arenaGem') {
      const r = arenaFight(+key, act === 'arenaGem'); if (!r) return;
      saveGame();
      return Fight.start({ mode: 'arena', title: L(`아레나 · ${ARENA_OPP[+key].name} 상대`, `Arena · ${ARENA_OPP[+key].name}`), result: r, onEnd: () => this.resultPopup(r.win ? L('승리!', 'Victory!') : L('패배', 'Defeat'), L(`승리 확률 ${r.chance}%`, `Win chance ${r.chance}%`), L(`점수 ${r.pts > 0 ? '+' : ''}${r.pts} · 메달 +${r.medal}`, `Score ${r.pts > 0 ? '+' : ''}${r.pts} · Medals +${r.medal}`), r.win) });
    } else if (act === 'wb' || act === 'wbGem') {
      const r = wbFight(act === 'wbGem'); if (!r) return;
      saveGame();
      return Fight.start({ mode: 'wb', title: L('월드보스', 'World Boss'), result: r,
        onEnd: () => this.resultPopup(L('월드보스 공격 끝!', 'World Boss attack over!'), L('30초 동안 넣은 피해', 'Damage dealt in 30s'), L(`피해 ${fmtNum(r.dmg)} · 보스 코인 +${r.coin}`, `Damage ${fmtNum(r.dmg)} · Boss Coins +${r.coin}`), true) });
    } else if (act === 'tower') {
      const r = towerFight();
      saveGame();
      return Fight.start({ mode: 'tower', title: L(`탑 ${r.floor}층`, `Tower floor ${r.floor}`), floor: r.floor, result: r, onEnd: () => this.resultPopup(r.win ? L(`${r.floor}층 돌파!`, `Floor ${r.floor} cleared!`) : L(`${r.floor}층 실패`, `Floor ${r.floor} failed`),
        r.win ? L(`탑 별 +${r.key}`, `Tower Stars +${r.key}`) : (r.killT > 30 ? L('30초 안에 쓰러뜨리지 못했어요. 공격력을 올려보세요', 'Could not win within 30s. Raise your attack') : L('먼저 쓰러졌어요. 체력을 올려보세요', 'You fell first. Raise your HP')),
        L(`처치 시간 ${r.killT < 999 ? r.killT.toFixed(1) + '초' : '너무 김'} · 버티는 시간 ${r.dieT < 999 ? r.dieT.toFixed(1) + '초' : '충분'}`, `Kill time ${r.killT < 999 ? r.killT.toFixed(1) + 's' : 'too long'} · Survive ${r.dieT < 999 ? r.dieT.toFixed(1) + 's' : 'enough'}`), r.win) });
    } else if (act === 'mbuy') {
      const [mode, id] = key.split(':'), r = modeBuy(mode, id); if (!r) return;
      this.toast(r.got ? L(`${BAL.rarity[r.got.r].name} ${BAL.items.find(d => d.id === r.got.id).name} 획득! (x${r.got.v})`, `Got ${BAL.rarity[r.got.r].name} ${BAL.items.find(d => d.id === r.got.id).name}! (x${r.got.v})`) : L(`${r.item.name} 구매 완료`, `Bought ${r.item.name}`));
    }
    saveGame();
    this.render();
  },

  confirmRebirth(keep) {
    const pv = rebirthPreview(), gc = BAL.gemRebirthCost(S.gemRebirths);
    this.openModal(`
      <div class="m-title">${keep ? L('보석 환생할까요?', 'Gem rebirth?') : L('환생할까요?', 'Rebirth?')}</div>
      <div class="m-sub">${keep ? L(`보석 ${fmtNum(gc)}개를 쓰고, 지금 진행은 그대로 유지돼요.`, `Spend ${fmtNum(gc)} gems and keep your current progress.`) : L('레벨·챕터·골드·골드 강화가 Lv.1로 돌아가요. 보석과 보석 강화는 유지돼요.', 'Level, chapter, gold and gold upgrades go back to Lv.1. Gems and gem upgrades stay.')}</div>
      <div class="m-rewards"><div><b>${L('환생 포인트', 'Rebirth points')} +${pv.rp}</b></div><div><b>${L(`아이템 ${pv.items}개`, `${pv.items} items`)}</b></div><div><b>${L('경험치', 'XP')} +10%</b></div></div>
      <div class="m-btns">
        <button class="mbtn" id="rbNo" style="background-image:url(${ASSETS.ui.btnGray})">${L('취소', 'Cancel')}</button>
        <button class="mbtn" id="rbYes" style="background-image:url(${ASSETS.ui.btnOrange})">${L('환생!', 'Rebirth!')}</button>
      </div>`);
    $('rbNo').onclick = () => this.closeModal();
    $('rbYes').onclick = () => {
      if (!canRebirth() || (keep && S.gem < gc)) return this.closeModal();
      const res = doRebirth(keep);
      if (window.battle) { battle.startStage(); }
      this.openModal(`
        <div class="m-title">${L('환생 완료!', 'Rebirth complete!')}</div>
        <div class="m-sub">${L(`환생 포인트 +${res.rp} · 환생 탭에서 스탯을 올리세요`, `Rebirth points +${res.rp} · spend them in the Rebirth tab`)}</div>
        <div class="items">${res.items.map(it => { const d = BAL.items.find(x => x.id === it.id), R = BAL.rarity[it.r];
          return `<div class="item" style="border-color:${R.color}">${img(ASSETS.items[it.id])}<div>${d.name}</div><small style="color:${R.color}">${R.name}</small><small>${BAL.statNames[d.stat]} x${it.v.toFixed(3)}</small></div>`; }).join('')}</div>
        <div class="m-btns"><button class="mbtn" id="rbOk" style="background-image:url(${ASSETS.ui.btnGreen})">${L('확인', 'OK')}</button></div>`);
      $('rbOk').onclick = () => { this.tab = 'rebirth'; this.closeModal(); this.render(); };
    };
  },

  // Guide popups.
  rebirthReady() {
    if (this._rbShown === rebirthLevel()) return;
    this._rbShown = rebirthLevel();
    this.render();
    this.openModal(`<div class="m-title">${L('환생이 열렸어요!', 'Rebirth unlocked!')}</div>
      <div class="m-sub">${L(`주인공이 Lv.${S.hlv}에 도달했어요. 환생하면 더 빠르게 강해져요.`, `Your hero reached Lv.${S.hlv}. Rebirth to grow stronger faster.`)}</div>
      <div class="m-line">${L(`환생 포인트·아이템·경험치 +10%를 받고 Lv.1부터 다시 시작해요. 보석은 유지돼요.<br>다음 환생은 Lv.${rebirthPreview().next}에 열려요.`, `Get rebirth points, items and +10% XP, then restart from Lv.1. Gems stay.<br>Next rebirth opens at Lv.${rebirthPreview().next}.`)}</div>
      <div class="m-btns"><button class="mbtn" id="gLater" style="background-image:url(${ASSETS.ui.btnGray})">${L('나중에', 'Later')}</button>
      <button class="mbtn" id="gGo" style="background-image:url(${ASSETS.ui.btnOrange})">${L('환생 탭 보기', 'Open Rebirth tab')}</button></div>`);
    $('gLater').onclick = () => this.closeModal();
    $('gGo').onclick = () => { this.tab = 'rebirth'; this.closeModal(); this.render(); };
  },
  // ---------- challenge tab ----------
  modeTab() {
    const I = ASSETS.modes, m = S.modes;
    let out = `<div class="curbar">${['arena', 'wb', 'tower'].map(k => `<span>${img(I[MODES[k].icon])}${MODES[k].curName} <b>${fmtNum(m.cur[MODES[k].cur])}</b></span>`).join('')}</div>`;
    const subs = [['arena', L('아레나', 'Arena')], ['wb', L('월드보스', 'Boss')], ['tower', L('탑', 'Tower')], ['rank', L('랭킹', 'Rank')], ['title', L('칭호', 'Titles')]];
    out += `<div class="mults">${subs.map(([k, l]) => `<button data-act="mtab" data-key="${k}" class="${this.mtab === k ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const left = fmtTime((weekStart() + WEEK - Date.now()) / 1000);
    const rankLine = k => L(`이번 주 순위 <b>${myRank(k)}위</b> · 정산까지 ${left}`, `This week <b>#${myRank(k)}</b> · resets in ${left}`);
    if (this.mtab === 'arena') {
      const t = triesLeft('arena');
      out += this.head(L('아레나', 'Arena'), L(`오늘 ${t}/${MODES.arena.triesPerDay}회`, `Today ${t}/${MODES.arena.triesPerDay}`));
      out += this.row(`${img(I.trophy, 'portrait')}<div class="info"><b>${L('내 점수', 'My score')} ${m.arena.pts}</b><div class="val">${rankLine('arena')}</div><div class="val small">${L('이기면 점수·메달, 지면 점수 -6 · 메달 +2', 'Win: score and medals · Lose: score -6, medals +2')}</div></div>`, '');
      ARENA_OPP.forEach((o, i) => {
        const p = Math.round(100 / (1 + Math.pow(o.f, 4)));
        out += this.row(`${img(ASSETS.portraits.hero, 'portrait')}<div class="info"><b>${L(`${o.name} 상대`, `${o.name} rival`)}</b> <span class="lv">${L('전투력', 'Power')} ${fmtNum(combatPower() * o.f * o.f)}</span>
          <div class="val">${L(`승리 확률 ${p}% · 승리 시 +${o.win}점 · 메달 ${o.medal}`, `Win chance ${p}% · win +${o.win} pts · ${o.medal} medals`)}</div></div>`,
          t > 0 ? this.btn('arena', i, null, L('도전', 'Fight'), true) : this.btn('arenaGem', i, ASSETS.ui.gem, MODES.arena.extraGem, S.gem >= MODES.arena.extraGem));
      });
      out += this.modeShop('arena');
    } else if (this.mtab === 'wb') {
      const t = triesLeft('wb');
      out += this.head(L('월드보스', 'World Boss'), L(`오늘 ${t}/${MODES.wb.triesPerDay}회`, `Today ${t}/${MODES.wb.triesPerDay}`));
      out += this.row(`${img(I.coin, 'portrait')}<div class="info"><b>${L('이번 주 누적 피해', 'Damage this week')} ${fmtNum(m.wb.dmg)}</b><div class="val">${rankLine('wb')}</div>
        <div class="val small">${L(`30초 동안 파티 전체가 공격 · 예상 피해 ${fmtNum(partyDps() * 30)}`, `Whole party attacks for 30s · expected ${fmtNum(partyDps() * 30)}`)}</div></div>`,
        t > 0 ? this.btn('wb', '-', null, L('공격', 'Attack'), true) : this.btn('wbGem', '-', ASSETS.ui.gem, MODES.wb.extraGem, S.gem >= MODES.wb.extraGem));
      out += this.modeShop('wb');
    } else if (this.mtab === 'tower') {
      const f = m.tower.floor + 1, e = towerEnemy(f), kt = e.hp / partyDps(), dt = heroStats().hp / e.atk;
      out += this.head(L('탑', 'Tower'), L('횟수 제한 없음 · 층은 환생해도 유지', 'No limit · floors stay after rebirth'));
      out += this.row(`${img(I.tower, 'portrait')}<div class="info"><b>${L(`최고 ${m.tower.floor}층`, `Best floor ${m.tower.floor}`)}</b><div class="val">${rankLine('tower')}</div>
        <div class="val small">${L(`${f}층 보스: 처치 ${kt < 999 ? kt.toFixed(1) + '초' : '너무 김'} / 버팀 ${dt < 999 ? dt.toFixed(1) + '초' : '충분'} (30초 제한)`, `Floor ${f} boss: kill ${kt < 999 ? kt.toFixed(1) + 's' : 'too long'} / survive ${dt < 999 ? dt.toFixed(1) + 's' : 'enough'} (30s limit)`)}</div></div>`,
        this.btn('tower', '-', null, L(`${f}층 도전`, `Floor ${f}`), true));
      out += this.modeShop('tower');
    } else if (this.mtab === 'rank') {
      out += `<div class="mults">${['arena', 'wb', 'tower'].map(k => `<button data-act="rmode" data-key="${k}" class="${this.rmode === k ? 'on' : ''}">${MODES[k].name}</button>`).join('')}</div>`;
      out += this.head(L(`${MODES[this.rmode].name} 주간 랭킹`, `${MODES[this.rmode].name} Weekly Ranking`), L(`매주 일요일 자정 정산 · ${left} 남음`, `Resets Sunday midnight · ${left} left`));
      const list = ranking(this.rmode), me = list.findIndex(e => e.me);
      const fmtS = v => this.rmode === 'tower' ? L(v + '층', 'F' + v) : this.rmode === 'wb' ? fmtNum(v) : v + L('점', ' pts');
      list.forEach((e, i) => {
        if (i >= 10 && i !== me) return;
        const medal = i < 3 ? `<span class="grade" style="background:${BAL.rarity[MODES.titleRarity[i]].color}">${MODES.titleNames[this.rmode][i]}</span>` : '';
        out += `<div class="rk ${e.me ? 'me' : ''}"><b>${i + 1}</b><span>${e.name} ${medal}</span><em>${fmtS(e.score)}</em></div>`;
      });
    out += `<div class="val small rknote">${L(`보상: 1위 ${MODES.rankReward(1)} · 2위 ${MODES.rankReward(2)} · 3위 ${MODES.rankReward(3)} · 10위까지 ${MODES.rankReward(10)} · 30위까지 ${MODES.rankReward(30)} · 그 외 ${MODES.rankReward(31)} ${MODES[this.rmode].curName}<br>1~3위는 칭호를 1주일 동안 받아요. 다른 플레이어는 서버 연결 전까지 가상 순위예요.`, `Rewards: #1 ${MODES.rankReward(1)} · #2 ${MODES.rankReward(2)} · #3 ${MODES.rankReward(3)} · top 10 ${MODES.rankReward(10)} · top 30 ${MODES.rankReward(30)} · others ${MODES.rankReward(31)} ${MODES[this.rmode].curName}<br>Top 3 get a title for one week. Other players are simulated rivals for now.`)}</div>`;
    } else {
      out += this.head(L('내 칭호', 'My Titles'), L('1~3위 칭호는 1주일 동안 효과가 있어요', 'Top 3 titles last one week'));
      const act = activeTitles();
      if (!act.length) out += `<div class="setinfo">${L('아직 칭호가 없어요. 주간 랭킹 3위 안에 들면 받아요!', 'No titles yet. Finish top 3 in a weekly ranking to earn one!')}</div>`;
      for (const t of act) {
        const r = BAL.rarity[MODES.titleRarity[t.rank - 1]];
        out += this.row(`${img(I.crown, 'portrait')}<div class="info"><b>${titleName(t)}</b> <span class="grade" style="background:${r.color}">${r.name}</span>
          <div class="val">${BAL.statNames[MODES[t.mode].stat]} x${r.mul}</div><div class="val small">${L('남은 시간', 'Time left')} ${fmtTime((t.until - Date.now()) / 1000)}</div></div>`, '');
      }
      out += this.head(L('칭호 효과표', 'Title Effects'), L('환생 아이템 1개와 같은 효과', 'Same as one rebirth item'));
      for (const k of ['arena', 'wb', 'tower']) {
        out += this.row(`${img(I.crown, 'portrait')}<div class="info"><b>${MODES[k].name}</b><div class="val">${[0, 1, 2].map(i => `${L(`${i + 1}위`, `#${i + 1}`)} ${MODES.titleNames[k][i]} · ${BAL.statNames[MODES[k].stat]} x${BAL.rarity[MODES.titleRarity[i]].mul}`).join('<br>')}</div></div>`, '');
      }
    }
    return out;
  },
  modeShop(mode) {
    const c = MODES[mode], have = S.modes.cur[c.cur];
    let out = this.head(L(`${c.name} 상점`, `${c.name} Shop`), L(`${c.curName}로 구매 · 매주 구매 횟수 초기화`, `Buy with ${c.curName} · limits reset weekly`));
    for (const it of MODES.shops[mode]) {
      const n = S.modes.week.bought[it.id] || 0, ok = n < it.limit && have >= it.cost;
      out += this.row(`${img(ASSETS.modes[c.icon], 'portrait')}<div class="info"><b>${it.name}</b><div class="val small">${L('이번 주', 'This week')} ${n}/${it.limit}</div></div>`,
        this.btn('mbuy', `${mode}:${it.id}`, ASSETS.modes[c.icon], n >= it.limit ? L('품절', 'Sold out') : fmtNum(it.cost), ok));
    }
    return out;
  },
  resultPopup(title, sub, line, good) {
    this.openModal(`<div class="m-title">${title}</div><div class="m-sub">${sub}</div><div class="m-line">${line}</div>
      <div class="m-btns"><button class="mbtn" id="rOk" style="background-image:url(${good ? ASSETS.ui.btnGreen : ASSETS.ui.btnGray})">${L('확인', 'OK')}</button></div>`);
    $('rOk').onclick = () => { this.closeModal(); this.render(); };
  },
  weekPopup(res) {
    const lines = res.map(r => `${MODES[r.mode].name} <b>${L(r.rank + '위', '#' + r.rank)}</b> · ${MODES[r.mode].curName} +${r.reward}${r.rank <= 3 ? L(` · 칭호 「${MODES.titleNames[r.mode][r.rank - 1]}」`, ` · title "${MODES.titleNames[r.mode][r.rank - 1]}"`) : ''}`).join('<br>');
    this.resultPopup(L('주간 랭킹 정산!', 'Weekly ranking results!'), L('지난주 결과 보상이 도착했어요', 'Rewards for last week have arrived'), lines, true);
  },
  set2Popup() {
    this.openModal(`<div class="m-title">${L('2세트가 열렸어요!', 'Set 2 unlocked!')}</div>
      <div class="m-sub">${L('1세트의 모든 능력치를 끝까지 올렸어요.', 'You maxed every stat in Set 1.')}</div>
      <div class="m-line">${L('이제 골드 강화 최대 레벨이 2배가 돼요.<br>대신 비용이 크게 올라서 성장이 느려져요. 환생·보석·동료를 함께 키우세요!', 'The gold upgrade cap is now doubled.<br>Costs rise sharply, so grow rebirth, gems and allies too!')}</div>
      <div class="m-btns"><button class="mbtn" id="s2Ok" style="background-image:url(${ASSETS.ui.btnGreen})">${L('좋아!', 'Great!')}</button></div>`);
    $('s2Ok').onclick = () => { this.closeModal(); this.render(); };
  },
  jobReady() {
    const key = (jobDef().tier || 0) + 1;
    if (this._jobShown === key) return;
    this._jobShown = key;
    this.toast(L(`${key}차 전직이 열렸어요! 환생 탭에서 직업을 고르세요`, `Job tier ${key} unlocked! Pick a job in the Rebirth tab`));
    this.render();
  },

  // ---------- top bar & battle overlay ----------
  refreshTop() {
    $('gold').textContent = fmtNum(S.gold);
    $('gem').textContent = fmtNum(S.gem);
    const boss = S.stage === BAL.stagesPerChapter && !S.farming;
    $('stage').textContent = L(`챕터 ${S.chapter} - ${boss ? '보스' : S.stage}`, `Chapter ${S.chapter} - ${boss ? 'Boss' : S.stage}`);
    $('bossBtn').style.display = S.farming ? 'block' : 'none';
    $('lvText').textContent = `Lv.${S.hlv}`;
  },
  refresh() { this.render(); },
  paused() { return $('modal').style.display === 'flex' || Platform.adPlaying; },

  tick(b) {
    if (this.spd && S.boostUntil) this.spd();
    $('gold').textContent = fmtNum(S.gold);
    $('lvText').textContent = `Lv.${S.hlv}`;
    $('xpFill').style.width = Math.min(100, S.xp / BAL.xpNeed(S.hlv) * 100) + '%';
    const boss = S.stage === BAL.stagesPerChapter && !S.farming;
    const p = boss ? b.bossTimeLeft / b.bossTimeMax : S.kills / BAL.killsPerStage;
    $('progFill').style.width = (Math.max(0, Math.min(1, p)) * 100) + '%';
    $('progFill').style.backgroundColor = boss ? '#e0303a' : S.farming ? '#f0a020' : '#43c463';   // boss timer red, farming amber, kills green
    $('progText').textContent = boss ? L(`보스 제한시간 ${Math.ceil(Math.max(0, b.bossTimeLeft))}초`, `Boss time ${Math.ceil(Math.max(0, b.bossTimeLeft))}s`) : (S.farming ? L('골드 모으는 중 · 강해지면 보스 도전!', 'Farming gold · fight the boss when ready!') : `${S.kills} / ${BAL.killsPerStage}`);
    this._t = (this._t || 0) + 1;
    if (this._t % 30 === 0) {
      const r = idleReward();
      $('idleTime').textContent = r.full ? L('가득 참!', 'Full!') : fmtTime(r.sec);
      $('idleBtn').classList.toggle('full', r.full);
      this.updateAffordable();
    }
  },

  updateAffordable() {
    const sig = [this.tab, Math.floor(Math.log10(S.gold + 1) * 20), S.gem, S.hlv, S.rp].join();
    if (sig !== this._sig) { this._sig = sig; this.render(); }
  },

  // ---------- popups ----------
  openModal(html, closable = true) {
    this.modalClosable = closable;
    $('modalBox').innerHTML = html;
    $('modal').style.display = 'flex';
  },
  closeModal() { $('modal').style.display = 'none'; this.checkCompanions(); },

  openIdle(onReturn) {
    const r = idleReward(), U = ASSETS.ui;
    const empty = r.gold <= 0 && r.gem <= 0;
    this.openModal(`
      <div class="m-title">${img(U.idle, 'm-icon')}${onReturn ? L('자리를 비운 동안 좀비를 처치했어요!', 'Zombies defeated while you were away!') : L('방치 보상', 'Idle Reward')}</div>
      <div class="m-sub">${L(`쌓인 시간 ${fmtTime(r.sec)} / 최대 ${BAL.idle.maxHours}시간`, `Time stored ${fmtTime(r.sec)} / max ${BAL.idle.maxHours}h`)}</div>
      <div class="m-rewards">
        <div>${img(U.gold)}<b>${fmtNum(r.gold)}</b></div>
        <div>${img(U.gem)}<b>${fmtNum(r.gem)}</b></div>
      </div>
      <div class="m-btns">
        <button class="mbtn" id="idleClaim" style="background-image:url(${U.btnGreen})" ${empty ? 'disabled' : ''}>${L('받기', 'Claim')}</button>
        ${Platform.canReward() && !empty ? `<button class="mbtn" id="idleAd" style="background-image:url(${U.btnYellow})">▶ ${L('광고 보고 2배', 'Watch ad: x2')}</button>` : ''}
      </div>`);
    $('idleClaim').onclick = () => this.claimIdle(1);
    if ($('idleAd')) $('idleAd').onclick = async () => {
      $('idleAd').disabled = $('idleClaim').disabled = true;
      if (await Platform.showAd('rewarded')) this.claimIdle(2);
      else { $('idleAd').remove(); $('idleClaim').disabled = false; this.toast(L('지금은 광고가 없어요. 나중에 다시 해 보세요', 'No ad available right now. Try again later')); }
    };
  },

  claimIdle(mul) {
    const r = idleReward();
    S.gold += r.gold * mul; S.gem += r.gem * mul;
    S.idleStart = Date.now();
    saveGame();
    this.closeModal();
    this.toast(L(`골드 ${fmtNum(r.gold * mul)}, 보석 ${r.gem * mul}개를 받았어요`, `Got ${fmtNum(r.gold * mul)} gold and ${r.gem * mul} gems`));
    this.render();
  },

  checkCompanions() {
    if ($('modal').style.display === 'flex') return;
    const c = pendingCompanions()[0];
    if (!c) return;
    joinCompanion(c.id);
    saveGame();
    this.openModal(`
      <div class="m-title">${L('새로운 동료를 만났어요!', 'A new ally joins you!')}</div>
      ${img(ASSETS.portraits[c.skin], 'm-portrait')}
      <div class="m-name">${c.name} <span>${c.job}</span></div>
      <div class="m-line">“${c.line}”</div>
      <div class="m-sub">${c.melee ? L('근접', 'Melee') : L('원거리', 'Ranged')}${L(' 공격 · 동료 탭에서 강화할 수 있어요', ' · upgrade in the Allies tab')}</div>
      <div class="m-btns"><button class="mbtn" id="compOk" style="background-image:url(${ASSETS.ui.btnGreen})">${L('함께 가자!', "Let's go!")}</button></div>`, false);
    $('compOk').onclick = () => { this.closeModal(); window.battle && battle.syncCompanions(); this.render(); };
  },

  accountPopup() {
    const acc = Auth.isAccount(), U = ASSETS.ui;
    this.openModal(`
      <div class="m-title">${L('내 계정', 'My Account')}</div>
      <div class="m-sub">${Auth.label()}</div>
      <div class="m-line">${acc ? L('진행 상황이 클라우드에 자동 저장돼요. 다른 기기에서도 이어서 할 수 있어요.', 'Progress is saved to the cloud. Continue on any device.') : L('게스트는 이 기기에만 저장돼요. 계정을 연결하면 지금 진행 상황을 그대로 옮겨요.', 'Guests save on this device only. Link an account to keep your progress.')}</div>
      <div class="m-btns" style="flex-direction:column">
        ${acc ? `<button class="mbtn" id="accOut" style="background-image:url(${U.btnGray})">${L('로그아웃', 'Log out')}</button>`
          : `<button class="sbtn kakao" id="accKakao">${L('카카오 계정 연결', 'Link Kakao')}</button><button class="sbtn google" id="accGoogle"><b>G</b> ${L('Google 계정 연결', 'Link Google')}</button>`}
      </div>`);
    const link = p => { saveGame(); if (!Auth.signIn(p)) this.toast(L('로그인 설정이 아직 안 되어 있어요', 'Login is not set up yet')); };
    if (acc) $('accOut').onclick = async () => { saveGame(); await Auth.cloudSave(S); Auth.signOut(); location.reload(); };
    else { $('accKakao').onclick = () => link('kakao'); $('accGoogle').onclick = () => link('google'); }
  },

  toast(msg) {
    const t = $('toast');
    t.textContent = msg; t.classList.add('show');
    clearTimeout(this._toastT);
    this._toastT = setTimeout(() => t.classList.remove('show'), 2200);
  },
};

function fmtMul(v) { return v < 1000 ? v.toFixed(2) : fmtNum(v); }
