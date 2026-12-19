import type { Ctx } from "../types";
import {
  DECOR,
  DECOR_FLAT,
  DECOR_UP,
  MAPS,
  MAP_DECOR,
  S,
  dC,
  dE,
  dL,
  dP,
  dS,
  rr,
  shared,
} from "../game";

// GIANT things (forks, ice cubes, trees...) are obstacles: you cannot put a gadget on them. Hard maps have the most!
// TWEAK ME: ["name", how many, how giant]. Bigger "how giant" = more space covered.
export const MAP_BIG: Record<string, [string, number, number][]> = {
  kitchen: [["fork", 2, 4], ["tomato", 1, 4], ["plate", 1, 3.4]],
  freezer: [["iceCube", 3, 4], ["fishStick", 1, 4]],
  volcano: [["rock", 5, 4.2], ["lavaPool", 2, 3.6]],
  candy: [["lollipop", 2, 4], ["candyCane", 2, 4], ["gumdrop", 1, 4]],
  space: [["planet", 2, 4.2], ["asteroid", 2, 3.6]],
  honey: [["honeycomb", 2, 3.6], ["flower", 2, 4], ["cattail", 1, 4]],
  cheese: [["cheeseWedge", 2, 4], ["stalagmite", 3, 4]],
  beach: [["umbrella", 2, 3.4], ["shell", 2, 3.6], ["starfish", 1, 3.6]],
  circus: [["balloon", 3, 4], ["ball", 2, 4]],
  ginger: [["pine", 5, 4.2], ["gingerman", 1, 4]],
  cupcake: [["cupcake", 3, 4], ["donut", 2, 3.6]],
  soda: [["lemon", 2, 3.6], ["bubble", 2, 4.2]],
  pizza: [["pepperoni", 3, 4.4], ["mushroomSlice", 2, 4.2], ["olive", 2, 4]],
  haunted: [["tombstone", 4, 4], ["pumpkin", 2, 4]],
  arena: [["trophy", 2, 3.8], ["cone", 3, 3.8]],
  galaxy: [["ringedPlanet", 3, 4], ["asteroid", 3, 4], ["ufo", 1, 4]],
  rainbow: [["cloud", 3, 4], ["heart", 2, 4]],
  blackhole: [["planet", 3, 4.2], ["asteroid", 3, 4], ["wormhole", 1, 2]],
  island: [["palm", 4, 3.8], ["chest", 1, 4], ["crab", 1, 4]],
};
// new maps borrow the decorations and giant things of the map in their "looks"
for (const [k, m] of Object.entries(MAPS)) {
  if (!m.looks) continue;
  MAP_DECOR[k] = MAP_DECOR[m.looks];
  MAP_BIG[k] = MAP_BIG[m.looks];
}
// how wide each picture is, before it is made giant
export const DECOR_SIZE: Record<string, number> = { wormhole: 30, ringedPlanet: 24, cloud: 16, palm: 22, umbrella: 16, plate: 15, lavaPool: 14, cheeseWedge: 12, ufo: 15, bubble: 10, rock: 11, pine: 12, tombstone: 9, trophy: 11, chest: 11, fork: 16, candyCane: 12, lollipop: 14, balloon: 12, cupcake: 14, cattail: 12, stalagmite: 10 };
// the little decorations: 0 = none, 1 = all of them, 2 = double
export const SMALL_DECOR = 0;
// ---------- realistic giants: better shapes, then light and shadow are added to every giant
const lin = (c: Ctx, x1: number, y1: number, x2: number, y2: number, ...stops: [number, string][]) => {
  const g = c.createLinearGradient(x1, y1, x2, y2);
  stops.forEach(([at, col]) => g.addColorStop(at, col));
  return g;
};
const rad = (c: Ctx, x1: number, y1: number, r1: number, x2: number, y2: number, r2: number, ...stops: [number, string][]) => {
  const g = c.createRadialGradient(x1, y1, r1, x2, y2, r2);
  stops.forEach(([at, col]) => g.addColorStop(at, col));
  return g;
};
DECOR.rock = (c: Ctx, r: (...args: any[]) => any) => {
  const pts = Array.from({ length: 9 }, (_, i): [number, number] => {
    const a = i * 0.698 + r() * 0.3,
      d = 9 + r() * 4;
    return [Math.cos(a) * d, Math.sin(a) * d * 0.85];
  });
  dP(c, "#6c6661", "#2f2b29", ...pts);
  for (let i = 0; i < pts.length; i++)
    dP(
      c,
      i < 4 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.2)",
      null,
      [0, 0],
      pts[i],
      pts[(i + 1) % pts.length],
    );
  dL(c, "rgba(0,0,0,.5)", 0.8, [-3, -4], [0, -1], [-2, 3], [1, 6]);
  dL(c, "rgba(0,0,0,.4)", 0.6, [3, -3], [5, 0], [4, 3]);
  for (let i = 0; i < 4; i++)
    dC(
      c,
      (r() - 0.5) * 14,
      (r() - 0.5) * 10,
      1.5 + r() * 2,
      "rgba(90,130,60,.55)",
    );
  for (let i = 0; i < 14; i++)
    dC(c, (r() - 0.5) * 17, (r() - 0.5) * 14, 0.45, "rgba(255,255,255,.28)");
};
DECOR.fork = (c: Ctx) => {
  const steel = lin(
    c,
    -10,
    0,
    10,
    0,
    [0, "#8d96a5"],
    [0.3, "#f4f7fb"],
    [0.6, "#c4ccd6"],
    [1, "#737d8d"],
  );
  c.fillStyle = steel;
  c.strokeStyle = "#5f6877";
  c.lineWidth = 0.9;
  for (const x of [-8, -2.7, 2.7, 8]) {
    c.beginPath();
    c.moveTo(x - 1.5, -2);
    c.lineTo(x - 1.2, -17);
    c.quadraticCurveTo(x, -19.5, x + 1.2, -17);
    c.lineTo(x + 1.5, -2);
    c.closePath();
    c.fill();
    c.stroke();
    dL(c, "rgba(255,255,255,.85)", 0.6, [x - 0.5, -3], [x - 0.4, -16]);
  }
  c.beginPath();
  c.moveTo(-9.5, -3);
  c.quadraticCurveTo(-9.5, 3, -3, 4);
  c.lineTo(-2, 19);
  c.quadraticCurveTo(0, 22.5, 2, 19);
  c.lineTo(3, 4);
  c.quadraticCurveTo(9.5, 3, 9.5, -3);
  c.closePath();
  c.fill();
  c.stroke();
  dL(c, "rgba(255,255,255,.8)", 0.8, [-1, 6], [-0.7, 18]);
  for (let i = 0; i < 6; i++)
    dL(c, "rgba(90,100,120,.18)", 0.4, [-2, 6 + i * 2.2], [2, 6.8 + i * 2.2]);
};
DECOR.iceCube = (c) => {
  rr(c, -10, -10, 20, 20, 4);
  c.fillStyle = lin(
    c,
    -10,
    -10,
    10,
    10,
    [0, "rgba(235,250,255,.96)"],
    [0.5, "rgba(185,225,248,.9)"],
    [1, "rgba(120,180,225,.9)"],
  );
  c.fill();
  c.strokeStyle = "#7fb8dc";
  c.lineWidth = 1;
  c.stroke();
  rr(c, -7, -7, 14, 14, 3);
  c.strokeStyle = "rgba(255,255,255,.65)";
  c.stroke();
  dP(c, "rgba(255,255,255,.6)", null, [-9, -9], [-1, -9], [-9, -1]);
  dL(c, "rgba(255,255,255,.55)", 1.2, [2, -8], [8, -2]);
  dL(c, "rgba(255,255,255,.35)", 0.8, [-2, 8], [8, -4]);
  for (const [x, y, rr2] of [
    [3, 3, 1.3],
    [-3, 4, 0.9],
    [5, -1, 0.7],
  ])
    dC(c, x, y, rr2, "rgba(255,255,255,.5)", "rgba(255,255,255,.8)", 0.4);
};
DECOR.pine = (c) => {
  c.fillStyle = lin(
    c,
    -3,
    0,
    3,
    0,
    [0, "#4a2a12"],
    [0.5, "#7a4a22"],
    [1, "#3a200d"],
  );
  c.fillRect(-2.5, 4, 5, 8);
  for (const y of [6, 8, 10])
    dL(c, "rgba(0,0,0,.3)", 0.5, [-2, y], [2, y + 0.6]);
  for (let i = 0; i < 4; i++) {
    const w = 13 - i * 2.4,
      y0 = 7 - i * 7;
    const pts = [
      [-w, y0],
      [-w * 0.6, y0 - 2.2],
      [-w * 0.3, y0],
      [0, y0 - 2.4],
      [w * 0.3, y0],
      [w * 0.6, y0 - 2.2],
      [w, y0],
      [0, y0 - 12],
    ];
    c.beginPath();
    pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = lin(
      c,
      -w,
      0,
      w,
      0,
      [0, "#2f7a3a"],
      [0.45, "#4aa14f"],
      [1, "#1c4f26"],
    );
    c.fill();
    c.strokeStyle = "#17401f";
    c.lineWidth = 0.7;
    c.stroke();
    for (const k of [-0.5, 0, 0.5])
      dL(c, "rgba(0,0,0,.2)", 0.5, [k * w, y0 - 1], [k * w * 0.3, y0 - 9]);
  }
};
DECOR.tombstone = (c: Ctx, r: (...args: any[]) => any) => {
  c.beginPath();
  c.moveTo(-8, 10);
  c.lineTo(-8, -4);
  c.arc(0, -4, 8, Math.PI, 0);
  c.lineTo(8, 10);
  c.closePath();
  c.fillStyle = lin(
    c,
    -8,
    -10,
    8,
    10,
    [0, "#b4b8c8"],
    [0.5, "#8a8fa6"],
    [1, "#5f6378"],
  );
  c.fill();
  c.strokeStyle = "#3f4356";
  c.lineWidth = 1;
  c.stroke();
  c.beginPath();
  c.moveTo(-5.5, 8);
  c.lineTo(-5.5, -4);
  c.arc(0, -4, 5.5, Math.PI, 0);
  c.lineTo(5.5, 8);
  c.strokeStyle = "rgba(0,0,0,.3)";
  c.lineWidth = 0.7;
  c.stroke();
  c.fillStyle = "#4a4e63";
  c.font = "bold 4px serif";
  c.textAlign = "center";
  c.fillText("RIP", 0, -1);
  dL(c, "rgba(30,30,45,.6)", 0.6, [2, -9], [0, -5], [3, -2], [1, 3]);
  for (let i = 0; i < 5; i++)
    dC(c, (r() - 0.5) * 14, 5 + r() * 5, 1 + r() * 1.5, "rgba(80,120,55,.6)");
};
DECOR.tomato = (c) => {
  dC(
    c,
    0,
    0,
    9.5,
    rad(
      c,
      -3,
      -4,
      1,
      0,
      0,
      11,
      [0, "#ff8b7a"],
      [0.4, "#e3382b"],
      [1, "#8f1710"],
    ),
    "#7a130d",
  );
  for (const a of [-0.9, 0, 0.9]) {
    c.beginPath();
    c.arc(0, 0, 9, a - 0.35 + 1.5, a + 0.35 + 1.5);
    c.strokeStyle = "rgba(0,0,0,.15)";
    c.lineWidth = 0.8;
    c.stroke();
  }
  dE(c, -3.5, -4.5, 3, 1.7, "rgba(255,255,255,.75)");
  c.save();
  c.translate(0, -7.5);
  dS(c, 6, 5.5, 1.8, "#3f9b3f", "#2a6b1f");
  dC(c, 0, 0, 1.3, "#7a5a1c");
  c.restore();
};
DECOR.plate = (c) => {
  dC(
    c,
    0,
    0,
    15,
    rad(c, -4, -4, 2, 0, 0, 16, [0, "#ffffff"], [1, "#d3d9e4"]),
    "#a9b2c2",
  );
  dC(c, 0, 0, 12.5, null, "#9ab4d6", 1.4);
  dC(
    c,
    0,
    0,
    10,
    rad(c, 2, 2, 1, 0, 0, 10, [0, "#eef1f7"], [1, "#fafbfd"]),
    "rgba(0,0,0,.1)",
  );
  for (let i = 0; i < 12; i++)
    dC(
      c,
      Math.cos(i * 0.5236) * 12.5,
      Math.sin(i * 0.5236) * 12.5,
      0.7,
      "#7a9bc8",
    );
};
DECOR.pepperoni = (c: Ctx, r: (...args: any[]) => any) => {
  dC(
    c,
    0,
    0,
    9.5,
    rad(
      c,
      -3,
      -3,
      1,
      0,
      0,
      10,
      [0, "#e0533f"],
      [0.7, "#b32d20"],
      [1, "#7a1a12"],
    ),
    "#5a120c",
  );
  for (let i = 0; i < 9; i++)
    dC(
      c,
      (r() - 0.5) * 14,
      (r() - 0.5) * 14,
      0.8 + r() * 0.8,
      "rgba(255,200,170,.55)",
    );
  dE(c, -3, -4, 3, 1.5, "rgba(255,255,255,.45)");
};
// light from the top left, soft shadows and a little grain
let grain: HTMLCanvasElement | null = null;
function grainPattern(c: Ctx) {
  if (!grain) {
    grain = document.createElement("canvas");
    grain.width = grain.height = 64;
    const gc = grain.getContext("2d")!,
      img = gc.createImageData(64, 64);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * 45;
    }
    gc.putImageData(img, 0, 0);
  }
  return c.createPattern(grain, "repeat");
}
export function putGiant(c: Ctx, name: string, x: number, y: number, size: number, rad: number, rnd: (...args: any[]) => any) {
  const flat = DECOR_FLAT.has(name),
    extent =
      Math.ceil(Math.max((DECOR_SIZE[name] || 12) * 1.7 * size, rad * 1.4)) +
      12,
    px = Math.ceil(extent * 2 * S),
    o = document.createElement("canvas");
  o.width = o.height = px;
  const oc = o.getContext("2d")!;
  oc.setTransform(S, 0, 0, S, extent * S, extent * S);
  oc.save();
  if (!DECOR_UP.has(name)) oc.rotate(rnd() * 6.283);
  oc.scale(size, size);
  DECOR[name](oc, rnd);
  oc.restore();
  if (!flat) {
    oc.globalCompositeOperation = "source-atop";
    oc.setTransform(S, 0, 0, S, extent * S, extent * S);
    const all = () => oc.fillRect(-extent, -extent, extent * 2, extent * 2);
    oc.fillStyle = lin(
      oc,
      -rad * 0.8,
      -rad,
      rad * 0.8,
      rad,
      [0, "rgba(255,255,255,.3)"],
      [0.45, "rgba(255,255,255,0)"],
      [1, "rgba(8,10,30,.42)"],
    );
    all();
    oc.fillStyle = rad_(oc, rad);
    all();
    oc.globalAlpha = 0.5;
    oc.fillStyle = grainPattern(oc)!;
    all();
    oc.globalAlpha = 1;
  }
  c.save();
  if (!flat) {
    c.shadowColor = "rgba(0,0,0,.45)";
    c.shadowBlur = rad * 0.3 * S;
    c.shadowOffsetX = rad * 0.22 * S;
    c.shadowOffsetY = rad * 0.3 * S;
  }
  c.drawImage(o, x - extent, y - extent, extent * 2, extent * 2);
  c.restore();
}
// darker edges, so things look round and solid
const rad_ = (c: Ctx, R: number) =>
  rad(
    c,
    0,
    0,
    R * 0.5,
    0,
    0,
    R * 1.15,
    [0, "rgba(0,0,0,0)"],
    [1, "rgba(0,0,0,.28)"],
  );
shared.OBST = [];
 // the big things on this map: {x, y, r}
export const obstacleCount = (key: string) =>
  (MAP_BIG[key] || []).reduce((n: number, [, count]) => n + count, 0);
