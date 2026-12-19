// @ts-nocheck
import {
  ET,
  chill,
  hit,
  posAt,
  power,
  puddle,
  shared,
  wet,
} from "../game";

export function puddleTick(dt) {
  for (const p of shared.G.pud) {
    if (p.trap) {
      p.life -= dt;
      for (const e of shared.G.en)
        if (!e.dead && !power(e, "noslow") && !(e.stunCd > 0) && Math.hypot(e.x - p.x, e.y - p.y) <= p.r + ET[e.type].r) {
          e.stunT = p.trap;
          e.stunCd = p.trap + 2;
          p.life = 0; // the trap is used up
          shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "🍴 TRAP!", life: 0.7, max: 0.7 });
          break;
        }
      continue;
    }
    p.life -= dt;
    p.acc += dt;
    const tick = p.acc >= 0.25;
    for (const e of shared.G.en) {
      if (e.dead || Math.hypot(e.x - p.x, e.y - p.y) > p.r + ET[e.type].r) continue;
      if (p.back && !power(e, "noslow")) {
        e.d = Math.max(0, e.d - p.back * dt); // sliding backwards on the ice rink
        [e.x, e.y] = posAt(e.d);
      }
      if (p.snow || p.ice) chill(e, p.slow);
      else if (!p.crumb) wet(e, p.slow);
      if (p.dps && tick) hit(e, p.dps * p.acc);
    }
    if (tick) p.acc = 0;
    if (p.snow && p.life <= 0) puddle(p.x, p.y, p.snow.dps, p.snow.lavaLife); // the snow melts into lava
  }
  shared.G.pud = shared.G.pud.filter((p) => p.life > 0);
}
