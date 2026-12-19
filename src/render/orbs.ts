// @ts-nocheck
import {
  cx,
  shared,
} from "../game";

export function drawOrbs() {
  for (const o of shared.G.orbs) {
    const k = Math.min(1, o.life / 1);
    if (o.coil) {
      cx.globalAlpha = k;
      cx.fillStyle = "#6b5a2a";
      cx.fillRect(o.x - 4, o.y - 16, 8, 18);
      cx.fillStyle = "#fff23d";
      cx.beginPath();
      cx.arc(o.x, o.y - 18, 6 + Math.sin(shared.G.t * 12) * 1.5, 0, 7);
      cx.fill();
      continue;
    }
    if (o.hole) {
      cx.globalAlpha = 0.5 * k;
      cx.fillStyle = "#1b0f33";
      cx.beginPath();
      cx.arc(o.x, o.y, o.r * 0.6, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.9 * k;
      cx.strokeStyle = "#b46bff";
      cx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.arc(o.x, o.y, o.r * (0.25 + 0.25 * i) + Math.sin(shared.G.t * 6 + i) * 4, shared.G.t * 3 + i, shared.G.t * 3 + i + 3.8);
        cx.stroke();
      }
      continue;
    }
    cx.globalAlpha = 0.35 * k;
    cx.fillStyle = "#d58cff";
    cx.beginPath();
    cx.arc(o.x, o.y, o.r, 0, 7);
    cx.fill();
    cx.globalAlpha = 0.9 * k;
    cx.fillStyle = "#f3d9ff";
    cx.beginPath();
    cx.arc(o.x, o.y, o.r * 0.45 + Math.sin(shared.G.t * 10) * 2, 0, 7);
    cx.fill();
    cx.strokeStyle = "#ffffff";
    cx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = shared.G.t * 4 + i * 2.1;
      cx.beginPath();
      cx.moveTo(o.x, o.y);
      cx.lineTo(o.x + Math.cos(a) * o.r, o.y + Math.sin(a) * o.r * 0.8);
      cx.stroke();
    }
  }
  cx.globalAlpha = 1;
}
