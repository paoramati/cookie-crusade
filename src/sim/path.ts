import {
  segs,
  shared,
} from "../game";

export function buildPath() {
  segs.length = 0;
  shared.PLEN = 0;
  for (let i = 0; i < shared.PATH.length - 1; i++) {
    const [x1, y1] = shared.PATH[i],
      [x2, y2] = shared.PATH[i + 1],
      l = Math.hypot(x2 - x1, y2 - y1);
    segs.push({ x1, y1, x2, y2, l, s: shared.PLEN });
    shared.PLEN += l;
  }
}
buildPath();
export function posAt(d: number) {
  for (const g of segs) {
    if (d <= g.s + g.l) {
      const t = Math.max(0, (d - g.s) / g.l);
      return [g.x1 + (g.x2 - g.x1) * t, g.y1 + (g.y2 - g.y1) * t];
    }
  }
  const g = segs[segs.length - 1];
  return [g.x2, g.y2];
}
export function distToPath(x: number, y: number) {
  let m = 1e9;
  for (const g of segs) {
    const dx = g.x2 - g.x1,
      dy = g.y2 - g.y1;
    let t = ((x - g.x1) * dx + (y - g.y1) * dy) / (g.l * g.l);
    t = Math.max(0, Math.min(1, t));
    m = Math.min(
      m,
      Math.hypot(x - (g.x1 + dx * t), y - (g.y1 + dy * t)),
    );
  }
  return m;
}
