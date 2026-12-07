// Crayon drawing kit: every picture in the game can be drawn from code with this, so no outside art is needed.
// A crayon look comes from three things: wobbly outlines, hatch strokes inside shapes, and paper grain
// that knocks small holes into the color.
window.Crayon = (() => {
  let seed = 1;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const setSeed = s => { seed = Math.max(1, Math.floor(s)) % 2147483647; };

  // Paper grain: a 256x256 tile of random specks.
  let grainTile = null;
  function grain() {
    if (grainTile) return grainTile;
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d'), d = g.createImageData(256, 256);
    let s = 7;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < 256 * 256; i++) { const v = r(); d.data[i * 4 + 3] = v < 0.2 ? 140 + r() * 115 : v < 0.3 ? 60 : 0; }
    g.putImageData(d, 0, 0);
    return (grainTile = c);
  }
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; };
  function knock(c, amount) {
    const g = c.getContext('2d');
    g.save(); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = amount;
    g.fillStyle = g.createPattern(grain(), 'repeat');
    g.translate(rnd() * 256, rnd() * 256); g.fillRect(-256, -256, c.width + 512, c.height + 512);
    g.restore();
  }

  // ---------- point helpers ----------
  function ellipse(cx, cy, rx, ry, wob = 0.05, n = 26) {
    const p = [];
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, k = 1 + (rnd() - 0.5) * wob * 2; p.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]); }
    return p;
  }
  function rect(x, y, w, h, r = 0, wob = 1.5) {
    const p = [], seg = (x1, y1, x2, y2) => { const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 14)); for (let i = 0; i < n; i++) p.push([x1 + (x2 - x1) * i / n + (rnd() - .5) * wob, y1 + (y2 - y1) * i / n + (rnd() - .5) * wob]); };
    const arc = (cx, cy, a0) => { for (let i = 0; i < 4; i++) { const a = a0 + i / 4 * Math.PI / 2; p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } };
    if (r > 0) {
      seg(x + r, y, x + w - r, y); arc(x + w - r, y + r, -Math.PI / 2);
      seg(x + w, y + r, x + w, y + h - r); arc(x + w - r, y + h - r, 0);
      seg(x + w - r, y + h, x + r, y + h); arc(x + r, y + h - r, Math.PI / 2);
      seg(x, y + h - r, x, y + r); arc(x + r, y + r, Math.PI);
    } else { seg(x, y, x + w, y); seg(x + w, y, x + w, y + h); seg(x + w, y + h, x, y + h); seg(x, y + h, x, y); }
    return p;
  }
  const poly = (pts, wob = 1.5) => pts.map(([x, y]) => [x + (rnd() - .5) * wob, y + (rnd() - .5) * wob]);
  function bbox(pts, pad) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    return { x: Math.floor(x0 - pad), y: Math.floor(y0 - pad), w: x1 - x0 + pad * 2, h: y1 - y0 + pad * 2 };
  }
  function trace(g, pts, closed = true) {
    g.beginPath();
    const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (!closed) { g.moveTo(...pts[0]); for (let i = 1; i < n - 1; i++) { const m = mid(pts[i], pts[i + 1]); g.quadraticCurveTo(pts[i][0], pts[i][1], m[0], m[1]); } g.lineTo(...pts[n - 1]); return; }
    let m = mid(pts[n - 1], pts[0]); g.moveTo(...m);
    for (let i = 0; i < n; i++) { const nm = mid(pts[i], pts[(i + 1) % n]); g.quadraticCurveTo(pts[i][0], pts[i][1], nm[0], nm[1]); }
    g.closePath();
  }

  // ---------- drawing ----------
  // Fill a shape with crayon: a light flat pass, then hatch strokes, then grain.
  function fill(ctx, pts, color, o = {}) {
    const b = bbox(pts, 4), L = canvas(b.w, b.h), g = L.getContext('2d');
    g.translate(-b.x, -b.y);
    g.save(); trace(g, pts); g.clip();
    g.fillStyle = color; g.globalAlpha = o.base ?? 0.55; g.fillRect(b.x, b.y, b.w, b.h);
    const sp = o.hatch || 3.2, ang = o.angle ?? -0.85, d = Math.hypot(b.w, b.h);
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2, ca = Math.cos(ang), sa = Math.sin(ang);
    g.strokeStyle = color; g.lineCap = 'round';
    for (let t = -d / 2; t < d / 2; t += sp) {
      g.globalAlpha = 0.55 + rnd() * 0.4; g.lineWidth = sp * (0.9 + rnd() * 0.8);
      const ox = cx - sa * t, oy = cy + ca * t;
      g.beginPath(); g.moveTo(ox - ca * d / 2 + (rnd() - .5) * 6, oy - sa * d / 2); g.lineTo(ox + ca * d / 2, oy + sa * d / 2 + (rnd() - .5) * 6); g.stroke();
    }
    g.restore();
    knock(L, o.grain ?? 0.9);
    ctx.drawImage(L, b.x, b.y);
  }
  // Crayon outline: two jittered passes, a little grain.
  function line(ctx, pts, color = '#2a1d14', w = 4, closed = true) {
    const b = bbox(pts, w * 2 + 4), L = canvas(b.w, b.h), g = L.getContext('2d');
    g.translate(-b.x, -b.y); g.strokeStyle = color; g.lineCap = g.lineJoin = 'round';
    for (let pass = 0; pass < 2; pass++) {
      g.globalAlpha = pass ? 0.55 : 0.9; g.lineWidth = w * (pass ? 0.7 : 1);
      trace(g, pts.map(([x, y]) => [x + (rnd() - .5) * w * 0.5, y + (rnd() - .5) * w * 0.5]), closed); g.stroke();
    }
    knock(L, 0.55);
    ctx.drawImage(L, b.x, b.y);
  }
  const shape = (ctx, pts, color, o = {}) => { fill(ctx, pts, color, o); if (o.line !== false) line(ctx, pts, o.lineColor, o.lw ?? 4); };
  // Short scribble strokes for highlights, stains and shading.
  function scribble(ctx, x, y, w, h, color, n = 6, lw = 3) {
    const pts = [];
    for (let i = 0; i < n; i++) pts.push([x + rnd() * w, y + (i % 2 ? h : 0) + (rnd() - .5) * 4]);
    line(ctx, pts, color, lw, false);
  }
  // Text in crayon: draw normal text, then grain it.
  function text(ctx, str, x, y, size, color, o = {}) {
    const L = canvas(size * str.length * 1.1 + 20, size * 1.6), g = L.getContext('2d');
    g.font = `900 ${size}px ${o.font || "'Comic Sans MS', 'Jua', 'Malgun Gothic', sans-serif"}`;
    g.textBaseline = 'middle'; g.lineJoin = 'round';
    if (o.stroke) { g.strokeStyle = o.stroke; g.lineWidth = size / 5; g.strokeText(str, 10, L.height / 2); }
    g.fillStyle = color; g.fillText(str, 10, L.height / 2);
    if (o.grain) knock(L, o.grain);
    const tw = g.measureText(str).width;
    ctx.drawImage(L, o.align === 'center' ? x - tw / 2 - 10 : o.align === 'right' ? x - tw - 10 : x - 10, y - L.height / 2);
  }

  return { rnd, setSeed, canvas, ellipse, rect, poly, fill, line, shape, scribble, text, knock };
})();
