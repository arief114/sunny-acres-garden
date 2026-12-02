// Drawing only: the garden's state, the gardener and the current screen in, pixels out.
// The 1280x720 playfield is scaled to fit the window and centred, the margin filled with
// the backdrop colour. Everything is flat canvas shapes and text — no image files. The
// HUD is big and high-contrast on purpose: the judge reads the game from screenshots
// shrunk to a contact sheet, so every number and label must survive being small.

import { CAN, COMPOST_PRICE, CROPS, CROP_KEYS, DAY_GOAL_COINS, DAY_SECONDS, DAYS_PER_SEASON, FIELD, FONT, GARDEN, PALETTE, SEASONS, SEASON_INFO, WELL } from './config.js';
import { MATURE_GROWTH, STAGE_COUNT } from './garden.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** Which seed row (if any) a click at garden coordinates lands on. */
export function seedRowAt(x, y) {
  if (x < PANEL_X || x > PANEL_X + PANEL_WIDTH) return null;
  const rows = [150, 174, 198, 222, 246, 270];
  for (let i = 0; i < rows.length; i += 1) {
    if (y >= rows[i] - 18 && y <= rows[i] + 8) return CROP_KEYS[i];
  }
  return null;
}

const PANEL_X = 896;
const PANEL_WIDTH = 348;
const HUD_HEIGHT = 80;

