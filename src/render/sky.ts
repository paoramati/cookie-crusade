import type { Tower } from "../types";
import {
  cx,
  shared,
} from "../game";

export function drawAntarctica() {
  for (const p of shared.G.ice || []) {
    const a = Math.min(1, p.life / 1.5);
    cx.globalAlpha = 0.6 * a;
    cx.fillStyle = "#d8f1ff";
    cx.beginPath();
    cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 0.7 * a;
    cx.fillStyle = "#ffffff";
    cx.beginPath();
    cx.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.1, p.r * 0.5, p.r * 0.2, 0, 0, 7);
    cx.fill();
  }
  cx.globalAlpha = 1;
}
// the things that fall from the sky are drawn above the gadgets
export function drawSky() {
  for (const h of shared.G.hail || []) {
    const k = h.t / h.dur;
    cx.globalAlpha = 0.5;
    cx.fillStyle = "#000";
    cx.beginPath();
    cx.ellipse(h.x, h.y + 4, 8 * k, 3 * k, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 1;
    cx.fillStyle = "#ffffff";
    cx.strokeStyle = "#8fd3ff";
    cx.beginPath();
    cx.arc(h.x, h.y - (1 - k) * 160, 5, 0, 7);
    cx.fill();
    cx.stroke();
  }
  for (const b of shared.G.bergs || []) {
    const k = b.t / b.dur;
    cx.globalAlpha = 0.25 + 0.3 * k;
    cx.fillStyle = "#000";
    cx.beginPath();
    cx.ellipse(b.x, b.y, b.r * k, b.r * 0.6 * k, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 1;
    const y = b.y - (1 - k * k) * 420;
    cx.fillStyle = "#cdeeff";
    cx.beginPath();
    cx.moveTo(b.x - 70, y);
    cx.lineTo(b.x - 30, y - 90);
    cx.lineTo(b.x - 5, y - 55);
    cx.lineTo(b.x + 25, y - 120);
    cx.lineTo(b.x + 70, y);
    cx.closePath();
    cx.fill();
    cx.fillStyle = "#ffffff";
    cx.beginPath();
    cx.moveTo(b.x - 30, y - 90);
    cx.lineTo(b.x - 5, y - 55);
    cx.lineTo(b.x - 20, y);
    cx.closePath();
    cx.fill();
  }
  cx.globalAlpha = 1;
}
export function drawSnowman(t: Tower) {
  const m = t.sm;
  if (!m || m.x === undefined) return;
  const k = m.budd ? 1.35 : 1;
  cx.save();
  cx.translate(m.x, m.y);
  cx.scale(k, k);
  cx.fillStyle = "rgba(0,0,0,.2)";
  cx.beginPath();
  cx.ellipse(0, 12, 14, 5, 0, 0, 7);
  cx.fill();
  for (const [y, r] of [[4, 11], [-10, 8.5], [-22, 6.5]]) {
    cx.fillStyle = "#ffffff";
    cx.strokeStyle = "#a9cfe8";
    cx.beginPath();
    cx.arc(0, y, r, 0, 7);
    cx.fill();
    cx.stroke();
  }
  cx.fillStyle = "#2b2320";
  cx.fillRect(-3, -25, 2, 2);
  cx.fillRect(2, -25, 2, 2);
  cx.fillStyle = "#ff8a1f";
  cx.beginPath();
  cx.moveTo(0, -22);
  cx.lineTo(8 + (m.flash > 0 ? 4 : 0), -21);
  cx.lineTo(0, -20);
  cx.fill();
  cx.strokeStyle = "#6b4a2b";
  cx.lineWidth = 2;
  cx.beginPath();
  cx.moveTo(-8, -10);
  cx.lineTo(-17, m.flash > 0 ? -20 : -14);
  cx.moveTo(8, -10);
  cx.lineTo(17, m.flash > 0 ? -20 : -14);
  cx.stroke();
  if (m.budd) {
    // Budd has a top hat and a red scarf
    cx.fillStyle = "#2b2320";
    cx.fillRect(-7, -33, 14, 3);
    cx.fillRect(-4.5, -42, 9, 10);
    cx.fillStyle = "#e2352b";
    cx.fillRect(-8, -16, 16, 3);
    cx.fillRect(4, -16, 4, 9);
  }
  cx.restore();
}
