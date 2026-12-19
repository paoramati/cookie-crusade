import type { Enemy, Stats, Tower } from "../types";
import {
  ET,
  TT,
  hit,
  perk,
  shared,
  snd,
} from "../game";

// the Gummy Bandit grabs a gadget. It stops working until the bandit is popped (or the wave ends).
export function stealGadget(e: Enemy) {
  const free = shared.G.tw.filter((t) => !t.stolen && !t.parts);
  if (!free.length) return;
  const t = free[Math.floor(Math.random() * free.length)];
  t.stolen = e.id;
  e.lootId = t.id;
  shared.G.fx.push({ k: "big", s: "🎭 Bandit stole your " + TT[t.type].name + "!", life: 2, max: 2 });
  snd(200, 0.3, "sawtooth", 0.07, 0.6);
}
// TWEAK ME: how the Gummy Thief steals
const THIEF_EVERY = 1; // seconds between each grab
const THIEF_PART = 0.03; // each grab takes this much of your coins (0.03 = 3%)
const THIEF_MAX = 150; // the most one grab can take at wave 10 (it grows with the wave)
export function thiefTick(e: Enemy, dt: number) {
  if (perk("alarm") || e.stunT > 0 || e.fried || (e.grabT = (e.grabT ?? THIEF_EVERY) - dt) > 0) return;
  e.grabT = THIEF_EVERY;
  const have = Math.floor(shared.G.coins),
    take = Math.min(have, Math.round(Math.max(10, Math.min(have * THIEF_PART, THIEF_MAX * Math.max(1, shared.G.wave / 10)))));
  if (take <= 0) return;
  shared.G.coins -= take;
  e.from = shared.G.turn || 0;
  e.sack = (e.sack || 0) + take;
  shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 30, s: "-$" + take, life: 0.8, max: 0.8 });
  snd(900, 0.08, "square", 0.03, 0.6);
}
export function thiefPopped(e: Enemy) {
  if (!e.sack) return;
  if (shared.G.pc) shared.G.pc[e.from] += e.sack;
  else shared.G.coins += e.sack;
  shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 44, s: "💰 Got it back! +$" + e.sack, life: 1.4, max: 1.4 });
  e.sack = 0;
}
// Iron Immobilizer: everything in reach is locked in place. Bosses too, except Omega.
export function immobTick(t: Tower, s: Stats, dt: number) {
  if (t.cd > 0 || !shared.G.running) return;
  const list = shared.G.en.filter((e) => !e.dead && e.type !== "omega" && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r);
  if (!list.length) return;
  t.cd = s.rate;
  t.flash = 0.3;
  const hold = 3.5 + (t.path === "power" ? 1 : 0.4) * t.lvl;
  for (const e of list) {
    e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? hold * 0.9 : hold);
    shared.G.fx.push({ k: "zap", c: "#c9ced6", x1: t.x, y1: t.y - 6, x2: e.x, y2: e.y, life: 0.3, max: 0.3 });
    hit(e, s.dmg);
  }
  shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range, c: "200,206,214", life: 0.5, max: 0.5 });
  snd(110, 0.3, "square", 0.08, 0.5);
}
