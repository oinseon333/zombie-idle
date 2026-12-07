// Original crayon art, drawn from code with Crayon. No outside images are used anywhere in the game.
// Characters are made of parts (legs, body, head, arms, weapon) so they can be animated.
window.Art = (() => {
  const C = Crayon, INK = '#2a1d14', SHADE = 'rgba(30,15,40,0.38)';
  const part = (w, h, ax, ay, draw, m = 1) => {
    const c = C.canvas(w * m, h * m), g = c.getContext('2d');
    g.scale(m, m); draw(g);
    return { c, ax: ax * m, ay: ay * m };
  };
  const shade = (g, pts, col = SHADE) => C.fill(g, C.poly(pts), col, { base: 0.3, grain: 0.8 });
  const dot = (g, x, y, rx, ry, col = INK) => C.shape(g, C.ellipse(x, y, rx, ry, 0.1, 12), col, { line: false, base: 1, grain: 0.3 });

  // ================= people =================
  // o: { skin, hair, long, bald, hat:{type,c,c2}, top, pants, shoes, scarf, wide, tank, cross, badge, apron, vest, beard, mustache, old }
  function person(o, seed) {
    C.setSeed(seed);
    const S = o.skin, sleeve = o.tank ? S : o.top;
    const leg = part(30, 50, 15, 4, g => {
      C.shape(g, C.rect(7, 2, 16, 32, 4), o.pants);
      C.shape(g, C.rect(3, 30, 25, 15, 6), o.shoes || '#6b4226');
      C.line(g, [[4, 42], [27, 42]], INK, 3, false);
    });
    const body = part(80, 70, 40, 64, g => {
      const wd = o.wide ? 6 : 0;
      C.shape(g, C.poly([[16 - wd, 10], [64 + wd, 10], [70 + wd / 2, 62], [10 - wd / 2, 62]]), o.top);
      if (o.tank) { C.shape(g, C.ellipse(22 - wd, 16, 9, 8), S, { lw: 3 }); C.shape(g, C.ellipse(58 + wd, 16, 9, 8), S, { lw: 3 }); C.line(g, [[30, 12], [40, 22], [50, 12]], INK, 3, false); }
      if (o.vest) { C.shape(g, C.poly([[14 - wd, 12], [30, 12], [28, 62], [10 - wd, 62]]), o.vest, { lw: 3 }); C.shape(g, C.poly([[50, 12], [66 + wd, 12], [70 + wd, 62], [52, 62]]), o.vest, { lw: 3 }); }
      if (o.apron) C.shape(g, C.poly([[24, 26], [56, 26], [60, 62], [20, 62]]), o.apron, { lw: 3 });
      shade(g, [[17 - wd, 14], [28, 14], [26, 60], [12 - wd, 60]]);
      if (!o.tank && !o.apron) C.line(g, [[40, 14], [40, 60]], 'rgba(40,30,20,.55)', 3, false);
      if (o.stripes) for (const y of [36, 50]) { C.shape(g, C.rect(12 - wd, y, 56 + wd * 2, 7, 1), '#f2d23a', { lw: 2 }); C.fill(g, C.rect(12 - wd, y + 2, 56 + wd * 2, 3, 0, 0), '#e8eef2', { base: 0.9 }); }
      if (o.cross) { C.shape(g, C.rect(46, 24, 14, 5, 1), '#e03a3a', { lw: 2 }); C.shape(g, C.rect(50.5, 19.5, 5, 14, 1), '#e03a3a', { lw: 2 }); }
      if (o.badge) C.shape(g, C.poly([[54, 22], [57, 28], [63, 28], [58, 32], [60, 38], [54, 34], [48, 38], [50, 32], [45, 28], [51, 28]], 0.6), '#f2c84a', { lw: 2 });
      if (o.scarf) { C.shape(g, C.ellipse(40, 12, 30, 9, 0.08), o.scarf); C.shape(g, C.poly([[52, 14], [64, 16], [60, 38], [52, 34]]), o.scarf, { lw: 3 }); }
    });
    const head = part(110, o.longer ? 200 : 150, 52, 142, g => { g.translate(0, 44); drawPersonHead(g, o); });   // room above for tall hats
    const armF = part(60, 44, 12, 14, g => {
      C.shape(g, C.rect(2, 4, 38, o.wide ? 20 : 18, 9), sleeve);
      C.shape(g, C.ellipse(46, 16, 9, 9), S, { lw: 3 });
    });
    const armB = part(50, 34, 10, 12, g => {
      C.shape(g, C.rect(2, 4, 30, 16, 8), o.tank ? S : o.top);
      shade(g, [[4, 6], [30, 6], [30, 18], [4, 18]]);
      C.shape(g, C.ellipse(36, 13, 8, 8), S, { lw: 3 });
    });
    return { kind: 'person', parts: { leg, body, head, armF, armB } };
  }
  function drawPersonHead(g, o) {
    const S = o.skin, H = o.hat || { type: 'none' }, t = H.type;
    if (o.longer) {   // long flowing hair down past the shoulders
      C.shape(g, C.poly([[24, 34], [44, 16], [72, 20], [80, 48], [70, 92], [64, 128], [50, 152], [30, 150], [12, 134], [6, 104], [12, 70]]), o.hair);
      for (const x of [22, 36, 50]) C.line(g, [[x + 4, 70], [x - 2, 104], [x + 2, 140]], 'rgba(120,40,60,.45)', 2.5, false);
    } else if (o.long) C.shape(g, C.poly([[20, 40], [40, 20], [70, 24], [76, 50], [70, 104], [44, 110], [14, 96]]), o.hair);
    if (t === 'fire') C.shape(g, C.poly([[2, 52], [10, 40], [30, 46], [24, 62], [6, 64]]), H.c);   // long back brim of the fire helmet
    if (t === 'hood') C.shape(g, C.ellipse(50, 56, 46, 46), H.c);
    C.shape(g, C.ellipse(26, 62, 8, 10), S, { lw: 3 });
    C.shape(g, C.ellipse(54, 60, 38, 36, 0.04), S);
    shade(g, [[22, 50], [34, 30], [36, 60], [32, 90], [24, 80]], 'rgba(170,90,60,0.4)');
    if (o.beard) C.shape(g, C.poly([[30, 72], [50, 84], [74, 84], [92, 72], [86, 96], [56, 104], [34, 94]]), o.beard, { lw: 3 });
    if (t === 'none' && !o.bald) C.shape(g, C.poly([[16, 52], [18, 30], [36, 14], [64, 12], [86, 22], [92, 38], [74, 30], [58, 34], [40, 30], [28, 44]]), o.hair || '#3b2a1e');
    if (o.bald) C.scribble(g, 46, 30, 18, 4, 'rgba(255,255,255,.6)', 3, 3);
    if (t === 'beanie') {
      C.shape(g, C.poly([[14, 44], [16, 22], [34, 8], [62, 4], [84, 14], [96, 34], [96, 46]]), H.c);
      C.shape(g, C.rect(10, 34, 90, 16, 8), H.c2 || H.c);
      C.shape(g, C.ellipse(58, 6, 10, 9), H.c3 || '#f6d04d', { lw: 3 });
    } else if (t === 'cap') {
      C.shape(g, C.poly([[16, 46], [20, 22], [40, 8], [66, 8], [86, 20], [92, 42]]), H.c);
      C.shape(g, C.poly([[78, 36], [110, 40], [108, 50], [76, 46]]), H.c, { lw: 3 });
      C.shape(g, C.ellipse(62, 24, 7, 7), H.c2 || '#f2c84a', { lw: 2 });
    } else if (t === 'chef') {   // tall puffy chef's hat
      C.shape(g, C.rect(20, -6, 70, 50, 8), '#ffffff');
      for (const [x, y, r] of [[30, -14, 18], [56, -26, 22], [82, -14, 18]]) C.shape(g, C.ellipse(x, y, r, r), '#ffffff', { lw: 3 });
      C.shape(g, C.rect(16, 30, 78, 14, 5), '#ffffff', { lw: 3 });
      C.line(g, [[40, 4], [40, 28]], 'rgba(150,150,160,.6)', 2, false); C.line(g, [[66, 4], [66, 28]], 'rgba(150,150,160,.6)', 2, false);
    } else if (t === 'police') {   // peaked police cap: flat crown, dark band, shiny visor, gold badge
      C.shape(g, C.poly([[8, 26], [20, 8], [56, 0], [96, 8], [104, 24], [92, 34], [18, 34]]), H.c);
      C.shape(g, C.rect(18, 30, 76, 12, 3), '#151a26', { lw: 3 });
      C.shape(g, C.poly([[66, 40], [112, 42], [104, 52], [70, 50]]), '#151a26', { lw: 3 });
      C.line(g, [[76, 44], [100, 46]], 'rgba(255,255,255,.5)', 2, false);
      C.shape(g, C.poly([[56, 12], [61, 18], [67, 16], [64, 24], [56, 28], [48, 24], [45, 16], [51, 18]], 0.5), '#f2c84a', { lw: 2 });
    } else if (t === 'fire') {   // red fire helmet with a tall front shield
      C.shape(g, C.poly([[10, 48], [12, 26], [32, 8], [60, 2], [88, 12], [100, 34], [104, 50]]), H.c);
      C.line(g, [[56, 4], [58, 46]], 'rgba(255,255,255,.35)', 5, false);
      C.shape(g, C.poly([[62, 6], [86, 4], [90, 30], [74, 38], [60, 30]]), '#f2d23a', { lw: 3 });
      C.text(g, '7', 75, 20, 18, '#b8201a', { align: 'center' });
      C.shape(g, C.poly([[96, 42], [116, 48], [104, 54], [92, 50]]), H.c, { lw: 3 });
    } else if (t === 'army') {   // army helmet with a net and goggles on the brim
      C.shape(g, C.poly([[10, 48], [12, 26], [32, 6], [60, 0], [88, 8], [100, 30], [102, 48]]), H.c);
      for (const x of [28, 46, 64, 82]) C.line(g, [[x, 6], [x + 6, 44]], 'rgba(40,50,30,.55)', 2, false);
      C.line(g, [[16, 26], [96, 22]], 'rgba(40,50,30,.55)', 2, false);
      C.shape(g, C.rect(10, 40, 92, 9, 4), '#3a3a30', { lw: 2 });
      for (const x of [56, 80]) C.shape(g, C.ellipse(x, 40, 11, 9), '#8fd0e8', { lineColor: '#2a2a24', lw: 3 });
    } else if (t === 'nursecap') {
      C.shape(g, C.poly([[16, 52], [18, 30], [36, 16], [64, 14], [86, 24], [92, 40], [70, 32], [40, 34]]), o.hair);
      C.shape(g, C.poly([[34, 22], [74, 18], [70, 2], [40, 4]]), '#ffffff', { lw: 3 });
      C.shape(g, C.rect(51, 6, 6, 12, 1), '#e03a3a', { line: false, base: 1 });
      C.shape(g, C.rect(48, 9, 12, 6, 1), '#e03a3a', { line: false, base: 1 });
    } else if (t === 'hunter') {
      C.shape(g, C.ellipse(56, 30, 52, 9), H.c);
      C.shape(g, C.poly([[24, 30], [30, 6], [54, 0], [78, 6], [86, 30]]), H.c);
      C.shape(g, C.rect(26, 22, 60, 8, 3), H.c2 || '#3b2a1e', { lw: 2 });
    } else if (t === 'bandana') {
      C.shape(g, C.poly([[16, 52], [18, 30], [36, 14], [64, 12], [86, 22], [92, 38], [80, 30], [40, 30]]), o.hair);
      C.shape(g, C.rect(14, 30, 82, 13, 6), H.c);
      C.shape(g, C.poly([[16, 36], [0, 30], [4, 48]]), H.c, { lw: 3 });
    } else if (t === 'helmet') {
      C.shape(g, C.poly([[12, 50], [14, 26], [34, 8], [62, 4], [86, 14], [98, 36], [98, 50]]), H.c);
      C.line(g, [[14, 46], [98, 46]], INK, 4, false);
      C.line(g, [[30, 54], [36, 86]], '#3b3b2b', 3, false);
    } else if (t === 'hood') {
      C.line(g, C.ellipse(56, 58, 40, 38), 'rgba(0,0,0,.4)', 3);
    }
    if (o.old) {
      C.line(g, [[60, 62], [72, 62]], INK, 4, false); C.line(g, [[80, 62], [92, 62]], INK, 4, false);
      C.line(g, [[58, 52], [72, 50]], '#aaaaaa', 4, false); C.line(g, [[80, 50], [94, 52]], '#aaaaaa', 4, false);
    } else {
      dot(g, 66, 62, 5.5, 7.5); dot(g, 86, 62, 5.5, 7.5);
      if (o.lashes) {   // eyelashes and a thin arched brow
        for (const ex of [66, 86]) { C.line(g, [[ex - 7, 56], [ex - 11, 52]], INK, 2.5, false); C.line(g, [[ex - 3, 54], [ex - 5, 49]], INK, 2.5, false); C.line(g, [[ex + 3, 54], [ex + 4, 49]], INK, 2.5, false); }
        C.line(g, [[58, 46], [66, 44], [73, 46]], INK, 2, false); C.line(g, [[80, 46], [87, 44], [93, 46]], INK, 2, false);
      } else { C.line(g, [[58, 52], [72, 54]], INK, 3, false); C.line(g, [[80, 54], [92, 52]], INK, 3, false); }
    }
    if (o.mustache) C.shape(g, C.poly([[66, 74], [80, 72], [92, 76], [80, 80]]), '#4a3020', { lw: 2 });
    if (o.lashes) C.shape(g, C.ellipse(79, 83, 5, 2.6), '#e0506a', { lw: 2 });   // pink lips
    else if (!o.beard) C.line(g, [[72, 82], [80, 83], [86, 80]], INK, 3, false);
    C.fill(g, C.ellipse(90, 74, 6, 3), '#f4a0a0', { base: o.lashes ? 0.5 : 0.25, grain: 0.95 });
  }

  // ================= weapons =================
  // Each weapon is drawn so its grip sits at (ax, ay); it attaches to the front hand.
  const GUN = '#3a3d44', GUN2 = '#4a4e57', WOOD = '#8a5a2a', STEEL = '#c9ced6';
  function weapon(kind, seed) {
    C.setSeed(seed);
    const W = {
      pistol: () => part(70, 40, 10, 14, g => { C.shape(g, C.poly([[6, 12], [20, 12], [16, 36], [2, 36]]), GUN); C.shape(g, C.rect(0, 2, 56, 13, 3), GUN2); }),
      revolver: () => part(76, 40, 10, 14, g => { C.shape(g, C.poly([[4, 12], [18, 12], [14, 36], [0, 36]]), WOOD); C.shape(g, C.ellipse(24, 10, 9, 8), GUN); C.shape(g, C.rect(30, 4, 40, 10, 3), GUN2); }),
      smg: () => part(90, 46, 16, 16, g => { C.shape(g, C.poly([[12, 14], [24, 14], [20, 38], [8, 38]]), GUN); C.shape(g, C.rect(30, 14, 10, 24, 2), GUN); C.shape(g, C.rect(0, 2, 76, 15, 4), GUN2); }),
      rifle: () => part(140, 56, 34, 20, g => {   // assault rifle: stock, receiver, magazine, handguard, sight, muzzle
        C.shape(g, C.poly([[0, 10], [28, 6], [30, 24], [2, 30]]), '#4a4038'); C.shape(g, C.rect(22, 6, 66, 18, 4), GUN2);
        C.shape(g, C.poly([[46, 22], [60, 22], [66, 50], [52, 50]]), GUN); C.shape(g, C.rect(84, 8, 38, 14, 3), '#5a5f4a');
        for (let x = 90; x < 120; x += 7) C.line(g, [[x, 11], [x, 19]], INK, 2, false);
        C.shape(g, C.rect(40, 0, 26, 7, 2), GUN); C.shape(g, C.rect(120, 11, 18, 7, 2), GUN); C.shape(g, C.rect(30, 22, 8, 12, 2), GUN); }),
      sniper: () => part(190, 60, 40, 26, g => {   // long rifle with scope, bolt, cheek rest and muzzle brake
        C.shape(g, C.poly([[0, 14], [34, 10], [44, 30], [6, 40]]), WOOD); C.shape(g, C.rect(6, 8, 26, 7, 3), '#6a3f1c', { lw: 2 });
        C.shape(g, C.rect(34, 14, 50, 15, 4), WOOD); C.shape(g, C.rect(40, 12, 40, 10, 3), GUN2);
        C.shape(g, C.rect(78, 15, 96, 7, 3), GUN2); C.shape(g, C.rect(170, 12, 18, 12, 2), GUN);
        for (const x of [174, 180]) C.line(g, [[x, 13], [x, 23]], STEEL, 2, false);
        C.shape(g, C.rect(46, 0, 52, 11, 5), GUN); C.shape(g, C.rect(42, 0, 10, 12, 3), GUN); C.shape(g, C.rect(92, -1, 10, 13, 3), GUN);
        C.shape(g, C.ellipse(102, 5, 3, 6), '#7fd0ff', { lw: 2 }); C.line(g, [[56, 11], [56, 14]], GUN, 3, false); C.line(g, [[86, 11], [86, 14]], GUN, 3, false);
        C.line(g, [[64, 22], [58, 32]], STEEL, 3, false); C.shape(g, C.ellipse(57, 34, 4, 4), STEEL, { lw: 2 });
        C.line(g, [[140, 22], [150, 34]], GUN, 3, false); C.line(g, [[146, 22], [156, 34]], GUN, 3, false); }),
      shotgun: () => part(150, 54, 32, 18, g => {   // pump shotgun: wood stock with shells, barrel over tube magazine, ribbed pump
        C.shape(g, C.poly([[0, 8], [30, 4], [32, 24], [2, 32]]), WOOD);
        for (const x of [8, 15, 22]) C.shape(g, C.rect(x, 12, 5, 11, 1), '#d83a2a', { lw: 1.5 });
        C.shape(g, C.rect(28, 4, 30, 18, 4), GUN); C.shape(g, C.rect(56, 5, 88, 8, 3), GUN2); C.shape(g, C.rect(56, 14, 70, 6, 2), GUN);
        C.shape(g, C.rect(76, 11, 34, 14, 4), WOOD); for (let x = 80; x < 108; x += 6) C.line(g, [[x, 13], [x, 23]], '#5a3a1a', 2, false);
        C.shape(g, C.rect(138, 3, 6, 5, 1), STEEL, { lw: 1.5 }); C.shape(g, C.ellipse(46, 26, 6, 5), GUN, { lw: 2 }); }),
      mg: () => part(176, 72, 38, 24, g => {   // machine gun: shroud with holes, carry handle, ammo box and belt, bipod
        C.shape(g, C.poly([[0, 10], [28, 6], [30, 28], [2, 34]]), GUN); C.shape(g, C.rect(24, 6, 52, 24, 5), GUN2);
        C.shape(g, C.rect(74, 9, 76, 15, 5), '#5a5f68'); for (let x = 80; x < 146; x += 10) C.shape(g, C.ellipse(x, 16, 2.6, 2.6), '#22242a', { line: false, base: 1 });
        C.shape(g, C.rect(148, 12, 24, 8, 2), GUN); C.shape(g, C.rect(168, 10, 7, 12, 2), GUN);
        C.shape(g, C.poly([[40, 6], [44, 1], [70, 1], [74, 6]]), GUN, { lw: 3 });
        C.shape(g, C.rect(40, 28, 32, 26, 3), '#6b6b3a'); C.line(g, [[44, 34], [68, 34]], '#4a4a28', 3, false);
        for (let i = 0; i < 5; i++) C.shape(g, C.rect(72 + i * 7, 26 + i * 3, 5, 10, 1), '#e0b040', { lw: 1.5 });
        C.line(g, [[128, 24], [120, 52]], GUN, 4, false); C.line(g, [[136, 24], [146, 52]], GUN, 4, false); }),
      cross: () => part(112, 70, 10, 36, g => {   // the healer's cross staff: white cross with a red cross inside
        C.shape(g, C.rect(0, 31, 64, 9, 4), '#e8e2d4');
        C.shape(g, C.rect(72, 4, 22, 64, 5), '#ffffff'); C.shape(g, C.rect(56, 25, 54, 22, 5), '#ffffff');
        C.shape(g, C.rect(78, 12, 10, 48, 2), '#e03a3a', { line: false, base: 1 }); C.shape(g, C.rect(62, 31, 42, 10, 2), '#e03a3a', { line: false, base: 1 });
        C.fill(g, C.ellipse(83, 36, 30, 30), 'rgba(255,250,200,.35)', { base: 0.4 }); }),
      cleaver: () => part(118, 60, 10, 34, g => {   // big butcher's cleaver
        C.shape(g, C.rect(0, 28, 30, 13, 4), WOOD); for (const x of [8, 20]) C.shape(g, C.ellipse(x, 34, 2.5, 2.5), STEEL, { lw: 1.5 });
        C.shape(g, C.poly([[28, 6], [108, 2], [114, 8], [114, 50], [28, 44]]), STEEL);
        C.shape(g, C.rect(28, 4, 84, 8, 2), '#8a9098', { lw: 2 }); C.shape(g, C.ellipse(100, 16, 4, 4), '#efe4cf', { lw: 2 });
        C.line(g, [[40, 42], [110, 46]], 'rgba(255,255,255,.7)', 3, false); }),
      extinguisher: () => part(124, 64, 12, 34, g => {   // fire extinguisher swung like a club: red tank, valve, hose and nozzle
        C.shape(g, C.rect(0, 28, 26, 10, 4), '#2a2a2e');
        C.shape(g, C.rect(26, 22, 18, 20, 4), '#2a2a2e'); C.shape(g, C.ellipse(36, 18, 7, 6), STEEL, { lw: 2 });
        C.shape(g, C.rect(42, 10, 76, 46, 18), '#e03a2a'); C.shape(g, C.rect(62, 22, 36, 20, 3), '#f4f1e8', { lw: 2 });
        C.text(g, 'FIRE', 80, 33, 12, '#c0201a', { align: 'center' });
        C.line(g, [[50, 16], [116, 14]], 'rgba(255,255,255,.45)', 4, false);
        C.line(g, [[34, 18], [30, 6], [60, 2], [92, 4]], '#2a2a2e', 5, false); C.shape(g, C.rect(90, 0, 14, 8, 3), '#2a2a2e', { lw: 2 }); }),
      knife: () => part(80, 30, 10, 15, g => { C.shape(g, C.rect(0, 9, 22, 10, 3), WOOD); C.shape(g, C.poly([[22, 6], [66, 10], [74, 16], [22, 22]]), STEEL); }),
      axe: () => part(110, 70, 12, 46, g => { C.shape(g, C.rect(0, 40, 92, 10, 4), WOOD); C.shape(g, C.poly([[70, 30], [100, 8], [108, 40], [100, 62], [70, 56]]), '#d84a3a'); C.shape(g, C.poly([[98, 10], [108, 40], [100, 60]]), STEEL, { lw: 2 }); }),
      sword: () => part(140, 30, 14, 15, g => { C.shape(g, C.rect(0, 9, 28, 11, 3), '#2c2c34'); C.shape(g, C.ellipse(30, 15, 4, 11), '#c9a04a', { lw: 2 }); C.shape(g, C.poly([[34, 9], [126, 11], [136, 15], [34, 21]]), STEEL); }),
      chainsaw: () => part(150, 60, 20, 30, g => { C.shape(g, C.rect(0, 14, 50, 32, 8), '#e8862a'); C.shape(g, C.poly([[48, 20], [140, 22], [146, 30], [140, 38], [48, 40]]), STEEL); for (let x = 54; x < 140; x += 10) C.line(g, [[x, 19], [x + 5, 15]], INK, 2, false); }),
      bat: () => part(120, 30, 10, 15, g => { C.shape(g, C.poly([[0, 11], [40, 10], [112, 6], [118, 15], [112, 24], [40, 20], [0, 19]]), '#c8935a'); }),
      none: () => part(10, 10, 5, 5, () => {}),
    };
    return (W[kind] || W.pistol)();
  }
  // Muzzle position (from the grip) for the flash, per gun.
  const MUZZLE = { pistol: [48, -6], revolver: [62, -8], smg: [68, -8], rifle: [104, -6], sniper: [148, -8], shotgun: [112, -10], mg: [138, -8] };
  function weaponKind(id) {
    if (!id || id === '1fist') return 'none';
    const map = { gunb_pistol: 'pistol', gunb_bbgun: 'pistol', gunb_revolver: 'revolver', gunb_submachinegun: 'smg', guna_m4: 'rifle', guna_catgun: 'rifle',
      guna_snipe: 'sniper', guna_shotgun: 'shotgun', guna_mg: 'mg', wq_kitchenknife: 'knife', wq_surgicalknife: 'knife', wq_fireaxe: 'axe', wq_woodcutter: 'axe',
      wq_mattock: 'axe', wq_samuraisword: 'sword', wq_sword: 'sword', wq_machete: 'sword', wq_clz: 'chainsaw',
      wq_cross: 'cross', wq_cleaver: 'cleaver', wq_extinguisher: 'extinguisher' };
    return map[id] || (id.startsWith('wq_') ? 'bat' : 'pistol');
  }

  // ================= zombies =================
  // o: { skin, shirt, pants, hair, eye: 'mixed'|'big'|'hollow', hat:{type,c}, tie, coat, wide, fat, claw, spikes, apron, visor }
  function zombie(o, seed, m = 1) {
    C.setSeed(seed);
    const S = o.skin;
    const leg = part(34, 52, 17, 4, g => {
      C.shape(g, C.poly([[8, 2], [26, 2], [27, 26], [22, 31], [18, 26], [12, 32], [7, 26]]), o.pants);
      C.shape(g, C.rect(3, 30, 26, 14, 6), S);
    }, m);
    const body = part(96, 84, 48, 76, g => {
      const wd = o.wide ? 8 : 0;
      if (o.fat) {
        C.shape(g, C.ellipse(48, 46, 46, 36), o.shirt);
        C.shape(g, C.ellipse(42, 56, 26, 20), S, { lw: 3 });
        C.line(g, [[30, 52], [38, 58], [32, 62], [40, 66]], '#6a2a2a', 3, false);
        shade(g, [[6, 40], [20, 18], [22, 70], [10, 66]]);
      } else {
        C.shape(g, C.poly([[22 - wd, 18], [74 + wd, 22], [76 + wd, 62], [68, 70], [60, 62], [50, 72], [40, 62], [30, 71], [20 - wd, 62]]), o.shirt);
        if (o.coat) C.shape(g, C.poly([[20 - wd, 18], [34, 18], [30, 82], [14, 80]]), o.coat, { lw: 3 });
        if (o.apron) C.shape(g, C.poly([[30, 30], [66, 30], [70, 74], [26, 74]]), o.apron, { lw: 3 });
        if (o.tie) C.shape(g, C.poly([[46, 22], [52, 22], [54, 46], [49, 52], [44, 46]]), o.tie, { lw: 2 });
        shade(g, [[23 - wd, 20], [35, 21], [33, 66], [21 - wd, 64]]);
        C.scribble(g, 48, 34, 14, 10, '#8a3b2a', 5, 4);
      }
      if (o.spikes) for (let i = 0; i < 4; i++) C.shape(g, C.poly([[28 + i * 14, 20], [34 + i * 14, 2], [40 + i * 14, 20]]), '#e8e2cf', { lw: 2 });
    }, m);
    const head = part(110, 120, 56, 110, g => {
      g.translate(0, 12);
      C.shape(g, C.ellipse(56, 58, 38, 38, 0.06), S);
      shade(g, [[24, 44], [36, 26], [34, 60], [36, 92], [24, 78]], 'rgba(30,50,20,0.4)');
      const H = o.hat || {};
      if (o.hair) C.scribble(g, 26, 16, 60, 18, o.hair, 9, 6);
      if (H.type === 'cap') { C.shape(g, C.poly([[18, 40], [22, 18], [44, 6], [70, 8], [90, 24], [92, 40]]), H.c); C.shape(g, C.poly([[2, 36], [26, 34], [26, 44], [0, 46]]), H.c, { lw: 3 }); }
      if (H.type === 'helmet') { C.shape(g, C.poly([[14, 48], [16, 22], [38, 4], [70, 4], [92, 20], [98, 48]]), H.c); C.line(g, [[14, 44], [98, 44]], INK, 4, false); }
      if (!H.type) { C.line(g, [[44, 30], [70, 34]], '#4a6a3a', 3, false); for (const x of [50, 56, 62]) C.line(g, [[x, 27], [x - 1, 37]], '#4a6a3a', 2, false); }
      if (o.eye === 'hollow') { dot(g, 36, 58, 9, 10, '#1a1414'); dot(g, 64, 56, 9, 10, '#1a1414'); dot(g, 36, 58, 2.5, 2.5, '#ff5a3a'); dot(g, 64, 56, 2.5, 2.5, '#ff5a3a'); }
      else if (o.eye === 'big') { C.shape(g, C.ellipse(36, 58, 12, 12), '#fbf6e4', { lw: 3 }); C.shape(g, C.ellipse(66, 56, 11, 11), '#fbf6e4', { lw: 3 }); dot(g, 32, 60, 3.5, 3.5); dot(g, 62, 58, 3, 3); }
      else { C.shape(g, C.ellipse(38, 58, 13, 13, 0.06), '#fbf6e4', { lw: 3 }); dot(g, 34, 60, 3.5, 3.5); C.line(g, [[60, 50], [72, 62]], INK, 4, false); C.line(g, [[72, 50], [60, 62]], INK, 4, false); }
      if (o.visor) C.fill(g, C.rect(12, 44, 64, 24, 6), 'rgba(140,200,230,0.55)', { base: 0.6 });
      C.shape(g, C.poly([[24, 76], [56, 74], [52, 88], [28, 90]]), '#4a1f1f', { lw: 3 });
      C.shape(g, C.poly([[30, 76], [36, 76], [33, 82]]), '#fbf6e4', { line: false, base: 1 });
      C.shape(g, C.poly([[44, 75], [50, 75], [47, 81]]), '#fbf6e4', { line: false, base: 1 });
    }, m);
    const arm = front => {
      const big = o.claw && front;
      return part(big ? 130 : 100, big ? 60 : 36, big ? 118 : 88, 14, g => {
        if (big) {
          C.shape(g, C.poly([[70, 4], [126, 4], [128, 26], [100, 30], [80, 26]]), o.shirt);
          C.shape(g, C.ellipse(56, 26, 30, 22), S);
          for (let i = 0; i < 4; i++) C.shape(g, C.poly([[34, 12 + i * 10], [2, 4 + i * 14], [30, 22 + i * 10]]), '#efe6cf', { lw: 2 });
          return;
        }
        C.shape(g, C.poly([[50, 4], [92, 4], [94, 22], [70, 24], [64, 18], [56, 24], [48, 20]]), o.coat || o.shirt);
        C.shape(g, C.rect(14, 6, 42, 14, 7), S);
        for (let i = 0; i < 3; i++) C.line(g, [[16, 8 + i * 5], [4, 6 + i * 6]], INK, 3, false);
        if (!front) shade(g, [[14, 6], [92, 6], [92, 20], [14, 20]]);
      }, m);
    };
    return { kind: 'zombie', parts: { leg, body, head, armF: arm(true), armB: arm(false) }, m };
  }

  // ================= character catalog =================
  const PEOPLE = {
    soldier: { skin: '#f2c9a0', hair: '#6b3f1f', hat: { type: 'army', c: '#6f7f45' }, top: '#76863f', pants: '#4d5c3b', scarf: '#d9452b' },
    nurse: { skin: '#f6d3b3', hair: '#d9708a', long: true, longer: true, lashes: true, hat: { type: 'nursecap' }, top: '#fbfaf6', pants: '#f4f1e8', shoes: '#f4b6c8', cross: true },
    cook: { skin: '#efc49a', hat: { type: 'chef' }, top: '#f4f1e8', pants: '#3d3d48', apron: '#dfe6ee', mustache: true },
    police: { skin: '#e8bb8f', hat: { type: 'police', c: '#283a66' }, top: '#4f6fae', pants: '#283a66', shoes: '#1f1f26', badge: true },
    strongblack: { skin: '#8a5a3a', bald: true, hat: { type: 'fire', c: '#d8261e' }, top: '#3a3a40', pants: '#3a3a40', shoes: '#1f1f26', wide: true, stripes: true },
    man5: { skin: '#e0b48c', hat: { type: 'hunter', c: '#7a5a2a' }, top: '#c9b48a', vest: '#6b5a2e', pants: '#5a4a3a', beard: '#e6e2da', old: true },
    woman5: { skin: '#f1c7a2', hair: '#c8321e', long: true, hat: { type: 'bandana', c: '#2c2c2c' }, top: '#2f3a2f', pants: '#3b3b2b', shoes: '#1f1f26' },
    r1: { skin: '#f0c8a0', hat: { type: 'hood', c: '#5a6a8a' }, top: '#5a6a8a', pants: '#2c2c34' },
    r2: { skin: '#d9a77a', hair: '#1e1a18', top: '#c94a3a', pants: '#3b4a6a' },
    r3: { skin: '#f6d3b3', hair: '#e8c45a', long: true, top: '#6ab0a0', pants: '#4a4a5a' },
    r4: { skin: '#b07a52', hat: { type: 'cap', c: '#2f6a3a', c2: '#ffffff' }, top: '#e8b23a', pants: '#3a3a3a' },
    r5: { skin: '#f2c9a0', hat: { type: 'helmet', c: '#5a6a4a' }, top: '#6a7a4a', pants: '#4a5a3a', vest: '#3e4a30' },
    r6: { skin: '#e8bb8f', hair: '#7a3a8a', top: '#3a3a4a', pants: '#2a2a33', scarf: '#9a5ad8' },
    r7: { skin: '#c88f62', hat: { type: 'beanie', c: '#3a6ab0', c2: '#4a7ac0', c3: '#ffffff' }, top: '#a0a0a8', pants: '#2c3a5a' },
    r8: { skin: '#f6d3b3', hair: '#3b2a1e', long: true, hat: { type: 'bandana', c: '#d84a6a' }, top: '#f4f1e8', pants: '#5a7aa0' },
  };
  const ZOMBIES = {
    z1: { skin: '#8fb46a', shirt: '#8db4cc', pants: '#4b5b78', hair: '#3b3530' },
    z2: { skin: '#a3b08a', shirt: '#f0ece0', pants: '#3a3a44', tie: '#c83a3a', hair: '#2a2420', eye: 'big' },
    z3: { skin: '#9cbf7a', shirt: '#e3b23c', pants: '#4a5f8a', hair: '#5a3a1a' },
    z4: { skin: '#b5c49a', shirt: '#9ad0c0', coat: '#f4f4ee', pants: '#5a6a6a', hair: '#8a8a8a', eye: 'hollow' },
    z5: { skin: '#8fae74', shirt: '#3a4a7a', pants: '#2a3050', hat: { type: 'cap', c: '#283a66' } },
    z6: { skin: '#93a86a', shirt: '#f07a2a', pants: '#4a4a3a', hat: { type: 'helmet', c: '#f2c84a' }, eye: 'big' },
    z7: { skin: '#a9bd85', shirt: '#c83a4a', pants: '#7a2a3a', hair: '#2a1a14', eye: 'hollow' },
    z8: { skin: '#9aaa7a', shirt: '#7a8a5a', pants: '#3a3a2a', hair: '#4a3a2a', wide: true },
    e1: { skin: '#7f9f64', shirt: '#2f3540', pants: '#20242c', hat: { type: 'helmet', c: '#20242c' }, visor: true, wide: true, eye: 'hollow' },
    e2: { skin: '#8a9f6a', shirt: '#e8c43a', pants: '#6a5a2a', hat: { type: 'helmet', c: '#d83a2a' }, wide: true, eye: 'big' },
    e3: { skin: '#a0a872', shirt: '#d8d2c0', apron: '#e8e2d0', pants: '#3a3a3a', wide: true, eye: 'hollow' },
    b1: { skin: '#9a7aa8', shirt: '#6a5a7a', pants: '#3a2a4a', fat: true, eye: 'hollow' },
    b2: { skin: '#a86a5a', shirt: '#4a3a3a', pants: '#2a2020', claw: true, eye: 'hollow', hair: '#1a1010' },
    b3: { skin: '#8a8f92', shirt: '#4a4f52', pants: '#2a2c2e', spikes: true, wide: true, eye: 'hollow' },
  };

  // ================= backgrounds =================
  const SKIES = {
    dusk: ['#8c72a8', '#f0a868', '#ffd98a'], day: ['#8fb0c8', '#e8dcc0', '#fff2c0'],
    night: ['#2a2f5a', '#5a4a7a', '#f4f0d0'], blood: ['#6a2a3a', '#d8603a', '#ffb070'],
  };
  const LOCS = {
    apartment: { sky: 'dusk', mark: 'apartment' }, police: { sky: 'day', mark: 'police' }, hospital: { sky: 'day', mark: 'hospital' },
    school: { sky: 'dusk', mark: 'school' }, park: { sky: 'day', mark: 'park' }, parking: { sky: 'blood', mark: 'parking' },
    warehouse: { sky: 'blood', mark: 'warehouse' }, apartment2: { sky: 'night', mark: 'apartment' }, police2: { sky: 'night', mark: 'police' },
    hospital2: { sky: 'night', mark: 'hospital' }, house: { sky: 'dusk', mark: 'house' }, plaza: { sky: 'day', mark: 'plaza' },
  };
  function sign(g, x, y, w, txt, col = '#f6ecd2', tc = '#2a1d14') {
    C.shape(g, C.rect(x, y, w, 30, 5), col, { lw: 3 });
    C.text(g, txt, x + w / 2, y + 16, 20, tc, { align: 'center' });
  }
  function windows(g, x, top, bw, bottom, night) {
    for (let wy = top + 18; wy < bottom - 20; wy += 34) for (let wx = x + 14; wx < x + bw - 22; wx += 28) {
      const r = C.rnd(), lit = night ? r < 0.45 : r < 0.25;
      if (r > 0.92) C.shape(g, C.poly([[wx, wy], [wx + 16, wy], [wx + 10, wy + 8], [wx + 16, wy + 20], [wx, wy + 20]]), '#1d1a22', { lw: 2.5 });
      else C.shape(g, C.rect(wx, wy, 16, 20, 2), lit ? '#f6e7a8' : '#2e2a33', { lw: 2.5 });
    }
  }
  function tree(g, x, y, s = 1) {
    C.shape(g, C.rect(x - 6 * s, y - 50 * s, 12 * s, 52 * s, 3), '#7a5a3a', { lw: 3 });
    for (const [dx, dy, r] of [[-22, -70, 26], [20, -72, 26], [0, -96, 30]]) C.shape(g, C.ellipse(x + dx * s, y + dy * s, r * s, r * 0.85 * s), '#5f9a4a');
    C.fill(g, C.ellipse(x - 14 * s, y - 76 * s, 14 * s, 18 * s), SHADE, { base: 0.3, grain: 0.8 });
  }
  function car(g, x, y, col, police) {
    C.fill(g, C.ellipse(x + 50, y + 4, 66, 9), 'rgba(15,10,20,0.45)', { base: 0.4, grain: 0.85 });
    C.shape(g, C.poly([[x, y - 10], [x + 6, y - 34], [x + 30, y - 36], [x + 44, y - 56], [x + 82, y - 56], [x + 98, y - 36], [x + 112, y - 30], [x + 112, y - 10]]), col);
    C.shape(g, C.poly([[x + 48, y - 52], [x + 80, y - 52], [x + 92, y - 36], [x + 40, y - 36]]), '#a8d0e6', { lw: 3 });
    if (police) { C.shape(g, C.rect(x + 56, y - 66, 18, 10, 3), '#e03a3a', { lw: 2 }); C.shape(g, C.rect(x + 10, y - 26, 92, 8, 2), '#ffffff', { lw: 2 }); }
    for (const wx of [x + 24, x + 88]) C.shape(g, C.ellipse(wx, y - 8, 12, 12), '#2a2a2e', { lw: 3 });
  }
  function background(loc, w = 720, h = 620, seed = 11) {
    const L = LOCS[loc] || LOCS.apartment, [s1, s2, sun] = SKIES[L.sky], night = L.sky === 'night';
    C.setSeed(seed + loc.length * 7 + loc.charCodeAt(0));
    const c = C.canvas(w, h), g = c.getContext('2d');
    g.fillStyle = '#efe4cf'; g.fillRect(0, 0, w, h);
    C.fill(g, C.rect(-10, -10, w + 20, 260, 0, 0), s1, { angle: -0.2, hatch: 4 });
    C.fill(g, C.rect(-10, 170, w + 20, 200, 0, 0), s2, { angle: 0.15, hatch: 4 });
    C.shape(g, C.ellipse(night ? 600 : 560, night ? 90 : 220, night ? 40 : 70, night ? 40 : 70), sun, { lineColor: night ? '#c8c0a0' : '#d9902a', lw: 3 });
    if (night) for (let i = 0; i < 30; i++) C.fill(g, C.ellipse(C.rnd() * w, C.rnd() * 200, 2, 2), '#fff8d0', { base: 1, grain: 0.3 });
    for (const [x, y] of [[150, 120], [470, 90]]) for (let i = 0; i < 4; i++) C.fill(g, C.ellipse(x + i * 14, y - i * 26, 30 + i * 8, 22 + i * 4), night ? '#3a3448' : '#6e6470', { base: 0.4, grain: 0.95 });
    const cols = night ? ['#4a3f5a', '#3f4a62', '#5a4a4a', '#3a4a48'] : ['#a9564a', '#6d7b8f', '#c9a04a', '#7f6a5a', '#5d6e5a', '#9a6a8a'];
    const mark = L.mark, open = mark === 'park' || mark === 'plaza' || mark === 'house';
    let x = -20;
    while (x < w) {
      const bw = 90 + C.rnd() * 70, bh = open ? 90 + C.rnd() * 80 : 170 + C.rnd() * 170, top = 390 - bh, col = cols[Math.floor(C.rnd() * cols.length)];
      C.shape(g, C.rect(x, top, bw, bh + 20, 0, 2), col);
      C.fill(g, C.rect(x + 2, top + 2, bw * 0.22, bh + 16, 0, 1), SHADE, { base: 0.35, grain: 0.85, angle: 1.2 });
      if (C.rnd() < 0.5) C.shape(g, C.rect(x + bw * 0.6, top - 26, 22, 26, 3), '#7a6a5a', { lw: 3 });
      windows(g, x, top, bw, 380, night);
      x += bw - 4;
    }
    landmark(g, mark, night);
    C.shape(g, C.rect(-10, 384, w + 20, 44, 0, 2), mark === 'park' ? '#9ab07a' : '#b9ad9a', { angle: 0.1 });
    C.fill(g, C.rect(-10, 386, w + 20, 16, 0, 2), 'rgba(30,15,40,0.45)', { base: 0.4, grain: 0.85, angle: 0.2 });
    C.line(g, [[-10, 428], [w + 10, 428]], INK, 4, false);
    C.fill(g, C.rect(-10, 430, w + 20, h - 430 + 10, 0, 0), night ? '#46454c' : '#5f5d63', { angle: 0.05, hatch: 4 });
    C.fill(g, C.rect(-10, 430, w + 20, 14, 0, 2), 'rgba(20,10,25,0.5)', { base: 0.4, grain: 0.85 });
    for (let dx = 20; dx < w; dx += 120) C.shape(g, C.rect(dx, 560, 64, 10, 4), '#f2efe2', { lw: 2.5 });
    C.scribble(g, 90, 600, 60, 8, '#3a393e', 6, 3);
    C.scribble(g, 520, 470, 50, 10, '#3a393e', 6, 3);
    C.fill(g, C.ellipse(424, 604, 44, 11), 'rgba(15,10,20,0.45)', { base: 0.4, grain: 0.85 });
    C.shape(g, C.ellipse(430, 600, 40, 10), '#454449', { lw: 3 });
    C.fill(g, C.poly([[628, 432], [652, 424], [684, 432], [660, 440]]), 'rgba(15,10,20,0.5)', { base: 0.5, grain: 0.85 });
    C.shape(g, C.poly([[650, 430], [668, 380], [686, 430]]), '#f07a2a');
    C.fill(g, C.poly([[658, 410], [678, 410], [674, 398], [662, 398]]), '#fff4e0', { base: 0.9 });
    if (night) { g.fillStyle = 'rgba(20,20,60,0.18)'; g.fillRect(0, 0, w, h); }
    return c;
  }
  // Background that tiles left-right: a telephone pole is drawn over the seam so the join is hidden.
  function loopBackground(loc) {
    const c = background(loc), g = c.getContext('2d'), w = c.width;
    const pole = C.canvas(44, 470), pg = pole.getContext('2d');
    C.setSeed(4242);
    C.shape(pg, C.rect(14, 30, 16, 420, 2, 1.5), '#7a5a3e', { lw: 3 });
    C.shape(pg, C.rect(2, 52, 40, 9, 2, 1), '#6a4a30', { lw: 2.5 });
    C.shape(pg, C.rect(6, 82, 32, 7, 2, 1), '#6a4a30', { lw: 2.5 });
    C.fill(pg, C.rect(16, 32, 5, 416, 0, 1), 'rgba(30,15,40,0.4)', { base: 0.4, grain: 0.8 });
    for (const x of [-22, w - 22]) g.drawImage(pole, x, 0);
    g.fillStyle = 'rgba(15,10,20,0.35)'; g.beginPath(); g.ellipse(0, 446, 26, 6, 0, 0, 7); g.ellipse(w, 446, 26, 6, 0, 0, 7); g.fill();
    return c;
  }
  // ================= themed scenery (chapters rotate through these) =================
  SKIES.hot = ['#e09a5a', '#f6d890', '#fff0b0']; SKIES.snow = ['#8fa8c0', '#dfe6ec', '#ffffff'];
  SKIES.green = ['#7fb0a0', '#dfe4b8', '#fff2c0']; SKIES.storm = ['#3f4552', '#6f7580', '#b8b8b0'];
  const pine = (g, x, y, s, col, snow) => {
    C.shape(g, C.rect(x - 4 * s, y - 16 * s, 8 * s, 18 * s, 2), '#6a4a30', { lw: 2.5 });
    for (let i = 0; i < 3; i++) { const t = y - 12 * s - i * 26 * s, r = (34 - i * 8) * s;
      C.shape(g, C.poly([[x - r, t], [x, t - 40 * s], [x + r, t]]), col, { lw: 3 });
      if (snow) C.fill(g, C.poly([[x - r * 0.45, t - 22 * s], [x, t - 40 * s], [x + r * 0.45, t - 22 * s]]), '#ffffff', { base: 0.95, grain: 0.4 }); }
  };
  const palm = (g, x, y, s) => {
    C.shape(g, C.poly([[x - 5 * s, y], [x + 5 * s, y], [x + 16 * s, y - 120 * s], [x + 8 * s, y - 120 * s]]), '#9a6a3a', { lw: 3 });
    for (const a of [-2.7, -2.1, -1.2, -0.5, 0.1]) { const ex = x + 12 * s + Math.cos(a) * 70 * s, ey = y - 120 * s + Math.sin(a) * 40 * s + 26 * s;
      C.shape(g, C.poly([[x + 12 * s, y - 122 * s], [ex, ey], [(x + 12 * s + ex) / 2, y - 112 * s]]), '#4f9a4a', { lw: 2.5 }); }
  };
  const cactus = (g, x, y, s) => {
    C.shape(g, C.rect(x - 9 * s, y - 80 * s, 18 * s, 80 * s, 8 * s), '#5f9a4a', { lw: 3 });
    C.shape(g, C.rect(x - 30 * s, y - 56 * s, 12 * s, 30 * s, 6 * s), '#5f9a4a', { lw: 3 }); C.shape(g, C.rect(x - 22 * s, y - 32 * s, 16 * s, 10 * s, 4), '#5f9a4a', { lw: 3 });
    C.shape(g, C.rect(x + 18 * s, y - 66 * s, 12 * s, 28 * s, 6 * s), '#5f9a4a', { lw: 3 }); C.shape(g, C.rect(x + 6 * s, y - 44 * s, 16 * s, 10 * s, 4), '#5f9a4a', { lw: 3 });
  };
  const rock = (g, x, y, s, col = '#8a7f74') => C.shape(g, C.poly([[x - 26 * s, y], [x - 18 * s, y - 20 * s], [x + 4 * s, y - 28 * s], [x + 24 * s, y - 14 * s], [x + 28 * s, y]]), col, { lw: 3 });
  const bush = (g, x, y, s, col = '#5f9a4a') => { for (const [dx, r] of [[-16, 16], [0, 22], [17, 15]]) C.shape(g, C.ellipse(x + dx * s, y - r * 0.7 * s, r * s, r * 0.8 * s), col, { lw: 3 }); };
  // Keep corners crisp: crayon outlines round off between points, so add points next to each corner.
  const sharp = pts => C.poly(pts.flatMap((a, i) => { const b = pts[(i + 1) % pts.length]; return [a, [a[0] + (b[0] - a[0]) * 0.08, a[1] + (b[1] - a[1]) * 0.08], [a[0] + (b[0] - a[0]) * 0.92, a[1] + (b[1] - a[1]) * 0.92]]; }));
  const hills = (g, w, y, col, n, hgt) => { for (let i = 0; i < n; i++) C.shape(g, C.ellipse(i * w / n, y, w / n * 0.8, hgt), col, { lw: 3 }); };
  const flat = (g, x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
  const lines = (g, w, y0, n, col, gap = 52, rows = 3, rs = 12) => { for (let i = 0; i < n; i++) { const x = i * gap, y = y0 + (i % rows) * rs; C.line(g, [[x, y], [x + 30, y]], col, 3, false); } };
  const buildings = (g, w, base, hmin, hmax, cols, win, night) => {
    let x = 0;
    while (x < w) { const bw = 90 + C.rnd() * 70, bh = hmin + C.rnd() * (hmax - hmin), col = cols[Math.floor(C.rnd() * cols.length)];
      C.shape(g, C.rect(x, base - bh, bw, bh + 4, 0, 2), col);
      if (win) { C.fill(g, C.rect(x + 2, base - bh + 2, bw * 0.22, bh, 0, 1), SHADE, { base: 0.35, grain: 0.85, angle: 1.2 }); windows(g, x, base - bh, bw, base - 6, night); }
      x += bw + (win ? 14 : -4); }
  };
  const lamp = (g, x, y) => { C.shape(g, C.rect(x - 4, y - 120, 8, 120, 2), '#4a4a52', { lw: 2.5 }); C.shape(g, C.ellipse(x, y - 124, 12, 10), '#f6e7a8', { lw: 2.5 }); };
  // Each theme draws three paper layers: far (slow), mid, and floor props on the ground (moves with the fight).
  const THEMES = {
    city: { sky: 'dusk', ground: '#6a686e', walk: '#b9ad9a',
      far(g, w, n) { buildings(g, w, 432, 140, 260, n ? ['#3a3a52', '#45405a'] : ['#b8a8b8', '#a8b0c0', '#c0b0a0'], false); },
      mid(g, w, n, at) { buildings(g, w, 434, 110, 230, n ? ['#4a3f5a', '#3f4a62', '#5a4a4a'] : ['#a9564a', '#6d7b8f', '#c9a04a', '#7f6a5a', '#5d6e5a', '#9a6a8a'], true, n); at([0, 360], x => lamp(g, x + 70, 436)); },
      floor(g, w, n, at) { for (let x = 20; x < w; x += 120) flat(g, x, 556, 64, 10, '#f2efe2'); } },
    river: { sky: 'day', ground: '#7fa25a',
      far(g, w, n, at) { hills(g, w, 360, '#8fb07a', 4, 70); flat(g, 0, 372, w, 60, '#5aa0d0'); lines(g, w, 390, 14, '#e8f6ff'); },
      mid(g, w, n, at) { at([60, 250, 430, 610], x => tree(g, x, 376, 0.9)); },
      floor(g, w, n, at) { at([120, 380, 600], x => bush(g, x, 600, 0.8, '#4f8a3a')); at([250, 520], x => rock(g, x, 470, 0.7)); } },
    desert: { sky: 'hot', ground: '#e3c27a',
      far(g, w, n, at) { at([140, 520], x => C.shape(g, sharp([[x - 60, 380], [x, 300], [x + 60, 380]]), '#d8b060', { lw: 3 })); hills(g, w, 410, '#e8b870', 3, 70); },
      mid(g, w, n, at) { hills(g, w, 436, '#d9a65a', 5, 40); at([0, 330], x => cactus(g, x, 436, 1)); },
      floor(g, w, n, at) { at([200, 470, 650], x => rock(g, x, 600, 0.8, '#c09a6a')); at([90, 560], x => cactus(g, x, 470, 0.5)); } },
    jungle: { sky: 'green', ground: '#7a6a3a',
      far(g, w) { hills(g, w, 300, '#3f7a3a', 5, 140); },
      mid(g, w, n, at) { hills(g, w, 400, '#4f8a3a', 6, 70); at([0, 180, 360, 540], x => { tree(g, x, 436, 1.7); C.line(g, [[x + 30, 250], [x + 26, 300], [x + 34, 350]], '#2f6a2a', 4, false); }); },
      floor(g, w, n, at) { at([80, 300, 520, 680], x => bush(g, x, 610, 1, '#3f7a3a')); at([200, 440], x => bush(g, x, 470, 0.6, '#5f9a4a')); } },
    beach: { sky: 'day', ground: '#ecd49a',
      far(g, w, n, at) { flat(g, 0, 330, w, 102, '#3f8ac8'); flat(g, 0, 330, w, 18, '#2f6aa8'); lines(g, w, 352, 12, '#e8f6ff', 60, 4, 18);
        at([420], x => { C.shape(g, C.poly([[x, 330], [x + 40, 330], [x + 30, 318], [x + 8, 318]]), '#e8e0d0', { lw: 2.5 }); C.line(g, [[x + 20, 318], [x + 20, 280]], INK, 3, false); C.shape(g, C.poly([[x + 22, 282], [x + 42, 312], [x + 22, 312]]), '#f6f0e0', { lw: 2 }); }); },
      mid(g, w, n, at) { at([40, 330], x => palm(g, x, 440, 1)); },
      floor(g, w, n, at) { at([150, 560], x => C.shape(g, C.ellipse(x, 600, 20, 8), '#f6a0a0', { lw: 2.5 })); at([420], x => rock(g, x, 480, 0.6, '#b8a890')); } },
    snow: { sky: 'snow', ground: '#eef2f6',
      far(g, w, n, at) { at([100, 360, 600], x => { C.shape(g, sharp([[x - 140, 410], [x, 200], [x + 140, 410]]), '#9aa8b8', { lw: 3 }); C.fill(g, C.poly([[x - 45, 265], [x, 200], [x + 45, 265], [x + 15, 255], [x - 10, 270]]), '#ffffff', { base: 0.95, grain: 0.3 }); }); },
      mid(g, w, n, at) { hills(g, w, 430, '#f4f6f8', 5, 36); at([0, 200, 420, 560], x => pine(g, x, 436, 1, '#3f6a5a', true)); },
      floor(g, w, n, at) { at([130, 400, 640], x => C.shape(g, C.ellipse(x, 600, 40, 12), '#ffffff', { lw: 2.5 })); at([300], x => pine(g, x, 480, 0.5, '#3f6a5a', true)); } },
    forest: { sky: 'dusk', ground: '#6f8a4a',
      far(g, w, n, at) { hills(g, w, 380, '#5a6a6a', 4, 90); for (let i = 0; i < 10; i++) at([i * 72 + 20], x => pine(g, x, 404 - (i % 2) * 10, 1.1, '#2f5a3a')); },
      mid(g, w, n, at) { for (let i = 0; i < 6; i++) at([i * 120 + 40], x => pine(g, x, 438, 1.3, '#3f6a3a')); },
      floor(g, w, n, at) { at([140, 420, 640], x => bush(g, x, 605, 0.8, '#3f6a3a')); at([300], x => C.shape(g, C.rect(x - 30, 470, 60, 14, 6), '#7a5a3a', { lw: 3 })); } },
    farm: { sky: 'day', ground: '#a08a5a',
      far(g, w, n, at) { hills(g, w, 370, '#9ab07a', 4, 60); flat(g, 0, 360, w, 30, '#e0c060'); flat(g, 0, 390, w, 22, '#7fa25a'); flat(g, 0, 412, w, 22, '#d0b050');
        at([470], x => { C.shape(g, C.rect(x, 300, 110, 90, 0, 2), '#c0443a'); C.shape(g, sharp([[x - 10, 302], [x + 55, 250], [x + 120, 302]]), '#8a3a30'); C.shape(g, C.rect(x + 38, 340, 34, 50, 2), '#f6ecd2', { lw: 3 }); });
        at([150], x => { C.shape(g, C.rect(x, 280, 40, 110, 4), '#b8b0a0'); C.shape(g, C.ellipse(x + 20, 280, 20, 14), '#8a8f92'); }); },
      mid(g, w, n, at) { for (let i = 0; i < 12; i++) at([i * 60], x => { C.shape(g, C.rect(x, 404, 8, 32, 2), '#e8dcc0', { lw: 2.5 }); C.line(g, [[x, 414], [x + 60, 414]], '#8a6a4a', 4, false); }); },
      floor(g, w, n, at) { at([200, 560], x => C.shape(g, C.ellipse(x, 600, 34, 22), '#e0c060', { lw: 3 })); at([400], x => rock(g, x, 470, 0.5)); } },
    canyon: { sky: 'hot', ground: '#c88a5a',
      far(g, w, n, at) { at([80, 330, 560], x => { C.shape(g, sharp([[x - 90, 430], [x - 70, 250], [x + 70, 250], [x + 90, 430]]), '#b85a3a', { lw: 3 }); C.fill(g, C.rect(x - 75, 300, 150, 14, 0, 1), 'rgba(80,30,20,0.4)', { base: 0.4 }); C.fill(g, C.rect(x - 80, 350, 160, 12, 0, 1), 'rgba(80,30,20,0.35)', { base: 0.4 }); }); },
      mid(g, w, n, at) { hills(g, w, 436, '#d0784a', 5, 30); at([0, 450], x => rock(g, x, 436, 1.4, '#9a4a30')); },
      floor(g, w, n, at) { at([150, 380, 620], x => rock(g, x, 605, 0.9, '#a85a3a')); at([520], x => cactus(g, x, 470, 0.45)); } },
    volcano: { sky: 'blood', ground: '#4a3a3a',
      far(g, w, n, at) { at([360], x => { C.shape(g, sharp([[x - 260, 430], [x - 50, 170], [x + 50, 170], [x + 260, 430]]), '#3a2a2a', { lw: 3 });
        C.fill(g, C.poly([[x - 50, 172], [x + 50, 172], [x + 30, 230], [x + 10, 200], [x - 20, 260], [x - 30, 200]]), '#ff7a2a', { base: 0.9, grain: 0.4 });
        for (let i = 0; i < 4; i++) C.fill(g, C.ellipse(x - 30 + i * 22, 140 - i * 26, 30 + i * 10, 20 + i * 5), '#3a3036', { base: 0.6 }); }); },
      mid(g, w, n, at) { hills(g, w, 436, '#2f2626', 5, 40); at([0, 620], x => rock(g, x, 436, 1.3, '#2a2222')); },
      floor(g, w, n, at) { at([180, 470], x => C.line(g, [[x - 40, 520], [x - 10, 528], [x + 20, 518], [x + 50, 530]], '#ff7a2a', 4, false)); at([320, 640], x => rock(g, x, 605, 0.9, '#2a2222')); } },
  };
  // Layer that tiles left-right: drawn wider, then whatever spills past either edge is folded back onto the other side.
  function foldLayer(w, h, draw) {
    const P = 320, big = C.canvas(w + P * 2, h), g = big.getContext('2d');
    g.translate(P, 0); draw(g, (xs, f) => xs.forEach(f));
    const c = C.canvas(w, h), o = c.getContext('2d');
    o.drawImage(big, -P, 0); o.drawImage(big, -P - w, 0); o.drawImage(big, -P + w, 0);
    return c;
  }
  const nightTint = (c, a = 0.32) => { const g = c.getContext('2d'); g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(20,20,70,${a})`; g.fillRect(0, 0, c.width, c.height); return c; };
  // The paper layers of one theme: sky (still), far and mid card layers, and the ground sheet with its props.
  function themeLayers(id, night, w = 720, h = 620) {
    const T = THEMES[id], [s1, s2, sun] = SKIES[night ? 'night' : T.sky];
    C.setSeed(300 + id.length * 13 + id.charCodeAt(1) + (night ? 7 : 0));
    const sky = C.canvas(w, h), g = sky.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 440);
    gr.addColorStop(0, s1); gr.addColorStop(1, s2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'multiply'; g.fillStyle = g.createPattern(Paper.grain, 'repeat'); g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over';
    if (night) for (let i = 0; i < 30; i++) { g.fillStyle = '#fff8d0'; g.fillRect(C.rnd() * w, C.rnd() * 220, 3, 3); }
    const deco = C.canvas(w, 260), dg = deco.getContext('2d');
    C.shape(dg, C.ellipse(night ? 600 : 560, night ? 90 : 120, night ? 40 : 56, night ? 40 : 56), sun, { lineColor: night ? '#c8c0a0' : '#d9902a', lw: 3 });
    if (id !== 'desert' && id !== 'volcano') for (const x of [100, 400]) for (let i = 0; i < 3; i++) C.shape(dg, C.ellipse(x + i * 34, 80 - (i % 2) * 14, 34, 20), night ? '#4a4460' : '#f6f2ea', { lw: 2.5 });
    const dc = Paper.cut(deco, 5, 3, 6); g.drawImage(dc.c, -dc.pad, -dc.pad);
    const far = Paper.cutLoop(foldLayer(w, h, (g, at) => T.far(g, w, night, at)), 5, 3, 8);
    const mid = Paper.cutLoop(foldLayer(w, h, (g, at) => T.mid(g, w, night, at)), 5, 3, 10);
    const ground = Paper.cutLoop(foldLayer(w, h, (g, at) => {
      flat(g, 0, 432, w, h - 432, T.ground);
      if (T.walk) flat(g, 0, 432, w, 22, T.walk);
      T.floor(g, w, night, at);
    }), 5, 4, 10);
    if (night) [far, mid, ground].forEach(c => nightTint(c));
    return { sky, far, mid, ground };
  }
  // All layers flattened into one picture (start screen, challenge fights).
  function themeStill(id, night, w = 720, h = 620) {
    const L = themeLayers(id, night, w, h), c = C.canvas(w, h), g = c.getContext('2d');
    for (const k of ['sky', 'far', 'mid', 'ground']) g.drawImage(L[k], 0, 0);
    return c;
  }
  // Foam line for the beach: rolls in front of the sea.
  function waves(w = 720) {
    C.setSeed(808);
    const c = C.canvas(w, 40), g = c.getContext('2d'), n = 12;
    const pts = [[0, 40]]; for (let i = 0; i <= n * 4; i++) pts.push([i * w / (n * 4), 18 + Math.sin(i / 4 * Math.PI * 2) * 6]); pts.push([w, 40]);
    g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.fill();
    g.fillStyle = 'rgba(120,190,230,0.9)'; g.fillRect(0, 30, w, 10);
    return c;
  }
  function landmark(g, mark, night) {
    const lit = night ? '#f6e7a8' : '#2e2a33';
    if (mark === 'apartment') {
      C.shape(g, C.rect(250, 110, 220, 290, 0, 2), night ? '#5a5a6a' : '#e0d6c0');
      shade(g, [[252, 112], [300, 112], [300, 396], [252, 396]]);
      for (let y = 140; y < 380; y += 40) { C.line(g, [[250, y + 26], [470, y + 26]], INK, 3, false); for (let x = 268; x < 450; x += 44) C.shape(g, C.rect(x, y, 28, 22, 2), C.rnd() < 0.4 ? '#f6e7a8' : lit, { lw: 2.5 }); }
      sign(g, 310, 80, 100, L('101동', 'Apt 101'));
    } else if (mark === 'police') {
      C.shape(g, C.rect(220, 200, 280, 200, 0, 2), night ? '#3a4a6a' : '#7a96c0');
      shade(g, [[222, 202], [280, 202], [280, 396], [222, 396]]);
      windows(g, 220, 220, 280, 340, night);
      C.shape(g, C.rect(330, 330, 60, 70, 3), '#4a3a2a');
      sign(g, 300, 160, 120, L('경찰서', 'POLICE'), '#283a66', '#ffffff');
      C.shape(g, C.rect(350, 186, 20, 14, 3), '#e03a3a', { lw: 2 });
      car(g, 520, 420, '#f4f4ee', true);
    } else if (mark === 'hospital') {
      C.shape(g, C.rect(230, 120, 260, 280, 0, 2), night ? '#6a6a78' : '#f0eee6');
      shade(g, [[232, 122], [290, 122], [290, 396], [232, 396]]);
      windows(g, 230, 180, 260, 340, night);
      C.shape(g, C.rect(340, 130, 40, 40, 4), '#ffffff', { lw: 3 });
      C.shape(g, C.rect(354, 136, 12, 28, 1), '#e03a3a', { line: false, base: 1 });
      C.shape(g, C.rect(346, 144, 28, 12, 1), '#e03a3a', { line: false, base: 1 });
      sign(g, 310, 350, 100, L('병원', 'HOSPITAL'), '#ffffff', '#e03a3a');
    } else if (mark === 'school') {
      C.shape(g, C.rect(180, 220, 360, 180, 0, 2), night ? '#6a4a3a' : '#c87a4a');
      shade(g, [[182, 222], [240, 222], [240, 396], [182, 396]]);
      windows(g, 180, 240, 360, 360, night);
      C.shape(g, C.poly([[320, 220], [360, 170], [400, 220]]), '#8a4a3a');
      C.shape(g, C.ellipse(360, 200, 16, 16), '#ffffff', { lw: 3 });
      C.line(g, [[360, 200], [360, 190]], INK, 3, false); C.line(g, [[360, 200], [368, 204]], INK, 3, false);
      sign(g, 310, 300, 100, L('학교', 'SCHOOL'));
      C.line(g, [[600, 400], [600, 250]], '#8a8a8a', 4, false);
      C.shape(g, C.poly([[602, 252], [650, 262], [602, 274]]), '#e8e2cf', { lw: 3 });
    } else if (mark === 'park') {
      for (const [x, s] of [[120, 1.1], [300, 0.9], [520, 1.2], [680, 0.8]]) tree(g, x, 392, s);
      C.shape(g, C.rect(390, 360, 90, 10, 3), '#8a5a3a', { lw: 3 });
      C.line(g, [[398, 370], [398, 390]], INK, 4, false); C.line(g, [[472, 370], [472, 390]], INK, 4, false);
      sign(g, 200, 330, 90, L('공원', 'PARK'), '#6a9a4a', '#ffffff');
    } else if (mark === 'parking') {
      C.shape(g, C.rect(160, 170, 400, 230, 0, 2), '#9a9a9a');
      for (let y = 200; y < 390; y += 50) { C.fill(g, C.rect(170, y, 380, 32, 0, 1), '#3a3a40', { base: 0.8 }); C.line(g, [[160, y + 36], [560, y + 36]], INK, 3, false); }
      car(g, 200, 380, '#3a6ab0'); car(g, 380, 380, '#d8a03a');
      sign(g, 300, 140, 120, L('P 주차장', 'P PARKING'), '#3a6ab0', '#ffffff');
    } else if (mark === 'warehouse') {
      C.shape(g, C.poly([[140, 240], [360, 190], [580, 240], [580, 400], [140, 400]]), '#8a6a4a');
      shade(g, [[142, 242], [200, 228], [200, 396], [142, 396]]);
      for (const x of [190, 330, 470]) { C.shape(g, C.rect(x, 290, 90, 110, 2), '#6a6a72'); for (let y = 300; y < 396; y += 12) C.line(g, [[x + 4, y], [x + 86, y]], 'rgba(0,0,0,.4)', 2, false); }
      for (const [x, y] of [[600, 360], [640, 360], [620, 320]]) C.shape(g, C.rect(x, y, 40, 40, 2), '#c8935a');
      sign(g, 300, 214, 120, L('창고 7', 'DEPOT 7'), '#e8c43a');
    } else if (mark === 'house') {
      for (const [x, col, roof] of [[120, '#e8d0a0', '#b84a3a'], [330, '#a8c8d8', '#4a6a8a'], [540, '#e0b0b8', '#7a4a5a']]) {
        C.shape(g, C.rect(x, 290, 140, 110, 0, 2), col);
        C.shape(g, C.poly([[x - 14, 296], [x + 70, 226], [x + 154, 296]]), roof);
        C.shape(g, C.rect(x + 54, 340, 32, 60, 3), '#7a5a3a', { lw: 3 });
        C.shape(g, C.rect(x + 14, 312, 30, 26, 2), C.rnd() < 0.5 ? '#f6e7a8' : lit, { lw: 2.5 });
        C.shape(g, C.rect(x + 96, 312, 30, 26, 2), lit, { lw: 2.5 });
      }
      for (let x = 0; x < 720; x += 24) C.line(g, [[x, 380], [x, 404]], '#f4f1e8', 4, false);
    } else if (mark === 'plaza') {
      C.shape(g, C.ellipse(360, 380, 120, 22), '#a8a8a0');
      C.shape(g, C.rect(340, 300, 40, 80, 4), '#c8c8c0');
      C.shape(g, C.ellipse(360, 296, 36, 12), '#7fc0e0', { lw: 3 });
      for (const x of [120, 600]) { C.line(g, [[x, 400], [x, 260]], '#3a3a3a', 5, false); C.shape(g, C.ellipse(x, 256, 14, 10), night ? '#ffe9a0' : '#f4f0d0', { lw: 3 }); }
      sign(g, 300, 220, 120, L('시민광장', 'CITY PLAZA'));
    }
  }

  // ================= icons, UI =================
  function icon(size, name, seed = 3) {
    C.setSeed(seed);
    const c = C.canvas(size, size), g = c.getContext('2d');
    g.scale(size / 48, size / 48); ICONS[name](g);
    return c;
  }
  const ICONS = {
    gold: g => { C.shape(g, C.ellipse(24, 24, 20, 20), '#f3c33a', { lineColor: '#7a5310', lw: 3 }); C.line(g, C.ellipse(24, 24, 13, 13), '#b8860b', 2.5); C.shape(g, C.poly([[24, 14], [27, 21], [34, 22], [29, 27], [30, 34], [24, 30], [18, 34], [19, 27], [14, 22], [21, 21]], 0.8), '#fff1a8', { lw: 2 }); },
    gem: g => { C.shape(g, C.poly([[12, 16], [20, 8], [28, 8], [36, 16], [24, 42]], 0.8), '#c45ad8', { lineColor: '#4a1458', lw: 3 }); C.line(g, [[12, 16], [36, 16]], '#6e1d80', 2, false); C.line(g, [[20, 9], [24, 16], [28, 9]], '#6e1d80', 2, false); C.line(g, [[18, 18], [24, 38]], '#f6d0ff', 3, false); },
    up: g => { C.shape(g, C.poly([[24, 6], [42, 26], [31, 26], [31, 42], [17, 42], [17, 26], [6, 26]], 0.8), '#5ac84a', { lw: 3 }); },
    idle: g => { C.shape(g, C.ellipse(24, 24, 19, 19), '#f6ecd2', { lw: 3 }); C.line(g, [[24, 24], [24, 12]], INK, 3, false); C.line(g, [[24, 24], [33, 28]], INK, 3, false); C.shape(g, C.ellipse(24, 24, 3, 3), '#e03a3a', { line: false, base: 1 }); },
    chest: g => { C.shape(g, C.rect(6, 20, 36, 22, 3), '#a8683a'); C.shape(g, C.poly([[6, 22], [8, 10], [40, 10], [42, 22]]), '#c8803a'); C.shape(g, C.rect(20, 18, 8, 10, 2), '#f3c33a', { lw: 2 }); },
    close: g => { C.line(g, [[12, 12], [36, 36]], '#e03a3a', 7, false); C.line(g, [[36, 12], [12, 36]], '#e03a3a', 7, false); },
    check: g => { C.line(g, [[10, 26], [20, 36], [38, 12]], '#4ab83a', 7, false); },
    badgeGun: g => { C.shape(g, C.ellipse(24, 24, 20, 20), '#6d7b8f', { lw: 3 }); C.shape(g, C.rect(12, 18, 24, 7, 2), GUN, { lw: 2 }); C.shape(g, C.rect(14, 24, 6, 10, 2), GUN, { lw: 2 }); },
    badgeMelee: g => { C.shape(g, C.ellipse(24, 24, 20, 20), '#a9564a', { lw: 3 }); C.shape(g, C.poly([[14, 34], [32, 12], [36, 14], [18, 36]]), STEEL, { lw: 2 }); },
    bat: g => C.shape(g, C.poly([[8, 40], [12, 36], [38, 8], [44, 10], [42, 16], [14, 44]]), '#c8935a', { lw: 3 }),
    axe: g => { C.shape(g, C.poly([[10, 42], [14, 44], [36, 14], [32, 12]]), WOOD, { lw: 3 }); C.shape(g, C.poly([[28, 6], [44, 12], [40, 26], [30, 20]]), '#d84a3a', { lw: 3 }); },
    rifle: g => { C.shape(g, C.poly([[4, 30], [14, 24], [16, 32], [6, 38]]), WOOD, { lw: 3 }); C.shape(g, C.poly([[12, 26], [44, 12], [46, 16], [14, 32]]), GUN2, { lw: 3 }); },
    ammo: g => { C.shape(g, C.rect(8, 20, 32, 22, 3), '#6b6b3a'); for (const x of [14, 22, 30]) C.shape(g, C.rect(x, 8, 6, 14, 3), '#d8a03a', { lw: 2 }); },
    medkit: g => { C.shape(g, C.rect(6, 12, 36, 28, 5), '#ffffff'); C.shape(g, C.rect(20, 16, 8, 20, 1), '#e03a3a', { line: false, base: 1 }); C.shape(g, C.rect(14, 22, 20, 8, 1), '#e03a3a', { line: false, base: 1 }); },
    pills: g => { C.shape(g, C.rect(14, 12, 20, 30, 4), '#f4a23a'); C.shape(g, C.rect(12, 6, 24, 8, 3), '#ffffff'); C.shape(g, C.rect(16, 22, 16, 10, 2), '#ffffff', { lw: 2 }); },
    snack: g => { C.shape(g, C.poly([[10, 8], [38, 8], [36, 42], [12, 42]]), '#e8423a'); C.shape(g, C.ellipse(24, 26, 8, 7), '#f3c33a', { lw: 2 }); },
    belt: g => { C.shape(g, C.poly([[4, 30], [44, 18], [46, 26], [6, 38]]), '#6b4226', { lw: 3 }); for (let i = 0; i < 4; i++) C.shape(g, C.rect(10 + i * 8, 14 + (3 - i) * 3, 5, 12, 2), '#d8a03a', { lw: 2 }); },
    can: g => { C.shape(g, C.rect(12, 10, 24, 32, 4), '#c9ced6'); C.shape(g, C.rect(12, 18, 24, 14, 1), '#d84a3a', { lw: 2 }); },
    trophy: g => { C.shape(g, C.poly([[12, 8], [36, 8], [34, 24], [24, 30], [14, 24]]), '#f3c33a', { lw: 3 }); C.shape(g, C.rect(20, 30, 8, 8, 1), '#d8a03a', { lw: 2 }); C.shape(g, C.rect(12, 38, 24, 6, 2), '#7a5a3a', { lw: 3 }); },
    coin: g => { C.shape(g, C.ellipse(24, 24, 20, 20), '#c9ced6', { lineColor: '#4a4e57', lw: 3 }); C.shape(g, C.ellipse(24, 22, 9, 9), '#f4f1e8', { lw: 2 }); dot(g, 21, 22, 2, 2); dot(g, 27, 22, 2, 2); C.line(g, [[20, 30], [28, 30]], INK, 2, false); },
    key: g => { C.shape(g, C.poly([[32.0, 13.0], [37.0, 26.1], [51.0, 26.8], [40.1, 35.6], [43.8, 49.2], [32.0, 41.5], [20.2, 49.2], [23.9, 35.6], [13.0, 26.8], [27.0, 26.1]]), '#8fd0ff', { lw: 3 }); C.shape(g, C.ellipse(28, 28, 3, 3), '#ffffff', { lw: 0 }); },   // tower star (internal name kept)
    tower: g => { C.shape(g, C.poly([[14, 44], [18, 14], [30, 14], [34, 44]]), '#9a8a7a'); for (const x of [14, 22, 30]) C.shape(g, C.rect(x, 6, 6, 9, 1), '#9a8a7a', { lw: 2 }); C.shape(g, C.rect(21, 30, 7, 14, 3), '#3a2a2a', { lw: 2 }); },
    crown: g => { C.shape(g, C.poly([[6, 38], [8, 14], [17, 26], [24, 8], [31, 26], [40, 14], [42, 38]]), '#f3c33a', { lw: 3 }); dot(g, 24, 30, 4, 4, '#e03a3a'); },
  };
  function button(w, h, color, seed = 9) {
    C.setSeed(seed);
    const c = C.canvas(w, h), g = c.getContext('2d');
    g.fillStyle = color; g.beginPath(); g.roundRect(7, 7, w - 14, h - 14, Math.min(14, h / 3)); g.fill();
    C.fill(g, C.rect(4, 4, w - 8, h - 8, Math.min(16, h / 3)), color, { base: 0.3, grain: 0.7 });
    C.line(g, C.rect(4, 4, w - 8, h - 8, Math.min(16, h / 3)), '#3a2a14', 3.5);
    C.scribble(g, 14, h - 14, w - 28, 3, 'rgba(120,70,0,.35)', 6, 3);
    C.scribble(g, 16, 10, w * 0.4, 2, 'rgba(255,255,255,.7)', 4, 3);
    return c;
  }
  function panel(w, h, seed = 13, col = '#fbf5e6') {
    C.setSeed(seed);
    const c = C.canvas(w, h), g = c.getContext('2d');
    g.fillStyle = col; g.beginPath(); g.roundRect(8, 8, w - 16, h - 16, 16); g.fill();
    C.fill(g, C.rect(6, 6, w - 12, h - 12, 18), '#efe2c2', { angle: 0.3, hatch: 7, base: 0.15, grain: 0.75 });
    C.line(g, C.rect(4, 4, w - 8, h - 8, 18), '#5a4630', 4);
    return c;
  }
  function bar(seed = 15) {
    C.setSeed(seed);
    const c = C.canvas(300, 28), g = c.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(2, 4, 296, 20);
    C.fill(g, C.rect(0, 2, 300, 24, 6), '#e8e8e8', { base: 0.3, grain: 0.6 });
    return c;
  }
  function shadow(w = 150, h = 30, seed = 31) {
    C.setSeed(seed);
    const c = C.canvas(w, h), g = c.getContext('2d');
    C.fill(g, C.ellipse(w / 2, h / 2, w / 2 - 6, h / 2 - 4, 0.06), 'rgba(15,10,20,0.55)', { base: 0.6, grain: 0.75, angle: 0.1 });
    return c;
  }
  function flash(seed = 21) {
    C.setSeed(seed);
    const c = C.canvas(44, 44), g = c.getContext('2d'), p = [];
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, r = i % 2 ? 9 : 20; p.push([22 + Math.cos(a) * r, 22 + Math.sin(a) * r]); }
    C.shape(g, p, '#ffd84a', { lineColor: '#e0601a', lw: 2.5 });
    return c;
  }
  function splat(col, seed = 41) {
    C.setSeed(seed);
    const c = C.canvas(64, 64), g = c.getContext('2d');
    C.fill(g, C.ellipse(32, 32, 16, 13, 0.25), col, { base: 0.8, grain: 0.5 });
    for (let i = 0; i < 6; i++) { const a = C.rnd() * 6.28, r = 18 + C.rnd() * 10; C.fill(g, C.ellipse(32 + Math.cos(a) * r, 32 + Math.sin(a) * r, 4, 4), col, { base: 0.9, grain: 0.4 }); }
    return c;
  }
  // Portrait: head and shoulders of a person for menus and popups.
  function portrait(id, seed = 1) {
    const p = person(PEOPLE[id] || PEOPLE.soldier, seed).parts, c = C.canvas(110, 150), g = c.getContext('2d');
    g.drawImage(p.body.c, 55 - p.body.ax, 148 - p.body.ay);
    g.drawImage(p.head.c, 59 - p.head.ax, 122 - p.head.ay);
    return c;
  }

  return { person, zombie, weapon, weaponKind, MUZZLE, background, loopBackground, themeLayers, themeStill, waves, THEMES, button, panel, bar, shadow, flash, splat, portrait, icon, ICONS, PEOPLE, ZOMBIES, LOCS };
})();
