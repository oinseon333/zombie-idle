// Asset manifest: maps game roles to art. All art is original crayon drawing made in code (art.js).
window.ASSETS = {
  // Crayon rigs (see art.js). p: = person, z: = zombie.
  spine: { elites: ['e1', 'e2', 'e3'], bosses: ['b1', 'b2', 'b3'] },
  heroSkin: 'soldier',
  zombieSkins: ['z1', 'z2', 'z3', 'z4', 'z5', 'z6', 'z7', 'z8'],
  // Chapter locations rotate in this order (each one is drawn by Art.background).
  backgrounds: ['apartment', 'police', 'hospital', 'school', 'park', 'parking', 'warehouse',
    'apartment2', 'police2', 'hospital2', 'house', 'plaza'],
  // Chapter scenery: chapter 1 = downtown, 2 = riverside ... then it starts over with the next weather in each list.
  themes: [
    { id: 'city', ko: '빌딩숲', en: 'Downtown', wx: ['day', 'rain', 'night', 'storm'] },
    { id: 'river', ko: '강가', en: 'Riverside', wx: ['day', 'rain', 'night', 'storm'] },
    { id: 'desert', ko: '사막', en: 'Desert', wx: ['day', 'night', 'day', 'storm'] },
    { id: 'jungle', ko: '정글', en: 'Jungle', wx: ['rain', 'day', 'storm', 'night'] },
    { id: 'beach', ko: '바닷가', en: 'Beach', wx: ['day', 'night', 'storm', 'rain'] },
    { id: 'snow', ko: '설원', en: 'Snowfield', wx: ['snow', 'day', 'nightsnow', 'snow'] },
    { id: 'forest', ko: '숲속', en: 'Forest', wx: ['day', 'rain', 'night', 'nightsnow'] },
    { id: 'farm', ko: '시골 농장', en: 'Farm', wx: ['day', 'rain', 'night', 'storm'] },
    { id: 'canyon', ko: '협곡', en: 'Canyon', wx: ['day', 'storm', 'night', 'day'] },
    { id: 'volcano', ko: '화산', en: 'Volcano', wx: ['day', 'storm', 'night', 'rain'] },
  ],
  // The paths below are placeholders: ArtCache.install() swaps every one for a crayon drawing at start.
  ui: {
    gold: '', gem: '', up: '',
    idle: '', chest: '',
    close: '', check: '',
    btnYellow: '', btnGray: '',
    btnGreen: '', btnOrange: '',
    panel: '', pill: '', bar: '',
    badgeGun: '', badgeMelee: '',
  },
  items: {
    bat: '', axe: '', rifle: '', ammo: '',
    medkit: '', pills: '', snack: '',
    belt: '', can: '',
  },
  // Challenge-mode icons (from the props kit and the block-blast wasteland skin).
  modes: { trophy: '', coin: '', key: '',
    tower: '', crown: '' },
  portraits: {
    hero: '',
    nurse: '', cook: '', police: '',
    strongblack: '', man5: '', woman5: '',
  },
};
