// The screenshot scenes behind ?shot=cover|planting|watering|harvest. Each one plays the
// real rules forward from a fresh garden for a fixed number of days, steered by a simple
// policy (plant in rotation, water what is dry, harvest what is ripe, pull the weeds), so
// the frame is what a real game looks like and the same seed always gives the same frame.
// Every scene keeps all four required elements on screen: beds at several growth stages,
// the watering can in the gardener's hand, the seed and harvest inventory, and the
// season calendar.

import { CAN, CROP_KEYS, DAY_SECONDS } from './config.js';
import { SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Plant the next crop in rotation on every empty, weed-free plot, buying seed as needed. */
function plantRotation(garden, gardener) {
  const plots = garden.state.plots;
  let index = 0;
  for (const plot of plots) {
    if (plot.crop === null && !plot.weed) {
      const crop = CROP_KEYS[index % CROP_KEYS.length];
      if (garden.state.seeds[crop] <= 0) garden.buySeed(crop);
      garden.plant(plot, crop);
      index += 1;
    }
  }
}

/** Water every planted plot that is dry, refilling at the well as needed. */
function waterDryPlots(garden, gardener) {
  for (const plot of garden.state.plots) {
    if (plot.crop === null) continue;
    if (plot.moisture < 0.99) {
      if (gardener.state.water <= 0) gardener.state.water = CAN.capacity;
      if (gardener.useWater()) garden.water(plot);
    }
  }
}

/** Harvest every ripe plot and pull every weed. */
function harvestAndWeed(garden) {
  for (const plot of garden.state.plots) {
    if (plot.weed) garden.pullWeed(plot);
    else if (plot.crop !== null) garden.harvest(plot);
  }
}

/** Spread compost on two planted plots so the gold sparkles show in the scene. */
function fertilizeSome(garden) {
  for (const index of [3, 14]) {
    const plot = garden.state.plots[index];
    if (plot.crop !== null) garden.fertilize(plot);
  }
}

/** Play `days` whole days with the policy: sell, plant, water, end the day, repeat. */
function playDays(garden, gardener, days, plantEachDay) {
  for (let day = 0; day < days; day += 1) {
    garden.sellHarvest();
    if (plantEachDay) plantRotation(garden, gardener);
    waterDryPlots(garden, gardener);
    fertilizeSome(garden);
    harvestAndWeed(garden);
    garden.advanceDay();
    if (garden.state.over) break;
  }
}

/** Put the gardener beside a plot, holding the can, mid-pour when asked. */
function poseGardener(gardener, plot, water, pouring) {
  gardener.state.x = plot.cx + 40;
  gardener.state.y = plot.cy + 52;
  gardener.state.facing = -1;
  gardener.state.tool = 'water';
  gardener.state.water = water;
  gardener.state.pouring = pouring ? 0.45 : 0;
}

/** Staging only: a well-stocked gardener so the scene shows a full, busy garden. */
function stockUp(garden) {
  garden.state.coins = 200;
  garden.state.seeds = { tomato: 8, carrot: 6, pumpkin: 4, strawberry: 8, corn: 4, eggplant: 2 };
}

/**
 * Set the garden and gardener to the named scene and return the screen to draw and the
 * best score to show. Any unknown name stages the title scene.
 */
export function stageShot(name, garden, gardener) {
  const plots = garden.state.plots;
  if (name === 'planting') {
    // Spring, day 1: the first wave has sprouted and a fresh wave is going in, so
    // seeds and sprouts sit side by side.
    stockUp(garden);
    playDays(garden, gardener, 1, true);
    stockUp(garden);
    plantRotation(garden, gardener);
    garden.state.dayTime = DAY_SECONDS * 0.35;
    const plot = plots[1];
    poseGardener(gardener, plot, CAN.capacity, false);
    gardener.state.tool = 'plant';
    gardener.state.seed = 'tomato';
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'watering') {
    // Spring, day 4: young crops, the gardener mid-pour with a half-empty can.
    stockUp(garden);
    playDays(garden, gardener, 3, true);
    waterDryPlots(garden, gardener);
    garden.state.dayTime = DAY_SECONDS * 0.55;
    const plot = plots[9];
    poseGardener(gardener, plot, 5, true);
    return { screen: SCREEN_PLAY, best: 40 };
  }
  if (name === 'harvest') {
    // Autumn: ripe pumpkins and tomatoes, a full basket, the gardener celebrating.
    stockUp(garden);
    playDays(garden, gardener, 15, true);
    waterDryPlots(garden, gardener);
    garden.state.dayTime = DAY_SECONDS * 0.7;
    const plot = plots[13];
    poseGardener(gardener, plot, CAN.capacity, false);
    gardener.state.tool = 'harvest';
    gardener.state.cheering = 0.6;
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'cover') {
    // Summer, mid-year: the richest garden — crops at every stage, the gardener
    // watering a mature row, the basket already holding a harvest.
    stockUp(garden);
    playDays(garden, gardener, 9, true);
    // Plant a fresh wave so seedlings sit beside ripe crops.
    plantRotation(garden, gardener);
    waterDryPlots(garden, gardener);
    garden.state.dayTime = DAY_SECONDS * 0.6;
    const plot = plots[10];
    poseGardener(gardener, plot, 7, true);
    return { screen: SCREEN_PLAY, best: 120 };
  }
  // Title scene: a quiet morning garden behind the title panel.
  playDays(garden, gardener, 2, true);
  garden.state.dayTime = DAY_SECONDS * 0.25;
  poseGardener(gardener, plots[5], CAN.capacity, false);
  return { screen: SCREEN_TITLE, best: 0 };
}
