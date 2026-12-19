import type { Tower } from "../types";
import {
  BEHIND,
  OWN_BEHIND,
  THEME,
  TRIM,
  TT,
  baseOf,
  box,
  circle,
  cx,
  glow,
  line,
  shape,
  shared,
  tierOf,
} from "../game";

// the base the gadget stands on: its shape and colour show which path it is on
export function drawStand(t: Tower) {
  const tier = tierOf(t);
  if (!tier) return;
  const theme = THEME[t.path!],
    color = theme ? theme.color : TRIM[baseOf(t.type)] || "#ffd740",
    skin = theme || {
      dark: "#2b2448",
      mid: "#6b6f86",
      light: "#e6ebf2",
      points: 8,
      deep: 0.8,
    };
  cx.save();
  cx.translate(0, 7);
  cx.scale(1, 0.78);
  const spin =
    t.path === "speed" ? shared.G.t * (1 + tier) : t.path === "power" ? 0 : shared.G.t * 0.5;
  const jagged = (r: number, turn: number) =>
    Array.from({ length: skin.points * 2 }, (_, i): [number, number] => {
      const d = i % 2 ? r * skin.deep : r,
        a = (i * Math.PI) / skin.points + turn;
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
  if (tier >= 3) glow(0, 0, 50, color, 0.45 + Math.sin(shared.G.t * 4 + t.id) * 0.12);
  shape(skin.dark, ...jagged(27 + tier * 4, spin + t.id));
  if (tier >= 2)
    shape(skin.light, ...jagged(23 + tier * 2.5, -spin * 0.5 + t.id + 0.3));
  circle(0, 0, 23, skin.mid, skin.dark, 1.5);
  for (let i = 0; i < 3 + tier * 2; i++) {
    const a = (i * 6.283) / (3 + tier * 2);
    circle(Math.cos(a) * 20, Math.sin(a) * 20, 1.6, skin.light);
  }
  if (tier >= 4) {
    cx.setLineDash([9, 5, 2, 5]);
    cx.lineDashOffset = -shared.G.t * 22;
    circle(0, 0, 40, null, color, 3);
    cx.lineDashOffset = shared.G.t * 16;
    circle(0, 0, 45, null, "#ffffff", 1);
    cx.setLineDash([]);
  }
  cx.restore();
  // biggest pieces first, so smaller ones stay visible in front
  // a fusion is two gadgets in one: its left half is dressed like the first, its right half like the second
  const pair = t.parts ? [baseOf(t.parts[0]), baseOf(t.parts[1])] : TT[t.type].mix;
  if (pair)
    pair.forEach((g, side) => {
      const behind = (OWN_BEHIND[g] || BEHIND)[t.path!];
      if (!behind) return;
      cx.save();
      cx.beginPath();
      cx.rect(side ? 0 : -300, -300, 300, 600);
      cx.clip();
      for (let i = tier - 1; i >= 0; i--) behind[i](t);
      cx.restore();
    });
  else {
    const behind = (OWN_BEHIND[baseOf(t.type)] || BEHIND)[t.path!];
    if (behind) {
      cx.save();
      for (let i = tier - 1; i >= 0; i--) behind[i](t);
      cx.restore();
    }
  }
}
// For each gadget: what gets added at tier 1, 2, 3 and 4. s is -1 for left, 1 for right.
export const EXTRAS: Record<string, ((...args: any[]) => void)[]> = {
  pepper: [
    // chilli peppers
    () => {
      for (const s of [-1, 1]) {
        shape("#e2352b", [s * 14, 2], [s * 23, 6], [s * 24, 18], [s * 17, 10]);
        box("#3f9b3f", s * 15 - 2, -1, 4, 4);
      }
    },
    // peppercorn ammo belt
    () => {
      for (let i = -3; i <= 3; i++) {
        circle(i * 5.5, 19 - Math.abs(i) * 1.3, 3.2, "#d9ac4a", "#4a2c17", 0.8);
        circle(i * 5.5, 18 - Math.abs(i) * 1.3, 1.5, "#2b2320");
      }
    },
    // twin side cannons
    (t: Tower) => {
      for (const s of [-1, 1]) {
        cx.save();
        cx.translate(s * 23, -6);
        cx.rotate(t.ang);
        box("#555b68", -2, -3.5, 18, 7);
        box("#22202a", 14, -4.5, 5, 9);
        cx.restore();
        circle(s * 23, -6, 6, "#8a3a22", "#2b1a14", 1);
      }
    },
    // red war banner
    (t: Tower) => {
      const wave = Math.sin(shared.G.t * 6 + t.id) * 3;
      line(0, -12, 0, -43, "#5a3a1a", 2.5);
      shape(
        "#d4202a",
        [1, -43],
        [22, -40 + wave],
        [16, -35],
        [22, -29 + wave],
        [1, -29],
      );
      circle(8, -36 + wave / 2, 3, "#ffd23f");
      circle(0, -45, 2.5, "#ffd23f");
    },
  ],
  toaster: [
    // popping toast slices
    () => {
      for (const s of [-1, 1]) {
        const y = -22 - Math.max(0, Math.sin(shared.G.t * 3 + s)) * 5;
        box("#c98a44", s * 7 - 6, y, 12, 11, 4);
        box("#f7e2b5", s * 7 - 3.5, y + 3, 7, 6);
      }
    },
    // butter and jam jars
    () => {
      box("#ffe66b", -29, 2, 12, 9);
      box("#fff6c2", -27, 0, 8, 4);
      box("#b3245c", 18, -2, 11, 14, 3);
      box("#eceff3", 17, -5, 13, 4);
    },
    // smoking chimneys
    (t: Tower) => {
      for (const s of [-1, 1]) {
        box("#8c4a34", s * 20 - 4, -22, 8, 18);
        box("#5a2e20", s * 20 - 5, -25, 10, 4);
        for (let i = 0; i < 3; i++) {
          const k = (shared.G.t * 0.8 + i / 3 + t.id * 0.1) % 1;
          circle(
            s * 20 + Math.sin(k * 6) * 3,
            -27 - k * 20,
            2 + k * 4,
            "rgba(235,230,230," + (0.7 - k * 0.7) + ")",
          );
        }
      }
    },
    // a giant golden crown
    () => {
      shape(
        "#ffd23f",
        [-15, -25],
        [-17, -43],
        [-8, -34],
        [0, -47],
        [8, -34],
        [17, -43],
        [15, -25],
      );
      for (const x of [-9, 0, 9])
        circle(x, -29, 2.4, x ? "#4fd8ff" : "#ff3b6b", "#fff", 0.7);
    },
  ],
  freezer: [
    // hanging icicles
    () => {
      for (let i = -2; i <= 2; i++)
        shape(
          "#dff6ff",
          [i * 7 - 3.5, 12],
          [i * 7 + 3.5, 12],
          [i * 7, i % 2 ? 22 : 28],
        );
    },
    // snow piles and a scarf
    () => {
      for (const s of [-1, 1])
        for (const [x, y, r] of [
          [23, 10, 6],
          [28, 13, 4],
          [19, 14, 4],
        ])
          circle(s * x, y, r, "#ffffff", "#a9d8ee", 0.8);
      box("#e2453c", -14, 9, 28, 5);
      box("#e2453c", 7, 11, 6, 12);
    },
    // tall ice crystals
    () => {
      for (const s of [-1, 1]) {
        shape("#8fdcff", [s * 15, 2], [s * 20, -28], [s * 26, 2]);
        shape("#e4f8ff", [s * 20, -28], [s * 20, 2], [s * 26, 2]);
        shape("#6fc4f2", [s * 23, 6], [s * 32, -12], [s * 31, 9]);
      }
    },
    // a spinning giant snowflake
    () => {
      glow(0, -34, 22, "#bfeeff", 0.9);
      for (let i = 0; i < 6; i++) {
        const a = (i * 6.283) / 6 + shared.G.t,
          x = Math.cos(a),
          y = Math.sin(a);
        line(0, -34, x * 13, -34 + y * 13, "#2f8fd0", 3.5);
        line(0, -34, x * 13, -34 + y * 13, "#ffffff", 1.8);
        circle(x * 9, -34 + y * 9, 2, "#ffffff");
      }
    },
  ],
  micro: [
    // control dials
    (t: Tower) => {
      for (const x of [-9, 0, 9]) {
        circle(x, 18, 4, "#e8e8ee", "#40434d", 1);
        line(
          x,
          18,
          x + Math.cos(shared.G.t * 2 + x + t.id) * 3.5,
          18 + Math.sin(shared.G.t * 2 + x + t.id) * 3.5,
          "#d4202a",
          1.4,
        );
      }
    },
    // coiled power cables and plug
    () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          circle(s * (19 + i * 3), 9 - i * 4, 4, null, "#2f2d33", 2);
      box("#f6c744", 27, -9, 8, 8);
      line(29, -9, 29, -14, "#8a8f98", 1.5);
      line(33, -9, 33, -14, "#8a8f98", 1.5);
    },
    // radar dish
    (t: Tower) => {
      line(0, -12, 0, -26, "#40434d", 3);
      cx.save();
      cx.translate(0, -30);
      cx.rotate(Math.sin(shared.G.t * 1.5 + t.id) * 0.9);
      cx.beginPath();
      cx.ellipse(0, 0, 15, 8, 0, 0, Math.PI);
      cx.fillStyle = "#dfe5ee";
      cx.fill();
      cx.strokeStyle = "#40434d";
      cx.lineWidth = 1.2;
      cx.stroke();
      line(0, 3, 0, -9, "#40434d", 1.5);
      circle(0, -10, 2.8, "#7dff6a");
      cx.restore();
    },
    // lightning towers with electricity jumping between them
    () => {
      for (const s of [-1, 1]) {
        shape("#8a8f98", [s * 24, 8], [s * 31, -34], [s * 38, 8]);
        circle(s * 31, -36, 5, "#7dff6a", "#fff", 1);
        glow(s * 31, -36, 14, "#7dff6a", 0.8);
      }
      cx.beginPath();
      cx.moveTo(-31, -36);
      for (let x = -22; x <= 22; x += 9)
        cx.lineTo(x, -42 + (Math.random() - 0.5) * 12);
      cx.lineTo(31, -36);
      cx.strokeStyle = "#caffc0";
      cx.lineWidth = 2;
      cx.stroke();
    },
  ],
  bakery: [
    // a tray of cookies
    () => {
      box("#8a8f98", -18, 15, 36, 7);
      for (const x of [-12, 0, 12]) {
        circle(x, 17, 4.5, "#d29a52", "#6b4320", 0.8);
        circle(x - 1, 16, 1, "#4a2c17");
        circle(x + 1.5, 18, 1, "#4a2c17");
      }
    },
    // flour sacks
    () => {
      for (const s of [-1, 1]) {
        box("#efe2c4", s * 26 - 7, -2, 14, 17, 6);
        box("#c9a24a", s * 26 - 4, -4, 8, 4);
        circle(s * 26, 7, 3, "#d29a52");
      }
    },
    // a spinning windmill
    () => {
      line(-24, -6, -24, -28, "#7a5230", 3);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + shared.G.t * 2,
          x = Math.cos(a),
          y = Math.sin(a);
        shape(
          "#fff4d8",
          [-24, -28],
          [-24 + x * 15, -28 + y * 15],
          [-24 + x * 13 - y * 5, -28 + y * 13 + x * 5],
        );
      }
      circle(-24, -28, 2.5, "#7a5230");
    },
    // a three layer cake with a candle
    (t: Tower) => {
      box("#ff8fb8", 11, -26, 28, 10);
      box("#fff0d6", 15, -35, 20, 9);
      box("#ff8fb8", 19, -43, 12, 8);
      box("#6fd8ff", 23.5, -50, 3, 7, 1);
      glow(25, -53, 9, "#ffb02e", 0.9);
      circle(25, -53 + Math.sin(shared.G.t * 12 + t.id), 2.2, "#ffe066");
    },
  ],
  fork: [
    // metal bolts stuck on
    () => {
      for (const [x, y] of [
        [-18, 12],
        [18, 12],
        [-20, -6],
        [20, -6],
      ]) {
        circle(x, y, 4, "#cfd6e0", "#40434d", 1);
        line(x - 2, y - 2, x + 2, y + 2, "#40434d", 1.2);
      }
    },
    // two horseshoe magnets
    () => {
      for (const s of [-1, 1]) {
        cx.beginPath();
        cx.arc(s * 25, 5, 7, 0, Math.PI);
        cx.strokeStyle = "#d4202a";
        cx.lineWidth = 5;
        cx.stroke();
        box("#e8ecf2", s * 25 - 9.5, -2, 5, 7, 1);
        box("#e8ecf2", s * 25 + 4.5, -2, 5, 7, 1);
      }
    },
    // magnetic force waves
    () => {
      for (let i = 0; i < 3; i++) {
        const k = (shared.G.t * 0.7 + i / 3) % 1;
        cx.globalAlpha = 1 - k;
        cx.beginPath();
        cx.arc(0, -14, 10 + k * 26, Math.PI * 1.15, Math.PI * 1.85);
        cx.strokeStyle = "#ff5a8a";
        cx.lineWidth = 3;
        cx.stroke();
      }
      cx.globalAlpha = 1;
    },
    // spoons and forks circling around
    () => {
      for (let i = 0; i < 4; i++) {
        const a = shared.G.t * 2 + (i * Math.PI) / 2,
          x = Math.cos(a) * 36,
          y = Math.sin(a) * 20 - 8;
        glow(x, y, 9, "#ff5a8a", 0.6);
        line(x, y, x, y + 11, "#e6ebf2", 2.5);
        if (i % 2) circle(x, y - 2, 4, "#e6ebf2", "#40434d", 0.8);
        else
          for (const d of [-3, 0, 3])
            line(x + d, y + 1, x + d, y - 7, "#e6ebf2", 1.4);
      }
    },
  ],
  blender: [
    // fruit pieces
    () => {
      circle(-21, 11, 6, "#ff9b2e", "#a85a10", 1);
      circle(-21, 11, 2.5, "#ffd08a");
      circle(21, 12, 5.5, "#e2352b", "#7a140e", 1);
      circle(21, 6, 2, "#3f9b3f");
    },
    // juice tubes with bubbles
    (t: Tower) => {
      for (const s of [-1, 1]) {
        box("rgba(220,245,255,.85)", s * 25 - 4.5, -18, 9, 28, 4);
        box("#c77dff", s * 25 - 3, -6, 6, 14);
        circle(s * 25, 6 - ((shared.G.t * 14 + t.id + s * 5) % 20), 1.6, "#ffffff");
      }
    },
    // spinning saw blades
    () => {
      for (const s of [-1, 1]) {
        const points = Array.from({ length: 16 }, (_, i): [number, number] => {
          const r = i % 2 ? 6 : 11,
            a = (i * 6.283) / 16 + shared.G.t * 9 * s;
          return [s * 27 + Math.cos(a) * r, 11 + Math.sin(a) * r];
        });
        shape("#e6ebf2", ...points);
        circle(s * 27, 11, 2.5, "#40434d");
      }
    },
    // a purple tornado on top
    () => {
      for (let i = 0; i < 6; i++) {
        cx.beginPath();
        cx.ellipse(
          Math.sin(shared.G.t * 7 + i) * 3,
          -22 - i * 5,
          5 + i * 3,
          2 + i * 0.6,
          0,
          0,
          7,
        );
        cx.strokeStyle = i % 2 ? "#ffffff" : "#b45cff";
        cx.lineWidth = 2.5;
        cx.stroke();
      }
      glow(0, -38, 26, "#b45cff", 0.5);
    },
  ],
  lasertower: [
    // battery pack
    () => {
      box("#2f2d33", -14, 13, 28, 10);
      for (let i = 0; i < 4; i++)
        box(
          Math.sin(shared.G.t * 4 - i) > -0.3 ? "#7dff6a" : "#45444c",
          -12 + i * 6.3,
          15,
          4.5,
          6,
          1,
        );
    },
    // glass lenses
    () => {
      for (const s of [-1, 1]) {
        line(s * 14, 2, s * 25, -8, "#40434d", 3);
        circle(s * 26, -10, 7.5, "rgba(190,235,255,.8)", "#c9972e", 2.5);
        circle(s * 24, -12, 2, "#ffffff");
      }
    },
    // floating focus rings
    () => {
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(
          0,
          -23 - i * 7 + Math.sin(shared.G.t * 4 + i) * 2,
          15 - i * 4,
          5 - i,
          0,
          0,
          7,
        );
        cx.strokeStyle = i % 2 ? "#ffd23f" : "#ff2b4e";
        cx.lineWidth = 2.2;
        cx.stroke();
      }
    },
    // a giant red power crystal with mini crystals
    (t: Tower) => {
      const y = -50 + Math.sin(shared.G.t * 3 + t.id) * 2.5;
      glow(0, y, 26, "#ff2b4e", 0.95);
      shape("#ff2b4e", [0, y - 13], [9, y], [0, y + 13], [-9, y]);
      shape("#ff9aad", [0, y - 13], [0, y + 13], [-9, y]);
      for (let i = 0; i < 3; i++) {
        const a = shared.G.t * 2.5 + (i * 6.283) / 3,
          px = Math.cos(a) * 20,
          py = y + Math.sin(a) * 9;
        shape(
          "#ffd0d8",
          [px, py - 5],
          [px + 3, py],
          [px, py + 5],
          [px - 3, py],
        );
      }
    },
  ],
};
