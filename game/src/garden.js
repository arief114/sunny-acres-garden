// The garden itself: the plots, what grows in them, the day and season clock, and the
// player's seeds, harvest and coins. It knows nothing about the keyboard, the mouse or
// the screen — the gardener asks it to plant, water and harvest, and the loop steps it.

import {
  COMPOST_PRICE,
  CROPS,
  CROP_KEYS,
  DAY_GOAL_COINS,
  DAY_SECONDS,
  DAYS_PER_SEASON,
  DRY_BELOW,
  DRY_PER_DAY,
  FERTILIZER_GROWTH,
  GARDEN,
  MARKET_LEVELS,
  SEASONS,
  SEASON_INFO,
  START_COINS,
  WEATHER,
  WEED_CHANCE_PER_DAY,
} from './config.js';
import { pickRandom } from './random.js';

/** Visible growth stages: seed, sprout, growing, mature (growth 0..3). */
export const STAGE_COUNT = 4;
export const MATURE_GROWTH = 3;

/** A plot's rectangle, from its bed and column. */
function plotRect(bed, column) {
  const plotWidth = (GARDEN.bedWidth - (GARDEN.plotsPerBed - 1) * GARDEN.plotGap) / GARDEN.plotsPerBed;
  return {
    x: GARDEN.x + column * (plotWidth + GARDEN.plotGap),
    y: GARDEN.y + bed * (GARDEN.bedHeight + GARDEN.bedGap),
    width: plotWidth,
    height: GARDEN.bedHeight,
    cx: GARDEN.x + column * (plotWidth + GARDEN.plotGap) + plotWidth / 2,
    cy: GARDEN.y + bed * (GARDEN.bedHeight + GARDEN.bedGap) + GARDEN.bedHeight / 2,
  };
}

