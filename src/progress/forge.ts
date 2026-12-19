import type { Materials } from "../types";
import {
  SKILL_PATHS,
  ST,
  saveStats,
  shared,
} from "../game";

// 🔥 ASCENSION and the FORGE. Max out your upgrades and skill tree, pay ASCEND_COST, and the Forge takes over.
// TWEAK ME: the materials. w = how common (bigger = more common). Each win gives one.
export const ASCEND_COST = 100000;
export const MATS = [
  { id: "iron", icon: "⚪", name: "Iron", w: 4000, low: true },
  { id: "copper", icon: "🟤", name: "Copper", w: 2500, low: true },
  // the common stuff. It never shows up in the main roll (w: 0), only in the bonus drops
  { id: "coal", icon: "⬛", name: "Coal", w: 0, low: true },
  { id: "tin", icon: "🔘", name: "Tin", w: 0, low: true },
  { id: "clay", icon: "🟫", name: "Clay", w: 0, low: true },
  { id: "lead", icon: "🔩", name: "Lead", w: 0, low: true },
  { id: "flint", icon: "🪨", name: "Flint", w: 0, low: true },
  { id: "salt", icon: "🧂", name: "Salt", w: 0, low: true },
  { id: "bronze", icon: "🟧", name: "Bronze", w: 0, low: true },
  { id: "sulfur", icon: "🟨", name: "Sulfur", w: 0, low: true },
  { id: "quartz", icon: "🤍", name: "Quartz", w: 600 },
  { id: "obsidian", icon: "⚫", name: "Obsidian", w: 500 },
  { id: "ruby", icon: "🔴", name: "Ruby", w: 700 },
  { id: "sapphire", icon: "🔵", name: "Sapphire", w: 700 },
  { id: "emerald", icon: "🟢", name: "Emerald", w: 700 },
  { id: "amethyst", icon: "💜", name: "Amethyst", w: 500 },
  { id: "topaz", icon: "🟠", name: "Topaz", w: 400 },
  { id: "diamond", icon: "💎", name: "Diamond", w: 300 },
  { id: "opal", icon: "🌈", name: "Opal", w: 200 },
  { id: "moonstone", icon: "🌙", name: "Moonstone", w: 120 },
  { id: "sunstone", icon: "🌞", name: "Sunstone", w: 40 },
  { id: "void", icon: "🌌", name: "Void Shard", w: 60 },
  { id: "star", icon: "⭐", name: "Star Core", w: 2 }, // about 1 win in 5,000
];
// TWEAK ME: CRYSTALS. You craft one from 3 of the same gem (plus bank money). You can only EQUIP one at a time.
export const CRYSTAL_GEMS = 3; // how many gems it takes to craft a crystal
export const CRYSTALS = [
  { id: "quartz", name: "Quartz Clock Crystal", cost: 15000, desc: "Gadgets shoot 40% faster" },
  { id: "ruby", name: "Ruby Crystal", cost: 20000, desc: "Every hit sets gummies on fire (hot!). Burning gummies take 30% extra damage from everything" },
  { id: "sapphire", name: "Sapphire Crystal", cost: 20000, desc: "Every hit chills gummies hard, and chilled gummies take 25% extra damage. 10% of hits freeze a gummy solid for 1.5 seconds" },
  { id: "emerald", name: "Emerald Crystal", cost: 20000, desc: "Every hit makes gummies badly sick and it spreads fast. Sick gummies take 25% extra damage" },
  { id: "obsidian", name: "Obsidian Crystal", cost: 20000, desc: "Gadgets hit 60% harder, and bosses take another 25% on top" },
  { id: "amethyst", name: "Amethyst Crystal", cost: 25000, desc: "+30% crit chance, and crits hit 12 times harder" },
  { id: "topaz", name: "Topaz Crystal", cost: 25000, desc: "You earn DOUBLE coins in every game" },
  { id: "diamond", name: "Diamond Crystal", cost: 40000, desc: "Start every game with 80 more cookies, get 5 back after every wave, and the first 3 gummies each wave that escape eat nothing", perk: { startCookies: 80, restock: 5, lid: 1 } },
  { id: "opal", name: "Opal Crystal", cost: 40000, desc: "Gadgets hit 25% harder, shoot 25% faster, AND you earn 25% more coins" },
  { id: "moonstone", name: "Moonstone Crystal", cost: 60000, desc: "Every 20 seconds, moonlight slows EVERY gummy on the map to a crawl for 5 seconds" },
  { id: "sunstone", name: "Sunstone Crystal", cost: 80000, desc: "Every 15 seconds a solar flare burns EVERY gummy on the map for 15% of its health (bosses 4%)" },
];
// TWEAK ME: what you can forge. cost = bank money, mats = materials it uses up. You can only forge each once.
export const FORGE: { id: string; name: string; cost: number; mats: Materials; [extra: string]: any }[] = [
  { id: "ironfists", icon: "👊", name: "Iron Fists", cost: 3000, mats: { iron: 5 }, desc: "All gadgets hit 60% harder" },
  { id: "copperwire", icon: "🔌", name: "Copper Wiring", cost: 3000, mats: { copper: 5 }, desc: "All gadgets shoot 60% faster" },
  { id: "coppercoins", icon: "🪙", name: "Copper Coins", cost: 8000, mats: { copper: 8 }, desc: "Start every game with 2000 more coins", perk: { startCoins: 2000 } },
  { id: "steeljar", icon: "🫙", name: "Steel Jar", cost: 8000, mats: { iron: 6, copper: 3 }, desc: "Start every game with 60 more cookies and get 3 back after every wave", perk: { startCookies: 60, restock: 3 } },
  { id: "prospector", icon: "⛏️", name: "Prospector", cost: 5000, mats: { iron: 3, copper: 3 }, desc: "PASSIVE: every win has a 40% chance to give you a second material" },
  { id: "luckyminer", icon: "🍀", name: "Lucky Miner", cost: 10000, mats: { copper: 5, quartz: 1 }, desc: "PASSIVE: everything better than copper turns up 3 times as often in your wins" },
  { id: "smelter", icon: "🏭", name: "Smelter", cost: 15000, mats: { iron: 10, copper: 10 }, desc: "PASSIVE: get $150 extra after every wave", perk: { waveCoins: 150 } },
  { id: "blades", icon: "⚔️", name: "Forged Blades", cost: 30000, mats: { iron: 15, copper: 8, obsidian: 1 }, desc: "All gadgets reach 40% further and hit bosses 50% harder", perk: { range: 0.4, slayer: 1 } },
  { id: "bossbane", icon: "👹", name: "Boss Bane", cost: 40000, mats: { obsidian: 3, iron: 10 }, desc: "Bosses take DOUBLE damage and walk 25% slower", perk: { fright: 1 } },
  { id: "gravity", icon: "🧲", name: "Gravity Well", cost: 50000, mats: { moonstone: 1, iron: 10 }, desc: "Every gummy on the map walks 20% slower, always" },
  { id: "anvil", icon: "⏳", name: "Time Anvil", cost: 120000, mats: { void: 1, moonstone: 1 }, desc: "Every 20 seconds TIME STOPS: every gummy freezes for 3 seconds (bosses for 1)" },
  { id: "void", icon: "🌌", name: "Event Horizon", cost: 100000, mats: { void: 1 }, desc: "Every 10 seconds a black hole swallows the 10 gummies closest to the jar (bosses lose a tenth of their health)" },
  { id: "tinwhistle", icon: "🎺", name: "Tin Whistle", cost: 1500, mats: { tin: 6, coal: 3 }, desc: "Milk Flood comes back 30% sooner", perk: { milk: 0.3 } },
  { id: "haggler", icon: "🧂", name: "Haggler Salt", cost: 1500, mats: { salt: 6 }, desc: "All gadgets cost 8% less", perk: { discount: 0.08 } },
  { id: "flintaxe", icon: "🪓", name: "Flint Axe", cost: 2000, mats: { flint: 6, iron: 4 }, desc: "All gadgets reach 10% further", perk: { range: 0.1 } },
  { id: "claybricks", icon: "🧱", name: "Clay Bricks", cost: 2000, mats: { clay: 6, coal: 4 }, desc: "Selling a gadget gives back 85% instead of 70%", perk: { sell: 0.15 } },
  { id: "leadpipe", icon: "🔧", name: "Lead Pipe", cost: 2000, mats: { lead: 8, iron: 4 }, desc: "Armour does nothing. Armoured gummies take full damage", perk: { pierce: 1 } },
  { id: "bronzecoin", icon: "🪙", name: "Bronze Coin", cost: 2000, mats: { bronze: 6 }, desc: "Get $60 extra after every wave", perk: { waveCoins: 60 } },
  { id: "copperkettle", icon: "🫖", name: "Copper Kettle", cost: 2500, mats: { copper: 6, clay: 3 }, desc: "Gummies drop 10% more coins", perk: { money: 0.1 } },
  { id: "sulfurmatch", icon: "🔥", name: "Sulfur Match", cost: 2500, mats: { sulfur: 6 }, desc: "Gummy Thieves cannot steal a single coin", perk: { alarm: 1 } },
  { id: "coalminer", icon: "⛏️", name: "Coal Miner", cost: 2500, mats: { coal: 6, tin: 3 }, desc: "Every gummy you pop has a 1 in 200 chance to win a jackpot", perk: { lottery: 1 } },
  { id: "ironrations", icon: "🥫", name: "Iron Rations", cost: 2500, mats: { iron: 8, salt: 4 }, desc: "Get 2 cookies back after every wave", perk: { restock: 2 } },
  { id: "tincan", icon: "🥫", name: "Tin Can Phone", cost: 2500, mats: { tin: 4, flint: 4 }, desc: "Rerolls in the modifier shop cost half", perk: { cheapreroll: 1 } },
  { id: "saltedfish", icon: "🐟", name: "Salted Fish", cost: 2500, mats: { salt: 4, clay: 4 }, desc: "The first reroll in every modifier shop is free", perk: { freereroll: 1 } },
  { id: "flintlock", icon: "🔫", name: "Flint Lock", cost: 3000, mats: { flint: 8, lead: 4 }, desc: "Any gummy (not bosses) that drops under 10% health just pops", perk: { exec: 1 } },
  { id: "bronzeshield", icon: "🛡️", name: "Bronze Shield", cost: 3000, mats: { bronze: 6, lead: 4 }, desc: "The first 3 gummies each wave that escape eat NOTHING", perk: { lid: 1 } },
  { id: "coaldust", icon: "🌑", name: "Coal Dust", cost: 3000, mats: { coal: 8, sulfur: 3 }, desc: "After every wave you earn 3% interest on your coins (up to $1000)", perk: { interest: 1 } },
  { id: "claygnome", icon: "🧙", name: "Clay Gnome", cost: 1500, mats: { clay: 4, copper: 4 }, desc: "All gadgets hit 8% harder", perk: { dmg: 0.08 } },
  { id: "lucky", icon: "🍀", name: "Lucky Penny", cost: 2000, mats: { copper: 3, flint: 2 }, desc: "Every gadget you place has a 20% chance to be a CRIT and cost half price", perk: { critbuy: 1 } },
  { id: "oops", icon: "🙊", name: "Oopsie Salt", cost: 2500, mats: { salt: 3, tin: 3 }, desc: "Every upgrade has a 15% chance to be completely free", perk: { freeup: 1 } },
  { id: "tinarmor", icon: "🔘", name: "Tin Armour", cost: 2000, mats: { tin: 8 }, desc: "Start every game with 30 more cookies and get 1 back after every wave", perk: { startCookies: 30, restock: 1 } },
  { id: "claypot", icon: "🟫", name: "Clay Pot", cost: 2000, mats: { clay: 8 }, desc: "Start every game with 1000 more coins", perk: { startCoins: 1000 } },
  { id: "coalfire", icon: "⬛", name: "Coal Fire", cost: 3000, mats: { coal: 10 }, desc: "All gadgets hit 20% harder" },
  { id: "leadboots", icon: "🔩", name: "Lead Boots", cost: 3000, mats: { lead: 10 }, desc: "Every gummy walks 10% slower" },
  { id: "flintsparks", icon: "🪨", name: "Flint Sparks", cost: 3000, mats: { flint: 8 }, desc: "+10% crit chance" },
  { id: "saltshaker", icon: "🧂", name: "Salty Coins", cost: 3000, mats: { salt: 8 }, desc: "You earn 20% more coins" },
  { id: "bronzeage", icon: "🟧", name: "Bronze Age", cost: 4000, mats: { bronze: 8, tin: 4 }, desc: "All gadgets shoot 20% faster" },
  { id: "sulfurbomb", icon: "🟨", name: "Sulfur Bombs", cost: 4000, mats: { sulfur: 8, coal: 4 }, desc: "Every 10th gummy you pop explodes and hurts its friends", perk: { boom: 1.5 } },
  { id: "star", icon: "⭐", name: "STAR FORGED", cost: 1000000, mats: { star: 1 }, desc: "Gadgets hit 6 times as hard and shoot 3 times as fast, and you earn 3 times the coins. FOREVER" },
];
// crystals used to be plain forge items: anyone who already forged one keeps it, as a crystal
ST.crystals = ST.crystals || {};
ST.equip = ST.equip || "";
for (const id of ["ruby", "sapphire", "emerald", "amethyst", "topaz", "diamond"])
  if (ST.forge && ST.forge[id]) {
    ST.crystals[id] = 1;
    delete ST.forge[id];
    ST.equip = ST.equip || id;
  }
