import type { Stats, Tower } from "../types";
import { ET, firstIn, hit, shared, snd } from "../game";

const BEEPS = 0.9; // TWEAK ME: seconds of BEEP BEEP BEEP before the zap
const RING_SPEED = 260; // TWEAK ME: how fast the energy rings spread
const RAY_LENGTH = 450;
const ECHO_SIZE = 55; // TWEAK ME: how big each little ripple gets
const ECHO_MAX = 40; // most little ripples at once (so the game does not slow down)

// a gummy hit by a ripple sends out its own little ripple, which can do it again
const echo = (t: Tower, x: number, y: number, gen: number) => {
  const list = (t.echoes = t.echoes || []);
  if (list.length < ECHO_MAX) list.push({ x, y, r: 12, gen });
};

// Mega-Wave Robot: beeps three times, then rings ripple out (and later a laser fires too).
export function robot(t: Tower, s: Stats, dt: number) {
  const e = firstIn(t.x, t.y, s.range);
  if (e) t.ang = Math.atan2(e.y - t.y, e.x - t.x);
  if ((t.windup || 0) > 0) {
    const before = Math.ceil(t.windup! / (BEEPS / 3));
    t.windup! -= dt;
    if (t.windup! > 0 && Math.ceil(t.windup! / (BEEPS / 3)) < before) snd(1200, 0.08, "square", 0.04);
  } else if (e && t.cd <= 0) {
    t.windup = BEEPS;
    t.cd = s.rate;
    snd(1200, 0.08, "square", 0.04);
  }
  // the door opens: wait for a gummy if they all left
  if (t.windup !== undefined && t.windup <= 0 && e) {
    t.windup = undefined;
    t.flash = 0.35;
    // each ring starts a little behind the one before
    t.rings = (t.rings || []).concat(Array.from({ length: s.waves! }, (_, i) => -i * 45));
    snd(140, 0.4, "sawtooth", 0.07, 4);
    if (s.ray) {
      const dx = Math.cos(t.ang),
        dy = Math.sin(t.ang);
      for (const o of shared.G.en) {
        const along = (o.x - t.x) * dx + (o.y - t.y) * dy,
          side = Math.abs((o.y - t.y) * dx - (o.x - t.x) * dy);
        if (!o.dead && along > 0 && along < RAY_LENGTH && side < s.ray + ET[o.type].r) hit(o, s.dmg * 1.5);
      }
      shared.G.fx.push({ k: "zap", c: "#ff4fd8", x1: t.x, y1: t.y, x2: t.x + dx * RAY_LENGTH, y2: t.y + dy * RAY_LENGTH, life: 0.35, max: 0.35 });
    }
  }
  // little ripples (the ones made this frame start moving next frame)
  const old = t.echoes || [];
  t.echoes = [];
  for (const w of old) {
    const next = w.r + RING_SPEED * 0.6 * dt;
    for (const o of shared.G.en) {
      const d = Math.hypot(o.x - w.x, o.y - w.y);
      if (o.dead || d <= w.r || d > next) continue;
      hit(o, s.dmg * 0.3 ** w.gen);
      if (w.gen < s.rippleDepth!) echo(t, o.x, o.y, w.gen + 1);
    }
    w.r = next;
    if (next < ECHO_SIZE) t.echoes.push(w);
  }
  if (!t.rings) return;
  t.rings = t.rings
    .map((r) => {
      const next = r + RING_SPEED * dt;
      // hit each gummy once, as the ring sweeps past it
      for (const o of shared.G.en) {
        const d = Math.hypot(o.x - t.x, o.y - t.y);
        if (!o.dead && d > r && d <= next) {
          hit(o, s.dmg);
          echo(t, o.x, o.y, 1);
        }
      }
      return next;
    })
    .filter((r) => r < s.range);
}
