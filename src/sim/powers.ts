import type { Enemy, TapEvent } from "../types";
import {
  $,
  ET,
  H,
  NET,
  ST,
  W,
  cx,
  fg,
  hit,
  ignite,
  moneyMult,
  payAll,
  perk,
  posAt,
  power,
  shared,
  snd,
  upSecret,
} from "../game";

// TWEAK ME: SUPERPOWERS from the skill tree. wait = seconds before you can use it again.
const POWERS: Record<string, { icon: string; name: string; wait: number; use: (live: Enemy[]) => unknown; [k: string]: any }> = {
  punch: { icon: "👊", name: "Mega Punch", wait: 30, use: (live: Enemy[]) => {
    const e = live.sort((p: Enemy, q: Enemy) => q.d - p.d)[0];
    shared.G.fx.push({ k: "flash", x: e.x, y: e.y, r: 120, c: "#ff4f6d", life: 0.5, max: 0.5 });
    hit(e, ET[e.type].boss ? e.max * 0.2 : e.max * 1000);
  } },
  meteor: { icon: "☄️", name: "Meteor Call", wait: 45, use: (live: Enemy[]) => {
    for (const e of live) {
      shared.G.fx.push({ k: "ray", x1: e.x - 120, y1: e.y - 260, x2: e.x, y2: e.y, width: 10, color: "#ff7a1f", life: 0.5, max: 0.5 });
      hit(e, e.max * (ET[e.type].boss ? 0.1 : 0.35));
    }
  } },
  freeze: { icon: "⏱️", name: "Time Freeze", wait: 60, use: (live: Enemy[]) => {
    for (const e of live) e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? 2 : 4);
    shared.G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "190,230,255", life: 1, max: 1 });
  } },
  tornado: { icon: "🌪️", name: "Tornado", wait: 90, use: (live: Enemy[]) => {
    for (const e of live) {
      e.d = Math.max(0, e.d - (ET[e.type].boss ? 250 : 700));
      [e.x, e.y] = posAt(e.d);
    }
  } },
};
function usePower(k: string) {
  if (!perk(k) || NET.role === "guest" || !shared.G.running || shared.G.paused || shared.G.over || (shared.G.pcd[k] || 0) > 0) return;
  const live = shared.G.en.filter((e) => !e.dead);
  if (!live.length) return;
  shared.G.pcd[k] = POWERS[k].wait;
  shared.G.fx.push({ k: "big", s: POWERS[k].icon + " " + POWERS[k].name.toUpperCase() + "!", life: 1.1, max: 1.1 });
  shared.G.shake = Math.max(shared.G.shake, 0.5);
  snd(150, 0.6, "sawtooth", 0.1, 2);
  POWERS[k].use(live);
}
$("powers").addEventListener("click", (e) => {
  const b = (e as TapEvent).target.closest("button");
  if (b) usePower(b.dataset.p!);
});
let powerKey = "";
export function powersUi() {
  const box = $("powers"),
    have = NET.role === "guest" ? [] : Object.keys(POWERS).filter((k) => perk(k));
  box.hidden = !have.length;
  if (have.join() !== powerKey) {
    powerKey = have.join();
    box.innerHTML = have.map((k) => `<button type="button" data-p="${k}" title="${POWERS[k].name}" style="flex: 1; min-width: 0; padding: 8px 2px; font-weight: 700"></button>`).join("");
  }
  for (const b of box.children as HTMLCollectionOf<HTMLButtonElement>) {
    const k = b.dataset.p,
      left = Math.ceil(shared.G.pcd[k!] || 0),
      text = POWERS[k!].icon + (left > 0 ? " " + left + "s" : "");
    if (b.textContent !== text) b.textContent = text;
    b.disabled = left > 0 || !shared.G.running || shared.G.paused || shared.G.over;
  }
}
// TWEAK ME: PETS from the skill tree. every = seconds between each time they help.
const PETS: Record<string, { icon: string; every: number; act: (live: Enemy[]) => unknown; [k: string]: any }> = {
  dog: { icon: "🐶", every: 6, act: (live: Enemy[]) => {
    const e = live.sort((p: Enemy, q: Enemy) => q.d - p.d)[0];
    if (!e) return null;
    if (!power(e, "noslow")) {
      e.d = Math.max(0, e.d - (ET[e.type].boss ? 50 : 160));
      [e.x, e.y] = posAt(e.d);
    }
    return { e, say: "WOOF!" };
  } },
  cat: { icon: "🐱", every: 8, act: () => {
    const n = Math.round((40 + shared.G.wave * 5) * moneyMult());
    payAll(n);
    return { say: "+$" + n };
  } },
  duck: { icon: "🦆", every: 5, act: (live: Enemy[]) => {
    const e = live.sort((p: Enemy, q: Enemy) => q.hp - p.hp)[0];
    if (!e) return null;
    shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 90, c: "255,230,120", life: 0.4, max: 0.4 });
    hit(e, e.max * (ET[e.type].boss ? 0.04 : 0.15));
    return { e, say: "QUACK! 🥚" };
  } },
  babydragon: { icon: "🐉", every: 10, act: (live: Enemy[]) => {
    const front = live.sort((p: Enemy, q: Enemy) => q.d - p.d).slice(0, 5);
    if (!front.length) return null;
    for (const e of front) {
      ignite(e, 10 * shared.G.hpMul, 3);
      hit(e, e.max * (ET[e.type].boss ? 0.03 : 0.1));
    }
    return { e: front[0], say: "🔥" };
  } },
};
function petPos(i: number) {
  return posAt(shared.PLEN * (0.5 + 0.42 * Math.sin(shared.G.t * 0.25 + i * 1.7)));
}
export function skillTick(dt: number) {
  for (const k in shared.G.pcd) if (shared.G.pcd[k] > 0) shared.G.pcd[k] -= dt;
  if (!shared.G.running || NET.role === "guest") return;
  if (upSecret("speed") && (shared.G.tlcd = (shared.G.tlcd ?? 6) - dt) <= 0 && shared.G.en.some((e) => !e.dead)) {
    shared.G.tlcd = 12;
    shared.G.fx.push({ k: "big", s: "⏰ TIME STOP!", life: 1.2, max: 1.2 });
    shared.G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "190,230,255", life: 1, max: 1 });
    for (const e of shared.G.en) if (!e.dead) e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? 1.2 : 2.5);
    snd(300, 0.8, "sine", 0.1, 0.3);
  }
  if (fg("anvil") && (shared.G.anvcd = (shared.G.anvcd ?? 10) - dt) <= 0 && shared.G.en.some((e) => !e.dead)) {
    shared.G.anvcd = 20;
    shared.G.fx.push({ k: "big", s: "⏳ TIME ANVIL!", life: 1.2, max: 1.2 });
    shared.G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "190,230,255", life: 1, max: 1 });
    for (const e of shared.G.en) if (!e.dead) e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? 1 : 3);
    snd(300, 0.8, "sine", 0.1, 0.3);
  }
  if (ST.equip === "moonstone" && (shared.G.moocd = (shared.G.moocd ?? 8) - dt) <= 0 && shared.G.en.some((e) => !e.dead)) {
    shared.G.moocd = 20;
    shared.G.fx.push({ k: "big", s: "🌙 MOONLIGHT!", life: 1.2, max: 1.2 });
    shared.G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "200,200,255", life: 1, max: 1 });
    for (const e of shared.G.en) if (!e.dead && !power(e, "noslow")) { e.slowT = 5; e.slowF = 0.25; }
    snd(500, 0.8, "sine", 0.08, 0.5);
  }
  if (ST.equip === "sunstone" && (shared.G.suncd = (shared.G.suncd ?? 6) - dt) <= 0 && shared.G.en.some((e) => !e.dead)) {
    shared.G.suncd = 15;
    shared.G.fx.push({ k: "big", s: "🌞 SOLAR FLARE!", life: 1.2, max: 1.2 });
    shared.G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "255,200,60", life: 1, max: 1 });
    for (const e of [...shared.G.en]) if (!e.dead) hit(e, e.max * (ET[e.type].boss ? 0.04 : 0.15));
    shared.G.shake = Math.max(shared.G.shake, 0.4);
    snd(120, 0.8, "sawtooth", 0.1, 0.4);
  }
  if (fg("void") && (shared.G.vhcd = (shared.G.vhcd ?? 6) - dt) <= 0 && shared.G.en.some((e) => !e.dead)) {
    shared.G.vhcd = 10;
    shared.G.fx.push({ k: "big", s: "🌌 EVENT HORIZON!", life: 1.2, max: 1.2 });
    for (const e of shared.G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d).slice(0, 10)) {
      shared.G.fx.push({ k: "flash", x: e.x, y: e.y, r: 70, c: "#6a2bd6", life: 0.5, max: 0.5 });
      hit(e, ET[e.type].boss ? e.max * 0.1 : e.max * 1000);
    }
    snd(70, 0.8, "sine", 0.12, 3);
  }
  if (upSecret("coins") && (shared.G.printT = (shared.G.printT || 0) + dt) >= 1) {
    shared.G.printT = 0;
    const n = Math.round((5 + shared.G.wave * 3) * moneyMult());
    payAll(n);
    shared.G.fx.push({ k: "txt", x: 60, y: H - 30, s: "🖨️ +$" + n, life: 0.7, max: 0.7 });
  }
  Object.keys(PETS).forEach((k, i) => {
    if (!perk(k) || (shared.G.petcd[k] = (shared.G.petcd[k] ?? PETS[k].every * 0.5) - dt) > 0) return;
    const live = shared.G.en.filter((e) => !e.dead);
    if (!live.length) return;
    shared.G.petcd[k] = PETS[k].every;
    const res = PETS[k].act(live) as { e?: Enemy; say: string } | null | undefined;
    if (!res) return;
    const [x, y] = petPos(i);
    if (res.e) shared.G.fx.push({ k: "zap", c: "#ffffff", x1: x, y1: y - 30, x2: res.e.x, y2: res.e.y, life: 0.3, max: 0.3 });
    shared.G.fx.push({ k: "txt", x, y: y - 58, s: res.say, life: 1, max: 1 });
  });
}
export function drawPets() {
  if (shared.G.over || (!shared.G.running && !shared.G.wave && !shared.G.tw.length)) return;
  Object.keys(PETS).forEach((k, i) => {
    if (!perk(k)) return;
    const [x, y] = petPos(i),
      hop = Math.abs(Math.sin(shared.G.t * 6 + i)) * 10;
    cx.save();
    cx.globalAlpha = 1;
    cx.fillStyle = "rgba(0,0,0,.2)";
    cx.beginPath();
    cx.ellipse(x, y - 8, 17, 6, 0, 0, 7);
    cx.fill();
    cx.font = "38px sans-serif";
    cx.textAlign = "center";
    cx.fillStyle = "#000";
    cx.fillText(PETS[k].icon, x, y - 16 - hop);
    cx.restore();
  });
}
