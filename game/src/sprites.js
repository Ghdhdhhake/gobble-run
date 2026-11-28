// Hand-authored pixel sprites: every critter and prop in both games starts life here as a
// little grid of characters, one character per pixel, mapped through a palette and baked
// once into an offscreen canvas. The renderers then stamp those canvases with smoothing
// off, which is what makes the art chunky. Rows may be ragged; a missing character, a dot
// or a space is a transparent pixel.
//
// The turkey and the farmer face right in the side view (the escape) and up in the top
// view (the roundup); the renderers rotate the top-view sprites to the heading.

/** Bake one character grid into a canvas, at one canvas pixel per grid pixel. */
export function buildSprite(rows, palette) {
  const height = rows.length;
  const width = Math.max(...rows.map((row) => row.length));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  for (let y = 0; y < height; y += 1) {
    const row = rows[y];
    for (let x = 0; x < row.length; x += 1) {
      const fill = palette[row[x]];
      if (fill === undefined) continue;
      ctx.fillStyle = fill;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return canvas;
}

const TURKEY_INK = {
  t: '#5d3a1e', // tail edge
  T: '#a05a2c', // tail feather
  o: '#e8912d', // tail tip
  b: '#8a5a33', // body
  B: '#a06a3a', // body light
  d: '#6e4525', // body shade / wing
  W: '#e8e2d4', // head
  E: '#241a10', // eye
  Y: '#f0a832', // beak
  R: '#d8402e', // wattle
  L: '#e8912d', // legs
};

// The turkey's body, shared by the two run frames; only the legs change between them.
// The tail fan stands at the left, the head rides at the right.
const TURKEY_BODY = [
  '....tT...........',
  '...tTTot.........',
  '..tTOTTt.........',
  '..tTOTt......WW..',
  '...tTt......WEWW.',
  '....bb......WWWWY',
  '...bbbb.....WW...',
  '..bbBBbbbbb......',
  '.bBBBBBBBBBbb....',
  '.bBBdddBBBBb.....',
  '..bBBBBBBBb......',
  '...bbbbbb........',
];
const TURKEY_LEGS_A = [
  '.....L..L........',
  '.....L...L.......',
  '....LL....LL.....',
];
const TURKEY_LEGS_B = [
  '......LL.........',
  '.....L..L........',
  '....LL...LL......',
];

// Ducking: the same bird, flattened — body long and low, neck stretched out ahead.
const TURKEY_DUCK = [
  '.....................',
  '....tT...............',
  '...tTTot.............',
  '..tTOTTt...........WW',
  '...tTt............WEWY',
  '....bbbb.........WW...',
  '..bbbbbbbbbbbbb......',
  '.bBBBBBBBBBBBBBbb.R..',
  '..bbbbbbbbbbbbb......',
  '.....L....L..........',
  '....LL....LL.........',
];

// Airborne: wings up, legs trailing behind.
const TURKEY_AIR = [
  '......dd..........',
  '.....dBBd....tT...',
  '....dBBBBd..tTTot.',
  '.....dBBd..tTOTTt.',
  '..bbbbbbbbbtTt...',
  '.bBBBBBBBBBbb.WW..',
  '..bbbbbbbbb.WEWWY.',
  '.....L....WW..R...',
  '....L.....WW......',
  '...LL.............',
];

const FARMER_INK = {
  H: '#e3c766', // straw hat
  h: '#c9a83e', // hat shade
  S: '#e8b08a', // skin
  E: '#2a1c10', // eye
  R: '#c23b2e', // shirt
  D: '#33549e', // denim
  d: '#27406e', // denim shade
  B: '#3a2a1a', // boots
  G: '#ffd94d', // overall buttons
};

// The farmer, side view, arms reaching for dinner. Two frames; the legs swap stride.
const FARMER_BODY = [
  '....HHHHHH......',
  '..HHHHHHHHHH....',
  '....SSSSSS......',
  '....SESSES......',
  '....SSSSSS......',
  '...RRRRRRR......',
  '..RRRRRRRRR.....',
  '..SRRRRRRRRS....',
  '...DDDDDDD..S...',
  '...DGDGDGD......',
  '...DDDDDDD......',
  '...DDD.DDD......',
];
const FARMER_LEGS_A = [
  '...DD...DD......',
  '...DD....DD.....',
  '..BB......BB....',
];
const FARMER_LEGS_B = [
  '....DDDDD.......',
  '.....DDD........',
  '....BB.BB.......',
];

const OVEN_INK = {
  k: '#33373d', // dark iron
  K: '#4a4f57', // iron
  s: '#cfd6de', // steel knob
  w: '#23262b', // window
};
const OVEN = [
  '......kk........',
  '......kk........',
  '.....kKKk.......',
  '..KKKKKKKKKKK...',
  '.KKKKKKKKKKKKK..',
  '.KKwwwwwwwwKKK..',
  '.KKwKKKKKKwKK...',
  '.KKwwwwwwwwK....',
  '.KKKKKKKKKKK....',
  '.KKK.KKK.KKK....',
  '.KKKKKKKKKKK....',
  '..K........K....',
];
const FLAME_INK = { f: '#ff8c2e', F: '#ffb03a', y: '#ffe08a' };
const FLAME_A = [
  '...F....',
  '..FfF...',
  '..ffFy..',
  '.fFyyf..',
  '.fyyyf..',
  '..ffF...',
];
const FLAME_B = [
  '....F...',
  '...FfF..',
  '..yFff..',
  '..yyfF..',
  '.fyyyf..',
  '..ffF...',
];

const BLOCK_INK = { w: '#96683c', W: '#75502a', s: '#cfd6de', S: '#9aa4ae', h: '#5d3a1e' };
const BLOCK = [
  '..............',
  '.wwwwwwwwwwww.',
  '.wWWwwwwwwWWw.',
  '.wwwwwwwwwwww.',
  '.wWWwwwwwwWWw.',
  '.wwwwwwwwwwww.',
  '..wwwwwwwwww..',
];
const KNIFE = [
  '.ss.',
  '.sS.',
  '.sS.',
  '.hh.',
  '.hh.',
  '.hh.',
];

const CLEAVER_INK = { s: '#cfd6de', S: '#9aa4ae', h: '#75502a', e: '#e8ecf0' };
const CLEAVER = [
  '.....hh.......',
  '.....hh.......',
  '..ssssssssss..',
  '.sssssssssssS.',
  '.seeeeeeeeeS..',
  '.ssssssssssS..',
  '.sssssssssS...',
  '..ssssssSS....',
];

const CORN_INK = { c: '#f6c945', C: '#dfa91e', h: '#5d9c3a' };
const CORN = [
  '..cc..',
  '.cCcC.',
  '.CccC.',
  '.cCcC.',
  '.CccC.',
  '..cc..',
  '.h..h.',
  'h....h',
];

const PUMPKIN_INK = { p: '#e07b24', P: '#b85f16', s: '#5d8a2f' };
const PUMPKIN = [
  '....s....',
  '..ppppp..',
  '.pPpppPp.',
  '.ppppppp.',
  '..pPpPp..',
];
const HAY_INK = { h: '#e8c85a', H: '#c9a83e' };
const HAY = [
  '..hhhhhh..',
  '.hHHhhHHh.',
  '.hhhhhhhh.',
  '.hHhhhhHh.',
  '..hhhhhh..',
];

const HEART_INK = { h: '#e5484d', H: '#b02a30' };
const HEART = [
  '.hh...hh.',
  'hhhh.hhhh',
  'hhhhhhhhh',
  '.hhHhhHh.',
  '..hhhhh..',
  '...hhh...',
  '....h....',
];
const HEART_EMPTY_INK = { h: 'rgba(253, 246, 227, 0.45)' };
const HEART_EMPTY = [
  '.hh...hh.',
  'h..h.h..h',
  'h.......h',
  '.h.....h.',
  '..h...h..',
  '...h.h...',
  '....h....',
];

// Top view, facing up: a round body, a tail fan at the back, a head at the front.
const TURKEY_TOP_MAP = [
  '.....tTTt.....',
  '....tTttTt....',
  '...tTtTTtTt...',
  '....bbbbbb....',
  '...bBBBBBBb...',
  '..bBBBBBBBBb..',
  '..bBBdddBBBb..',
  '..bBBBBBBBBb..',
  '...bBBBBBBb...',
  '....bWWWWb....',
  '.....WEW......',
  '.....WW.......',
  '......Y.......',
];
const TURKEY_TOP_INK = {
  t: '#5d3a1e',
  T: '#a05a2c',
  b: '#8a5a33',
  B: '#a06a3a',
  d: '#6e4525',
  W: '#e8e2d4',
  E: '#241a10',
  Y: '#f0a832',
};
const TURKEY_TOP_GOLD_INK = {
  t: '#8a5f14',
  T: '#f6c945',
  b: '#dfa91e',
  B: '#ffd94d',
  d: '#b8860b',
  W: '#fff3c4',
  E: '#4a2f00',
  Y: '#ff8c2e',
};

// Top view farmer: a straw hat seen from above, shoulders, and arms at the sides.
const FARMER_TOP_MAP = [
  '....HHHHHH....',
  '..HHHHHHHHHH..',
  '..HHhhhhhhHH..',
  '...HHHHHHHH...',
  '..RRSSSSSSRR..',
  '.RRRSSSSSSRRR.',
  '.SSDDDDDDDDSS.',
  '...DDDDDDDD...',
  '...DGDGGDGD...',
  '...DDDDDDDD...',
  '....DD..DD....',
];
const FARMER_TOP_INK = {
  H: '#e3c766',
  h: '#c9a83e',
  S: '#e8b08a',
  R: '#c23b2e',
  D: '#33549e',
  G: '#ffd94d',
};

// A corn plant for the roundup's corn rows: crossed leaves over a little cob.
const CORN_PLANT_MAP = [
  'g....g....g',
  '.g..g.g..g.',
  '..g.gCg.g..',
  '...gCCCg...',
  'g..gCgC..g.',
  '.g..g.g.g..',
  '..g.....g..',
];
const CORN_PLANT_INK = { g: '#4e7d2a', C: '#f6c945' };

// An autumn tree from above: rings of leaf colour with a darker heart.
const TREE_TOP_MAP = [
  '.....aaaa......',
  '...aabbbbaa....',
  '..abbbbbbbba...',
  '..abbcCCCcbba..',
  '.abbccCCCccbba.',
  '.abbccCCCccbba.',
  '..abbcCCCcbba..',
  '..abbbbbbbba...',
  '...aabbbbaa....',
  '.....aaaa......',
];
const TREE_TOP_INK = { a: '#b85f16', b: '#e07b24', c: '#c9541e', C: '#e8912d' };

/** Every sprite the two renderers stamp, baked once at module load. */
export const SPRITES = {
  turkeyRunA: buildSprite([...TURKEY_BODY, ...TURKEY_LEGS_A], TURKEY_INK),
  turkeyRunB: buildSprite([...TURKEY_BODY, ...TURKEY_LEGS_B], TURKEY_INK),
  turkeyDuck: buildSprite(TURKEY_DUCK, TURKEY_INK),
  turkeyAir: buildSprite(TURKEY_AIR, TURKEY_INK),
  farmerRunA: buildSprite([...FARMER_BODY, ...FARMER_LEGS_A], FARMER_INK),
  farmerRunB: buildSprite([...FARMER_BODY, ...FARMER_LEGS_B], FARMER_INK),
  oven: buildSprite(OVEN, OVEN_INK),
  flameA: buildSprite(FLAME_A, FLAME_INK),
  flameB: buildSprite(FLAME_B, FLAME_INK),
  block: buildSprite(BLOCK, BLOCK_INK),
  knife: buildSprite(KNIFE, { s: '#cfd6de', S: '#9aa4ae', h: '#5d3a1e' }),
  cleaver: buildSprite(CLEAVER, CLEAVER_INK),
  corn: buildSprite(CORN, CORN_INK),
  pumpkin: buildSprite(PUMPKIN, PUMPKIN_INK),
  hay: buildSprite(HAY, HAY_INK),
  heart: buildSprite(HEART, HEART_INK),
  heartEmpty: buildSprite(HEART_EMPTY, HEART_EMPTY_INK),
  turkeyTop: buildSprite(TURKEY_TOP_MAP, TURKEY_TOP_INK),
  turkeyTopGold: buildSprite(TURKEY_TOP_MAP, TURKEY_TOP_GOLD_INK),
  farmerTop: buildSprite(FARMER_TOP_MAP, FARMER_TOP_INK),
  cornPlant: buildSprite(CORN_PLANT_MAP, CORN_PLANT_INK),
  treeTop: buildSprite(TREE_TOP_MAP, TREE_TOP_INK),
};
