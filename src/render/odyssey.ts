import type { Tower } from "../types";
import {
  TT,
  cx,
  drawTower,
  glow,
  isBigFreezer,
  isBigMicro,
  isBigToaster,
  odyKey,
  odyRecipe,
  shared,
  sparkle,
  subsOf,
} from "../game";

// both halves, side by side, with a golden ring
function drawSunCore(t: Tower) {
  const pulse = Math.sin(shared.G.t * 4) * 2,
    OUT = "#5a1d05"; // thick dark outline, like the cartoon plants
  glow(0, -4, 60 + pulse * 2, "#ff8a1f", 0.6);
  // chunky flame petals with outlines
  cx.lineJoin = "round";
  cx.lineWidth = 3;
  cx.strokeStyle = OUT;
  for (let i = 0; i < 10; i++) {
    const an = shared.G.t * 0.8 + (i * Math.PI) / 5,
      r = 31 + Math.sin(shared.G.t * 6 + i * 2) * 4;
    cx.fillStyle = i % 2 ? "#ff5a1f" : "#ffa31f";
    cx.beginPath();
    cx.moveTo(Math.cos(an - 0.3) * 19, -4 + Math.sin(an - 0.3) * 19);
    cx.lineTo(Math.cos(an) * r, -4 + Math.sin(an) * r);
    cx.lineTo(Math.cos(an + 0.3) * 19, -4 + Math.sin(an + 0.3) * 19);
    cx.closePath();
    cx.fill();
    cx.stroke();
  }
  // round face with a gradient and a shiny highlight
  const g = cx.createRadialGradient(-6, -12, 2, 0, -4, 24 + pulse * 0.4);
  g.addColorStop(0, "#fff2a0");
  g.addColorStop(0.5, "#ffc73f");
  g.addColorStop(1, "#ff7a1f");
  cx.fillStyle = g;
  cx.lineWidth = 3.5;
  cx.beginPath();
  cx.arc(0, -4, 22 + pulse * 0.4, 0, 7);
  cx.fill();
  cx.stroke();
  cx.fillStyle = "rgba(255,255,255,.7)";
  cx.beginPath();
  cx.ellipse(-9, -15, 5, 3, -0.6, 0, 7);
  cx.fill();
  // serious face: no cheeks, glowing slanted eyes, a stern frown
  for (const ex of [-7, 7]) {
    cx.fillStyle = "#1c0a02";
    cx.beginPath();
    cx.moveTo(ex - 6 * Math.sign(ex), -10);
    cx.lineTo(ex + 6 * Math.sign(ex), -5);
    cx.lineTo(ex - 6 * Math.sign(ex), -4);
    cx.closePath();
    cx.fill();
    cx.fillStyle = "#ffe14a";
    cx.beginPath();
    cx.arc(ex - 1 * Math.sign(ex), -6.5, 1.6, 0, 7);
    cx.fill();
  }
  // angry eyebrows
  cx.strokeStyle = OUT;
  cx.lineWidth = 3;
  cx.beginPath();
  cx.moveTo(-13, -14);
  cx.lineTo(-2, -9);
  cx.moveTo(13, -14);
  cx.lineTo(2, -9);
  cx.stroke();
  // stern frown
  cx.lineWidth = 2.5;
  cx.beginPath();
  cx.moveTo(-6, 8);
  cx.quadraticCurveTo(0, 2, 6, 8);
  cx.stroke();
}
// every Odyssey recipe gets its own look, no faces: a spinning ring from element 1 around a glowing core with an emblem from element 2
const ODY_LOOK: Record<string, string[]> = {
  fire: ["#ff5a1f", "#ffc73f"],
  ice: ["#5fc8ff", "#e8fbff"],
  zap: ["#ffd21f", "#c58bff"],
  pull: ["#8a4bd6", "#2a1050"],
  spam: ["#d9953f", "#fff0b0"],
  plasma: ["#c22bff", "#f3b8ff"],
  coin: ["#e8a800", "#fff3a0"],
  poison: ["#4fae0b", "#d8ff8a"],
};
function odyBlade(el: string, an: number, r0: number, r1: number) {
  const c = Math.cos(an),
    s = Math.sin(an),
    p = (d: number, w: number) => [c * d - s * w, -4 + s * d + c * w];
  cx.beginPath();
  const pts =
    el === "ice"
      ? [p(r0, 0), p((r0 + r1) / 2, 5), p(r1, 0), p((r0 + r1) / 2, -5)]
      : el === "zap"
        ? [p(r0, -3), p(r0 + (r1 - r0) * 0.5, -5), p(r0 + (r1 - r0) * 0.45, 0), p(r1, 4), p(r0 + (r1 - r0) * 0.6, 0), p(r0 + (r1 - r0) * 0.55, 5)]
        : el === "spam"
          ? [p(r0, -6), p(r1, -6), p(r1, 6), p(r0, 6)]
          : el === "pull"
            ? [p(r0, -5), p(r1, -2), p(r1 - 4, 6), p(r0, 5)]
            : [p(r0, -6), p(r1, 0), p(r0, 6)];
  pts.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
  cx.closePath();
  cx.fill();
  cx.stroke();
}
function odyEmblem(el: string) {
  cx.lineJoin = cx.lineCap = "round";
  cx.lineWidth = 2.5;
  cx.strokeStyle = "#1c0a02";
  cx.fillStyle = "#fff";
  if (el === "fire") {
    cx.beginPath();
    cx.moveTo(0, -18);
    cx.quadraticCurveTo(9, -8, 6, 0);
    cx.quadraticCurveTo(0, 5, -6, 0);
    cx.quadraticCurveTo(-9, -8, 0, -18);
    cx.fill();
    cx.stroke();
  } else if (el === "ice") {
    cx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + shared.G.t * 0.5;
      cx.moveTo(Math.cos(a) * 11, -4 + Math.sin(a) * 11);
      cx.lineTo(-Math.cos(a) * 11, -4 - Math.sin(a) * 11);
    }
    cx.stroke();
  } else if (el === "zap") {
    cx.beginPath();
    [[3, -17], [-5, -4], [0, -4], [-3, 9], [6, -6], [1, -6]].forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
    cx.closePath();
    cx.fill();
    cx.stroke();
  } else if (el === "pull") {
    cx.beginPath();
    for (let i = 0; i < 40; i++) {
      const a = i * 0.3 - shared.G.t * 3,
        r = 1 + i * 0.27;
      i ? cx.lineTo(Math.cos(a) * r, -4 + Math.sin(a) * r) : cx.moveTo(Math.cos(a) * r, -4 + Math.sin(a) * r);
    }
    cx.stroke();
  } else if (el === "poison") {
    cx.beginPath();
    cx.arc(0, -7, 12, 0, 7);
    cx.fill();
    cx.stroke();
    cx.fillRect(-7, 1, 14, 8);
    cx.strokeRect(-7, 1, 14, 8);
    cx.fillStyle = "#2f7a00";
    for (const ex of [-5, 5]) {
      cx.beginPath();
      cx.arc(ex, -8, 3.6, 0, 7);
      cx.fill();
    }
  } else if (el === "coin") {
    cx.fillStyle = "#ffcf1f";
    cx.beginPath();
    cx.arc(0, -4, 13, 0, 7);
    cx.fill();
    cx.stroke();
    cx.fillStyle = "#5a3d00";
    cx.font = "bold 19px sans-serif";
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.fillText("$", 0, -3);
    cx.textBaseline = "alphabetic";
  } else if (el === "plasma") {
    const drip = Math.sin(shared.G.t * 3) * 2;
    cx.beginPath();
    cx.arc(0, -7, 10, Math.PI, 0);
    cx.lineTo(10, 1);
    cx.quadraticCurveTo(7, 10 + drip, 4, 2);
    cx.quadraticCurveTo(0, 13 - drip, -4, 2);
    cx.quadraticCurveTo(-7, 9 + drip, -10, 1);
    cx.closePath();
    cx.fill();
    cx.stroke();
  } else {
    for (let i = 2; i >= 0; i--) {
      cx.fillStyle = i % 2 ? "#ffd57a" : "#f0b45a";
      cx.beginPath();
      cx.ellipse(0, -4 + i * 4 - 4, 10, 4.5, 0, 0, 7);
      cx.fill();
      cx.stroke();
    }
  }
}
function drawOdyFusion(t: Tower, rc: any) {
  const [e1, e2] = odyKey(t.parts![0], t.parts![1]).split(" "),
    [c1] = ODY_LOOK[e1],
    [c2, c3] = ODY_LOOK[e2],
    pulse = Math.sin(shared.G.t * 4) * 2;
  glow(0, -4, 56 + pulse * 2, c1, 0.55);
  cx.lineJoin = "round";
  cx.lineWidth = 3;
  cx.strokeStyle = "#1c0a02";
  for (let i = 0; i < 8; i++) {
    cx.fillStyle = i % 2 ? c1 : c3;
    odyBlade(e1, shared.G.t * 0.9 + (i * Math.PI) / 4, 18, 32 + Math.sin(shared.G.t * 5 + i) * 3);
  }
  const g = cx.createRadialGradient(-6, -12, 2, 0, -4, 22);
  g.addColorStop(0, c3);
  g.addColorStop(1, c2);
  cx.fillStyle = g;
  cx.lineWidth = 3.5;
  cx.beginPath();
  cx.arc(0, -4, 21 + pulse * 0.4, 0, 7);
  cx.fill();
  cx.stroke();
  odyEmblem(e2);
  for (let i = 0; i < 3; i++) {
    const an = shared.G.t * 2.4 + (i * 6.283) / 3;
    sparkle(Math.cos(an) * 40, -4 + Math.sin(an) * 20, 5, c3);
  }
}
export function drawOdyssey(t: Tower) {
  if (odyRecipe(t)?.own === "sun") return drawSunCore(t);
  if (odyRecipe(t)) return drawOdyFusion(t, odyRecipe(t));
  const [a, b] = subsOf(t);
  glow(0, -4, 44, "#ffd740", 0.55);
  for (const [v, ox] of [[a, -17], [b, 17]] as [Tower, number][]) {
    cx.save();
    cx.translate(ox, ox > 0 ? -2 : 2);
    cx.scale(0.82, 0.82);
    drawTower(cx, v.type, 3, v.ang, 0, 0, baseOf(v.type) === "toaster" ? v.cd < 0.4 : v.flash > 0);
    cx.restore();
  }
  cx.strokeStyle = "#ffd740";
  cx.lineWidth = 2.5;
  cx.beginPath();
  cx.ellipse(0, -4, 40, 20, 0, 0, 7);
  cx.stroke();
  for (let i = 0; i < 3; i++) {
    const an = shared.G.t * 2.4 + (i * 6.283) / 3;
    sparkle(Math.cos(an) * 40, -4 + Math.sin(an) * 20, 6, "#fff4b0");
  }
}
export const baseOf = (type: string) => TT[type].base || type;
export const mixOf = (a: string, b: string) =>
  Object.keys(TT).find(
    (k) =>
      TT[k].mix &&
      ((TT[k].mix[0] === a && TT[k].mix[1] === b) ||
        (TT[k].mix[0] === b && TT[k].mix[1] === a)),
  );
export const isCastle = (t: Tower) => t.type !== "bakery" && t.lvl > 3;
export const isBigPepper = (t: Tower) => t.type === "pepper" && t.lvl > 3;
export const resultOf = (t: Tower, type: string) => (isBigPepper(t) ? "annihilator" : isBigToaster(t) ? "wheatfarm" : isBigFreezer(t) ? "antarctica" : isBigMicro(t) ? "godthunder" : mixOf(t.type, type));
