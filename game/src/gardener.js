// The gardener: where they stand, which way they face, the tool in their hand and the
// water in their can. Movement is free inside the garden bounds; working a plot happens
// through the garden, by mouse click on the plot or by the nearest plot in reach.

import { CAN, FIELD, GARDENER, GARDEN, WELL } from './config.js';

/** The tools, in the order the number keys pick them. */
export const TOOL_PLANT = 'plant';
export const TOOL_WATER = 'water';
export const TOOL_HARVEST = 'harvest';
export const TOOL_COMPOST = 'compost';
export const TOOL_SEED = 'seed';

export function createGardener() {
  const state = {
    x: GARDEN.x + GARDEN.bedWidth / 2,
    y: GARDEN.y + GARDEN.bedHeight * 3,
    facing: 1,
    moving: false,
    tool: TOOL_WATER,
    /** Which seed the plant tool sows (a crop key). */
    seed: 'tomato',
    water: CAN.capacity,
    /** Seconds left of the watering pour animation. */
    pouring: 0,
    /** Seconds left of the happy bounce after a harvest. */
    cheering: 0,
  };

  function move(dx, dy, dt) {
    if (dx === 0 && dy === 0) {
      state.moving = false;
      return;
    }
    state.moving = true;
    if (dx !== 0) state.facing = dx > 0 ? 1 : -1;
    const length = Math.hypot(dx, dy);
    state.x += (dx / length) * GARDENER.speed * dt;
    state.y += (dy / length) * GARDENER.speed * dt;
    state.x = Math.max(GARDEN.x + 10, Math.min(GARDEN.x + GARDEN.bedWidth - 10, state.x));
    state.y = Math.max(GARDEN.y + 8, Math.min(FIELD.height - 84, state.y));
  }

  function step(dt) {
    if (state.pouring > 0) state.pouring = Math.max(0, state.pouring - dt);
    if (state.cheering > 0) state.cheering = Math.max(0, state.cheering - dt);
  }

  /** Start a pour: the can tips and droplets fly for a moment. */
  function pour() {
    state.pouring = 0.45;
  }

  function cheer() {
    state.cheering = 0.6;
  }

  /** Use one unit of water. False when the can is empty. */
  function useWater() {
    if (state.water <= 0) return false;
    state.water -= 1;
    return true;
  }

  /** Fill the can at the well. True when the gardener stands close enough to it. */
  function refillAtWell() {
    if (Math.hypot(state.x - WELL.x, state.y - WELL.y) > WELL.radius + 46) return false;
    state.water = CAN.capacity;
    return true;
  }

  function nearWell() {
    return Math.hypot(state.x - WELL.x, state.y - WELL.y) <= WELL.radius + 46;
  }

  return { state, move, step, pour, cheer, useWater, refillAtWell, nearWell };
}
