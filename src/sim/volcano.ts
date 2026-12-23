import type { Stats, Tower } from "../types";
import { ET, firstIn, hit, posAt, shared, snd } from "../game";

const WIND_UP = 0.6; // TWEAK ME: seconds it shakes and glows before popping
const FLY = 0.7; // seconds a loaf is in the air
const ROLL_SPEED = 150; // TWEAK ME: how fast the bowling loaf rolls

const squash = (x: number, y: number, r: number, dmg: number) => {
  for (const o of shared.G.en) if (!o.dead && Math.hypot(o.x - x, o.y - y) <= r + ET[o.type].r) hit(o, dmg);
};

// Bread Volcano: shake, POP, and a giant loaf squashes gummies. Upgrades add slices and a rolling loaf.
export function volcano(t: Tower, s: Stats, dt: number) {
  const bread = (t.bread = t.bread || []);
  const e = firstIn(t.x, t.y, s.range);
  if (e) t.ang = Math.atan2(e.y - t.y, e.x - t.x);
  if ((t.windup || 0) > 0) t.windup! -= dt;
  else if (e && t.cd <= 0) {
    t.windup = WIND_UP;
    t.cd = s.rate;
    snd(80, 0.6, "sawtooth", 0.05, 2);
  }
  // the pop: wait for a gummy if they all left
  if (t.windup !== undefined && t.windup <= 0 && e) {
    t.windup = undefined;
    t.flash = 0.25;
    bread.push({ k: "loaf", x0: t.x, y0: t.y - 20, x1: e.x, y1: e.y, d: e.d, age: 0 });
    snd(220, 0.3, "square", 0.06, 3);
  }
  const more: typeof bread = [];
  for (const b of bread) {
    b.age += dt;
    if (b.k === "roll") {
      b.d -= ROLL_SPEED * dt;
      [b.x1, b.y1] = posAt(Math.max(0, b.d));
      if (b.age >= b.next!) {
        b.next! += 0.25;
        squash(b.x1, b.y1, 30, s.dmg * 0.25);
      }
      if (b.age < b.life! && b.d > 0) more.push(b);
    } else if (b.age < FLY) more.push(b);
    else if (b.k === "slice") squash(b.x1, b.y1, 24, s.dmg * 0.3);
    else {
      squash(b.x1, b.y1, s.width!, s.dmg);
      shared.G.fx.push({ k: "ring", x: b.x1, y: b.y1, r: s.width!, c: "255,170,60", life: 0.4, max: 0.4 });
      shared.G.fx.push({ k: "txt", x: b.x1, y: b.y1 - 24, s: "SQUASH!", life: 0.7, max: 0.7 });
      shared.G.shake = Math.max(shared.G.shake, 0.25);
      snd(70, 0.3, "triangle", 0.1, 0.5);
      for (let i = 0; i < s.slices!; i++) {
        const a = (i / s.slices!) * 6.283;
        more.push({ k: "slice", x0: b.x1, y0: b.y1, x1: b.x1 + Math.cos(a) * 80, y1: b.y1 + Math.sin(a) * 80, d: 0, age: 0 });
      }
      if (s.roll) more.push({ k: "roll", x0: b.x1, y0: b.y1, x1: b.x1, y1: b.y1, d: b.d, age: 0, next: 0, life: s.roll / ROLL_SPEED });
    }
  }
  t.bread = more;
}
