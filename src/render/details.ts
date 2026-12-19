import type { Ctx, Tower } from "../types";
import {
  TT,
  cx,
  glow,
  rr,
  shared,
} from "../game";

// TWEAK ME: upgrade colours. First upgrade, second, third.
export const PLATE = ["#cd7f32", "#cfd8e3", "#ffc928", "#7df0ff", "#ff5fd0"];
export const auraColor = (t: Tower) => (THEME[t.path!] ? THEME[t.path!].color : TT[t.type].orb || "#ffd740");
export function star(x: number, y: number, points: number, outer: number, inner: number, turn: number) {
  cx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i * Math.PI) / points,
      r = i % 2 ? inner : outer;
    cx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  cx.closePath();
}
// ---------- gadget details: every tier of every gadget bolts on something new (looks only)
// How fancy a gadget looks, from 0 (new) to 4 (top tier).
export const tierOf = (t: Tower) => Math.min(4, t.parts ? t.lvl + 1 : t.fused ? Math.max(3, t.lvl + 2) : t.lvl);
// the colour of the extra lights on each kind of gadget
export const TRIM: Record<string, string> = {
  pepper: "#ff5b3d",
  toaster: "#ffb02e",
  freezer: "#6fd8ff",
  micro: "#7dff6a",
  bakery: "#ffd23f",
  fork: "#ff5a8a",
  blender: "#c77dff",
  lasertower: "#ff2b4e",
  sink: "#4db8ff",
};
export function circle(x: number, y: number, r: number, fill: string | null, stroke?: string, width = 1) {
  cx.beginPath();
  cx.arc(x, y, r, 0, 7);
  if (fill) {
    cx.fillStyle = fill;
    cx.fill();
  }
  if (stroke) {
    cx.strokeStyle = stroke;
    cx.lineWidth = width;
    cx.stroke();
  }
}
export function line(x1: number, y1: number, x2: number, y2: number, color: string, width: number) {
  cx.strokeStyle = color;
  cx.lineWidth = width;
  cx.beginPath();
  cx.moveTo(x1, y1);
  cx.lineTo(x2, y2);
  cx.stroke();
}
export function shape(fill: string, ...points: [number, number][]) {
  cx.beginPath();
  for (const [x, y] of points) cx.lineTo(x, y);
  cx.closePath();
  cx.fillStyle = fill;
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 0.8;
  cx.stroke();
}
export function box(fill: string, x: number, y: number, w: number, h: number, r = 2) {
  rr(cx, x, y, w, h, r);
  cx.fillStyle = fill;
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 0.8;
  cx.stroke();
}
// TWEAK ME: the look of each upgrade path. color = its glow, dark/mid/light = its base.
export const THEME: Record<string, any> = {
  power: {
    color: "#ff3a1f",
    dark: "#2a1210",
    mid: "#8e1f14",
    light: "#ff8a3d",
    points: 9,
    deep: 0.62,
  },
  speed: {
    color: "#1fd8ff",
    dark: "#0b2c52",
    mid: "#1677d9",
    light: "#d8fbff",
    points: 3,
    deep: 0.55,
  },
  coin: {
    color: "#ffd000",
    dark: "#7a5200",
    mid: "#e0a800",
    light: "#fff3a8",
    points: 24,
    deep: 0.9,
  },
  cookie: {
    color: "#ff6fb5",
    dark: "#4a2412",
    mid: "#a8642c",
    light: "#ffd1e8",
    points: 11,
    deep: 0.82,
  },
};
function flame(x: number, y: number, wide: number, tall: number, phase: number) {
  const flick = Math.sin(shared.G.t * 13 + phase) * 4;
  for (const [color, k] of [
    ["#d4200a", 1],
    ["#ff8a1f", 0.68],
    ["#ffe45c", 0.38],
  ] as [string, number][]) {
    cx.beginPath();
    cx.moveTo(x - wide * k, y);
    cx.quadraticCurveTo(
      x - wide * k,
      y - tall * k * 0.55,
      x + flick * k,
      y - (tall + flick) * k,
    );
    cx.quadraticCurveTo(x + wide * k, y - tall * k * 0.45, x + wide * k, y);
    cx.fillStyle = color;
    cx.fill();
  }
}
export function coinDisc(x: number, y: number, r: number) {
  circle(x, y, r, "#ffc800", "#8a5c00", 1.2);
  circle(x, y, r * 0.6, null, "#fff3a8", 1);
}
function cookieDisc(x: number, y: number, r: number) {
  circle(x, y, r, "#c98a44", "#5a3417", 1.2);
  for (const [a, b] of [
    [-0.4, -0.3],
    [0.4, 0],
    [-0.1, 0.45],
    [0.15, -0.5],
  ])
    circle(x + a * r, y + b * r, r * 0.16, "#3a1e0c");
}
// Big pieces drawn BEHIND the gadget: one new one for tier 1, 2, 3 and 4.
export const BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: a fiery armoured monster
  power: [
    () => {
      for (const s of [-1, 1]) {
        shape(
          "#8e1f14",
          [s * 12, -10],
          [s * 31, -14],
          [s * 34, 8],
          [s * 18, 14],
        );
        shape("#d9d2cc", [s * 28, -13], [s * 40, -22], [s * 33, -4]);
      }
    },
    () => {
      for (const s of [-1, 1]) {
        shape(
          "#f1e2c4",
          [s * 8, -13],
          [s * 28, -22],
          [s * 31, -44],
          [s * 21, -29],
          [s * 4, -19],
        );
        shape("#7a140e", [s * 28, -33], [s * 31, -44], [s * 24, -34]);
      }
    },
    (t: Tower) => {
      glow(0, -20, 52, "#ff5a1f", 0.7);
      for (let i = -3; i <= 3; i++)
        flame(
          i * 12,
          4 - (3 - Math.abs(i)) * 4,
          9,
          38 - Math.abs(i) * 5,
          t.id + i * 2,
        );
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 4 + t.id) * 6;
      for (const s of [-1, 1])
        shape(
          "#3a0b0b",
          [s * 12, -8],
          [s * 36, -52 - flap],
          [s * 63, -40 - flap],
          [s * 52, -26 - flap / 2],
          [s * 62, -10],
          [s * 44, -12],
          [s * 45, 8],
          [s * 28, -2],
          [s * 14, 10],
        );
      for (const s of [-1, 1])
        line(s * 12, -8, s * 36, -52 - flap, "#ff5a1f", 2.5);
    },
  ],
  // Speed: a sleek neon jet
  speed: [
    () => {
      for (const s of [-1, 1])
        shape("#1677d9", [s * 12, -2], [s * 38, -12], [s * 22, 4]);
      for (const s of [-1, 1])
        shape("#d8fbff", [s * 14, 6], [s * 34, 3], [s * 20, 11]);
    },
    (t: Tower) => {
      for (const s of [-1, 1]) {
        const long = 14 + Math.sin(shared.G.t * 30 + t.id + s) * 4;
        glow(s * 25, 18, 14, "#1fd8ff", 0.9);
        shape("#6fe8ff", [s * 20, 10], [s * 30, 10], [s * 25, 14 + long]);
        shape(
          "#ffffff",
          [s * 23, 10],
          [s * 27, 10],
          [s * 25, 10 + long * 0.55],
        );
        box("#cfe0f2", s * 25 - 6, -12, 12, 23, 5);
        box("#1677d9", s * 25 - 6, -4, 12, 5, 1);
      }
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 9 + t.id) * 4;
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          shape(
            i % 2 ? "#6fe8ff" : "#ffffff",
            [s * 14, -4 + i * 5],
            [s * (60 - i * 9), -36 + i * 14 - flap],
            [s * (42 - i * 6), -14 + i * 11],
          );
    },
    (t: Tower) => {
      glow(0, -4, 60, "#1fd8ff", 0.55);
      for (let i = 0; i < 2; i++) {
        const tilt = i ? -0.5 : 0.5,
          a = shared.G.t * (i ? -5 : 6) + t.id;
        cx.beginPath();
        cx.ellipse(0, -6, 46, 17, tilt, 0, 7);
        cx.strokeStyle = "rgba(120,235,255,.85)";
        cx.lineWidth = 1.8;
        cx.stroke();
        cx.beginPath();
        cx.ellipse(0, -6, 46, 17, tilt, a, a + 1.4);
        cx.strokeStyle = "#ffffff";
        cx.lineWidth = 4;
        cx.stroke();
      }
    },
  ],
  // Coins: a golden treasure pile
  coin: [
    () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) coinDisc(s * 26, 12 - i * 4, 6);
    },
    () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) coinDisc(s * 37, 12 - i * 4, 6);
    },
    (t: Tower) => {
      for (let i = 0; i < 10; i++) {
        const a = Math.PI + (i * Math.PI) / 9;
        line(
          0,
          -8,
          Math.cos(a + Math.sin(shared.G.t + t.id) * 0.1) * 54,
          -8 + Math.sin(a) * 54,
          "rgba(255,215,40,.75)",
          4,
        );
      }
    },
    (t: Tower) => {
      glow(0, -20, 58, "#ffd000", 0.75);
      for (let i = 0; i < 7; i++) {
        const k = (shared.G.t * 0.6 + i / 7) % 1;
        coinDisc(-45 + ((i * 37 + t.id) % 90), -62 + k * 65, 5);
      }
    },
  ],
  // Cookies: a sweet shop with giant cookies and sprinkles
  cookie: [
    () => {
      for (const s of [-1, 1]) cookieDisc(s * 27, 8, 9);
    },
    () => {
      for (const s of [-1, 1]) {
        line(s * 31, 8, s * 31, -30, "#ffffff", 4);
        for (let i = 0; i < 5; i++)
          circle(s * 31, -34, 11 - i * 2.2, i % 2 ? "#ffffff" : "#ff6fb5");
      }
    },
    () => cookieDisc(0, -30, 22),
    (t: Tower) => {
      glow(0, -20, 55, "#ff6fb5", 0.6);
      for (let i = 0; i < 5; i++) {
        const a = shared.G.t * 1.3 + (i * 6.283) / 5 + t.id;
        cookieDisc(Math.cos(a) * 49, -14 + Math.sin(a) * 28, 8);
      }
    },
  ],
};
