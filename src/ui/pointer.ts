import {
  H,
  W,
  cv,
} from "../game";

export function toL(e: PointerEvent) {
  const r = cv.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H,
  };
}
// ---------- touch placement: drag a gadget out of the shop, or pick one and
// press, slide and let go on the board. The ghost floats above the fingertip
// so you can see where it will land. Mouse play is unchanged.
export const LIFT = 60; // css pixels the ghost floats above a fingertip
export function aimAt(e: PointerEvent, lift: number) {
  const r = cv.getBoundingClientRect(),
    k = W / r.width,
    x = (e.clientX - r.left) * k,
    y = (e.clientY - r.top - lift) * k;
  const fingerOn =
    e.clientX >= r.left &&
    e.clientX <= r.right &&
    e.clientY >= r.top &&
    e.clientY <= r.bottom + lift;
  return fingerOn && x >= 0 && x <= W && y >= 0 && y <= H ? { x, y } : null;
}
