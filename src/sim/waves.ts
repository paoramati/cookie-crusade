import {
  BOSSES,
  ST,
  isSuper,
  shared,
} from "../game";

// ---------- waves
// TWEAK ME: Boss Rush waves. Every wave is only bosses. They get more and more, and new kinds join later.
const RUSH_WIN = 20; // the wave you must clear to win Boss Rush
const RUSH_START = 0.3; // wave 1 bosses have this much of their toughness (0.3 = 30%) ...
const RUSH_RAMP = 0.07; // ... and every wave adds this much, until they are at full strength
export const rushEase = () => (shared.modeKey === "bossrush" ? Math.min(1, RUSH_START + RUSH_RAMP * (shared.G.wave - 1)) : 1);
export const winWave = () => (shared.modeKey === "bossrush" ? RUSH_WIN : 30);
function bossRushWave(n: number) {
  const q: { type: string; at: number; [k: string]: any }[] = [],
    kinds = ["boss", "queen", "wizard", "dragon"];
  let t = 0;
  const add = (type: string, c: number, g: number) => {
    for (let i = 0; i < Math.round(c); i++) {
      q.push({ type, at: t });
      t += g;
    }
    t += 1.5;
  };
  add(kinds[(n - 1) % 4], 1 + Math.floor((n - 1) / 4), 3);
  if (n >= 6) add(kinds[(n + 1) % 4], Math.floor(n / 6), 3.5);
  if (n >= 11) add("hydra", Math.floor((n - 8) / 3), 4);
  if (n >= 16) add("titan", Math.floor((n - 12) / 4), 5);
  if (ST.asc) add(kinds[(n + 2) % 4], 1 + Math.floor(n / 8), 3.5); // ascended: even more bosses
  if (n % 5 === 0) add("bandit", 1, 2);
  return q;
}
// TWEAK ME: what shows up in each wave. n is the wave number.
export function makeWave(n: number) {
  if (shared.modeKey === "bossrush") return bossRushWave(n);
  const q: { type: string; at: number; [k: string]: any }[] = [];
  let t = 0;
  // TWEAK ME: late waves squeeze together. gap = seconds between gummies, it keeps shrinking every wave.
  const gap = Math.max(0.09, 0.85 * Math.pow(0.95, n));
  // weak gummies fade out: full until wave "start", gone by wave "end" (like BTD6, the weak ones stop showing up)
  const fade = (start: number, end: number) => (n <= start ? 1 : n >= end ? 0 : (end - n) / (end - start));
  const boost = n >= 20 ? 1.3 : 1; // the monster gummies come in bigger crowds late
  const add = (type: string, c: number, g = gap) => {
    c = Math.round(c);
    if (c <= 0) return;
    for (let i = 0; i < c; i++) {
      q.push({ type, at: t });
      t += g;
    }
    t += Math.max(0.15, 0.6 - n * 0.015); // pause between groups shrinks too
  };
  add("red", (6 + n * 2) * fade(8, 18));
  if (n >= 3) add("orange", Math.floor(n * 1.2) * fade(14, 26), gap * 0.7);
  if (n >= 4) add("zoom", Math.floor(n * 0.7) * fade(18, 32), gap * 0.6);
  if (n >= 5) add("green", Math.floor((n - 3) * 1.3) * fade(22, 36));
  if (n >= 6) add("sour", Math.floor((n - 4) * 0.7) * fade(26, 42));
  if (n >= 9) add("bear", Math.floor((n - 7) * 0.4), gap * 2);
  if (n >= 11) add("rainbow", Math.floor((n - 9) * 0.6));
  if (n >= 8) add("purple", Math.floor((n - 6) * 0.9));
  if (n >= 12) add("jaw", Math.floor((n - 10) * 0.6), gap * 1.6);
  if (n >= 15) add("jaw", Math.floor(n * 0.4), gap * 0.7); // tough armoured crowds instead of lonely reds
  // monster gummies for the late game
  if (n >= 16) add("iron", Math.floor((n - 14) * 0.5 * boost), Math.min(0.9, gap * 2));
  // (the Flash gummy was taken out: it was too fast to beat. Put the line back to bring it back!)
  // if (n >= 18) add("flash", Math.floor((n - 16) * 0.8 * boost), Math.min(0.35, gap));
  if (n >= 21) add("mama", Math.floor((n - 19) * 0.35 * boost), Math.min(1.4, gap * 3));
  if (n >= 24) add("diamond", Math.floor((n - 22) * 0.35 * boost), Math.min(1.4, gap * 3));
  if (n === 50 && isSuper()) add("omega", 1, 3);
  if (n >= 7 && n % 7 === 0) add("bandit", 1 + Math.floor(n / 28), 2); // TWEAK ME: how often bandits come
  if (n >= 6 && n % 3 === 0) add("thief", 1 + Math.floor(n / 15), 1.2); // TWEAK ME: how often thieves come
  if (n % 10 === 0) add(BOSSES[(n / 10 - 1) % BOSSES.length], n / 10, 3);
  if (shared.modeKey === "super" || shared.modeKey === "sandbox") {
    if (n >= 20) add("phantom", Math.floor((n - 18) * 0.5), 1.2);
    if (n >= 24) add("glitch", Math.floor((n - 22) * 0.4), 0.8);
    if (n >= 28 && n % 2 === 0) add("hydra", Math.floor((n - 26) / 3), 2.5);
    if (n >= 30 && n % 3 === 0) add("titan", Math.floor((n - 27) / 3), 4);
  }
  if (n >= 25 && n % 5 === 0) add("king", Math.floor((n - 15) / 10), 4);
  return q;
}
