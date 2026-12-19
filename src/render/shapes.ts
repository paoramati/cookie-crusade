import type { Ctx } from "../types";
// ---------- drawing
export function rr(c: Ctx, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}
