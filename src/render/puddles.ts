// @ts-nocheck
import {
  cx,
  shared,
} from "../game";

export function drawPuddles() {
  for (const p of shared.G.pud) {
    if (p.trap) {
      cx.globalAlpha = Math.min(1, p.life / 1);
      cx.font = "22px sans-serif";
      cx.textAlign = "center";
      cx.fillText("🍴", p.x, p.y + 6);
      continue;
    }
    if (p.vent) {
      cx.globalAlpha = 0.45 * Math.min(1, p.life / 1);
      cx.fillStyle = "#f4f8fc";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.6 * Math.min(1, p.life / 1);
      for (let i = 0; i < 3; i++) {
        const k = (shared.G.t * 0.9 + i / 3) % 1;
        cx.beginPath();
        cx.arc(p.x + (i - 1) * p.r * 0.4, p.y - k * p.r * 1.2, 5 + k * 6, 0, 7);
        cx.fill();
      }
      continue;
    }
    if (p.crumb) {
      cx.globalAlpha = 0.6 * Math.min(1, p.life / 1);
      cx.fillStyle = "#c98a44";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#8a5a22";
      for (let i = 0; i < 8; i++) {
        cx.beginPath();
        cx.arc(p.x + Math.cos(i * 2.1 + p.x) * p.r * 0.7, p.y + Math.sin(i * 1.7 + p.y) * p.r * 0.4, 2.2, 0, 7);
        cx.fill();
      }
      continue;
    }
    if (p.ice) {
      cx.globalAlpha = 0.5 * Math.min(1, p.life / 1.2);
      cx.fillStyle = "#cdeeff";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.8 * Math.min(1, p.life / 1.2);
      cx.strokeStyle = "#ffffff";
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.moveTo(p.x - p.r * 0.5, p.y);
      cx.lineTo(p.x + p.r * 0.3, p.y - p.r * 0.25);
      cx.moveTo(p.x - p.r * 0.2, p.y + p.r * 0.2);
      cx.lineTo(p.x + p.r * 0.5, p.y + p.r * 0.05);
      cx.stroke();
      continue;
    }
    if (p.snow) {
      // white snow that glows orange as it gets ready to turn into lava
      const m = Math.max(0, (1 - p.life / p.max - 0.6) / 0.4);
      cx.globalAlpha = 0.75;
      cx.fillStyle = "rgb(" + Math.round(232 + 23 * m) + "," + Math.round(248 - 94 * m) + "," + Math.round(255 - 195 * m) + ")";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.9;
      cx.fillStyle = "#fff";
      for (let i = 0; i < 4; i++) {
        cx.beginPath();
        cx.arc(p.x + Math.cos(i * 1.9 + p.x) * p.r * 0.5, p.y + Math.sin(i * 2.3 + p.y) * p.r * 0.3, 2.5, 0, 7);
        cx.fill();
      }
      continue;
    }
    const a = Math.min(1, p.life / 1.2);
    cx.globalAlpha = 0.55 * a;
    cx.fillStyle = "#2c86d8";
    cx.beginPath();
    cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 0.5 * a;
    cx.fillStyle = "#9fdcff";
    cx.beginPath();
    cx.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.12, p.r * 0.45, p.r * 0.2, 0, 0, 7);
    cx.fill();
    const k = (shared.G.t * 0.8 + p.x * 0.01) % 1;
    cx.globalAlpha = 0.6 * a * (1 - k);
    cx.strokeStyle = "#ffffff";
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.ellipse(p.x, p.y, p.r * k, p.r * 0.62 * k, 0, 0, 7);
    cx.stroke();
  }
  cx.globalAlpha = 1;
}
export function drawHoses() {
  for (const t of shared.G.tw) {
    if (t.type !== "sink" || !t.hose || shared.G.t - t.hoseAt > 0.15) continue;
    for (const h of t.hose) {
      const mx = (t.x + h.x) / 2,
        my = Math.min(t.y, h.y) - 22 - Math.hypot(h.x - t.x, h.y - t.y) * 0.12;
      cx.lineCap = "round";
      cx.strokeStyle = "rgba(77,184,255,.85)";
      cx.lineWidth = 6;
      cx.beginPath();
      cx.moveTo(t.x, t.y - 14);
      cx.quadraticCurveTo(mx, my, h.x, h.y);
      cx.stroke();
      cx.strokeStyle = "rgba(255,255,255,.8)";
      cx.lineWidth = 2;
      cx.setLineDash([8, 10]);
      cx.lineDashOffset = -shared.G.t * 140;
      cx.stroke();
      cx.setLineDash([]);
      cx.fillStyle = "rgba(190,235,255,.8)";
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.arc(h.x + Math.sin(shared.G.t * 20 + i * 2) * 10, h.y + Math.cos(shared.G.t * 17 + i * 3) * 6, 3, 0, 7);
        cx.fill();
      }
      cx.lineCap = "butt";
    }
  }
}
