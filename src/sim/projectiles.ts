import type { Stats, Thing } from "../types";
import {
  ET,
  hit,
  ignite,
  laserPath,
  onLines,
  posAt,
  power,
  shared,
  snd,
} from "../game";

// Snow to Fire: a patch of snow slows gummies, and when its time is up it turns into lava
// Things that happen a moment later, counted in game time
export function after(sec: number, fn: () => void) {
  (shared.G.sched = shared.G.sched || []).push({ at: shared.G.t + sec, fn });
}
// Pepper Bomber: little bombs after a Cluster Bomb lands, and a second blast for Chain Reaction
export function bombBlast(p: Thing, s: Stats) {
  const blast = (x: number, y: number, r: number, dmg: number) => {
    shared.G.fx.push({ k: "ring", x, y, r, c: "255,120,40", life: 0.3, max: 0.3 });
    for (const e of shared.G.en) {
      if (e.dead || Math.hypot(e.x - x, e.y - y) > r + ET[e.type].r) continue;
      if (p.burn) {
        e.burnT = 3;
        e.burnD = Math.max(p.burn, e.burnD || 0);
      }
      hit(e, dmg * (p.armorBust && ET[e.type].armor ? p.armorBust : 1));
    }
    snd(130, 0.1, "square", 0.04, 0.5);
  };
  if (s.cluster)
    for (let i = 0; i < s.cluster; i++) {
      const a = (i * 6.283) / s.cluster + 0.6;
      after(0.1 + i * 0.06, () => blast(p.tx + Math.cos(a) * 60, p.ty + Math.sin(a) * 60, 42, p.dmg * 0.5));
    }
  if (s.echo) after(0.45, () => blast(p.tx, p.ty, p.splash * 1.3, p.dmg * 0.8));
}
// Ice Cube Launcher: a bouncing cube, and a slippery ice rink where gummies slide backwards
function addRink(x: number, y: number, rk: any) {
  const old = shared.G.pud.find((p) => p.ice && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = rk.time;
    old.back = Math.max(old.back || 0, rk.back);
    return;
  }
  if (shared.G.pud.length > 90) shared.G.pud.shift();
  shared.G.pud.push({ x, y, r: rk.r, life: rk.time, max: rk.time, ice: true, slow: rk.slow, back: rk.back, dps: 0, acc: 0 });
}
export function cubeLand(p: Thing, s: Stats) {
  if (s.rink) addRink(p.tx, p.ty, s.rink);
  if (s.bounceCube) {
    let best = null,
      bd = 230;
    for (const e of shared.G.en) {
      const d = Math.hypot(e.x - p.tx, e.y - p.ty);
      if (!e.dead && d > p.splash && d < bd) {
        bd = d;
        best = e;
      }
    }
    if (best)
      after(0.3, () => {
        if (best.dead) return;
        shared.G.fx.push({ k: "ring", x: best.x, y: best.y, r: 45, c: "150,215,255", life: 0.3, max: 0.3 });
        if (p.stun && !power(best, "noslow") && !(best.stunCd > 0)) {
          best.stunT = p.stun;
          best.stunCd = p.stun + 2;
        }
        hit(best, p.dmg * 0.7);
      });
  }
}
// Mega Toaster: crumbs on the ground that hurt, and toast that skips along the track
function addCrumbs(x: number, y: number, cr: any) {
  const old = shared.G.pud.find((p) => p.crumb && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = cr.time;
    old.dps = Math.max(old.dps, cr.dps);
    return;
  }
  if (shared.G.pud.length > 90) shared.G.pud.shift();
  shared.G.pud.push({ x, y, r: cr.r, life: cr.time, max: cr.time, crumb: true, slow: 1, dps: cr.dps, acc: 0 });
}
export function pathD(x: number, y: number) {
  let best = 0,
    bd = 1e9;
  for (let d = 0; d <= shared.PLEN; d += 10) {
    const [px, py] = posAt(d),
      q = Math.hypot(px - x, py - y);
    if (q < bd) {
      bd = q;
      best = d;
    }
  }
  return best;
}
export function toastLand(p: Thing, s: Stats) {
  if (s.crumbs) addCrumbs(p.tx, p.ty, s.crumbs);
  if (s.skip) {
    const d0 = pathD(p.tx, p.ty);
    for (let i = 1; i <= s.skip; i++)
      after(i * 0.22, () => {
        const [x, y] = posAt(Math.min(shared.PLEN, d0 + i * 110));
        shared.G.fx.push({ k: "ring", x, y, r: p.splash * 0.7, c: "246,170,60", life: 0.25, max: 0.25 });
        for (const e of shared.G.en) if (!e.dead && Math.hypot(e.x - x, e.y - y) <= p.splash * 0.7 + ET[e.type].r) hit(e, p.dmg * 0.5);
        snd(160, 0.06, "square", 0.03, 0.5);
      });
  }
}
// Laser Toaster: lasers shoot out of a crash. The upgrades change where they go and what they leave behind.
function rayBurst(x: number, y: number, s: Stats, turn: number, mult = 1) {
  mult *= s.seek ? 0.7 : 1; // lasers that aim themselves hit a bit softer
  const aims = [];
  if (s.seek) {
    // Spotlight: every laser aims at one of the closest gummies
    const near = shared.G.en
      .filter((o) => !o.dead)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
      .slice(0, s.rays);
    for (let i = 0; i < s.rays; i++) aims.push(near.length ? Math.atan2(near[i % near.length].y - y, near[i % near.length].x - x) : turn + (i * 6.283) / s.rays);
  } else for (let i = 0; i < s.rays; i++) aims.push(turn + (i * 6.283) / s.rays);
  aims.forEach((a, i) => {
    const lines = laserPath(x, y, a, 0, s.rayLen);
    for (const [x1, y1, x2, y2] of lines) shared.G.fx.push({ k: "ray", x1, y1, x2, y2, width: 3, color: i % 2 ? "#ff2b4e" : "#ff4fd8", life: 0.25, max: 0.25 });
    for (const e of onLines(lines, 99, 4)) {
      ignite(e, s.burn);
      hit(e, s.dmg * s.rayDmg * mult);
    }
    if (s.split) {
      // Prism Split: the laser splits in two at its tip
      const [, , tx, ty] = lines[0];
      for (const da of [-0.7, 0.7]) {
        const l2 = laserPath(tx, ty, a + da, 0, s.rayLen * 0.6);
        for (const [x1, y1, x2, y2] of l2) shared.G.fx.push({ k: "ray", x1, y1, x2, y2, width: 2, color: "#ffb0f0", life: 0.25, max: 0.25 });
        for (const e of onLines(l2, 99, 4)) hit(e, s.dmg * s.rayDmg * 0.6 * mult);
      }
    }
  });
  snd(900, 0.05, "sawtooth", 0.02, 0.5);
}
export function discoBall(x: number, y: number, s: Stats, life: number, mult = 1) {
  shared.G.fx.push({ k: "txt", x, y: y - 10, s: "🪩", life, max: life });
  for (let t = 0.5; t <= life; t += 0.5) after(t, () => rayBurst(x, y, s, Math.random() * 6.283, mult));
}
export function rayCrash(p: Thing, s: Stats) {
  const turn = Math.random() * 6.283;
  rayBurst(p.tx, p.ty, s, turn);
  if (s.disco) discoBall(p.tx, p.ty, s, 3); // Disco Ball
  if (s.sweep) for (let i = 1; i <= 6; i++) after(i * 0.1, () => rayBurst(p.tx, p.ty, s, turn + i * 0.3)); // Laser Sweep
}
// Bass Drop: a shockwave that shoves gummies back and stuns them for a moment
export function bassDrop(p: Thing) {
  shared.G.fx.push({ k: "ring", x: p.tx, y: p.ty, r: 230, c: "255,79,216", life: 0.5, max: 0.5 });
  shared.G.fx.push({ k: "big", s: "🔊 BASS DROP!", life: 0.8, max: 0.8 });
  shared.G.shake = Math.max(shared.G.shake, 0.3);
  snd(70, 0.4, "sine", 0.12, 0.3);
  for (const e of shared.G.en) {
    if (e.dead || Math.hypot(e.x - p.tx, e.y - p.ty) > 230 + ET[e.type].r || power(e, "noslow")) continue;
    e.d = Math.max(0, e.d - 90);
    [e.x, e.y] = posAt(e.d);
    if (!(e.stunCd > 0)) {
      e.stunT = 0.8;
      e.stunCd = 2.5;
    }
  }
}
// Steam Oven: a vent that scalds gummies and blows them backwards
export function addVent(x: number, y: number, vt: any) {
  const old = shared.G.pud.find((p) => p.vent && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = vt.time;
    return;
  }
  if (shared.G.pud.length > 90) shared.G.pud.shift();
  shared.G.pud.push({ x, y, r: vt.r, life: vt.time, max: vt.time, vent: true, slow: 0.6, back: vt.back, dps: vt.dps, acc: 0 });
}
// Fork Launcher: a fork planted in the ground. The next gummy to walk over it gets pinned (one use).
export function addTrap(x: number, y: number, pin: number) {
  if (shared.G.pud.length > 90) shared.G.pud.shift();
  shared.G.pud.push({ x, y, r: 26, life: 6, max: 6, trap: Math.max(0.8, pin), slow: 1, dps: 0, acc: 0 });
}
export function addSnow(x: number, y: number, sn: any) {
  if (shared.G.pud.some((p) => p.snow && Math.hypot(p.x - x, p.y - y) < p.r * 0.6)) return;
  if (shared.G.pud.length > 90) shared.G.pud.shift();
  shared.G.pud.push({ x, y, r: sn.r, life: sn.time, max: sn.time, snow: sn, slow: sn.slow, dps: 0, acc: 0 });
}
// Permafrost: icy ground that keeps slowing gummies (it never turns into lava)
export function addIce(x: number, y: number, ice: any) {
  const old = shared.G.pud.find((p) => p.ice && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = ice.time;
    return;
  }
  if (shared.G.pud.length > 90) shared.G.pud.shift();
  shared.G.pud.push({ x, y, r: ice.r, life: ice.time, max: ice.time, ice: true, slow: ice.slow, dps: 0, acc: 0 });
}
