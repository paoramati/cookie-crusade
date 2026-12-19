import type { Tower } from "../types";
import {
  EXTRAS,
  PLATE,
  THEME,
  auraColor,
  baseOf,
  cx,
  glow,
  shared,
  sparkle,
  star,
  tierOf,
} from "../game";

// tier 5: a rainbow crown of light
function drawSuper(t: Tower) {
  const hues = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
  glow(0, -10, 74, "#ffffff", 0.35);
  for (let i = 0; i < 6; i++) {
    const a = shared.G.t * 2.2 + i * 1.047,
      x = Math.cos(a) * 52,
      y = Math.sin(a) * 27 - 6;
    glow(x, y, 15, hues[i], 0.8);
    sparkle(x, y, 7, hues[i]);
    cx.strokeStyle = hues[i];
    cx.lineWidth = 3;
    cx.beginPath();
    cx.ellipse(0, -6, 52, 27, 0, shared.G.t * 2.2 + i * 1.047 - 0.9, shared.G.t * 2.2 + i * 1.047);
    cx.stroke();
  }
}
// the parts bolted on top
export function drawDetail(t: Tower) {
  const tier = tierOf(t);
  if (!tier) return;
  const parts = EXTRAS[baseOf(t.type)];
  if (!parts) return;
  cx.save();
  // tall parts go first so the ones near the front stay on top
  for (let i = tier - 1; i >= 0; i--) parts[i](t);
  if (t.lvl >= 5) drawSuper(t);
  cx.restore();
}
export function drawPlate(t: Tower) {
  cx.fillStyle = THEME[t.path!] && t.lvl > 1 ? THEME[t.path!].color : PLATE[t.lvl - 1];
  cx.strokeStyle = "#4a2c17";
  cx.lineWidth = 2;
  // More spikes on the plate for every level.
  star(t.x, t.y, 4 + t.lvl * 3, 22 + t.lvl * 4, 19 + t.lvl * 2, 0);
  cx.fill();
  cx.stroke();
}
export function drawAura(t: Tower) {
  const pulse = Math.sin(shared.G.t * 5) * 4;
  cx.save();
  cx.fillStyle = auraColor(t);
  cx.globalAlpha = 0.35;
  cx.beginPath();
  cx.arc(t.x, t.y, 44 + pulse, 0, 7);
  cx.fill();
  cx.globalAlpha = 0.8;
  star(t.x, t.y, 8, 48 + pulse, 28, shared.G.t * 1.5);
  cx.fill();
  cx.restore();
}
export function drawSparks(t: Tower) {
  for (let i = 0; i < 4; i++) {
    const a = shared.G.t * 3 + (i * Math.PI) / 2;
    cx.fillStyle = "#fff";
    cx.strokeStyle = auraColor(t);
    cx.lineWidth = 2;
    star(
      t.x + Math.cos(a) * 38,
      t.y + Math.sin(a) * 24,
      4,
      8,
      3,
      shared.G.t * 6,
    );
    cx.fill();
    cx.stroke();
  }
}
