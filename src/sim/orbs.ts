import type { Tower } from "../types";
import {
  ET,
  hit,
  pathD,
  posAt,
  power,
  shared,
} from "../game";

// Plasma Orbs: glowing balls that roll down the track towards the jar and hurt everything they touch
export function orbTick(dt: number) {
  for (const o of shared.G.orbs) {
    if (o.coil) {
      // Tesla Coils: a coil on the ground zaps the gummies near it
      o.life -= dt;
      o.cd -= dt;
      if (o.cd <= 0) {
        o.cd = o.every;
        const near = shared.G.en
          .filter((e) => !e.dead && Math.hypot(e.x - o.x, e.y - o.y) <= o.r + ET[e.type].r)
          .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))
          .slice(0, o.n);
        for (const e of near) {
          shared.G.fx.push({ k: "zap", c: "#fff23d", x1: o.x, y1: o.y - 12, x2: e.x, y2: e.y, life: 0.15, max: 0.15 });
          hit(e, o.dmg); // (no shock, so the coils do not set off combos by themselves)
        }
      }
      continue;
    }
    if (o.hole) {
      // Supermassive: a black hole that drags gummies into one spot and hurts them
      o.life -= dt;
      o.acc += dt;
      for (const e of shared.G.en) {
        if (e.dead || Math.hypot(e.x - o.x, e.y - o.y) > o.r + ET[e.type].r || power(e, "noslow")) continue;
        e.d += (o.d - e.d) * Math.min(1, 2.5 * dt);
        [e.x, e.y] = posAt(e.d);
      }
      if (o.acc >= 0.2) {
        for (const e of shared.G.en) if (!e.dead && Math.hypot(e.x - o.x, e.y - o.y) <= o.r + ET[e.type].r) hit(e, o.dps * o.acc);
        o.acc = 0;
      }
      continue;
    }
    o.life -= dt;
    o.d += 55 * dt;
    [o.x, o.y] = posAt(o.d);
    o.acc += dt;
    if (o.acc >= 0.2) {
      for (const e of shared.G.en) {
        if (e.dead || Math.hypot(e.x - o.x, e.y - o.y) > o.r + ET[e.type].r) continue;
        e.shockT = 0.6;
        hit(e, o.dps * o.acc);
      }
      o.acc = 0;
    }
  }
  shared.G.orbs = shared.G.orbs.filter((o) => o.life > 0 && (o.coil || o.d < shared.PLEN));
}
export function plantCoil(target: Tower, spec: any) {
  if (shared.G.orbs.filter((o) => o.coil).length >= 8) return;
  shared.G.orbs.push({ coil: true, x: target.x, y: target.y, d: 0, r: spec.r, n: spec.n, every: spec.every, cd: 0, dmg: spec.dmg, life: spec.life, acc: 0 });
}
export function launchHole(spec: any) {
  const front = shared.G.en.filter((e) => !e.dead).sort((a, b) => b.d - a.d)[0];
  if (front && shared.G.orbs.length < 14) shared.G.orbs.push({ hole: true, d: front.d, x: front.x, y: front.y, r: spec.r, dps: spec.dps, life: spec.life, acc: 0 });
}
export function launchOrb(t: Tower, spec: any) {
  const d = pathD(t.x, t.y),
    [x, y] = posAt(d);
  if (shared.G.orbs.length < 14) shared.G.orbs.push({ d, x, y, r: spec.r, dps: spec.dps, life: spec.life, acc: 0 });
}
