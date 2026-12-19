import type { Enemy, Stats, Tower } from "../types";
import {
  BAKERY_FUSIONS,
  ET,
  MAXL,
  ST,
  TIER5,
  TT,
  ULTIMATE,
  chill,
  hit,
  ignite,
  moneyMult,
  odyUp,
  payAll,
  poison,
  posAt,
  power,
  questTick,
  saveStats,
  shared,
  snd,
} from "../game";

// TWEAK ME: TIER 5 SYNERGIES. Put two particular tier 5 gadgets close together and both get a secret bonus!
// Super mode always has the super powers. In Sandbox you switch them on with a button.
export const isSuper = () => shared.modeKey === "super" || (shared.modeKey === "sandbox" && !!shared.G && !!shared.G.superOn);
export const SYN_RANGE = 300; // how close they must be
const SYNERGIES: { pair: string[]; name: string; up: Record<string, (s: Stats) => void> }[] = [
  { pair: ["pepper power", "lasertower power"], name: "Armageddon",
    up: { "pepper power": (s: Stats) => { s.meteors = 16; s.t5mul = 1.6; }, "lasertower power": (s: Stats) => { s.every = 5; s.t5mul = 1.6; } } },
  { pair: ["pepper speed", "freezer speed"], name: "Frozen Time",
    up: { "pepper speed": (s: Stats) => { s.iceAge = 0.5; s.beam *= 2; s.blast *= 2; }, "freezer speed": (s: Stats) => { s.haste = 0.6; } } },
  { pair: ["freezer power", "toaster power"], name: "Baked Alaska",
    up: { "freezer power": (s: Stats) => { s.every = 6; s.t5mul = 1.5; s.iceAge = 0.4; }, "toaster power": (s: Stats) => { s.every = 6; s.t5mul = 1.5; } } },
  { pair: ["micro power", "toaster speed"], name: "Dinner Rush",
    up: { "micro power": (s: Stats) => { s.cookN = 5; s.cookPay = 40; }, "toaster speed": (s: Stats) => { s.every = 2; s.burnToast = true; } } },
  { pair: ["micro speed", "fork speed"], name: "Money Machine",
    up: { "micro speed": (s: Stats) => { s.roundCoins = 6000; s.roundCookies = 50; s.money = 0.5; }, "fork speed": (s: Stats) => { s.scam = 3; } } },
  { pair: ["fork power", "lasertower speed"], name: "Singularity",
    up: { "fork power": (s: Stats) => { s.every = 5; s.pullHurt = 0.1; }, "lasertower speed": (s: Stats) => { s.dmg = 28; s.directions = 40; } } },
];
// TWEAK ME: COMBOS, like Plants vs Zombies Fusion! There are three ways to switch one on:
//   🤝 BUDDIES: two particular gadgets (upgraded at least once) close together each get a bonus.
//   👥 SQUADS: three or more of the SAME gadget close together all shoot faster.
//   💥 REACTIONS: a gummy hit by two things at once (burning + slowed, and so on) blows up. No placing needed!
const BUDDY_RANGE = 170; // how close buddies must be
const SQUAD_RANGE = 220; // how close a squad must be
const BUDDIES: { pair: string[]; name: string; icon: string; note: string; up: Record<string, (s: Stats) => unknown> }[] = [
  { pair: ["pepper", "toaster"], name: "Breakfast Club", icon: "🥞", note: "Pepper shots +25% damage, toast splash +20%", up: { pepper: (s: Stats) => (s.dmg *= 1.25), toaster: (s: Stats) => (s.splash = (s.splash || 0) * 1.2) } },
  { pair: ["pepper", "freezer"], name: "Chilli Ice Cream", icon: "🍨", note: "Pepper shots chill gummies, Ice Tray hits 50% harder", up: { pepper: (s: Stats) => (s.slow = Math.min(s.slow || 1, 0.7)), freezer: (s: Stats) => (s.dmg *= 1.5) } },
  { pair: ["toaster", "micro"], name: "Toasty Oven", icon: "🔥", note: "Toast sets gummies on fire, Microwave shoots 15% faster", up: { toaster: (s: Stats) => (s.burn = Math.max(s.burn || 0, s.dmg * 0.3)), micro: (s: Stats) => (s.rate *= 0.85) } },
  { pair: ["freezer", "micro"], name: "Frozen Dinner", icon: "🍱", note: "Microwave +25% damage, Ice Tray +15% range", up: { micro: (s: Stats) => (s.dmg *= 1.25), freezer: (s: Stats) => (s.range *= 1.15) } },
  { pair: ["toaster", "freezer"], name: "Frosted Toast", icon: "🍞", note: "Toast hits 30% harder, Ice Tray freezes a bit more", up: { toaster: (s: Stats) => (s.dmg *= 1.3), freezer: (s: Stats) => (s.slow = (s.slow || 0.6) * 0.85) } },
  { pair: ["fork", "bakery"], name: "Piggy Bank", icon: "🐷", note: "Fork grabs 50% more coins, Bakery bakes 25% more", up: { fork: (s: Stats) => (s.steal *= 1.5), bakery: (s: Stats) => (s.income = (s.income || 0) * 1.25) } },
  { pair: ["fork", "lasertower"], name: "Magnet Beam", icon: "🧲", note: "Laser hits 30% harder, Fork yanks 1 more gummy", up: { lasertower: (s: Stats) => (s.dmg *= 1.3), fork: (s: Stats) => (s.pulls += 1) } },
  { pair: ["blender", "freezer"], name: "Slushie", icon: "🥤", note: "Blender slows gummies, Ice Tray +50% damage", up: { blender: (s: Stats) => (s.slow = Math.min(s.slow || 1, 0.5)), freezer: (s: Stats) => (s.dmg *= 1.5) } },
  { pair: ["blender", "bakery"], name: "Smoothie Bar", icon: "🍓", note: "Blender +20% damage, Bakery bakes 30% more", up: { blender: (s: Stats) => (s.dmg *= 1.2), bakery: (s: Stats) => (s.income = (s.income || 0) * 1.3) } },
  { pair: ["toaster", "bakery"], name: "Fresh Batch", icon: "🥖", note: "Toast hits 25% harder, Bakery bakes 25% more", up: { toaster: (s: Stats) => (s.dmg *= 1.25), bakery: (s: Stats) => (s.income = (s.income || 0) * 1.25) } },
  { pair: ["pepper", "lasertower"], name: "Sniper Nest", icon: "🎯", note: "Both see 25% further", up: { pepper: (s: Stats) => (s.range *= 1.25), lasertower: (s: Stats) => (s.range *= 1.25) } },
  { pair: ["micro", "lasertower"], name: "Power Surge", icon: "⚡", note: "Both shoot 15% faster", up: { micro: (s: Stats) => (s.rate *= 0.85), lasertower: (s: Stats) => (s.rate *= 0.85) } },
];
// base gadgets only (not fusions): the ones that can be buddies and squads
export const comboOk = (t: Tower) => !t.parts && !TT[t.type].mix && t.lvl >= 1 && t.x !== undefined;
// who is buddies with who right now (looked at again a couple of times a second)
export function combosOf(t: Tower) {
  if (!shared.G || !comboOk(t)) return { buddies: [], squad: 0 };
  if (!shared.G.cmb || shared.G.cmbAt < shared.G.t - 0.4 || shared.G.cmbN !== shared.G.tw.length) {
    shared.G.cmb = new Map();
    shared.G.cmbAt = shared.G.t;
    shared.G.cmbN = shared.G.tw.length;
  }
  let c = shared.G.cmb.get(t.id);
  if (!c) {
    c = { buddies: [], squad: 0 };
    for (const o of shared.G.tw) {
      if (o === t || !comboOk(o)) continue;
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (d <= BUDDY_RANGE) {
        const b = BUDDIES.find((b) => b.pair.includes(t.type) && b.pair.includes(o.type) && t.type !== o.type);
        if (b && !c.buddies.some((x: any) => x.b === b)) c.buddies.push({ b, other: o });
      }
      if (o.type === t.type && d <= SQUAD_RANGE) c.squad++;
    }
    c.squad = c.squad >= 2 ? Math.min(c.squad + 1, 5) : 0; // 3 or more of the same gadget
    shared.G.cmb.set(t.id, c);
  }
  return c;
}
// the combos shown in the gadget popup: the ones that are on, and ideas for the ones that could be
export function comboNote(t: Tower) {
  if (t.parts || TT[t.type].mix) return "";
  const c = combosOf(t),
    on = c.buddies.map(({ b, other }: any) => `<p class="upn">${b.icon} <b>${b.name}</b> with ${TT[other.type].name}<br><small>${b.note}</small></p>`);
  if (c.squad) on.push(`<p class="upn">👥 <b>Squad of ${c.squad}</b><br><small>All ${TT[t.type].name}s nearby shoot ${Math.round((1 - Math.max(0.7, 1 - 0.08 * (c.squad - 1))) * 100)}% faster</small></p>`);
  if (on.length) return on.join("");
  const ideas = BUDDIES.filter((b) => b.pair.includes(t.type)).map((b) => TT[b.pair.find((k) => k !== t.type)!].name + " (" + b.name + ")");
  return t.lvl < 1 ? "" : `<p class="hint">🤝 Combo ideas: put it within a few steps of ${ideas.join(", ")}, or 3 ${TT[t.type].name}s together.</p>`;
}
export function applyCombos(t: Tower, s: Stats) {
  const c = combosOf(t);
  for (const { b } of c.buddies) if (b.up[t.type]) b.up[t.type](s);
  if (c.squad && s.rate) s.rate *= Math.max(0.7, 1 - 0.08 * (c.squad - 1)); // 3 = 16% faster, 5 = 30% faster
}
// 💥 REACTIONS: two things on one gummy at the same time
const REACTIONS = [
  // TWEAK ME: ELEMENT COMBOS! Wet (Hose), Electric (Microwave zaps), Windy (Blender spin), Burning, Cold. Two at once = boom. splash = how far it reaches, pct = how much health it takes.
  // TRIPLE combos (three things at once) come first, so they win!
  { name: "THUNDERSTORM!", big: true, color: "#fff27a", has: (e: Enemy) => e.wetT > 0 && e.shockT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { e.wetT = 0; s.splash = 200; s.pct = 0.15; } },
  { name: "INFERNO!", big: true, color: "#ff3b1f", has: (e: Enemy) => e.burnT > 0 && e.windT > 0 && e.toxT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 170; s.pct = 0.12; s.spread = 1; s.poisonAll = 1; } },
  // plasma, coin and poison combos
  { name: "GLASS!", color: "#e6b3ff", has: (e: Enemy) => e.meltT > 0 && e.slowT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 90; s.pct = 0.06; s.stunAll = 1.5; } },
  { name: "SHORT CIRCUIT!", color: "#d98cff", has: (e: Enemy) => e.meltT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 130; s.pct = 0.09; } },
  { name: "SLIME SLIDE!", color: "#b95cff", has: (e: Enemy) => e.meltT > 0 && e.wetT > 0, fx: (e: Enemy, s: Stats) => { e.wetT = 0; s.splash = 120; s.pct = 0.04; s.setback = 120; s.pushAll = 1; } },
  { name: "GOO TORNADO!", color: "#c22bff", has: (e: Enemy) => e.meltT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 150; s.pct = 0.06; s.setback = 70; s.pushAll = 1; } },
  { name: "MUTATION!", color: "#a6ff4d", has: (e: Enemy) => e.meltT > 0 && e.sickT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 120; s.pct = 0.09; s.poisonAll = 1; } },
  { name: "LIQUID GOLD!", color: "#ffb8f0", has: (e: Enemy) => e.goldT > 0 && e.meltT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 90; s.pct = 0.07; s.pay = 12; } },
  { name: "DIRTY MONEY!", color: "#c9d42a", has: (e: Enemy) => e.goldT > 0 && e.sickT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 90; s.pct = 0.05; s.pay = 10; s.poisonAll = 1; } },
  { name: "MONEY LAUNDERING!", color: "#8fe8ff", has: (e: Enemy) => e.goldT > 0 && e.wetT > 0, fx: (e: Enemy, s: Stats) => { e.wetT = 0; s.splash = 70; s.pct = 0.03; s.pay = 20; } },
  { name: "CHA-CHING!", color: "#ffe14a", has: (e: Enemy) => e.goldT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 110; s.pct = 0.06; s.pay = 10; } },
  { name: "MOLTEN GOLD!", color: "#ff9d1f", has: (e: Enemy) => e.goldT > 0 && e.burnT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 90; s.pct = 0.08; s.pay = 8; } },
  { name: "COLD CASH!", color: "#cdeeff", has: (e: Enemy) => e.goldT > 0 && e.slowT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 60; s.pct = 0.04; s.pay = 10; s.stunAll = 1; } },
  { name: "SUPER SNEEZE!", color: "#d6ff3d", has: (e: Enemy) => e.sickT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 140; s.pct = 0.07; s.poisonAll = 1; } },
  { name: "SNOT BOMB!", color: "#7ddc1f", has: (e: Enemy) => e.sickT > 0 && e.wetT > 0, fx: (e: Enemy, s: Stats) => { e.wetT = 0; s.splash = 160; s.pct = 0.06; s.poisonAll = 1; } },
  { name: "AIRBORNE!", color: "#b9f27a", has: (e: Enemy) => e.sickT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 200; s.pct = 0.03; s.poisonAll = 1; } },
  { name: "FEVER!", color: "#ff7a4d", has: (e: Enemy) => e.sickT > 0 && e.burnT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 70; s.pct = 0.1; } },
  { name: "MAN FLU!", color: "#9fe8c4", has: (e: Enemy) => e.sickT > 0 && e.slowT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 90; s.pct = 0.04; s.stunAll = 2; } },
  { name: "BIG ZAP!", color: "#ffe94d", has: (e: Enemy) => e.wetT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { e.wetT = 0; s.splash = 130; s.pct = 0.09; } },
  { name: "FIRESTORM!", color: "#ff6a1f", has: (e: Enemy) => e.burnT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 110; s.pct = 0.06; s.spread = 1; } },
  { name: "TIDAL WAVE!", color: "#3fa7ff", has: (e: Enemy) => e.wetT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { e.wetT = 0; s.splash = 120; s.pct = 0.04; s.setback = 90; s.pushAll = 1; } },
  { name: "SUPERCONDUCTOR!", color: "#b8f2ff", has: (e: Enemy) => e.slowT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 110; s.pct = 0.04; s.stunAll = 1.2; } },
  { name: "BLIZZARD!", color: "#dff6ff", has: (e: Enemy) => e.slowT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 140; s.pct = 0.03; s.chillAll = 1; } },
  { name: "STINK CLOUD!", color: "#9be22d", has: (e: Enemy) => e.toxT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 130; s.pct = 0.04; s.poisonAll = 1; } },
  { name: "PLASMA!", color: "#ff7ad9", has: (e: Enemy) => e.burnT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 60; s.pct = 0.12; } },
  { name: "TOXIC SHOCK!", color: "#c6ff4d", has: (e: Enemy) => e.toxT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 80; s.pct = 0.05; s.pay = 6; } },
  { name: "ACID RAIN!", color: "#7fe03a", has: (e: Enemy) => e.wetT > 0 && e.toxT > 0, fx: (e: Enemy, s: Stats) => { e.wetT = 0; s.splash = 120; s.pct = 0.05; s.poisonAll = 1; } },
  { name: "SLEEPING GAS!", color: "#b69cff", has: (e: Enemy) => e.toxT > 0 && e.stunT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 90; s.pct = 0.04; s.stunAll = 1.5; } },
  { name: "DIZZY SPIN!", color: "#ffd23f", has: (e: Enemy) => e.stunT > 0 && e.windT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 90; s.pct = 0.03; s.setback = 110; s.pushAll = 1; } },
  { name: "STEAM!", color: "#e8f8ff", has: (e: Enemy) => e.burnT > 0 && e.slowT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 55; s.pct = 0.05; } },
  { name: "TOXIC BLAZE!", color: "#8dff2f", has: (e: Enemy) => e.burnT > 0 && e.toxT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 70; s.pct = 0.07; } },
  { name: "FLASH FRY!", color: "#ffb02e", has: (e: Enemy) => e.burnT > 0 && e.stunT > 0, fx: (e: Enemy, s: Stats) => { s.pay = 4; s.pct = 0.06; } },
  { name: "CRYO ROT!", color: "#7df9ff", has: (e: Enemy) => e.toxT > 0 && e.slowT > 0, fx: (e: Enemy, s: Stats) => { s.setback = 60; s.pct = 0.04; } },
  { name: "OVERLOAD!", color: "#ffffff", has: (e: Enemy) => e.stunT > 0 && e.shockT > 0, fx: (e: Enemy, s: Stats) => { s.splash = 100; s.pct = 0.1; s.stunAll = 1; } },
  { name: "ICE CRACK!", color: "#aee7ff", has: (e: Enemy) => e.slowT > 0 && e.stunT > 0, fx: (e: Enemy, s: Stats) => { s.pct = 0.06; } },
];
const COMBO_COINS = 2;
export const COMBO_HELP: Record<string, string> = {
  "THUNDERSTORM!": "💧+⚡+🌪️ Wet + Electric + Wind",
  "INFERNO!": "🔥+🌪️+☠️ Burning + Wind + Poison",
  "GLASS!": "🟣+🧊 Melting + Cold",
  "SHORT CIRCUIT!": "🟣+⚡ Melting + Electric",
  "SLIME SLIDE!": "🟣+💧 Melting + Wet",
  "GOO TORNADO!": "🟣+🌪️ Melting + Wind",
  "MUTATION!": "🟣+🤢 Melting + Sick",
  "LIQUID GOLD!": "💰+🟣 Coin + Melting",
  "DIRTY MONEY!": "💰+🤢 Coin + Sick",
  "MONEY LAUNDERING!": "💰+💧 Coin + Wet",
  "CHA-CHING!": "💰+⚡ Coin + Electric",
  "MOLTEN GOLD!": "💰+🔥 Coin + Burning",
  "COLD CASH!": "💰+🧊 Coin + Cold",
  "SUPER SNEEZE!": "🤢+⚡ Sick + Electric",
  "SNOT BOMB!": "🤢+💧 Sick + Wet",
  "AIRBORNE!": "🤢+🌪️ Sick + Wind",
  "FEVER!": "🤢+🔥 Sick + Burning",
  "MAN FLU!": "🤢+🧊 Sick + Cold",
  "BIG ZAP!": "💧+⚡ Wet + Electric",
  "FIRESTORM!": "🔥+🌪️ Burning + Wind",
  "TIDAL WAVE!": "💧+🌪️ Wet + Wind",
  "SUPERCONDUCTOR!": "🧊+⚡ Cold + Electric",
  "BLIZZARD!": "🧊+🌪️ Cold + Wind",
  "STINK CLOUD!": "☠️+🌪️ Poison + Wind",
  "PLASMA!": "🔥+⚡ Burning + Electric",
  "TOXIC SHOCK!": "☠️+⚡ Poison + Electric",
  "ACID RAIN!": "💧+☠️ Wet + Poison",
  "SLEEPING GAS!": "☠️+🥶 Poison + Frozen",
  "DIZZY SPIN!": "🥶+🌪️ Frozen + Wind",
  "STEAM!": "🔥+🧊 Burning + Cold",
  "TOXIC BLAZE!": "🔥+☠️ Burning + Poison",
  "FLASH FRY!": "🔥+🥶 Burning + Frozen",
  "CRYO ROT!": "☠️+🧊 Poison + Cold",
  "OVERLOAD!": "🥶+⚡ Frozen + Electric",
  "ICE CRACK!": "🧊+🥶 Cold + Frozen",
};
export function reactions(e: Enemy) {
  if (e.dead || e.reactCd > shared.G.t) return;
  const r = REACTIONS.find((x) => x.has(e));
  if (!r) return;
  e.reactCd = shared.G.t + 2.5;
  const s: Record<string, any> = {};
  r.fx(e, s as Stats);
  // TWEAK ME: coins you win for every combo (triple combos give 5 times more!)
  const bonus = Math.round(COMBO_COINS * (r.big ? 5 : 1) * moneyMult());
  payAll(bonus);
  ST.combos = ST.combos || {};
  if (!ST.combos[r.name]) {
    shared.G.fx.push({ k: "big", s: "📖 NEW COMBO: " + r.name, life: 2, max: 2 });
    ST.combos[r.name] = 0;
    saveStats();
  }
  ST.combos[r.name]++;
  questTick("combos");
  if (r.big) {
    shared.G.shake = Math.max(shared.G.shake, 0.5);
    shared.G.fx.push({ k: "big", s: r.name, life: 1, max: 1 });
    shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 220, c: "255,240,120", life: 0.6, max: 0.6 });
    snd(120, 0.4, "sawtooth", 0.06, 0.3);
  }
  const boss = ET[e.type].boss;
  const dmg = Math.max(e.max * s.pct * (boss ? 0.4 : 1), 6 * shared.G.hpMul);
  shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: s.splash || 40, c: "255,255,255", life: 0.4, max: 0.4 });
  shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 18, s: r.name + " +$" + bonus, life: 0.9, max: 0.9 });
  if (s.splash) for (const o of shared.G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) hit(o, dmg * 0.5);
  if (s.spread) for (const o of shared.G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) ignite(o, e.burnD || 4, 3); // fire spreads!
  if (s.pushAll) for (const o of shared.G.en) if (o !== e && !o.dead && !power(o, "noslow") && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) { o.d = Math.max(0, o.d - s.setback * 0.6); [o.x, o.y] = posAt(o.d); }
  if (s.stunAll) for (const o of shared.G.en) if (!o.dead && !ET[o.type].boss && !power(o, "noslow") && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) o.stunT = Math.max(o.stunT || 0, s.stunAll);
  if (s.chillAll) for (const o of shared.G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) chill(o, 0.4);
  if (s.poisonAll) for (const o of shared.G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) poison(o, e.toxD || 3, e.weak || 1.2, 3);
  if (s.pay) payAll(s.pay * moneyMult());
  if (s.setback && !power(e, "noslow")) {
    e.d = Math.max(0, e.d - s.setback);
    [e.x, e.y] = posAt(e.d);
  }
  hit(e, dmg);
}
export const t5Key = (t: Tower) => t.type + " " + t.path;
// which synergies are switched on for this gadget right now
export function synergiesOf(t: Tower) {
  if (!shared.G || t.lvl < 5 || t.x === undefined || !tier5Of(t)) return [];
  const k = t5Key(t),
    out = [];
  for (const syn of SYNERGIES) {
    const other = syn.pair[0] === k ? syn.pair[1] : syn.pair[1] === k ? syn.pair[0] : null;
    if (!other) continue;
    const o = shared.G.tw.find((x) => x !== t && x.lvl >= 5 && t5Key(x) === other && Math.hypot(x.x - t.x, x.y - t.y) <= SYN_RANGE);
    if (o) out.push({ syn, other: o });
  }
  return out;
}
export const synNote = (key: string) => {
  const syn = SYNERGIES.find((x) => x.pair.includes(key));
  if (!syn) return "";
  const [type, path] = syn.pair.find((k) => k !== key)!.split(" ");
  return " ⭐ Put it within " + SYN_RANGE + "px of " + TIER5[type][path].name + " to make " + syn.name + "!";
};
export const tier5Of = (t: Tower) => (isSuper() && t.path && TIER5[t.type] ? TIER5[t.type][t.path] : null);
export const maxLvl = (t: Tower) =>
  tier5Of(t) ? 5 :
  odyUp(t) ? 4 :
  t.type === "bakery" || BAKERY_FUSIONS.includes(t.type) || t.type === "annihilator" || t.type === "wheatfarm" || t.type === "antarctica" || t.type === "godthunder" ||
  (ULTIMATE[t.type] && (!t.path || ULTIMATE[t.type][t.path]))
    ? 4
    : MAXL;
// Only one of each super upgrade at a time.
const castleTaken0 = (t: Tower) =>
  !!ULTIMATE[t.type] &&
  t.lvl === 3 &&
  shared.G.tw.some(
    (o) => o !== t && o.type === t.type && o.lvl > 3 && o.path === t.path,
  );
export const castleTaken = (t: Tower) =>
  castleTaken0(t) ||
  (!!tier5Of(t) && t.lvl === 4 && shared.G.tw.some((o) => o !== t && o.type === t.type && o.lvl > 4 && o.path === t.path));