export function createGarden(random) {
  const plots = [];
  for (let bed = 0; bed < GARDEN.beds; bed += 1) {
    for (let column = 0; column < GARDEN.plotsPerBed; column += 1) {
      plots.push({ ...plotRect(bed, column), bed, column, crop: null, growth: 0, moisture: 0.6, weed: false, fertilized: false });
    }
  }

  const state = {
    day: 1,
    season: 0,
    seasonDay: 1,
    weather: 'sunny',
    dayTime: 0,
    coins: START_COINS,
    seeds: { tomato: 6, carrot: 4, pumpkin: 2, strawberry: 6, corn: 4, eggplant: 2 },
    harvest: { tomato: 0, carrot: 0, pumpkin: 0, strawberry: 0, corn: 0, eggplant: 0 },
    /** Today's market: each crop's sell-price multiplier, rolled from the seeded random. */
    market: {},
    earnedToday: 0,
    harvestedToday: 0,
    totalEarned: 0,
    totalHarvested: 0,
    plantedToday: 0,
    wateredToday: 0,
    goalReached: false,
    over: false,
    daySummary: null,
    plots,
  };

  /** Roll the weather for a new day from the seeded random. */
  function rollWeather() {
    const roll = random();
    state.weather = roll < 0.55 ? 'sunny' : roll < 0.85 ? 'cloudy' : 'rainy';
    if (state.weather === 'rainy') {
      for (const plot of plots) plot.moisture = 1;
    }
  }

  /** Roll today's market: one multiplier per crop, from the seeded random. */
  function rollMarket() {
    for (const key of CROP_KEYS) {
      state.market[key] = MARKET_LEVELS[Math.floor(random() * MARKET_LEVELS.length)];
    }
  }

  /** What one harvested crop sells for today, at today's market multiplier. */
  function sellPrice(crop) {
    return Math.round(CROPS[crop].price * (state.market[crop] ?? 1));
  }

  /** The day's hottest and coldest crop, for the market ticker. */
  function marketMovers() {
    let hot = CROP_KEYS[0];
    let cold = CROP_KEYS[0];
    for (const key of CROP_KEYS) {
      if ((state.market[key] ?? 1) > (state.market[hot] ?? 1)) hot = key;
      if ((state.market[key] ?? 1) < (state.market[cold] ?? 1)) cold = key;
    }
    return { hot, cold };
  }

  function seasonName() {
    return SEASONS[state.season];
  }

  function dayOfYear() {
    return state.season * DAYS_PER_SEASON + state.seasonDay;
  }

  function plotAt(x, y) {
    for (const plot of plots) {
      if (x >= plot.x && x <= plot.x + plot.width && y >= plot.y && y <= plot.y + plot.height) return plot;
    }
    return null;
  }

  function nearestPlot(x, y, maxDistance) {
    let best = null;
    let bestDistance = maxDistance;
    for (const plot of plots) {
      const distance = Math.hypot(plot.cx - x, plot.cy - y);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = plot;
      }
    }
    return best;
  }

  /** Plant one seed of `crop` in `plot`. False when the plot is taken or the seed is gone. */
  function plant(plot, crop) {
    if (plot === null || plot.crop !== null || plot.weed || state.seeds[crop] <= 0) return false;
    if (state.coins < CROPS[crop].seedPrice) return false;
    state.coins -= CROPS[crop].seedPrice;
    state.seeds[crop] -= 1;
    plot.crop = crop;
    plot.growth = 0;
    plot.moisture = Math.max(plot.moisture, 0.5);
    state.plantedToday += 1;
    return true;
  }

  /** Water `plot`: its soil is wet again. False when there is nothing to water. */
  function water(plot) {
    if (plot === null || (plot.crop === null && !plot.weed)) return false;
    if (plot.moisture >= 0.99) return false;
    plot.moisture = 1;
    state.wateredToday += 1;
    return true;
  }

  /** Harvest a mature crop into the basket. False when the plot is not ready. */
  function harvest(plot) {
    if (plot === null || plot.crop === null || plot.growth < MATURE_GROWTH) return false;
    state.harvest[plot.crop] += 1;
    state.harvestedToday += 1;
    state.totalHarvested += 1;
    plot.crop = null;
    plot.growth = 0;
    plot.moisture = 0.5;
    plot.fertilized = false;
    return true;
  }

  /** Spread compost on a planted plot: +50% growth until harvest. False when the plot is bare, already fertilized, or the player cannot afford it. */
  function fertilize(plot) {
    if (plot === null || plot.crop === null || plot.fertilized) return false;
    if (state.coins < COMPOST_PRICE) return false;
    state.coins -= COMPOST_PRICE;
    plot.fertilized = true;
    return true;
  }

  /** Pull a weed off an empty plot. False when there is no weed. */
  function pullWeed(plot) {
    if (plot === null || !plot.weed) return false;
    plot.weed = false;
    return true;
  }

  /** Sell everything in the harvest basket for coins, at today's market prices. Returns the coins earned. */
  function sellHarvest() {
    let earned = 0;
    for (const key of CROP_KEYS) {
      earned += state.harvest[key] * sellPrice(key);
      state.harvest[key] = 0;
    }
    state.coins += earned;
    state.earnedToday += earned;
    state.totalEarned += earned;
    if (state.earnedToday >= DAY_GOAL_COINS) state.goalReached = true;
    return earned;
  }

  /** Buy one seed of `crop` from the market. False when the player cannot afford it. */
  function buySeed(crop) {
    if (state.coins < CROPS[crop].seedPrice) return false;
    state.coins -= CROPS[crop].seedPrice;
    state.seeds[crop] += 1;
    return true;
  }

  /** How much one harvested crop of each kind is worth today, for the inventory panel. */
  function harvestValue() {
    let value = 0;
    for (const key of CROP_KEYS) value += state.harvest[key] * sellPrice(key);
    return value;
  }

  /** The growth stage (0..3) a plot shows, from its growth. */
  function stageOf(plot) {
    if (plot.crop === null) return -1;
    return Math.min(STAGE_COUNT - 1, Math.floor(plot.growth));
  }

  /** End the day: crops grow, soil dries, weeds may sprout, the season may turn. */
  function advanceDay() {
    const seasonGrowth = SEASON_INFO[seasonName()].growth;
    const weatherGrowth = WEATHER[state.weather].growth;
    let grown = 0;
    for (const plot of plots) {
      if (plot.crop !== null) {
        const wet = plot.moisture >= DRY_BELOW ? 1 : 0.5;
        const fed = plot.fertilized ? FERTILIZER_GROWTH : 1;
        const before = plot.growth;
        plot.growth = Math.min(MATURE_GROWTH, plot.growth + CROPS[plot.crop].growthPerDay * seasonGrowth * weatherGrowth * wet * fed);
        if (plot.growth > before) grown += 1;
      }
      plot.moisture = Math.max(0, plot.moisture - DRY_PER_DAY);
      if (plot.crop === null && !plot.weed && random() < WEED_CHANCE_PER_DAY) plot.weed = true;
    }
    state.daySummary = { earned: state.earnedToday, harvested: state.harvestedToday, planted: state.plantedToday, watered: state.wateredToday, grown };
    state.earnedToday = 0;
    state.harvestedToday = 0;
    state.plantedToday = 0;
    state.wateredToday = 0;
    state.goalReached = false;
    state.day += 1;
    state.dayTime = 0;
    if (state.day > SEASONS.length * DAYS_PER_SEASON) {
      state.over = true;
      return;
    }
    state.seasonDay += 1;
    if (state.seasonDay > DAYS_PER_SEASON) {
      state.seasonDay = 1;
      state.season = (state.season + 1) % SEASONS.length;
    }
    rollWeather();
    rollMarket();
  }

  /** Advance the day clock; a full day ends and the next one begins. */
  function step(dt) {
    if (state.over) return;
    state.dayTime += dt;
    if (state.dayTime >= DAY_SECONDS) advanceDay();
  }

  rollWeather();
  rollMarket();
  return {
    state,
    seasonName,
    dayOfYear,
    plotAt,
    nearestPlot,
    plant,
    water,
    harvest,
    fertilize,
    pullWeed,
    sellHarvest,
    sellPrice,
    marketMovers,
    buySeed,
    harvestValue,
    stageOf,
    advanceDay,
    step,
  };
}
