import {
  $,
  MODES,
  ST,
} from "../game";

// once you have ascended the Forge opens up, and the Upgrades menu and Skill tree stay so you can climb again
// 🔥 The ascended main menu (only that one has fire): huge blue and purple fire climbing both walls.
// TWEAK ME: how big and how thick the fire is
const FIRE_WIDTH = 0.16; // how much of the screen each wall of fire covers (0.2 = a fifth)
const FIRE_AMOUNT = 420; // how many flame puffs a second, on each wall
const fireCv = document.createElement("canvas");
fireCv.id = "menufire";
$("msg").insertBefore(fireCv, $("msg").firstChild);
const fireCx = fireCv.getContext("2d")!;
// soft glowing sprites, from white-hot blue in the middle to dark purple at the tips
const makeSprites = (cols: string[][]) =>
  cols.map(([r, g, b]) => {
    const sp = document.createElement("canvas");
    sp.width = sp.height = 64;
    const c = sp.getContext("2d")!,
      gr = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, "rgba(" + r + "," + g + "," + b + ",1)");
    gr.addColorStop(0.45, "rgba(" + r + "," + g + "," + b + ",0.6)");
    gr.addColorStop(0.75, "rgba(" + r + "," + g + "," + b + ",0.12)");
    gr.addColorStop(1, "rgba(" + r + "," + g + "," + b + ",0)");
    c.fillStyle = gr;
    c.fillRect(0, 0, 64, 64);
    return sp;
  });
const FIRE_BLUE = makeSprites([[170, 225, 255], [70, 180, 255], [40, 100, 255], [100, 60, 240], [135, 40, 200], [60, 15, 120]]);
let fireBits: any[] = [],
  fireLast = 0,
  fireOn = false;
export function menuFire(now: number) {
  const m = $("msg"),
    on = !m.hidden && m.classList.contains("home") && !!ST.asc;
  if (!on) {
    if (fireOn) {
      fireOn = false;
      fireBits = [];
    }
    return;
  }
  const W2 = Math.max(200, Math.round(m.clientWidth / 2)),
    H2 = Math.max(200, Math.round(m.clientHeight / 2));
  if (fireCv.width !== W2 || fireCv.height !== H2) {
    fireCv.width = W2;
    fireCv.height = H2;
  }
  const dt = Math.min(0.05, (now - fireLast) / 1000 || 0.016);
  fireLast = now;
  fireOn = true;
  const wall = Math.min(W2 * FIRE_WIDTH, 260),
    n = Math.min(40, Math.round(FIRE_AMOUNT * dt));
  for (const side of [0, 1])
    for (let i = 0; i < n; i++) {
      // most of the fire is low down, with long tongues licking up the wall
      const tongue = Math.random() < 0.18,
        y = tongue ? H2 + 10 : H2 - H2 * 0.75 * Math.pow(Math.random(), 2.4),
        inward = Math.pow(Math.random(), 1.4) * wall * 0.5;
      fireBits.push({
        x: side ? W2 - inward : inward,
        y,
        vx: (side ? -1 : 1) * (4 + Math.random() * 14),
        vy: -(tongue ? 170 + Math.random() * 150 : 70 + Math.random() * 110),
        life: 0,
        max: tongue ? 1.8 + Math.random() * 1.2 : 0.8 + Math.random() * 0.8,
        r: (tongue ? 8 : 10) + Math.random() * 14,
        ph: Math.random() * 6.28,
        side,
      });
    }
  if (fireBits.length > 2600) fireBits.splice(0, fireBits.length - 2600);
  fireCx.clearRect(0, 0, W2, H2);
  // a dark purple glow on the walls, so the fire seems to light the room
  fireCx.globalCompositeOperation = "source-over";
  for (const side of [0, 1]) {
    const g = fireCx.createLinearGradient(side ? W2 : 0, 0, side ? W2 - wall * 1.2 : wall * 1.2, 0);
    g.addColorStop(0, "rgba(120,60,255," + (0.22 + Math.sin(now / 160 + side * 2) * 0.05) + ")");
    g.addColorStop(1, "rgba(120,60,255,0)");
    fireCx.fillStyle = g;
    fireCx.fillRect(side ? W2 - wall * 1.2 : 0, 0, wall * 1.2, H2);
  }
  fireCx.globalCompositeOperation = "lighter"; // the flames glow
  for (const p of fireBits) {
    p.life += dt;
    const u = p.life / p.max;
    p.vx += (Math.sin(now / 150 + p.ph + p.y / 38) * 90 - (p.side ? 14 : -14)) * dt * 0.6; // wobbles like real fire
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy *= 1 - 0.25 * dt;
    if (u >= 1) continue;
    const s = FIRE_BLUE[Math.min(5, Math.floor(u * 6))],
      size = p.r * (1.5 - u * 0.9) * 2;
    fireCx.globalAlpha = Math.min(1, (1 - u) * 1.4) * 0.26;
    fireCx.drawImage(s, p.x - size * 0.3, p.y - size * 0.9, size * 0.6, size * 1.8); // tall and thin, like a flame
  }
  fireBits = fireBits.filter((p) => p.life < p.max);
  fireCx.globalAlpha = 1;
  fireCx.globalCompositeOperation = "source-over";
}
export function forgeUi() {
  $("hforge").hidden = !ST.asc;
  $("msg").classList.toggle("asc", !!ST.asc); // blue and purple with flames
  MODES.one.about = ST.asc ? "Just ONE cookie, and nothing can make more! (Ascended: pays less money.)" : "Just ONE cookie, and nothing can make more!";
}
forgeUi();
