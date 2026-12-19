import type { Thing } from "../types";
import {
  TT,
  rr,
  shared,
} from "../game";

// TWEAK ME: upgrade looks. Every gadget has its own parts for each path.
// Each line in a list is one upgrade: first, second, third (and fourth).
// B = box(colour, x, y, width, height)   D = dot(colour, x, y, size)
// P = pointy shape(colour, corners...)   L = line(colour, thickness, points...)
// O = hoop(colour, x, y, size, thickness)    up is a MINUS y number.

function B(color: string, x: number, y: number, w: number, h: number) {
  shared.pc.fillStyle = color;
  rr(shared.pc, x, y, w, h, 2);
  shared.pc.fill();
}
function D(color: string, x: number, y: number, r: number) {
  shared.pc.fillStyle = color;
  shared.pc.beginPath();
  shared.pc.arc(x, y, r, 0, 7);
  shared.pc.fill();
}
function trace(p: number[]) {
  shared.pc.beginPath();
  shared.pc.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) shared.pc.lineTo(p[i], p[i + 1]);
}
function P(color: string, ...p: number[]) {
  trace(p);
  shared.pc.closePath();
  shared.pc.fillStyle = color;
  shared.pc.fill();
}
function L(color: string, width: number, ...p: number[]) {
  trace(p);
  shared.pc.strokeStyle = color;
  shared.pc.lineWidth = width;
  shared.pc.stroke();
}
function O(color: string, x: number, y: number, r: number, width: number) {
  shared.pc.strokeStyle = color;
  shared.pc.lineWidth = width;
  shared.pc.beginPath();
  shared.pc.arc(x, y, r, 0, 7);
  shared.pc.stroke();
}
const both = (f: (side: number) => void) => [-1, 1].forEach(f); // draws on the left and the right
const wave = (speed: number, size: number) => Math.sin(shared.G.t * speed) * size;
function orbit(n: number, rx: number, ry: number, y: number, speed: number, f: (...args: any[]) => any) {
  for (let i = 0; i < n; i++) {
    const a = shared.G.t * speed + (i * 6.283) / n;
    f(Math.cos(a) * rx, y + Math.sin(a) * ry, i);
  }
}
// TWEAK ME: how upgrades look. Each gadget path lists its parts: tiers 1, 2, 3 are small and match the upgrade name, tier 4 is the big one.
export const ART: Record<string, Record<string, (() => void)[]>> = {
  lasertower: {
    power: [
      () => both((s: number) => P("#1d4f99", s * 17, -10, s * 28, -14, s * 28, -2, s * 17, 2)),
      () => O("#ff6a1f", 0, 2, 18, 2.5),
      () => {
        D("#ff3b3b", 0, -22, 5);
        D("#ffb02e", 0, -22, 2.5);
      },
      () => {
        both((s: number) => P("#3a1410", s * 22, 24, s * 36, -40, s * 14, -14));
        P("#ffd23f", -7, -30, 0, -52 - wave(12, 6), 7, -30);
        orbit(8, 44, 34, 2, -3, (x: number, y: number, i: number) => D(i % 2 ? "#ff3b3b" : "#ffb02e", x, y, 5));
      },
    ],
    speed: [
      () => {
        D("#4a4650", 21, -8, 5);
        D("#ff2b4e", 21, -8, 2);
      },
      () => D("#fff", 0, -22, 4 + wave(8, 1)),
      () => B("#cfd8e3", 22, -14, 3, 16),
      () => orbit(14, 42, 42, 2, 4, (x: number, y: number, i: number) => L(i % 2 ? "#ff2b4e" : "#ff4fd8", 4, x * 0.7, y * 0.7 + 0.6, x, y)),
    ],
  },
  blender: {
    power: [
      () => both((s: number) => P("#e6ebf2", s * 14, 2, s * 22, -2, s * 16, 7)),
      () => [-9, 7].forEach((x, i) => D("#b45cff", x, 21 + wave(6 + i, 2), 4)),
      () => B("#e2453c", -17, -31, 34, 7),
      () => {
        // pulp apocalypse: golden crown and bubbling pulp
        B("#ffd23f", -22, -40, 44, 7);
        [-18, -6, 6, 18].forEach((x) => P("#ffd23f", x - 5, -40, x, -54, x + 5, -40));
        [-26, 0, 26].forEach((x, i) => D("#ff5fa2", x, 30 + wave(8 + i, 3), 7));
        O("rgba(255,95,162,.7)", 0, 4, 38, 3);
      },
    ],
    speed: [
      () => both((s: number) => L("#4db8ff", 2.5, s * 19, -8, s * 27, -5)),
      () => O("rgba(200,235,255,.9)", 0, -2, 24, 2.5),
      () => orbit(3, 28, 18, -4, 6, (x: number, y: number, i: number) => D(["#ff3b3b", "#ffd23f", "#7ed67e"][i % 3], x, y, 4)),
      () => {
        // cyclone: whirling rings of wind
        [30, 42, 54].forEach((r, i) => O("rgba(200,235,255,.6)", wave(10 + i * 3, 3), -4, r, 2));
        orbit(10, 50, 38, -4, 13, (x: number, y: number, i: number) => D(["#4db8ff", "#fff"][i % 2], x, y, 4));
      },
    ],
  },
  fork: {
    power: [
      () => P("#d3d8df", -3, -17, 0, -30, 3, -17),
      () => O("#e2453c", 0, -23, 7, 3),
      () => both((s: number) => {
        L("#e2453c", 2.5, s * 31, -4, s * 21, -4);
        P("#e2453c", s * 20, -9, s * 20, 1, s * 14, -4);
      }),
      () => {
        // metal maelstrom: whirling steel storm
        [28, 38].forEach((r, i) => O("rgba(150,165,190,.65)", wave(9 + i * 3, 3), -4, r, 3));
        orbit(9, 42, 30, -4, 9, (x: number, y: number, i: number) => (i % 2 ? B("#c9d1dc", x - 7, y - 2, 14, 4) : P("#8a94a3", x - 5, y + 5, x, y - 7, x + 5, y + 5)));
        both((s: number) => P("#fff23d", s * 14, -26, s * 26, -44, s * 22, -30, s * 33, -34, s * 16, -16));
      },
    ],
    speed: [
      () => both((s: number) => L("#4db8ff", 2, s * 19, -6, s * 28, -8)),
      () => O("#4db8ff", 0, 0, 26, 1.5),
      () => {
        D("#ffd23f", 23, -10, 5);
        D("#c98a1f", 23, -10, 2);
      },
      () => {
        // magnet scam: sneaky top hat, mask, money bags and flying bills
        B("#1f1b24", -20, -23, 40, 6);
        B("#1f1b24", -12, -45, 24, 23);
        B("#3f9b3f", -12, -29, 24, 5);
        B("#1f1b24", -13, -12, 26, 7);
        both((s: number) => {
          D("#fff", s * 6, -8.5, 2.5);
          D("#c9a05b", s * 31, 14, 11);
          B("#8a5a2b", s * 31 - 5, 0, 10, 5);
          B("#3f9b3f", s * 31 - 1.5, 9, 3, 11);
        });
        orbit(4, 44, 30, -6, 3, (x: number, y: number) => (B("#7ed67e", x - 8, y - 5, 16, 10), D("#2f7d32", x, y, 3)));
      },
    ],
  },
  pepper: {
    power: [
      () => B("#e2453c", -9, -18, 18, 4),
      () => {
        P("#ff6a1f", -5, -18, 0, -30 - wave(10, 2), 5, -18);
        P("#ffd23f", -2.5, -18, 0, -25, 2.5, -18);
      },
      () => {
        P("#e2453c", 9, -12, 21, -24, 25, -19, 15, -9);
        B("#3f9b3f", 20, -28, 5, 4);
      },
      () => {
        // the castle: wall, two towers with mini shakers, flag
        B("#9aa0aa", -26, 10, 52, 14);
        [-24, -12, 0, 12].forEach((x) => B("#9aa0aa", x + 2, 5, 8, 7));
        B("#2b2320", -6, 15, 12, 9);
        both((s: number) => {
          B("#7d838e", s * 34 - 10, -2, 20, 28);
          [-10, -3, 4].forEach((x) => B("#7d838e", s * 34 + x, -7, 6, 6));
          D("#2f2d33", s * 34, -13, 8);
          D("#d3d8df", s * 34, -14, 5);
          L("#8a5a2b", 3, s * 34, 6, s * 40, 18);
        });
        L("#8a5a2b", 3, 0, -46, 0, -64);
        P("#e2453c", 1, -64, 20 + wave(6, 2), -59, 1, -53);
      },
    ],
    speed: [
      () => [-5, 5].forEach((y) => L("#4db8ff", 2, -27, y, -18, y)),
      () => both((s: number) => B("#8a8f98", s * 9 - 2, -22, 4, 8)),
      () => {
        O("#35a7ff", 0, 0, 22, 1.5);
        orbit(1, 22, 22, 0, 5, (x: number, y: number) => D("#35a7ff", x, y, 3));
      },
      () => {
        // the accelerator: a spinning plasma ring
        O("#4a4650", 0, 0, 31, 7);
        O("#d58cff", 0, 0, 31, 2.5);
        [0, 1, 2, 3, 4, 5].forEach((i) => {
          const a = (i * 6.283) / 6;
          D("#2f2d33", Math.cos(a) * 31, Math.sin(a) * 31, 5);
        });
        orbit(3, 31, 31, 0, 12, (x: number, y: number) => (D("#7df9ff", x, y, 4.5), D("#fff", x, y, 2)));
      },
    ],
  },
  toaster: {
    power: [
      () => D("#d9a05b", 24, 12, 6),
      () => B("#e3b071", 18, -4, 11, 11),
      () => {
        L("#d9a05b", 7, -24, 12, -14, 4);
        [-22, -18, -14].forEach((x) => D("#3f9b3f", x, 9 - (x + 22) * 0.4, 1.5));
      },
      () => {
        // the fortress: brick wall, towers with toast cannons, flag
        B("#b5653a", -26, 12, 52, 13);
        [-24, -12, 0, 12].forEach((x) => B("#b5653a", x + 2, 7, 8, 7));
        both((s: number) => {
          B("#8f4b2a", s * 34 - 10, -4, 20, 30);
          [-10, -3, 4].forEach((x) => B("#8f4b2a", s * 34 + x, -9, 6, 6));
          B("#d9a05b", s * 34 - 7, -22, 14, 13);
          B("#2b2320", s * 34 - 3, 6, 6, 9);
        });
        L("#8a5a2b", 3, 0, -38, 0, -58);
        P("#ffb02e", 1, -58, 20 + wave(6, 2), -53, 1, -47);
      },
    ],
    speed: [
      () => L("#c9d1dc", 2.5, -9, 14, 9, 17, -9, 20, 9, 23),
      () => P("#8a8f98", 18, 12, 30, -6, 32, 12),
      () => [0, 1, 2].forEach((i) => B("#e3b071", -31, -6 + i * 7, 7, 5)),
      () => {
        // the tornado: spinning wind rings and flying toast
        [0, 1, 2].forEach((i) => O("rgba(255,255,255,.7)", wave(8 + i, 4), 10 - i * 12, 22 + i * 6, 2.5));
        orbit(5, 38, 22, -8, 7, (x: number, y: number) => {
          B("#8a5a2b", x - 6, y - 6, 12, 12);
          B("#e3b071", x - 4, y - 4, 8, 8);
        });
      },
    ],
  },
  freezer: {
    power: [
      () => [[-24, 8], [-18, 15], [-27, 17]].forEach((p) => B("#bfe9ff", p[0], p[1], 6, 6)),
      () => O("#96d7ff", 0, 0, 21, 2),
      () => orbit(3, 24, 24, 0, 2, (x: number, y: number) => D("#fff", x, y, 3)),
      () => {
        // ice age: ice castle with crystal towers and a snowy flag
        B("#8fd0f5", -26, 12, 52, 13);
        [-24, -12, 0, 12].forEach((x) => B("#bfe9ff", x + 2, 7, 8, 7));
        both((s: number) => {
          B("#6fb8e8", s * 34 - 10, -4, 20, 30);
          P("#e8f8ff", s * 34 - 11, -4, s * 34, -30, s * 34 + 11, -4);
          D("#fff", s * 34, 8, 4);
        });
        L("#4a4650", 3, 0, -38, 0, -60);
        P("#fff", 1, -60, 20 + wave(6, 2), -55, 1, -49);
      },
    ],
    speed: [
      () => [-8, 0].forEach((y) => L("#8fdcff", 2, 19, y, 31, y)),
      () => O("#bfe9ff", 0, 0, 27, 1.5),
      () => [0, 1, 2, 3].forEach((i) => {
        const a = shared.G.t * 8 + i * 1.57;
        L("#e8f8ff", 3, 0, -26, Math.cos(a) * 9, -26 + Math.sin(a) * 9);
      }),
      () => {
        // hailstorm: dark cloud raining hailstones
        [-14, 0, 14].forEach((x, i) => D("#6b7c93", x, i === 1 ? -42 : -37, 12));
        B("#6b7c93", -22, -39, 44, 11);
        [-18, -6, 6, 18].forEach((x, i) => D("#e8f8ff", x, -26 + ((shared.G.t * 45 + i * 11) % 30), 3.5));
        orbit(6, 36, 28, 0, -5, (x: number, y: number) => D("#96d7ff", x, y, 4));
      },
    ],
  },
  micro: {
    power: [
      () => B("#ff6a1f", -9, 4, 18, 8),
      () => [-8, 0, 8].forEach((x, i) => D("#ff6a1f", x, 22 + ((shared.G.t * 14 + i * 5) % 8), 2.5)),
      () => {
        D("#ffd23f", 24, -10, 6);
        D("#c98a1f", 24, -10, 2.5);
      },
      () => {
        // fiery forge: dark stone furnace, glowing mouth, chimneys, anvil
        B("#3a2f2d", -28, 8, 56, 18);
        B("#ff6a1f", -12, 13, 24, 11);
        B("#ffd23f", -6, 17, 12, 7 + wave(9, 2));
        both((s: number) => {
          B("#3a2f2d", s * 31 - 7, -30, 14, 44);
          B("#ff3b3b", s * 31 - 9, -34, 18, 6);
          D("#ffb02e", s * 31, -42 - ((shared.G.t * 22 + s * 7 + 14) % 14), 5);
        });
        B("#8a8f98", -10, -24, 20, 6);
        B("#8a8f98", -4, -19, 8, 5);
      },
    ],
    speed: [
      () => [-6, 0, 6].forEach((x) => L("#4db8ff", 2, x, -22, x + 3, -28 - wave(8, 2))),
      () => both((s: number) => B("#8a8f98", s * 20 - 3, -8, 6, 16)),
      () => {
        B("#4a4650", -9, -30, 18, 4);
        [-6, 0, 6].forEach((x) => B("#ffd23f", x - 1.5, -37, 3, 7));
      },
      () => {
        // restaurant chain: striped awning, golden chain, neon sign
        B("#7a1f1f", -27, -33, 54, 8);
        [-27, -18, -9, 0, 9, 18].forEach((x, i) => {
          B(i % 2 ? "#fff" : "#e2453c", x, -26, 9, 9);
          D(i % 2 ? "#fff" : "#e2453c", x + 4.5, -17, 4.5);
        });
        B("#2b2320", -17, -50, 34, 15);
        [-9, 0, 9].forEach((x, i) => D((Math.floor(shared.G.t * 5) + i) % 3 ? "#ffd23f" : "#fff", x, -42.5, 3.5));
        orbit(10, 37, 28, 0, 3, (x: number, y: number) => O("#ffd23f", x, y, 4, 2));
      },
    ],
  },
  bakery: {
    coin: [
      () => [14, 10, 6].forEach((y) => B("#ffd23f", 18, y, 12, 3)),
      () => {
        B("#3f9b3f", -33, 2, 15, 17);
        B("#d8f5c8", -30, 5, 9, 5);
      },
      () => {
        D("#ffd23f", 0, -32, 8);
        B("#8a5a00", -1.5, -37, 3, 10);
      },
      () => {
        P("#ffd23f", -34, 22, -20, 6, -6, 22);
        P("#ffe98a", 4, 22, 20, 4, 36, 22);
        orbit(4, 28, 12, -22, 3, (x: number, y: number) => D("#ffd23f", x, y, 4));
      },
    ],
    cookie: [
      () => {
        B("#8a8f98", -34, 14, 18, 4);
        [-30, -21].forEach((x) => D("#c98a44", x, 11, 4.5));
      },
      () => {
        D("#c98a44", 24, 8, 11);
        [19, 27, 24].forEach((x, i) => D("#4a2c17", x, 3 + i * 5, 2));
      },
      () => {
        D("#fff", 0, -33, 8);
        both((s: number) => D("#fff", s * 7, -29, 6));
        B("#fff", -9, -29, 18, 8);
      },
      () => orbit(5, 32, 14, -12, 1.5, (x: number, y: number) => (D("#c98a44", x, y, 5), D("#4a2c17", x, y, 1.8))),
    ],
  },
  gatling: {
    power: [
      () => both((s: number) => B("#5a5f68", s * 20 - 5, 6, 10, 15)),
      () => [-14, -5, 4, 13].forEach((x) => P("#ffd23f", x - 3, -16, x, -27, x + 3, -16)),
      () => {
        B("#2f4a1a", -12, -40, 24, 12);
        D("#e2453c", 0, -34, 4);
      },
    ],
    speed: [
      () => O("#b6ff3b", 0, 0, 25, 3),
      () => orbit(4, 25, 25, 0, 7, (x: number, y: number) => D("#fff", x, y, 4)),
      () => both((s: number) => P("#7be01f", s * 18, -14, s * 40, -24, s * 32, -10, s * 40, -4, s * 20, 2)),
    ],
  },
  megatoast: {
    power: [
      () => B("#e2453c", -30, 14, 60, 7),
      () => {
        P("#fff", -9, -34, -14, -47, -4, -43, 0, -52, 4, -43, 14, -47, 9, -34);
      },
      () => both((s: number) => (B("#c98a44", s * 30 - 6, -14, 12, 22), B("#f7e2b5", s * 30 - 3, -10, 6, 13))),
    ],
    speed: [
      () => both((s: number) => D("#4a4650", s * 21, 21, 6)),
      () => both((s: number) => B("#8a8f98", s * 32 - 4, -2, 8, 20)),
      () => both((s: number) => P("#4db8ff", s * 28, 18, s * 36, 18, s * 32, 32 + wave(30, 4))),
    ],
  },
  blizzard: {
    power: [
      () => orbit(6, 26, 26, 0, 0.5, (x: number, y: number) => P("#bfe9ff", x - 4, y, x, y - 8, x + 4, y, x, y + 8)),
      () => {
        D("#fff", 0, -26, 9);
        D("#fff", 0, -39, 6);
        P("#f39a2b", 0, -40, 11, -38, 0, -36);
      },
      () => both((s: number) => P("#5aa9d6", s * 20, 22, s * 30, -16, s * 38, 22)),
    ],
    speed: [
      () => O("#fff", 0, 0, 27, 2),
      () => orbit(3, 34, 34, 0, -5, (x: number, y: number) => O("#e8fbff", x, y, 7, 2)),
      () => [-28, -34, -40].forEach((y, i) => L("#96d7ff", 4, -18 + i * 5 + wave(8, 5), y, 18 - i * 5 + wave(8, 5), y)),
    ],
  },
  thunder: {
    power: [
      () => both((s: number) => B("#c9772b", s * 25 - 3, -8, 6, 27)),
      () => both((s: number) => D("#fff23d", s * 25, -12, 6 + wave(13, 2))),
      () => L("#fff23d", 4, -25, -12, -14, -42, -3, -32, 6, -50, 12, -34, 25, -12),
    ],
    speed: [
      () => both((s: number) => D("#8b93ad", s * 27, 4, 8)),
      () => [-16, -6, 6, 16].forEach((x, i) => L("#4db8ff", 2, x, 20, x - 3, 28 + ((shared.G.t * 30 + i * 4) % 8))),
      () => ["#e2453c", "#ffd23f", "#46b35a"].forEach((c, i) => L(c, 3, -26 + i * 4, -24, 0, -46 + i * 4, 26 - i * 4, -24)),
    ],
  },
  bomber: {
    power: [
      () => both((s: number) => D("#2b2320", s * 25, 12, 8)),
      () => {
        D("#2b2320", 0, -28, 10);
        L("#c98a44", 2, 0, -38, 7, -44);
        D("#ffd23f", 8, -45, 3 + wave(25, 2));
      },
      () => orbit(8, 30, 30, 0, 1, (x: number, y: number) => P("#ff3b3b", x - 4, y + 3, x, y - 6, x + 4, y + 3)),
    ],
    speed: [
      () => B("#ff3b3b", -26, 16, 52, 5),
      () => both((s: number) => (B("#c98a44", s * 28 - 5, -10, 10, 24), L("#4a2c17", 2, s * 28 - 5, -2, s * 28 + 5, -2))),
      () => {
        L("#4a2c17", 3, -14, -14, -14, -40);
        P("#ffd23f", -14, -40, 10 + wave(10, 4), -34, -14, -27);
      },
    ],
  },
  laser: {
    power: [
      () => both((s: number) => P("#ff4fd8", s * 18, 18, s * 32, 22, s * 24, 4)),
      () => P("#fff", -6, -28, 0, -42, 6, -28, 0, -22),
      () => O("#ff4fd8", 0, -4, 31 + wave(6, 3), 5),
    ],
    speed: [
      () => both((s: number) => B("#4db8ff", s * 24 - 3, 0, 6, 18)),
      () => orbit(2, 28, 9, -4, 8, (x: number, y: number) => D("#7df9ff", x, y, 5)),
      () => orbit(3, 34, 34, 0, 4, (x: number, y: number) => L("#7df9ff", 3, x * 0.65, y * 0.65, x, y)),
    ],
  },
  iceshooter: {
    power: [
      () => B("#1d5f99", -24, 14, 48, 7),
      () => both((s: number) => B("#bfe9ff", s * 27 - 7, 2, 14, 14)),
      () => P("#e8f8ff", -14, -22, -18, -42, -7, -32, 0, -48, 7, -32, 18, -42, 14, -22),
    ],
    speed: [
      () => B("#4db8ff", -31, -12, 9, 26),
      () => L("#96d7ff", 4, -27, -12, -20, -30, 0, -26),
      () => [0, 1, 2].forEach((i) => D("#e8f8ff", -12 + i * 12, -30 - ((shared.G.t * 25 + i * 7) % 20), 4)),
    ],
  },
  plasma: {
    power: [
      () => both((s: number) => D("#d58cff", s * 26, 10, 7)),
      () => O("#d58cff", 0, -12, 21, 3),
      () => orbit(3, 29, 13, -22, 3, (x: number, y: number) => (D("#fff", x, y, 6), D("#a53dff", x, y, 3.5))),
    ],
    speed: [
      () => both((s: number) => P("#7dffb0", s * 20, -4, s * 36, 4, s * 20, 12)),
      () => L("#7dffb0", 3, -17, -23, -10, -40, 0, -30, 10, -40, 17, -23),
      () => orbit(8, 33, 33, -4, -6, (x: number, y: number, i: number) => B(i % 2 ? "#7dffb0" : "#d58cff", x - 3, y - 3, 6, 6)),
    ],
  },
  icecube: {
    power: [
      () => both((s: number) => B("#1d3b5c", s * 26 - 4, -6, 8, 26)),
      () => both((s: number) => P("#e8f8ff", s * 22, -6, s * 28, -30, s * 34, -6)),
      () => {
        D("#2b2320", 0, 20, 8);
        D("#fff", 0, 19, 6);
        both((s: number) => D("#2b2320", s * 2.5, 18, 1.5));
      },
    ],
    speed: [
      () => B("#4a4650", -28, 18, 56, 8),
      () => [-20, -7, 7, 20].forEach((x) => D("#c9d1dc", x, 22, 3)),
      () => both((s: number) => (B("#bfe9ff", s * 31 - 6, -22 + wave(12, 4) * s, 12, 12), L("#4a4650", 3, s * 31, -10, s * 22, 4))),
    ],
  },
  fire: {
    power: [
      () => [-20, -7, 7, 20].forEach((x) => D("#8a8f98", x, 20, 6)),
      () => both((s: number) => P("#ff6a1f", s * 23, 14, s * 34, -14 - wave(11, 5), s * 38, 14)),
      () => {
        both((s: number) => P("#2b211b", s * 18, -14, s * 32, -36, s * 8, -16));
        both((s: number) => D("#fff23d", s * 7, -9, 3));
      },
    ],
    speed: [
      () => B("#2b211b", -33, -2, 12, 14),
      () => L("#c9772b", 4, -27, -2, -27, -24, -10, -22),
      () => orbit(7, 33, 25, -2, 6, (x: number, y: number, i: number) => D(i % 2 ? "#ffd23f" : "#ff3b3b", x, y, 4)),
    ],
  },
};
for (const k of Object.keys(TT)) if (TT[k].base === "fork") ART[k] = ART.fork;
ART.megablender = {
  chop: [
    () => orbit(4, 30, 24, 0, 10, (x: number, y: number) => D("#dfe8f5", x, y, 5)),
    () => both((s: number) => L("#e2453c", 3, s * 10, -4, s * 40, -4 + wave(10, 3))),
    () => {
      [40, 50].forEach((r, i) => O("rgba(226,69,60,.8)", wave(9 + i * 3, 3), 0, r, 3));
      orbit(8, 46, 34, 0, 12, (x: number, y: number) => D("#ffffff", x, y, 4));
    },
  ],
  blend: [
    () => orbit(3, 36, 28, 0, 6, (x: number, y: number) => O("rgba(180,92,255,.85)", x * 0.5, y * 0.5, 16, 3)),
    () => {
      // witch hat and bubbling cauldron smoke
      P("#2b1b3d", -18, -30, 4, -64, 8, -48, 18, -30);
      B("#2b1b3d", -27, -32, 54, 6);
      B("#8dff2f", -11, -39, 28, 5);
      both((s: number) => D("#ff4fd8", s * 33, 6 - ((shared.G.t * 24 + s * 8 + 16) % 30), 5));
    },
    () => {
      [46, 56].forEach((r, i) => O("rgba(255,79,216,.7)", wave(7 + i * 4, 4), 0, r, 3));
      orbit(7, 52, 40, 0, 8, (x: number, y: number, i: number) => D(["#ff3b3b", "#ffd23f", "#7ed67e", "#b45cff"][i % 4], x, y, 6));
    },
  ],
};
ART.annihilator = {
  gamma: [
    () => both((s: number) => B("#8dff2f", s * 30 - 5, -6, 10, 24)),
    () => (L("#d4ff6a", 2.5, 0, -28, 0, -54), D("#ff3b3b", 0, -56, 4)),
    () => orbit(6, 40, 30, 2, 5, (x: number, y: number) => D("#c8ff5c", x, y, 5)),
    () => {
      // critical meltdown: a red hot ring
      O("#ff3b3b", 0, 2, 44 + wave(10, 3), 3);
      orbit(4, 44, 32, 2, -7, (x: number, y: number) => D("#ffd23f", x, y, 5));
    },
  ],
  nuke: [
    () => both((s: number) => (B("#6fd321", s * 31 - 8, 2, 16, 22), B("#2f2d33", s * 31 - 8, 9, 16, 4), D("#d4ff6a", s * 31, -3 - wave(7, 3), 4))),
    () => orbit(8, 36, 30, 2, 7, (x: number, y: number) => D("#c9d1dc", x, y, 4)),
    () => {
      O("#8dff2f", 0, 2, 40 + wave(8, 3), 2);
      orbit(3, 42, 16, 2, 4, (x: number, y: number) => D("#d4ff6a", x, y, 5));
      orbit(3, 16, 42, 2, -5, (x: number, y: number) => D("#d4ff6a", x, y, 5));
    },
    () => {
      // missile silos with nukes ready
      both((s: number) => {
        B("#4a5340", s * 44 - 9, 4, 18, 22);
        B("#e6ebf2", s * 44 - 5, -22, 10, 28);
        P("#e2453c", s * 44 - 5, -22, s * 44, -34, s * 44 + 5, -22);
        B("#ffd23f", s * 44 - 5, -10, 10, 5);
      });
    },
  ],
};
ART.wheatfarm = {
  tractor: [
    () => (B("#d9342b", 22, 4, 22, 10), B("#f5e6c8", 24, -6, 10, 10), D("#2b2320", 27, 16, 6), D("#2b2320", 40, 15, 4)),
    () => (B("#d9342b", -44, 4, 22, 10), B("#f5e6c8", -34, -6, 10, 10), D("#2b2320", -39, 16, 6), D("#2b2320", -26, 15, 4), D("#999999", -34, -10 - ((shared.G.t * 20) % 20), 4)),
    () => orbit(3, 46, 32, 0, 4, (x: number, y: number) => (B("#d9342b", x - 8, y - 4, 16, 8), D("#2b2320", x, y + 5, 4))),
    () => {
      O("#ffd23f", 0, 0, 46 + wave(7, 3), 3);
      orbit(6, 48, 34, 0, 6, (x: number, y: number) => D("#ffe27a", x, y, 5));
    },
  ],
  wheat: [
    () => both((s: number) => (L("#c9a23a", 2.5, s * 32, 12, s * 32 + wave(4 + s, 2), -4), D("#f4d56a", s * 32 + wave(4 + s, 2), -6, 4))),
    () => both((s: number) => (B("#d9342b", s * 34 - 9, 4, 18, 9), D("#2b2320", s * 34 - 5, 15, 5), D("#2b2320", s * 34 + 6, 15, 4))),
    () => orbit(5, 40, 28, 0, 3, (x: number, y: number) => D("#ffd23f", x, y, 5)),
    () => {
      // true bread: a golden loaf crown and sparkling wheat
      B("#c98a44", -16, -42, 32, 12);
      D("#e0a85c", -8, -42, 7);
      D("#e0a85c", 8, -42, 7);
      O("#ffd23f", 0, 0, 44 + wave(6, 3), 2);
      orbit(6, 46, 32, 0, 5, (x: number, y: number) => D("#fff4b0", x, y, 4));
    },
  ],
};
ART.godthunder = {
  storm: [
    () => both((s: number) => D("#ffe14d", s * 28, 14 + wave(5 + s, 2), 5)),
    () => orbit(4, 34, 18, -26, 3, (x: number, y: number) => D("#bfd8ff", x, y, 4)),
    () => {
      B("#ffe14d", -26, -30, 52, 5);
      orbit(6, 38, 26, -2, 4, (x: number, y: number) => D("#ffffff", x, y, 4));
    },
    () => {
      O("#ffe14d", 0, 0, 46 + wave(7, 3), 3);
      orbit(8, 48, 34, 0, 6, (x: number, y: number, i: number) => D(["#ffffff", "#ffe14d"][i % 2], x, y, 5));
    },
  ],
};
ART.antarctica = {
  ice: [
    () => both((s: number) => D("#ffffff", s * 28, 14 + wave(5 + s, 2), 5)),
    () => orbit(4, 34, 18, -26, 3, (x: number, y: number) => D("#cdeeff", x, y, 4)),
    () => {
      B("#cdeeff", -26, -30, 52, 5);
      orbit(6, 38, 26, -2, 4, (x: number, y: number) => D("#ffffff", x, y, 4));
    },
    () => {
      O("#9fdcff", 0, 0, 46 + wave(7, 3), 3);
      orbit(8, 48, 34, 0, 6, (x: number, y: number, i: number) => D(["#ffffff", "#9fdcff"][i % 2], x, y, 5));
    },
  ],
};
// Draws the upgrade parts a gadget has earned so far.
ART.odyssey = { power: [], speed: [] };
// the Sink Tower's upgrade parts
ART.sink = {
  power: [
    () => B("#e2453c", -5, -24, 10, 4),
    () => both((s: number) => D("#bfe9ff", s * 22, 4 + wave(6 + s, 2), 4)),
    () => both((s: number) => B("#4a4650", s * 22 - 3, -6, 6, 18)),
    () => {
      // tidal wave: a big curling wave on top
      O("rgba(77,184,255,.8)", 0, -14, 28, 5);
      [-20, -8, 4, 16].forEach((x, i) => D("#ffffff", x, -34 + wave(5 + i, 3), 4));
    },
  ],
  speed: [
    () => D("#4db8ff", 12, 8 + wave(7, 3), 3),
    () => both((s: number) => L("#4db8ff", 2.5, s * 16, -6, s * 26, -2)),
    () => orbit(3, 26, 14, 0, 4, (x: number, y: number) => D("#bfe9ff", x, y, 3)),
    () => {
      // flood machine: spinning rings of water
      [30, 42].forEach((r, i) => O("rgba(77,184,255,.6)", wave(9 + i * 3, 3), -2, r, 3));
      orbit(8, 44, 30, -2, 8, (x: number, y: number, i: number) => D(["#4db8ff", "#fff"][i % 2], x, y, 4));
    },
  ],
};
ART.hydrolaser = ART.sink;
ART.frosthose = ART.freezer;
ART.steamoven = ART.toaster;
ART.lasershaker = ART.pepper;
ART.prismoven = ART.micro;
ART.frostlaser = ART.lasertower;
ART.lasertoaster = ART.toaster;
// the Bakery fusions have one path, "bake", drawn like their gadget's Power path
ART.factory = { bake: ART.bakery.coin };
ART.coincannon = { bake: ART.pepper.power };
ART.donut = { bake: ART.toaster.power };
ART.icecream = { bake: ART.freezer.power };
ART.goldzap = { bake: ART.micro.power };
ART.cakemixer = { bake: ART.blender.power };
ART.sugarlaser = { bake: ART.lasertower.power };
ART.syrupfountain = { bake: ART.sink.power };
