// Paper look: turns a drawing into a cut-out of coated paper (white margin, side thickness, paper grain).
window.Paper = (() => {
  const mk = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  // Paper fibre texture: soft random speckles, multiplied over the cut-out.
  const grain = (() => {
    const c = mk(128, 128), g = c.getContext('2d'), d = g.createImageData(128, 128);
    for (let i = 0; i < d.data.length; i += 4) { const v = 232 + Math.random() * 23; d.data[i] = v; d.data[i + 1] = v - 2; d.data[i + 2] = v - 6; d.data[i + 3] = 255; }
    g.putImageData(d, 0, 0); return c;
  })();
  // A copy of the drawing filled with one colour (same outline).
  function tint(src, color) { const c = mk(src.width, src.height), g = c.getContext('2d'); g.drawImage(src, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = color; g.fillRect(0, 0, c.width, c.height); return c; }
  // The cut-out: grey side edge stacked down-right (thickness), white margin around, the drawing on top, then grain.
  function cut(art, border = 6, thick = 3, shadow = 0) {
    const pad = border + thick + 4 + shadow * 2, c = mk(art.width + pad * 2, art.height + pad * 2), g = c.getContext('2d');
    const white = tint(art, '#fbf8f1'), edge = tint(art, '#b5ac9c');
    for (let t = thick; t >= 1; t--) for (let a = 0; a < 16; a++) g.drawImage(edge, pad + Math.cos(a / 16 * 6.283) * border + t * 0.7, pad + Math.sin(a / 16 * 6.283) * border + t);
    for (let a = 0; a < 20; a++) g.drawImage(white, pad + Math.cos(a / 20 * 6.283) * border, pad + Math.sin(a / 20 * 6.283) * border);
    g.drawImage(art, pad, pad);
    const mask = tint(c, '#000');                                     // the shape, taken before the grain fills the canvas
    g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in'; g.drawImage(mask, 0, 0);
    if (shadow) {                                                     // soft shadow cast on whatever is behind
      const out = mk(c.width, c.height), o = out.getContext('2d');
      o.filter = `blur(${shadow * 0.6}px)`; o.globalAlpha = 0.3; o.drawImage(mask, shadow, shadow * 0.7);
      o.filter = 'none'; o.globalAlpha = 1; o.drawImage(c, 0, 0);
      return { c: out, pad };
    }
    return { c, pad };
  }
  // Same, for a picture that tiles left-right: cut it as three copies side by side and keep the middle one.
  function cutLoop(art, border = 5, thick = 3, shadow = 8) {
    const w = art.width, wide = mk(w * 3, art.height), g = wide.getContext('2d');
    for (let k = 0; k < 3; k++) g.drawImage(art, k * w, 0);
    const r = cut(wide, border, thick, shadow), out = mk(w, art.height);
    out.getContext('2d').drawImage(r.c, -(r.pad + w), -r.pad);
    return out;
  }
  // White burst puff used when a zombie bursts.
  function puff() {
    const c = mk(128, 128), g = c.getContext('2d'), rg = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,253,245,0.95)'); rg.addColorStop(0.6, 'rgba(255,253,245,0.5)'); rg.addColorStop(1, 'rgba(255,253,245,0)');
    g.fillStyle = rg; g.fillRect(0, 0, 128, 128); return c;
  }
  function chip(col) { const c = mk(14, 11), g = c.getContext('2d'); g.fillStyle = col; g.beginPath(); g.moveTo(0, 2); g.lineTo(14, 0); g.lineTo(11, 11); g.lineTo(1, 9); g.fill(); return c; }
  return { mk, grain, tint, cut, cutLoop, puff, chip };
})();
