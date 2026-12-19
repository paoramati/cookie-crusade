import type { Enemy, Thing, Tower } from "../types";
import {
  ET,
  ODY_UP,
  TT,
  confuse,
  firstIn,
  gummySpeed,
  hit,
  ignite,
  infect,
  moneyMult,
  odyIcons,
  odyKey,
  odyRecipe,
  posAt,
  power,
  puddle,
  shared,
  snd,
  st,
} from "../game";

// every other recipe's own shot: a glowing orb that explodes, with one effect for each of its two elements (twice as strong if both are the same)
export const ODY_COL: Record<string, string> = { fire: "#ff7a1f", ice: "#8fdcff", zap: "#ffe14a", pull: "#b06bff", spam: "#f0b45a", plasma: "#d14dff", coin: "#ffcf1f", poison: "#7ddc1f" };
export function odyShoot(t: Tower, dt: number) {
  t.cd -= dt;
  if (t.cd > 0) return;
  shared.AIM = t.target || "first";
  const s = st(t),
    e = firstIn(t.x, t.y, Math.max(s.range || 0, 150));
  if (!e) return;
  const key = odyKey(t.parts![0], t.parts![1]),
    upP = ODY_UP[key] && t.path === "power" ? t.lvl : 0,
    upS = ODY_UP[key] && t.path === "speed" ? t.lvl : 0;
  t.cd = t.path === "speed" ? (upS >= 1 ? 0.195 : 0.3) : 0.55;
  t.flash = 0.2;
  const els = odyKey(t.parts![0], t.parts![1]).split(" "),
    n = (el: string) => els.filter((x) => x === el).length,
    dmg = s.dmg * 3.5 * (upP >= 1 ? 1.6 : 1) * (upP >= 4 ? 2 : 1);
  const land = (p: Thing) => {
    if (p.roll) shared.G.fx.push({ k: "txt", x: p.tx, y: p.ty - 30, s: (p.roll >= 2.4 ? "💰 " : "🎲 ") + "x" + p.roll.toFixed(1), life: 0.7, max: 0.7 });
    const near = shared.G.en.filter((o) => !o.dead && Math.hypot(o.x - p.tx, o.y - p.ty) <= p.splash + ET[o.type].r);
    if (n("fire")) {
      puddle(p.tx, p.ty, dmg * 0.25 * n("fire"), 4);
      for (const o of near) ignite(o, dmg * 0.2 * n("fire"), 3);
    }
    if (n("ice"))
      for (const o of near) {
        o.slowT = 2;
        o.slowF = n("ice") > 1 ? 0.3 : 0.5;
        if (n("ice") > 1 && !(o.stunCd > 0) && !power(o, "noslow")) {
          o.stunT = key === "ice ice" && upP >= 2 ? 1.6 : 0.8;
          o.stunCd = 2.8;
        }
      }
    if (n("zap")) {
      const from = near[0] || e;
      shared.G.en
        .filter((o) => !o.dead && !near.includes(o) && Math.hypot(o.x - from.x, o.y - from.y) <= 170)
        .slice(0, key === "zap zap" && upP >= 2 ? 18 : 3 + 3 * n("zap"))
        .forEach((o) => {
          shared.G.fx.push({ k: "zap", c: ODY_COL.zap, x1: from.x, y1: from.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
          hit(o, dmg * 0.5);
        });
    }
    if (n("plasma")) {
      const melt = (o: Enemy) => {
        ignite(o, dmg * 0.3 * n("plasma"), 3);
        o.meltT = 3;
      };
      near.forEach(melt);
      // hop from gummy to closest gummy, melting each one
      const done = new Set(near);
      let from = near[0] || e;
      for (let hop = 0; hop < 5 * n("plasma"); hop++) {
        let best = null,
          bd = 190;
        for (const o of shared.G.en) {
          if (o.dead || done.has(o)) continue;
          const d = Math.hypot(o.x - from.x, o.y - from.y);
          if (d < bd) ((bd = d), (best = o));
        }
        if (!best) break;
        done.add(best);
        shared.G.fx.push({ k: "zap", c: ODY_COL.plasma, x1: from.x, y1: from.y, x2: best.x, y2: best.y, life: 0.3, max: 0.3 });
        melt(best);
        hit(best, dmg * 0.4);
        from = best;
      }
    }
    if (n("coin")) for (const o of near) o.goldT = 3;
    if (n("poison"))
      for (const o of near) {
        infect(o, dmg * 0.25 * n("poison"), 4);
        confuse(o, n("poison") > 1 ? 1.6 : 1);
      }
    if (n("pull"))
      for (const o of near) {
        const heavy = ET[o.type].boss;
        o.d = Math.max(0, o.d - (heavy ? 25 : 90) * n("pull"));
        [o.x, o.y] = posAt(o.d);
      }
    if (n("spam")) {
      shared.G.coins += near.length * 2 * n("spam") * moneyMult();
      for (let i = 0; i < 3; i++) {
        const a = (i * 6.283) / 3 + shared.G.t;
        shared.G.fx.push({ k: "drop", x: p.tx, y: p.ty, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, c: "#f0b45a", r: 5, life: 0.5, max: 0.5 });
      }
    }
  };
  const shots = upS >= 4 ? 6 : upS >= 2 ? 3 : 1,
    reach = Math.max(s.range || 0, 150),
    targets = [e, ...shared.G.en.filter((o) => !o.dead && o !== e && Math.hypot(o.x - t.x, o.y - t.y) <= reach)].slice(0, shots);
  for (let i = 0; i < shots; i++) {
    const g = targets[i % targets.length],
      dur = Math.max(0.3, Math.hypot(g.x - t.x, g.y - t.y) / 340),
      [tx, ty] = posAt(g.d + ET[g.type].spd * gummySpeed() * (g.slowT > 0 ? g.slowF : 1) * dur);
    // coin element: a random roll for every hit, and Pickpocket (the richer you are, the harder it hits)
    const roll = n("coin") ? 0.3 + Math.random() * (n("coin") > 1 ? 3.7 : 2.7) : 0,
      rich = n("coin") ? Math.min(4, 1 + 0.5 * n("coin") * Math.log10(1 + Math.max(0, shared.G.coins) / 1000)) : 1;
    shared.G.pr.push({ k: "toast", kind: "ody", col: ODY_COL[els[0]], col2: ODY_COL[els[1]], onLand: land, roll, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx, ty, t: 0, dur, dmg: dmg * (roll || 1) * rich, splash: 105, rot: 0 });
  }
  shared.G.fx.push({ k: "flash", x: t.x, y: t.y - 14, r: 26, c: ODY_COL[els[0]], life: 0.12, max: 0.12 });
  snd(260, 0.1, "triangle", 0.05, 1.8);
}
// the two halves of an Odyssey are hidden gadgets that stand in the same spot
export function subsOf(t: Tower) {
  if (!t.sub)
    t.sub = t.parts!.map((p, i: number) => ({ id: t.id + 0.31 * (i + 1), type: p, lvl: 3, ang: 0, cd: 0, flash: 0, spent: 0, fused: true, x: t.x, y: t.y, owner: t.owner || 0 }));
  const L = t.lvl,
    speed = t.path === "speed";
  t.sub.forEach((v: Tower, i: number) => {
    v.x = t.x;
    v.y = t.y;
    v.lvl = 3;
    v.path = t.partPaths![i];
    v.target = t.target;
    v.hush = !!odyRecipe(t)?.own; // an Odyssey with its own shot: the two halves only lend their numbers
    v.boostD = speed ? 1.6 + 0.3 * L : 2.5 + 1.0 * L;
    v.boostR = speed ? 1.6 + 0.5 * L : 1.2;
  });
  return t.sub;
}
// the numbers shown for an Odyssey: the best of both halves
export function odysseyStats(t: Tower) {
  const [a, b] = subsOf(t).map(st),
    out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (out[k] === undefined) out[k] = v;
    else if (typeof v === "number" && typeof out[k] === "number") out[k] = k === "rate" || k === "slow" ? Math.min(out[k], v) : Math.max(out[k], v);
    else if (v === true) out[k] = true;
  }
  out.dmg = a.dmg + b.dmg;
  const rc = odyRecipe(t);
  out.name = rc ? odyIcons(t) + " " + rc.name : TT.odyssey.name;
  return out;
}
