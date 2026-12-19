import {
  ET,
  H,
  MAPS,
  W,
  auraColor,
  blob,
  cx,
  glow,
  rr,
  shadow,
  shared,
  sparkle,
} from "../game";

// ---------- fancy effects: lighting, particles and weather (looks only, never changes the game)
// TWEAK ME: fancy effects. 0 turns one off, 2 is double.
const DARKNESS = 1; // how moody the shadows get
const SHINE = 1; // how bright coloured lights are
const SPARKS = 1; // how many particles fly around
// the colour of the "room light" on each map. Darker colour = darker map.
const ROOM: Record<string, number[]> = {
  space: [112, 118, 178],
  volcano: [150, 108, 112],
  other: [190, 176, 196],
};
const lamp = document.createElement("canvas");
lamp.width = W / 4;
lamp.height = H / 4;
const lc = lamp.getContext("2d")!;
let V: any[] = [], // particles
  marks: any[] = [], // scorch marks on the floor
  seen = new WeakSet(),
  vGame: any = null,
  vTime = 0,
  vLives = 0,
  hurt = 0,
  whiteOut = 0,
  vdt = 0;
const rand = (a: number, b: number) => a + Math.random() * (b - a);
function puff(kind: string, x: number, y: number, color: string, size: number, speed: number, life: number, gravity = 0, lift = 0) {
  if (V.length > 700 * SPARKS) return;
  const a = Math.random() * 6.283,
    v = speed * rand(0.35, 1);
  V.push({
    kind,
    x,
    y,
    c: color,
    r: size * rand(0.6, 1.3),
    vx: Math.cos(a) * v,
    vy: Math.sin(a) * v - lift,
    g: gravity,
    life: life * rand(0.7, 1.2),
    max: life * 1.2,
    rot: a,
  });
}
function burst(n: number, ...args: any[]) {
  for (let i = 0; i < Math.round(n * SPARKS); i++) puff(...(args as Parameters<typeof puff>));
}
export function vfxUpdate() {
  if (vGame !== shared.G) {
    vGame = shared.G;
    V = [];
    marks = [];
    seen = new WeakSet();
    vTime = shared.G.t;
    vLives = shared.G.lives;
    hurt = whiteOut = 0;
  }
  vdt = Math.max(0, Math.min(0.05, shared.G.t - vTime));
  vTime = shared.G.t;
  if (shared.G.lives < vLives) hurt = 1;
  vLives = shared.G.lives;
  hurt = Math.max(0, hurt - vdt * 1.8);
  whiteOut = Math.max(0, whiteOut - vdt * 2.5);
  // watch for new things happening in the game and add extra sparkle to them
  for (const f of shared.G.fx) {
    if (seen.has(f)) continue;
    seen.add(f);
    if (f.k === "splat") {
      const big = f.r > 22;
      burst(
        big ? 40 : 7,
        "chunk",
        f.x,
        f.y,
        f.c,
        big ? 6 : 3,
        big ? 330 : 170,
        0.8,
        520,
        130,
      );
      burst(
        big ? 18 : 3,
        "smoke",
        f.x,
        f.y,
        "#5a4a55",
        big ? 22 : 9,
        big ? 90 : 35,
        1.1,
        -30,
      );
      burst(
        big ? 36 : 4,
        "spark",
        f.x,
        f.y,
        "#ffe9a8",
        2,
        big ? 520 : 230,
        0.45,
      );
      V.push({
        kind: "wave",
        x: f.x,
        y: f.y,
        c: f.c,
        r: f.r * (big ? 7 : 3.2),
        vx: 0,
        vy: 0,
        g: 0,
        life: big ? 0.7 : 0.32,
        max: big ? 0.7 : 0.32,
      });
      if (big) whiteOut = 0.8;
    } else if (f.k === "flash") {
      burst(
        Math.min(14, f.r / 6),
        "spark",
        f.x,
        f.y,
        f.c,
        1.8,
        90 + f.r * 2.5,
        0.35,
      );
      if (f.r >= 40) {
        marks.push({ x: f.x, y: f.y, r: Math.min(60, f.r * 0.55), life: 6 });
        burst(5, "smoke", f.x, f.y, "#4a3c44", 13, 55, 1, -35);
      }
    } else if (f.k === "zap")
      burst(4, "spark", f.x2, f.y2, f.c || "#fff2a8", 1.6, 170, 0.28);
  }
  if (vdt > 0) {
    const often = (perSecond: number) => Math.random() < perSecond * vdt * SPARKS;
    for (const e of shared.G.en) {
      const r = ET[e.type].r;
      if (e.burnT > 0 && often(14))
        puff("spark", e.x + rand(-r, r), e.y, "#ff9b2e", 2.2, 25, 0.7, -40, 45);
      if (e.toxT > 0 && often(6))
        puff("ember", e.x + rand(-r, r), e.y, "#9dff4a", 2.6, 15, 0.8, -25, 20);
      if (e.slowT > 0 && often(5))
        puff(
          "star",
          e.x + rand(-r, r),
          e.y + rand(-r, r),
          "#dff6ff",
          4,
          10,
          0.5,
          20,
        );
      if (
        (ET[e.type].boss || e.type === "boss" || e.type === "king") &&
        often(18)
      )
        puff(
          "ember",
          e.x + rand(-r, r),
          e.y + rand(-r, r),
          ET[e.type].col,
          3.5,
          20,
          1,
          -45,
          20,
        );
    }
    for (const p of shared.G.pr) {
      if (often(p.k === "pel" ? 7 : 28))
        puff(
          "spark",
          p.x,
          p.y,
          p.slow ? "#bfe9ff" : p.kind === "fire" ? "#ff7a1f" : "#ffd98a",
          1.5,
          35,
          0.3,
        );
      if (p.kind === "fire" && often(18))
        puff("smoke", p.x, p.y, "#4a3c44", 7, 15, 0.6, -30);
    }
    for (const l of shared.G.lava)
      if (often(9))
        puff(
          "spark",
          l.x + rand(-l.r, l.r),
          l.y,
          "#ffb02e",
          2,
          20,
          0.9,
          -40,
          50,
        );
    for (const t of shared.G.tw)
      if ((t.lvl >= 3 || t.fused) && often(t.fused ? 8 : 3))
        puff(
          "star",
          t.x + rand(-30, 30),
          t.y + rand(-5, 25),
          auraColor(t),
          4.5,
          8,
          1.1,
          -22,
          12,
        );
    // weather: each map has its own
    const fx = MAPS[shared.mapKey].fx || (shared.mapKey === "volcano" ? "embers" : shared.mapKey === "space" ? "stars" : "dust");
    if (fx === "embers") {
      if (often(22)) puff("ember", rand(0, W), rand(H * 0.3, H + 20), "#ff6a1f", 2.6, 30, 2.8, -14, 30);
    } else if (fx === "stars") {
      if (often(7)) puff("star", rand(0, W), rand(0, H), "#cfd8ff", 4, 3, 1.6);
      if (often(0.35)) V.push({ kind: "comet", x: rand(0, W), y: rand(0, H * 0.4), c: "#bcd0ff", r: 3, vx: 520, vy: 230, g: 0, life: 0.9, max: 0.9 });
    } else if (fx === "bubbles") {
      if (often(5)) puff("ember", rand(0, W), H + 10, "#bfe9ff", 3, 6, 5, -6, 50);
    } else if (fx === "confetti") {
      if (often(10)) puff("chunk", rand(0, W), -10, ["#ff4d6d", "#ffd23f", "#4dc3ff", "#7be36a", "#d58cff"][Math.floor(Math.random() * 5)], 3, 12, 6, 70);
    } else if (fx === "leaves") {
      if (often(6)) puff("chunk", rand(0, W), -10, ["#7bc65a", "#d9a441", "#b5522d"][Math.floor(Math.random() * 3)], 3, 20, 7, 28);
    } else if (fx === "sparkle") {
      if (often(9)) puff("star", rand(0, W), rand(0, H), ["#ffffff", "#ffd1ec", "#d1f0ff", "#fff2a8"][Math.floor(Math.random() * 4)], 4, 3, 1.4);
    } else if (fx === "wisps") {
      if (often(3)) puff("ember", rand(0, W), rand(H * 0.4, H), "#cfd6ff", 4, 12, 4, -10, 12);
    } else if (often(3)) puff("ember", rand(0, W), rand(0, H), "#b8862e", 1, 10, 3.5, -3, 4);
  }
  for (const p of V) {
    p.life -= vdt;
    p.x += p.vx * vdt;
    p.y += p.vy * vdt;
    p.vy += p.g * vdt;
    if (p.kind !== "comet") {
      const slow = Math.pow(0.15, vdt);
      p.vx *= slow;
      if (p.kind === "spark") p.vy *= slow;
    }
  }
  V = V.filter((p) => p.life > 0);
  for (const m of marks) m.life -= vdt;
  marks = marks.filter((m) => m.life > 0).slice(-40);
}
// scorch marks and moving patches of light on the floor
export function vfxFloor() {
  for (const m of marks)
    shadow(m.x, m.y, m.r, m.r * 0.6, Math.min(1.2, m.life / 3));
  cx.save();
  cx.globalCompositeOperation = "lighter";
  const tint = MAPS[shared.mapKey].tint || (shared.mapKey === "space" ? "#4b3fb0" : shared.mapKey === "volcano" ? "#a82a0a" : "#6e5a30");
  for (let i = 0; i < 4; i++)
    glow(
      W * (0.15 + i * 0.25) + Math.sin(shared.G.t * 0.17 + i * 2) * 120,
      H * 0.5 + Math.cos(shared.G.t * 0.13 + i * 3) * 190,
      190,
      tint,
      0.17 * SHINE,
    );
  cx.restore();
}
// darken the room, then let every glowing thing light it back up
export function vfxLight() {
  const room = MAPS[shared.mapKey].room || ROOM[shared.mapKey] || ROOM.other,
    shade = room.map((v: number) => Math.round(255 - (255 - v) * DARKNESS));
  lc.globalCompositeOperation = "source-over";
  lc.globalAlpha = 1;
  lc.fillStyle = "rgb(" + shade.join(",") + ")";
  lc.fillRect(0, 0, lamp.width, lamp.height);
  lc.globalCompositeOperation = "lighter";
  const lights: any[] = [];
  const add = (x: number, y: number, r: number, color: string, power: number, bloom = 0.22) =>
    lights.push([x, y, r, color, power, bloom]);
  add(W * 0.36, H * 0.22, 430, "#ffe6b8", 0.5, 0);
  add(922, 110, 120, "#ffd98a", 0.8, 0.12);
  for (const t of shared.G.tw) {
    const strong = t.lvl >= 4 || t.fused;
    add(t.x, t.y, 66 + t.lvl * 11 + (t.fused ? 35 : 0), "#fff0d0", 0.6, 0);
    if (strong)
      add(
        t.x,
        t.y,
        110 + Math.sin(shared.G.t * 3 + t.id) * 10,
        auraColor(t),
        0.75,
        0.16,
      );
    if (t.flash > 0)
      add(
        t.x + Math.cos(t.ang) * 22,
        t.y + Math.sin(t.ang) * 22,
        90,
        "#ffc35a",
        0.9,
        0.35,
      );
  }
  for (const p of shared.G.pr)
    add(
      p.x,
      p.y,
      p.kind === "fire" ? 110 : 55,
      p.slow
        ? "#8fd6ff"
        : p.kind === "annihilator"
          ? "#8dff2f"
          : p.kind === "laser"
            ? "#ff4fd8"
            : "#ffae45",
      0.75,
      0.14,
    );
  for (const e of shared.G.en) {
    const r = ET[e.type].r;
    add(e.x, e.y, r * 3, "#ffffff", 0.22, 0);
    if (e.burnT > 0) add(e.x, e.y, 85, "#ff7a1f", 0.8, 0.18);
    if (e.toxT > 0) add(e.x, e.y, 70, "#8dff2f", 0.6, 0.15);
    if (ET[e.type].boss || e.type === "boss" || e.type === "king")
      add(e.x, e.y, r * 5 + Math.sin(shared.G.t * 4) * 12, ET[e.type].col, 1, 0.3);
  }
  for (const l of shared.G.lava) add(l.x, l.y, l.r * 3.4, "#ff6a1f", 0.85, 0.18);
  for (const w of shared.G.waste) add(w.x, w.y, w.r * 3, "#7dff2f", 0.7, 0.14);
  for (const f of shared.G.fx) {
    const a = Math.max(0, f.life / f.max!);
    if (f.k === "flash") add(f.x, f.y, f.r * 3.2, f.c, a, 0.4 * a);
    else if (f.k === "ring")
      add(f.x, f.y, f.r * 2.2, "rgb(" + f.c + ")", a, 0.25 * a);
    else if (f.k === "zap") {
      add(f.x2, f.y2, 100, f.c || "#fff2a8", a, 0.35 * a);
      add(
        (f.x1 + f.x2) / 2,
        (f.y1 + f.y2) / 2,
        80,
        f.c || "#fff2a8",
        a,
        0.15 * a,
      );
    } else if (f.k === "beam" || f.k === "ray") {
      const color =
          f.k === "ray"
            ? f.color || "#ff2b4e"
            : f.toxic
              ? "#8dff2f"
              : "#c46bff",
        steps = Math.min(
          14,
          Math.ceil(Math.hypot(f.x2 - f.x1, f.y2 - f.y1) / 55),
        );
      for (let i = 0; i <= steps; i++)
        add(
          f.x1 + ((f.x2 - f.x1) * i) / steps,
          f.y1 + ((f.y2 - f.y1) * i) / steps,
          75,
          color,
          0.55,
          0.1,
        );
    }
  }
  for (const [x, y, r, color, power] of lights) {
    lc.globalAlpha = Math.max(0, Math.min(1, power));
    lc.drawImage(blob(color), (x - r) / 4, (y - r) / 4, r / 2, r / 2);
  }
  cx.save();
  cx.globalCompositeOperation = "multiply";
  cx.drawImage(lamp, 0, 0, W, H);
  cx.globalCompositeOperation = "lighter";
  for (const [x, y, r, color, , bloom] of lights)
    if (bloom > 0.01) glow(x, y, r * 0.55, color, bloom * SHINE);
  cx.restore();
}
export function vfxParticles() {
  cx.save();
  for (const p of V) {
    const a = Math.max(0, Math.min(1, p.life / p.max));
    cx.globalCompositeOperation =
      p.kind === "smoke" || p.kind === "chunk" ? "source-over" : "lighter";
    cx.globalAlpha = 1;
    if (p.kind === "smoke") glow(p.x, p.y, p.r * (2 - a), p.c, a * 0.4);
    else if (p.kind === "chunk") {
      cx.globalAlpha = Math.min(1, a * 2);
      cx.fillStyle = p.c;
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.rot + p.life * 12);
      rr(cx, -p.r, -p.r * 0.7, p.r * 2, p.r * 1.4, p.r * 0.5);
      cx.fill();
      cx.fillStyle = "rgba(255,255,255,.55)";
      cx.fillRect(-p.r * 0.5, -p.r * 0.45, p.r * 0.7, p.r * 0.35);
      cx.restore();
    } else if (p.kind === "spark" || p.kind === "comet") {
      const long = p.kind === "comet" ? 0.16 : 0.045;
      cx.globalAlpha = a;
      cx.strokeStyle = p.c;
      cx.lineCap = "round";
      cx.lineWidth = p.r * 1.5;
      cx.beginPath();
      cx.moveTo(p.x, p.y);
      cx.lineTo(p.x - p.vx * long, p.y - p.vy * long);
      cx.stroke();
      glow(p.x, p.y, p.r * 4, p.c, a * 0.5 * SHINE);
    } else if (p.kind === "star") {
      const swell = Math.sin(Math.PI * a);
      glow(p.x, p.y, p.r * 2.6, p.c, swell * 0.6);
      cx.globalAlpha = swell;
      sparkle(p.x, p.y, p.r * swell, "#ffffff");
    } else if (p.kind === "ember") {
      const swell = Math.min(1, Math.sin(Math.PI * a) * 1.4);
      const x = p.x + Math.sin(p.life * 3 + p.rot) * 5;
      glow(x, p.y, p.r * 4, p.c, swell * 0.7);
      glow(x, p.y, p.r, "#ffffff", swell * 0.8);
    } else if (p.kind === "wave") {
      const size = p.r * (1 - a * a);
      cx.globalAlpha = a;
      cx.strokeStyle = p.c;
      cx.lineWidth = 2 + a * 7;
      cx.beginPath();
      cx.ellipse(p.x, p.y, size, size * 0.72, 0, 0, 7);
      cx.stroke();
      cx.strokeStyle = "#ffffff";
      cx.lineWidth = 1 + a * 2;
      cx.stroke();
    }
  }
  cx.restore();
}
// whole screen flashes: white when a monster pops, red when cookies are stolen
export function vfxScreen() {
  cx.save();
  if (whiteOut > 0) {
    cx.globalCompositeOperation = "lighter";
    cx.fillStyle = "rgba(255,235,200," + whiteOut * 0.3 + ")";
    cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = "source-over";
  }
  const low = shared.G.lives > 0 && shared.G.lives <= 10 ? 0.22 + Math.sin(shared.G.t * 5) * 0.1 : 0,
    red = Math.max(hurt * 0.65, low);
  if (red > 0) {
    const g = cx.createRadialGradient(
      W / 2,
      H / 2,
      H * 0.35,
      W / 2,
      H / 2,
      W * 0.6,
    );
    g.addColorStop(0, "rgba(220,20,30,0)");
    g.addColorStop(1, "rgba(220,20,30," + red + ")");
    cx.fillStyle = g;
    cx.fillRect(0, 0, W, H);
  }
  cx.restore();
}
