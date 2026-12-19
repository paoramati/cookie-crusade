import type { Ctx, Point } from "../types";
import {
  rr,
} from "../game";

// ---------- map decorations (pictures on the floor that never get in the way)
// TWEAK ME: what each map is decorated with. ["name", how many]. Change the numbers to add or remove decorations!
export const MAP_DECOR: Record<string, (string | number)[][]> = {
  kitchen: [
    ["tomato", 7],
    ["egg", 5],
    ["spoon", 5],
    ["mushroom", 5],
    ["plate", 3],
  ],
  freezer: [
    ["iceCube", 9],
    ["snowflake", 9],
    ["fishStick", 5],
    ["pea", 6],
  ],
  volcano: [
    ["rock", 9],
    ["crack", 7],
    ["lavaPool", 4],
    ["bone", 4],
  ],
  candy: [
    ["lollipop", 8],
    ["gumdrop", 10],
    ["candyCane", 6],
    ["peppermint", 6],
  ],
  space: [
    ["planet", 4],
    ["crater", 8],
    ["sparkle4", 12],
    ["asteroid", 5],
    ["satellite", 2],
  ],
  honey: [
    ["honeycomb", 5],
    ["flower", 8],
    ["bee", 6],
    ["cattail", 6],
    ["puddle", 4],
  ],
  cheese: [
    ["cheeseHole", 8],
    ["cheeseWedge", 4],
    ["mouse", 3],
    ["crumb", 8],
    ["stalagmite", 6],
  ],
  beach: [
    ["shell", 8],
    ["starfish", 6],
    ["umbrella", 3],
    ["crab", 3],
    ["ripple", 8],
  ],
  circus: [
    ["balloon", 8],
    ["star", 8],
    ["popcorn", 6],
    ["ball", 4],
    ["pennant", 3],
  ],
  ginger: [
    ["pine", 14],
    ["gingerman", 5],
    ["candyCane", 5],
    ["mushroomRed", 5],
    ["gumdrop", 5],
  ],
  cupcake: [
    ["cupcake", 6],
    ["donut", 5],
    ["cherry", 6],
    ["macaron", 5],
  ],
  soda: [
    ["bubble", 14],
    ["lemon", 5],
    ["straw", 4],
    ["iceCube", 5],
    ["cherry", 3],
  ],
  pizza: [
    ["pepperoni", 9],
    ["mushroomSlice", 6],
    ["olive", 7],
    ["basil", 6],
    ["cheeseBlob", 5],
  ],
  haunted: [
    ["tombstone", 7],
    ["pumpkin", 5],
    ["bat", 6],
    ["candle", 4],
    ["ghostSmall", 4],
  ],
  arena: [
    ["cone", 8],
    ["ball", 4],
    ["pennant", 5],
    ["trophy", 3],
  ],
  galaxy: [
    ["ringedPlanet", 3],
    ["sparkle4", 14],
    ["asteroid", 6],
    ["nebula", 4],
    ["ufo", 2],
  ],
  rainbow: [
    ["cloud", 8],
    ["rainbowArc", 4],
    ["star", 6],
    ["heart", 5],
  ],
  blackhole: [
    ["wormhole", 3],
    ["planet", 3],
    ["asteroid", 6],
    ["nebula", 4],
    ["sparkle4", 10],
  ],
  island: [
    ["palm", 7],
    ["chest", 2],
    ["xmark", 2],
    ["coconut", 6],
    ["shell", 5],
    ["crab", 3],
    ["ripple", 6],
  ],
};
export const dE = (c: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient | null, edge?: string | null, w = 1.2) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  if (fill) {
    c.fillStyle = fill!;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = w;
    c.stroke();
  }
};
export const dC = (c: Ctx, x: number, y: number, r: number, fill: string | CanvasGradient | null, edge?: string | null, w?: number) => dE(c, x, y, r, r, fill, edge, w);
export const dP = (c: Ctx, fill: string | CanvasGradient | null, edge: string | null | undefined, ...pts: Point[]) => {
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill!;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = 1.2;
    c.stroke();
  }
};
export const dL = (c: Ctx, color: string, w: number, ...pts: Point[]) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
};
const dN = (c: Ctx, n: number, R: number, fill: string | CanvasGradient | null, edge: string | null, turn = 0) =>
  dP(
    c,
    fill,
    edge,
    ...Array.from({ length: n }, (_, i): Point => [
      Math.cos(turn + (i * 6.283) / n) * R,
      Math.sin(turn + (i * 6.283) / n) * R,
    ]),
  );
