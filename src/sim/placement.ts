import {
  H,
  W,
  blocked,
  distToPath,
  shared,
} from "../game";

export function valid(x: number, y: number) {
  if (x < 22 || x > W - 22 || y < 22 || y > H - 22) return false;
  if (x > 870 && y < 175) return false;
  if (distToPath(x, y) < 38) return false;
  if (blocked(x, y)) return false;
  return !shared.G.tw.some((t) => Math.hypot(t.x - x, t.y - y) < 40);
}