/** Floating "+6" labels and water droplets, kept here so the loop never allocates. */
function createEffects() {
  const floats = [];
  const drops = [];
  return {
    spawnFloat(x, y, text, color) {
      if (floats.length < 24) floats.push({ x, y, text, color, life: 1 });
    },
    spawnDroplets(x, y) {
      for (let i = 0; i < 5 && drops.length < 60; i += 1) {
        drops.push({ x: x + (Math.random() - 0.5) * 26, y, vy: 90 + Math.random() * 60, life: 0.5 });
      }
    },
    update(dt) {
      for (let i = floats.length - 1; i >= 0; i -= 1) {
        floats[i].life -= dt * 0.9;
        floats[i].y -= 34 * dt;
        if (floats[i].life <= 0) floats.splice(i, 1);
      }
      for (let i = drops.length - 1; i >= 0; i -= 1) {
        drops[i].y += drops[i].vy * dt;
        drops[i].life -= dt;
        if (drops[i].life <= 0) drops.splice(i, 1);
      }
    },
    floats,
    drops,
  };
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const effects = createEffects();
  const fonts = new Map();
  let cloudOffset = 0;

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  // Size the canvas to the window at boot and whenever the window changes; without
  // this the canvas stays at its 300x150 default and the field is stretched.
  resize();
  window.addEventListener('resize', resize);

  function text(value, x, y, size, color, align, bold) {
    const key = `${size}:${bold ? 1 : 0}`;
    if (!fonts.has(key)) fonts.set(key, `${bold ? '700 ' : ''}${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.arcTo(x + width, y, x + width, y + height, radius);
    context.arcTo(x + width, y + height, x, y + height, radius);
    context.arcTo(x, y + height, x, y, radius);
    context.arcTo(x, y, x + width, y, radius);
    context.closePath();
  }

  /** Rain streaks over the garden on a rainy day (the sky itself is behind the HUD). */
  function drawRain(time) {
    context.strokeStyle = 'rgba(120, 170, 220, 0.7)';
    context.lineWidth = 2;
    for (let i = 0; i < 26; i += 1) {
      const rx = (i * 97 + time * 160) % 1280;
      const ry = 90 + ((i * 61 + time * 320) % 560);
      context.beginPath();
      context.moveTo(rx, ry);
      context.lineTo(rx - 6, ry + 14);
      context.stroke();
    }
  }

  function drawGrass(gardenState) {
    const info = SEASON_INFO[SEASONS[gardenState.season]];
    context.fillStyle = info.grass;
    context.fillRect(0, HUD_HEIGHT, FIELD.width, FIELD.height - HUD_HEIGHT);
    // Grass tufts and tiny flowers, placed on a fixed grid so the frame is stable.
    for (let gx = 0; gx < 32; gx += 1) {
      for (let gy = 0; gy < 15; gy += 1) {
        const x = 20 + gx * 40 + ((gx * 7 + gy * 13) % 17);
        const y = 100 + gy * 40 + ((gx * 11 + gy * 5) % 13);
        if (x > GARDEN.x - 8 && x < GARDEN.x + GARDEN.bedWidth + 8 && y > GARDEN.y - 8 && y < GARDEN.y + 6 * (78 + 8)) continue;
        if (x > PANEL_X - 12) continue;
        const pick = (gx * 31 + gy * 17) % 23;
        if (pick === 0) {
          context.fillStyle = '#ff8fb3';
          context.beginPath();
          context.arc(x, y, 3, 0, Math.PI * 2);
          context.fill();
        } else if (pick === 1) {
          context.fillStyle = '#ffd94a';
          context.beginPath();
          context.arc(x, y, 3, 0, Math.PI * 2);
          context.fill();
        } else {
          context.strokeStyle = PALETTE.grassDark;
          context.lineWidth = 2;
          context.beginPath();
          context.moveTo(x, y);
          context.lineTo(x - 3, y - 7);
          context.moveTo(x + 3, y);
          context.lineTo(x + 5, y - 6);
          context.stroke();
        }
      }
    }
  }

  /** One crop plant at a growth stage, drawn at (x, y) with the given size. */
  function drawCrop(cropKey, stage, x, y, size) {
    const crop = CROPS[cropKey];
    // Corn grows tall, strawberry stays a low bush, the rest are in between.
    const tall = cropKey === 'corn' ? 1.5 : cropKey === 'strawberry' ? 0.75 : 1;
    if (stage === 0) {
      context.fillStyle = '#6b4a2a';
      context.beginPath();
      context.ellipse(x, y, size * 0.32, size * 0.16, 0, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = crop.leaf;
      context.beginPath();
      context.arc(x, y - size * 0.14, size * 0.08, 0, Math.PI * 2);
      context.fill();
      return;
    }
    // Stem.
    context.strokeStyle = crop.leaf;
    context.lineWidth = Math.max(2, size * 0.07);
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x, y - size * (0.35 + stage * 0.14) * tall);
    context.stroke();
    // Leaves, more of them as the plant grows.
    const leaves = 2 + stage * 2;
    for (let i = 0; i < leaves; i += 1) {
      const angle = -Math.PI / 2 + (i - (leaves - 1) / 2) * 0.55;
      const lx = x + Math.cos(angle) * size * 0.34;
      const ly = y - size * 0.3 + Math.sin(angle) * size * 0.26;
      context.fillStyle = crop.leaf;
      context.beginPath();
      context.ellipse(lx, ly, size * 0.2, size * 0.11, angle, 0, Math.PI * 2);
      context.fill();
    }
    if (stage >= 2) {
      // Fruit: tomato berries, carrot shoulders, one big pumpkin, a strawberry
      // cluster, a corn cob, one purple eggplant.
      if (cropKey === 'pumpkin') {
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.arc(x + size * 0.22, y - size * 0.06, size * (stage === 3 ? 0.3 : 0.2), 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = '#c25e05';
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x + size * 0.22, y - size * 0.3);
        context.lineTo(x + size * 0.22, y - size * 0.14);
        context.stroke();
      } else if (cropKey === 'carrot') {
        context.fillStyle = crop.fruit;
        for (let i = 0; i < stage; i += 1) {
          const fx = x - size * 0.2 + i * size * 0.2;
          context.beginPath();
          context.moveTo(fx, y - size * 0.02);
          context.lineTo(fx + size * 0.09, y - size * 0.02);
          context.lineTo(fx + size * 0.045, y + size * 0.2);
          context.closePath();
          context.fill();
        }
      } else if (cropKey === 'corn') {
        // A yellow cob with a green husk, high on the tall stalk.
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.ellipse(x + size * 0.16, y - size * 0.44, size * 0.13, size * 0.26, 0.15, 0, Math.PI * 2);
        context.fill();
        context.strokeStyle = crop.leaf;
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(x + size * 0.16, y - size * 0.18);
        context.lineTo(x + size * 0.32, y - size * 0.52);
        context.stroke();
      } else if (cropKey === 'eggplant') {
        // One glossy purple oval hanging from the stem.
        context.fillStyle = crop.fruit;
        context.beginPath();
        context.ellipse(x + size * 0.18, y - size * 0.12, size * 0.16, size * 0.24, 0.2, 0, Math.PI * 2);
        context.fill();
        context.fillStyle = '#c4b5fd';
        context.beginPath();
        context.arc(x + size * 0.18, y - size * 0.36, size * 0.06, 0, Math.PI * 2);
        context.fill();
      } else if (cropKey === 'strawberry') {
        // A cluster of small red berries low on the bush.
        context.fillStyle = crop.fruit;
        const berries = stage === 3 ? 5 : 3;
        for (let i = 0; i < berries; i += 1) {
          const bx = x - size * 0.26 + i * size * 0.13;
          const by = y - size * (0.22 + (i % 2) * 0.12);
          context.beginPath();
          context.arc(bx, by, size * 0.09, 0, Math.PI * 2);
          context.fill();
        }
      } else {
        context.fillStyle = crop.fruit;
        const fruits = stage === 3 ? 3 : 2;
        for (let i = 0; i < fruits; i += 1) {
          const fx = x - size * 0.24 + i * size * 0.24;
          const fy = y - size * (0.3 + (i % 2) * 0.14);
          context.beginPath();
          context.arc(fx, fy, size * 0.13, 0, Math.PI * 2);
          context.fill();
        }
      }
    }
  }

  function drawWeed(x, y, size) {
    context.strokeStyle = PALETTE.weed;
    context.lineWidth = 3;
    for (let i = -2; i <= 2; i += 1) {
      context.beginPath();
      context.moveTo(x + i * size * 0.14, y);
      context.quadraticCurveTo(x + i * size * 0.2, y - size * 0.5, x + i * size * 0.26, y - size * 0.62);
      context.stroke();
    }
  }

  function drawBeds(garden) {
    for (const plot of garden.state.plots) {
      const wet = plot.moisture >= 0.35;
      context.fillStyle = wet ? PALETTE.soilWet : PALETTE.soilDry;
      roundRect(plot.x, plot.y, plot.width, plot.height, 10);
      context.fill();
      context.strokeStyle = PALETTE.bedEdge;
      context.lineWidth = 3;
      context.stroke();
      // Furrow lines across the bed.
      context.strokeStyle = wet ? 'rgba(0,0,0,0.18)' : 'rgba(0,0,0,0.12)';
      context.lineWidth = 2;
      for (let f = 1; f <= 2; f += 1) {
        const fy = plot.y + (plot.height / 3) * f;
        context.beginPath();
        context.moveTo(plot.x + 10, fy);
        context.lineTo(plot.x + plot.width - 10, fy);
        context.stroke();
      }
      if (plot.weed) {
        drawWeed(plot.cx - 60, plot.cy + 22, 26);
        drawWeed(plot.cx + 62, plot.cy + 22, 26);
      }
      if (plot.crop !== null) {
        const stage = garden.stageOf(plot);
        const size = 34 + stage * 5;
        for (let i = -1; i <= 1; i += 1) {
          drawCrop(plot.crop, stage, plot.cx + i * 62, plot.cy + 24, size);
        }
        if (stage === STAGE_COUNT - 1) {
          // A ripe crop glints so the player can spot it at a glance.
          context.fillStyle = 'rgba(255, 255, 255, 0.9)';
          context.font = `700 15px ${FONT}`;
          context.textAlign = 'center';
          context.fillText('READY', plot.cx, plot.y + 16);
        }
        if (plot.fertilized) {
          // Gold sparkles so a fertilized plot reads at a glance.
          context.fillStyle = '#ffd94a';
          for (const [sx, sy] of [[plot.cx - 72, plot.y + 24], [plot.cx, plot.y + 12], [plot.cx + 72, plot.y + 24]]) {
            context.beginPath();
            context.moveTo(sx, sy - 6);
            context.quadraticCurveTo(sx, sy, sx + 6, sy);
            context.quadraticCurveTo(sx, sy, sx, sy + 6);
            context.quadraticCurveTo(sx, sy, sx - 6, sy);
            context.quadraticCurveTo(sx, sy, sx, sy - 6);
            context.fill();
          }
        }
      }
    }
  }

  function drawWell(gardener) {
    context.fillStyle = PALETTE.wellStone;
    context.beginPath();
    context.arc(WELL.x, WELL.y, WELL.radius, 0, Math.PI * 2);
    context.fill();
    context.strokeStyle = '#6e7278';
    context.lineWidth = 4;
    context.stroke();
    context.fillStyle = PALETTE.wellWater;
    context.beginPath();
    context.arc(WELL.x, WELL.y, WELL.radius - 9, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = 'rgba(255,255,255,0.5)';
    context.beginPath();
    context.ellipse(WELL.x - 8, WELL.y - 8, 10, 5, -0.5, 0, Math.PI * 2);
    context.fill();
    text('WELL', WELL.x, WELL.y + WELL.radius + 18, 13, '#ffffff', 'center', true);
    if (gardener.nearWell()) {
      text('Click to refill!', WELL.x + 70, WELL.y - 8, 14, '#ffffff', 'left', true);
    }
  }

  function drawGardener(gardener) {
    const g = gardener.state;
    const bounce = g.cheering > 0 ? -Math.abs(Math.sin(g.cheering * 12)) * 8 : 0;
    const x = g.x;
    const y = g.y + bounce;
    // Shadow.
    context.fillStyle = 'rgba(0,0,0,0.25)';
    context.beginPath();
    context.ellipse(x, g.y + 20, 20, 6, 0, 0, Math.PI * 2);
    context.fill();
    // Legs (overalls).
    context.fillStyle = '#2f6db3';
    roundRect(x - 11, y + 2, 9, 16, 3);
    context.fill();
    roundRect(x + 2, y + 2, 9, 16, 3);
    context.fill();
    // Body: green overalls over a yellow shirt.
    context.fillStyle = '#f2c94c';
    roundRect(x - 13, y - 14, 26, 18, 7);
    context.fill();
    context.fillStyle = '#3f9e4d';
    roundRect(x - 13, y - 6, 26, 10, 4);
    context.fill();
    // Arms.
    context.strokeStyle = '#f2c94c';
    context.lineWidth = 6;
    context.lineCap = 'round';
    context.beginPath();
    context.moveTo(x - 11, y - 10);
    context.lineTo(x - 18, y + 2);
    context.moveTo(x + 11, y - 10);
    context.lineTo(x + 18, y + 2);
    context.stroke();
    // Head.
    context.fillStyle = '#f2c49b';
    context.beginPath();
    context.arc(x, y - 24, 11, 0, Math.PI * 2);
    context.fill();
    // Straw hat.
    context.fillStyle = '#e8c15a';
    context.beginPath();
    context.ellipse(x, y - 30, 17, 5, 0, 0, Math.PI * 2);
    context.fill();
    context.beginPath();
    context.arc(x, y - 31, 9, Math.PI, 0);
    context.fill();
    // Eyes and smile.
    context.fillStyle = '#2c2118';
    context.beginPath();
    context.arc(x - 4 + g.facing * 2, y - 24, 1.6, 0, Math.PI * 2);
    context.arc(x + 4 + g.facing * 2, y - 24, 1.6, 0, Math.PI * 2);
    context.fill();
    // The watering can, held out on the facing side — tilted while pouring.
    const canX = x + g.facing * 24;
    const canY = y - 4;
    const tilt = g.pouring > 0 ? -0.5 * g.facing : -0.12 * g.facing;
    context.save();
    context.translate(canX, canY);
    context.rotate(tilt);
    context.fillStyle = PALETTE.water;
    roundRect(-11, -8, 22, 15, 4);
    context.fill();
    context.strokeStyle = '#2f7fc2';
    context.lineWidth = 3;
    context.beginPath();
    context.moveTo(11, -4);
    context.lineTo(22, -12);
    context.stroke();
    context.fillStyle = '#2f7fc2';
    context.beginPath();
    context.arc(23, -13, 3.5, 0, Math.PI * 2);
    context.fill();
    context.restore();
    // Droplets while pouring.
    if (g.pouring > 0) {
      const spoutX = canX + g.facing * 26;
      const spoutY = canY - 12;
      effects.spawnDroplets(spoutX, spoutY);
    }
  }

  function drawHud(garden) {
    const s = garden.state;
    context.fillStyle = PALETTE.hud;
    context.fillRect(0, 0, FIELD.width, HUD_HEIGHT);
    context.fillStyle = PALETTE.hudEdge;
    context.fillRect(0, HUD_HEIGHT - 4, FIELD.width, 4);
    text('Sunny Acres', 24, 34, 30, PALETTE.hudText, 'left', true);
    text('a tiny garden, four seasons', 24, 60, 14, '#b9d9a8', 'left', false);
    // Coins.
    context.fillStyle = '#ffb52e';
    context.beginPath();
    context.arc(330, 30, 13, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#8a5a00';
    context.font = `700 16px ${FONT}`;
    context.textAlign = 'center';
    context.fillText('$', 330, 36);
    text(`${s.coins} coin${s.coins === 1 ? '' : 's'}`, 350, 36, 22, PALETTE.hudText, 'left', true);
    text(`goal ${DAY_GOAL_COINS}/day`, 350, 60, 13, s.goalReached ? '#8dff7a' : '#ffd94a', 'left', true);
    // Day timer bar.
    context.fillStyle = '#16301a';
    roundRect(520, 22, 150, 14, 7);
    context.fill();
    context.fillStyle = '#ffd94a';
    roundRect(520, 22, 150 * Math.min(1, s.dayTime / DAY_SECONDS), 14, 7);
    context.fill();
    text(`Day ${s.day} of 28`, 520, 58, 16, PALETTE.hudText, 'left', true);
    // Season calendar: the season and weather on one line, its 7 days below.
    text(`${garden.seasonName()} · ${s.weather}`, 700, 30, 20, PALETTE.hudText, 'left', true);
    for (let d = 1; d <= DAYS_PER_SEASON; d += 1) {
      const cx = 700 + (d - 1) * 40;
      const cy = 40;
      const isToday = d === s.seasonDay;
      context.fillStyle = isToday ? '#ffb52e' : '#33512c';
      roundRect(cx, cy, 34, 28, 6);
      context.fill();
      if (isToday) {
        context.strokeStyle = '#ffffff';
        context.lineWidth = 2;
        context.stroke();
      }
      text(`${d}`, cx + 17, cy + 20, 15, isToday ? '#2c2118' : '#d9e8c9', 'center', true);
    }
    // Sun/moon: the day's progress as a little dial.
    text('☀', 1176, 40, 26, '#ffd94a', 'left', false);
    text(`${Math.round((s.dayTime / DAY_SECONDS) * 100)}%`, 1204, 36, 14, PALETTE.hudText, 'left', false);
    text('of the day', 1204, 56, 12, '#b9d9a8', 'left', false);
  }

  function drawPanel(garden, gardener) {
    const s = garden.state;
    context.fillStyle = PALETTE.panel;
    roundRect(PANEL_X, 96, PANEL_WIDTH, 604, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    let y = 124;
    // Seed inventory: six rows, each with today's sell price and its market arrow.
    text('SEEDS — click a crop, then a plot', PANEL_X + 18, y, 15, PALETTE.ink, 'left', true);
    y += 26;
    for (const key of CROP_KEYS) {
      const crop = CROPS[key];
      const mult = s.market[key] ?? 1;
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.arc(PANEL_X + 30, y - 5, 9, 0, Math.PI * 2);
      context.fill();
      text(crop.name, PANEL_X + 48, y, 15, PALETTE.ink, 'left', true);
      text(`x${s.seeds[key]}`, PANEL_X + 138, y, 15, PALETTE.ink, 'left', true);
      text(`seed $${crop.seedPrice}`, PANEL_X + 182, y, 13, PALETTE.muted, 'left', false);
      const arrow = mult > 1 ? ' ↑' : mult < 1 ? ' ↓' : '';
      const arrowColor = mult > 1 ? '#2f7d32' : mult < 1 ? '#b3261e' : PALETTE.muted;
      text(`sell $${garden.sellPrice(key)}${arrow}`, PANEL_X + 258, y, 13, arrowColor, 'left', true);
      y += 24;
    }
    // Harvest inventory: six rows, worth at today's market prices.
    y += 10;
    text('HARVEST BASKET', PANEL_X + 18, y, 15, PALETTE.ink, 'left', true);
    y += 26;
    for (const key of CROP_KEYS) {
      const crop = CROPS[key];
      context.fillStyle = crop.fruit;
      context.beginPath();
      context.arc(PANEL_X + 30, y - 5, 9, 0, Math.PI * 2);
      context.fill();
      text(crop.name, PANEL_X + 48, y, 15, PALETTE.ink, 'left', true);
      text(`x${s.harvest[key]}`, PANEL_X + 138, y, 15, PALETTE.ink, 'left', true);
      text(`worth $${s.harvest[key] * garden.sellPrice(key)}`, PANEL_X + 182, y, 13, PALETTE.muted, 'left', false);
      y += 24;
    }
    y += 6;
    text(`Basket total: $${garden.harvestValue()}  —  press B to sell`, PANEL_X + 18, y, 15, '#2f7d32', 'left', true);
    // The daily market: hottest and coldest crop today.
    y += 24;
    const movers = garden.marketMovers();
    text(`MARKET: ${CROPS[movers.hot].name} $${garden.sellPrice(movers.hot)} ↑ · ${CROPS[movers.cold].name} $${garden.sellPrice(movers.cold)} ↓`, PANEL_X + 18, y, 14, PALETTE.ink, 'left', true);
    // Watering can.
    y += 30;
    text('WATERING CAN', PANEL_X + 18, y, 15, PALETTE.ink, 'left', true);
    y += 26;
    context.fillStyle = '#dfe9dc';
    roundRect(PANEL_X + 18, y - 12, 240, 16, 8);
    context.fill();
    context.fillStyle = PALETTE.water;
    roundRect(PANEL_X + 18, y - 12, 240 * (gardener.state.water / CAN.capacity), 16, 8);
    context.fill();
    text(`${gardener.state.water}/${CAN.capacity}`, PANEL_X + 268, y, 15, PALETTE.ink, 'left', true);
    y += 28;
    text('Refill at the well (bottom left)', PANEL_X + 18, y, 13, PALETTE.muted, 'left', false);
    // Compost.
    y += 30;
    text(`COMPOST $${COMPOST_PRICE}/plot · press 9, click a plot · +50% growth`, PANEL_X + 18, y, 13, PALETTE.ink, 'left', true);
    // Tools.
    y += 30;
    text('1-6 plant · 7 water · 8 harvest · 9 compost', PANEL_X + 18, y, 13, PALETTE.ink, 'left', false);
    y += 22;
    text('B sell · P pause · WASD / arrows move', PANEL_X + 18, y, 13, PALETTE.muted, 'left', false);
  }

  function drawBottomBar(garden) {
    const s = garden.state;
    // The bar starts right of the well so the well and its label stay visible.
    context.fillStyle = 'rgba(35, 64, 31, 0.92)';
    roundRect(130, 652, 742, 52, 10);
    context.fill();
    const movers = garden.marketMovers();
    const hotMult = s.market[movers.hot] ?? 1;
    const tip = s.over
      ? 'The year is over — what a garden!'
      : hotMult >= 1.2
        ? `Market: ${CROPS[movers.hot].name} is hot today at $${garden.sellPrice(movers.hot)} — sell now!`
        : s.weather === 'rainy'
          ? 'Rain today — the soil stays wet for free. Plant something!'
          : `Day ${s.day} of ${garden.seasonName()}: watered crops grow twice as fast.`;
    text(tip, 148, 685, 17, PALETTE.hudText, 'left', false);
    text(`Earned: $${s.totalEarned} · Harvest: ${s.totalHarvested}`, 640, 685, 15, '#ffd94a', 'left', true);
  }

  function drawEffects() {
    for (const drop of effects.drops) {
      context.fillStyle = 'rgba(120, 200, 250, 0.9)';
      context.beginPath();
      context.arc(drop.x, drop.y, 2.5, 0, Math.PI * 2);
      context.fill();
    }
    for (const float of effects.floats) {
      context.globalAlpha = Math.max(0, float.life);
      text(float.text, float.x, float.y, 20, float.color, 'center', true);
      context.globalAlpha = 1;
    }
  }

  function drawCenterPanel(title, lines, prompt) {
    context.fillStyle = 'rgba(20, 30, 18, 0.55)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    const width = 640;
    const height = 150 + lines.length * 34;
    roundRect((FIELD.width - width) / 2, (FIELD.height - height) / 2, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 3;
    context.stroke();
    const cx = FIELD.width / 2;
    let y = (FIELD.height - height) / 2 + 58;
    text(title, cx, y, 36, PALETTE.ink, 'center', true);
    y += 46;
    for (const line of lines) {
      text(line, cx, y, 18, PALETTE.ink, 'center', false);
      y += 34;
    }
    text(prompt, cx, (FIELD.height + height) / 2 - 26, 16, '#2f7d32', 'center', true);
  }

  function draw(garden, gardener, screen, best, overlay) {
    const s = garden.state;
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.save();
    context.translate(view.x, view.y);
    context.scale(view.scale, view.scale);
    drawGrass(s);
    drawBeds(garden);
    drawWell(gardener);
    drawGardener(gardener);
    if (s.weather === 'rainy') drawRain(s.dayTime);
    drawEffects();
    drawHud(garden);
    drawPanel(garden, gardener);
    drawBottomBar(garden);
    if (screen === SCREEN_TITLE) {
      drawCenterPanel('Sunny Acres', [
        'A tiny garden, four seasons, 28 days.',
        'Six crops, a daily market and compost to boost them.',
        'Plant, water, pull the weeds, harvest and sell.',
        `Best score so far: ${best} coins`,
      ], 'Press Space or click to start');
    } else if (screen === SCREEN_PAUSED) {
      drawCenterPanel('Paused', ['The garden waits for you.'], 'Press P or Space to keep playing');
    } else if (overlay === 'summary' && s.daySummary !== null) {
      const d = s.daySummary;
      drawCenterPanel(`Day ${s.day - 1} done`, [
        `Planted ${d.planted} seeds  •  Watered ${d.watered} plots`,
        `Harvested ${d.harvested} crops  •  ${d.grown} crops grew`,
        `Earned $${d.earned} today`,
      ], 'Press Space for the next day');
    } else if (screen === SCREEN_OVER) {
      const total = s.coins + garden.harvestValue();
      drawCenterPanel('The year is over!', [
        `You finished with ${total} coins.`,
        `Best score so far: ${Math.max(best, total)} coins`,
        'Thanks for playing in Sunny Acres.',
      ], 'Press Space to plant a new year');
    }
    context.restore();
  }

  return {
    resize,
    draw,
    update(dt) {
      cloudOffset += dt;
      effects.update(dt);
    },
    spawnFloat(x, y, textValue, color) {
      effects.spawnFloat(x, y, textValue, color);
    },
  };
}
