import {
  ET,
  H,
  W,
  auraColor,
  cx,
  shared,
} from "../game";

// TWEAK ME: graphics. Bigger numbers = stronger effect. 0 turns it off.
const SHADOW = 0.34; // darkness of shadows
const GLOW = 1; // strength of glows
const sprites = new Map();
// a soft round blob of colour, fading out at the edge
export function blob(color: string) {
  let p = sprites.get(color);
  if (p) return p;
  p = document.createElement("canvas");
  p.width = p.height = 64;
  const c = p.getContext("2d")!;
  c.fillStyle = color;
  c.fillRect(0, 0, 64, 64);
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.35, "rgba(0,0,0,.65)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.globalCompositeOperation = "destination-in";
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  sprites.set(color, p);
  return p;
}
export function glow(x: number, y: number, r: number, color: string, alpha = 1) {
  const before = cx.globalAlpha;
  cx.globalAlpha = Math.min(1, alpha * GLOW);
  cx.drawImage(blob(color), x - r, y - r, r * 2, r * 2);
  cx.globalAlpha = before;
}
export function shadow(x: number, y: number, wide: number, tall: number, strength = 1) {
  const before = cx.globalAlpha;
  cx.globalAlpha = Math.min(1, SHADOW * strength * 1.6);
  cx.drawImage(blob("#140a05"), x - wide, y - tall, wide * 2, tall * 2);
  cx.globalAlpha = before;
}
export function sparkle(x: number, y: number, r: number, color: string) {
  cx.fillStyle = color;
  cx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      d = i % 2 ? r * 0.3 : r;
    cx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  cx.fill();
}
// warm lamp light in the middle, darker corners
const light = document.createElement("canvas");
light.width = W;
light.height = H;
{
  const c = light.getContext("2d")!;
  let g = c.createRadialGradient(W * 0.38, H * 0.25, 20, W * 0.45, H * 0.4, W * 0.55);
  g.addColorStop(0, "rgba(255,240,200,.22)");
  g.addColorStop(1, "rgba(255,240,200,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  g = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.66);
  g.addColorStop(0, "rgba(30,12,30,0)");
  g.addColorStop(1, "rgba(30,12,30,.38)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}
// everything that lies flat on the counter
export function drawGround() {
  cx.drawImage(light, 0, 0, W, H);
  for (const f of shared.G.fx)
    if (f.k === "splat") {
      cx.globalAlpha = Math.min(0.5, f.life / 3);
      cx.fillStyle = f.c;
      cx.beginPath();
      cx.ellipse(f.x, f.y, f.r, f.r * 0.55, 0, 0, 7);
      for (const [a, b, size] of f.dots) {
        cx.moveTo(f.x + a + size, f.y + b);
        cx.arc(f.x + a, f.y + b, size, 0, 7);
      }
      cx.fill();
      cx.globalAlpha = 1;
    }
  for (const l of shared.G.lava) glow(l.x, l.y, l.r * 1.7, "#ff7a1f", 0.4 * Math.min(1, l.life));
  for (const w of shared.G.waste) glow(w.x, w.y, w.r * 1.7, "#8dff2f", 0.35 * Math.min(1, w.life));
  for (const t of shared.G.tw) {
    const big = 1 + t.lvl * 0.1 + (t.fused ? 0.25 : 0);
    shadow(t.x + 7, t.y + 17 * big, 31 * big, 15 * big, 1.15);
    if (t.lvl >= 4 || t.fused) glow(t.x, t.y, 52 * big, auraColor(t), 0.34 + Math.sin(shared.G.t * 4 + t.id) * 0.1);
  }
  for (const e of shared.G.en) {
    const r = ET[e.type].r;
    shadow(e.x + 4, e.y + r * 0.95, r * 1.5, r * 0.7);
    if (e.burnT > 0) glow(e.x, e.y, r * 2.2, "#ff7a1f", 0.5);
    if (e.toxT > 0) glow(e.x, e.y, r * 2.2, "#8dff2f", 0.5);
    if (e.type === "boss" || ET[e.type].boss || ET[e.type].insane || e.type === "king" || e.type === "diamond")
      glow(e.x, e.y, r * 2.4, ET[e.type].col, 0.55);
  }
  // lobbed things cast a shadow that shows where they will land
  for (const p of shared.G.pr)
    if (p.k === "toast") {
      const k = Math.min(1, p.t / p.dur),
        high = Math.sin(Math.PI * k);
      shadow(p.x, p.sy + (p.ty - p.sy) * k + 12, 17 - high * 6, 8 - high * 3, 1.2 - high * 0.5);
    }
}
// streaks and glows behind everything that flies
export function drawTrails() {
  cx.lineCap = "round";
  for (const p of shared.G.pr) {
    const color =
      p.col ? p.col : p.kind === "annihilator" ? "#8dff2f" : p.kind === "metal" ? "#dfe8f5" : p.homing ? "#35a7ff" : p.slow ? "#bfe9ff" : p.kind === "laser" ? "#ff4fd8" : p.kind === "fire" || p.kind === "pepper" || p.kind === "bomber" ? "#ff7a1f" : "#ffd98a";
    if (p.k === "pel") {
      for (const [long, width, alpha] of [[34, 3, 0.3], [18, 5, 0.55]]) {
        cx.globalAlpha = alpha;
        cx.strokeStyle = color;
        cx.lineWidth = width;
        cx.beginPath();
        cx.moveTo(p.x, p.y);
        cx.lineTo(p.x - Math.cos(p.ang) * long, p.y - Math.sin(p.ang) * long);
        cx.stroke();
      }
      cx.globalAlpha = 1;
      glow(p.x, p.y, 10, color, 0.7);
    } else glow(p.x, p.y, p.kind === "fire" ? 30 : 20, color, p.kind === "fire" ? 0.85 : 0.5);
  }
  cx.lineCap = "butt";
}