ST.mats = ST.mats || {};
ST.forge = ST.forge || {};
export const fg = (id: string) => !!ST.forge[id];
export const ascMul = () => 1 + (ST.asc || 0); // ascending doubles the bank money you earn
export const matStr = (m: Materials) => Object.entries(m).map(([k, n]) => MATS.find((x) => x.id === k)!.icon + n).join(" ");
export const hasMats = (m: Materials) => Object.entries(m).every(([k, n]) => (ST.mats[k] || 0) >= n);
function rollMat() {
  const boost = fg("luckyminer") ? 3 : 1,
    w = MATS.map((m) => m.w * (m.low ? 1 : boost)),
    total = w.reduce((a, b) => a + b, 0);
  let x = Math.random() * total,
    i = 0;
  while (i < MATS.length - 1 && x >= w[i]) x -= w[i++];
  return MATS[i];
}
// TWEAK ME: how many extra common materials (iron, copper, coal, tin...) every win gives on top
const EXTRA_COMMON = 4;
// one real roll for every win, plus a pile of common materials, once you have ascended
export function grantMat() {
  if (!ST.asc) return "";
  const got = [rollMat()];
  if (fg("prospector") && Math.random() < 0.4) got.push(rollMat());
  const common = MATS.filter((m) => m.low);
  for (let i = 0; i < EXTRA_COMMON; i++) got.push(common[Math.floor(Math.random() * common.length)]);
  const counts = new Map();
  for (const m of got) {
    ST.mats[m.id] = (ST.mats[m.id] || 0) + 1;
    counts.set(m, (counts.get(m) || 0) + 1);
  }
  saveStats();
  const text = [...counts].map(([m, n]) => m.icon + " " + m.name + (n > 1 ? " x" + n : "")).join(", ");
  const rare = got.find((m) => m.id === "star" || m.id === "void");
  shared.G.fx.push({ k: "big", s: rare ? "✨ " + rare.icon + " " + rare.name.toUpperCase() + "!!! ✨" : "⛏️ " + got.length + " materials!", life: rare ? 3 : 1.8, max: rare ? 3 : 1.8 });
  return " ⛏️ You found: " + text + "!";
}
let PERKS: Record<string, number> = {};
export const perk = (k: string) => PERKS[k] || 0;
export function rebuildPerks() {
  PERKS = {};
  for (const f of [...FORGE, ...CRYSTALS]) if (f.perk && (fg(f.id) || ST.equip === f.id)) for (const [k, v] of Object.entries(f.perk)) PERKS[k] = (PERKS[k] || 0) + (v as number);
  for (const p of SKILL_PATHS)
    p.nodes.forEach((n, i) => {
      if (ST.skills[p.id + i]) for (const [k, v] of Object.entries(n.perk)) PERKS[k] = (PERKS[k] || 0) + (v as number);
    });
}
rebuildPerks();
export const sellRate = () => 0.7 + perk("sell");
export const superStars = () => {
  try {
    return +localStorage.getItem("cookie-stars-super")! || 0;
  } catch (e) {
    return 0;
  }
};
