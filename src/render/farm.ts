import type { Ctx } from "../types";
import {
  cx,
  posAt,
  shared,
} from "../game";

// draws one little tractor facing right
function tractorShape(c: Ctx) {
  c.fillStyle = "rgba(0,0,0,.25)";
  c.beginPath();
  c.ellipse(0, 12, 22, 5, 0, 0, 7);
  c.fill();
  c.fillStyle = "#d9342b";
  c.fillRect(-14, -6, 26, 12);
  c.fillRect(8, -10, 8, 6);
  c.fillStyle = "#f5e6c8";
  c.fillRect(-12, -17, 12, 11);
  c.fillStyle = "#2b2320";
  c.fillRect(-15, -17, 16, 3);
  for (const [wx, wy, wr] of [[-9, 7, 8], [11, 9, 5]]) {
    c.beginPath();
    c.arc(wx, wy, wr, 0, 7);
    c.fillStyle = "#2b2320";
    c.fill();
    c.beginPath();
    c.arc(wx, wy, wr * 0.45, 0, 7);
    c.fillStyle = "#ffd23f";
    c.fill();
  }
}
export function drawWheat() {
  for (const w of shared.G.wheat) {
    cx.save();
    cx.translate(w.x, w.y);
    cx.globalAlpha = Math.min(1, w.life / 1.2);
    if (w.big) {
      cx.fillStyle = "rgba(255,210,90,.22)";
      cx.beginPath();
      cx.arc(0, -8, 26 + Math.sin(shared.G.t * 4 + w.sway) * 2, 0, 7);
      cx.fill();
    }
    cx.fillStyle = "rgba(0,0,0,.25)";
    cx.beginPath();
    cx.ellipse(0, 6, 17, 6, 0, 0, 7);
    cx.fill();
    cx.fillStyle = "#7a5230";
    cx.beginPath();
    cx.ellipse(0, 4, 15, 6, 0, 0, 7);
    cx.fill();
    const sw = Math.sin(shared.G.t * 3 + w.sway) * 3;
    for (let i = -2; i <= 2; i++) {
      const tx = i * 5 + sw * (1 - Math.abs(i) * 0.15),
        ty = -20 - (2 - Math.abs(i)) * 3;
      cx.strokeStyle = "#c9a23a";
      cx.lineWidth = 2.2;
      cx.beginPath();
      cx.moveTo(i * 4, 4);
      cx.lineTo(tx, ty);
      cx.stroke();
      cx.fillStyle = w.big ? "#ffe27a" : "#f4d56a";
      for (const o of [0, 5]) {
        cx.beginPath();
        cx.ellipse(tx, ty + o, 2.6, 4.4, 0, 0, 7);
        cx.fill();
      }
    }
    cx.fillStyle = "rgba(0,0,0,.4)";
    cx.fillRect(-12, 11, 24, 3);
    cx.fillStyle = "#f4d56a";
    cx.fillRect(-12, 11, 24 * Math.max(0, w.life / w.max), 3);
    cx.restore();
  }
}
export function drawTractors() {
  for (const k of shared.G.trk) {
    cx.save();
    if (k.kind === "hurl") {
      const p = Math.min(1, k.t / k.dur);
      cx.translate(k.sx + (k.tx - k.sx) * p, k.sy + (k.ty - k.sy) * p - Math.sin(p * Math.PI) * 90);
      cx.rotate(k.t * 9);
      cx.scale(0.8, 0.8);
    } else {
      const [bx, by] = posAt(Math.max(0, k.d - 14));
      cx.translate(k.x, k.y - 6);
      cx.rotate(Math.atan2(by - k.y, bx - k.x));
      cx.scale(1.3, 1.3);
    }
    tractorShape(cx);
    cx.restore();
  }
}
