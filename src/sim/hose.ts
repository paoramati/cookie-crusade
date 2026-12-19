import type { Enemy, Stats, Tower } from "../types";
import {
  ET,
  better,
  hit,
  posAt,
  power,
  shared,
} from "../game";

// ---- Hose Tower ----
export function wet(e: Enemy, slow: number) {
  if (power(e, "noslow")) return;
  if (!(e.slowT > 0) || slow < e.slowF) e.slowF = slow;
  e.slowT = Math.max(e.slowT || 0, 0.4);
  e.wetT = 1.5; // soaked: ice will freeze it solid
}
export function addPuddle(x: number, y: number, s: Stats) {
  const old = shared.G.pud.find((p) => Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = s.puddleLife;
    old.r = Math.max(old.r, s.puddleR);
    old.slow = Math.min(old.slow, s.slow);
    old.dps = Math.max(old.dps, s.puddleDps || 0);
    return;
  }
  if (shared.G.pud.length > 90) shared.G.pud.shift();
  shared.G.pud.push({ x, y, r: s.puddleR, life: s.puddleLife, max: s.puddleLife, slow: s.slow, dps: s.puddleDps || 0, acc: 0 });
}
export function hose(t: Tower, s: Stats, dt: number) {
  const list = shared.G.en
    .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
    .sort((p, q) => (better(p, q) ? -1 : better(q, p) ? 1 : 0))
    .slice(0, s.streams);
  t.hose = list.map((e) => ({ x: e.x, y: e.y }));
  t.hoseAt = shared.G.t;
  if (!list.length) return;
  t.ang = Math.atan2(list[0].y - t.y, list[0].x - t.x);
  t.hacc = (t.hacc || 0) + dt;
  t.pcd = (t.pcd || 0) - dt;
  const tick = t.hacc >= 0.2;
  for (const e of list) {
    wet(e, s.slow);
    if (s.push && !power(e, "noslow")) {
      e.d = Math.max(0, e.d - s.push * dt * (ET[e.type].boss ? 0.3 : 1));
      [e.x, e.y] = posAt(e.d);
    }
    if (tick) hit(e, s.dmg * t.hacc);
  }
  if (tick) t.hacc = 0;
  if (t.pcd <= 0) {
    t.pcd = s.puddleEvery;
    for (const e of list) addPuddle(e.x, e.y, s);
  }
}
