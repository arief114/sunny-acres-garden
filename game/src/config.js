// Every tuning number, crop, season and colour in one place. The playfield is a fixed
// 1280x720 logical area; the renderer scales it to the window, so no rule below depends on
// the screen size. All art is drawn with canvas primitives — no image or audio files, no
// network request at any point.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** One in-game day lasts this long in real seconds while the player is playing. */
export const DAY_SECONDS = 50;

/** Days in each season; a year is four seasons, 28 days, then the final score screen. */
export const DAYS_PER_SEASON = 7;
export const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'];

/** The garden: 6 beds of 4 plots, 24 plots in all. */
export const GARDEN = {
  beds: 6,
  plotsPerBed: 4,
  x: 36,
  y: 96,
  bedWidth: 836,
  bedHeight: 78,
  bedGap: 8,
  plotGap: 8,
};

/** The well the watering can refills from, in garden coordinates. */
export const WELL = { x: 66, y: 636, radius: 34 };

export const GARDENER = {
  radius: 17,
  speed: 250,
  /** How close the gardener must be to a plot to work it with the keyboard. */
  reach: 78,
};

/** The watering can: one fill waters this many plots before the well is needed again. */
export const CAN = { capacity: 10, refillCost: 0 };

/** Coins the player starts with, and the coins a day's goal asks for. */
export const START_COINS = 40;
export const DAY_GOAL_COINS = 25;

/**
 * The crops. growthPerDay is how much growth a watered plot gains in one day
 * (dry plots gain half); a crop is mature at growth 3 and shows four visible stages
 * (seed, sprout, growing, mature). price is what one harvested crop sells for at a
 * market multiplier of 1.0 — the daily market moves that price up or down.
 */
export const CROPS = {
  tomato: {
    name: 'Tomato',
    seedPrice: 2,
    price: 6,
    growthPerDay: 1.0,
    leaf: '#3f9e4d',
    fruit: '#e0393e',
    seedColor: '#c94f4f',
  },
  carrot: {
    name: 'Carrot',
    seedPrice: 3,
    price: 9,
    growthPerDay: 0.7,
    leaf: '#57a83e',
    fruit: '#f08a1d',
    seedColor: '#e08a3c',
  },
  pumpkin: {
    name: 'Pumpkin',
    seedPrice: 5,
    price: 16,
    growthPerDay: 0.5,
    leaf: '#2f7d32',
    fruit: '#f5820b',
    seedColor: '#d97b16',
  },
  strawberry: {
    name: 'Strawberry',
    seedPrice: 2,
    price: 5,
    growthPerDay: 1.3,
    leaf: '#2e8b57',
    fruit: '#f43f5e',
    seedColor: '#e0526e',
  },
  corn: {
    name: 'Corn',
    seedPrice: 4,
    price: 14,
    growthPerDay: 0.6,
    leaf: '#4d9e2f',
    fruit: '#ffd94a',
    seedColor: '#d9b23c',
  },
  eggplant: {
    name: 'Eggplant',
    seedPrice: 6,
    price: 20,
    growthPerDay: 0.45,
    leaf: '#3a6b2f',
    fruit: '#7e3ff2',
    seedColor: '#8b5cf6',
  },
};
export const CROP_KEYS = ['tomato', 'carrot', 'pumpkin', 'strawberry', 'corn', 'eggplant'];

/** Compost: coins per plot, and the growth boost a fertilized plot gets. */
export const COMPOST_PRICE = 4;
export const FERTILIZER_GROWTH = 1.5;

/** The daily market: each crop's sell price is multiplied by one of these each day. */
export const MARKET_LEVELS = [0.8, 0.9, 1.0, 1.1, 1.2, 1.3];

/** Growth speed per season, and the sky tint each season paints. */
export const SEASON_INFO = {
  Spring: { growth: 1.0, skyTop: '#8ec9ee', skyBottom: '#e8f6d8', grass: '#79c25f' },
  Summer: { growth: 1.25, skyTop: '#5fb2ef', skyBottom: '#fdf3c0', grass: '#5fb84a' },
  Autumn: { growth: 0.9, skyTop: '#e8a56b', skyBottom: '#f7e3b0', grass: '#a8b04a' },
  Winter: { growth: 0.6, skyTop: '#a9c2d8', skyBottom: '#eef2f5', grass: '#8fae7a' },
};

/** Weather, rolled once per day from the seeded random: rain waters every plot for free. */
export const WEATHER = {
  sunny: { growth: 1.0, rain: false, label: 'Sunny' },
  cloudy: { growth: 0.9, rain: false, label: 'Cloudy' },
  rainy: { growth: 1.1, rain: true, label: 'Rainy' },
};

/** A weed appears on an empty plot with this chance each day (seeded). */
export const WEED_CHANCE_PER_DAY = 0.12;
/** A plot's moisture falls by this much each day; watering sets it back to 1. */
export const DRY_PER_DAY = 0.45;
/** A dry plot (moisture below this) grows at half speed. */
export const DRY_BELOW = 0.35;

export const PALETTE = {
  backdrop: '#1d2b1a',
  panel: '#fff8e6',
  panelEdge: '#c9a86a',
  ink: '#2c2118',
  muted: '#7a6a55',
  hud: '#23401f',
  hudEdge: '#4a7a3d',
  hudText: '#f4ffe8',
  accent: '#ffb52e',
  soilDry: '#b98a5a',
  soilWet: '#7a5230',
  soilEdge: '#8a6a42',
  bedEdge: '#6b4a2a',
  grassDark: '#4e9a3d',
  water: '#4fc3f7',
  wellStone: '#9aa0a6',
  wellWater: '#2f7fc2',
  weed: '#3e7d32',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'sunny-acres.best';
