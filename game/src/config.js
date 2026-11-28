// Every tuning number and colour for Gobble Run, in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. Distances along the ground are world pixels unless a name says metres:
// PX_PER_METER of them make one metre of the escape.

export const FIELD = { width: 1280, height: 720, groundY: 636 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** World pixels per metre of farmyard, and the metres between the turkey and freedom. */
export const PX_PER_METER = 10;
export const ESCAPE_METERS = 1200;

/** The turkey: where it runs on screen, how big it stands and crouches, and how it jumps. */
export const TURKEY = {
  x: 300,
  width: 66,
  height: 80,
  duckWidth: 88,
  duckHeight: 46,
  gravity: 2600,
  jumpVelocity: 1010,
  fastFall: 3600,
  coyote: 0.08,
  jumpBuffer: 0.12,
  invulnerable: 1.4,
};

/** The farmer: how big the hand of Thanksgiving is when it reaches the left edge. */
export const FARMER = { width: 92, height: 122 };

/** Hearts the turkey starts with, and how the run itself is tuned. */
export const HEARTS = 3;
export const RUN = {
  startSpeed: 345,
  maxSpeed: 665,
  hitSlow: 0.55,
  hitSlowTime: 0.5,
  hitMeter: 0.3,
  meterFillStart: 0.0045,
  meterFillEnd: 0.016,
  meterDrain: 0.05,
  drainDelay: 1.2,
};

/** The three ways the farmyard tries to stop dinner, as boxes in height-above-ground terms. */
export const OBSTACLE = {
  oven: { w: 64, y0: 0, y1: 92 },
  block: { w: 58, y0: 0, y1: 52 },
  cleaver: { w: 54, y0: 64, y1: 140 },
};

/** Corn: what a cob is worth and how a row of them is laid out. */
export const CORN = { radius: 13, points: 15, spacing: 46 };

/** How many obstacles and cobs can exist at once; the pools are allocated once, at boot. */
export const POOL = { obstacles: 24, pickups: 40 };

/**
 * Farm Roundup, the top-down hunt: one minute of sunset, a dozen turkeys to bring home.
 * The farm fills the same 1280x720 field; bounds are the fence line the farmer and the
 * turkeys are kept inside, and every distance is a plain pixel of that field.
 */
export const HUNT = {
  duration: 60,
  goal: 12,
  bounds: { x: 56, y: 56, w: 1168, h: 608 },
  farmer: { radius: 19, speed: 238, startX: 640, startY: 452 },
  dash: { mult: 2.05, time: 0.3, cooldown: 3.2 },
  net: { windup: 0.35, cooldown: 0.5, reach: 76, radius: 58, showTime: 0.28 },
  combo: { window: 4, max: 5, base: 100 },
  bait: { charges: 3, refill: 7, time: 5.5, lureRadius: 300 },
  turkey: { field: 8, radius: 15, wanderSpeed: 52, fleeSpeed: 150, baitSpeed: 98, fleeRadius: 138 },
  golden: { firstAt: 14, every: 19, duration: 7, mult: 3 },
};

export const PALETTE = {
  backdrop: '#191410',
  skyTop: '#79b5e0',
  skyMid: '#a8d0ee',
  skyLow: '#f6d9a0',
  sun: '#ffd94d',
  cloud: '#ffffff',
  hillsFar: '#8fae6b',
  hillsNear: '#6d9450',
  barn: '#b03a2e',
  barnDark: '#8e2b21',
  barnTrim: '#f3e9d2',
  silo: '#c8ccd2',
  fence: '#8a6a42',
  fenceDark: '#6f5433',
  grass: '#77a83e',
  grassDark: '#5d8a2f',
  dirt: '#9a6b40',
  dirtDark: '#7d552f',
  pumpkin: '#e07b24',
  pumpkinDark: '#b85f16',
  hay: '#e8c85a',
  turkeyBody: '#8a5a33',
  turkeyDark: '#6e4525',
  tail: ['#7a4a26', '#a05a2c', '#c97b3f', '#8a5a33', '#5d3a1e'],
  wing: '#75502c',
  head: '#e8e2d4',
  beak: '#f0a832',
  wattle: '#d8402e',
  leg: '#e8912d',
  farmerSkin: '#e8b08a',
  farmerShirt: '#c23b2e',
  farmerDenim: '#33549e',
  farmerHat: '#e3c766',
  ovenBody: '#4a4f57',
  ovenDark: '#33373d',
  fire: '#ff8c2e',
  steel: '#cfd6de',
  steelDark: '#9aa4ae',
  wood: '#96683c',
  woodDark: '#75502a',
  corn: '#f6c945',
  cornDark: '#dfa91e',
  husk: '#5d9c3a',
  panel: '#221a12',
  panelEdge: '#f0c35c',
  text: '#fdf6e3',
  muted: '#cbb894',
  heart: '#e5484d',
  meterBack: '#3a2c1c',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-run.best';
