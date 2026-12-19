import {
  ET,
  NET,
  cx,
  netSend,
  perk,
  posAt,
  questTick,
  shared,
  snd,
  st,
  tornado,
} from "../game";

// TWEAK ME: the Milk Flood panic button.
export const MILK_WAIT = 45; // seconds of wave time before you can use it again
const MILK_PUSH = 320; // how far gummies get washed back
const MILK_BOSS_PUSH = 120; // bosses are heavy, so they move less
export function milkFlood() {
  if (NET.role === "guest") return netSend({ t: "cmd", c: "milk" });
  if (shared.G.over || shared.G.paused || (!shared.G.running && shared.modeKey !== "sandbox") || shared.G.milk > 0 || !shared.G.en.length) return;
  const god = shared.G.tw.find((o) => o.type === "godthunder" && o.lvl >= 2);
  if (god) return tornado(st(god));
  shared.G.milk = shared.modeKey === "sandbox" ? 3 : MILK_WAIT * (1 - perk("milk"));
  for (const e of shared.G.en) {
    const heavy = ET[e.type].boss;
    e.d = Math.max(0, e.d - (heavy ? MILK_BOSS_PUSH : MILK_PUSH));
    [e.x, e.y] = posAt(e.d);
    if (!heavy) e.stunT = Math.max(e.stunT || 0, 0.6);
  }
  questTick("milks");
  shared.G.fx.push({ k: "milk", life: 1.6, max: 1.6 });
  shared.G.fx.push({ k: "big", s: "MILK FLOOD!", life: 1.2, max: 1.2 });
  shared.G.shake = 0.5;
  snd(160, 0.7, "sine", 0.12, 4);
}
// a river of milk rushing backwards along the track
export function drawMilk() {
  for (const f of shared.G.fx) {
    if (f.k !== "milk") continue;
    const gone = 1 - f.life / f.max!,
      front = shared.PLEN * (1 - Math.min(1, gone * 1.7)),
      fade = Math.min(1, (f.life / f.max!) * 2.2);
    cx.save();
    cx.lineCap = "round";
    cx.lineJoin = "round";
    for (const [color, width] of [["#cfe6ff", 56], ["#ffffff", 40]] as [string, number][]) {
      cx.globalAlpha = fade * 0.85;
      cx.strokeStyle = color;
      cx.lineWidth = width;
      cx.beginPath();
      for (let d = front; d < shared.PLEN; d += 10) cx.lineTo(...(posAt(d) as [number, number]));
      cx.lineTo(...(posAt(shared.PLEN) as [number, number]));
      cx.stroke();
    }
    cx.globalAlpha = fade;
    for (let i = 0; i < 18; i++) {
      const [x, y] = posAt(Math.min(shared.PLEN, front + i * 5));
      cx.fillStyle = "#ffffff";
      cx.beginPath();
      cx.arc(x + Math.sin(i * 5 + shared.G.t * 20) * 30, y + Math.cos(i * 3 + shared.G.t * 17) * 30, 3 + (i % 4) * 2, 0, 7);
      cx.fill();
    }
    cx.restore();
  }
}
