import type { Enemy, Stats, Tower } from "../types";
import {
  ET,
  H,
  W,
  bossy,
  chill,
  firstIn,
  hit,
  perk,
  posAt,
  power,
  shared,
  snd,
} from "../game";

// Nuclear warfare: a nuke hits the whole track.
// ---- Antarctica ----
// One Antarctica: its snowman, its hailstones, its avalanche and its iceberg.
export function antarctica(t: Tower, s: Stats, dt: number) {
  const live = shared.G.en.some((e) => !e.dead);
  if (s.snowman) {
    const m = (t.sm = t.sm || { cd: 0, flash: 0 });
    m.x = t.x + 40;
    m.y = t.y + 26;
    m.budd = !!s.budd;
    m.cd -= dt;
    if (m.flash > 0) m.flash -= dt;
    if (m.cd <= 0) {
      const e = firstIn(m.x, m.y, s.srange);
      if (e) {
        m.cd = s.srate;
        m.flash = 0.2;
        shared.G.fx.push({ k: "zap", c: "#ffffff", x1: m.x, y1: m.y - 24, x2: e.x, y2: e.y, life: 0.14, max: 0.14 });
        if (s.budd) {
          // Budd throws big snowballs that splash
          for (const o of shared.G.en)
            if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= 60 + ET[o.type].r) {
              hit(o, s.sdmg * (o === e ? 1 : 0.5));
              chill(o, s.slow);
            }
          shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 60, c: "230,245,255", life: 0.3, max: 0.3 });
        } else {
          hit(e, s.sdmg);
          chill(e, s.slow);
        }
        snd(900, 0.05, "triangle", 0.03, 0.7);
      }
    }
  }
  if (!live) return;
  // hail: stones fall all over the map
  if (s.hail) {
    t.hcd = (t.hcd ?? 0) - dt;
    while (t.hcd <= 0) {
      t.hcd += s.hailEvery;
      const aimed = shared.G.en.filter((e) => !e.dead);
      const e = aimed.length && Math.random() < 0.4 ? aimed[Math.floor(Math.random() * aimed.length)] : null;
      shared.G.hail.push({
        x: e ? e.x + (Math.random() - 0.5) * 20 : 20 + Math.random() * (W - 40),
        y: e ? e.y + (Math.random() - 0.5) * 20 : 20 + Math.random() * (H - 40),
        t: 0,
        dur: 0.6,
        dmg: s.hailDmg,
        buff: s.hailBuff,
      });
    }
  }
  // avalanche: shoves everything back, stuns, and leaves snow on the track
  if (s.avalanche) {
    t.av = (t.av ?? 10) - dt;
    if (t.av <= 0) {
      t.av = s.avalanche;
      for (const e of shared.G.en) {
        if (e.dead) continue;
        hit(e, s.avDmg);
        if (e.dead) continue;
        e.d = Math.max(0, e.d - (bossy(e) ? 40 : 220));
        [e.x, e.y] = posAt(e.d);
        if (!power(e, "noslow")) {
          e.stunT = Math.max(e.stunT || 0, bossy(e) ? 0.6 : 2);
          e.stunCd = e.stunT + 1;
        }
      }
      for (let d = 20; d < shared.PLEN; d += 45) {
        const [x, y] = posAt(d);
        shared.G.ice.push({ x, y, r: 48, slow: s.avSlow, life: 10, max: 10 });
      }
      for (let i = 0; i < 80; i++)
        shared.G.fx.push({ k: "drop", x: Math.random() * W, y: Math.random() * H, vx: 80 + Math.random() * 120, vy: 60, c: i % 2 ? "#fff" : "#cdeeff", r: 5, life: 0.9, max: 0.9 });
      shared.G.fx.push({ k: "big", s: "🏔️ AVALANCHE!", life: 1.4, max: 1.4 });
      shared.G.shake = Math.max(shared.G.shake, 0.8);
      snd(70, 0.8, "sawtooth", 0.1, 0.4);
    }
  }
  // iceberg: one giant iceberg falls on the toughest gummy
  if (s.iceberg) {
    t.bg = (t.bg ?? 15) - dt;
    if (t.bg <= 0) {
      t.bg = s.iceberg;
      let target = null;
      for (const e of shared.G.en) if (!e.dead && (!target || e.hp > target.hp)) target = e;
      if (target) {
        shared.G.bergs.push({ x: target.x, y: target.y, t: 0, dur: 1.3, dmg: s.bergDmg, r: s.bergR, slow: s.bergSlow });
        shared.G.fx.push({ k: "big", s: "🧊 ICEBERG!", life: 1.4, max: 1.4 });
      }
    }
  }
}
// God of Thunder: a bolt from the sky onto one gummy, with a little splash
function skyBolt(e: Enemy, dmg: number, splash: number) {
  shared.G.fx.push({ k: "zap", c: "#fff7a8", x1: e.x + (Math.random() - 0.5) * 40, y1: -10, x2: e.x, y2: e.y, life: 0.22, max: 0.22 });
  shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: splash, c: "255,240,120", life: 0.3, max: 0.3 });
  for (const o of shared.G.en) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= splash + ET[o.type].r) hit(o, o === e ? dmg : dmg * 0.5);
}
export function godThunder(t: Tower, s: Stats, dt: number) {
  if (s.stormUp && t.sw == null) t.sw = shared.G.wave;
  if (t.cd > 0) return;
  const list = shared.G.en
    .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
    .sort((a, b) => b.d - a.d);
  if (!list.length) return;
  t.cd = s.rate;
  t.flash = 0.2;
  const first = list[0];
  if (s.slash) {
    // Stormbreaker: a slash, then three bolts. 5% stronger every round.
    const mult = Math.pow(s.stormUp, Math.max(0, shared.G.wave - t.sw)),
      a = Math.atan2(first.y - t.y, first.x - t.x);
    for (let i = 0; i < 5; i++) {
      const an = a - 0.8 + i * 0.4;
      shared.G.fx.push({ k: "zap", c: "#ffffff", x1: t.x, y1: t.y - 12, x2: t.x + Math.cos(an) * 55, y2: t.y - 12 + Math.sin(an) * 55, life: 0.18, max: 0.18 });
    }
    const rest = list.slice(1).sort((p, q) => Math.hypot(p.x - first.x, p.y - first.y) - Math.hypot(q.x - first.x, q.y - first.y));
    for (const e of [first, ...rest.slice(0, 2)]) skyBolt(e, s.dmg * mult, 45);
  } else if (s.bolts) {
    for (const e of list.slice(0, s.bolts)) skyBolt(e, s.dmg, 50);
  } else {
    shared.G.fx.push({ k: "zap", c: "#fff7a8", x1: t.x, y1: t.y - 12, x2: first.x, y2: first.y, life: 0.15, max: 0.15 });
    hit(first, s.dmg);
  }
  snd(300 + Math.random() * 200, 0.08, "sawtooth", 0.04, 0.5);
}
// The Tornado replaces the Milk Flood. Bosses go back to the start, regular gummies are wiped out.
export function tornado(s: Stats) {
  shared.G.milk = shared.modeKey === "sandbox" ? 3 : s.tornadoWait * (1 - perk("milk"));
  for (const e of [...shared.G.en]) {
    if (e.dead) continue;
    if (bossy(e)) {
      if (s.bossHalf) e.hp /= 2;
      e.d = 0;
      [e.x, e.y] = posAt(0);
      e.stunT = Math.max(e.stunT || 0, 0.6);
    } else {
      e.shieldT = 0;
      hit(e, 1e15);
    }
  }
  for (let d = 20; d < shared.PLEN; d += 60) {
    const [x, y] = posAt(d);
    shared.G.fx.push({ k: "ring", x, y, r: 46, c: "200,215,255", life: 0.8, max: 0.8 });
    shared.G.fx.push({ k: "zap", c: "#fff7a8", x1: x + (Math.random() - 0.5) * 40, y1: -10, x2: x, y2: y, life: 0.3, max: 0.3 });
  }
  shared.G.fx.push({ k: "big", s: "🌪️ TORNADO!", life: 1.4, max: 1.4 });
  shared.G.shake = 0.8;
  snd(110, 0.8, "sawtooth", 0.1, 3);
}
// Everything Antarctica drops from the sky, and the snow it leaves behind.
export function antarcticaTick(dt: number) {
  for (const t of shared.G.tw) if (t.hailT > 0) t.hailT -= dt;
  for (const h of shared.G.hail) {
    h.t += dt;
    if (h.t < h.dur) continue;
    h.done = true;
    for (const e of shared.G.en)
      if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) <= 50 + ET[e.type].r) hit(e, h.dmg);
    for (const o of shared.G.tw) if (Math.hypot(o.x - h.x, o.y - h.y) <= 30) o.hailT = h.buff;
    shared.G.fx.push({ k: "ring", x: h.x, y: h.y, r: 50, c: "200,235,255", life: 0.3, max: 0.3 });
  }
  shared.G.hail = shared.G.hail.filter((h) => !h.done);
  for (const b of shared.G.bergs) {
    b.t += dt;
    if (b.t < b.dur) continue;
    b.done = true;
    for (const e of shared.G.en) {
      if (e.dead || Math.hypot(e.x - b.x, e.y - b.y) > b.r + ET[e.type].r) continue;
      hit(e, b.dmg);
      if (e.dead || power(e, "noslow")) continue;
      e.stunT = Math.max(e.stunT || 0, bossy(e) ? 1.5 : 4);
      e.stunCd = e.stunT + 1;
    }
    // the ice stays for ever
    if (shared.G.ice.filter((p) => p.life > 1e8).length >= 6) shared.G.ice.splice(shared.G.ice.findIndex((p) => p.life > 1e8), 1);
    shared.G.ice.push({ x: b.x, y: b.y, r: b.r, slow: b.slow, life: 1e9, max: 1e9 });
    shared.G.fx.push({ k: "ring", x: b.x, y: b.y, r: b.r, c: "190,235,255", life: 0.8, max: 0.8 });
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.28,
        v = 80 + Math.random() * 200;
      shared.G.fx.push({ k: "drop", star: true, x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#ffffff" : "#9fdcff", r: 6, life: 0.9, max: 0.9 });
    }
    shared.G.shake = Math.max(shared.G.shake, 1.2);
    snd(50, 1, "sawtooth", 0.15, 0.3);
  }
  shared.G.bergs = shared.G.bergs.filter((b) => !b.done);
  for (const p of shared.G.ice) {
    p.life -= dt;
    for (const e of shared.G.en) {
      if (e.dead || power(e, "noslow") || Math.hypot(e.x - p.x, e.y - p.y) > p.r + ET[e.type].r) continue;
      if (!(e.slowT > 0) || p.slow < e.slowF) e.slowF = p.slow;
      e.slowT = Math.max(e.slowT || 0, 0.4);
    }
  }
  shared.G.ice = shared.G.ice.filter((p) => p.life > 0);
}
