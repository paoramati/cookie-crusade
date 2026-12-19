import type { Fx, Stats } from "../types";
import type { Enemy, Thing, Tower } from "../types";
import {
  ET,
  H,
  ODY_COL,
  ODY_RECIPES,
  W,
  cx,
  firstIn,
  glow,
  gummySpeed,
  hit,
  ignite,
  moneyMult,
  odyRecipe,
  odyResonance,
  odyShoot,
  posAt,
  power,
  shared,
  snd,
  st,
  t5Tick,
} from "../game";

// the Odyssey's own special power, using the same tools as the tier 5 powers
export function odyTick(t: Tower, dt: number) {
  const rc = odyRecipe(t);
  if (!rc) return;
  const speed = t.path === "speed",
    res = odyResonance(t),
    s: Stats = {
      ...(rc as any),
      every: rc.every * (speed ? Math.pow(0.8, t.lvl) : 1) * (res ? 0.6 : 1),
      t5mul: (speed ? 0.8 : 1 + 0.6 * t.lvl) * (res ? 1.5 : 1),
    };
  if (rc.own === "sun" && t.path === "power" && t.lvl >= 3) s.meteors = 16;
  if (rc === ODY_RECIPES["ice ice"]) {
    if (t.path === "power" && t.lvl >= 3) s.t5mul *= 1.4;
    if (speed && t.lvl >= 3) s.every! *= 0.5;
    permafrostTick(t, dt);
  }
  if (rc === ODY_RECIPES["zap zap"]) {
    if (t.path === "power" && t.lvl >= 3) s.t5mul *= 1.5;
    if (speed && t.lvl >= 3) s.every! *= 0.5;
    teslaTick(t, dt);
  }
  t5Tick(t, s, dt);
  if (t.dragon) dragonTick(t, dt);
  if (t.slots) slotsTick(t, dt);
  if (t.flood) floodTick(t, dt);
  const shootDt = dt * (shared.G.mb ? shared.G.mb.speed : 1);
  if (rc.own === "sun") sunShoot(t, shootDt);
  else if (rc.own) odyShoot(t, shootDt);
}
// Permafrost's tier 4 powers: Ice Age and Avalanche
function permafrostTick(t: Tower, dt: number) {
  if (t.lvl < 4 || !shared.G.running || !shared.G.en.some((e) => !e.dead)) return;
  const age = t.path === "power";
  if ((t.icecd = (t.icecd ?? 5) - dt) > 0) return;
  t.icecd = age ? 14 : 9;
  shared.G.fx.push({ k: "big", s: age ? "❄️ ICE AGE!" : "🏔️ AVALANCHE!", life: 1, max: 1 });
  shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 500, c: "143,220,255", life: 0.9, max: 0.9 });
  for (const o of shared.G.en) {
    if (o.dead) continue;
    const boss = ET[o.type].boss;
    if (age) {
      if (!power(o, "noslow")) o.stunT = Math.max(o.stunT || 0, boss ? 1 : 3);
    } else {
      o.d = Math.max(0, o.d - (boss ? 60 : 220));
      [o.x, o.y] = posAt(o.d);
    }
    shared.G.fx.push({ k: "flash", x: o.x, y: o.y, r: 45, c: "#8fdcff", life: 0.35, max: 0.35 });
  }
  shared.G.shake = Math.max(shared.G.shake, 0.5);
  snd(110, 0.7, "sawtooth", 0.1, 0.4);
}
// Tesla Titan's tier 4 powers: Titan's Wrath and Satellite Storm
function teslaTick(t: Tower, dt: number) {
  if (t.lvl < 4 || !shared.G.running || !shared.G.en.some((e) => !e.dead)) return;
  const wrath = t.path === "power";
  if ((t.zapcd = (t.zapcd ?? 5) - dt) > 0) return;
  t.zapcd = wrath ? 12 : 8;
  shared.G.fx.push({ k: "big", s: wrath ? "⚡ TITAN'S WRATH!" : "🛰️ SATELLITE STORM!", life: 1, max: 1 });
  const live = shared.G.en.filter((e) => !e.dead);
  if (wrath)
    for (const o of live) {
      shared.G.fx.push({ k: "zap", c: ODY_COL.zap, x1: o.x, y1: -40, x2: o.x, y2: o.y, life: 0.4, max: 0.4 });
      hit(o, o.max * (ET[o.type].boss ? 0.08 : 0.2));
    }
  else
    for (const o of live.sort((a, b) => b.hp - a.hp).slice(0, 5)) {
      shared.G.fx.push({ k: "ray", x1: o.x, y1: -40, x2: o.x, y2: o.y, width: 20, color: "#ff2b4e", life: 0.5, max: 0.5 });
      shared.G.fx.push({ k: "flash", x: o.x, y: o.y, r: 90, c: "#ff2b4e", life: 0.35, max: 0.35 });
      hit(o, 250 * shared.G.hpMul);
    }
  shared.G.shake = Math.max(shared.G.shake, 0.6);
  snd(200, 0.6, "sawtooth", 0.1, 4);
}
// Plasma Dragon: flies from the end of the path back to the start, melting each gummy it passes once
function dragonTick(t: Tower, dt: number) {
  const g = t.dragon;
  g!.d -= (shared.PLEN / 3.2) * dt;
  if (g!.d < -120) {
    t.dragon = null;
    return;
  }
  const [x, y] = posAt(Math.max(0, g!.d));
  for (const o of [...shared.G.en]) {
    if (o.dead || g!.seen.has(o) || o.d < g!.d - 40) continue;
    g!.seen.add(o);
    o.meltT = 3;
    shared.G.fx.push({ k: "flash", x: o.x, y: o.y, r: 55, c: "#d14dff", life: 0.35, max: 0.35 });
    ignite(o, 15 * shared.G.hpMul, 3);
    hit(o, o.max * Math.min(0.6, 0.25 * g!.mul) * (ET[o.type].boss ? 0.4 : 1));
  }
  shared.G.fx.push({ k: "dragon", x, y, d: Math.max(0, g!.d), life: 0.07, max: 0.07 });
}
export function drawDragon(f: Enemy) {
  cx.save();
  cx.globalAlpha = 1;
  cx.lineWidth = 3;
  cx.strokeStyle = "#2b0738";
  // body: a chain of scales following the path behind the head
  for (let i = 9; i >= 1; i--) {
    const [bx, by] = posAt(f.d + i * 19),
      wob = Math.sin(shared.G.t * 9 - i) * 7;
    cx.fillStyle = i % 2 ? "#c22bff" : "#8a12c4";
    cx.beginPath();
    cx.arc(bx, by + wob, 22 - i * 1.6, 0, 7);
    cx.fill();
    cx.stroke();
  }
  const [nx, ny] = posAt(f.d + 25);
  cx.translate(f.x, f.y);
  cx.rotate(Math.atan2(f.y - ny, f.x - nx));
  glow(10, 0, 90, "#d14dff", 0.6);
  // wings
  const flap = Math.sin(shared.G.t * 10) * 0.35;
  for (const side of [-1, 1]) {
    cx.save();
    cx.rotate(side * flap);
    cx.fillStyle = "rgba(243,184,255,.85)";
    cx.beginPath();
    cx.moveTo(-10, side * 16);
    cx.lineTo(-35, side * 90);
    cx.quadraticCurveTo(-45, side * 55, -62, side * 66);
    cx.quadraticCurveTo(-60, side * 35, -78, side * 36);
    cx.lineTo(-38, side * 10);
    cx.closePath();
    cx.fill();
    cx.stroke();
    cx.restore();
  }
  // plasma breath
  for (let i = 0; i < 6; i++) {
    const r = 9 + i * 4;
    cx.fillStyle = i % 2 ? "rgba(209,77,255,.6)" : "rgba(243,184,255,.6)";
    cx.beginPath();
    cx.arc(48 + i * 17, Math.sin(shared.G.t * 14 + i) * (4 + i * 2), r, 0, 7);
    cx.fill();
  }
  // head, horns, eyes
  cx.fillStyle = "#c22bff";
  cx.beginPath();
  cx.ellipse(8, 0, 38, 26, 0, 0, 7);
  cx.fill();
  cx.stroke();
  for (const side of [-1, 1]) {
    cx.fillStyle = "#f3b8ff";
    cx.beginPath();
    cx.moveTo(-10, side * 20);
    cx.lineTo(-38, side * 42);
    cx.lineTo(4, side * 24);
    cx.closePath();
    cx.fill();
    cx.stroke();
    cx.fillStyle = "#ffe14a";
    cx.beginPath();
    cx.arc(20, side * 11, 6, 0, 7);
    cx.fill();
    cx.stroke();
  }
  cx.restore();
}
// Jackpot: the reels spin, stop one by one, and three 7s blows up every gummy
function slotsTick(t: Tower, dt: number) {
  const m = t.slots;
  m!.time += dt;
  if (m!.time > 3.6) {
    t.slots = null;
    return;
  }
  if (!m!.done && m!.time >= 2.3) {
    m!.done = true;
    shared.G.fx.push({ k: "big", s: m!.win ? "🎰 JACKPOT!!!" : "🎰 So close!", life: 1.2, max: 1.2 });
    for (const o of [...shared.G.en]) {
      if (o.dead) continue;
      shared.G.fx.push({ k: "flash", x: o.x, y: o.y, r: m!.win ? 75 : 35, c: "#ffcf1f", life: 0.4, max: 0.4 });
      hit(o, m!.win ? (ET[o.type].boss ? o.max * 0.3 : o.max * 10) : o.max * (ET[o.type].boss ? 0.03 : 0.08));
    }
    shared.G.coins += (m!.win ? 777 : 77) * moneyMult();
    shared.G.shake = Math.max(shared.G.shake, m!.win ? 0.9 : 0.3);
    snd(m!.win ? 880 : 220, 0.7, "square", 0.08, m!.win ? 3 : 0.5);
  }
  shared.G.fx.push({ k: "slots", time: m!.time, reels: m!.reels, life: 0.07, max: 0.07 });
}
export function drawSlots(f: Fx) {
  const spin = ["7", "🍒", "🍋", "🔔", "🍪"],
    x = W / 2 - 135,
    y = 46;
  cx.save();
  cx.globalAlpha = 1;
  cx.fillStyle = "#c8102e";
  cx.strokeStyle = "#ffcf1f";
  cx.lineWidth = 6;
  cx.beginPath();
  cx.rect(x, y, 270, 110);
  cx.fill();
  cx.stroke();
  cx.textAlign = "center";
  cx.textBaseline = "middle";
  for (let i = 0; i < 3; i++) {
    const stopped = f.time >= 0.9 + i * 0.7,
      sym = stopped ? f.reels[i] : spin[Math.floor(f.time * 14 + i * 2) % spin.length];
    cx.fillStyle = "#fff";
    cx.fillRect(x + 15 + i * 84, y + 15, 72, 80);
    cx.fillStyle = "#c8102e";
    cx.font = sym === "7" ? '62px "Lilita One", sans-serif' : "48px sans-serif";
    cx.fillText(sym, x + 51 + i * 84, y + 57);
  }
  cx.restore();
}
// Poison: sick gummies lose health and pass it on. Dizzy gummies walk backwards for a bit.
export function infect(e: Enemy, dps: number, time: number) {
  if (e.dead || !dps) return;
  if (!(e.sickT > 0)) e.sickD = 0;
  e.sickT = Math.max(time, e.sickT || 0);
  e.sickD = Math.max(dps, e.sickD);
}
export function confuse(e: Enemy, time: number) {
  if (e.dead || e.dizzyCd > shared.G.t || power(e, "noslow")) return;
  e.dizzyCd = shared.G.t + 6; // then they get a break, so they can't be dizzy forever
  e.dizzyT = ET[e.type].boss ? time * 0.4 : time;
}
export function sickTick(e: Enemy, dt: number) {
  if (e.dizzyT > 0) e.dizzyT -= dt;
  if (!(e.sickT > 0)) return;
  e.sickT -= dt;
  if (!(e.shieldT > 0)) e.hp -= e.sickD * dt;
  if ((e.sneeze = (e.sneeze ?? 0.5) - dt) > 0) return;
  e.sneeze = 0.5;
  if (e.sickT < 0.6) return;
  for (const o of shared.G.en)
    if (!o.dead && o !== e && !(o.sickT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= 70 + ET[o.type].r) {
      infect(o, e.sickD, e.sickT); // they catch what is left of it, so it dies out in the end
      shared.G.fx.push({ k: "zap", c: "#9dff3d", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
    }
}
function floodTick(t: Tower, dt: number) {
  t.flood!.time += dt;
  if (t.flood!.time > 3.5) {
    t.flood = null;
    return;
  }
  shared.G.fx.push({ k: "flood", time: t.flood!.time, life: 0.07, max: 0.07 });
}
export function drawFlood(f: Fx) {
  const rise = Math.min(1, f.time / 0.6, (3.5 - f.time) / 0.8),
    top = H * (1 - rise);
  cx.save();
  cx.globalAlpha = 0.42;
  cx.fillStyle = "#6fd000";
  cx.beginPath();
  cx.moveTo(0, H);
  for (let x = 0; x <= W + 30; x += 30) cx.lineTo(x, top + Math.sin(x * 0.02 + shared.G.t * 3) * 16);
  cx.lineTo(W + 30, H);
  cx.closePath();
  cx.fill();
  cx.globalAlpha = 0.65;
  cx.fillStyle = "#d8ff8a";
  for (let i = 0; i < 16; i++) {
    const y = H - ((shared.G.t * (50 + i * 7) + i * 97) % (H - top + 1));
    cx.beginPath();
    cx.arc((i * 173) % W, y, 6 + (i % 4) * 4, 0, 7);
    cx.fill();
  }
  cx.restore();
}
// Sun Core's own shot: a big fireball that explodes and leaves a fire puddle
function sunShoot(t: Tower, dt: number) {
  const L = t.lvl,
    pow = t.path === "power",
    spd = t.path === "speed";
  if (shared.G.running && shared.G.en.some((e) => !e.dead)) {
    // Supernova: the sun explodes
    if (pow && L >= 4 && (t.novacd = (t.novacd ?? 6) - dt) <= 0) {
      t.novacd = 12;
      shared.G.fx.push({ k: "big", s: "☀️ SUPERNOVA!", life: 1, max: 1 });
      shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 500, c: "255,176,46", life: 0.9, max: 0.9 });
      for (const o of [...shared.G.en])
        if (!o.dead) {
          shared.G.fx.push({ k: "flash", x: o.x, y: o.y, r: 50, c: "#ffb020", life: 0.35, max: 0.35 });
          hit(o, o.max * (ET[o.type].boss ? 0.1 : 0.25));
        }
      shared.G.shake = Math.max(shared.G.shake, 0.6);
      snd(90, 0.7, "sawtooth", 0.12, 0.3);
    }
    // Solar Wind: blow gummies in reach backwards
    if (spd && L >= 3 && (t.windcd = (t.windcd ?? 3) - dt) <= 0) {
      t.windcd = 6;
      const reach = st(t).range;
      for (const o of shared.G.en)
        if (!o.dead && Math.hypot(o.x - t.x, o.y - t.y) <= reach) {
          o.d = Math.max(0, o.d - (ET[o.type].boss ? 40 : 140));
          [o.x, o.y] = posAt(o.d);
        }
      shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: reach, c: "255,215,64", life: 0.7, max: 0.7 });
      snd(400, 0.5, "triangle", 0.06, 0.5);
    }
  }
  t.cd -= dt;
  if (t.cd > 0) return;
  shared.AIM = t.target || "first";
  const s = st(t),
    first = firstIn(t.x, t.y, s.range);
  if (!first) return;
  t.cd = spd ? (L >= 4 ? 0.22 : L >= 1 ? 0.26 : 0.4) : 0.8;
  t.flash = 0.2;
  t.shots = (t.shots || 0) + 1;
  const giant = pow && L >= 2 && t.shots % 3 === 0,
    mul = 3.5 * (pow && L >= 1 ? 1.6 : 1) * (pow && L >= 4 ? 2 : 1) * (giant ? 3 : 1),
    n = spd && L >= 4 ? 6 : spd && L >= 2 ? 2 : 1,
    near = shared.G.en.filter((o) => !o.dead && o !== first && Math.hypot(o.x - t.x, o.y - t.y) <= s.range),
    targets = [first, ...near].slice(0, n);
  for (let i = 0; i < n; i++) {
    const e = targets[i % targets.length],
      dist = Math.hypot(e.x - t.x, e.y - t.y),
      dur = Math.max(0.3, dist / 320),
      [tx, ty] = posAt(e.d + ET[e.type].spd * gummySpeed() * (e.slowT > 0 ? e.slowF : 1) * dur);
    shared.G.pr.push({ k: "toast", kind: "fire", lava: 8 * shared.G.hpMul, burn: s.burn, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx, ty, t: 0, dur, dmg: s.dmg * mul, splash: giant ? 210 : 120, rot: 0 });
  }
  shared.G.fx.push({ k: "flash", x: t.x, y: t.y - 14, r: giant ? 55 : 30, c: "#ffb020", life: 0.12, max: 0.12 });
  snd(200, 0.12, "sawtooth", 0.05, 1.5);
}
