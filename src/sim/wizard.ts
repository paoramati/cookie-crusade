import type { Stats, Tower } from "../types";
import { ET, firstIn, hit, posAt, shared, snd } from "../game";

const ROLL_SPEED = 110; // TWEAK ME: how fast the tornado rolls

// Salt and Pepper Wizard: casts tornadoes that roll backwards along the path, chopping as they go.
export function wizard(t: Tower, s: Stats, dt: number) {
  const nados = (t.nados = t.nados || []);
  const e = firstIn(t.x, t.y, s.range);
  if (e) t.ang = Math.atan2(e.y - t.y, e.x - t.x);
  if (e && t.cd <= 0) {
    t.cd = s.rate;
    t.flash = 0.2;
    for (let i = 0; i < s.twisters!; i++) nados.push({ d: e.d + 30 + i * 90, left: s.roll!, tick: 0 });
    snd(300, 0.3, "sine", 0.04, 3);
  }
  for (const n of nados) {
    n.d -= ROLL_SPEED * dt;
    n.left -= ROLL_SPEED * dt;
    n.tick -= dt;
    if (n.tick > 0) continue;
    n.tick = 0.2;
    const [x, y] = posAt(Math.max(0, n.d));
    for (const o of shared.G.en) if (!o.dead && Math.hypot(o.x - x, o.y - y) <= s.width! + ET[o.type].r) hit(o, s.dmg);
  }
  t.nados = nados.filter((n) => n.left > 0 && n.d > 0);
}
