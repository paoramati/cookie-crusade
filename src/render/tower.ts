import type { Ctx, Tower } from "../types";
import {
  ART,
  TT,
  cx,
  drawMix,
  rr,
  shared,
} from "../game";

export function drawParts(t: Tower, c = cx) {
  if (!t.path || !ART[t.type]) return;
  shared.pc = c;
  shared.pc.save();
  for (const part of ART[t.type][t.path].slice(0, t.lvl)) part();
  shared.pc.restore();
}
export function drawTower(c: Ctx, type: string, lvl: number, ang: number, x: number, y: number, hot: boolean) {
  if (type === "immobilizer") {
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(0,0,0,.2)";
    c.beginPath();
    c.ellipse(2, 15, 20, 7, 0, 0, 7);
    c.fill();
    c.lineJoin = "round";
    c.lineWidth = 2.5;
    c.strokeStyle = "#2b2b30";
    c.fillStyle = "#6d727b";
    rr(c, -17, 4, 34, 11, 3);
    c.fill();
    c.stroke();
    c.fillStyle = "#8a8f98";
    rr(c, -17, -16, 34, 8, 3);
    c.fill();
    c.stroke();
    c.fillStyle = "#4a4e57";
    for (const bx of [-13, -5, 5, 13]) {
      rr(c, bx - 2, -10, 4, 16, 1);
      c.fill();
      c.stroke();
    }
    c.fillStyle = hot ? "#ffd23f" : "#c9ced6";
    c.beginPath();
    c.arc(0, -2, 5, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = "#2b2b30";
    c.fillRect(-1.5, -3, 3, 6);
    c.restore();
    return;
  }
  if (type === "odyssey") {
    c.fillStyle = "#ffd740";
    c.beginPath();
    c.arc(x, y, 16, 0, 7);
    c.fill();
    return;
  }
  if (TT[type].mix || type === "bakery") {
    drawMix(c, type, ang, x, y, hot);
    return;
  }
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(0,0,0,.2)";
  c.beginPath();
  c.ellipse(2, 15, 20, 7, 0, 0, 7);
  c.fill();
  if (type === "pepper") {
    c.save();
    c.rotate(ang);
    c.fillStyle = "#8a8f98";
    rr(c, 6, -4, 17, 8, 3);
    c.fill();
    c.restore();
    c.fillStyle = "#2f2d33";
    c.beginPath();
    c.arc(0, 0, 15, 0, 7);
    c.fill();
    c.fillStyle = "#d3d8df";
    c.beginPath();
    c.arc(0, -2, 11, 0, 7);
    c.fill();
    c.fillStyle = "#2f2d33";
    for (const [a, b] of [
      [-4, -6],
      [4, -6],
      [0, -2],
      [-4, 2],
      [4, 2],
    ]) {
      c.beginPath();
      c.arc(a, b, 1.5, 0, 7);
      c.fill();
    }
  } else if (type === "toaster") {
    if (hot) {
      c.fillStyle = "#e3b071";
      rr(c, -12, -17, 9, 9, 3);
      c.fill();
      rr(c, 3, -17, 9, 9, 3);
      c.fill();
    }
    const g = c.createLinearGradient(0, -12, 0, 14);
    g.addColorStop(0, "#f3f6f8");
    g.addColorStop(1, "#a9b2ba");
    c.fillStyle = g;
    rr(c, -18, -12, 36, 26, 9);
    c.fill();
    c.fillStyle = "#3a3a40";
    rr(c, -13, -10, 10, 4, 2);
    c.fill();
    rr(c, 3, -10, 10, 4, 2);
    c.fill();
    c.fillStyle = "#e2453c";
    rr(c, 17, -1, 5, 8, 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.7)";
    rr(c, -14, -3, 6, 12, 3);
    c.fill();
  } else if (type === "freezer") {
    c.fillStyle = "#bfe6ff";
    rr(c, -16, -16, 32, 32, 7);
    c.fill();
    c.strokeStyle = "#6fb8e8";
    c.lineWidth = 2.5;
    c.stroke();
    c.fillStyle = "rgba(255,255,255,.85)";
    for (const [a, b] of [
      [-11, -11],
      [1, -11],
      [-11, 1],
      [1, 1],
    ]) {
      rr(c, a, b, 10, 10, 3);
      c.fill();
    }
    c.strokeStyle = "#fff";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(12, -20);
    c.lineTo(12, -12);
    c.moveTo(8, -16);
    c.lineTo(16, -16);
    c.stroke();
  } else if (type === "lasertower") {
    c.fillStyle = "#4a4650";
    c.beginPath();
    c.arc(0, 4, 12, 0, 7);
    c.fill();
    c.save();
    c.rotate(ang);
    c.fillStyle = "#c9d1dc";
    rr(c, -17, -6, 34, 12, 6);
    c.fill();
    c.fillStyle = "#2f2d33";
    rr(c, -8, -6, 4, 12, 1);
    c.fill();
    c.fillStyle = "#ffd23f";
    rr(c, 0, -9, 8, 4, 2);
    c.fill();
    c.fillStyle = "#ff2b4e";
    c.beginPath();
    c.arc(18, 0, 4, 0, 7);
    c.fill();
    c.restore();
  } else if (type === "blender") {
    const time = shared.G ? shared.G.t : 0,
      near = shared.G && shared.G.tw.find((o) => o.type === "blender" && o.x === x && o.y === y),
      spin = time * (near && near.whirl > time ? 22 : 3);
    c.fillStyle = "#4a4650";
    rr(c, -15, 6, 30, 12, 4);
    c.fill();
    c.fillStyle = "#ffd23f";
    c.beginPath();
    c.arc(0, 12, 3, 0, 7);
    c.fill();
    c.fillStyle = "rgba(200,235,255,.85)";
    c.beginPath();
    c.moveTo(-14, -18);
    c.lineTo(14, -18);
    c.lineTo(10, 7);
    c.lineTo(-10, 7);
    c.fill();
    c.fillStyle = "rgba(180,92,255,.8)";
    c.beginPath();
    c.moveTo(-11, -6 + Math.sin(spin) * 2);
    c.lineTo(11, -6 - Math.sin(spin) * 2);
    c.lineTo(10, 6);
    c.lineTo(-10, 6);
    c.fill();
    c.strokeStyle = "#e6ebf2";
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = spin + i * 1.571;
      c.beginPath();
      c.moveTo(0, 2);
      c.lineTo(Math.cos(a) * 10, 2 + Math.sin(a) * 4);
      c.stroke();
    }
    c.fillStyle = "#2f2d33";
    rr(c, -16, -23, 32, 6, 3);
    c.fill();
  } else if (type === "sink") {
    // steel sink with water and a tap, plus a coiled green hose
    c.strokeStyle = "#2f9e44";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(25, 9, 8, 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(25, 9, 3.5, 0, 7);
    c.stroke();
    c.fillStyle = "#cfd8e3";
    rr(c, -19, -3, 38, 22, 6);
    c.fill();
    c.strokeStyle = "#8a97a8";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#4db8ff";
    rr(c, -14, 1, 28, 13, 4);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.65)";
    c.beginPath();
    c.arc(-6, 6, 2.5, 0, 7);
    c.fill();
    c.strokeStyle = "#b8c2d0";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-8, -3);
    c.lineTo(-8, -16);
    c.lineTo(4, -16);
    c.lineTo(4, -9);
    c.stroke();
    c.fillStyle = "#e2453c";
    c.fillRect(-12, -21, 8, 4);
    c.fillStyle = "#4db8ff";
    c.beginPath();
    c.arc(4, -5, 2, 0, 7);
    c.fill();
  } else if (type === "fork") {
    // red horseshoe magnet with a fork pointing at the gummy
    c.fillStyle = "#4a4650";
    c.beginPath();
    c.arc(0, 2, 15, 0, 7);
    c.fill();
    c.save();
    c.rotate(ang);
    c.strokeStyle = "#e2453c";
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, 0, 10, Math.PI / 2, Math.PI * 1.5);
    c.stroke();
    c.fillStyle = "#e2453c";
    c.fillRect(0, -14, 8, 8);
    c.fillRect(0, 6, 8, 8);
    c.fillStyle = "#fff";
    c.fillRect(8, -14, 4, 8);
    c.fillRect(8, 6, 4, 8);
    c.fillStyle = "#d3d8df";
    c.fillRect(-6, -1.5, 20, 3);
    for (const y of [-5, -1, 3]) c.fillRect(13, y, 9, 2);
    c.fillRect(12, -5, 3, 10);
    c.restore();
  } else {
    c.fillStyle = "#f1f0ec";
    rr(c, -20, -14, 40, 28, 6);
    c.fill();
    c.strokeStyle = "#b9b8b2";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = hot ? "#ffb347" : "#3a3f45";
    rr(c, -16, -10, 23, 20, 4);
    c.fill();
    if (hot) {
      c.fillStyle = "rgba(255,240,180,.8)";
      c.beginPath();
      c.arc(-4, 0, 5, 0, 7);
      c.fill();
    }
    c.fillStyle = "#9aa1a8";
    for (let i = 0; i < 3; i++) {
      rr(c, 10, -9 + i * 6, 6, 4, 1.5);
      c.fill();
    }
  }
  c.fillStyle = "#f6c744";
  c.strokeStyle = "#8a5a1f";
  c.lineWidth = 1;
  for (let i = 0; i < lvl; i++) {
    c.beginPath();
    c.arc((i - (lvl - 1) / 2) * 8, 22, 3, 0, 7);
    c.fill();
    c.stroke();
  }
  c.restore();
}
