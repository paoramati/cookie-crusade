// @ts-nocheck
import {
  ET,
  shared,
} from "../game";

// which gummy a gadget goes for (the Aim button changes it)
export const AIMS = ["first", "last", "strong", "weak"],
  AIM_NAMES = { first: "First", last: "Last", strong: "Strongest", weak: "Weakest" };
shared.AIM = "first";

export const better = (e, b) => (shared.AIM === "last" ? e.d < b.d : shared.AIM === "strong" ? e.hp > b.hp : shared.AIM === "weak" ? e.hp < b.hp : e.d > b.d);
export function firstIn(x, y, r) {
  let b = null;
  for (const e of shared.G.en) {
    if (e.dead) continue;
    if (
      Math.hypot(e.x - x, e.y - y) <= r + ET[e.type].r &&
      (!b || better(e, b))
    )
      b = e;
  }
  return b;
}
