import type { Enemy } from "../types";
import {
  ET,
  cx,
  drawTower,
  glow,
  shape,
  shared,
} from "../game";

export function drawGummy(e: Enemy) {
  const T = ET[e.type],
    r = T.r,
    b = Math.sin(shared.G.t * 9 + e.id) * 0.09;
  cx.save();
  cx.translate(e.x, e.y);
  if (e.big) cx.scale(e.big, e.big);
  cx.fillStyle = "rgba(0,0,0,.18)";
  cx.beginPath();
  cx.ellipse(0, r * 0.85, r, r * 0.32, 0, 0, 7);
  cx.fill();
  cx.scale(1 + b, 1 - b);
  if (e.type === "bear") {
    cx.fillStyle = T.col;
    for (const s of [-1, 1]) {
      cx.beginPath();
      cx.arc(s * r * 0.65, -r * 0.75, r * 0.38, 0, 7);
      cx.fill();
    }
  }
  cx.fillStyle = e.flash > 0 ? "#fff" : T.col;
  cx.beginPath();
  cx.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
  cx.fill();
  cx.fillStyle = "rgba(0,0,0,.14)";
  cx.beginPath();
  cx.ellipse(0, r * 0.3, r * 0.85, r * 0.5, 0, 0, Math.PI);
  cx.fill();
  // light from above, shade underneath, and a darker edge
  const shine = cx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.1, 0, 0, r * 1.05);
  shine.addColorStop(0, "rgba(255,255,255,.4)");
  shine.addColorStop(0.45, "rgba(255,255,255,0)");
  shine.addColorStop(1, "rgba(40,0,20,.38)");
  cx.fillStyle = shine;
  cx.beginPath();
  cx.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
  cx.fill();
  cx.strokeStyle = "rgba(40,10,20,.45)";
  cx.lineWidth = 1.5;
  cx.stroke();
  if (T.armor && !e.fried && !e.stripped) {
    cx.strokeStyle = "rgba(255,255,255,.9)";
    cx.lineWidth = 2.5;
    cx.beginPath();
    cx.ellipse(0, 0, r - 2, r * 0.92 - 2, 0, 0, 7);
    cx.stroke();
  }
  if (e.fried) {
    // golden crispy coating
    cx.fillStyle = "rgba(190,120,20,.55)";
    cx.beginPath();
    cx.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
    cx.fill();
  }
  cx.fillStyle = "rgba(255,255,255,.55)";
  cx.beginPath();
  cx.ellipse(-r * 0.4, -r * 0.45, r * 0.28, r * 0.16, -0.6, 0, 7);
  cx.fill();
  const ex = e.dx * r * 0.12;
  for (const s of [-1, 1]) {
    cx.fillStyle = "#fff";
    cx.beginPath();
    cx.arc(s * r * 0.34 + ex, -r * 0.12, r * 0.25, 0, 7);
    cx.fill();
    cx.fillStyle = "#231a16";
    cx.beginPath();
    cx.arc(
      s * r * 0.34 + ex + e.dx * r * 0.08,
      -r * 0.1,
      r * 0.12,
      0,
      7,
    );
    cx.fill();
  }
  cx.strokeStyle = "#231a16";
  cx.lineWidth = Math.max(1.2, r * 0.1);
  cx.beginPath();
  cx.arc(ex, r * 0.22, r * 0.2, 0.2, Math.PI - 0.2);
  cx.stroke();
  const dot = (color: string, x: number, y: number, size: number) => {
    cx.fillStyle = color;
    cx.beginPath();
    cx.arc(x, y, size, 0, 7);
    cx.fill();
  };
  if (e.type === "sour") {
    // sugar crystals, plus a green + while it heals
    for (let i = 0; i < 9; i++)
      dot(
        "#fff",
        Math.cos(i * 2.4) * r * 0.8,
        Math.sin(i * 2.4) * r * 0.7,
        1.7,
      );
    if (e.hp < e.max && !(e.burnT > 0)) {
      const up = (shared.G.t * 18 + e.id * 5) % 12;
      cx.fillStyle = "#1f9d3a";
      cx.fillRect(r - 2, -r - up, 9, 3);
      cx.fillRect(r + 1, -r - up - 3, 3, 9);
    }
  }
  if (e.type === "zoom") {
    cx.fillStyle = "rgba(255,225,53,.7)";
    for (const y of [-4, 2]) cx.fillRect(-e.dx * r * 2.4 - 5, y, 10, 2);
  }
  if (e.type === "rainbow")
    ["#e2453c", "#f39a2b", "#ffe135", "#46b35a", "#4f9be6"].forEach(
      (c, i) => dot(c, (i - 2) * r * 0.36, r * 0.65 - (i % 2) * 2, 2.8),
    );
  // monster gummy decorations
  const spikes = (color: string, count: number, long: number, turn = 0) => {
    cx.fillStyle = color;
    for (let i = 0; i < count; i++) {
      const a = turn + (i * 6.283) / count;
      cx.beginPath();
      cx.moveTo(Math.cos(a - 0.2) * r, Math.sin(a - 0.2) * r);
      cx.lineTo(Math.cos(a) * (r + long), Math.sin(a) * (r + long));
      cx.lineTo(Math.cos(a + 0.2) * r, Math.sin(a + 0.2) * r);
      cx.fill();
    }
  };
  if (e.type === "iron") {
    cx.fillStyle = "#4a515c";
    cx.fillRect(-r, -r * 0.75, r * 2, 6);
    for (const x of [-0.65, 0, 0.65]) dot("#e6ebf2", x * r, -r * 0.6, 2);
    spikes("#4a515c", 4, 6, 0.785);
  }
  if (e.type === "flash") {
    cx.fillStyle = "#fff23d";
    cx.beginPath();
    [[2, -r - 13], [-6, -r - 1], [0, -r - 1], [-3, -r + 8], [8, -r - 6], [2, -r - 6]].forEach(([x, y]) => cx.lineTo(x, y));
    cx.fill();
    cx.fillStyle = "rgba(53,224,255,.6)";
    for (const y of [-5, 1, 7]) cx.fillRect(-e.dx * r * 2.6 - 6, y, 13, 2);
  }
  if (e.type === "mama") {
    dot("#ff8fb8", -r * 0.5, r * 0.55, 6);
    dot("#ff8fb8", r * 0.5, r * 0.55, 6);
    dot("#ff4d8d", 0, -r - 2, 5);
    dot("#ff4d8d", -9, -r - 4, 6);
    dot("#ff4d8d", 9, -r - 4, 6);
  }
  if (e.type === "diamond") {
    spikes("#e8fdff", 8, 8, shared.G.t);
    dot("#fff", r * 0.45, r * 0.4, 2 + Math.abs(Math.sin(shared.G.t * 5 + e.id)) * 3);
  }
  if (e.type === "king") {
    spikes("#ff3b6b", 12, 10, -shared.G.t * 0.8);
    cx.fillStyle = "#ffd740";
    cx.beginPath();
    [[-20, -r * 0.75], [-22, -r - 20], [-10, -r - 6], [0, -r - 24], [10, -r - 6], [22, -r - 20], [20, -r * 0.75]].forEach(([x, y]) => cx.lineTo(x, y));
    cx.fill();
    for (const x of [-12, 0, 12]) dot("#ff3b6b", x, -r - 3, 3);
  }
  if (e.type === "boss") {
    cx.fillStyle = "#f6c744";
    cx.beginPath();
    cx.moveTo(-14, -r * 0.8);
    cx.lineTo(-14, -r - 12);
    cx.lineTo(-6, -r - 4);
    cx.lineTo(0, -r - 16);
    cx.lineTo(6, -r - 4);
    cx.lineTo(14, -r - 12);
    cx.lineTo(14, -r * 0.8);
    cx.fill();
    cx.strokeStyle = "#231a16";
    cx.lineWidth = 3;
    cx.beginPath();
    cx.moveTo(-r * 0.55, -r * 0.42);
    cx.lineTo(-r * 0.15, -r * 0.3);
    cx.moveTo(r * 0.55, -r * 0.42);
    cx.lineTo(r * 0.15, -r * 0.3);
    cx.stroke();
  }
  if (e.type === "queen") {
    // pink tiara and baby slime bubbles
    cx.fillStyle = "#ff77c8";
    cx.beginPath();
    [
      [-16, -r * 0.8],
      [-18, -r - 13],
      [-8, -r - 4],
      [0, -r - 19],
      [8, -r - 4],
      [18, -r - 13],
      [16, -r * 0.8],
    ].forEach(([x, y]) => cx.lineTo(x, y));
    cx.fill();
    dot("#fff", 0, -r - 8, 3);
    for (let i = 0; i < 3; i++)
      dot(
        "rgba(220,255,190,.8)",
        (i - 1) * r * 0.55,
        r * 0.62,
        4 + Math.sin(shared.G.t * 4 + i * 2) * 1.5,
      );
  }
  if (e.type === "bandit") {
    // a robber's mask, and the gadget it stole in its arms
    cx.fillStyle = "#231a16";
    cx.fillRect(-r * 0.9, -r * 0.4, r * 1.8, r * 0.5);
    dot("#fff", -r * 0.34, -r * 0.15, r * 0.14);
    dot("#fff", r * 0.34, -r * 0.15, r * 0.14);
    const loot = e.lootId && shared.G.tw.find((o) => o.id === e.lootId);
    if (loot) {
      cx.save();
      cx.scale(0.55, 0.55);
      drawTower(cx, loot.type, loot.lvl, 0, 0, -(r + 24) / 0.55, false);
      cx.restore();
    }
  }
  if (e.type === "thief") {
    // a beanie, a mask, and a swag bag that gets fatter the more it steals
    cx.fillStyle = "#231a16";
    cx.fillRect(-r * 0.9, -r * 0.4, r * 1.8, r * 0.5);
    dot("#fff", -r * 0.34, -r * 0.15, r * 0.14);
    dot("#fff", r * 0.34, -r * 0.15, r * 0.14);
    cx.beginPath();
    cx.arc(0, -r * 0.55, r * 0.82, Math.PI, 0);
    cx.fill();
    dot("#e23b3b", 0, -r * 1.4, r * 0.22);
    const bag = r * (0.6 + Math.min(0.7, (e.sack || 0) / 800)),
      bx = -r * 1.15,
      by = -r * 0.1;
    cx.fillStyle = "#c9a46a";
    cx.strokeStyle = "#5a4020";
    cx.lineWidth = 2;
    cx.beginPath();
    cx.arc(bx, by, bag, 0, 7);
    cx.fill();
    cx.stroke();
    cx.beginPath();
    cx.moveTo(bx - bag * 0.4, by - bag * 0.9);
    cx.lineTo(bx - bag * 0.55, by - bag * 1.45);
    cx.lineTo(bx + bag * 0.55, by - bag * 1.45);
    cx.lineTo(bx + bag * 0.4, by - bag * 0.9);
    cx.closePath();
    cx.fill();
    cx.stroke();
    cx.fillStyle = "#1f6b2f";
    cx.font = "bold " + Math.round(bag * 1.3) + "px sans-serif";
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.fillText("$", bx, by);
    cx.textBaseline = "alphabetic";
  }
  if (e.type === "wizard") {
    // pointy starry hat and a white beard
    cx.fillStyle = "#231a5e";
    cx.beginPath();
    [
      [-r, -r * 0.65],
      [4, -r - 30],
      [r, -r * 0.65],
    ].forEach(([x, y]) => cx.lineTo(x, y));
    cx.fill();
    dot("#ffe135", -4, -r - 5, 3);
    dot("#ffe135", 6, -r - 15, 2);
    cx.fillStyle = "#f4f4ff";
    cx.beginPath();
    [
      [-r * 0.6, r * 0.45],
      [0, r + 14],
      [r * 0.6, r * 0.45],
    ].forEach(([x, y]) => cx.lineTo(x, y));
    cx.fill();
    for (let i = 0; i < 3; i++)
      dot(
        "#c9a8ff",
        Math.cos(shared.G.t * 3 + i * 2.1) * (r + 9),
        Math.sin(shared.G.t * 3 + i * 2.1) * (r + 9),
        3,
      );
  }
  if (e.type === "dragon") {
    // flapping wings and horns
    const flap = Math.sin(shared.G.t * 8) * 8;
    cx.fillStyle = "#8f2a0e";
    for (const s of [-1, 1]) {
      cx.beginPath();
      [
        [s * r * 0.8, 0],
        [s * (r + 24), -20 - flap],
        [s * (r + 17), -2],
        [s * (r + 22), 10 - flap / 2],
      ].forEach(([x, y]) => cx.lineTo(x, y));
      cx.fill();
      cx.fillStyle = "#ffe9b0";
      cx.beginPath();
      [
        [s * r * 0.25, -r * 0.85],
        [s * r * 0.75, -r - 16],
        [s * r * 0.65, -r * 0.6],
      ].forEach(([x, y]) => cx.lineTo(x, y));
      cx.fill();
      cx.fillStyle = "#8f2a0e";
    }
  }
  if (e.type === "phantom") {
    // a see-through ghost with a wavy tail
    for (let i = 1; i <= 3; i++) {
      cx.globalAlpha = 0.35 / i;
      dot("#cfd4ff", -e.dx * i * r * 0.55, r * 0.35 + Math.sin(shared.G.t * 8 + i) * 3, r * (1 - i * 0.18));
    }
    cx.globalAlpha = 1;
    dot("#ff3b6b", -r * 0.34 + e.dx * r * 0.2, -r * 0.1, 2.4);
    dot("#ff3b6b", r * 0.34 + e.dx * r * 0.2, -r * 0.1, 2.4);
  }
  if (e.type === "glitch") {
    // broken pixels in two colours, jumping about
    const jolt = Math.floor(shared.G.t * 14 + e.id);
    for (let i = 0; i < 7; i++) {
      const px = (((jolt * 37 + i * 53) % 100) / 100 - 0.5) * r * 3.4,
        py = (((jolt * 71 + i * 29) % 100) / 100 - 0.5) * r * 2.6;
      cx.fillStyle = i % 2 ? "#ff2bd6" : "#19e6ff";
      cx.fillRect(px, py, 4, 4);
    }
    cx.fillStyle = "rgba(255,43,214,.5)";
    cx.fillRect(-r, -r * 0.2 + Math.sin(shared.G.t * 30) * 4, r * 2, 3);
  }
  if (e.type === "titan") {
    spikes("#2c3040", 10, 14, shared.G.t * 0.3);
    cx.fillStyle = "#2c3040";
    cx.fillRect(-r, -r * 0.55, r * 2, 9);
    cx.fillRect(-r * 0.8, r * 0.3, r * 1.6, 7);
    for (const x of [-0.75, -0.35, 0.35, 0.75]) dot("#cfd6e6", x * r, -r * 0.5, 2.6);
    for (const sd of [-1, 1]) {
      dot("#ff2b2b", sd * r * 0.34, -r * 0.1, 5);
      dot("#ffffff", sd * r * 0.34, -r * 0.1, 1.8);
    }
  }
  if (e.type === "hydra") {
    // two extra heads that wobble
    for (const sd of [-1, 1]) {
      const hx = sd * r * 0.95,
        hy = -r * 0.85 + Math.sin(shared.G.t * 4 + sd) * 3;
      dot(T.col, hx, hy, r * 0.45);
      dot("#fff", hx - 4, hy - 1, 3.4);
      dot("#fff", hx + 4, hy - 1, 3.4);
      dot("#231a16", hx - 4, hy - 1, 1.5);
      dot("#231a16", hx + 4, hy - 1, 1.5);
    }
  }
  if (e.type === "omega") {
    // a rainbow crown, five eyes and dark orbs circling it
  if (e.rage) glow(0, 0, r * 2.4, "#ff2b2b", 0.85);
    const hues = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff", "#ff5fd0"];
    hues.forEach((c, i) => {
      const an = -Math.PI / 2 + (i - 3) * 0.3;
      shape(c, [Math.cos(an - 0.12) * r, Math.sin(an - 0.12) * r], [Math.cos(an) * (r + 20 + Math.sin(shared.G.t * 5 + i) * 5), Math.sin(an) * (r + 20 + Math.sin(shared.G.t * 5 + i) * 5)], [Math.cos(an + 0.12) * r, Math.sin(an + 0.12) * r]);
    });
    for (const [ex, ey] of [[-0.62, -0.5], [0.62, -0.5], [0, -0.72], [-0.3, 0.45], [0.3, 0.45]]) {
      dot("#ffffff", ex * r, ey * r, 6);
      dot("#ff2b6a", ex * r + e.dx * 1.5, ey * r, 3.2);
    }
    for (let i = 0; i < 4; i++) {
      const an = shared.G.t * 2 + (i * 6.283) / 4;
      dot("#1a0838", Math.cos(an) * (r + 20), Math.sin(an) * (r * 0.6 + 14), 7);
      dot(hues[i], Math.cos(an) * (r + 20), Math.sin(an) * (r * 0.6 + 14), 3);
    }
  }
  if (e.shieldT > 0) {
    cx.fillStyle = "rgba(140,220,255,.3)";
    cx.strokeStyle = "#dff6ff";
    cx.lineWidth = 3;
    cx.beginPath();
    cx.arc(0, 0, r + 11, 0, 7);
    cx.fill();
    cx.stroke();
  }
  if (e.toxT > 0) {
    cx.fillStyle = "rgba(100,230,30,.5)";
    cx.beginPath();
    cx.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
    cx.fill();
    cx.fillStyle = "#d4ff6a";
    cx.fillRect(r * 0.4, -r - 4 - ((shared.G.t * 20 + e.id) % 8), 4, 4);
  }
  if (e.burnT > 0) {
    cx.fillStyle = "rgba(255,100,20,.5)";
    cx.beginPath();
    cx.arc(0, -r * 0.7, r * (0.35 + Math.random() * 0.25), 0, 7);
    cx.fill();
  }
  if (e.stunT > 0) {
    cx.fillStyle = "rgba(190,235,255,.6)";
    cx.strokeStyle = "#fff";
    cx.lineWidth = 2;
    cx.fillRect(-r, -r, r * 2, r * 2);
    cx.strokeRect(-r, -r, r * 2, r * 2);
  }
  if (e.sickT > 0) {
    cx.fillStyle = "rgba(125,220,31,.5)";
    cx.beginPath();
    cx.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
    cx.fill();
  }
  if (e.dizzyT > 0) {
    cx.font = Math.round(r * 0.9) + "px sans-serif";
    cx.textAlign = "center";
    cx.fillText("💫", Math.cos(shared.G.t * 6) * r * 0.6, -r * 1.1 + Math.sin(shared.G.t * 6) * 3);
  }
  if (e.meltT > 0) {
    cx.fillStyle = "rgba(194,43,255,.5)";
    cx.beginPath();
    cx.ellipse(0, r * 0.85, r * 1.6, r * 0.5, 0, 0, 7);
    cx.fill();
    cx.beginPath();
    cx.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
    cx.fill();
  }
  if (e.slowT > 0) {
    cx.fillStyle = "rgba(170,225,255,.45)";
    cx.beginPath();
    cx.ellipse(0, 0, r, r * 0.92, 0, 0, 7);
    cx.fill();
  }
  cx.restore();
  if (e.hp < e.max && e.max >= 4) {
    const w = r * 2;
    cx.fillStyle = "rgba(0,0,0,.35)";
    cx.fillRect(e.x - w / 2, e.y - r - 6 - 4 * shared.TS, w, 4 * shared.TS);
    cx.fillStyle = "#5bd16d";
    cx.fillRect(
      e.x - w / 2,
      e.y - r - 6 - 4 * shared.TS,
      w * Math.max(0, e.hp / e.max),
      4 * shared.TS,
    );
  }
}
