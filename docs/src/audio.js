// Music and sound effects, all synthesized with the Web Audio API (no sound files, so no license issues).
// Browsers only allow sound after the first tap, so everything starts on the first pointer press.
window.Sound = (() => {
  let ctx = null, master, sfxBus, bgmBus, noiseBuf = null;
  const pref = Object.assign({ bgm: true, sfx: true }, JSON.parse(localStorage.getItem('zombie-sound') || '{}'));
  const last = {};

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.9;
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.connect(master);
    bgmBus = ctx.createGain(); bgmBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    applyPref(); applyMute();
  }
  function applyPref() {
    if (!ctx) return;
    sfxBus.gain.value = pref.sfx ? 0.55 : 0;
    bgmBus.gain.value = pref.bgm ? 0.2 : 0;
  }
  // Muted by the platform setting or while an ad plays.
  let muted = false, adMute = false;
  function applyMute() { if (master) master.gain.value = muted || adMute ? 0 : 0.9; }
  function setMuted(b) { muted = b; applyMute(); }
  function setAdMute(b) { adMute = b; applyMute(); }
  function setPref(k, v) { pref[k] = v; localStorage.setItem('zombie-sound', JSON.stringify(pref)); applyPref(); }

  // ---------- building blocks ----------
  function tone(type, f0, f1, dur, vol, t = ctx.currentTime, bus = sfxBus, delay = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t + delay);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + delay + dur);
    g.gain.setValueAtTime(0.0001, t + delay); g.gain.exponentialRampToValueAtTime(vol, t + delay + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
    o.connect(g); g.connect(bus); o.start(t + delay); o.stop(t + delay + dur + 0.02);
  }
  function noise(dur, vol, filter, f0, f1, t = ctx.currentTime, bus = sfxBus, q = 1, delay = 0) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; s.loop = true;
    f.type = filter; f.Q.value = q; f.frequency.setValueAtTime(f0, t + delay);
    if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, t + delay + dur);
    g.gain.setValueAtTime(0.0001, t + delay); g.gain.exponentialRampToValueAtTime(vol, t + delay + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + delay + dur);
    s.connect(f); f.connect(g); g.connect(bus); s.start(t + delay, Math.random() * 0.5); s.stop(t + delay + dur + 0.02);
  }
  const ok = (name, ms) => { const n = performance.now(); if (n - (last[name] || 0) < ms) return false; last[name] = n; return true; };

  // ---------- effects ----------
  const GUNS = {
    pistol: () => { noise(0.09, 0.5, 'bandpass', 2200, 900, undefined, undefined, 1.2); tone('sine', 160, 50, 0.09, 0.5); },
    revolver: () => { noise(0.14, 0.6, 'bandpass', 1600, 600); tone('sine', 140, 40, 0.12, 0.6); },
    smg: () => { noise(0.05, 0.4, 'bandpass', 2600, 1400, undefined, undefined, 1.5); tone('square', 120, 60, 0.04, 0.15); },
    rifle: () => { noise(0.08, 0.55, 'highpass', 1800, 900); tone('sine', 180, 60, 0.08, 0.5); },
    sniper: () => { noise(0.35, 0.7, 'lowpass', 5000, 300); tone('sine', 120, 30, 0.3, 0.8); },
    shotgun: () => { noise(0.22, 0.75, 'lowpass', 3500, 400); tone('sine', 110, 35, 0.2, 0.8); },
    mg: () => { noise(0.05, 0.45, 'bandpass', 1800, 900, undefined, undefined, 1.2); tone('sine', 140, 50, 0.05, 0.35); },
  };
  const FX = {
    melee: () => noise(0.16, 0.35, 'bandpass', 500, 2600, undefined, undefined, 3),
    hit: () => { tone('sine', 190, 60, 0.08, 0.45); noise(0.03, 0.3, 'highpass', 3000); },
    crit: () => { FX.hit(); tone('square', 880, 880, 0.12, 0.12); tone('triangle', 1320, 1320, 0.14, 0.12, undefined, undefined, 0.03); },
    super: () => { FX.hit(); tone('square', 660, 990, 0.2, 0.15); tone('triangle', 990, 1480, 0.25, 0.15); noise(0.2, 0.3, 'bandpass', 800, 3000, undefined, undefined, 2); },
    ultra: () => { noise(0.6, 0.8, 'lowpass', 1200, 80); tone('sine', 110, 28, 0.6, 0.9); tone('square', 1320, 1760, 0.3, 0.12); tone('triangle', 1980, 2640, 0.35, 0.1, undefined, undefined, 0.05); },
    zdie: () => { tone('sawtooth', 150, 60, 0.32, 0.18); noise(0.12, 0.35, 'lowpass', 900, 200); },
    hurt: () => { noise(0.1, 0.35, 'lowpass', 900, 300); tone('sine', 230, 110, 0.12, 0.3); },
    coin: () => { tone('sine', 1320, 1320, 0.06, 0.2); tone('sine', 1760, 1760, 0.08, 0.2, undefined, undefined, 0.05); },
    upgrade: () => { tone('triangle', 660, 660, 0.07, 0.25); tone('triangle', 990, 990, 0.1, 0.25, undefined, undefined, 0.06); },
    click: () => tone('sine', 900, 700, 0.04, 0.2),
    level: () => [523, 659, 784, 1046].forEach((f, i) => tone('square', f, f, 0.1, 0.12, undefined, undefined, i * 0.08)),
    boss: () => { tone('sawtooth', 110, 104, 1.0, 0.25); tone('sawtooth', 165, 156, 1.0, 0.18); noise(0.9, 0.2, 'lowpass', 300, 120); },
    thunder: () => { noise(0.08, 0.5, 'highpass', 2500, 1200); noise(1.6, 0.6, 'lowpass', 600, 60, undefined, undefined, 1, 0.12); tone('sine', 60, 30, 1.2, 0.4, undefined, undefined, 0.1); },
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone('triangle', f, f, 0.16, 0.22, undefined, undefined, i * 0.09)),
    lose: () => [440, 392, 349, 262].forEach((f, i) => tone('triangle', f, f * 0.98, 0.25, 0.2, undefined, undefined, i * 0.16)),
  };
  // gap: the same effect is not repeated faster than this (ms), so fast attacks do not get noisy.
  const GAP = { hit: 35, crit: 50, super: 70, ultra: 120, coin: 70, zdie: 60, hurt: 120, melee: 60, gun: 45 };
  function play(name) {
    if (!ctx || !pref.sfx || ctx.state !== 'running') return;
    if (!ok(name, GAP[name] || 30)) return;
    (FX[name] || (() => {}))();
  }
  function gun(kind) {
    if (!ctx || !pref.sfx || ctx.state !== 'running') return;
    if (!GUNS[kind]) return play('melee');
    if (ok('gun', GAP.gun)) GUNS[kind]();
  }

  // ---------- music: a small step sequencer ----------
  // Normal: A-minor lo-fi groove at 96 BPM. Boss: faster, darker and with a driving bass.
  const N = n => 440 * Math.pow(2, (n - 69) / 12);
  const SONGS = {
    normal: { bpm: 96, bass: [45, 45, 41, 43], chords: [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]], lead: [69, 72, 76, 74, 72, 69, 67, 64] },
    boss: { bpm: 132, bass: [40, 40, 41, 39], chords: [[52, 55, 58], [53, 56, 60], [51, 55, 58], [52, 55, 58]], lead: [64, 67, 70, 71, 70, 67, 63, 64] },
  };
  let song = 'normal', step = 0, nextT = 0, timer = null;
  function schedule() {
    if (!ctx || ctx.state !== 'running') return;
    const S = SONGS[song], spb = 60 / S.bpm / 4;
    while (nextT < ctx.currentTime + 0.12) {
      const bar = Math.floor(step / 16) % 4, s = step % 16, t = nextT;
      if (pref.bgm) {
        if (s === 0 || s === 8 || (song === 'boss' && s % 4 === 0) || (s === 10 && bar % 2)) { tone('sine', 120, 40, 0.18, 0.9, t, bgmBus); }
        if (s === 4 || s === 12) noise(0.12, 0.35, 'highpass', 1500, 1500, t, bgmBus);
        if (s % 2 === 0) noise(0.03, song === 'boss' ? 0.18 : 0.12, 'highpass', 7000, 7000, t, bgmBus);
        const bn = S.bass[bar];
        if (song === 'boss' ? s % 2 === 0 : (s === 0 || s === 6 || s === 8 || s === 14)) tone('triangle', N(bn), N(bn), spb * 1.8, 0.5, t, bgmBus);
        if (s === 0 || s === 8) for (const c of S.chords[bar]) tone('sine', N(c), N(c), spb * 7, 0.08, t, bgmBus);
        if (s % 4 === 2 && Math.random() < (song === 'boss' ? 0.7 : 0.45)) { const n = S.lead[(step / 2 + bar * 3) % S.lead.length | 0]; tone('square', N(n), N(n), spb * 1.5, 0.05, t, bgmBus); }
      }
      nextT += spb; step++;
    }
  }
  function startMusic() { if (timer) return; nextT = ctx.currentTime + 0.05; timer = setInterval(schedule, 30); }
  function setSong(name) { if (SONGS[name] && song !== name) { song = name; step = 0; } }

  function unlock() {
    init();
    if (ctx.state !== 'running') ctx.resume();
    startMusic();
  }
  window.addEventListener('pointerdown', unlock);
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else ctx.resume(); });

  return { play, gun, setSong, setPref, pref, unlock, setMuted, setAdMute };
})();
