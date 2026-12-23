import {
  COARSE,
  CORN_LIFE,
  ET,
  H,
  PLAYER,
  S,
  TT,
  W,
  baseOf,
  bg,
  canFuseAny,
  cheaper,
  comboOk,
  combosOf,
  cv,
  cx,
  drawAntarctica,
  drawAura,
  drawDetail,
  drawDragon,
  drawFlood,
  drawGround,
  drawGummy,
  drawHoses,
  drawJar,
  drawMilk,
  drawOdyssey,
  drawOrbs,
  drawParts,
  drawPets,
  drawPlate,
  drawPuddles,
  drawSky,
  drawSlots,
  drawSnowman,
  drawSparks,
  drawStand,
  drawTower,
  drawTractors,
  drawTrails,
  drawWheat,
  fusePrice,
  glow,
  makeWave,
  rr,
  shared,
  sparkle,
  st,
  synergiesOf,
  valid,
  vfxFloor,
  vfxLight,
  vfxParticles,
  vfxScreen,
  vfxUpdate,
  posAt,
} from "../game";

// which bosses are in a wave (remembered, so it is only worked out once)
let warnWave = 0,
  warnNames = "";
function bossesIn(n: number) {
  if (n !== warnWave) {
    warnWave = n;
    warnNames = [...new Set(makeWave(n).map((q) => ET[q.type].boss).filter(Boolean))].join(" + ");
  }
  return warnNames;
}
function words(text: string, y: number, size: number, color: string) {
  cx.font = size + 'px "Lilita One", sans-serif';
  cx.textAlign = "center";
  cx.lineWidth = 5;
  cx.lineJoin = "round";
  cx.strokeStyle = "#2b211b";
  cx.strokeText(text, W / 2, y);
  cx.fillStyle = color;
  cx.fillText(text, W / 2, y);
}
function drawBossAlerts() {
  if (shared.G.over) return;
  const coming = !shared.G.running && bossesIn(shared.G.wave + 1);
  if (coming) {
    const beat = 0.5 + Math.sin(performance.now() / 160) * 0.5;
    cx.fillStyle = "rgba(190,20,30," + (0.65 + beat * 0.3) + ")";
    rr(cx, W / 2 - 250, 12, 500, 76, 16);
    cx.fill();
    words("🚨 BOSS NEXT WAVE! 🚨", 48, 32, "#ffe45c");
    words(coming, 76, 20, "#ffffff");
  }
  const bosses = shared.G.en.filter((e) => !e.dead && ET[e.type].boss).sort((a, b) => b.d - a.d);
  if (!bosses.length) return;
  const e = bosses[0],
    wide = 440,
    left = W / 2 - wide / 2,
    full = Math.max(0, Math.min(1, e.hp / e.max));
  cx.fillStyle = "rgba(25,12,18,.85)";
  rr(cx, left - 8, 8, wide + 16, 60, 14);
  cx.fill();
  words(ET[e.type].boss + (bosses.length > 1 ? "  (+" + (bosses.length - 1) + " more)" : ""), 33, 21, "#ffffff");
  cx.fillStyle = "#4a2a30";
  rr(cx, left, 42, wide, 18, 9);
  cx.fill();
  if (full > 0) {
    cx.fillStyle = e.shieldT > 0 ? "#8cdcff" : full > 0.5 ? "#5bd16d" : full > 0.25 ? "#ffb02e" : "#ff3b3b";
    rr(cx, left, 42, Math.max(8, wide * full), 18, 9);
    cx.fill();
  }
}
export function render() {
  cx.setTransform(S, 0, 0, S, 0, 0);
  shared.TS = COARSE()
    ? Math.max(1, Math.min(2.4, (11 * (W / (cv.clientWidth || W))) / 15))
    : 1;
  if (shared.G.shake > 0)
    cx.translate(
      (Math.random() - 0.5) * 8 * shared.G.shake,
      (Math.random() - 0.5) * 8 * shared.G.shake,
    );
  vfxUpdate();
  cx.drawImage(bg, 0, 0, W, H);
  drawGround();
  vfxFloor();
  drawWheat();
  drawPuddles();
  drawOrbs();
  drawAntarctica();
  for (const w of shared.G.waste) {
    cx.globalAlpha = Math.min(0.75, w.life);
    for (const [color, size] of [["#2f6b14", 1], ["#6fd321", 0.7]] as [string, number][]) {
      cx.fillStyle = color;
      cx.beginPath();
      cx.ellipse(w.x, w.y, w.r * size, w.r * size * 0.65, 0, 0, 7);
      cx.fill();
    }
    cx.fillStyle = "#d4ff6a";
    for (let i = 0; i < 3; i++) {
      cx.beginPath();
      cx.arc(w.x + (i - 1) * w.r * 0.4, w.y + Math.sin(shared.G.t * 5 + i * 2 + w.x) * 6, 3, 0, 7);
      cx.fill();
    }
    cx.globalAlpha = 1;
  }
  // Bread Volcano: red glow while it winds up, then flying, bouncing and rolling bread
  for (const t of shared.G.tw) {
    if (t.type !== "breadvolcano") continue;
    if (t.windup !== undefined) {
      const jiggle = Math.sin(shared.G.t * 60) * 3;
      cx.fillStyle = "rgba(255,50,20," + (0.35 + Math.sin(shared.G.t * 25) * 0.15) + ")";
      cx.beginPath();
      cx.arc(t.x + jiggle, t.y - 6, 30, 0, 7);
      cx.fill();
    }
    for (const b of t.bread || []) {
      let x = b.x1,
        y = b.y1,
        turn = -b.age * 9;
      if (b.k !== "roll") {
        const p = Math.min(1, b.age / 0.7);
        x = b.x0 + (b.x1 - b.x0) * p;
        y = b.y0 + (b.y1 - b.y0) * p - Math.sin(p * Math.PI) * (b.k === "loaf" ? 110 : 40);
        turn = b.age * 8;
      }
      cx.save();
      cx.translate(x, y);
      cx.rotate(turn);
      const size = b.k === "slice" ? 0.45 : 1;
      cx.scale(size, size);
      cx.fillStyle = "#a9631f";
      rr(cx, -22, -15, 44, 30, 13);
      cx.fill();
      cx.fillStyle = "#f0c374";
      rr(cx, -17, -10, 34, 21, 9);
      cx.fill();
      cx.strokeStyle = "#a9631f";
      cx.lineWidth = 3;
      for (const i of [-9, 0, 9]) {
        cx.beginPath();
        cx.moveTo(i - 3, -7);
        cx.lineTo(i + 3, 3);
        cx.stroke();
      }
      cx.restore();
    }
  }
  // Mega-Wave Robot: BEEP text while it winds up, then wavy energy rings
  for (const t of shared.G.tw) {
    if (t.type !== "megarobot") continue;
    if (t.windup !== undefined && t.windup > 0) {
      const count = Math.min(3, Math.floor((0.9 - t.windup) / 0.3) + 1);
      cx.font = "bold 15px sans-serif";
      cx.textAlign = "center";
      cx.lineWidth = 3;
      cx.strokeStyle = "#1d1b20";
      cx.fillStyle = "#4de1ff";
      const words = "BEEP ".repeat(count).trim();
      cx.strokeText(words, t.x, t.y - 46);
      cx.fillText(words, t.x, t.y - 46);
    }
    const range = st(t).range;
    cx.strokeStyle = "#b8f3ff";
    cx.lineWidth = 2.5;
    for (const w of t.echoes || []) {
      cx.globalAlpha = Math.max(0.2, 1 - w.r / 55);
      cx.beginPath();
      cx.arc(w.x, w.y, w.r, 0, 7);
      cx.stroke();
    }
    cx.globalAlpha = 1;
    for (const r of t.rings || []) {
      if (r <= 0) continue;
      cx.globalAlpha = Math.max(0.2, 1 - r / range);
      cx.lineWidth = 7;
      cx.strokeStyle = "#4de1ff";
      cx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const a = (i / 90) * 6.283,
          wavy = r + Math.sin(a * 15 + shared.G.t * 20) * 4;
        cx[i ? "lineTo" : "moveTo"](t.x + Math.cos(a) * wavy, t.y + Math.sin(a) * wavy);
      }
      cx.stroke();
      cx.globalAlpha = 1;
    }
  }
  // Mega Snow Globes: glass domes with snow (they jiggle before the smash) and flying ice shards
  for (const t of shared.G.tw) {
    if (t.type !== "snowglobe") continue;
    const r = st(t).width!;
    for (const g of t.globes || []) {
      const x = g.x + (g.left < 0.6 ? Math.sin(shared.G.t * 55) * 6 : 0),
        y = g.y;
      cx.fillStyle = "#8a5a30";
      rr(cx, x - r * 0.7, y + r * 0.7, r * 1.4, r * 0.35, 6);
      cx.fill();
      cx.fillStyle = "rgba(190,235,255,.35)";
      cx.strokeStyle = "#ffffff";
      cx.lineWidth = 3;
      cx.beginPath();
      cx.arc(x, y, r, 0, 7);
      cx.fill();
      cx.stroke();
      cx.beginPath();
      cx.arc(x, y, r * 0.78, 3.5, 4.4);
      cx.stroke();
      cx.fillStyle = "#ffffff";
      for (let i = 0; i < 18; i++) {
        const a = i * 2.4,
          d = r * 0.85 * (((i * 7) % 18) / 18),
          fall = ((shared.G.t * 30 + i * 11) % 24) - 12;
        cx.beginPath();
        cx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8 + fall, 2.2, 0, 7);
        cx.fill();
      }
    }
    for (const c of t.icicles || []) {
      const p = Math.min(1, c.age / 0.3),
        x = c.x0 + (c.x1 - c.x0) * p,
        y = c.y0 + (c.y1 - c.y0) * p,
        a = Math.atan2(c.y1 - c.y0, c.x1 - c.x0);
      cx.fillStyle = "#dff6ff";
      cx.strokeStyle = "#4fb4e8";
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.moveTo(x + Math.cos(a) * 11, y + Math.sin(a) * 11);
      cx.lineTo(x - Math.sin(a) * 4, y + Math.cos(a) * 4);
      cx.lineTo(x - Math.cos(a) * 9, y - Math.sin(a) * 9);
      cx.lineTo(x + Math.sin(a) * 4, y - Math.cos(a) * 4);
      cx.closePath();
      cx.fill();
      cx.stroke();
    }
  }
  // Salt and Pepper Wizard tornadoes: a swirling stack of black and white rings
  for (const t of shared.G.tw) {
    if (!t.nados || !t.nados.length) continue;
    const wide = st(t).width!;
    cx.lineWidth = 4;
    for (const n of t.nados) {
      const [x, y] = posAt(Math.max(0, n.d));
      for (let i = 0; i < 6; i++) {
        const r = wide * (0.3 + i * 0.14),
          a = shared.G.t * 14 + i * 1.1;
        for (const [color, turn] of [["#ffffff", 0], ["#1d1b20", 3.14]] as const) {
          cx.strokeStyle = color;
          cx.beginPath();
          cx.ellipse(x + Math.sin(a) * 4, y + 12 - i * 9, r, r * 0.3, 0, a + turn, a + turn + 2.4);
          cx.stroke();
        }
      }
    }
  }
  const storm = shared.G.tw.find((t) => t.type === "megablender" && t.lvl >= 3 && t.path !== "chop");
  if (storm) {
    const metal = st(storm).metal;
    cx.lineWidth = 6;
    for (let i = 0; i < 14; i++) {
      const r = 60 + i * 62,
        a = shared.G.t * (3.2 - i * 0.18) + i * 1.7;
      cx.strokeStyle = metal && i % 2 ? "rgba(150,165,190,.5)" : "rgba(180,92,255,.35)";
      cx.beginPath();
      cx.arc(storm.x, storm.y, r, a, a + 2.2);
      cx.stroke();
      cx.beginPath();
      cx.arc(storm.x, storm.y, r, a + 3.14, a + 4.3);
      cx.stroke();
    }
  }
  for (const l of shared.G.lava) {
    cx.globalAlpha = Math.min(0.85, l.life);
    for (const [color, size] of [["#b3260f", 1], ["#ff6a1f", 0.72], ["#ffd23f", 0.3 + Math.sin(shared.G.t * 8 + l.x) * 0.08]] as [string, number][]) {
      cx.fillStyle = color;
      cx.beginPath();
      cx.ellipse(l.x, l.y, l.r * size, l.r * size * 0.65, 0, 0, 7);
      cx.fill();
    }
    cx.globalAlpha = 1;
  }
  const ring = (x: number, y: number, r: number, f: string, s: string) => {
    cx.beginPath();
    cx.arc(x, y, r, 0, 7);
    cx.fillStyle = f;
    cx.fill();
    cx.strokeStyle = s;
    cx.lineWidth = 2;
    cx.stroke();
  };
  if (shared.G.sel) {
    ring(
      shared.G.sel.x,
      shared.G.sel.y,
      st(shared.G.sel).range,
      "rgba(255,255,255,.18)",
      "rgba(255,255,255,.8)",
    );
  }
  for (const t of shared.G.tw) {
    if (shared.G.fusing && shared.G.sel && canFuseAny(shared.G.sel, t)) {
      cx.fillStyle = "rgba(120,255,160,.5)";
      cx.beginPath();
      cx.arc(t.x, t.y, 30, 0, 7);
      cx.fill();
    }
    if (t.lvl > 0) drawPlate(t);
    if (t.fused) drawAura(t);
    // Gadgets grow with every upgrade, and grow a lot when fused.
    const size = 1 + t.lvl * 0.1 + (t.fused ? 0.25 : 0);
    cx.save();
    cx.translate(t.x, t.y);
    cx.scale(size, size);
    drawStand(t);
    if (t.parts) drawOdyssey(t);
    else drawTower(
      cx,
      t.type,
      t.lvl,
      t.ang,
      0,
      0,
      baseOf(t.type) === "toaster" ? t.cd < 0.4 : t.flash > 0,
    );
    drawParts(t);
    drawDetail(t);
    cx.restore();
    if (t.temp! > 0) {
      // a free Pepper Shaker: a ring that shrinks as its time runs out
      cx.strokeStyle = "#b6ff3b";
      cx.lineWidth = 3;
      cx.beginPath();
      cx.arc(t.x, t.y, 24, -Math.PI / 2, -Math.PI / 2 + (6.283 * t.temp!) / CORN_LIFE);
      cx.stroke();
    }
    if (t.stolen) {
      cx.fillStyle = "rgba(40,25,60,.6)";
      cx.beginPath();
      cx.arc(t.x, t.y, 26, 0, 7);
      cx.fill();
      cx.font = "22px sans-serif";
      cx.textAlign = "center";
      cx.fillText("🎭", t.x, t.y + 8);
    }
    if (t.sm) drawSnowman(t);
    // combo links: a glowing line joins gadgets that are buddies
    if (comboOk(t))
      for (const { b, other } of combosOf(t).buddies) {
        if (other.id < t.id) continue;
        cx.save();
        cx.globalAlpha = shared.G.sel === t || shared.G.sel === other ? 0.9 : 0.35;
        cx.strokeStyle = "#ffd23f";
        cx.lineWidth = 3;
        cx.setLineDash([8, 6]);
        cx.lineDashOffset = -shared.G.t * 20;
        cx.beginPath();
        cx.moveTo(t.x, t.y);
        cx.lineTo(other.x, other.y);
        cx.stroke();
        cx.setLineDash([]);
        cx.globalAlpha = 1;
        cx.font = "18px sans-serif";
        cx.textAlign = "center";
        cx.fillText(b.icon, (t.x + other.x) / 2, (t.y + other.y) / 2 + 6);
        cx.restore();
      }
    if (shared.G.pc) {
      // co-op: a coloured dot shows whose gadget it is
      cx.fillStyle = PLAYER[t.owner || 0].c;
      cx.strokeStyle = "#fff";
      cx.lineWidth = 2;
      cx.beginPath();
      cx.arc(t.x + 16, t.y + 16, 6, 0, 7);
      cx.fill();
      cx.stroke();
    }
    if (t.fused) drawSparks(t);
  }
  if (shared.G.fusing && shared.G.sel)
    for (const t of shared.G.tw) {
      if (!canFuseAny(shared.G.sel, t)) continue;
      const price = fusePrice(shared.G.sel, t);
      cx.font = "800 16px Nunito, sans-serif";
      cx.textAlign = "center";
      cx.lineWidth = 4;
      cx.strokeStyle = "#fff";
      cx.strokeText("$" + price, t.x, t.y + 36);
      cx.fillStyle = shared.G.coins >= price ? "#18793a" : "#c9302c";
      cx.fillText("$" + price, t.x, t.y + 36);
    }
  for (const t of shared.G.tw)
    for (const { syn, other } of synergiesOf(t)) {
      if (t.id > other.id) continue;
      cx.save();
      cx.lineCap = "round";
      for (const [color, width, alpha] of [["#ffd23f", 9, 0.35], ["#ffffff", 2.5, 0.9]] as [string, number, number][]) {
        cx.globalAlpha = alpha;
        cx.strokeStyle = color;
        cx.lineWidth = width;
        cx.setLineDash([14, 10]);
        cx.lineDashOffset = -shared.G.t * 40;
        cx.beginPath();
        cx.moveTo(t.x, t.y);
        cx.lineTo(other.x, other.y);
        cx.stroke();
      }
      cx.restore();
      cx.globalAlpha = 1;
      const mx = (t.x + other.x) / 2,
        my = (t.y + other.y) / 2;
      glow(mx, my, 40, "#ffd23f", 0.6);
      sparkle(mx, my, 9 + Math.sin(shared.G.t * 6) * 3, "#ffffff");
      cx.font = "800 14px Nunito, sans-serif";
      cx.textAlign = "center";
      cx.lineWidth = 4;
      cx.strokeStyle = "#2b211b";
      cx.strokeText("⭐ " + syn.name, mx, my - 16);
      cx.fillStyle = "#ffe45c";
      cx.fillText("⭐ " + syn.name, mx, my - 16);
    }
  for (const e of [...shared.G.en].sort((a, b) => a.y - b.y)) drawGummy(e);
  drawTrails();
  for (const p of shared.G.pr) {
    if (p.k === "pel" && p.slow) {
      cx.fillStyle = "#bfe9ff";
      cx.fillRect(p.x - 5, p.y - 5, 10, 10);
    } else if (p.kind === "laser") {
      cx.strokeStyle = "#ff4fd8";
      cx.lineWidth = 5;
      cx.beginPath();
      cx.moveTo(p.x, p.y);
      cx.lineTo(p.x - Math.cos(p.ang) * 28, p.y - Math.sin(p.ang) * 28);
      cx.stroke();
    } else if (p.kind === "bomber") {
      cx.fillStyle = "#ff3b3b";
      cx.beginPath();
      cx.arc(p.x, p.y, 10, 0, 7);
      cx.fill();
      cx.fillStyle = "#3f9b3f";
      cx.fillRect(p.x - 2, p.y - 15, 4, 7);
    } else if (p.kind === "metal") {
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.ang + shared.G.t * 18);
      cx.fillStyle = "#6b7380";
      cx.fillRect(-9, -3, 18, 6);
      cx.fillStyle = "#e6ebf2";
      cx.fillRect(-9, -3, 18, 2.5);
      cx.fillRect(7, -6, 3, 12);
      cx.restore();
    } else if (p.k === "pel") {
      cx.fillStyle = p.tint || (p.kind === "annihilator" ? "#3fae12" : p.homing ? "#1677d9" : "#2b2320");
      cx.beginPath();
      cx.arc(p.x, p.y, 3.5, 0, 7);
      cx.fill();
    } else if (p.kind === "pepper") {
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.rot);
      cx.fillStyle = "#e2453c";
      cx.beginPath();
      cx.ellipse(0, 0, 12, 7, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#3f9b3f";
      cx.fillRect(-16, -2, 6, 4);
      cx.restore();
    } else if (p.kind === "icecube") {
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.rot);
      cx.fillStyle = "#bfe9ff";
      rr(cx, -15, -15, 30, 30, 6);
      cx.fill();
      cx.fillStyle = "#fff";
      rr(cx, -10, -10, 8, 8, 2);
      cx.fill();
      cx.restore();
    } else if (p.kind === "ody") {
      glow(p.x, p.y, 26, p.col, 0.8);
      cx.fillStyle = p.col;
      cx.strokeStyle = "#1c0a02";
      cx.lineWidth = 2;
      cx.beginPath();
      cx.arc(p.x, p.y, 10, 0, 7);
      cx.fill();
      cx.stroke();
      cx.fillStyle = p.col2;
      cx.beginPath();
      cx.arc(p.x + Math.cos(p.rot) * 3, p.y + Math.sin(p.rot) * 3, 5, 0, 7);
      cx.fill();
    } else if (p.kind === "fire") {
      cx.fillStyle = "#ff6a1f";
      cx.beginPath();
      cx.arc(p.x, p.y, 11, 0, 7);
      cx.fill();
      cx.fillStyle = "#ffd23f";
      cx.beginPath();
      cx.arc(p.x, p.y, 5, 0, 7);
      cx.fill();
    } else {
      cx.save();
      cx.translate(p.x, p.y);
      cx.rotate(p.rot);
      cx.fillStyle = "#e3b071";
      rr(cx, -8, -8, 16, 16, 5);
      cx.fill();
      cx.fillStyle = "#f7e2b5";
      rr(cx, -5, -5, 10, 10, 3);
      cx.fill();
      cx.restore();
    }
  }
  drawJar();
  vfxLight();
  vfxParticles();
  vfxScreen();
  for (const f of shared.G.fx) {
    const a = Math.max(0, f.life / f.max!);
    if (f.k === "drop") {
      if (f.r >= 3) glow(f.x, f.y, f.r * 2.6, f.c, a * 0.5);
      cx.globalAlpha = a;
      if (f.star) sparkle(f.x, f.y, f.r * (0.6 + a), f.c);
      else {
        cx.fillStyle = f.c;
        cx.beginPath();
        cx.arc(f.x, f.y, f.r * (0.4 + a * 0.6), 0, 7);
        cx.fill();
        cx.fillStyle = "rgba(255,255,255,.7)";
        cx.beginPath();
        cx.arc(f.x - f.r * 0.25, f.y - f.r * 0.25, f.r * 0.3 * a, 0, 7);
        cx.fill();
      }
    } else if (f.k === "flash") {
      glow(f.x, f.y, f.r * (1.6 - a * 0.6), f.c, a);
      glow(f.x, f.y, f.r * 0.5, "#ffffff", a);
    } else if (f.k === "ring") {
      glow(f.x, f.y, f.r * 1.1, `rgb(${f.c})`, a * a * 0.6);
      cx.globalAlpha = a * 0.8;
      cx.strokeStyle = "#fff";
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.arc(f.x, f.y, f.r * (1 - a * 0.75), 0, 7);
      cx.stroke();
      cx.globalAlpha = a;
      cx.strokeStyle = `rgb(${f.c})`;
      cx.lineWidth = 4;
      cx.beginPath();
      cx.arc(f.x, f.y, f.r * (1 - a * 0.6), 0, 7);
      cx.stroke();
    } else if (f.k === "ray") {
      cx.globalAlpha = 1;
      cx.lineCap = "round";
      for (const [color, width] of [["rgba(255,90,60,.3)", f.width * 2.5], [f.color || "#ff2b4e", f.width], ["#fff", f.width * 0.35]] as [string, number][]) {
        cx.strokeStyle = color;
        cx.lineWidth = width;
        cx.beginPath();
        cx.moveTo(f.x1, f.y1);
        cx.lineTo(f.x2, f.y2);
        cx.stroke();
      }
      cx.lineCap = "butt";
      glow(f.x2, f.y2, 8 + f.width * 2.5, f.color || "#ff2b4e", 0.8);
      sparkle(f.x2, f.y2, 4 + Math.random() * 5, "#fff");
    } else if (f.k === "beam") {
      cx.globalAlpha = 1;
      cx.lineCap = "round";
      for (const [color, width] of [
        [f.toxic ? "rgba(110,255,40,.45)" : "rgba(165,61,255,.45)", (f.toxic ? 28 : 18) + Math.random() * 6],
        [f.toxic ? "#8dff2f" : "#d58cff", f.toxic ? 15 : 10],
        ["#fff", 4],
      ] as [string, number][]) {
        cx.strokeStyle = color;
        cx.lineWidth = width;
        cx.beginPath();
        cx.moveTo(f.x1, f.y1);
        cx.lineTo(f.x2, f.y2);
        cx.stroke();
      }
      cx.lineCap = "butt";
      glow(f.x1, f.y1, 34, f.toxic ? "#8dff2f" : "#d58cff", 0.9);
      glow(f.x2, f.y2, 26, f.toxic ? "#8dff2f" : "#d58cff", 0.8);
    } else if (f.k === "zap") {
      cx.globalAlpha = a;
      cx.strokeStyle = f.c || "#fff2a8";
      cx.lineWidth = 3;
      cx.beginPath();
      cx.moveTo(f.x1, f.y1);
      for (let i = 1; i < 6; i++) {
        const k = i / 6;
        cx.lineTo(
          f.x1 + (f.x2 - f.x1) * k + (Math.random() - 0.5) * 14,
          f.y1 + (f.y2 - f.y1) * k + (Math.random() - 0.5) * 14,
        );
      }
      cx.lineTo(f.x2, f.y2);
      cx.stroke();
      cx.strokeStyle = "#fff";
      cx.lineWidth = 1;
      cx.stroke();
      glow(f.x2, f.y2, 18, f.c || "#fff2a8", a * 0.8);
    } else if (f.k === "txt") {
      cx.globalAlpha = a;
      cx.font = `800 ${15 * shared.TS}px Nunito, sans-serif`;
      cx.textAlign = "center";
      cx.lineWidth = 3.5;
      cx.strokeStyle = "#fff8e0";
      cx.strokeText(f.s, f.x, f.y);
      cx.fillStyle = "#8a5a00";
      cx.fillText(f.s, f.x, f.y);
    } else if (f.k === "flood") {
      drawFlood(f);
    } else if (f.k === "slots") {
      drawSlots(f);
    } else if (f.k === "dragon") {
      drawDragon(f as any);
    } else if (f.k === "big") {
      cx.globalAlpha = Math.min(1, a * 2);
      cx.font = '52px "Lilita One", sans-serif';
      cx.textAlign = "center";
      cx.lineWidth = 8;
      cx.strokeStyle = "#2b211b";
      cx.strokeText(f.s, W / 2, H / 2);
      cx.fillStyle = "#f6c744";
      cx.fillText(f.s, W / 2, H / 2);
    }
    cx.globalAlpha = 1;
  }
  drawPets();
  drawTractors();
  drawHoses();
  drawSky();
  drawMilk();
  drawBossAlerts();
  if (shared.G.place && shared.ptr) {
    const ok = valid(shared.ptr.x, shared.ptr.y) && shared.G.coins >= cheaper(TT[shared.G.place].cost, shared.ptr.x, shared.ptr.y, shared.G.place);
    ring(
      shared.ptr.x,
      shared.ptr.y,
      TT[shared.G.place].range,
      ok ? "rgba(255,255,255,.22)" : "rgba(226,69,60,.25)",
      ok ? "#fff" : "#e2453c",
    );
    cx.globalAlpha = 0.75;
    drawTower(cx, shared.G.place, 0, 0, shared.ptr.x, shared.ptr.y, false);
    cx.globalAlpha = 1;
  }
}
