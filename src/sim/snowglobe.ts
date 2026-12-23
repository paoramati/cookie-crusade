import type { Enemy, Stats, Tower } from "../types";
import { ET, firstIn, hit, power, shared, snd } from "../game";

const TRAP = 1.6; // TWEAK ME: seconds gummies are frozen before the smash
const SHARD_FLY = 0.3; // seconds an ice shard is in the air
const SHARD_REACH = 130; // TWEAK ME: how far an ice shard can jump
const SHARD_MAX = 60; // most shards at once (so the game does not slow down)

const freeze = (e: Enemy, secs: number) => {
  if (!power(e, "noslow")) e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? secs / 3 : secs);
};

// throw two shards from a spot at the closest gummies; each can do it again
const shatter = (t: Tower, x: number, y: number, gen: number, from?: Enemy) => {
  const list = (t.icicles = t.icicles || []);
  shared.G.en
    .filter((o) => !o.dead && o !== from && Math.hypot(o.x - x, o.y - y) <= SHARD_REACH)
    .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
    .slice(0, 2)
    .forEach((o) => {
      if (list.length < SHARD_MAX) list.push({ x0: x, y0: y, x1: o.x, y1: o.y, age: 0, gen });
    });
};

// Mega Snow Globe: drop a globe, freeze everyone inside, shake, SMASH!
export function snowGlobe(t: Tower, s: Stats, dt: number) {
  const globes = (t.globes = t.globes || []);
  const e = firstIn(t.x, t.y, s.range);
  if (e) t.ang = Math.atan2(e.y - t.y, e.x - t.x);
  if (e && t.cd <= 0) {
    t.cd = s.rate;
    t.flash = 0.2;
    globes.push({ x: e.x, y: e.y, left: TRAP });
    snd(1400, 0.3, "sine", 0.05, 0.6);
  }
  // shards already in the air (new ones start flying next frame)
  const flying = t.icicles || [];
  t.icicles = [];
  for (const c of flying) {
    c.age += dt;
    if (c.age < SHARD_FLY) {
      t.icicles.push(c);
      continue;
    }
    for (const o of shared.G.en) {
      if (o.dead || Math.hypot(o.x - c.x1, o.y - c.y1) > 22 + ET[o.type].r) continue;
      freeze(o, 0.8);
      hit(o, s.dmg * 0.35 ** c.gen);
      if (c.gen < s.rippleDepth!) shatter(t, o.x, o.y, c.gen + 1, o);
      break;
    }
  }
  t.globes = globes.filter((g) => {
    g.left -= dt;
    const inside = shared.G.en.filter((o) => !o.dead && Math.hypot(o.x - g.x, o.y - g.y) <= s.width!);
    if (g.left > 0) {
      for (const o of inside) freeze(o, g.left);
      return true;
    }
    for (const o of inside) {
      hit(o, s.dmg);
      if (s.rippleDepth) shatter(t, o.x, o.y, 1, o);
    }
    shared.G.fx.push({ k: "ring", x: g.x, y: g.y, r: s.width!, c: "210,245,255", life: 0.4, max: 0.4 });
    shared.G.fx.push({ k: "txt", x: g.x, y: g.y - 30, s: "SMASH!", life: 0.7, max: 0.7 });
    shared.G.shake = Math.max(shared.G.shake, 0.2);
    snd(1800, 0.25, "square", 0.05, 0.3);
    return false;
  });
}
