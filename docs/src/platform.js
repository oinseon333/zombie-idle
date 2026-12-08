// Platform layer: plain web (GitHub Pages, itch.io) or CrazyGames.
// The CrazyGames build sets window.PLATFORM = 'crazygames' and loads their SDK before this file.
window.Platform = {
  cg: false,          // true when running on CrazyGames with the SDK working
  adBlock: false,
  adPlaying: false,   // the game pauses while an ad plays

  async init() {
    if (window.PLATFORM !== 'crazygames' || !window.CrazyGames) return;
    try {
      await window.CrazyGames.SDK.init();
      const env = window.CrazyGames.SDK.environment;     // 'crazygames', 'local' or 'disabled'
      this.cg = env === 'crazygames' || env === 'local';
      if (!this.cg) return;
      this.sdk = window.CrazyGames.SDK;
      try { this.sdk.game.loadingStart(); } catch (e) {}   // the first gameplayStart() ends loading
      this.adBlock = await this.sdk.ad.hasAdblock().catch(() => false);
      // Respect the site's mute setting.
      const mute = s => Sound.setMuted(!!(s && s.muteAudio));
      mute(this.sdk.game.settings);
      this.sdk.game.addSettingsChangeListener(mute);
    } catch (e) { console.warn('CrazyGames SDK failed', e); this.cg = false; }
  },

  // Save storage: the CrazyGames data module there (synced to the player's CrazyGames account), localStorage elsewhere.
  get(key) { return this.cg ? this.sdk.data.getItem(key) : localStorage.getItem(key); },
  set(key, v) { if (this.cg) this.sdk.data.setItem(key, v); else localStorage.setItem(key, v); },
  remove(key) { if (this.cg) this.sdk.data.removeItem(key); else localStorage.removeItem(key); },

  gameplayStart() {
    if (!this.cg) return;
    if (!this.loaded) { this.loaded = true; try { this.sdk.game.loadingStop(); } catch (e) {} }
    try { this.sdk.game.gameplayStart(); } catch (e) {}
  },
  gameplayStop() { if (this.cg) try { this.sdk.game.gameplayStop(); } catch (e) {} },

  // Rewarded ads exist only on CrazyGames, and not when an ad blocker is on.
  canReward() { return this.cg && !this.adBlock; },
  // Show an ad; resolves true only when it finished (adError = no reward).
  showAd(type) {
    return new Promise(done => {
      if (!this.cg) return done(false);
      this.adPlaying = true; this.gameplayStop();
      const end = ok => { this.adPlaying = false; Sound.setAdMute(false); this.gameplayStart(); done(ok); };
      this.sdk.ad.requestAd(type, {
        adStarted: () => Sound.setAdMute(true),     // mute only when the ad really starts
        adFinished: () => end(true),
        adError: () => end(false),
      });
    });
  },
};
