import type { Ctx, Enemy, Stats, Tower } from "../types";
import {
  ET,
  H,
  W,
  distToPath,
  epic,
  firstIn,
  hit,
  infect,
  moneyMult,
  posAt,
  power,
  shared,
  snd,
} from "../game";

// Hailstorm: freezes everything on the map, even bosses.
// Tier 5 special powers. Each one waits for its timer, then does something big.
export function t5Tick(t: Tower, s: Stats, dt: number) {
  if (!shared.G.running) return;
  t.t5cd = (t.t5cd ?? s.every! * 0.5) - dt;
  if (t.t5cd > 0) return;
  const live = shared.G.en.filter((e) => !e.dead);
  if (!live.length) {
    t.t5cd = 0.5;
    return;
  }
  t.t5cd = s.every;
  epic(s.t5);
  const mul = s.t5mul || 1,
    scale = shared.G.hpMul * mul, // later waves have tougher gummies, so these hit harder too
    pick = () => live[Math.floor(Math.random() * live.length)],
    boom = (x: number, y: number, r: number, c: string) => {
      shared.G.fx.push({ k: "flash", x, y, r, c, life: 0.35, max: 0.35 });
      shared.G.fx.push({ k: "ring", x, y, r: r * 1.4, c: "255,215,64", life: 0.5, max: 0.5 });
    },
    splash = (x: number, y: number, r: number, dmg: number) => {
      for (const o of live) if (!o.dead && Math.hypot(o.x - x, o.y - y) <= r + ET[o.type].r) hit(o, dmg);
    };
  if (s.t5 === "meteor") {
    for (let i = 0; i < (s.meteors || 8); i++) {
      const e = pick();
      if (e.dead) continue;
      boom(e.x, e.y, 80, "#ff7a1f");
      splash(e.x, e.y, 70, 40 * scale);
    }
    shared.G.shake = Math.max(shared.G.shake, 0.4);
    snd(120, 0.5, "sawtooth", 0.1, 0.4);
  }
  if (s.t5 === "toastrain") {
    for (let i = 0; i < 10; i++) {
      const e = pick();
      if (e.dead) continue;
      boom(e.x, e.y, 55, "#ffd23f");
      shared.G.coins += 5 * moneyMult();
      splash(e.x, e.y, 45, 22 * scale);
      if (s.burnToast) for (const o of live) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= 60) ignite(o, 6 * scale, 3);
    }
    snd(520, 0.3, "triangle", 0.06, 1.5);
  }
  if (s.t5 === "blast" || s.t5 === "shatter") {
    const pct = (s.t5 === "blast" ? 0.12 : 0.15) * mul;
    for (const e of live) {
      if (e.dead) continue;
      boom(e.x, e.y, 40, s.t5 === "blast" ? "#ffb02e" : "#8fdcff");
      hit(e, Math.max(e.max * (ET[e.type].boss ? pct / 2 : pct), s.t5 === "blast" ? 60 * scale : 0));
    }
    shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 400, c: s.t5 === "blast" ? "255,176,46" : "143,220,255", life: 0.8, max: 0.8 });
    shared.G.shake = Math.max(shared.G.shake, 0.5);
    snd(90, 0.6, "sawtooth", 0.12, 0.3);
  }
  if (s.t5 === "cook") {
    for (const e of [...live].sort((a, b) => b.hp - a.hp).slice(0, s.cookN || 3)) {
      boom(e.x, e.y, 60, "#ff6a1f");
      hit(e, e.hp * 0.22);
      if (s.cookPay) shared.G.coins += s.cookPay * moneyMult();
      if (!e.dead) ignite(e, 8 * scale, 3);
    }
    snd(300, 0.3, "square", 0.05, 0.6);
  }
  if (s.t5 === "pull") {
    for (const e of live) {
      const heavy = ET[e.type].boss;
      e.d = Math.max(0, e.d - (heavy ? 70 : 200));
      [e.x, e.y] = posAt(e.d);
      if (!heavy) e.stunT = Math.max(e.stunT || 0, 0.4);
      if (s.pullHurt) hit(e, e.max * (heavy ? s.pullHurt / 2 : s.pullHurt));
      shared.G.fx.push({ k: "zap", c: "#b46bff", x1: t.x, y1: t.y, x2: e.x, y2: e.y, life: 0.3, max: 0.3 });
    }
    shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 300, c: "180,107,255", life: 0.7, max: 0.7 });
    snd(70, 0.7, "sine", 0.12, 3);
  }
  if (s.t5 === "dragon") {
    t.dragon = { d: shared.PLEN, mul, seen: new Set() };
    shared.G.fx.push({ k: "big", s: "🐉 PLASMA DRAGON!", life: 1, max: 1 });
    shared.G.shake = Math.max(shared.G.shake, 0.5);
    snd(90, 0.9, "sawtooth", 0.12, 3);
  }
  if (s.t5 === "jackpot") {
    const icons = ["🍒", "🍋", "🔔", "🍪"],
      win = Math.random() < 0.33,
      any = () => icons[Math.floor(Math.random() * icons.length)];
    t.slots = { time: 0, win, mul, reels: win ? ["7", "7", "7"] : ["7", "7", any()], done: false };
    snd(520, 0.4, "square", 0.05, 2);
  }
  if (s.t5 === "flood") {
    t.flood = { time: 0 };
    shared.G.fx.push({ k: "big", s: "☠️ TOXIC FLOOD!", life: 1.2, max: 1.2 });
    for (const o of live) {
      infect(o, 14 * scale, 5);
      if (!power(o, "noslow")) o.dizzyT = ET[o.type].boss ? 1 : 3;
    }
    shared.G.shake = Math.max(shared.G.shake, 0.5);
    snd(80, 1, "sine", 0.12, 2);
  }
  if (s.t5 === "orbital") {
    const e = [...live].sort((a, b) => b.hp - a.hp)[0];
    shared.G.fx.push({ k: "ray", x1: e.x, y1: -40, x2: e.x, y2: e.y, width: 26, color: "#ff2b4e", life: 0.5, max: 0.5 });
    boom(e.x, e.y, 120, "#ff2b4e");
    splash(e.x, e.y, 110, 120 * scale);
    hit(e, 300 * scale);
    shared.G.shake = Math.max(shared.G.shake, 0.6);
    snd(200, 0.6, "sawtooth", 0.1, 4);
  }
}
export function hailstorm(t: Tower, s: Stats, dt: number) {
  if (t.hail > 0) t.hail -= dt;
  if (t.hail > 0 || !shared.G.en.some((e) => !e.dead)) return;
  t.hail = s.hailEvery;
  for (const e of shared.G.en) {
    if (e.dead) continue;
    e.stunT = s.hailStun;
    e.stunCd = s.hailStun + 2;
    hit(e, s.dmg);
  }
  for (let i = 0; i < 90; i++)
    shared.G.fx.push({ k: "drop", x: Math.random() * W, y: Math.random() * H, vx: -60, vy: 220, c: i % 2 ? "#fff" : "#96d7ff", r: 4, life: 0.8, max: 0.8 });
  shared.G.fx.push({ k: "txt", x: t.x, y: t.y - 40, s: "HAILSTORM!", life: 1.2, max: 1.2 });
  shared.G.shake = 0.4;
  snd(1600, 0.5, "sawtooth", 0.06, 0.3);
}
export function ignite(e: Enemy, dps: number, time = 2) {
  if (!dps || e.dead) return;
  if (!(e.burnT > 0)) e.burnD = 0;
  e.burnT = Math.max(time, e.burnT || 0);
  e.burnD = Math.max(dps, e.burnD);
}
export const puddle = (x: number, y: number, dps: number, life: number) => shared.G.lava.push({ x, y, dps, life, r: 38 });
// Fiery Forge: no normal attack, it spits lava onto the track nearby.
export function fieryForge(t: Tower, s: Stats, dt: number) {
  t.spit = (t.spit || 0) - dt;
  if (t.spit > 0 || !shared.G.running) return;
  const spots = [];
  for (let d = 0; d < shared.PLEN; d += 20) {
    const [x, y] = posAt(d);
    if (Math.hypot(x - t.x, y - t.y) <= s.range) spots.push([x, y]);
  }
  if (!spots.length) return;
  t.spit = 0.5;
  // every other spit aims at the front gummy
  t.aimed = !t.aimed;
  const e = t.aimed && firstIn(t.x, t.y, s.range);
  const [x, y] = e ? [e.x, e.y] : spots[Math.floor(Math.random() * spots.length)];
  puddle(x, y, s.lava, 5);
  shared.G.fx.push({ k: "zap", c: "#ff6a1f", x1: t.x, y1: t.y - 10, x2: x, y2: y, life: 0.2, max: 0.2 });
  snd(90, 0.15, "sawtooth", 0.03, 1.8);
}
export function poison(e: Enemy, dps: number, weak: number, time = 4) {
  if (!dps || e.dead) return;
  if (!(e.toxT > 0)) e.toxD = e.weak = 0;
  e.toxT = Math.max(time, e.toxT || 0);
  e.toxD = Math.max(dps, e.toxD);
  e.weak = Math.max(weak, e.weak);
}
export function waste(x: number, y: number, dps: number, weak: number) {
  // one puddle per spot, so they don't pile up
  const old = shared.G.waste.find((w) => Math.hypot(w.x - x, w.y - y) < 30);
  if (old) {
    old.life = 5;
    old.dps = Math.max(old.dps, dps);
    old.weak = Math.max(old.weak, weak);
  } else if (distToPath(x, y) < 30) shared.G.waste.push({ x, y, dps, weak, life: 5, r: dps > 30 ? 40 : 28 });
}
