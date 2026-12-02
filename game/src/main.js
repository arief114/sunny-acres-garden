// Boot and the one loop: input is read every frame, the garden advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the renderer paints what is
// there. The game moves between four screens: title, play, paused and game over, with a
// short day-summary overlay when a day ends cleanly.
//
// ?seed=N fixes the weather and weeds. ?shot=cover|planting|watering|harvest (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, CROP_KEYS, STEP, WELL } from './config.js';
import { createRandom } from './random.js';
import { createGarden } from './garden.js';
import { createGardener, TOOL_COMPOST, TOOL_HARVEST, TOOL_PLANT, TOOL_WATER } from './gardener.js';
import { ACTION_CONFIRM, ACTION_PAUSE, ACTION_SELL, createInput } from './input.js';
import { createAudio } from './audio.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE, seedRowAt } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
let garden = createGarden(createRandom(seed));
let gardener = createGardener();
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, garden, gardener);
  let painted = 0;
  function paint() {
    renderer.draw(garden, gardener, scene.screen, scene.best, null);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let overlay = null;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  /** A fresh year: a new garden, a new gardener, the opening screen behind. */
  function startGame() {
    garden = createGarden(createRandom(seed));
    gardener = createGardener();
    screen = SCREEN_PLAY;
    overlay = null;
    announce('Playing Sunny Acres. Day 1 of Spring.');
  }

  function endYear() {
    screen = SCREEN_OVER;
    const total = garden.state.coins + garden.harvestValue();
    if (total > best) {
      best = total;
      saveBest(best);
    }
    announce(`The year is over. Final score ${total} coins. Best ${best}.`);
  }

  /** Work the plot under the cursor (or the nearest one) with the tool in hand. */
  function useToolAt(plot) {
    const g = gardener.state;
    if (plot === null) return;
    if (g.tool === TOOL_PLANT) {
      if (garden.plant(plot, g.seed)) {
        audio.plant();
        renderer.spawnFloat(plot.cx, plot.y - 6, 'Planted!', '#2f7d32');
      } else {
        renderer.spawnFloat(plot.cx, plot.y - 6, 'No seed!', '#b3261e');
      }
    } else if (g.tool === TOOL_WATER) {
      if (g.water <= 0) {
        renderer.spawnFloat(plot.cx, plot.y - 6, 'Empty can — visit the well!', '#b3261e');
        return;
      }
      if (garden.water(plot)) {
        g.useWater();
        g.pour();
        audio.water();
      }
    } else if (g.tool === TOOL_HARVEST) {
      if (garden.harvest(plot)) {
        g.cheer();
        audio.harvest();
        renderer.spawnFloat(plot.cx, plot.y - 6, 'Harvest!', '#2f7d32');
      } else if (garden.pullWeed(plot)) {
        audio.weed();
        renderer.spawnFloat(plot.cx, plot.y - 6, 'Weed pulled!', '#2f7d32');
      }
    } else if (g.tool === TOOL_COMPOST) {
      if (garden.fertilize(plot)) {
        audio.compost();
        renderer.spawnFloat(plot.cx, plot.y - 6, 'Fertilized! +50%', '#b8860b');
      } else {
        renderer.spawnFloat(plot.cx, plot.y - 6, 'Needs a crop — or coins!', '#b3261e');
      }
    }
  }

  function handleClick(point) {
    audio.unlock();
    if (screen === SCREEN_TITLE || screen === SCREEN_OVER) {
      startGame();
      return;
    }
    if (overlay === 'summary') {
      overlay = null;
      announce('Playing.');
      return;
    }
    if (screen !== SCREEN_PLAY) return;
    // The well refills the can.
    if (Math.hypot(point.x - WELL.x, point.y - WELL.y) <= WELL.radius + 12) {
      if (gardener.refillAtWell()) {
        audio.water();
        renderer.spawnFloat(WELL.x, WELL.y - WELL.radius - 8, 'Can refilled!', '#2f7fc2');
      }
      return;
    }
    // A seed row picks that crop (buying one first when the basket is empty).
    const seedRow = seedRowAt(point.x, point.y);
    if (seedRow !== null) {
      if (garden.state.seeds[seedRow] <= 0) garden.buySeed(seedRow);
      gardener.state.tool = TOOL_PLANT;
      gardener.state.seed = seedRow;
      return;
    }
    const plot = garden.plotAt(point.x, point.y);
    useToolAt(plot);
  }

  function handleToolKey(code) {
    const g = gardener.state;
    if (code.startsWith('Digit') && Number(code.slice(-1)) >= 1 && Number(code.slice(-1)) <= 6) {
      const crop = CROP_KEYS[Number(code.slice(-1)) - 1];
      if (garden.state.seeds[crop] <= 0) garden.buySeed(crop);
      g.tool = TOOL_PLANT;
      g.seed = crop;
    } else if (code === 'Digit7') {
      g.tool = TOOL_WATER;
    } else if (code === 'Digit8') {
      g.tool = TOOL_HARVEST;
    } else if (code === 'Digit9') {
      g.tool = TOOL_COMPOST;
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    const toolKey = input.takeToolKey();
    const click = input.takeClick();
    if (toolKey !== null && screen === SCREEN_PLAY && overlay === null) handleToolKey(toolKey);
    if (click !== null) handleClick(click);
    if (actions & ACTION_SELL && screen === SCREEN_PLAY && overlay === null) {
      const earned = garden.sellHarvest();
      if (earned > 0) {
        audio.coin();
        renderer.spawnFloat(gardener.state.x, gardener.state.y - 40, `+$${earned}`, '#b8860b');
      }
    }
    if (actions & ACTION_CONFIRM && (screen === SCREEN_TITLE || screen === SCREEN_OVER)) startGame();
    else if (actions & ACTION_CONFIRM && overlay === 'summary') {
      overlay = null;
      announce('Playing.');
    } else if (actions & ACTION_PAUSE && screen === SCREEN_PLAY && overlay === null) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_PLAY;
      announce('Playing.');
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_PLAY && overlay === null) {
      // Space with a tool in hand works the nearest plot in reach.
      const plot = garden.nearestPlot(gardener.state.x, gardener.state.y, 78);
      useToolAt(plot);
    }
  }

  function step() {
    if (screen === SCREEN_TITLE) return;
    const direction = input.direction();
    gardener.move(direction.x, direction.y, STEP);
    gardener.step(STEP);
    renderer.update(STEP);
    const dayBefore = garden.state.day;
    garden.step(STEP);
    if (garden.state.over) {
      endYear();
      return;
    }
    if (garden.state.day !== dayBefore) {
      overlay = 'summary';
      audio.dayEnd();
      announce(`Day ${garden.state.day - 1} done.`);
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE || screen === SCREEN_PLAY) {
      while (accumulator >= STEP && (screen === SCREEN_TITLE || screen === SCREEN_PLAY)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(garden, gardener, screen, best, overlay);
  }

  // Leaving the tab pauses a running game rather than letting the day run unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_PLAY) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Sunny Acres. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
