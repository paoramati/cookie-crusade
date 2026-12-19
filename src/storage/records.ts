import type { Records } from "../types";
// TWEAK ME: maps. path = the corners the gummies walk through, as [across, down].
// Every path should end at [905, 110], where the cookie jar is.
// Progress that unlocks new maps. It is remembered on this computer.
const STAT_KEY = "cookie-stats";
export const ST: Records = { kills: 0, bossKills: 0, odysseys: 0, played: {}, announced: {}, bank: 0, done: {}, skills: {} } as unknown as Records;
try {
  Object.assign(ST, JSON.parse(localStorage.getItem(STAT_KEY) || "{}"));
} catch (e) {}
// 🏆 LEADERBOARD: the highest round you cleared on each map, for each mode. Saved on this device.
const LB_KEY = "cookie-leaderboard";
let LB: Record<string, number> = {};
try {
  LB = JSON.parse(localStorage.getItem(LB_KEY) || "{}") || {};
} catch (e) {}
export const lbGet = (mode: string, map: string) => LB[mode + "|" + map] || 0;
export function lbSave(mode: string, map: string, wave: number) {
  if (mode === "sandbox" || wave <= lbGet(mode, map)) return false;
  LB[mode + "|" + map] = wave;
  try {
    localStorage.setItem(LB_KEY, JSON.stringify(LB));
  } catch (e) {}
  return true;
}
export const saveStats = () => {
  try {
    localStorage.setItem(STAT_KEY, JSON.stringify(ST));
  } catch (e) {}
};