export const dS = (c: Ctx, n: number, R: number, r2: number, fill: string | CanvasGradient | null, edge?: string | null, turn = -Math.PI / 2) =>
  dP(
    c,
    fill,
    edge,
    ...Array.from({ length: n * 2 }, (_, i): Point => [
      Math.cos(turn + (i * Math.PI) / n) * (i % 2 ? r2 : R),
      Math.sin(turn + (i * Math.PI) / n) * (i % 2 ? r2 : R),
    ]),
  );
const pickOf = (r: () => number, list: any[]) => list[Math.floor(r() * list.length)];
const cap = (c: Ctx, rad: number, fill: string | CanvasGradient | null, edge: string) => {
  c.beginPath();
  c.arc(0, 0, rad, Math.PI, 0);
  c.closePath();
  c.fillStyle = fill!;
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 1.2;
  c.stroke();
};
export const DECOR: Record<string, (c: Ctx, r?: any) => void> = {
  // kitchen
  tomato: (c: Ctx) => {
    dC(c, 0, 0, 9, "#e03b2f", "#8f1d16");
    dC(c, -3, -3, 2.5, "rgba(255,255,255,.5)");
    c.save();
    c.translate(0, -7);
    dS(c, 5, 5, 2, "#3f9b3f");
    c.restore();
  },
  egg: (c: Ctx) => {
    dE(c, 0, 0, 13, 10, "#ffffff", "#d9d4c7");
    dC(c, 1, 0, 5.5, "#ffc83a", "#e0a000");
    dC(c, -0.5, -1.5, 1.5, "rgba(255,255,255,.7)");
  },
  spoon: (c: Ctx) => {
    dL(c, "#aab3bf", 3, [0, 0], [0, 18]);
    dE(c, 0, -6, 6, 8, "#cfd6df", "#8a93a0");
  },
  mushroom: (c: Ctx) => {
    dE(c, 0, 4, 3.5, 6, "#f1e6d2", "#b8a98c");
    c.save();
    c.translate(0, 1);
    cap(c, 10, "#c98a6a", "#8a5a3a");
    c.restore();
  },
  plate: (c: Ctx) => {
    dC(c, 0, 0, 15, "#f4f6fa", "#b9c0cc");
    dC(c, 0, 0, 10, null, "#d6dbe4");
  },
  // freezer
  iceCube: (c: Ctx) => {
    rr(c, -9, -9, 18, 18, 4);
    c.fillStyle = "rgba(190,230,255,.9)";
    c.fill();
    c.strokeStyle = "#7fb8dc";
    c.lineWidth = 1.2;
    c.stroke();
    rr(c, -6, -6, 6, 6, 2);
    c.fillStyle = "rgba(255,255,255,.8)";
    c.fill();
  },
  snowflake: (c: Ctx) => {
    for (let i = 0; i < 3; i++)
      dL(
        c,
        "#ffffff",
        2,
        [Math.cos(i * 1.047) * -11, Math.sin(i * 1.047) * -11],
        [Math.cos(i * 1.047) * 11, Math.sin(i * 1.047) * 11],
      );
    dC(c, 0, 0, 2.5, "#bfe6fb");
  },
  fishStick: (c: Ctx) => {
    rr(c, -12, -5, 24, 10, 3);
    c.fillStyle = "#e0a43a";
    c.fill();
    c.strokeStyle = "#a86f14";
    c.lineWidth = 1.2;
    c.stroke();
    for (const [x, y] of [
      [-6, -1],
      [0, 2],
      [5, -2],
      [8, 1],
    ])
      dC(c, x, y, 1, "#c98a22");
  },
  pea: (c: Ctx) => {
    for (const [x, y] of [
      [-6, 0],
      [1, 2],
      [7, -1],
    ]) {
      dC(c, x, y, 4, "#6bbf4a", "#3f8a2a");
      dC(c, x - 1, y - 1, 1, "rgba(255,255,255,.6)");
    }
  },
  // volcano
  rock: (c: Ctx) => {
    dP(c, "#5a4440", "#2f2220", [-10, 6], [-7, -6], [0, -9], [9, -4], [11, 6]);
    dP(c, "rgba(255,255,255,.12)", null, [-7, -6], [0, -9], [2, -2], [-5, 0]);
  },
  crack: (c: Ctx) => {
    dL(
      c,
      "rgba(255,106,31,.5)",
      6,
      [-14, 0],
      [-6, -4],
      [0, 2],
      [7, -3],
      [14, 1],
    );
    dL(c, "#ffb02e", 2.5, [-14, 0], [-6, -4], [0, 2], [7, -3], [14, 1]);
  },
  lavaPool: (c: Ctx) => {
    dE(c, 0, 0, 14, 8, "#b3260f");
    dE(c, 0, 0, 9, 5, "#ff6a1f");
    dE(c, 0, 0, 4, 2, "#ffd23f");
  },
  bone: (c: Ctx) => {
    dL(c, "#e9dcc3", 4, [-10, 0], [10, 0]);
    for (const [x, y] of [
      [-11, -2],
      [-11, 2],
      [11, -2],
      [11, 2],
    ])
      dC(c, x, y, 2.6, "#e9dcc3");
  },
  // candy
  lollipop: (c: Ctx, r: any) => {
    dL(c, "#ffffff", 3, [0, 0], [0, 18]);
    const color = pickOf(r, ["#ff5fa2", "#4dc3ff", "#a56bff", "#7be36a"]);
    dC(c, 0, -8, 10, color, "rgba(0,0,0,.25)");
    c.beginPath();
    c.arc(0, -8, 6, 0, 4.6);
    c.arc(0, -8, 3, 0, 4.2);
    c.strokeStyle = "#ffffff";
    c.lineWidth = 1.8;
    c.stroke();
  },
  gumdrop: (c: Ctx, r: any) => {
    const color = pickOf(r, [
      "#ff6b8b",
      "#7be36a",
      "#ffd23f",
      "#4dc3ff",
      "#d58cff",
    ]);
    c.beginPath();
    c.moveTo(-10, 8);
    c.lineTo(-10, 2);
    c.arc(0, 2, 10, Math.PI, 0);
    c.lineTo(10, 8);
    c.closePath();
    c.fillStyle = color;
    c.fill();
    c.strokeStyle = "rgba(0,0,0,.25)";
    c.lineWidth = 1.2;
    c.stroke();
    for (const [x, y] of [
      [-5, -3],
      [2, -6],
      [5, 0],
      [-3, 3],
      [3, 5],
      [-7, 6],
    ])
      dC(c, x, y, 1, "rgba(255,255,255,.85)");
  },
  candyCane: (c: Ctx) => {
    c.beginPath();
    c.moveTo(-6, 12);
    c.lineTo(-6, -4);
    c.arc(0, -4, 6, Math.PI, 0);
    c.lineCap = "round";
    c.strokeStyle = "#ffffff";
    c.lineWidth = 5;
    c.stroke();
    c.setLineDash([3, 3.5]);
    c.strokeStyle = "#e03b5a";
    c.stroke();
    c.setLineDash([]);
  },
  peppermint: (c: Ctx) => {
    dC(c, 0, 0, 11, "#ffffff", "#e03b5a");
    for (let i = 0; i < 6; i++) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 11, i * 1.047, i * 1.047 + 0.52);
      c.fillStyle = "#e03b5a";
      c.fill();
    }
  },
  // space
  planet: (c: Ctx, r: any) => {
    const color = pickOf(r, [
      "#e8a05a",
      "#7ab8e8",
      "#c27ae8",
      "#e8566b",
      "#6be0a8",
    ]);
    dC(c, 0, 0, 13, color, "rgba(0,0,0,.35)");
    dL(c, "rgba(255,255,255,.25)", 3, [-10, -2], [10, -4]);
    dL(c, "rgba(0,0,0,.2)", 3, [-11, 4], [11, 3]);
    dC(c, -4, -5, 3, "rgba(255,255,255,.4)");
  },
  ringedPlanet: (c: Ctx, r: any) => {
    DECOR.planet(c, r);
    c.beginPath();
    c.ellipse(0, 0, 24, 6, -0.3, 0, 7);
    c.strokeStyle = "rgba(255,235,190,.85)";
    c.lineWidth = 2.5;
    c.stroke();
  },
  crater: (c: Ctx) => dE(c, 0, 0, 13, 8, "rgba(0,0,0,.35)", "rgba(255,255,255,.14)"),
  sparkle4: (c: Ctx) => {
    dS(c, 4, 9, 1.8, "#ffffff");
    dC(c, 0, 0, 2, "#fff6c2");
  },
  asteroid: (c: Ctx) => {
    dP(
      c,
      "#8a8f9c",
      "#4a4f5c",
      [-9, 2],
      [-6, -7],
      [3, -8],
      [10, -1],
      [6, 7],
      [-3, 8],
    );
    dC(c, -2, -1, 2, "rgba(0,0,0,.25)");
    dC(c, 4, 2, 1.5, "rgba(0,0,0,.25)");
  },
  satellite: (c: Ctx) => {
    for (const s of [-1, 1]) {
      rr(c, s * 8 - 6, -4, 12, 8, 1);
      c.fillStyle = "#4d7cf0";
      c.fill();
      c.strokeStyle = "#cfd6e6";
      c.lineWidth = 1;
      c.stroke();
    }
    dC(c, 0, 0, 5, "#cfd6e6", "#6c7690");
  },
  // honey
  honeycomb: (c: Ctx) => {
    for (const [x, y] of [
      [-9, 4],
      [9, 4],
      [0, -9],
    ]) {
      c.save();
      c.translate(x, y);
      dN(c, 6, 9, "#f2ac1f", "#a86a0c", 0.52);
      dN(c, 6, 5, "#ffd061", null, 0.52);
      c.restore();
    }
  },
  flower: (c: Ctx, r: any) => {
    const color = pickOf(r, ["#ff8fc4", "#ffffff", "#b58cff"]);
    for (let i = 0; i < 5; i++)
      dC(
        c,
        Math.cos(i * 1.257) * 6,
        Math.sin(i * 1.257) * 6,
        4.5,
        color,
        "rgba(0,0,0,.18)",
      );
    dC(c, 0, 0, 3.5, "#ffd23f");
  },
  bee: (c: Ctx) => {
    dE(c, -3, -6, 4, 2.6, "rgba(255,255,255,.75)");
    dE(c, 3, -6, 4, 2.6, "rgba(255,255,255,.75)");
    dE(c, 0, 0, 7, 5, "#ffd23f", "#3a2a00");
    for (const x of [-2, 2]) c.fillRect(x - 0.8, -4.5, 1.6, 9);
    dC(c, 7, 0, 2.5, "#3a2a00");
  },
  cattail: (c: Ctx) => {
    dL(c, "#4f8a2a", 2, [0, 12], [0, -10]);
    dE(c, 0, -8, 3, 7, "#7a4a1e", "#4a2c10");
  },
  puddle: (c: Ctx) => {
    dE(c, 0, 0, 15, 8, "#c98a1c");
    dE(c, 0, 0, 10, 5, "#f2ac1f");
  },
  // cheese cave
  cheeseHole: (c: Ctx) => {
    dE(c, 0, 0, 10, 7, "#c9a22a");
    dE(c, 1, 1, 8, 5.5, "#b58a14");
  },
  cheeseWedge: (c: Ctx) => {
    dP(c, "#ffd34d", "#c9a22a", [-12, 8], [12, 8], [12, -6]);
    for (const [x, y, r] of [
      [5, 4, 2],
      [-2, 5, 1.5],
      [9, -1, 1.5],
    ])
      dC(c, x, y, r, "#e0b02e");
  },
  mouse: (c: Ctx) => {
    dL(c, "#d6a0a0", 1.5, [-10, 0], [-16, 3], [-21, 0]);
    dE(c, 0, 0, 10, 6, "#9aa0a8", "#5a5f68");
    dC(c, 8, 0, 5, "#aeb4bc", "#5a5f68");
    dC(c, 7, -5, 3, "#d6a0a0", "#5a5f68");
    dC(c, 7, 5, 3, "#d6a0a0", "#5a5f68");
    dC(c, 11, -1.5, 1, "#231a16");
    dC(c, 11, 1.5, 1, "#231a16");
  },
  crumb: (c: Ctx) => {
    for (const [x, y, r] of [
      [-4, 0, 2],
      [3, 2, 1.6],
      [0, -3, 1.4],
    ])
      dC(c, x, y, r, "#ffd34d", "#c9a22a", 0.6);
  },
  stalagmite: (c: Ctx) => {
    dP(c, "#8a6a2a", null, [-6, 6], [0, -10], [6, 6]);
    dP(c, "rgba(255,255,255,.18)", null, [-6, 6], [0, -10], [0, 6]);
  },
  // beach
  shell: (c: Ctx, r: any) => {
    c.beginPath();
    c.moveTo(0, 8);
    c.arc(0, 8, 13, Math.PI * 1.15, Math.PI * 1.85);
    c.closePath();
    c.fillStyle = pickOf(r, ["#ffd1dc", "#fff0d0", "#d9c8ff"]);
    c.fill();
    c.strokeStyle = "#c9808f";
    c.lineWidth = 1;
    c.stroke();
    for (let i = 0; i < 4; i++)
      dL(
        c,
        "rgba(160,80,100,.45)",
        1,
        [0, 8],
        [
          Math.cos(Math.PI * (1.28 + i * 0.15)) * 12,
          8 + Math.sin(Math.PI * (1.28 + i * 0.15)) * 12,
        ],
      );
  },
  starfish: (c: Ctx) => {
    dS(c, 5, 13, 5, "#ff8a5c", "#c8502a");
    for (let i = 0; i < 5; i++)
      dC(
        c,
        Math.cos(i * 1.257 - 1.57) * 7,
        Math.sin(i * 1.257 - 1.57) * 7,
        1,
        "#ffd2b8",
      );
  },
  umbrella: (c: Ctx) => {
    dC(c, 0, 0, 16, "#ffffff");
    for (let i = 0; i < 8; i += 2) {
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 16, i * 0.785, i * 0.785 + 0.785);
      c.fillStyle = "#e8453c";
      c.fill();
    }
    dC(c, 0, 0, 16, null, "rgba(0,0,0,.25)");
    dC(c, 0, 0, 2.5, "#ffd23f");
  },
  crab: (c: Ctx) => {
    for (const s of [-1, 1]) {
      dL(c, "#c8402a", 2, [s * 5, 2], [s * 12, 7]);
      dL(c, "#c8402a", 2, [s * 6, -1], [s * 13, 1]);
      dC(c, s * 12, -6, 4, "#e8553a", "#8f2a1a");
      dC(c, s * 3, -7, 1.6, "#ffffff");
    }
    dE(c, 0, 0, 10, 7, "#e8553a", "#8f2a1a");
  },
  ripple: (c: Ctx) => {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(0, 0, 6 + i * 5, 3.4, 5.9);
      c.strokeStyle = "rgba(255,255,255," + (0.6 - i * 0.15) + ")";
      c.lineWidth = 1.8;
      c.stroke();
    }
  },
  // circus
  balloon: (c: Ctx, r: any) => {
    dL(c, "rgba(60,40,40,.6)", 1, [0, 2], [2, 18]);
    dE(
      c,
      0,
      -8,
      8,
      10,
      pickOf(r, ["#ff4d6d", "#ffd23f", "#4dc3ff", "#7be36a", "#d58cff"]),
      "rgba(0,0,0,.25)",
    );
    dP(c, "rgba(0,0,0,.35)", null, [-2, 3], [2, 3], [0, 0]);
    dE(c, -3, -12, 1.8, 3, "rgba(255,255,255,.6)");
  },
  star: (c: Ctx) => dS(c, 5, 12, 5, "#ffd23f", "#c98a00"),
  popcorn: (c: Ctx) => {
    for (const [x, y, r] of [
      [-6, 2, 5],
      [2, 4, 5],
      [6, -2, 5],
      [-2, -4, 6],
      [-8, -5, 4],
    ])
      dC(c, x, y, r, "#fff6dc", "#e0cf9c");
    dC(c, 4, -3, 2, "#ffe48a");
  },
  ball: (c: Ctx) => {
    dC(c, 0, 0, 10, "#4dc3ff", "#1b6fb3");
    c.beginPath();
    c.arc(0, 0, 10, 0.6, 2.5);
    c.arc(0, 0, 4, 2.5, 0.6, true);
    c.fillStyle = "#ffffff";
    c.fill();
    dC(c, -3, -4, 2, "rgba(255,255,255,.6)");
  },
  pennant: (c: Ctx, r: any) => {
    dL(c, "#7a5a30", 2, [0, 10], [0, -14]);
    dP(
      c,
      pickOf(r, ["#e8453c", "#4dc3ff", "#ffd23f"]),
      "rgba(0,0,0,.3)",
      [0, -14],
      [14, -9],
      [0, -4],
    );
  },
  // gingerbread forest
  pine: (c: Ctx) => {
    c.fillStyle = "#6b3f1d";
    c.fillRect(-2, 4, 4, 6);
    dP(c, "#2f7a3a", "#1d4f27", [-12, 5], [0, -6], [12, 5]);
    dP(c, "#38913f", "#1d4f27", [-10, -3], [0, -14], [10, -3]);
    dP(c, "#43a84a", "#1d4f27", [-8, -11], [0, -22], [8, -11]);
    for (const [x, y, col] of [
      [-4, 1, "#ff5a5a"],
      [5, -1, "#ffffff"],
      [-2, -8, "#ffd23f"],
      [2, -15, "#ff5a5a"],
    ] as [number, number, string][])
      dC(c, x, y, 1.6, col);
  },
  gingerman: (c: Ctx) => {
    for (const [x1, y1, x2, y2] of [
      [-12, -2, 12, -2],
      [-4, 5, -7, 15],
      [4, 5, 7, 15],
    ])
      dL(c, "#a8642c", 5, [x1, y1], [x2, y2]);
    dC(c, 0, 0, 7, "#b8793a", "#7a4a1e");
    dC(c, 0, -10, 6, "#b8793a", "#7a4a1e");
    dC(c, -2, -11, 1, "#ffffff");
    dC(c, 2, -11, 1, "#ffffff");
    for (const y of [-2, 3]) dC(c, 0, y, 1.3, "#ffffff");
    dL(c, "#ffffff", 1, [-2, -8], [0, -7], [2, -8]);
  },
  mushroomRed: (c: Ctx) => {
    dE(c, 0, 4, 3.5, 6, "#f6f0e2", "#b8a98c");
    c.save();
    c.translate(0, 1);
    cap(c, 10, "#e03b3b", "#8f1d1d");
    c.restore();
    for (const [x, y] of [
      [-4, -3],
      [3, -5],
      [5, -1],
    ])
      dC(c, x, y, 1.6, "#ffffff");
  },
  // cupcake castle
  cupcake: (c: Ctx) => {
    dP(c, "#e9a0c4", "#b8688e", [-9, 0], [9, 0], [7, 12], [-7, 12]);
    for (const x of [-4, 0, 4])
      dL(c, "rgba(255,255,255,.5)", 1, [x, 1], [x * 0.8, 11]);
    dC(c, 0, -2, 10, "#fff0f6", "#e8b2cb");
    dC(c, 0, -8, 7, "#fff0f6", "#e8b2cb");
    dC(c, 0, -13, 4, "#fff0f6", "#e8b2cb");
    dC(c, 0, -17, 3, "#e03b3b", "#8f1d1d");
  },
  donut: (c: Ctx, r: any) => {
    dC(c, 0, 0, 11, "#e8b074", "#a8743a");
    dC(c, 0, 0, 9.5, pickOf(r, ["#ff9fc8", "#9fe0ff", "#c8a0ff"]));
    dC(c, 0, 0, 3.5, "rgba(0,0,0,.28)", "rgba(0,0,0,.2)");
    for (const [x, y, col] of [
      [-6, -4, "#fff"],
      [5, -5, "#ffd23f"],
      [7, 2, "#fff"],
      [-3, 6, "#7be36a"],
      [-7, 1, "#ffd23f"],
    ] as [number, number, string][])
      dC(c, x, y, 1.1, col);
  },
  cherry: (c: Ctx) => {
    dL(c, "#3f7a2a", 1.5, [-4, 2], [0, -9], [4, 2]);
    dC(c, -4, 4, 4.5, "#e03b3b", "#8f1d1d");
    dC(c, 4, 4, 4.5, "#e03b3b", "#8f1d1d");
    dC(c, -5.5, 2.5, 1.2, "rgba(255,255,255,.7)");
    dC(c, 2.5, 2.5, 1.2, "rgba(255,255,255,.7)");
  },
  macaron: (c: Ctx, r: any) => {
    const color = pickOf(r, ["#ffb0d4", "#b8e8ff", "#c9f0b0", "#ffe08a"]);
    dE(c, 0, -3, 11, 5, color, "rgba(0,0,0,.2)");
    dE(c, 0, 0, 11, 3, "#ffffff");
    dE(c, 0, 3, 11, 5, color, "rgba(0,0,0,.2)");
  },
  // soda ocean
  bubble: (c: Ctx) => {
    dC(c, 0, 0, 8, "rgba(255,255,255,.3)", "#ffffff");
    dC(c, -3, -3, 2, "#ffffff");
    dC(c, 10, 5, 3.5, "rgba(255,255,255,.3)", "#ffffff");
    dC(c, -9, 6, 2.5, "rgba(255,255,255,.3)", "#ffffff");
  },
  lemon: (c: Ctx) => {
    dC(c, 0, 0, 11, "#ffe14d", "#d9a800");
    dC(c, 0, 0, 8.5, "#fff3a8");
    for (let i = 0; i < 6; i++)
      dL(
        c,
        "#ffe14d",
        1,
        [0, 0],
        [Math.cos(i * 1.047) * 8.5, Math.sin(i * 1.047) * 8.5],
      );
  },
  straw: (c: Ctx) => {
    dL(c, "#ff4d6d", 5, [-14, 0], [14, 0]);
    c.setLineDash([4, 4]);
    dL(c, "#ffffff", 5, [-14, 0], [14, 0]);
    c.setLineDash([]);
  },
  // pizza panic
  pepperoni: (c: Ctx) => {
    dC(c, 0, 0, 9, "#c0392b", "#7a1c14");
    for (const [x, y] of [
      [-3, -2],
      [3, 1],
      [-1, 4],
      [4, -4],
    ])
      dC(c, x, y, 1.4, "#8a2418");
  },
  mushroomSlice: (c: Ctx) => {
    dE(c, 0, 5, 3, 5, "#e9dcc3", "#b8a98c");
    c.save();
    c.translate(0, 2);
    cap(c, 9, "#e9dcc3", "#b8a98c");
    c.restore();
  },
  olive: (c: Ctx) => {
    dC(c, 0, 0, 6, "#2f2a2a");
    dC(c, 0, 0, 2.5, "rgba(255,255,255,.35)");
  },
  basil: (c: Ctx) => {
    dE(c, 0, 0, 10, 5, "#4faa3a", "#2a6b1f");
    dL(c, "#2a6b1f", 1, [-9, 0], [9, 0]);
  },
  cheeseBlob: (c: Ctx) => {
    dE(c, 0, 0, 12, 7, "rgba(255,215,90,.8)");
    dE(c, -2, -1, 6, 3, "rgba(255,240,170,.8)");
  },
  // haunted pantry
  tombstone: (c: Ctx) => {
    c.beginPath();
    c.moveTo(-8, 10);
    c.lineTo(-8, -4);
    c.arc(0, -4, 8, Math.PI, 0);
    c.lineTo(8, 10);
    c.closePath();
    c.fillStyle = "#8a8fa6";
    c.fill();
    c.strokeStyle = "#4a4e63";
    c.lineWidth = 1.4;
    c.stroke();
    dL(c, "#4a4e63", 2, [0, -7], [0, 4]);
    dL(c, "#4a4e63", 2, [-4, -3], [4, -3]);
  },
  pumpkin: (c: Ctx) => {
    dE(c, 0, 0, 11, 9, "#ff8a1f", "#b3520a");
    dL(c, "rgba(120,50,0,.35)", 1.2, [-4, -8], [-5, 8]);
    dL(c, "rgba(120,50,0,.35)", 1.2, [4, -8], [5, 8]);
    dL(c, "#3f7a2a", 3, [0, -9], [1, -13]);
    dP(c, "#2b1a00", null, [-6, -2], [-2, -2], [-4, -5]);
    dP(c, "#2b1a00", null, [6, -2], [2, -2], [4, -5]);
    dL(c, "#2b1a00", 1.6, [-5, 3], [-2, 5], [2, 5], [5, 3]);
  },
  bat: (c: Ctx) => {
    dP(
      c,
      "#2a2140",
      null,
      [0, 0],
      [-6, -8],
      [-14, -6],
      [-10, 0],
      [-6, -2],
      [-3, 4],
      [0, 2],
      [3, 4],
      [6, -2],
      [10, 0],
      [14, -6],
      [6, -8],
    );
    dC(c, -2, -1, 1, "#ff4d6d");
    dC(c, 2, -1, 1, "#ff4d6d");
  },
  candle: (c: Ctx) => {
    glowDot(c, 0, -7, 14, "255,200,90", 0.5);
    c.fillStyle = "#f3ead2";
    c.fillRect(-3, -2, 6, 12);
    c.strokeStyle = "#b8a98c";
    c.lineWidth = 1;
    c.strokeRect(-3, -2, 6, 12);
    dE(c, 0, -6, 2.2, 3.6, "#ffd23f");
  },
  ghostSmall: (c: Ctx) => {
    c.beginPath();
    c.moveTo(-8, 8);
    c.lineTo(-8, -2);
    c.arc(0, -2, 8, Math.PI, 0);
    c.lineTo(8, 8);
    c.lineTo(4, 5);
    c.lineTo(0, 8);
    c.lineTo(-4, 5);
    c.closePath();
    c.fillStyle = "rgba(235,235,255,.85)";
    c.fill();
    dC(c, -3, -3, 1.6, "#2b2540");
    dC(c, 3, -3, 1.6, "#2b2540");
    dE(c, 0, 1, 1.6, 2, "#2b2540");
  },
  // arena
  cone: (c: Ctx) => {
    dC(c, 0, 0, 9, "#ff7a1f", "#b34a0a");
    dC(c, 0, 0, 5.5, "#ffffff");
    dC(c, 0, 0, 2.5, "#ff7a1f");
  },
  trophy: (c: Ctx) => {
    for (const s of [-1, 1]) {
      c.beginPath();
      c.arc(s * 8, -5, 4, 0, 7);
      c.strokeStyle = "#c9972e";
      c.lineWidth = 2;
      c.stroke();
    }
    dP(c, "#ffd23f", "#c9972e", [-8, -12], [8, -12], [5, 0], [-5, 0]);
    c.fillStyle = "#ffd23f";
    c.fillRect(-1.5, 0, 3, 6);
    dBox(c, "#7a5a30", -6, 6, 12, 4);
  },
  // galaxy and black hole
  nebula: (c: Ctx, r: any) => {
    const col = pickOf(r, ["170,90,255", "255,90,200", "90,160,255"]);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 42);
    g.addColorStop(0, "rgba(" + col + ",.35)");
    g.addColorStop(1, "rgba(" + col + ",0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 42, 0, 7);
    c.fill();
  },
  ufo: (c: Ctx) => {
    dE(c, 0, -3, 7, 6, "rgba(190,233,255,.9)", "#6c7690");
    dE(c, 0, 2, 15, 5, "#9aa5c0", "#3d4660");
    for (const x of [-8, 0, 8]) dC(c, x, 2, 1.4, "#ffd23f");
  },
  wormhole: (c: Ctx) => {
    for (let i = 0; i < 5; i++) {
      c.beginPath();
      c.ellipse(0, 0, 30 - i * 5.5, 19 - i * 3.4, 0, 0, 7);
      c.strokeStyle = "rgba(200,100,255," + (0.18 + i * 0.14) + ")";
      c.lineWidth = 3;
      c.stroke();
    }
    dC(c, 0, 0, 3, "#000000");
  },
  // rainbow road
  cloud: (c: Ctx) => {
    for (const [x, y, r] of [
      [-9, 3, 7],
      [0, -2, 9],
      [9, 3, 7],
      [0, 5, 8],
    ])
      dC(c, x, y, r, "#ffffff", "#dde3f5");
    for (const [x, y, r] of [
      [-9, 3, 6],
      [0, -2, 8],
      [9, 3, 6],
      [0, 5, 7],
    ])
      dC(c, x, y, r, "#ffffff");
  },
  rainbowArc: (c: Ctx) => {
    ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"].forEach(
      (col, i) => {
        c.beginPath();
        c.arc(0, 12, 24 - i * 3.2, Math.PI, 0);
        c.strokeStyle = col;
        c.lineWidth = 3.4;
        c.stroke();
      },
    );
  },
  heart: (c: Ctx) => {
    dC(c, -4.5, -3, 5.5, "#ff6fa5");
    dC(c, 4.5, -3, 5.5, "#ff6fa5");
    dP(c, "#ff6fa5", null, [-9.6, -1], [9.6, -1], [0, 11]);
    dC(c, -5, -5, 1.5, "rgba(255,255,255,.6)");
  },
  // mystery island
  palm: (c: Ctx) => {
    for (let i = 0; i < 7; i++) {
      c.save();
      c.rotate(i * 0.9);
      dE(c, 11, 0, 12, 3.4, "#3f9b3f", "#256b2a");
      c.restore();
    }
    dC(c, 0, 0, 3, "#7a4a1e");
    dC(c, 2, 2, 2, "#5a3417");
  },
  chest: (c: Ctx) => {
    dBox(c, "#a8642c", -11, -7, 22, 14, 3);
    c.fillStyle = "#ffd23f";
    c.fillRect(-11, -1, 22, 3);
    dC(c, 0, 0.5, 2.6, "#ffd23f", "#8a5a00");
  },
  xmark: (c: Ctx) => {
    dL(c, "#d4202a", 4, [-8, -8], [8, 8]);
    dL(c, "#d4202a", 4, [8, -8], [-8, 8]);
  },
  coconut: (c: Ctx) => {
    dC(c, 0, 0, 6, "#7a4a1e", "#4a2c10");
    for (const [x, y] of [
      [-2, -1],
      [2, -1],
      [0, 2],
    ])
      dC(c, x, y, 0.9, "#2b1a0a");
  },
};
DECOR.fork = (c: Ctx) => {
  c.fillStyle = "#d7dde6";
  c.strokeStyle = "#7a8493";
  c.lineWidth = 1;
  for (const x of [-8, -2.7, 2.7, 8]) {
    c.fillRect(x - 1.4, -18, 2.8, 16);
    c.strokeRect(x - 1.4, -18, 2.8, 16);
  }
  rr(c, -9.5, -3, 19, 5, 2);
  c.fill();
  c.stroke();
  c.beginPath();
  c.moveTo(-3, 1);
  c.lineTo(3, 1);
  c.lineTo(2, 20);
  c.lineTo(-2, 20);
  c.closePath();
  c.fill();
  c.stroke();
  dL(c, "rgba(255,255,255,.7)", 1, [-1, 3], [-0.6, 18]);
};
function glowDot(c: Ctx, x: number, y: number, r: number, rgb: string, a: number) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "rgba(" + rgb + "," + a + ")");
  g.addColorStop(1, "rgba(" + rgb + ",0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
function dBox(c: Ctx, fill: string, x: number, y: number, w: number, h: number, rad = 2) {
  rr(c, x, y, w, h, rad);
  c.fillStyle = fill!;
  c.fill();
  c.strokeStyle = "rgba(35,22,25,.6)";
  c.lineWidth = 1;
  c.stroke();
}
// things that stand up (so they are not turned around) and flat things (that cast no shadow)
export const DECOR_UP: Set<string> = new Set([
  "pine",
  "tombstone",
  "candle",
  "pennant",
  "trophy",
  "balloon",
  "lollipop",
  "candyCane",
  "cattail",
  "stalagmite",
  "gingerman",
  "cupcake",
  "mushroom",
  "mushroomRed",
  "ghostSmall",
  "cloud",
  "heart",
  "ufo",
  "rainbowArc",
  "gumdrop",
  "star",
  "cherry",
  "satellite",
  "chest",
]);
export const DECOR_FLAT = new Set([
  "ripple",
  "nebula",
  "crack",
  "puddle",
  "lavaPool",
  "crater",
  "cheeseHole",
  "wormhole",
  "rainbowArc",
  "sparkle4",
  "cheeseBlob",
  "crumb",
  "xmark",
  "bubble",
  "snowflake",
]);
