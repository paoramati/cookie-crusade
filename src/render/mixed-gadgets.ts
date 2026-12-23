import type { Ctx } from "../types";
import {
  TT,
  rr,
  shared,
} from "../game";

// Each mixed gadget has its very own look.
export function drawMix(c: Ctx, type: string, ang: number, x: number, y: number, hot: boolean) {
  const box = (color: string, a: number, b: number, w: number, h: number, r: number) => {
    c.fillStyle = color;
    rr(c, a, b, w, h, r);
    c.fill();
  };
  const dot = (color: string, a: number, b: number, r: number) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(a, b, r, 0, 7);
    c.fill();
  };
  const spike = (color: string, ...p: number[]) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.lineTo(p[2], p[3]);
    c.lineTo(p[4], p[5]);
    c.closePath();
    c.fill();
  };
  const time = shared.G ? shared.G.t : 0;
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(0,0,0,.25)";
  c.beginPath();
  c.ellipse(2, 17, 24, 8, 0, 0, 7);
  c.fill();
  if (type === "megablender") {
    box("#2f2d33", -25, 6, 50, 14, 5);
    for (const [jx, jy, size] of [[-17, -2, 0.7], [17, -2, 0.7], [0, -10, 1]]) {
      spike("rgba(200,235,255,.9)", jx - 12 * size, jy - 18 * size, jx + 12 * size, jy - 18 * size, jx, jy + 18 * size);
      box("rgba(200,235,255,.9)", jx - 8 * size, jy - 18 * size, 16 * size, 26 * size, 2);
      box("#b45cff", jx - 7 * size, jy - 6 * size + Math.sin(time * 9 + jx) * 2, 14 * size, 13 * size, 2);
      box("#2f2d33", jx - 11 * size, jy - 23 * size, 22 * size, 6 * size, 2);
    }
    dot("#ff4fd8", 0, 13, 4 + Math.sin(time * 7));
  } else if (type === "pepperwizard") {
    // a shaker with black and white swirled together, holding a magic staff
    box("#ffffff", -15, -18, 30, 34, 9);
    c.save();
    rr(c, -15, -18, 30, 34, 9);
    c.clip();
    c.strokeStyle = "#1d1b20";
    c.lineWidth = 7;
    for (let i = -1; i < 3; i++) {
      c.beginPath();
      c.moveTo(-18, -16 + i * 16);
      c.bezierCurveTo(-4, -28 + i * 16, 4, -2 + i * 16, 18, -18 + i * 16);
      c.stroke();
    }
    c.restore();
    box("#c9d1dc", -12, -28, 24, 11, 5);
    for (const hx of [-6, 0, 6]) dot("#2f2d33", hx, -23, 1.8);
    for (const ex of [-6, 6]) {
      dot("#ffd23f", ex, -4, 4);
      dot("#1d1b20", ex, -4, 2);
    }
    box("#8a5a30", 19, -26, 4, 44, 2);
    dot("#b45cff", 21, -30, 7 + Math.sin(time * 5) * 1.5);
    dot("#ffffff", 19, -32, 2.5);
  } else if (type === "breadvolcano") {
    // a volcano with a toaster slot on top and lava dripping down
    spike("#6b3f2a", -28, 18, 0, -40, 28, 18);
    box("#c9d1dc", -15, -20, 30, 16, 6);
    box("#2f2d33", -10, -18, 20, 5, 2);
    box("#e0a24e", -8, -27 + Math.sin(time * 6) * 2, 16, 11, 6);
    for (const [lx, len] of [[-9, 18], [1, 27], [10, 14]]) box("#ff5a1f", lx - 3, -6, 6, len, 3);
    for (let i = 0; i < 3; i++) dot("#ffb02e", Math.sin(time * 4 + i * 2) * 14, -30 - ((time * 20 + i * 9) % 18), 2.5);
  } else if (type === "megarobot") {
    // a robot made of microwaves, with a glowing door for a tummy
    box("#8b929e", -18, 10, 11, 10, 3);
    box("#8b929e", 7, 10, 11, 10, 3);
    box("#c9d1dc", -20, -12, 40, 24, 5);
    box("#1d1b20", -15, -8, 26, 16, 3);
    box(hot ? "#ffffff" : "rgba(77,225,255," + (0.6 + Math.sin(time * 5) * 0.3) + ")", -12, -5, 20, 10, 2);
    for (const by of [-6, 0, 6]) dot("#ffd23f", 15.5, by, 2);
    // the door swings open when it zaps
    if (hot) box("#c9d1dc", -30, -9, 13, 18, 3);
    box("#c9d1dc", -13, -30, 26, 17, 5);
    for (const ex of [-6, 6]) dot("#ff3b3b", ex, -22, 3.5);
    box("#1d1b20", -6, -17, 12, 2, 1);
    box("#8b929e", -1, -38, 2, 9, 0);
    dot("#ffd23f", 0, -39, 3.5 + Math.sin(time * 8));
    box("#8b929e", -27, -8, 8, 5, 2);
    box("#8b929e", 19, -8, 8, 5, 2);
  } else if (type === "snowglobe") {
    // a snow globe on a wooden stand, with a little snowman inside
    box("#8a5a30", -18, 6, 36, 13, 4);
    box("#ffd23f", -6, 10, 12, 5, 2);
    dot("#bfe9ff", 0, -9, 21);
    dot("#ffffff", 0, -1, 9);
    dot("#ffffff", 0, -13, 6.5);
    dot("#1d1b20", -2.5, -14, 1.3);
    dot("#1d1b20", 2.5, -14, 1.3);
    spike("#ff7a1f", 0, -13, 8, -11, 0, -10);
    for (let i = 0; i < 7; i++) dot("#ffffff", Math.sin(i * 2.3 + time) * 15, -24 + ((time * (hot ? 60 : 9) + i * 7) % 26), 1.8);
    dot("rgba(255,255,255,.9)", -10, -19, 3.5);
  } else if (type === "godthunder") {
    // a dark storm cloud with a lightning bolt
    box("#3b3f5c", -24, 10, 48, 8, 4);
    dot("#4a4f73", -12, 0, 13);
    dot("#5b6190", 6, -5, 15);
    dot("#4a4f73", 17, 4, 10);
    spike("#ffe14d", -6, 6, 12, 6, 0, 28);
    spike("#fff7a8", 2, 12, 14, 12, 4, 30);
    for (let i = 0; i < 2; i++) dot("#ffffff", Math.cos(time * 3 + i * 3) * 20, -8 + Math.sin(time * 3 + i * 3) * 5, 2);
  } else if (type === "antarctica") {
    // an igloo on an iceberg with a little flag
    spike("#9fdcff", -28, 18, -10, -2, 8, 18);
    spike("#bfe9ff", -6, 18, 14, -6, 30, 18);
    c.fillStyle = "#f2fbff";
    c.strokeStyle = "#8fc3e0";
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(0, 6, 20, Math.PI, 0);
    c.closePath();
    c.fill();
    c.stroke();
    c.beginPath();
    c.moveTo(-14, -3);
    c.lineTo(14, -3);
    c.moveTo(-18, 3);
    c.lineTo(18, 3);
    c.moveTo(0, -14);
    c.lineTo(0, -3);
    c.stroke();
    box("#2b4a63", -6, 2, 12, 11, 5);
    box("#7a5230", 12, -26, 2, 18, 0);
    spike("#e2352b", 14, -26, 24, -22, 14, -18);
    for (let i = 0; i < 3; i++) dot("#ffffff", Math.cos(time * 1.5 + i * 2.1) * 26, -6 + Math.sin(time * 1.5 + i * 2.1) * 8 - 14, 2.5);
  } else if (type === "wheatfarm") {
    box("#7a5230", -26, 8, 52, 12, 4);
    for (let i = -3; i <= 3; i++) {
      const sx: number | null = i * 7 + Math.sin(time * 2 + i) * 3;
      c.strokeStyle = "#c9a23a";
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(i * 7, 10);
      c.lineTo(sx, -8);
      c.stroke();
      dot("#f4d56a", sx, -10, 3.5);
    }
    box("#c0392b", -14, -20, 28, 26, 3);
    spike("#7b241c", -19, -19, 0, -35, 19, -19);
    box("#f5e6c8", -6, -4, 12, 10, 1);
    c.strokeStyle = "#c0392b";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(-6, -4);
    c.lineTo(6, 6);
    c.moveTo(6, -4);
    c.lineTo(-6, 6);
    c.stroke();
    dot("#f4d56a", 0, -24, 3);
  } else if (type === "annihilator") {
    dot("#1f2418", 0, 2, 23);
    c.strokeStyle = "rgba(141,255,47," + (0.5 + Math.sin(time * 5) * 0.3) + ")";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(0, 2, 27, 0, 7);
    c.stroke();
    c.save();
    c.rotate(ang);
    for (const y of [-11, -3, 5]) {
      box("#4a5340", 4, y, 32, 6, 2);
      box("#8dff2f", 33, y, 5, 6, 1);
    }
    c.restore();
    // radiation sign
    dot("#ffd23f", 0, 0, 14);
    c.fillStyle = "#1f2418";
    for (let i = 0; i < 3; i++) {
      const a = time * 1.5 + i * 2.094;
      c.beginPath();
      c.moveTo(0, 0);
      c.arc(0, 0, 12, a, a + 1.05);
      c.fill();
    }
    dot("#ffd23f", 0, 0, 4);
    dot("#1f2418", 0, 0, 2.5);
  } else if (TT[type].base === "fork") {
    // all magnet fusions: a big horseshoe, plus their own extra bits
    const color = TT[type].orb!;
    const fork = (a: number, b: number, turn: number, long = 18) => {
      c.save();
      c.translate(a, b);
      c.rotate(turn);
      box("#d3d8df", 0, -1.5, long, 3, 1);
      box("#d3d8df", long - 2, -5, 3, 10, 1);
      for (const y of [-5, -1, 3]) box("#d3d8df", long, y, 8, 2, 1);
      c.restore();
    };
    const horseshoe = (size: number) => {
      c.save();
      c.rotate(ang);
      c.strokeStyle = color;
      c.lineWidth = size * 0.7;
      c.beginPath();
      c.arc(0, 0, size, Math.PI / 2, Math.PI * 1.5);
      c.stroke();
      for (const y of [-size * 1.35, size * 0.65]) {
        box(color, 0, y, 8, size * 0.7, 0);
        box("#fff", 8, y, 5, size * 0.7, 0);
      }
      c.restore();
    };
    dot("#3a3640", 0, 2, 19);
    if (type === "forklauncher") {
      for (const turn of [-0.5, 0, 0.5]) fork(0, 0, ang + turn, 22);
      horseshoe(9);
      dot("#2b2320", 0, 0, 4);
    } else if (type === "vortex") {
      box("#c9d1dc", -17, -9, 34, 24, 8);
      c.strokeStyle = color;
      c.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(0, -8, 8 + i * 6, time * (6 - i) + i, time * (6 - i) + i + 4);
        c.stroke();
      }
      dot("#1a0b2e", 0, -8, 7);
    } else if (type === "frostmag") {
      horseshoe(11);
      for (let i = 0; i < 6; i++) {
        const a = i * 1.047 + time * 0.7;
        spike("#e8fbff", Math.cos(a - 0.2) * 18, Math.sin(a - 0.2) * 18, Math.cos(a) * 30, Math.sin(a) * 30, Math.cos(a + 0.2) * 18, Math.sin(a + 0.2) * 18);
      }
      dot("#fff", 0, 0, 4);
    } else if (type === "stormmag") {
      box("#6b6f7c", -3, -34, 6, 30, 2);
      for (const y of [-14, -21, -28]) box("#c9772b", -9, y, 18, 4, 2);
      dot(color, 0, -36, 7 + Math.sin(time * 14) * 2);
      horseshoe(10);
      for (const side of [-1, 1]) spike(color, side * 18, -22, side * 32, -12, side * 21, -9);
    } else if (type === "megamag") {
      c.strokeStyle = "rgba(255,47,94,.5)";
      c.lineWidth = 2;
      for (let i = 0; i < 3; i++) {
        c.beginPath();
        c.arc(0, 0, 34 - ((time * 22 + i * 7) % 21), 0, 7);
        c.stroke();
      }
      horseshoe(16);
      dot("#ffd740", 0, 0, 5);
    } else {
      // piggy bank holding a little magnet
      dot(color, 0, 2, 18);
      spike(color, -17, -6, -14, -22, -4, -13);
      spike(color, 17, -6, 14, -22, 4, -13);
      dot("#ff6fae", 0, 7, 8);
      dot("#7a2350", -3, 7, 2);
      dot("#7a2350", 3, 7, 2);
      dot("#2b2320", -7, -4, 2.5);
      dot("#2b2320", 7, -4, 2.5);
      dot("#ffd740", 0, -22 - Math.abs(Math.sin(time * 4)) * 7, 6);
      box("#7a2350", -6, -15, 12, 3, 1);
    }
  } else if (type === "hydrolaser") {
    // a blue water tank with a laser pointer on top
    box("#2c86d8", -16, -4, 32, 22, 6);
    box("#9fdcff", -12, 0, 24, 5, 2);
    dot("#bfe9ff", -6 + Math.sin(time * 3) * 3, 11, 2.5);
    dot("#ffffff", 6 + Math.cos(time * 3) * 3, 9, 2);
    c.save();
    c.rotate(ang);
    box("#c9d1dc", -4, -9, 28, 10, 5);
    box("#35b8ff", 22, -8, 6, 8, 2);
    c.restore();
    dot(hot ? "#ffffff" : "#35e0ff", 0, -4, 4);
  } else if (type === "frosthose") {
    // an icy blue tank with a coiled hose and a snowflake
    c.strokeStyle = "#2f9e44";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(-20, 8, 7, 0, 7);
    c.stroke();
    box("#8fe3ff", -15, -8, 30, 26, 7);
    box("#e8fbff", -11, -4, 22, 5, 2);
    c.save();
    c.translate(0, 8);
    c.rotate(time * 1.5);
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI / 3);
      box("#ffffff", -9, -1, 18, 2, 1);
    }
    c.restore();
    dot("#2c86d8", 20, 8 + Math.sin(time * 3) * 2, 3);
    dot("#ffffff", 0, -12, 4);
  } else if (type === "steamoven") {
    // a silver toaster with a hose coil and puffs of steam
    c.strokeStyle = "#2f9e44";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(-22, 8, 7, 0, 7);
    c.stroke();
    box("#cfd8e3", -17, -6, 34, 24, 6);
    box(hot ? "#ffb347" : "#3a3f45", -12, -9, 10, 5, 2);
    box(hot ? "#ffb347" : "#3a3f45", 2, -9, 10, 5, 2);
    box("#2c86d8", -12, 4, 24, 4, 2);
    for (let i = 0; i < 3; i++) {
      const k = (time * 0.9 + i / 3) % 1;
      c.globalAlpha = 0.8 * (1 - k);
      dot("#ffffff", -8 + i * 8 + Math.sin(time * 3 + i) * 3, -12 - k * 18, 3 + k * 4);
    }
    c.globalAlpha = 1;
  } else if (type === "lasershaker") {
    // a red pepper shaker with a glowing laser barrel
    box("#8a8f98", -14, 2, 28, 16, 5);
    dot("#e2352b", -7, 6, 4);
    dot("#e2352b", 7, 6, 4);
    c.save();
    c.rotate(ang);
    box("#4a4650", -4, -6, 30, 12, 5);
    box("#ff2b4e", 24, -5, 6, 10, 2);
    box("#ffd23f", 2, -2, 14, 4, 2);
    c.restore();
    dot(hot ? "#ffffff" : "#ff2b4e", 0, -2, 5);
  } else if (type === "prismoven") {
    // a microwave with a glowing laser window and a rainbow prism on top
    box("#f1f0ec", -19, -10, 38, 28, 6);
    box("#2f2d33", -15, -6, 22, 20, 4);
    dot(hot ? "#ffffff" : "#ff2b4e", -4, 4, 5);
    for (let i = 0; i < 3; i++) box(["#ff5b5b", "#ffd23f", "#5bd6ff"][i], 11, -4 + i * 6, 5, 4, 1);
    spike("#e8fbff", -9, -10, 9, -10, 0, -26);
    spike("#ff7ad9", -4, -12, 4, -12, 0, -21);
    dot("#ffffff", Math.sin(time * 4) * 6, -18, 2);
  } else if (type === "frostlaser") {
    // an icy blue box with a snowflake and a laser barrel
    box("#8fe3ff", -16, -2, 32, 20, 6);
    box("#e8fbff", -12, 2, 24, 4, 2);
    c.save();
    c.translate(0, 10);
    c.rotate(time * 1.5);
    for (let i = 0; i < 3; i++) {
      c.rotate(Math.PI / 3);
      box("#ffffff", -7, -1, 14, 2, 1);
    }
    c.restore();
    c.save();
    c.rotate(ang);
    box("#c9d1dc", -4, -9, 28, 10, 5);
    box("#9fe8ff", 22, -8, 6, 8, 2);
    c.restore();
    dot(hot ? "#ffffff" : "#6fd8ff", 0, -4, 4);
  } else if (type === "factory") {
    box("#8a8f98", -25, -6, 50, 25, 3);
    for (const a of [-22, -8]) {
      box("#b8322b", a, -28, 9, 24, 2);
      dot("#eee", a + 5, -33 - ((time * 9 + a) % 8), 5);
    }
    dot("#c98a44", 12, -8, 12);
    for (const a of [8, 15, 11])
      dot("#4a2c17", a, -16 + ((a * 3) % 13), 2);
    box("#2b211b", -20, 7, 40, 7, 3);
    for (let i = 0; i < 4; i++)
      dot("#ffc928", -18 + ((time * 15 + i * 10) % 36), 10, 3);
  } else if (type === "coincannon") {
    dot("#6b4020", -12, 11, 8);
    dot("#6b4020", 12, 11, 8);
    c.save();
    c.rotate(ang);
    box("#c79300", -10, -10, 40, 20, 8);
    box("#ffd23f", 25, -13, 8, 26, 3);
    c.restore();
    dot("#ffd23f", 0, 0, 10);
    box("#8a5a00", -2, -6, 4, 12, 1);
  } else if (type === "donut") {
    box("#8a4b8f", -22, 0, 44, 18, 7);
    dot("#d9a05b", 0, -8, 20);
    dot("#ff8cc6", 0, -9, 16);
    dot("#8a4b8f", 0, -8, 6);
    for (let i = 0; i < 8; i++)
      box(
        ["#fff", "#5bd16d", "#fff23d", "#4db8ff"][i % 4],
        Math.cos(i * 0.8) * 11 - 2,
        -10 + Math.sin(i * 0.8) * 11,
        5,
        2,
        1,
      );
  } else if (type === "icecream") {
    box("#fff", -25, -8, 50, 24, 6);
    box("#ff8cc6", -25, 3, 50, 6, 1);
    box("#4db8ff", 9, -4, 12, 8, 2);
    dot("#2b211b", -14, 17, 6);
    dot("#2b211b", 14, 17, 6);
    spike("#d9a05b", -15, -18, -7, -4, 1, -18);
    dot("#ffb3d9", -7, -22, 9);
    dot("#e2453c", -7, -31, 3.5);
  } else if (type === "goldzap") {
    box("#c79300", -23, -15, 46, 33, 7);
    box("#2b211b", -17, -9, 25, 20, 4);
    dot("#ffe45c", -5, 1, 6 + Math.sin(time * 9) * 2);
    for (const a of [-7, 1, 9]) dot("#fff1a8", 16, a, 3);
    for (let i = 0; i < 3; i++) {
      const a = time * 2 + i * 2.1;
      dot("#ffd23f", Math.cos(a) * 18, -24 + Math.sin(a) * 5, 4.5);
    }
  } else if (type === "cakemixer") {
    box("#f2d3a0", -20, -2, 40, 20, 5);
    box("#ff8cc6", -20, -2, 40, 7, 3);
    box("#fff", -14, -12, 28, 12, 5);
    dot("#e2453c", 0, -15, 4);
    c.save();
    c.rotate(time * 9);
    box("#cfd8e3", -16, -2, 32, 4, 2);
    c.restore();
    dot("#8a8f98", 0, 0, 4);
  } else if (type === "sugarlaser") {
    box("#f2d3a0", -16, -2, 32, 20, 4);
    spike("#ff8cc6", -19, -2, 0, -14, 19, -2);
    c.save();
    c.rotate(ang);
    box("#ff4f9a", -4, -8, 30, 10, 5);
    box("#fff", 24, -7, 6, 8, 2);
    c.restore();
    dot(hot ? "#ffffff" : "#ffd23f", 0, -3, 5);
    for (let i = 0; i < 4; i++) dot(["#fff", "#5bd16d", "#4db8ff", "#ffd23f"][i], -10 + i * 7, 10, 2);
  } else if (type === "syrupfountain") {
    box("#8a4b2a", -22, 6, 44, 12, 5);
    box("#c98a44", -14, -6, 28, 12, 4);
    box("#8a4b2a", -8, -18, 16, 12, 4);
    dot("#6b3a1b", 0, -22, 6);
    for (let i = 0; i < 3; i++) dot("#6b3a1b", -7 + i * 7, -10 + ((time * 14 + i * 6) % 18), 2.5);
  } else if (type === "lasertoaster") {
    // a toaster with a red laser lens and little rays on top
    box("#cfd8e3", -17, -6, 34, 24, 6);
    box(hot ? "#ffb347" : "#3a3f45", -12, -9, 10, 5, 2);
    box(hot ? "#ffb347" : "#3a3f45", 2, -9, 10, 5, 2);
    box("#ff2b4e", -12, 4, 24, 4, 2);
    dot("#ff2b4e", 0, -14, 5);
    dot(hot ? "#ffffff" : "#ffd0d8", 0, -14, 2);
    for (let i = 0; i < 4; i++) {
      const a = time * 2 + (i * Math.PI) / 2;
      c.strokeStyle = i % 2 ? "#ff2b4e" : "#ff4fd8";
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(Math.cos(a) * 7, -14 + Math.sin(a) * 7);
      c.lineTo(Math.cos(a) * 15, -14 + Math.sin(a) * 15);
      c.stroke();
    }
  } else if (type === "iceshooter") {
    for (let i = 0; i < 6; i++) {
      c.save();
      c.rotate((i * Math.PI) / 3);
      spike("#e8f8ff", -6, -14, 0, -27, 6, -14);
      c.restore();
    }
    dot("#2b7fc4", 0, 0, 19);
    dot("#96d7ff", 0, 0, 13);
    c.save();
    c.rotate(ang);
    box("#1d5f99", 2, -8, 28, 16, 4);
    box("#e8f8ff", 25, -10, 8, 20, 3);
    c.restore();
    dot("#fff", -4, -4, 5);
  } else if (type === "plasma") {
    box("#3b2357", -21, -6, 42, 24, 6);
    for (const side of [-17, 17]) {
      box("#8a8f98", side - 3, -22, 6, 20, 2);
      dot("#d58cff", side, -23, 5);
    }
    const glow = 12 + Math.sin(time * 8) * 2;
    dot("rgba(213,140,255,.5)", 0, -12, glow + 5);
    dot("#d58cff", 0, -12, glow);
    dot("#fff", 0, -12, 5);
    c.strokeStyle = "#fff";
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-17, -23);
    c.lineTo(-8, -16 + Math.sin(time * 23) * 5);
    c.lineTo(0, -12);
    c.lineTo(8, -16 + Math.cos(time * 19) * 5);
    c.lineTo(17, -23);
    c.stroke();
    box("#7dffb0", -13, 6, 26, 5, 2);
  } else if (type === "icecube") {
    box("#2b7fc4", -22, -8, 44, 26, 7);
    box("#e8f8ff", -22, -11, 44, 7, 3);
    for (const a of [-17, -5, 7])
      spike("#e8f8ff", a, -5, a + 5, 8, a + 10, -5);
    if (hot) {
      box("#bfe9ff", -14, -34, 28, 26, 5);
      box("#fff", -9, -30, 8, 8, 2);
    }
    dot("#1d3b5c", -9, 11, 3);
    dot("#1d3b5c", 9, 11, 3);
  } else if (type === "bakery") {
    box("#f2d3a0", -18, -6, 36, 24, 4);
    spike("#b8322b", -23, -5, 0, -24, 23, -5);
    box("#6b4020", -5, 4, 10, 14, 3);
    dot("#c98a44", 0, -11, 6);
    for (const a of [-2, 2]) dot("#4a2c17", a, -11 + a / 2, 1.4);
  } else if (type === "gatling") {
    box("#3f6b1f", -20, -2, 40, 20, 8);
    c.save();
    c.rotate(ang);
    for (const b of [-11, -3, 5]) box("#5a5f68", 4, b, 30, 6, 2);
    box("#b6ff3b", 20, -13, 5, 26, 2);
    c.restore();
    dot("#b6ff3b", 0, 0, 12);
    for (let i = 0; i < 6; i++)
      dot(
        "#2b211b",
        Math.cos(time * 6 + i) * 7,
        Math.sin(time * 6 + i) * 7,
        2,
      );
  } else if (type === "megatoast") {
    for (const a of [-20, -6, 8]) {
      box("#c98a44", a, hot ? -34 : -22, 12, 20, 4);
      box("#f7e2b5", a + 2, hot ? -31 : -19, 8, 12, 3);
    }
    box("#ffb02e", -26, -16, 52, 34, 11);
    box("#fff1c9", -21, -12, 42, 6, 3);
    box("#2b211b", -18, 3, 36, 4, 2);
    dot("#e2453c", 20, 11, 4);
  } else if (type === "blizzard") {
    dot("#5aa9d6", 0, 0, 21);
    c.save();
    c.rotate(time * 4);
    for (let i = 0; i < 4; i++) {
      c.rotate(Math.PI / 2);
      spike("#fff", 0, 0, 30, -11, 26, 5);
    }
    c.restore();
    dot("#1d5f99", 0, 0, 8);
    for (let i = 0; i < 5; i++) {
      const a = i * 1.26 - time * 2;
      dot("#fff", Math.cos(a) * 28, Math.sin(a) * 22, 2.5);
    }
  } else if (type === "thunder") {
    box("#2f3550", -23, -6, 46, 25, 6);
    box("#fff23d", -16, 0, 22, 13, 3);
    for (const [a, b, r] of [
      [-13, -17, 10],
      [0, -23, 13],
      [13, -17, 10],
    ])
      dot("#8b93ad", a, b, r);
    const flick = Math.sin(time * 14) > 0 ? "#fff23d" : "#fff";
    spike(flick, -4, -16, 8, -16, -6, 4);
    spike(flick, 2, -8, 12, -8, -2, 14);
  } else if (type === "bomber") {
    box("#5c3a21", -22, 2, 44, 16, 5);
    c.save();
    c.rotate(ang);
    box("#2b211b", -4, -11, 32, 22, 8);
    box("#ff3b3b", 22, -13, 8, 26, 3);
    c.restore();
    dot("#ff3b3b", 0, 0, 12);
    spike("#3f9b3f", -6, -10, 4, -22, 6, -9);
    if (hot) dot("#ffd23f", 6, -23, 4 + Math.sin(time * 30) * 2);
  } else if (type === "laser") {
    spike("#6b2a63", -24, 18, 0, -24, 24, 18);
    c.save();
    c.rotate(ang);
    box("#d3d8df", 0, -4, 34, 8, 3);
    for (const a of [12, 20, 28]) box("#ff4fd8", a, -9, 4, 18, 2);
    dot("#fff", 36, 0, 4 + Math.sin(time * 18) * 2);
    c.restore();
    dot("#ff4fd8", 0, 0, 10);
    dot("#fff", 0, 0, 4);
  } else {
    box("#555059", 8, -32, 9, 20, 2);
    for (let i = 0; i < 3; i++) {
      const a = -13 + i * 11,
        h = 14 + Math.sin(time * 12 + i * 2) * 5;
      spike("#ff6a1f", a - 7, -12, a, -14 - h, a + 7, -12);
      spike("#ffd23f", a - 3, -12, a, -10 - h * 0.6, a + 3, -12);
    }
    box("#b8322b", -22, -14, 44, 32, 8);
    box("#2b211b", -15, -6, 30, 18, 5);
    box(hot ? "#ffd23f" : "#ff6a1f", -11, -2, 22, 11, 4);
    for (const a of [-14, 0, 14]) dot("#ffd23f", a, -10, 2);
  }
  c.restore();
}
