import type { Ctx } from "../types";
import {
  DECOR,
  DECOR_FLAT,
  DECOR_SIZE,
  DECOR_UP,
  H,
  MAPS,
  MAP_BIG,
  MAP_DECOR,
  S,
  SMALL_DECOR,
  W,
  buildPath,
  dE,
  distToPath,
  putGiant,
  rr,
  shared,
} from "../game";

// is this spot covered by something big?
export const blocked = (x: number, y: number) =>
  shared.OBST.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 20);
function drawDecor(c: Ctx) {
  shared.OBST = [];
  const set = (MAP_DECOR[shared.mapKey] || []).map(([n, c]) => [n, Math.round((c as number) * SMALL_DECOR)]);
  if (!set) return;
  let seed = 11;
  for (const ch of shared.mapKey) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280,
    placed: any[] = [],
    put = (name: string, x: number, y: number, size: number) => {
      c.save();
      c.translate(x, y);
      if (!DECOR_FLAT.has(name))
        dE(c, 2 * size, 9 * size, 11 * size, 4 * size, "rgba(0,0,0,.16)");
      if (!DECOR_UP.has(name)) c.rotate(r() * 6.283);
      c.scale(size, size);
      DECOR[name](c, r);
      c.restore();
    };
  // the big ones first, close to the road so they take up good gadget spots
  for (const [name, count, scale] of MAP_BIG[shared.mapKey] || [])
    for (let n = 0; n < (count as number); n++) {
      const rad = (DECOR_SIZE[name] || 12) * scale * 0.9;
      for (let tries = 0; tries < 120; tries++) {
        const edge = rad * 0.5 + 20,
  x = edge + r() * (W - 2 * edge),
  y = edge + r() * (H - 2 * edge),
          d = distToPath(x, y);
        if (
          d < rad + 32 ||
          (tries < 80 && d > rad + 90) ||
          (x > 790 && y < 200) ||
          shared.OBST.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + rad + 8)
        )
          continue;
        shared.OBST.push({ x, y, r: rad });
        putGiant(c, name, x, y, scale, rad, r);
        break;
      }
    }
  // then the little ones fill the gaps
  for (const [name, count] of set)
    for (let n = 0; n < (count as number); n++)
      for (let tries = 0; tries < 50; tries++) {
        const x = 22 + r() * (W - 44),
          y = 22 + r() * (H - 44);
        if (
          distToPath(x, y) < 50 ||
          shared.OBST.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 16) ||
          placed.some(([px, py]) => Math.hypot(px - x, py - y) < 40)
        )
          continue;
        placed.push([x, y]);
        put(name as string, x, y, 0.85 + r() * 0.4);
        break;
      }
}
export const bg = document.createElement("canvas");
bg.width = W * S;
bg.height = H * S;
function drawBg() {
  const c = bg.getContext("2d")!,
    theme = MAPS[shared.mapKey];
  c.setTransform(S, 0, 0, S, 0, 0);
  const ts = 40;
  for (let y = 0; y < H; y += ts)
    for (let x = 0; x < W; x += ts) {
      c.fillStyle = theme.tiles[((x + y) / ts) % 2];
      c.fillRect(x, y, ts, ts);
    }
  c.strokeStyle = theme.grid || (shared.mapKey === "space" ? "rgba(150,160,255,.18)" : shared.mapKey === "volcano" ? "rgba(255,140,60,.18)" : "rgba(255,255,255,.6)");
  c.lineWidth = 2;
  for (let x = 0; x <= W; x += ts) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, H);
    c.stroke();
  }
  for (let y = 0; y <= H; y += ts) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(W, y);
    c.stroke();
  }
  const trace = () => {
    c.beginPath();
    shared.PATH.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  c.lineJoin = "round";
  c.lineCap = "round";
  c.save();
  c.translate(0, 6);
  trace();
  c.strokeStyle = "rgba(0,0,0,.16)";
  c.lineWidth = 58;
  c.stroke();
  c.restore();
  trace();
  c.strokeStyle = theme.road[0];
  c.lineWidth = 58;
  c.stroke();
  trace();
  c.strokeStyle = theme.road[1];
  c.lineWidth = 50;
  c.stroke();
  trace();
  c.strokeStyle = theme.road[2];
  c.lineWidth = 30;
  c.stroke();
  trace();
  c.setLineDash([3, 37]);
  c.strokeStyle = "rgba(120,70,30,.35)";
  c.lineWidth = 36;
  c.stroke();
  c.setLineDash([]);
  let sd = 7;
  const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  const cols = ["#e2453c", "#f6c744", "#8e5bd6", "#4f9be6", "#fff"];
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W,
      y = rnd() * H;
    if (distToPath(x, y) < 40) continue;
    c.save();
    c.translate(x, y);
    c.rotate(rnd() * 6);
    c.fillStyle = cols[i % 5];
    rr(c, -4, -1.5, 8, 3, 1.5);
    c.fill();
    c.restore();
  }
  drawDecor(c);
}
export function loadMap(key: string) {
  shared.mapKey = key;
  shared.PATH = MAPS[key].path;
  buildPath();
  drawBg();
}
drawBg();
