// @ts-nocheck
import {
  ST,
  shared,
} from "../game";

// TWEAK ME: the speeds on the speed button. The last one has to be unlocked with cookie bank money.
const SPEEDS = [1, 2, 3, 10, 20];
export const TURBO = 100,
  TURBO_COST = 100000;
export function nextSpeed() {
  const list = ST.turbo ? [...SPEEDS, TURBO] : SPEEDS;
  return list[(list.indexOf(shared.G.speed) + 1) % list.length];
}
