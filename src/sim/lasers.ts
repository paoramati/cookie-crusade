import type { Enemy, Stats, Tower } from "../types";
import {
  ET,
  H,
  W,
  addPuddle,
  chill,
  hit,
  ignite,
  poison,
  posAt,
  power,
  puddle,
  shared,
  snd,
  waste,
  wet,
} from "../game";

export function nuke(t: Tower, s: Stats, dt: number) {
  if (t.nuke > 0) t.nuke -= dt;
  if (t.nuke > 0 || !shared.G.en.some((e) => !e.dead)) return;
  t.nuke = s.nukeEvery;
  for (const e of shared.G.en) {
    if (e.dead) continue;
    poison(e, s.toxic, s.weak, 6);
    hit(e, s.nukeDmg);
  }
  for (let d = 20; d < shared.PLEN; d += 70) {
    const [x, y] = posAt(d);
    shared.G.fx.push({ k: "ring", x, y, r: 60, c: "160,255,60", life: 0.9, max: 0.9 });
    waste(x, y, s.toxic, s.weak);
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28,
        v = 60 + Math.random() * 140;
      shared.G.fx.push({ k: "drop", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#ffd23f" : "#8dff2f", r: 5, life: 0.8, max: 0.8 });
    }
  }
  shared.G.fx.push({ k: "big", s: "☢️ NUKE! ☢️", life: 1.4, max: 1.4 });
  shared.G.shake = 1;
  snd(60, 1, "sawtooth", 0.14, 0.3);
}
// A laser line that can bounce off the walls. Gives back its straight pieces.
export function laserPath(x: number, y: number, ang: number, bounces: number, length?: number) {
  const lines = [];
  let dx = Math.cos(ang),
    dy = Math.sin(ang);
  for (let i = 0; i <= bounces; i++) {
    const tx = dx > 0 ? (W - x) / dx : dx < 0 ? -x / dx : 1e9,
      ty = dy > 0 ? (H - y) / dy : dy < 0 ? -y / dy : 1e9,
      d = Math.max(0, Math.min(tx, ty, length || 1e9)),
      nx = x + dx * d,
      ny = y + dy * d;
    lines.push([x, y, nx, ny]);
    if (length) break;
    if (tx <= ty) dx = -dx;
    if (ty <= tx) dy = -dy;
    x = nx;
    y = ny;
  }
  return lines;
}
// Every gummy touching those lines, up to a limit.
export function onLines(lines: any[], limit: number, wide: number): Enemy[] {
  const found = new Set<Enemy>();
  for (const [x1, y1, x2, y2] of lines) {
    const l = Math.hypot(x2 - x1, y2 - y1) || 1,
      dx = (x2 - x1) / l,
      dy = (y2 - y1) / l;
    for (const e of shared.G.en) {
      if (e.dead || found.size >= limit) continue;
      const along = (e.x - x1) * dx + (e.y - y1) * dy,
        side = Math.abs((e.y - y1) * dx - (e.x - x1) * dy);
      if (along > 0 && along < l && side < ET[e.type].r + wide) found.add(e);
    }
  }
  return found as unknown as Enemy[];
}
// TWEAK ME: the Laser Pointer was too strong, so every laser hit does 30% less. 1 means no nerf.
const LASER_NERF = 0.7;
function laserHit(e: Enemy, s: Stats, dmg: number) {
  dmg *= LASER_NERF;
  let soaked = false;
  if (s.wet) {
    soaked = e.wetT > 0;
    wet(e, s.slow);
    if (soaked) dmg *= s.wetBonus;
  } else if (s.slow) chill(e, s.slow);
  if (s.pull && !power(e, "noslow")) {
    // Undertow: the beam drags the gummy backwards
    e.d = Math.max(0, e.d - s.pull * (ET[e.type].boss ? 0.4 : 1));
    [e.x, e.y] = posAt(e.d);
  }
  if (s.flood) addPuddle(e.x, e.y, s.flood);
  if (s.refract && soaked) {
    // Refraction: a soaked gummy bends the beam on to the closest other gummy
    let best = null,
      bd = 160;
    for (const o of shared.G.en) {
      const d = Math.hypot(o.x - e.x, o.y - e.y);
      if (!o.dead && o !== e && d < bd) {
        bd = d;
        best = o;
      }
    }
    if (best) {
      shared.G.fx.push({ k: "zap", c: "#35b8ff", x1: e.x, y1: e.y, x2: best.x, y2: best.y, life: 0.1, max: 0.1 });
      wet(best, s.slow);
      hit(best, dmg * 0.7);
    }
  }
  if (s.shatter && e.stunT > 0) dmg *= s.shatter; // frozen gummies shatter
  if (s.stunChance && !power(e, "noslow") && !(e.stunCd > 0) && Math.random() < s.stunChance) {
    e.stunT = 0.8;
    e.stunCd = 3;
  }
  if (!s.slow && !s.wet) e.shockT = 0.6; // electric laser: shocked gummies can combo!
  ignite(e, s.burn);
  hit(e, dmg);
}
export function laserPointer(t: Tower, s: Stats) {
  // Demolition demise: lava over the whole track
  if (s.demise && !(t.demise > shared.G.t) && shared.G.en.some((e) => !e.dead)) {
    t.demise = shared.G.t + 4;
    for (let d = 20; d < shared.PLEN; d += 55) {
      const [x, y] = posAt(d);
      puddle(x, y, s.demise, 4.2);
    }
    shared.G.shake = Math.max(shared.G.shake, 0.4);
    snd(70, 0.7, "sawtooth", 0.09, 0.5);
  }
  const list = shared.G.en
    .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
    .sort((a, b) => b.d - a.d);
  if (!list.length) {
    t.hot = 0;
    t.lock = null;
    return;
  }
  t.cd = s.rate;
  // staying on the same gummy heats the beam up
  t.hot = t.lock === list[0].id ? (t.hot || 0) + s.rate : 0;
  t.lock = list[0].id;
  t.ang = Math.atan2(list[0].y - t.y, list[0].x - t.x);
  const boost = Math.min(s.heat, 1 + t.hot * 1.5),
    ray = (x1: number, y1: number, x2: number, y2: number, width: number, color: string) =>
      shared.G.fx.push({ k: "ray", x1, y1, x2, y2, width, color, life: s.rate + 0.02, max: s.rate + 0.02 });
  const shoot = (lines: any[], limit: number, width: any, color: string) => {
    for (const l of lines) ray(...(l as [number, number, number, number]), width, color);
    return onLines(lines, limit, width);
  };
  if (s.directions && s.oneBeam) {
    // Rainbow Ray: all the beams squeeze into ONE giant rainbow beam
    const lines = laserPath(t.x, t.y, t.ang, s.bounces),
      RB = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
    RB.forEach((c, i) => {
      for (const l of lines) ray(...(l as [number, number, number, number]), 14 - i * 2, c);
    });
    for (const e of onLines(lines, 99, 12)) laserHit(e, s, s.dmg);
  } else if (s.directions) {
    // Laser frenzy: every direction, all bouncing
    t.spin = (t.spin || 0) + 0.045;
    const struck = new Set<Enemy>();
    for (let i = 0; i < s.directions; i++) {
      const lines = laserPath(t.x, t.y, t.spin + (i * 6.283) / s.directions, s.bounces);
      for (const e of shoot(lines, 99, 3, s.color2 ? (i % 2 ? s.color2 : s.color) : i % 2 ? "#ff2b4e" : "#ff4fd8")) struck.add(e);
    }
    for (const e of struck) laserHit(e, s, s.dmg);
  } else if (s.bounces) {
    for (const target of list.slice(0, s.beams)) {
      const lines = laserPath(t.x, t.y, Math.atan2(target.y - t.y, target.x - t.x), s.bounces);
      for (const e of shoot(lines, s.pierce, 3, "#35e0ff")) laserHit(e, s, s.dmg);
    }
  } else if (s.endlessPierce) {
    // Fire ray: three lasers join into one giant beam
    const fx = t.x + Math.cos(t.ang) * 42,
      fy = t.y + Math.sin(t.ang) * 42;
    for (const turn of [-2.2, 0, 2.2])
      ray(t.x + Math.cos(t.ang + turn) * 26, t.y + Math.sin(t.ang + turn) * 26, fx, fy, 3, "#ffb02e");
    const lines = laserPath(fx, fy, t.ang, 0);
    for (const e of shoot(lines, 999, 6 + boost * 1.5, "#ff6a1f")) laserHit(e, s, s.dmg * boost);
    shared.G.fx.push({ k: "drop", x: fx, y: fy, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, c: "#ffd23f", r: 4, life: 0.3, max: 0.3 });
  } else {
    list.slice(0, s.beams).forEach((e, i) => {
      // auto lasers fire from little drones beside the pointer
      const a = shared.G.t * 2 + i * 3.14,
        x = i ? t.x + Math.cos(a) * 30 : t.x,
        y = i ? t.y + Math.sin(a) * 22 : t.y - 4;
      ray(x, y, e.x, e.y, 1 + boost * 0.7, s.color || "#ff2b4e");
      laserHit(e, s, s.dmg * boost);
    });
  }
  snd(1500 + boost * 80, 0.04, "sine", 0.012, 1.1);
}
