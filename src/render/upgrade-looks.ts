import type { Ctx, Tower } from "../types";
import {
  box,
  circle,
  coinDisc,
  cx,
  glow,
  line,
  shape,
  shared,
} from "../game";

// ICE TRAY: its own upgrade looks (instead of the fire, jet, coins and cookies the other gadgets get)
const iceSpike = (x: number, y: number, w: number, h: number) => shape("#bfeaff", [x - w, y], [x, y - h], [x + w, y], [x, y + h * 0.25]);
function snowflake(x: number, y: number, r: number, color = "#ffffff") {
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3 + shared.G.t;
    line(x + Math.cos(a) * r, y + Math.sin(a) * r, x - Math.cos(a) * r, y - Math.sin(a) * r, color, 1.6);
  }
}
const ICE_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: a frost fortress of crystal spires
  power: [
    () => {
      for (const s of [-1, 1]) {
        iceSpike(s * 26, 8, 6, 16);
        iceSpike(s * 34, 10, 4, 10);
      }
    },
    () => {
      for (const s of [-1, 1]) {
        shape("#8fd4ff", [s * 10, -10], [s * 22, -26], [s * 28, -50], [s * 18, -30], [s * 6, -16]);
        shape("#ffffff", [s * 24, -34], [s * 28, -50], [s * 22, -38]);
      }
    },
    (t: Tower) => {
      glow(0, -22, 52, "#7fd8ff", 0.65);
      for (let i = -2; i <= 2; i++) iceSpike(i * 14, 2, 7, 44 - Math.abs(i) * 9 + Math.sin(shared.G.t * 3 + i + t.id) * 2);
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 3 + t.id) * 5;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++)
          shape(i % 2 ? "#e8fbff" : "#6fc3f5", [s * 12, -8], [s * (30 + i * 11), -54 + i * 10 - flap], [s * (22 + i * 11), -26 + i * 8]);
        snowflake(s * 52, -46 - flap, 5);
      }
    },
  ],
  // Speed: a blizzard
  speed: [
    () => {
      for (const s of [-1, 1]) shape("#e8fbff", [s * 12, 0], [s * 36, -9], [s * 24, 6]);
    },
    (t: Tower) => {
      for (let i = 0; i < 6; i++) {
        const k = (shared.G.t * 1.5 + i / 6) % 1;
        line(-40 + k * 80, -34 + i * 8, -26 + k * 80, -34 + i * 8, "rgba(255,255,255,.85)", 2);
      }
    },
    (t: Tower) => {
      for (let i = 0; i < 4; i++) {
        const a = shared.G.t * 2 + i * 1.57 + t.id;
        snowflake(Math.cos(a) * 40, -14 + Math.sin(a) * 22, 6);
      }
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 5 + t.id) * 6;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++)
          shape(i % 2 ? "#ffffff" : "#9fdcff", [s * 12, -4], [s * (64 - i * 4), -50 + i * 11 - flap], [s * (50 - i * 4), -36 + i * 11 - flap]);
        glow(s * 56, -40 - flap, 14, "#d8fbff", 0.7);
      }
    },
  ],
};
// TOASTER: its own upgrade looks (toast, coils, butter and jam)
function toastSlice(x: number, y: number, w: number, h: number, crust = "#a8662a", crumb = "#f3d08a") {
  box(crust, x - w, y - h, w * 2, h * 2, w * 0.4);
  circle(x - w * 0.55, y - h, w * 0.55, crust);
  circle(x + w * 0.55, y - h, w * 0.55, crust);
  box(crumb, x - w * 0.72, y - h * 0.8, w * 1.44, h * 1.6, w * 0.3);
}
function coil(x: number, y: number, h: number, hot: boolean) {
  cx.beginPath();
  for (let i = 0; i <= 6; i++) cx.lineTo(x + (i % 2 ? 5 : -5), y - (h * i) / 6);
  cx.strokeStyle = hot ? "#ff5a1f" : "#ff9a3d";
  cx.lineWidth = 2.5;
  cx.stroke();
}
const TOAST_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: a red-hot toast furnace
  power: [
    () => {
      for (const s of [-1, 1]) coil(s * 27, 14, 24, true);
    },
    () => {
      for (const s of [-1, 1]) toastSlice(s * 32, -8, 9, 16, "#3a2210", "#7a4a22");
    },
    (t: Tower) => {
      glow(0, -20, 52, "#ff5a1f", 0.7);
      for (let i = -2; i <= 2; i++) coil(i * 12, 4, 40 - Math.abs(i) * 6, true);
      for (let i = 0; i < 4; i++) {
        const k = (shared.G.t * 0.7 + i / 4) % 1;
        circle(-22 + i * 15 + Math.sin(shared.G.t * 3 + i) * 4, -30 - k * 30, 4 + k * 4, "rgba(80,70,70," + (0.6 - k * 0.6) + ")");
      }
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 4 + t.id) * 5;
      for (const s of [-1, 1]) {
        cx.save();
        cx.translate(s * 40, -34 - flap);
        cx.rotate(s * 0.7);
        toastSlice(0, 0, 18, 26, "#3a2210", "#c9792e");
        cx.restore();
        line(s * 12, -8, s * 36, -34 - flap, "#ff5a1f", 2.5);
      }
      for (let i = 0; i < 5; i++) {
        const k = (shared.G.t * 0.8 + i / 5) % 1;
        circle(-40 + i * 20, -10 - k * 50, 2, "#ffb43d");
      }
    },
  ],
  // Speed: toast slices that zoom
  speed: [
    () => {
      for (const s of [-1, 1]) shape("#f3d08a", [s * 12, 0], [s * 36, -9], [s * 24, 6]);
    },
    () => {
      for (let i = 0; i < 6; i++) {
        const k = (shared.G.t * 1.6 + i / 6) % 1;
        line(-40 + k * 80, -34 + i * 8, -24 + k * 80, -34 + i * 8, "rgba(255,225,160,.9)", 2);
      }
    },
    (t: Tower) => {
      for (let i = 0; i < 3; i++) {
        const a = shared.G.t * 2.4 + i * 2.1 + t.id;
        cx.save();
        cx.translate(Math.cos(a) * 42, -14 + Math.sin(a) * 22);
        cx.rotate(a);
        toastSlice(0, 0, 6, 8);
        cx.restore();
      }
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 5 + t.id) * 6;
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          cx.save();
          cx.translate(s * (28 + i * 11), -20 - i * 8 - flap);
          cx.rotate(s * (0.5 + i * 0.22));
          toastSlice(0, 0, 8, 13, "#c9792e", i % 2 ? "#ffe9b0" : "#f3d08a");
          cx.restore();
        }
      glow(0, -20, 50, "#ffd27a", 0.5);
    },
  ],
};
export const OWN_BEHIND: Record<string, Record<string, ((...args: any[]) => void)[]>> = { freezer: ICE_BEHIND, toaster: TOAST_BEHIND };
// MICROWAVE: its own upgrade looks (radar dishes and spinning plates)
function dish(x: number, y: number, r: number, color: string) {
  cx.beginPath();
  cx.ellipse(x, y, r, r * 0.45, 0, 0, 7);
  cx.fillStyle = color;
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 1;
  cx.stroke();
}
function waveArcs(x: number, y: number, n: number, color: string, spread: number) {
  cx.strokeStyle = color;
  cx.lineWidth = 2.5;
  for (let i = 0; i < n; i++) {
    const k = (shared.G.t * 1.2 + i / n) % 1;
    cx.globalAlpha = 1 - k;
    cx.beginPath();
    cx.arc(x, y, 8 + k * spread, -2.2, -0.9);
    cx.stroke();
  }
  cx.globalAlpha = 1;
}
const MICRO_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: radar dishes blasting waves
  power: [
    () => {
      for (const s of [-1, 1]) {
        line(s * 26, 12, s * 26, -4, "#8a8f98", 3);
        dish(s * 26, -6, 8, "#cfd5dc");
      }
    },
    () => {
      for (const s of [-1, 1]) {
        line(s * 32, 12, s * 32, -24, "#8a8f98", 4);
        dish(s * 32, -28, 13, "#e6ebf2");
        circle(s * 32, -30, 3, "#ff3b3b");
      }
    },
    (t: Tower) => {
      glow(0, -22, 52, "#7dff6a", 0.6);
      for (const s of [-1, 1]) waveArcs(s * 32, -28, 3, "#7dff6a", 30);
    },
    (t: Tower) => {
      for (const s of [-1, 1]) {
        glow(s * 40, -40, 26, "#7dff6a", 0.7);
        for (let i = 0; i < 4; i++) {
          const k = (shared.G.t * 1.5 + i / 4) % 1;
          cx.globalAlpha = 1 - k;
          cx.strokeStyle = i % 2 ? "#ffffff" : "#7dff6a";
          cx.lineWidth = 3;
          cx.beginPath();
          cx.arc(s * 14, -4, 20 + k * 50, s < 0 ? 3.6 : -0.5, s < 0 ? 4.9 : 0.8);
          cx.stroke();
        }
        cx.globalAlpha = 1;
        shape("#3a4a2a", [s * 14, -6], [s * 40, -52], [s * 54, -40], [s * 28, -2]);
      }
    },
  ],
  // Speed: spinning plates and hyper rings
  speed: [
    () => {
      for (const s of [-1, 1]) dish(s * 28, 8, 11, "#d8fbff");
    },
    (t: Tower) => {
      for (const s of [-1, 1]) {
        dish(s * 30, 8, 12, "#d8fbff");
        const a = shared.G.t * 6 * s;
        circle(s * 30 + Math.cos(a) * 7, 8 + Math.sin(a) * 3, 2.5, "#1677d9");
      }
    },
    (t: Tower) => {
      for (let i = 0; i < 3; i++) {
        const a = shared.G.t * 2.6 + i * 2.1 + t.id;
        dish(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 8, "#ffffff");
      }
    },
    (t: Tower) => {
      glow(0, -18, 50, "#4dd2ff", 0.55);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -16, 48 - i * 6, 16 - i * 2, shared.G.t * (2 + i) , 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#4dd2ff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (const s of [-1, 1]) shape("#d8fbff", [s * 12, -4], [s * 58, -30], [s * 40, -6], [s * 56, 4], [s * 20, 6]);
    },
  ],
};
OWN_BEHIND.micro = MICRO_BEHIND;
// BLENDER: its own upgrade looks (spinning blades and a fruit whirlwind)
function bladeFan(x: number, y: number, r: number, spin: number, color: string) {
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    shape(color, [x, y], [x + Math.cos(a - 0.35) * r, y + Math.sin(a - 0.35) * r * 0.5], [x + Math.cos(a + 0.25) * r, y + Math.sin(a + 0.25) * r * 0.5]);
  }
  circle(x, y, r * 0.18, "#4a2c6b");
}
const FRUIT = ["#ff3b5c", "#ffe14d", "#4d6bff", "#7be04a"];
const fruit = (x: number, y: number, r: number, i: number) => circle(x, y, r, FRUIT[i % 4], "rgba(35,22,25,.7)", 0.8);
const BLEND_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: giant spinning blades
  power: [
    () => {
      for (const s of [-1, 1]) bladeFan(s * 27, 8, 11, shared.G.t * 8 * s, "#cfd5dc");
    },
    () => {
      for (const s of [-1, 1]) {
        line(s * 32, 12, s * 32, -22, "#8a8f98", 4);
        bladeFan(s * 32, -24, 15, shared.G.t * 9 * s, "#e6ebf2");
      }
    },
    (t: Tower) => {
      glow(0, -26, 55, "#c77dff", 0.65);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -8 - i * 14, 34 - i * 6, 9 - i, 0, 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#c77dff";
        cx.lineWidth = 3;
        cx.stroke();
      }
    },
    (t: Tower) => {
      for (const s of [-1, 1]) {
        glow(s * 44, -36, 30, "#c77dff", 0.6);
        bladeFan(s * 44, -36, 30, shared.G.t * 7 * s, "#e6ebf2");
        bladeFan(s * 44, -36, 20, -shared.G.t * 9 * s, "#c77dff");
        line(s * 12, -6, s * 44, -36, "#4a2c6b", 3);
      }
    },
  ],
  // Speed: a whirling smoothie vortex
  speed: [
    () => {
      for (const s of [-1, 1]) {
        cx.beginPath();
        cx.arc(s * 28, 6, 9, shared.G.t * 6, shared.G.t * 6 + 4.5);
        cx.strokeStyle = "#e8d4ff";
        cx.lineWidth = 3;
        cx.stroke();
      }
    },
    () => {
      for (let i = 0; i < 2; i++) {
        cx.beginPath();
        for (let k = 0; k < 30; k++) {
          const a = k * 0.3 + shared.G.t * 4 + i * 3.14,
            r = 8 + k * 1.3;
          k ? cx.lineTo(Math.cos(a) * r, 6 + Math.sin(a) * r * 0.35) : cx.moveTo(Math.cos(a) * r, 6 + Math.sin(a) * r * 0.35);
        }
        cx.strokeStyle = i ? "#ffffff" : "#c77dff";
        cx.lineWidth = 2.5;
        cx.stroke();
      }
    },
    (t: Tower) => {
      for (let i = 0; i < 4; i++) {
        const a = shared.G.t * 2.8 + i * 1.57 + t.id;
        fruit(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 6, i);
      }
    },
    (t: Tower) => {
      glow(0, -20, 52, "#e08aff", 0.6);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -18 - i * 6, 52 - i * 10, 18 - i * 3, shared.G.t * (2 + i), 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#c77dff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = -shared.G.t * 3 + i * 1.047;
        fruit(Math.cos(a) * 52, -18 + Math.sin(a) * 18, 5, i);
      }
    },
  ],
};
OWN_BEHIND.blender = BLEND_BEHIND;
// FORK MAGNET: its own upgrade looks (horseshoe magnets, flying forks, a coin vacuum)
function horseshoe(x: number, y: number, r: number, rot: number, red = "#e2453c", blue = "#e6ebf2") {
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot);
  cx.lineCap = "butt";
  cx.lineWidth = r * 0.5;
  cx.strokeStyle = red;
  cx.beginPath();
  cx.arc(0, 0, r, Math.PI, Math.PI * 1.5);
  cx.stroke();
  cx.strokeStyle = "#c8ccd2";
  cx.beginPath();
  cx.arc(0, 0, r, Math.PI * 1.5, Math.PI * 2);
  cx.stroke();
  cx.lineWidth = r * 0.5;
  line(-r, 0, -r, r * 0.9, red, r * 0.5);
  line(r, 0, r, r * 0.9, "#c8ccd2", r * 0.5);
  line(-r, r * 0.9 - 2, -r, r * 0.9 + 3, blue, r * 0.5);
  line(r, r * 0.9 - 2, r, r * 0.9 + 3, blue, r * 0.5);
  cx.restore();
}
function flyFork(x: number, y: number, len: number, rot: number, color = "#dfe4ea") {
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot);
  line(0, len * 0.5, 0, -len * 0.1, color, 2.5);
  for (const s of [-3, 0, 3]) line(s, -len * 0.1, s, -len * 0.5, color, 1.6);
  line(-3, -len * 0.1, 3, -len * 0.1, color, 2);
  cx.restore();
}
const FORK_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: a metal maelstrom of flying forks
  power: [
    () => {
      for (const s of [-1, 1]) horseshoe(s * 27, 4, 9, s * 0.4);
    },
    () => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) flyFork(s * (30 + i * 9), 8, 34 - i * 8, s * (0.15 + i * 0.2));
        horseshoe(s * 31, -20, 7, 0);
      }
    },
    (t: Tower) => {
      glow(0, -22, 52, "#8fa3ff", 0.6);
      for (let i = 0; i < 6; i++) {
        const a = shared.G.t * 2.2 + (i * 6.283) / 6 + t.id;
        flyFork(Math.cos(a) * 40, -14 + Math.sin(a) * 22, 18, a + 1.57);
      }
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 4 + t.id) * 4;
      for (const s of [-1, 1]) {
        glow(s * 42, -30 - flap, 30, "#8fa3ff", 0.55);
        horseshoe(s * 42, -34 - flap, 26, s * 0.6);
        for (let i = 0; i < 3; i++) flyFork(s * (28 + i * 14), -12 - i * 14 - flap, 24, s * (0.9 + i * 0.3));
      }
      for (let i = 0; i < 3; i++) {
        const k = (shared.G.t * 1.5 + i / 3) % 1;
        line(-30 + k * 60, -50, -22 + k * 60, -38, "#fff", 2);
      }
    },
  ],
  // Speed: a coin vacuum
  speed: [
    () => {
      for (const s of [-1, 1]) horseshoe(s * 27, 6, 9, s * 0.4, "#ffd000", "#fff3a8");
    },
    () => {
      for (let i = 0; i < 6; i++) {
        const k = (shared.G.t * 0.9 + i / 6) % 1,
          a = (i * 6.283) / 6;
        coinDisc(Math.cos(a) * (44 - k * 36), -6 + Math.sin(a) * (24 - k * 20), 4 - k * 2);
      }
    },
    (t: Tower) => {
      glow(0, -20, 52, "#ffd000", 0.6);
      for (const s of [-1, 1]) horseshoe(s * 33, -16, 13, s * 0.5, "#ffd000", "#fff3a8");
      for (let i = 0; i < 4; i++) {
        const a = shared.G.t * 2.4 + i * 1.57 + t.id;
        coinDisc(Math.cos(a) * 44, -14 + Math.sin(a) * 24, 5);
      }
    },
    (t: Tower) => {
      glow(0, -22, 56, "#ffd000", 0.6);
      for (const s of [-1, 1]) {
        horseshoe(s * 44, -34, 28, s * 0.6, "#ffd000", "#fff3a8");
        horseshoe(s * 44, -34, 16, s * 0.6, "#ffffff", "#ffffff");
      }
      for (let i = 0; i < 8; i++) {
        const k = (shared.G.t * 1.1 + i / 8) % 1,
          a = (i * 6.283) / 8;
        coinDisc(Math.cos(a) * (60 - k * 50), -14 + Math.sin(a) * (30 - k * 24), 5 - k * 2);
      }
    },
  ],
};
OWN_BEHIND.fork = FORK_BEHIND;
// LASER TOWER: its own upgrade looks (red cannons and crystals, mirrors and prisms)
const RAINBOW = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
function prism(x: number, y: number, r: number, rot: number, color: string) {
  const p = (k: number): [number, number] => [x + Math.cos(rot + k * 2.094) * r, y + Math.sin(rot + k * 2.094) * r];
  shape(color, p(0), p(1), p(2));
}
function mirror(x: number, y: number, w: number, rot: number) {
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot);
  box("#d8fbff", -w, -2.5, w * 2, 5, 1.5);
  cx.restore();
}
const LASER_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: red crystals and heavy cannons
  power: [
    () => {
      for (const s of [-1, 1]) {
        box("#4a4f5a", s * 27 - 5, -6, 10, 22, 3);
        box("#ff2b4e", s * 27 - 3, -12, 6, 8, 2);
      }
    },
    () => {
      for (const s of [-1, 1]) {
        shape("#ff2b4e", [s * 30, 12], [s * 24, -18], [s * 30, -34], [s * 36, -18]);
        shape("#ff9aad", [s * 30, 12], [s * 24, -18], [s * 30, -34]);
      }
    },
    (t: Tower) => {
      glow(0, -22, 52, "#ff2b4e", 0.65);
      for (let i = 0; i < 2; i++) {
        cx.beginPath();
        cx.arc(0, -20, 30 + i * 9, shared.G.t * (i ? -1.5 : 1.5), shared.G.t * (i ? -1.5 : 1.5) + 4.4);
        cx.strokeStyle = i ? "#ffffff" : "#ff2b4e";
        cx.lineWidth = 3;
        cx.stroke();
      }
    },
    (t: Tower) => {
      const flap = Math.sin(shared.G.t * 3 + t.id) * 4;
      for (const s of [-1, 1]) {
        shape("#7a0f26", [s * 12, -6], [s * 30, -56 - flap], [s * 66, -46 - flap], [s * 50, -28], [s * 60, -8], [s * 30, -10]);
        shape("#ff2b4e", [s * 18, -10], [s * 32, -46 - flap], [s * 52, -40 - flap], [s * 40, -24]);
        line(s * 12, -6, s * 66, -46 - flap, "#ffd0d8", 2);
        glow(s * 62, -46 - flap, 12, "#ff2b4e", 0.8);
      }
    },
  ],
  // Speed: mirrors, bouncing beams and prisms
  speed: [
    () => {
      for (const s of [-1, 1]) mirror(s * 28, 4, 9, s * 0.7);
    },
    (t: Tower) => {
      for (const s of [-1, 1]) mirror(s * 34, -6, 9, s * 0.7);
      cx.beginPath();
      [[-34, -6], [0, -34], [34, -6], [0, 22], [-34, -6]].forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
      cx.strokeStyle = "rgba(77,200,255," + (0.5 + Math.sin(shared.G.t * 12) * 0.3) + ")";
      cx.lineWidth = 2;
      cx.stroke();
    },
    (t: Tower) => {
      for (let i = 0; i < 3; i++) {
        const a = shared.G.t * 2.2 + i * 2.1 + t.id;
        prism(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 7, a * 2, RAINBOW[(i * 2) % 6]);
      }
    },
    (t: Tower) => {
      glow(0, -22, 55, "#ffffff", 0.4);
      for (const s of [-1, 1]) {
        prism(s * 46, -34, 22, shared.G.t * 0.8 * s, "rgba(220,245,255,.9)");
        prism(s * 46, -34, 12, -shared.G.t * 1.2 * s, "#ffffff");
      }
      for (let i = 0; i < 6; i++) {
        const a = -2.6 + i * 0.4 + Math.sin(shared.G.t * 2 + i) * 0.1;
        line(0, -20, Math.cos(a) * 66, -20 + Math.sin(a) * 44, RAINBOW[i], 2);
      }
    },
  ],
};
OWN_BEHIND.lasertower = LASER_BEHIND;
// SINK: its own upgrade looks (taps, tidal waves, bubbles and rubber ducks)
function tap(x: number, y: number, s: number) {
  line(x, y + 10, x, y - 6, "#b8c0cc", 4);
  line(x, y - 6, x + s * 7, y - 6, "#b8c0cc", 4);
  circle(x + s * 7, y - 3, 1.8, "#4db8ff");
}
function tidalWave(x: number, y: number, w: number, h: number, s: number) {
  cx.beginPath();
  cx.moveTo(x, y);
  cx.quadraticCurveTo(x + s * w * 0.3, y - h * 1.1, x + s * w * 0.9, y - h);
  cx.quadraticCurveTo(x + s * w * 0.55, y - h * 0.7, x + s * w * 0.6, y - h * 0.45);
  cx.quadraticCurveTo(x + s * w * 0.9, y - h * 0.1, x + s * w, y);
  cx.closePath();
  cx.fillStyle = "#3fa9f5";
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 0.8;
  cx.stroke();
  cx.beginPath();
  cx.arc(x + s * w * 0.86, y - h * 0.98, w * 0.08, 0, 7);
  cx.fillStyle = "#ffffff";
  cx.fill();
}
function duck(x: number, y: number, r: number) {
  circle(x, y, r, "#ffd21f", "#b8860b", 1);
  circle(x - r * 0.55, y - r * 0.9, r * 0.6, "#ffd21f", "#b8860b", 1);
  shape("#ff8a1f", [x - r * 1.1, y - r * 0.95], [x - r * 1.7, y - r * 0.8], [x - r * 1.1, y - r * 0.65]);
  circle(x - r * 0.6, y - r * 1.05, r * 0.14, "#1c0a02");
}
const bubble = (x: number, y: number, r: number) => circle(x, y, r, "rgba(200,235,255,.45)", "#ffffff", 1.2);
const SINK_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: tidal waves
  power: [
    () => {
      for (const s of [-1, 1]) {
        tap(s * 27, 8, -s);
        for (let i = 0; i < 2; i++) circle(s * 27 - s * 7, 8 + ((shared.G.t * 30 + i * 8) % 16), 1.6, "#4db8ff");
      }
    },
    () => {
      for (const s of [-1, 1]) {
        cx.beginPath();
        cx.moveTo(s * 30, 12);
        cx.quadraticCurveTo(s * 34, -40, s * 14, -30 - Math.sin(shared.G.t * 6) * 3);
        cx.strokeStyle = "#7fd0ff";
        cx.lineWidth = 5;
        cx.stroke();
        cx.strokeStyle = "#ffffff";
        cx.lineWidth = 1.5;
        cx.stroke();
      }
    },
    (t: Tower) => {
      glow(0, -22, 52, "#4db8ff", 0.65);
      for (const s of [-1, 1]) tidalWave(s * 8, 8, 40, 42 + Math.sin(shared.G.t * 3 + t.id) * 3, s);
    },
    (t: Tower) => {
      const sway = Math.sin(shared.G.t * 2.5 + t.id) * 4;
      for (const s of [-1, 1]) {
        tidalWave(s * 10, 8, 62, 66 + sway, s);
        tidalWave(s * 10, 12, 44, 40 + sway, s);
      }
      glow(0, -30, 40, "#9fe0ff", 0.55);
      for (let i = 0; i < 6; i++) {
        const k = (shared.G.t * 0.8 + i / 6) % 1;
        bubble(-30 + i * 12, -40 - k * 26, 3);
      }
    },
  ],
  // Speed: bubbles, ducks and a flood
  speed: [
    () => {
      for (const s of [-1, 1]) {
        bubble(s * 26, 8, 6);
        bubble(s * 32, -2, 3.5);
      }
    },
    (t: Tower) => {
      for (const s of [-1, 1]) duck(s * 30, 8 + Math.sin(shared.G.t * 3 + s) * 2, 8);
      for (let i = 0; i < 4; i++) bubble(-30 + i * 20, -4 - ((shared.G.t * 25 + i * 9) % 30), 3);
    },
    (t: Tower) => {
      for (let i = 0; i < 4; i++) {
        const a = shared.G.t * 2.4 + i * 1.57 + t.id,
          x = Math.cos(a) * 42,
          y = -14 + Math.sin(a) * 22;
        if (i % 2) duck(x, y, 6);
        else bubble(x, y, 7);
      }
    },
    (t: Tower) => {
      glow(0, -16, 56, "#3fa9f5", 0.6);
      for (let i = 0; i < 4; i++) {
        cx.beginPath();
        cx.ellipse(0, 6, 28 + i * 11 + ((shared.G.t * 14) % 11), 10 + i * 4, 0, 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#4db8ff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const k = (shared.G.t * 1.2 + i / 4) % 1;
          circle(s * (22 + k * 34), 0 - Math.sin(k * 3.14) * 50, 4 - k * 2, "#bfe8ff");
        }
      duck(0, -36 + Math.sin(shared.G.t * 3) * 2, 10);
    },
  ],
};
OWN_BEHIND.sink = SINK_BEHIND;
// PEPPER SHAKER: its own upgrade looks (peppercorns, catapults, a pepper castle, a plasma accelerator)
const corn = (x: number, y: number, r: number) => {
  circle(x, y, r, "#2f2d33", "#111", 0.8);
  circle(x - r * 0.3, y - r * 0.3, r * 0.25, "rgba(255,255,255,.6)");
};
function catapult(x: number, y: number, s: number, fling: number) {
  line(x, y + 8, x + s * 10, y + 8, "#6b4a2a", 4);
  line(x + s * 5, y + 8, x + s * (5 - fling * 5), y - 10 - fling * 4, "#8a5c2e", 3.5);
  corn(x + s * (5 - fling * 5), y - 14 - fling * 4, 4.5);
}
function tower(x: number, y: number, w: number, h: number) {
  box("#8a8f98", x - w, y - h, w * 2, h, 2);
  for (let i = 0; i < 3; i++) box("#8a8f98", x - w + i * (w * 0.75), y - h - 5, w * 0.55, 5, 1);
  box("#2f2d33", x - 2, y - h * 0.6, 4, 7, 1.5);
}
const PEPPER_BEHIND: Record<string, ((...args: any[]) => void)[]> = {
  // Power: a pepper castle
  power: [
    () => {
      for (const s of [-1, 1]) {
        corn(s * 27, 12, 6);
        corn(s * 33, 5, 5);
        corn(s * 24, 4, 4.5);
      }
    },
    () => {
      for (const s of [-1, 1]) catapult(s * 26, 8, s, 0.5 + Math.sin(shared.G.t * 3 + s) * 0.5);
    },
    (t: Tower) => {
      for (const s of [-1, 1]) tower(s * 32, 12, 8, 30);
      tower(0, -10, 11, 24);
    },
    (t: Tower) => {
      glow(0, -26, 55, "#c4572f", 0.5);
      for (const s of [-1, 1]) {
        tower(s * 44, 12, 10, 52);
        shape("#c0392b", [s * 44 - 11, -44], [s * 44 + 11, -44], [s * 44, -62]);
        catapult(s * 22, -8, s, 0.5 + Math.sin(shared.G.t * 4 + s) * 0.5);
      }
      for (let i = 0; i < 5; i++) {
        const k = (shared.G.t * 0.7 + i / 5) % 1;
        corn(-30 + i * 15, -30 - k * 40, 3);
      }
    },
  ],
  // Speed: a plasma accelerator
  speed: [
    () => {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) corn(s * (24 + ((shared.G.t * 30 + i * 9) % 18)), 6 + i * 3, 2.2);
    },
    (t: Tower) => {
      for (const s of [-1, 1]) {
        box("#8a8f98", s * 29 - 5, -2, 10, 18, 3);
        box("#2f2d33", s * 29 - 6, -6, 12, 6, 2);
        line(s * 29, -10, s * 29 + 7, -10 + Math.sin(shared.G.t * 10) * 3, "#c8ccd2", 2);
      }
    },
    (t: Tower) => {
      for (let i = 0; i < 4; i++) {
        const a = shared.G.t * 3 + i * 1.57 + t.id;
        for (let k = 1; k <= 3; k++) circle(Math.cos(a - k * 0.18) * 42, -14 + Math.sin(a - k * 0.18) * 22, 3 - k * 0.6, "rgba(60,50,70," + (0.7 - k * 0.2) + ")");
        corn(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 5);
      }
    },
    (t: Tower) => {
      glow(0, -18, 55, "#b06bff", 0.6);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -14, 48 - i * 9, 16 - i * 2, shared.G.t * (2.5 + i), 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#b06bff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(s * 18, -16 + i * 6, s * (60 - i * 4), -16 + i * 6, "rgba(200,160,255,.8)", 2);
    },
  ],
};
OWN_BEHIND.pepper = PEPPER_BEHIND;
