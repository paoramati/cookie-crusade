import type { Tower } from "../types";
import {
  cx,
  rr,
  shared,
} from "../game";

export function celebrate(t: Tower, count: number, colors: string[], label: string) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28,
      v = 100 + Math.random() * 300;
    shared.G.fx.push({
      k: "drop",
      x: t.x,
      y: t.y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      c: colors[i % colors.length],
      r: 3 + Math.random() * 4,
      life: 0.9,
      max: 0.9,
    });
  }
  for (let i = 0; i < 3; i++)
    shared.G.fx.push({
      k: "ring",
      x: t.x,
      y: t.y,
      r: 40 + i * 28,
      c: "255,215,64",
      life: 0.5 + i * 0.2,
      max: 0.5 + i * 0.2,
    });
  shared.G.fx.push({ k: "big", s: label, life: 1.3, max: 1.3 });
}
export function drawJar() {
  const n = Math.min(5, Math.ceil(Math.max(0, shared.G.lives) / 10)); // jar shows 5 at most
  cx.save();
  cx.translate(922, 104);
  cx.fillStyle = "rgba(0,0,0,.2)";
  cx.beginPath();
  cx.ellipse(0, 44, 32, 8, 0, 0, 7);
  cx.fill();
  const P = [
    [-11, 28],
    [11, 28],
    [0, 12],
    [-11, -4],
    [11, -4],
  ];
  for (let i = 0; i < n; i++) {
    const [a, b] = P[i];
    cx.fillStyle = "#c98a44";
    cx.beginPath();
    cx.arc(a, b, 10, 0, 7);
    cx.fill();
    cx.fillStyle = "#4a2c17";
    for (const [p, q] of [
      [-3, -3],
      [4, 1],
      [-1, 4],
    ]) {
      cx.beginPath();
      cx.arc(a + p, b + q, 1.7, 0, 7);
      cx.fill();
    }
  }
  rr(cx, -28, -26, 56, 72, 12);
  cx.fillStyle = "rgba(255,255,255,.25)";
  cx.fill();
  cx.strokeStyle = "rgba(255,255,255,.9)";
  cx.lineWidth = 3;
  cx.stroke();
  cx.fillStyle = "rgba(255,255,255,.5)";
  rr(cx, -22, -18, 6, 40, 3);
  cx.fill();
  cx.fillStyle = "#e2453c";
  rr(cx, -30, -38, 60, 13, 5);
  cx.fill();
  cx.fillStyle = "#b8322b";
  rr(cx, -10, -44, 20, 8, 3);
  cx.fill();
  cx.restore();
}
