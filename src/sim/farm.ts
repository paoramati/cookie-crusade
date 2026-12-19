import type { Enemy, Stats, Tower } from "../types";
import {
  ET,
  H,
  W,
  blocked,
  distToPath,
  firstIn,
  gummySpeed,
  hit,
  posAt,
  power,
  shared,
  snd,
} from "../game";

// ---- Wheat Farm ----
export const bossy = (e: Enemy) => ET[e.type].boss || ET[e.type].insane || e.type === "boss" || e.type === "king";
// Finds a good spot to grow wheat: near the gummy the farm is aiming at, covering lots of track.
function wheatSpot(t: Tower, s: Stats, e: Enemy) {
  let best = null,
    bs = -1e9;
  for (let i = 0; i < 40; i++) {
    const [px, py] = posAt(Math.max(0, e.d + Math.random() * 220 - 60)),
      a = Math.random() * 6.283,
      r = 28 + Math.random() * 50,
      x = px + Math.cos(a) * r,
      y = py + Math.sin(a) * r;
    if (x < 22 || x > W - 22 || y < 22 || y > H - 22 || (x > 870 && y < 175)) continue;
    if (distToPath(x, y) < 24 || blocked(x, y)) continue;
    if (!s.anywhere && Math.hypot(x - t.x, y - t.y) > s.range) continue;
    if (shared.G.tw.some((o) => Math.hypot(o.x - x, o.y - y) < 30) || shared.G.wheat.some((w) => Math.hypot(w.x - x, w.y - y) < 30)) continue;
    let sc = 0;
    for (let k = 0; k < 9; k++) {
      const [qx, qy] = posAt(e.d + k * 30);
      if (Math.hypot(qx - x, qy - y) <= s.wheatRange) sc++;
    }
    for (const o of shared.G.en) if (!o.dead && Math.hypot(o.x - x, o.y - y) <= s.wheatRange) sc += 0.5;
    if (sc > bs) {
      bs = sc;
      best = { x, y };
    }
  }
  return best;
}
export function farm(t: Tower, s: Stats, dt: number) {
  t.wcd = (t.wcd ?? 1) - dt;
  t.tcd = (t.tcd ?? 3) - dt;
  if (s.sweepEvery) t.swp = (t.swp ?? s.sweepEvery) - dt;
  if (!shared.G.en.some((e) => !e.dead)) return;
  if (t.wcd <= 0 && shared.G.wheat.filter((w) => w.from === t.id).length < s.wheatMax) {
    const e = firstIn(t.x, t.y, s.anywhere ? 9999 : s.range + s.wheatRange),
      spot = e && wheatSpot(t, s, e);
    t.wcd = spot ? s.plantEvery : 0.4;
    if (spot) {
      shared.G.wheat.push({
        x: spot.x,
        y: spot.y,
        from: t.id,
        life: s.wheatLife,
        max: s.wheatLife,
        cd: 0.3,
        dmg: s.wheatDmg,
        rate: s.wheatRate,
        range: s.wheatRange,
        splash: s.wheatSplash || 0,
        explode: s.wheatExplode || 0,
        big: !!s.sweepEvery,
        sway: Math.random() * 6,
      });
      shared.G.fx.push({ k: "ring", x: spot.x, y: spot.y, r: 30, c: "240,210,90", life: 0.4, max: 0.4 });
      snd(500, 0.06, "triangle", 0.03, 1.5);
    }
  }
  if (s.tractorEvery && t.tcd <= 0) {
    const e = firstIn(t.x, t.y, 9999);
    if (e) {
      t.tcd = s.tractorEvery;
      const dur = Math.max(0.5, Math.hypot(e.x - t.x, e.y - t.y) / 260),
        [tx, ty] = posAt(e.d + ET[e.type].spd * gummySpeed() * dur);
      shared.G.trk.push({ kind: "hurl", sx: t.x, sy: t.y - 10, x: t.x, y: t.y, tx, ty, t: 0, dur, dmg: s.tractorDmg, r: s.tractorR || 75 });
      snd(180, 0.12, "sawtooth", 0.04, 1.4);
    }
  }
  if (s.sweepEvery && t.swp <= 0) {
    t.swp = s.sweepEvery;
    shared.G.trk.push({ kind: "sweep", id: shared.G.nid++, d: shared.PLEN, prev: shared.PLEN, x: 0, y: 0, dmg: s.sweepDmg });
    shared.G.fx.push({ k: "big", s: "🚜 FARM TRACTOR!", life: 1.4, max: 1.4 });
    snd(120, 0.4, "sawtooth", 0.06, 1.3);
  }
}
export function farmTick(dt: number) {
  for (const w of shared.G.wheat) {
    w.life -= dt;
    w.cd -= dt;
    if (w.cd <= 0) {
      let b = null;
      for (const e of shared.G.en)
        if (!e.dead && Math.hypot(e.x - w.x, e.y - w.y) <= w.range + ET[e.type].r && (!b || e.d > b.d)) b = e;
      if (b) {
        w.cd = w.rate;
        shared.G.fx.push({ k: "zap", c: "#ffd96a", x1: w.x, y1: w.y - 20, x2: b.x, y2: b.y, life: 0.12, max: 0.12 });
        if (w.splash) {
          for (const o of shared.G.en) if (o !== b && !o.dead && Math.hypot(o.x - b.x, o.y - b.y) <= w.splash) hit(o, w.dmg * 0.5);
          shared.G.fx.push({ k: "ring", x: b.x, y: b.y, r: w.splash, c: "255,210,90", life: 0.3, max: 0.3 });
        }
        hit(b, w.dmg);
      }
    }
    if (w.life <= 0 && w.explode) {
      for (const e of shared.G.en) if (!e.dead && Math.hypot(e.x - w.x, e.y - w.y) <= 100 + ET[e.type].r) hit(e, w.explode);
      shared.G.fx.push({ k: "ring", x: w.x, y: w.y, r: 100, c: "255,200,80", life: 0.6, max: 0.6 });
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * 6.28,
          v = 60 + Math.random() * 120;
        shared.G.fx.push({ k: "drop", x: w.x, y: w.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#ffd23f" : "#c98a44", r: 5, life: 0.7, max: 0.7 });
      }
      snd(150, 0.2, "sawtooth", 0.04, 1.5);
    }
  }
  shared.G.wheat = shared.G.wheat.filter((w) => w.life > 0);
  for (const k of shared.G.trk) {
    if (k.kind === "hurl") {
      k.t += dt;
      if (k.t < k.dur) continue;
      k.done = true;
      for (const e of shared.G.en) {
        if (e.dead || Math.hypot(e.x - k.tx, e.y - k.ty) > (k.r || 75) + ET[e.type].r) continue;
        hit(e, k.dmg);
        if (e.dead) continue;
        e.d = Math.max(0, e.d - (bossy(e) ? 10 : 45));
        [e.x, e.y] = posAt(e.d);
        if (!bossy(e) && !power(e, "noslow")) e.stunT = Math.max(e.stunT || 0, 0.5);
      }
      shared.G.fx.push({ k: "ring", x: k.tx, y: k.ty, r: k.r || 75, c: "255,120,60", life: 0.5, max: 0.5 });
      shared.G.shake = Math.max(shared.G.shake, 0.25);
      snd(90, 0.15, "square", 0.05, 1.5);
    } else {
      k.prev = k.d;
      k.d -= (shared.PLEN / 2.8) * dt;
      [k.x, k.y] = posAt(Math.max(0, k.d));
      for (const e of shared.G.en) {
        if (e.dead || e.trk === k.id || e.d < k.d - 45 || e.d > k.prev + 45) continue;
        e.trk = k.id;
        hit(e, k.dmg);
        if (e.dead) continue;
        if (bossy(e)) e.d = Math.max(0, e.d - 160);
        else {
          e.d = Math.max(0, e.d - 40);
          if (!power(e, "noslow")) e.stunT = Math.max(e.stunT || 0, 3);
        }
        [e.x, e.y] = posAt(e.d);
        shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 40, c: "255,210,90", life: 0.35, max: 0.35 });
      }
      if (k.d < -60) k.done = true;
    }
  }
  shared.G.trk = shared.G.trk.filter((k) => !k.done);
}
