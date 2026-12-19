// @ts-nocheck
import "./styles.css";

const W = 960,
  H = 600,
  S = 2,
  MAXL = 3;
const $ = (id) => document.getElementById(id);
// True on touch-first devices (phones, tablets). Used for touch-only extras.
const COARSE = () => matchMedia("(hover: none) and (pointer: coarse)").matches;
const buzz = (pattern) => {
  try {
    if (COARSE() && navigator.vibrate) navigator.vibrate(pattern);
  } catch (err) {}
};
let TS = 1; // on small touch screens, text and health bars are drawn bigger
const cv = $("cv"),
  cx = cv.getContext("2d");
cv.width = W * S;
cv.height = H * S;
// TWEAK ME: maps. path = the corners the gummies walk through, as [across, down].
// Every path should end at [905, 110], where the cookie jar is.
// Progress that unlocks new maps. It is remembered on this computer.
const STAT_KEY = "cookie-stats";
const ST = { kills: 0, bossKills: 0, odysseys: 0, played: {}, announced: {}, bank: 0, done: {}, skills: {} };
try {
  Object.assign(ST, JSON.parse(localStorage.getItem(STAT_KEY) || "{}"));
} catch (e) {}
// 🏆 LEADERBOARD: the highest round you cleared on each map, for each mode. Saved on this device.
const LB_KEY = "cookie-leaderboard";
let LB = {};
try {
  LB = JSON.parse(localStorage.getItem(LB_KEY) || "{}") || {};
} catch (e) {}
const lbGet = (mode, map) => LB[mode + "|" + map] || 0;
function lbSave(mode, map, wave) {
  if (mode === "sandbox" || wave <= lbGet(mode, map)) return false;
  LB[mode + "|" + map] = wave;
  try {
    localStorage.setItem(LB_KEY, JSON.stringify(LB));
  } catch (e) {}
  return true;
}
const saveStats = () => {
  try {
    localStorage.setItem(STAT_KEY, JSON.stringify(ST));
  } catch (e) {}
};
// TWEAK ME: the COOKIE BANK. You win money for clearing wave 30 (and wave 50 in Super mode).
// Harder maps pay more, harder modes pay more, and winning the same thing again pays less. Sandbox pays nothing.
const WIN_PAY = { clear: 400, super: 1000 }; // starting prize for each kind of win
const MODE_PAY = { annihilation: 4, impossible: 6, easy: 0.5, normal: 1, hard: 2, one: 2.5, coop: 1.5, super: 3, bossrush: 2.5, sandbox: 0 }; // harder mode = bigger number
// ascended players get less money from One Cookie No More
const modePay = () => MODE_PAY[modeKey] * (ST.asc && modeKey === "one" ? 0.4 : 1);
const REPEAT_PAY = 0.5; // each time you repeat the same win, the prize is multiplied by this
const MIN_PAY = 0.1; // ...but it never drops below this share of the prize
function mapPay(key) {
  const m = MAPS[key],
    level = m.level || "";
  let x = (m.hp || 1) * Math.max(1, m.speed || 1) / Math.sqrt(m.coins || 1);
  if (level.startsWith("Easy")) x *= 0.8;
  if (level.startsWith("Hard")) x *= 1.3;
  return Math.max(0.6, x);
}
// 📅 DAILY QUESTS. Three new quests every day. Finish one to win money for the cookie bank.
// TWEAK ME: the quest list. text = what to do ({n} becomes the goal), goal = how many, pay = bank money for finishing.
const QUESTS = {
  kills: { text: "Pop {n} gummies", goal: 200, pay: 60 },
  waves: { text: "Beat {n} waves", goal: 8, pay: 60 },
  combos: { text: "Make {n} element combos", goal: 10, pay: 80 },
  fuses: { text: "Fuse {n} gadgets", goal: 2, pay: 80 },
  place: { text: "Place {n} gadgets", goal: 15, pay: 40 },
  bandit: { text: "Pop {n} Gummy Bandit", goal: 1, pay: 100 },
  boss: { text: "Pop {n} boss", goal: 1, pay: 120 },
  upgrades: { text: "Upgrade gadgets {n} times", goal: 12, pay: 50 },
  milks: { text: "Use Milk Flood {n} times", goal: 3, pay: 50 },
  reach: { text: "Reach wave {n} in one game", goal: 15, pay: 90 },
  kill_jaw: { text: "Pop {n} Jawbreakers", goal: 10, pay: 70 },
  kill_rainbow: { text: "Pop {n} Rainbow gummies", goal: 15, pay: 60 },
  kill_sour: { text: "Pop {n} Sour gummies", goal: 20, pay: 50 },
  kill_bear: { text: "Pop {n} Bears", goal: 8, pay: 60 },
  place_bakery: { text: "Place {n} Bakeries", goal: 3, pay: 50 },
  place_micro: { text: "Place {n} Microwaves", goal: 3, pay: 60 },
};
const QUESTS_PER_DAY = 3; // TWEAK ME: how many quests each day
const questText = (id) => QUESTS[id].text.replace("{n}", QUESTS[id].goal);
// today's quests. A new day brings new quests (the same ones for everybody on that day).
function dailyQuests() {
  const d = new Date(),
    day = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  if (!ST.daily || ST.daily.day !== day) {
    let sd = 7;
    for (const ch of day) sd = (sd * 31 + ch.charCodeAt(0)) % 233280;
    const pool = Object.keys(QUESTS),
      ids = [];
    while (ids.length < QUESTS_PER_DAY && pool.length) {
      sd = (sd * 9301 + 49297) % 233280;
      ids.push(pool.splice(Math.floor((sd / 233280) * pool.length), 1)[0]);
    }
    ST.daily = { day, ids, prog: {}, done: {} };
    saveStats();
  }
  return ST.daily;
}
function questTick(id, n = 1) {
  if (modeKey === "sandbox" || NET.role === "guest") return;
  const dq = dailyQuests();
  if (!dq.ids.includes(id) || dq.done[id]) return;
  dq.prog[id] = (dq.prog[id] || 0) + n;
  if (dq.prog[id] < QUESTS[id].goal) return;
  dq.done[id] = 1;
  ST.bank = (ST.bank || 0) + QUESTS[id].pay * ascMul();
  saveStats();
  G.fx.push({ k: "big", s: "📅 QUEST DONE! +$" + QUESTS[id].pay + " for the bank", life: 2.2, max: 2.2 });
  snd(880, 0.3, "triangle", 0.07, 1.5);
}
// for quests like "reach wave 15": the best number so far, not a running count
function questMax(id, v) {
  if (modeKey === "sandbox" || NET.role === "guest") return;
  const dq = dailyQuests(),
    n = v - (dq.prog[id] || 0);
  if (n > 0) questTick(id, n);
}
// pay for a win and say how much. Returns the coins won (0 in Sandbox).
function payWin(kind) {
  const pay = modePay();
  if (!pay || G.pc && NET.role === "guest") return 0;
  const id = modeKey + "|" + mapKey + "|" + kind,
    times = ST.done[id] || 0,
    amount = Math.max(1, Math.round(WIN_PAY[kind] * mapPay(mapKey) * pay * Math.max(MIN_PAY, Math.pow(REPEAT_PAY, times)) * ascMul()));
  ST.done[id] = times + 1;
  ST.bank = (ST.bank || 0) + amount;
  saveStats();
  if (G.pc && NET.role === "host") netSend({ t: "pay", id, amount }); // player 2 gets paid too
  return amount;
}
const bankNote = (n, times) => (n ? " 🏦 You won $" + n + " for the cookie bank!" : "");
// 🌳 SKILL TREE. Spend your cookie bank money on permanent powers.
// TWEAK ME: each path is a row of skills. You must buy them in order, bottom to top.
// perk names: startCoins, startCookies, money (extra coins from gummies), restock (cookies after each wave),
// rate (0.1 = shoot 10% faster), waveCoins (extra coins after each wave),
// dmg, range (0.1 = 10% more), discount (cheaper gadgets), milk (shorter Milk Flood wait), sell (better sell price)
const SKILL_PATHS = [
  { id: "pow", name: "🦸 Powers", color: "#ff4f6d", nodes: [
    { name: "Mega Punch", icon: "👊", cost: 800, desc: "A button that punches the front gummy into next week (bosses lose a fifth of their health). Every 30 seconds", perk: { punch: 1 } },
    { name: "Meteor Call", icon: "☄️", cost: 2500, desc: "A button that drops meteors on every gummy on the map. Every 45 seconds", perk: { meteor: 1 } },
    { name: "Time Freeze", icon: "⏱️", cost: 7000, desc: "A button that freezes every gummy for 4 seconds. Every 60 seconds", perk: { freeze: 1 } },
    { name: "Tornado", icon: "🌪️", cost: 18000, desc: "A button that blows every gummy way back down the path. Every 90 seconds", perk: { tornado: 1 } },
  ] },
  { id: "rule", name: "🎭 Rules", color: "#ffd740", nodes: [
    { name: "Thief Alarm", icon: "🚨", cost: 800, desc: "Gummy Thieves can't steal a single coin from you", perk: { alarm: 1 } },
    { name: "No Regrets", icon: "♻️", cost: 2500, desc: "Selling a gadget gives you ALL your money back", perk: { sell: 0.3 } },
    { name: "Head Start", icon: "🎁", cost: 7000, desc: "Every new game starts with a free random Legendary modifier", perk: { headstart: 1 } },
    { name: "Second Chance", icon: "😇", cost: 18000, desc: "The first time the jar empties each game, it doesn't count. You get cookies back and keep going", perk: { second: 1 } },
  ] },
  { id: "pet", name: "🐾 Pets", color: "#5fe36a", nodes: [
    { name: "Biscuit", icon: "🐶", cost: 800, desc: "A dog who barks the front gummy backwards every 6 seconds", perk: { dog: 1 } },
    { name: "Sprinkles", icon: "🐱", cost: 2500, desc: "A cat who finds you coins every 8 seconds. Nobody asks where from", perk: { cat: 1 } },
    { name: "Admiral Quack", icon: "🦆", cost: 7000, desc: "A duck who drops an egg bomb on the toughest gummy every 5 seconds", perk: { duck: 1 } },
    { name: "Toasty", icon: "🐉", cost: 18000, desc: "A baby dragon who sets the 5 front gummies on fire every 10 seconds", perk: { babydragon: 1 } },
  ] },
  { id: "odd", name: "🤪 Weird", color: "#4db8ff", nodes: [
    { name: "Free Reroll", icon: "🎲", cost: 800, desc: "The first reroll in every modifier shop is free", perk: { freereroll: 1 } },
    { name: "Crit Gadgets", icon: "💥", cost: 2500, desc: "Every gadget you place has a 20% chance to be a CRIT and cost half price", perk: { critbuy: 1 } },
    { name: "Oops, Free", icon: "🙊", cost: 7000, desc: "Every upgrade has a 15% chance to be completely free", perk: { freeup: 1 } },
    { name: "Stage Fright", icon: "😰", cost: 18000, desc: "Bosses are shy and walk 25% slower", perk: { fright: 1 } },
  ] },
  { id: "def", name: "🛡️ Defence", color: "#c58bff", nodes: [
    { name: "Jar Lid", icon: "🫙", cost: 800, desc: "The first 3 gummies that escape each wave eat NOTHING", perk: { lid: 1 } },
    { name: "Fresh Batch", icon: "🥐", cost: 2500, desc: "Get 2 cookies back after every wave", perk: { restock: 2 } },
    { name: "Cookie Fortress", icon: "🏰", cost: 7000, desc: "Start every game with 40 more cookies", perk: { startCookies: 40 } },
    { name: "Iron Jar", icon: "🔒", cost: 18000, desc: "Gummies that escape eat 40% fewer cookies", perk: { ironjar: 1 } },
  ] },
  { id: "cmb", name: "🗡️ Combat", color: "#ff9d3d", nodes: [
    { name: "Boss Slayer", icon: "🗡️", cost: 800, desc: "Gadgets hit bosses 50% harder", perk: { slayer: 1 } },
    { name: "Armour Piercer", icon: "🔩", cost: 2500, desc: "Armour does nothing. Armoured gummies take full damage", perk: { pierce: 1 } },
    { name: "Executioner", icon: "🪓", cost: 7000, desc: "Any gummy (not bosses) that drops under 10% health just pops", perk: { exec: 1 } },
    { name: "Chain Reaction", icon: "💣", cost: 18000, desc: "Every 8th gummy you pop explodes and hurts its friends", perk: { boom: 2 } },
  ] },
  { id: "wlt", name: "🏦 Wealth", color: "#2ee6c8", nodes: [
    { name: "Sale Day", icon: "🏷️", cost: 800, desc: "All gadgets cost 10% less", perk: { discount: 0.1 } },
    { name: "Bounty Hunter", icon: "🎯", cost: 2500, desc: "Bosses pay 3 times the coins", perk: { bounty: 1 } },
    { name: "Interest", icon: "📈", cost: 7000, desc: "After every wave you earn 3% interest on your coins (up to $1000)", perk: { interest: 1 } },
    { name: "Cheap Fusions", icon: "🧬", cost: 18000, desc: "Fusions and Odysseys cost 40% less", perk: { fusecut: 1 } },
  ] },
  { id: "gam", name: "🎰 Gambler", color: "#ff7ad9", nodes: [
    { name: "Lottery Ticket", icon: "🎟️", cost: 800, desc: "Every gummy you pop has a 1 in 200 chance to win a jackpot of coins", perk: { lottery: 1 } },
    { name: "Half Price Rerolls", icon: "🎲", cost: 2500, desc: "Rerolls in the modifier shop cost half", perk: { cheapreroll: 1 } },
    { name: "Rare Finds", icon: "💎", cost: 7000, desc: "Modifier shops show way more Epics and Legendaries", perk: { rarefinds: 1 } },
    { name: "Lucky Wave", icon: "🌠", cost: 18000, desc: "Every wave has a 1 in 4 chance to pay a 5 times bonus", perk: { luckywave: 1 } },
  ] },
];
// the old skill tree was replaced: everything spent on it goes back in the bank, once
if (!ST.treeV2) {
  const paid = [100, 200, 400, 800, 1600, 3200, 6400];
  for (const id of ["eco", "jar", "atk", "spd", "smt"])
    paid.forEach((c, i) => {
      if (ST.skills[id + i]) {
        ST.bank = (ST.bank || 0) + c;
        delete ST.skills[id + i];
      }
    });
  ST.treeV2 = 1;
  saveStats();
}
// 🔥 ASCENSION and the FORGE. Max out your upgrades and skill tree, pay ASCEND_COST, and the Forge takes over.
// TWEAK ME: the materials. w = how common (bigger = more common). Each win gives one.
const ASCEND_COST = 100000;
const MATS = [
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
const CRYSTAL_GEMS = 3; // how many gems it takes to craft a crystal
const CRYSTALS = [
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
const FORGE = [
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
const fg = (id) => !!ST.forge[id];
const ascMul = () => 1 + (ST.asc || 0); // ascending doubles the bank money you earn
const matStr = (m) => Object.entries(m).map(([k, n]) => MATS.find((x) => x.id === k).icon + n).join(" ");
const hasMats = (m) => Object.entries(m).every(([k, n]) => (ST.mats[k] || 0) >= n);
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
function grantMat() {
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
  G.fx.push({ k: "big", s: rare ? "✨ " + rare.icon + " " + rare.name.toUpperCase() + "!!! ✨" : "⛏️ " + got.length + " materials!", life: rare ? 3 : 1.8, max: rare ? 3 : 1.8 });
  return " ⛏️ You found: " + text + "!";
}
let PERKS = {};
const perk = (k) => PERKS[k] || 0;
function rebuildPerks() {
  PERKS = {};
  for (const f of [...FORGE, ...CRYSTALS]) if (f.perk && (fg(f.id) || ST.equip === f.id)) for (const [k, v] of Object.entries(f.perk)) PERKS[k] = (PERKS[k] || 0) + v;
  for (const p of SKILL_PATHS)
    p.nodes.forEach((n, i) => {
      if (ST.skills[p.id + i]) for (const [k, v] of Object.entries(n.perk)) PERKS[k] = (PERKS[k] || 0) + v;
    });
}
rebuildPerks();
const sellRate = () => 0.7 + perk("sell");
const superStars = () => {
  try {
    return +localStorage.getItem("cookie-stars-super") || 0;
  } catch (e) {
    return 0;
  }
};
// add ?unlockall to the web address to open every map (for testing)
const UNLOCK_ALL = /unlockall/.test(location.search);
const MAPS = {
  kitchen: {
    name: "🍳 Kitchen",
    level: "Normal",
    tiles: ["#cde7da", "#c1dfd0"],
    road: ["#9a6234", "#cf9358", "#d9a46c"],
    path: [[-30, 110], [210, 110], [210, 270], [90, 270], [90, 490], [410, 490], [410, 190], [630, 190], [630, 430], [850, 430], [850, 110], [905, 110]],
  },
  freezer: {
    name: "❄️ Freezer",
    level: "Easy: long path",
    tiles: ["#e4f4ff", "#cfe9fb"],
    road: ["#4f86ad", "#8cc3e8", "#b9ddf4"],
    path: [[-30, 90], [150, 90], [150, 500], [310, 500], [310, 90], [470, 90], [470, 500], [630, 500], [630, 90], [740, 90], [740, 420], [850, 420], [850, 110], [905, 110]],
  },
  volcano: {
    name: "🌋 Volcano",
    level: "Hard: short path",
    tiles: ["#4a3432", "#3f2b2a"],
    road: ["#a8321a", "#e8641f", "#6b4a42"],
    path: [[-30, 420], [260, 420], [260, 210], [600, 210], [600, 360], [850, 360], [850, 110], [905, 110]],
  },
  // Special maps. coins, speed, hp and range are multipliers: 2 means double.
  candy: {
    name: "🍭 Candy Land",
    level: "Special: double coins, faster gummies",
    coins: 2,
    speed: 1.25,
    tiles: ["#ffe0ef", "#ffd0e6"],
    road: ["#a8438c", "#ff8cc6", "#ffc2e0"],
    path: [[-30, 300], [150, 300], [150, 130], [330, 130], [330, 470], [530, 470], [530, 130], [700, 130], [700, 300], [850, 300], [850, 110], [905, 110]],
  },
  space: {
    name: "🚀 Space Kitchen",
    level: "Special: +30% range, tougher gummies",
    range: 1.3,
    hp: 1.3,
    tiles: ["#1b1d3f", "#161834"],
    road: ["#4b3a9c", "#8473e0", "#31285f"],
    path: [[-30, 520], [760, 520], [760, 330], [130, 330], [130, 110], [905, 110]],
  },
  honey: {
    name: "🍯 Honey Swamp",
    level: "Special: sticky slow gummies, but very tough",
    speed: 0.65,
    hp: 1.35,
    tiles: ["#d9e6a3", "#cfdd92"],
    road: ["#a86a0c", "#f2ac1f", "#ffcf55"],
    path: [[-30, 200], [300, 200], [300, 420], [560, 420], [560, 110], [905, 110]],
  },
  // TWEAK ME: maps you unlock by playing. unlock.text is what the lock says, unlock.ok() says when it opens.
  // fx is the weather: dust, bubbles, confetti, leaves, sparkle, wisps, stars or embers.
  cheese: {
    name: "🧀 Cheese Cave",
    level: "Normal: zigzag tunnels",
    unlock: { text: "Reach wave 10", ok: () => best >= 10 },
    tiles: ["#f4d77a", "#eecb62"],
    road: ["#9b6a12", "#d9a21f", "#f3c04a"],
    room: [190, 170, 125],
    path: [[-30, 500], [200, 500], [200, 300], [420, 300], [420, 500], [640, 500], [640, 200], [850, 200], [850, 110], [905, 110]],
  },
  beach: {
    name: "🏖️ Beach Picnic",
    level: "Normal: wavy river",
    unlock: { text: "Reach wave 15", ok: () => best >= 15 },
    fx: "bubbles",
    tiles: ["#f6e3b0", "#f0d99c"],
    road: ["#3f8fb5", "#7cc7e8", "#bfe9f5"],
    room: [220, 208, 190],
    path: [[-30, 300], [120, 300], [120, 120], [360, 120], [360, 480], [600, 480], [600, 120], [740, 120], [740, 470], [850, 470], [850, 110], [905, 110]],
  },
  circus: {
    name: "🎪 Crazy Circus",
    level: "Special: +60% coins, much faster gummies",
    unlock: { text: "Reach wave 20", ok: () => best >= 20 },
    coins: 1.6, speed: 1.3,
    fx: "confetti",
    tiles: ["#ffd6d6", "#fff0c9"],
    road: ["#b3202f", "#ef4452", "#ffd1d6"],
    room: [205, 190, 205],
    path: [[-30, 110], [500, 110], [500, 260], [100, 260], [100, 410], [620, 410], [620, 260], [850, 260], [850, 110], [905, 110]],
  },
  ginger: {
    name: "🌲 Gingerbread Forest",
    level: "Normal: huge maze",
    unlock: { text: "Reach wave 25", ok: () => best >= 25 },
    fx: "leaves",
    tiles: ["#bfe3b4", "#b0d8a4"],
    road: ["#6b3f1d", "#a9672e", "#d3a06a"],
    room: [170, 190, 160],
    path: [[-30, 500], [90, 500], [90, 100], [250, 100], [250, 440], [410, 440], [410, 100], [570, 100], [570, 440], [730, 440], [730, 230], [850, 230], [850, 110], [905, 110]],
  },
  cupcake: {
    name: "🧁 Cupcake Castle",
    level: "Normal: long spiral",
    unlock: { text: "Clear wave 30", ok: () => best >= 30 },
    fx: "sparkle",
    tiles: ["#ffe8f0", "#ffdbe8"],
    road: ["#7a3b1d", "#b8693a", "#e0a173"],
    room: [212, 192, 207],
    path: [[-30, 540], [800, 540], [800, 380], [160, 380], [160, 230], [700, 230], [700, 110], [905, 110]],
  },
  soda: {
    name: "🌊 Soda Ocean",
    level: "Normal: bouncy waves",
    unlock: { text: "Reach wave 35", ok: () => best >= 35 },
    fx: "bubbles",
    tiles: ["#bfeaff", "#a9deff"],
    road: ["#1b6fb3", "#3aa7e8", "#9fdcff"],
    room: [180, 200, 228],
    path: [[-30, 320], [120, 200], [260, 440], [400, 200], [540, 440], [680, 200], [820, 300], [850, 110], [905, 110]],
  },
  pizza: {
    name: "🍕 Pizza Panic",
    level: "Special: tiny path! 2.5x coins, very tough",
    unlock: { text: "Beat 3 bosses", ok: () => ST.bossKills >= 3 },
    coins: 2.5, hp: 1.8,
    tiles: ["#f3d9a4", "#eccd93"],
    road: ["#a6281d", "#e04b2d", "#f2a65a"],
    room: [215, 188, 165],
    path: [[-30, 330], [450, 330], [450, 110], [905, 110]],
  },
  haunted: {
    name: "👻 Haunted Pantry",
    level: "Normal: spooky twists",
    unlock: { text: "Beat 8 bosses", ok: () => ST.bossKills >= 8 },
    fx: "wisps", grid: "rgba(180,160,255,.16)", tint: "#4a3a9c",
    tiles: ["#3a3550", "#332e47"],
    road: ["#1e1a2e", "#4a3f6b", "#7a6fa8"],
    room: [125, 120, 162],
    path: [[-30, 520], [200, 520], [200, 350], [80, 200], [320, 90], [480, 260], [640, 430], [780, 300], [790, 110], [905, 110]],
  },
  arena: {
    name: "🏟️ Gummy Arena",
    level: "Normal: stadium loops",
    unlock: { text: "Pop 3000 gummies", ok: () => ST.kills >= 3000 },
    tiles: ["#d8d8de", "#cfcfd6"],
    road: ["#555a66", "#8a8f9c", "#b7bcc7"],
    room: [205, 205, 218],
    path: [[-30, 300], [240, 300], [240, 100], [420, 100], [420, 500], [600, 500], [600, 300], [760, 300], [760, 110], [905, 110]],
  },
  galaxy: {
    name: "🌌 Galaxy Zigzag",
    level: "Special: 3x coins, DOUBLE toughness, fast",
    unlock: { text: "Beat Omega in Super mode", ok: () => superStars() >= 1 },
    coins: 3, hp: 2, speed: 1.2,
    fx: "stars", grid: "rgba(150,160,255,.18)", tint: "#4b3fb0",
    tiles: ["#14123a", "#0f0d2e"],
    road: ["#7a3fd1", "#b57cff", "#2d1670"],
    room: [105, 105, 172],
    path: [[-30, 540], [180, 60], [360, 540], [540, 60], [720, 540], [860, 300], [850, 110], [905, 110]],
  },
  rainbow: {
    name: "🌈 Rainbow Road",
    level: "Normal: rainbow curves",
    unlock: { text: "Beat Omega with 3 stars", ok: () => superStars() >= 3 },
    fx: "sparkle",
    tiles: ["#fff0fa", "#f0f4ff"],
    road: ["#6b3bd1", "#4dc3ff", "#ffe14d"],
    room: [215, 215, 228],
    path: [[-30, 540], [80, 540], [80, 200], [260, 70], [440, 200], [440, 470], [620, 540], [800, 470], [800, 200], [860, 110], [905, 110]],
  },
  blackhole: {
    name: "🕳️ Black Hole",
    level: "Special: +40% range, 5x coins, deadly gummies",
    unlock: { text: "Make an Odyssey", ok: () => ST.odysseys >= 1 },
    coins: 5, hp: 2.5, range: 1.4,
    fx: "stars", grid: "rgba(190,90,255,.18)", tint: "#8a1fd1",
    tiles: ["#0c0c14", "#08080f"],
    road: ["#2b0f4a", "#6a1fbf", "#ff5fd0"],
    room: [92, 90, 132],
    path: [[-30, 200], [220, 200], [460, 470], [460, 260], [700, 260], [700, 110], [905, 110]],
  },
  island: {
    name: "🎁 Mystery Island",
    level: "Normal: sneaky island path",
    unlock: { text: "Play Kitchen, Freezer and Volcano", ok: () => ["kitchen", "freezer", "volcano"].every((k) => ST.played[k]) },
    fx: "bubbles",
    tiles: ["#bfe6cf", "#aadcc0"],
    road: ["#d9b36b", "#f0d28f", "#f7e6b8"],
    room: [190, 215, 200],
    path: [[-30, 560], [160, 560], [160, 420], [400, 420], [400, 560], [640, 560], [640, 300], [300, 300], [300, 150], [860, 150], [860, 110], [905, 110]],
  },
  // TWEAK ME: more maps! The word before the colon in "level" picks which page of the map slider it is on:
  // Easy, Normal, Hard, Insane or Special. looks = which map's decorations it borrows.
  meadow: {
    name: "🌼 Sunny Meadow",
    level: "Easy: super long path",
    looks: "ginger",
    hp: 0.9,
    tiles: ["#d6f0b5", "#c9e8a6"],
    road: ["#8a6a3a", "#c9a56a", "#e6cf9f"],
    path: [[-30, 300], [120, 300], [120, 80], [300, 80], [300, 520], [480, 520], [480, 80], [660, 80], [660, 520], [820, 520], [820, 110], [905, 110]],
  },
  bubblebath: {
    name: "🛁 Bubble Bath",
    level: "Easy: twisty and slow",
    looks: "soda",
    speed: 0.9,
    fx: "bubbles",
    tiles: ["#dff6ff", "#cdeefc"],
    road: ["#5aa6c9", "#9fd8f0", "#d6f1fb"],
    path: [[-30, 540], [200, 540], [200, 420], [60, 420], [60, 300], [200, 300], [200, 180], [60, 180], [60, 70], [500, 70], [500, 560], [740, 560], [740, 300], [860, 300], [860, 110], [905, 110]],
  },
  pancake: {
    name: "🥞 Pancake Stack",
    level: "Normal: big S bends",
    looks: "kitchen",
    tiles: ["#f7e3c0", "#f1d9ae"],
    road: ["#8a4b1c", "#c98a44", "#ecc78f"],
    path: [[-30, 540], [760, 540], [760, 420], [200, 420], [200, 300], [760, 300], [760, 200], [400, 200], [400, 110], [905, 110]],
  },
  zigzagridge: {
    name: "⛰️ Zigzag Ridge",
    level: "Normal: sharp diagonals",
    looks: "candy",
    tiles: ["#e3e8d0", "#d8dfc2"],
    road: ["#5a5a4a", "#8c8c78", "#bdbda8"],
    path: [[-30, 560], [200, 560], [400, 360], [200, 200], [420, 80], [620, 200], [520, 400], [760, 540], [860, 300], [850, 110], [905, 110]],
  },
  chili: {
    name: "🌶️ Chili Canyon",
    level: "Hard: short and spicy",
    looks: "volcano",
    hp: 1.2,
    fx: "embers",
    tiles: ["#d98a5a", "#cf7e4c"],
    road: ["#7a2a12", "#c2441f", "#f08a4a"],
    path: [[-30, 300], [250, 300], [250, 500], [480, 500], [480, 200], [700, 200], [700, 110], [905, 110]],
  },
  glacier: {
    name: "🧊 Glacier Rush",
    level: "Hard: fast gummies",
    looks: "freezer",
    hp: 1.1,
    speed: 1.15,
    tiles: ["#d4ecff", "#c2e1fa"],
    road: ["#3f6f96", "#7fb4dc", "#b9dcf2"],
    path: [[-30, 540], [300, 540], [300, 350], [640, 350], [640, 200], [850, 200], [850, 110], [905, 110]],
  },
  desert: {
    name: "🏜️ Desert Dash",
    level: "Hard: tiny dash, quick gummies",
    looks: "cheese",
    hp: 1.2,
    speed: 1.2,
    tiles: ["#f2d9a0", "#ebcd8c"],
    road: ["#8f5a1a", "#d49a3a", "#f1cd80"],
    path: [[-30, 330], [500, 330], [500, 110], [905, 110]],
  },
  sharkbay: {
    name: "🦈 Shark Bay",
    level: "Hard: tough and zippy",
    looks: "beach",
    hp: 1.5,
    speed: 1.1,
    fx: "bubbles",
    tiles: ["#a9dcf0", "#98d0ea"],
    road: ["#1f5f86", "#3f98c4", "#9fd4ec"],
    path: [[-30, 100], [200, 100], [200, 500], [420, 500], [420, 160], [640, 160], [640, 440], [850, 440], [850, 110], [905, 110]],
  },
  mushroom: {
    name: "🍄 Mushroom Maze",
    level: "Hard: huge maze, tough gummies",
    looks: "ginger",
    hp: 1.4,
    speed: 1.1,
    fx: "leaves",
    tiles: ["#c9d9b0", "#bccfa2"],
    road: ["#6a3a2a", "#b0603f", "#e0a888"],
    path: [[-30, 560], [120, 560], [120, 400], [300, 400], [300, 560], [480, 560], [480, 300], [200, 300], [200, 150], [620, 150], [620, 480], [780, 480], [780, 250], [850, 250], [850, 110], [905, 110]],
  },
  bonezone: {
    name: "💀 Bone Zone",
    level: "Insane: very short, DOUBLE toughness",
    looks: "haunted",
    hp: 2,
    speed: 1.2,
    coins: 1.5,
    fx: "wisps",
    tiles: ["#d9d4c4", "#cdc7b4"],
    road: ["#3a3530", "#6e665a", "#a39a88"],
    path: [[-30, 300], [300, 300], [300, 110], [905, 110]],
  },
  lightninglane: {
    name: "⚡ Lightning Lane",
    level: "Insane: SUPER fast gummies, 2x coins",
    looks: "galaxy",
    hp: 1.5,
    speed: 1.6,
    coins: 2,
    fx: "stars",
    grid: "rgba(255,230,90,.16)",
    tint: "#8a7a10",
    tiles: ["#1d1a33", "#17142b"],
    road: ["#5a4a00", "#ffd91f", "#fff2a0"],
    path: [[-30, 540], [700, 540], [700, 320], [300, 320], [300, 110], [905, 110]],
  },
  magmacore: {
    name: "🌋 Magma Core",
    level: "Insane: tiny path, tougher than tough, 3x coins",
    looks: "volcano",
    hp: 2.5,
    coins: 3,
    fx: "embers",
    tiles: ["#3a1410", "#2e0f0c"],
    road: ["#8a1a0a", "#ff5a1f", "#ffc13d"],
    path: [[-30, 320], [600, 320], [600, 110], [905, 110]],
  },
  nightmare: {
    name: "👹 Nightmare Kitchen",
    level: "Insane: ONE straight line, 3x toughness, fast, 4x coins",
    looks: "haunted",
    hp: 3,
    speed: 1.3,
    coins: 4,
    fx: "wisps",
    grid: "rgba(255,60,60,.16)",
    tint: "#8a1010",
    tiles: ["#1a0a0e", "#13070a"],
    road: ["#400a14", "#a8182e", "#ff5a6e"],
    path: [[-30, 110], [905, 110]],
  },
};
const mapOpen = (key) => !MAPS[key].unlock || UNLOCK_ALL || MAPS[key].unlock.ok();
// tell the player when a new map opens up
function checkUnlocks() {
  const fresh = Object.keys(MAPS).filter((k) => MAPS[k].unlock && mapOpen(k) && !ST.announced[k]);
  if (!fresh.length) return;
  for (const k of fresh) ST.announced[k] = 1;
  saveStats();
  if (G) {
    G.fx.push({ k: "big", s: "🔓 NEW MAP: " + MAPS[fresh[0]].name + (fresh.length > 1 ? " +" + (fresh.length - 1) : "") + "!", life: 3, max: 3 });
    snd(660, 0.4, "triangle", 0.08, 2);
  }
}
// TWEAK ME: game modes. coins and cookies you start with. hp and speed: 2 means double.
const MODES = {
  easy: { name: "😊 Easy", about: "More coins and cookies, weaker gummies", coins: 700, cookies: 100, hp: 0.7, speed: 0.85 },
  normal: { name: "🍪 Normal", about: "The usual game", coins: 450, cookies: 50, hp: 1, speed: 1 },
  hard: { name: "🔥 Hard", about: "Fewer coins and cookies, tough fast gummies", coins: 400, cookies: 30, hp: 1.5, speed: 1.15 },
  one: { name: "☝️ One Cookie No More", about: "Just ONE cookie, and nothing can make more!", coins: 1400, cookies: 1, hp: 1, speed: 1 },
  sandbox: { name: "🏖️ Sandbox", about: "Endless coins and cookies. Try anything!", coins: 1e9, cookies: 999, hp: 1, speed: 1 },
  // TWEAK ME: co-op. Two players share the board and the cookie jar, but each has their own coins.
  coop: { name: "🤝 Co-op", about: "Play online with a friend! One of you makes a code, the other types it in. One board, one cookie jar, your own coins each.", coins: 450, cookies: 80, hp: 1.5, speed: 1.05 },
  // TWEAK ME: Boss Rush. Nothing but bosses! Clear wave 20 to win.
  bossrush: { name: "👑 Boss Rush", about: "Nothing but bosses, wave after wave! Lots of coins to start, but every boss that escapes eats a LOT of cookies. Clear wave 20 to win.", coins: 1500, cookies: 100, hp: 1, speed: 1 },
  // after you ASCEND, Easy and Normal go away and these two take their place
  annihilation: { name: "💀 Annihilation", about: "Only for ascended players. Brutal, fast, tough gummies and just 20 cookies. Pays a LOT.", coins: 350, cookies: 20, hp: 2.5, speed: 1.25 },
  impossible: { name: "☠️ Impossible", about: "Only for ascended players. Not meant to be beaten. 10 cookies, monstrous gummies. Pays a fortune.", coins: 300, cookies: 10, hp: 4, speed: 1.4 },
  bad: { name: "😈 Bad Modifiers", about: "FOUR TIMES the cash! But every 5 waves you have to pick a modifier that helps the gummies. The nastier it is, the more it pays.", coins: 1800, cookies: 50, hp: 1, speed: 1 },
  super: { name: "🌟 Super", about: "Tougher gummies, but you unlock tier 5 upgrades!", coins: 450, cookies: 50, hp: 1.6, speed: 1.1 },
};
let modeKey = "normal";
const modeShown = (k) => (ST.asc ? k !== "easy" && k !== "normal" : k !== "annihilation" && k !== "impossible");
let coopOn = false; // true while playing online co-op (any game mode can be co-op)
const leaveCoop = () => { if (coopOn) { coopOn = false; modeKey = "coop"; } };
let mapKey = "kitchen",
  PATH = MAPS[mapKey].path;
const segs = [];
let PLEN = 0;
function buildPath() {
  segs.length = 0;
  PLEN = 0;
  for (let i = 0; i < PATH.length - 1; i++) {
    const [x1, y1] = PATH[i],
      [x2, y2] = PATH[i + 1],
      l = Math.hypot(x2 - x1, y2 - y1);
    segs.push({ x1, y1, x2, y2, l, s: PLEN });
    PLEN += l;
  }
}
buildPath();
function posAt(d) {
  for (const g of segs) {
    if (d <= g.s + g.l) {
      const t = Math.max(0, (d - g.s) / g.l);
      return [g.x1 + (g.x2 - g.x1) * t, g.y1 + (g.y2 - g.y1) * t];
    }
  }
  const g = segs[segs.length - 1];
  return [g.x2, g.y2];
}
function distToPath(x, y) {
  let m = 1e9;
  for (const g of segs) {
    const dx = g.x2 - g.x1,
      dy = g.y2 - g.y1;
    let t = ((x - g.x1) * dx + (y - g.y1) * dy) / (g.l * g.l);
    t = Math.max(0, Math.min(1, t));
    m = Math.min(
      m,
      Math.hypot(x - (g.x1 + dx * t), y - (g.y1 + dy * t)),
    );
  }
  return m;
}
// TWEAK ME: gummy stats. hp = toughness, spd = speed, bounty = coins when popped, leak = cookies lost if it escapes.
const ET = {
  red: { hp: 1, spd: 62, r: 11, col: "#e2453c", bounty: 1, leak: 1 },
  // TWEAK ME: the Test Gummy. It is only in Sandbox. A million health, very slow, and it never eats cookies.
  dummy: { hp: 1000000, spd: 12, r: 18, col: "#9aa0a6", bounty: 0, leak: 0 },
  orange: {
    hp: 1,
    spd: 200,
    r: 10,
    col: "#f39a2b",
    bounty: 2,
    leak: 1,
  },
  green: { hp: 4, spd: 55, r: 13, col: "#46b35a", bounty: 3, leak: 2 },
  purple: {
    hp: 3,
    spd: 72,
    r: 13,
    col: "#8e5bd6",
    bounty: 3,
    leak: 3,
    split: "red",
    n: 3,
  },
  jaw: {
    hp: 22,
    spd: 38,
    r: 16,
    col: "#4f9be6",
    bounty: 8,
    leak: 5,
    armor: 1,
    noslow: 1,
    split: "green",
    n: 2,
  },
  sour: {
    hp: 6,
    spd: 60,
    r: 13,
    col: "#c8e620",
    bounty: 5,
    leak: 3,
    regen: 0.8, // health it grows back every second
  },
  zoom: { hp: 2, spd: 165, r: 8, col: "#ffe135", bounty: 3, leak: 1 },
  rainbow: {
    hp: 7,
    spd: 70,
    r: 14,
    col: "#ff5fa2",
    bounty: 5,
    leak: 4,
    split: "orange",
    n: 4,
  },
  // TWEAK ME: late game monster gummies.
  iron: { hp: 130, spd: 34, r: 18, col: "#7d8794", bounty: 30, leak: 10, armor: 1 },
  flash: { hp: 55, spd: 150, r: 11, col: "#35e0ff", bounty: 20, leak: 6, noslow: 1 },
  mama: { hp: 220, spd: 28, r: 23, col: "#b0306f", bounty: 45, leak: 14, split: "bear", n: 3 },
  diamond: { hp: 450, spd: 30, r: 21, col: "#9ff3ff", bounty: 80, leak: 18, armor: 1, noslow: 1 },
  king: { boss: "Gummy King", hp: 2500, spd: 20, r: 36, col: "#3b1d63", bounty: 600, leak: 30, armor: 1, noslow: 1, regen: 15, split: "diamond", n: 3 },
  bear: {
    hp: 45,
    spd: 30,
    r: 20,
    col: "#a8622d",
    bounty: 14,
    leak: 8,
  },
  boss: {
    boss: "Jelly Boss",
    hp: 320,
    spd: 24,
    r: 30,
    col: "#d6336c",
    bounty: 120,
    leak: 30,
    armor: 1,
    noslow: 1,
    split: "jaw",
    n: 4,
  },
  // TWEAK ME: more bosses. every = seconds between uses of their special power.
  queen: {
    hp: 320,
    spd: 22,
    r: 31,
    col: "#5fc92e",
    bounty: 140,
    leak: 30,
    split: "purple",
    n: 5,
    boss: "Slime Queen",
    every: 3.5,
  },
  wizard: {
    hp: 280,
    spd: 24,
    r: 28,
    col: "#5b3fd1",
    bounty: 160,
    leak: 30,
    noslow: 1,
    boss: "Gummy Wizard",
    every: 5,
    jump: 70,
  },
  dragon: {
    hp: 360,
    spd: 21,
    r: 33,
    col: "#d9481c",
    bounty: 200,
    leak: 40,
    armor: 1,
    boss: "Bubble Dragon",
    every: 7,
    shield: 1.5,
  },
// TWEAK ME: the Gummy Bandit. Every 7th wave one runs in and steals a gadget. Pop it to get the gadget back!
bandit: { hp: 30, spd: 75, r: 14, col: "#7a4fb5", bounty: 40, leak: 3, bandit: 1 },
// TWEAK ME: the Gummy Thief. It steals your coins as it walks. Pop it to get them all back. If it reaches the jar, they are gone!
thief: { hp: 45, spd: 58, r: 14, col: "#2e9e5b", bounty: 30, leak: 2, thief: 1 },
// TWEAK ME: INSANE gummies. They show up in Super mode and Sandbox from wave 20.
phantom: { hp: 900, spd: 58, r: 17, col: "#9aa5ff", bounty: 150, leak: 15, insane: 1, every: 4, shield: 1.2 }, // goes ghost: nothing can hurt it
glitch: { hp: 700, spd: 110, r: 13, col: "#1fff9c", bounty: 130, leak: 12, insane: 1, noslow: 1, every: 3, jump: 120 }, // teleports forward
titan: { hp: 5000, spd: 21, r: 44, col: "#4a4f66", bounty: 700, leak: 60, insane: 1, armor: 1, noslow: 1, regen: 25, split: "iron", n: 4 },
hydra: { hp: 3000, spd: 26, r: 30, col: "#c21f8f", bounty: 400, leak: 40, insane: 1, armor: 1, split: "mama", n: 3 },
// the final boss of Super mode (wave 50). Every few seconds it shields, teleports and calls ghosts.
omega: { hp: 12000, spd: 17, r: 48, col: "#3a1070", bounty: 5000, leak: 100, insane: 1, boss: "OMEGA", armor: 1, noslow: 1, regen: 30, every: 5, shield: 2, jump: 80, split: "hydra", n: 3 },
};
// TWEAK ME: which boss shows up at wave 10, 20, 30 and 40. Then it starts again.
const BOSSES = ["boss", "queen", "wizard", "dragon"];
// TWEAK ME: the first boss (wave 10) is weaker than later ones.
const FIRST_BOSS_HP = 0.45; // 0.45 means 45% of normal toughness
const FIRST_BOSS_LEAK = 20; // cookies the first boss steals if it escapes
const FIRST_BOSS_BABIES = 2; // jaws that jump out when it pops
// TWEAK ME: gadgets. cost, range, rate (seconds between shots, lower is faster), dmg. Add a new gadget by copying one.
const TT = {
  pepper: {
    name: "Pepper Shaker",
    cost: 120,
    range: 120,
    rate: 0.55,
    dmg: 1,
    desc: "Fast peppercorns",
    up: ["Extra spicy", "Super spicy", "Catapult", "Pepper Castle"],
  },
  toaster: {
    name: "Toast Popper",
    cost: 260,
    range: 155,
    rate: 1.5,
    dmg: 2,
    splash: 55,
    desc: "Lobs splash toast",
    up: ["Sourdough", "Thick-cut slices", "Garlic bread", "Toast Fortress"],
  },
  freezer: {
    name: "Ice Tray",
    cost: 200,
    range: 95,
    rate: 1.1,
    dmg: 0.5,
    desc: "Chills nearby gummies",
    up: ["Crushed ice", "Deep freeze", "Polar vortex", "Ice Age"],
  },
  micro: {
    name: "Microwave",
    cost: 350,
    range: 130,
    rate: 1.3,
    dmg: 3,
    desc: "Zaps several at once",
    up: ["Oven", "Lava Oven", "Forge", "Fiery Forge"],
  },
};
// TWEAK ME: the Bakery makes money. income = coins it bakes every 3 seconds during a wave.
TT.bakery = {
  name: "Bakery",
  cost: 300,
  range: 0,
  rate: 3,
  dmg: 0,
  income: 10,
  desc: "Bakes coins",
};
// TWEAK ME: the Fork Magnet. It yanks armor and coins off gummies.
TT.fork = {
  name: "Fork Magnet",
  cost: 350,
  range: 125,
  rate: 1.2,
  dmg: 2,
  orb: "#ff5a5a",
  desc: "Yanks armor and coins",
  up: ["Sharper prongs", "Super magnet", "Mega pull", "Metal Maelstrom"],
};
// TWEAK ME: the Blender. It spins and chops every gummy close by, nonstop.
TT.blender = {
  name: "Blender",
  cost: 400,
  range: 75,
  rate: 0.2,
  dmg: 0.8,
  orb: "#b45cff",
  desc: "Chops everything close",
  up: ["Sharp blades", "Smoothie goo", "Mega blender", "Pulp Apocalypse"],
};
// TWEAK ME: the Laser Pointer. Weak at first, scary when upgraded.
TT.lasertower = {
  name: "Laser Pointer",
  cost: 200,
  range: 130,
  rate: 0.15,
  dmg: 0.5,
  orb: "#ff2b4e",
  desc: "A weak little beam",
  up: ["Solar panels", "Heated laser", "Fire ray", "Demolition demise"],
};
// TWEAK ME: the Hose Tower. It sprays a stream of water that hurts gummies and leaves puddles that slow them down.
// dmg = damage every second the stream is on a gummy.
TT.sink = {
  name: "Hose Tower",
  cost: 220,
  range: 125,
  rate: 1,
  dmg: 10,
  orb: "#4db8ff",
  desc: "A stream of water that leaves slowing puddles. Soaked gummies freeze solid when ice hits them!",
  up: ["Pressure pump", "Soaking puddles", "Fire hose", "Tidal Hose"],
};
// TWEAK ME: the two Bakery upgrade paths. The numbers are for upgrade 1, 2, 3 and 4.
const PATHS = {
  coin: {
    name: "🪙 Coin path",
    button: "🪙 Coins",
    up: ["Coin oven", "Cash register", "Gold recipe", "Money mountain"],
    amount: [18, 28, 42, 65], // coins per bake
    every: [3, 3, 3, 3], // seconds per bake
  },
  cookie: {
    name: "🍪 Cookie path",
    button: "🍪 Cookies",
    up: ["Cookie tray", "Choc chips", "Extra baker", "Cookie mountain"],
    amount: [1, 2, 3, 4], // cookies added to your jar per bake
    every: [9, 8, 7, 6],
  },
};
// TWEAK ME: super 4th upgrade prices.
const ULTIMATE = {
  lasertower: { power: 30000, speed: 35000 }, // Demolition demise, Laser frenzy
  pepper: { power: 14000, speed: 20000 }, // Pepper Castle, Plasma Accelerator
  toaster: { power: 16000, speed: 22000 }, // Toast Fortress, Toast Tornado
  freezer: { power: 15000, speed: 21000 }, // Ice Age, Hailstorm
  blender: { power: 20000, speed: 24000 }, // Pulp Apocalypse, Cyclone Blender
  fork: { power: 11000, speed: 13000 }, // Metal Maelstrom, Magnet Scam
  sink: { power: 12000, speed: 15000 }, // Tidal Wave, Flood Machine
  micro: { power: 33000, speed: 40000 }, // Fiery Forge, Restaurant Chain
  // the Pepper Shaker fusions
  forklauncher: { power: 12000, speed: 14000 }, // Giant Pitchfork, Fork Storm
  iceshooter: { power: 15000, speed: 17000 }, // Absolute Zero, Ice Machine Gun
  bomber: { power: 16000, speed: 18000 }, // Mega Kaboom, Carpet Bombs
  laser: { power: 18000, speed: 20000 }, // Death Grinder, Grinder Gatling
  lasershaker: { power: 25000, speed: 28000 }, // Sun Ray, Laser Hail
  // the Toast Popper fusions
  vortex: { power: 14000, speed: 16000 }, // Supermassive, Vortex Barrage
  icecube: { power: 16000, speed: 18000 }, // Glacier Drop, Cube Machine
  fire: { power: 17000, speed: 19000 }, // Volcano Oven, Flame Fountain
  megatoast: { power: 18000, speed: 20000 }, // Bread Apocalypse, Toast Blizzard
  steamoven: { power: 20000, speed: 22000 }, // Steam Explosion, Sauna Storm
  lasertoaster: { power: 24000, speed: 26000 }, // Disco Inferno, Strobe Storm
  // the Ice Tray fusions
  frostmag: { power: 15000, speed: 17000 }, // Permafrost, Flash Freeze
  plasma: { power: 17000, speed: 19000 }, // Star Furnace, Plasma Storm
  blizzard: { power: 18000, speed: 20000 }, // Whiteout, Polar Vortex
  frosthose: { power: 20000, speed: 22000 }, // Frozen Tsunami, Sleet Storm
  frostlaser: { power: 24000, speed: 26000 }, // Frostbite Ray, Aurora Beam
  // the Microwave fusions
  stormmag: { power: 15000, speed: 17000 }, // Mega Storm, Spark Hurricane
  thunder: { power: 17000, speed: 19000 }, // Thor's Oven, Lightning Overload
  prismoven: { power: 24000, speed: 26000 }, // Supernova Prism, Rainbow Blaster
  // the last fusions
  megamag: { power: 12000, speed: 14000 }, // Black Hole Magnet, Pulse Hurricane
  piggy: { power: 12000, speed: 14000 }, // Golden Hog, Piggy Bank Heist
  gatling: { power: 16000, speed: 18000 }, // Cannon Barrage, Bullet Storm
  hydrolaser: { power: 24000, speed: 26000 }, // Tsunami Cannon, Aqua Storm
};
// TWEAK ME: strong 3rd upgrades that have their own higher price.
const TIER3 = {
  lasertower: { power: 1500, speed: 2500 }, // Fire ray, Super ricochet
  pepper: { power: 600, speed: 750 }, // Catapult, Homing shots
  micro: { power: 1800, speed: 2000 }, // Forge, Deep Fry
};
// TWEAK ME: Tier 5 upgrades. Only in Super mode, and only one of each at a time.
// cost = price, every = seconds between uses of its special power, stats = what changes.
const TIER5 = {
  pepper: {
    power: { name: "Meteor Shower", cost: 60000, desc: "Meteors rain on 8 gummies every 5 seconds, anywhere on the map", stats: (s) => { s.t5 = "meteor"; s.every = 5; s.dmg *= 1.5; } },
    speed: { name: "Time Warp", cost: 75000, desc: "Slows EVERY gummy by 25%, and the plasma beam hits way harder", stats: (s) => { s.iceAge = 0.25; s.beam = 450; s.blast = 600; } },
  },
  toaster: {
    power: { name: "Breakfast Blast", cost: 65000, desc: "Every 9 seconds a giant blast takes a big chunk of EVERY gummy's health", stats: (s) => { s.t5 = "blast"; s.every = 9; } },
    speed: { name: "Golden Toast Rain", cost: 80000, desc: "Golden toast rains on 10 gummies every 3 seconds, and pays $5 a hit", stats: (s) => { s.t5 = "toastrain"; s.every = 3; } },
  },
  freezer: {
    power: { name: "Glacier", cost: 60000, desc: "Slows every gummy 30%, and every 10 seconds the ice shatters for 15% of every gummy's health", stats: (s) => { s.iceAge = 0.3; s.t5 = "shatter"; s.every = 10; } },
    speed: { name: "Cold Snap", cost: 75000, desc: "ALL your gadgets shoot 30% faster", stats: (s) => { s.haste = 0.3; } },
  },
  micro: {
    power: { name: "Mega Meal", cost: 90000, desc: "Every 4 seconds it cooks the 3 toughest gummies: 22% of their health gone, and on fire", stats: (s) => { s.t5 = "cook"; s.every = 4; } },
    speed: { name: "Franchise Empire", cost: 100000, desc: "+25 cookies and +$1500 every round, and 25% more coins from everything", stats: (s) => { s.roundCookies = 25; s.roundCoins = 1500; s.money = 0.25; } },
  },
  fork: {
    power: { name: "Black Hole", cost: 45000, desc: "Every 7 seconds ALL gummies get dragged far backwards", stats: (s) => { s.t5 = "pull"; s.every = 7; } },
    speed: { name: "Golden Magnet", cost: 50000, desc: "Grabs triple the coins, and ALL money you earn is doubled", stats: (s) => { s.steal *= 3; s.scam = 2; } },
  },
  lasertower: {
    power: { name: "Orbital Strike", cost: 100000, desc: "Every 8 seconds a giant space laser blasts the toughest gummy", stats: (s) => { s.t5 = "orbital"; s.every = 8; } },
    speed: { name: "Rainbow Ray", cost: 110000, desc: "ONE giant rainbow beam that bounces 8 times and burns everything it touches", stats: (s) => { s.directions = 28; s.oneBeam = true; s.bounces = 8; s.dmg = 60; } },
  },
};
// TWEAK ME: TIER 5 SYNERGIES. Put two particular tier 5 gadgets close together and both get a secret bonus!
// Super mode always has the super powers. In Sandbox you switch them on with a button.
const isSuper = () => modeKey === "super" || (modeKey === "sandbox" && !!G && !!G.superOn);
const SYN_RANGE = 300; // how close they must be
const SYNERGIES = [
  { pair: ["pepper power", "lasertower power"], name: "Armageddon",
    up: { "pepper power": (s) => { s.meteors = 16; s.t5mul = 1.6; }, "lasertower power": (s) => { s.every = 5; s.t5mul = 1.6; } } },
  { pair: ["pepper speed", "freezer speed"], name: "Frozen Time",
    up: { "pepper speed": (s) => { s.iceAge = 0.5; s.beam *= 2; s.blast *= 2; }, "freezer speed": (s) => { s.haste = 0.6; } } },
  { pair: ["freezer power", "toaster power"], name: "Baked Alaska",
    up: { "freezer power": (s) => { s.every = 6; s.t5mul = 1.5; s.iceAge = 0.4; }, "toaster power": (s) => { s.every = 6; s.t5mul = 1.5; } } },
  { pair: ["micro power", "toaster speed"], name: "Dinner Rush",
    up: { "micro power": (s) => { s.cookN = 5; s.cookPay = 40; }, "toaster speed": (s) => { s.every = 2; s.burnToast = true; } } },
  { pair: ["micro speed", "fork speed"], name: "Money Machine",
    up: { "micro speed": (s) => { s.roundCoins = 6000; s.roundCookies = 50; s.money = 0.5; }, "fork speed": (s) => { s.scam = 3; } } },
  { pair: ["fork power", "lasertower speed"], name: "Singularity",
    up: { "fork power": (s) => { s.every = 5; s.pullHurt = 0.1; }, "lasertower speed": (s) => { s.dmg = 28; s.directions = 40; } } },
];
// TWEAK ME: COMBOS, like Plants vs Zombies Fusion! There are three ways to switch one on:
//   🤝 BUDDIES: two particular gadgets (upgraded at least once) close together each get a bonus.
//   👥 SQUADS: three or more of the SAME gadget close together all shoot faster.
//   💥 REACTIONS: a gummy hit by two things at once (burning + slowed, and so on) blows up. No placing needed!
const BUDDY_RANGE = 170; // how close buddies must be
const SQUAD_RANGE = 220; // how close a squad must be
const BUDDIES = [
  { pair: ["pepper", "toaster"], name: "Breakfast Club", icon: "🥞", note: "Pepper shots +25% damage, toast splash +20%", up: { pepper: (s) => (s.dmg *= 1.25), toaster: (s) => (s.splash = (s.splash || 0) * 1.2) } },
  { pair: ["pepper", "freezer"], name: "Chilli Ice Cream", icon: "🍨", note: "Pepper shots chill gummies, Ice Tray hits 50% harder", up: { pepper: (s) => (s.slow = Math.min(s.slow || 1, 0.7)), freezer: (s) => (s.dmg *= 1.5) } },
  { pair: ["toaster", "micro"], name: "Toasty Oven", icon: "🔥", note: "Toast sets gummies on fire, Microwave shoots 15% faster", up: { toaster: (s) => (s.burn = Math.max(s.burn || 0, s.dmg * 0.3)), micro: (s) => (s.rate *= 0.85) } },
  { pair: ["freezer", "micro"], name: "Frozen Dinner", icon: "🍱", note: "Microwave +25% damage, Ice Tray +15% range", up: { micro: (s) => (s.dmg *= 1.25), freezer: (s) => (s.range *= 1.15) } },
  { pair: ["toaster", "freezer"], name: "Frosted Toast", icon: "🍞", note: "Toast hits 30% harder, Ice Tray freezes a bit more", up: { toaster: (s) => (s.dmg *= 1.3), freezer: (s) => (s.slow = (s.slow || 0.6) * 0.85) } },
  { pair: ["fork", "bakery"], name: "Piggy Bank", icon: "🐷", note: "Fork grabs 50% more coins, Bakery bakes 25% more", up: { fork: (s) => (s.steal *= 1.5), bakery: (s) => (s.income = (s.income || 0) * 1.25) } },
  { pair: ["fork", "lasertower"], name: "Magnet Beam", icon: "🧲", note: "Laser hits 30% harder, Fork yanks 1 more gummy", up: { lasertower: (s) => (s.dmg *= 1.3), fork: (s) => (s.pulls += 1) } },
  { pair: ["blender", "freezer"], name: "Slushie", icon: "🥤", note: "Blender slows gummies, Ice Tray +50% damage", up: { blender: (s) => (s.slow = Math.min(s.slow || 1, 0.5)), freezer: (s) => (s.dmg *= 1.5) } },
  { pair: ["blender", "bakery"], name: "Smoothie Bar", icon: "🍓", note: "Blender +20% damage, Bakery bakes 30% more", up: { blender: (s) => (s.dmg *= 1.2), bakery: (s) => (s.income = (s.income || 0) * 1.3) } },
  { pair: ["toaster", "bakery"], name: "Fresh Batch", icon: "🥖", note: "Toast hits 25% harder, Bakery bakes 25% more", up: { toaster: (s) => (s.dmg *= 1.25), bakery: (s) => (s.income = (s.income || 0) * 1.25) } },
  { pair: ["pepper", "lasertower"], name: "Sniper Nest", icon: "🎯", note: "Both see 25% further", up: { pepper: (s) => (s.range *= 1.25), lasertower: (s) => (s.range *= 1.25) } },
  { pair: ["micro", "lasertower"], name: "Power Surge", icon: "⚡", note: "Both shoot 15% faster", up: { micro: (s) => (s.rate *= 0.85), lasertower: (s) => (s.rate *= 0.85) } },
];
// base gadgets only (not fusions): the ones that can be buddies and squads
const comboOk = (t) => !t.parts && !TT[t.type].mix && t.lvl >= 1 && t.x !== undefined;
// who is buddies with who right now (looked at again a couple of times a second)
function combosOf(t) {
  if (!G || !comboOk(t)) return { buddies: [], squad: 0 };
  if (!G.cmb || G.cmbAt < G.t - 0.4 || G.cmbN !== G.tw.length) {
    G.cmb = new Map();
    G.cmbAt = G.t;
    G.cmbN = G.tw.length;
  }
  let c = G.cmb.get(t.id);
  if (!c) {
    c = { buddies: [], squad: 0 };
    for (const o of G.tw) {
      if (o === t || !comboOk(o)) continue;
      const d = Math.hypot(o.x - t.x, o.y - t.y);
      if (d <= BUDDY_RANGE) {
        const b = BUDDIES.find((b) => b.pair.includes(t.type) && b.pair.includes(o.type) && t.type !== o.type);
        if (b && !c.buddies.some((x) => x.b === b)) c.buddies.push({ b, other: o });
      }
      if (o.type === t.type && d <= SQUAD_RANGE) c.squad++;
    }
    c.squad = c.squad >= 2 ? Math.min(c.squad + 1, 5) : 0; // 3 or more of the same gadget
    G.cmb.set(t.id, c);
  }
  return c;
}
// the combos shown in the gadget popup: the ones that are on, and ideas for the ones that could be
function comboNote(t) {
  if (t.parts || TT[t.type].mix) return "";
  const c = combosOf(t),
    on = c.buddies.map(({ b, other }) => `<p class="upn">${b.icon} <b>${b.name}</b> with ${TT[other.type].name}<br><small>${b.note}</small></p>`);
  if (c.squad) on.push(`<p class="upn">👥 <b>Squad of ${c.squad}</b><br><small>All ${TT[t.type].name}s nearby shoot ${Math.round((1 - Math.max(0.7, 1 - 0.08 * (c.squad - 1))) * 100)}% faster</small></p>`);
  if (on.length) return on.join("");
  const ideas = BUDDIES.filter((b) => b.pair.includes(t.type)).map((b) => TT[b.pair.find((k) => k !== t.type)].name + " (" + b.name + ")");
  return t.lvl < 1 ? "" : `<p class="hint">🤝 Combo ideas: put it within a few steps of ${ideas.join(", ")}, or 3 ${TT[t.type].name}s together.</p>`;
}
function applyCombos(t, s) {
  const c = combosOf(t);
  for (const { b } of c.buddies) if (b.up[t.type]) b.up[t.type](s);
  if (c.squad && s.rate) s.rate *= Math.max(0.7, 1 - 0.08 * (c.squad - 1)); // 3 = 16% faster, 5 = 30% faster
}
// 💥 REACTIONS: two things on one gummy at the same time
const REACTIONS = [
  // TWEAK ME: ELEMENT COMBOS! Wet (Hose), Electric (Microwave zaps), Windy (Blender spin), Burning, Cold. Two at once = boom. splash = how far it reaches, pct = how much health it takes.
  // TRIPLE combos (three things at once) come first, so they win!
  { name: "THUNDERSTORM!", big: true, color: "#fff27a", has: (e) => e.wetT > 0 && e.shockT > 0 && e.windT > 0, fx: (e, s) => { e.wetT = 0; s.splash = 200; s.pct = 0.15; } },
  { name: "INFERNO!", big: true, color: "#ff3b1f", has: (e) => e.burnT > 0 && e.windT > 0 && e.toxT > 0, fx: (e, s) => { s.splash = 170; s.pct = 0.12; s.spread = 1; s.poisonAll = 1; } },
  // plasma, coin and poison combos
  { name: "GLASS!", color: "#e6b3ff", has: (e) => e.meltT > 0 && e.slowT > 0, fx: (e, s) => { s.splash = 90; s.pct = 0.06; s.stunAll = 1.5; } },
  { name: "SHORT CIRCUIT!", color: "#d98cff", has: (e) => e.meltT > 0 && e.shockT > 0, fx: (e, s) => { s.splash = 130; s.pct = 0.09; } },
  { name: "SLIME SLIDE!", color: "#b95cff", has: (e) => e.meltT > 0 && e.wetT > 0, fx: (e, s) => { e.wetT = 0; s.splash = 120; s.pct = 0.04; s.setback = 120; s.pushAll = 1; } },
  { name: "GOO TORNADO!", color: "#c22bff", has: (e) => e.meltT > 0 && e.windT > 0, fx: (e, s) => { s.splash = 150; s.pct = 0.06; s.setback = 70; s.pushAll = 1; } },
  { name: "MUTATION!", color: "#a6ff4d", has: (e) => e.meltT > 0 && e.sickT > 0, fx: (e, s) => { s.splash = 120; s.pct = 0.09; s.poisonAll = 1; } },
  { name: "LIQUID GOLD!", color: "#ffb8f0", has: (e) => e.goldT > 0 && e.meltT > 0, fx: (e, s) => { s.splash = 90; s.pct = 0.07; s.pay = 12; } },
  { name: "DIRTY MONEY!", color: "#c9d42a", has: (e) => e.goldT > 0 && e.sickT > 0, fx: (e, s) => { s.splash = 90; s.pct = 0.05; s.pay = 10; s.poisonAll = 1; } },
  { name: "MONEY LAUNDERING!", color: "#8fe8ff", has: (e) => e.goldT > 0 && e.wetT > 0, fx: (e, s) => { e.wetT = 0; s.splash = 70; s.pct = 0.03; s.pay = 20; } },
  { name: "CHA-CHING!", color: "#ffe14a", has: (e) => e.goldT > 0 && e.shockT > 0, fx: (e, s) => { s.splash = 110; s.pct = 0.06; s.pay = 10; } },
  { name: "MOLTEN GOLD!", color: "#ff9d1f", has: (e) => e.goldT > 0 && e.burnT > 0, fx: (e, s) => { s.splash = 90; s.pct = 0.08; s.pay = 8; } },
  { name: "COLD CASH!", color: "#cdeeff", has: (e) => e.goldT > 0 && e.slowT > 0, fx: (e, s) => { s.splash = 60; s.pct = 0.04; s.pay = 10; s.stunAll = 1; } },
  { name: "SUPER SNEEZE!", color: "#d6ff3d", has: (e) => e.sickT > 0 && e.shockT > 0, fx: (e, s) => { s.splash = 140; s.pct = 0.07; s.poisonAll = 1; } },
  { name: "SNOT BOMB!", color: "#7ddc1f", has: (e) => e.sickT > 0 && e.wetT > 0, fx: (e, s) => { e.wetT = 0; s.splash = 160; s.pct = 0.06; s.poisonAll = 1; } },
  { name: "AIRBORNE!", color: "#b9f27a", has: (e) => e.sickT > 0 && e.windT > 0, fx: (e, s) => { s.splash = 200; s.pct = 0.03; s.poisonAll = 1; } },
  { name: "FEVER!", color: "#ff7a4d", has: (e) => e.sickT > 0 && e.burnT > 0, fx: (e, s) => { s.splash = 70; s.pct = 0.1; } },
  { name: "MAN FLU!", color: "#9fe8c4", has: (e) => e.sickT > 0 && e.slowT > 0, fx: (e, s) => { s.splash = 90; s.pct = 0.04; s.stunAll = 2; } },
  { name: "BIG ZAP!", color: "#ffe94d", has: (e) => e.wetT > 0 && e.shockT > 0, fx: (e, s) => { e.wetT = 0; s.splash = 130; s.pct = 0.09; } },
  { name: "FIRESTORM!", color: "#ff6a1f", has: (e) => e.burnT > 0 && e.windT > 0, fx: (e, s) => { s.splash = 110; s.pct = 0.06; s.spread = 1; } },
  { name: "TIDAL WAVE!", color: "#3fa7ff", has: (e) => e.wetT > 0 && e.windT > 0, fx: (e, s) => { e.wetT = 0; s.splash = 120; s.pct = 0.04; s.setback = 90; s.pushAll = 1; } },
  { name: "SUPERCONDUCTOR!", color: "#b8f2ff", has: (e) => e.slowT > 0 && e.shockT > 0, fx: (e, s) => { s.splash = 110; s.pct = 0.04; s.stunAll = 1.2; } },
  { name: "BLIZZARD!", color: "#dff6ff", has: (e) => e.slowT > 0 && e.windT > 0, fx: (e, s) => { s.splash = 140; s.pct = 0.03; s.chillAll = 1; } },
  { name: "STINK CLOUD!", color: "#9be22d", has: (e) => e.toxT > 0 && e.windT > 0, fx: (e, s) => { s.splash = 130; s.pct = 0.04; s.poisonAll = 1; } },
  { name: "PLASMA!", color: "#ff7ad9", has: (e) => e.burnT > 0 && e.shockT > 0, fx: (e, s) => { s.splash = 60; s.pct = 0.12; } },
  { name: "TOXIC SHOCK!", color: "#c6ff4d", has: (e) => e.toxT > 0 && e.shockT > 0, fx: (e, s) => { s.splash = 80; s.pct = 0.05; s.pay = 6; } },
  { name: "ACID RAIN!", color: "#7fe03a", has: (e) => e.wetT > 0 && e.toxT > 0, fx: (e, s) => { e.wetT = 0; s.splash = 120; s.pct = 0.05; s.poisonAll = 1; } },
  { name: "SLEEPING GAS!", color: "#b69cff", has: (e) => e.toxT > 0 && e.stunT > 0, fx: (e, s) => { s.splash = 90; s.pct = 0.04; s.stunAll = 1.5; } },
  { name: "DIZZY SPIN!", color: "#ffd23f", has: (e) => e.stunT > 0 && e.windT > 0, fx: (e, s) => { s.splash = 90; s.pct = 0.03; s.setback = 110; s.pushAll = 1; } },
  { name: "STEAM!", color: "#e8f8ff", has: (e) => e.burnT > 0 && e.slowT > 0, fx: (e, s) => { s.splash = 55; s.pct = 0.05; } },
  { name: "TOXIC BLAZE!", color: "#8dff2f", has: (e) => e.burnT > 0 && e.toxT > 0, fx: (e, s) => { s.splash = 70; s.pct = 0.07; } },
  { name: "FLASH FRY!", color: "#ffb02e", has: (e) => e.burnT > 0 && e.stunT > 0, fx: (e, s) => { s.pay = 4; s.pct = 0.06; } },
  { name: "CRYO ROT!", color: "#7df9ff", has: (e) => e.toxT > 0 && e.slowT > 0, fx: (e, s) => { s.setback = 60; s.pct = 0.04; } },
  { name: "OVERLOAD!", color: "#ffffff", has: (e) => e.stunT > 0 && e.shockT > 0, fx: (e, s) => { s.splash = 100; s.pct = 0.1; s.stunAll = 1; } },
  { name: "ICE CRACK!", color: "#aee7ff", has: (e) => e.slowT > 0 && e.stunT > 0, fx: (e, s) => { s.pct = 0.06; } },
];
const COMBO_COINS = 2;
const COMBO_HELP = {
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
function reactions(e) {
  if (e.dead || e.reactCd > G.t) return;
  const r = REACTIONS.find((x) => x.has(e));
  if (!r) return;
  e.reactCd = G.t + 2.5;
  const s = {};
  r.fx(e, s);
  // TWEAK ME: coins you win for every combo (triple combos give 5 times more!)
  const bonus = Math.round(COMBO_COINS * (r.big ? 5 : 1) * moneyMult());
  payAll(bonus);
  ST.combos = ST.combos || {};
  if (!ST.combos[r.name]) {
    G.fx.push({ k: "big", s: "📖 NEW COMBO: " + r.name, life: 2, max: 2 });
    ST.combos[r.name] = 0;
    saveStats();
  }
  ST.combos[r.name]++;
  questTick("combos");
  if (r.big) {
    G.shake = Math.max(G.shake, 0.5);
    G.fx.push({ k: "big", s: r.name, life: 1, max: 1 });
    G.fx.push({ k: "ring", x: e.x, y: e.y, r: 220, c: "255,240,120", life: 0.6, max: 0.6 });
    snd(120, 0.4, "sawtooth", 0.06, 0.3);
  }
  const boss = ET[e.type].boss;
  const dmg = Math.max(e.max * s.pct * (boss ? 0.4 : 1), 6 * G.hpMul);
  G.fx.push({ k: "ring", x: e.x, y: e.y, r: s.splash || 40, c: "255,255,255", life: 0.4, max: 0.4 });
  G.fx.push({ k: "txt", x: e.x, y: e.y - 18, s: r.name + " +$" + bonus, life: 0.9, max: 0.9 });
  if (s.splash) for (const o of G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) hit(o, dmg * 0.5);
  if (s.spread) for (const o of G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) ignite(o, e.burnD || 4, 3); // fire spreads!
  if (s.pushAll) for (const o of G.en) if (o !== e && !o.dead && !power(o, "noslow") && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) { o.d = Math.max(0, o.d - s.setback * 0.6); [o.x, o.y] = posAt(o.d); }
  if (s.stunAll) for (const o of G.en) if (!o.dead && !ET[o.type].boss && !power(o, "noslow") && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) o.stunT = Math.max(o.stunT || 0, s.stunAll);
  if (s.chillAll) for (const o of G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) chill(o, 0.4);
  if (s.poisonAll) for (const o of G.en) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= s.splash) poison(o, e.toxD || 3, e.weak || 1.2, 3);
  if (s.pay) payAll(s.pay * moneyMult());
  if (s.setback && !power(e, "noslow")) {
    e.d = Math.max(0, e.d - s.setback);
    [e.x, e.y] = posAt(e.d);
  }
  hit(e, dmg);
}
const t5Key = (t) => t.type + " " + t.path;
// which synergies are switched on for this gadget right now
function synergiesOf(t) {
  if (!G || t.lvl < 5 || t.x === undefined || !tier5Of(t)) return [];
  const k = t5Key(t),
    out = [];
  for (const syn of SYNERGIES) {
    const other = syn.pair[0] === k ? syn.pair[1] : syn.pair[1] === k ? syn.pair[0] : null;
    if (!other) continue;
    const o = G.tw.find((x) => x !== t && x.lvl >= 5 && t5Key(x) === other && Math.hypot(x.x - t.x, x.y - t.y) <= SYN_RANGE);
    if (o) out.push({ syn, other: o });
  }
  return out;
}
const synNote = (key) => {
  const syn = SYNERGIES.find((x) => x.pair.includes(key));
  if (!syn) return "";
  const [type, path] = syn.pair.find((k) => k !== key).split(" ");
  return " ⭐ Put it within " + SYN_RANGE + "px of " + TIER5[type][path].name + " to make " + syn.name + "!";
};
const tier5Of = (t) => (isSuper() && t.path && TIER5[t.type] ? TIER5[t.type][t.path] : null);
const maxLvl = (t) =>
  tier5Of(t) ? 5 :
  odyUp(t) ? 4 :
  t.type === "bakery" || BAKERY_FUSIONS.includes(t.type) || t.type === "annihilator" || t.type === "wheatfarm" || t.type === "antarctica" || t.type === "godthunder" ||
  (ULTIMATE[t.type] && (!t.path || ULTIMATE[t.type][t.path]))
    ? 4
    : MAXL;
// Only one of each super upgrade at a time.
const castleTaken0 = (t) =>
  !!ULTIMATE[t.type] &&
  t.lvl === 3 &&
  G.tw.some(
    (o) => o !== t && o.type === t.type && o.lvl > 3 && o.path === t.path,
  );
const castleTaken = (t) =>
  castleTaken0(t) ||
  (!!tier5Of(t) && t.lvl === 4 && G.tw.some((o) => o !== t && o.type === t.type && o.lvl > 4 && o.path === t.path));
// TWEAK ME: names for every gadget's speed path (its power path names are the "up" lists).
const SPEED_UP = {
  forklauncher: ["Quick fling", "Far fling", "Fork rain", "Fork Storm"],
  vortex: ["Fast spin", "Wide aim", "Twin spin", "Vortex Barrage"],
  frostmag: ["Quick frost", "Wide frost", "Frost frenzy", "Flash Freeze"],
  stormmag: ["Quick spark", "Long spark", "Spark storm", "Spark Hurricane"],
  megamag: ["Quick pulse", "Huge field", "Pulse storm", "Pulse Hurricane"],
  piggy: ["Quick snout", "Wide snout", "Coin frenzy", "Piggy Bank Heist"],
  lasertower: ["Auto laser", "Blinding laser", "Super ricochet", "Laser frenzy"],
  sink: ["Quick puddles", "Long hose", "Twin streams", "Flood Machine"],
  blender: ["Turbo spin", "Wide jug", "Fruit tornado", "Cyclone Blender"],
  fork: ["Quick flick", "Wide field", "Coin vacuum", "Magnet Scam"],
  pepper: ["Speedy wrist", "Double shots", "Homing shots", "Plasma Accelerator"],
  toaster: ["Spring loaded", "High launch", "Rapid toast", "Toast Tornado"],
  freezer: ["Cold breeze", "Wide freezer", "Frost fan", "Hailstorm"],
  micro: ["Air Fry", "Heavy Duty", "Deep Fry", "Restaurant Chain"],
  gatling: ["Fast spin", "Long barrels", "Bullet blur", "Bullet Storm"],
  megatoast: ["Quick pop", "Sky launch", "Toast frenzy", "Toast Blizzard"],
  blizzard: ["Gusty wind", "Far snow", "Whirlwind", "Polar Vortex"],
  thunder: ["Quick charge", "Storm reach", "Lightning speed", "Lightning Overload"],
  bomber: ["Short fuse", "Long toss", "Bomb rain", "Carpet Bombs"],
  laser: ["Fast beam", "Long lens", "Light speed", "Grinder Gatling"],
  iceshooter: ["Slippery barrel", "Long shot", "Ice stream", "Ice Machine Gun"],
  plasma: ["Fast coil", "Wide field", "Warp zap", "Plasma Storm"],
  icecube: ["Quick chill", "Cube catapult", "Cube storm", "Cube Machine"],
  fire: ["Fast flame", "Fire throw", "Wildfire", "Flame Fountain"],
  hydrolaser: ["Quick drip", "Long stream", "Flash flood", "Aqua Storm"],
  frosthose: ["Cold drip", "Wide spray", "Ice rain", "Sleet Storm"],
  steamoven: ["Quick toast", "Long toss", "Toast shower", "Sauna Storm"],
  lasershaker: ["Quick zap", "Far zap", "Laser storm", "Laser Hail"],
  prismoven: ["Quick flash", "Wide prism", "Beam blur", "Rainbow Blaster"],
  lasertoaster: ["Quick toast", "Long toss", "Toast rave", "Strobe Storm"],
  frostlaser: ["Quick chill", "Long chill", "Deep freeze", "Aurora Beam"],
};
// the Bakery fusions have ONE path of their own, "bake" (see BAKE_UP)
const BAKERY_FUSIONS = ["factory", "coincannon", "donut", "icecream", "goldzap", "cakemixer", "sugarlaser", "syrupfountain"];
const pathsOf = (type) =>
  type === "bakery"
    ? PATHS
    : type === "megablender"
      ? { blend: { name: "🌀 Blend path", button: "🌀 Blend", up: TT.megablender.up }, chop: { name: "🔪 Shredder path", button: "🔪 Shredder", up: ["Razor blades", "Frenzy spin", "Total shredder"] } }
      : type === "annihilator"
      ? { nuke: { name: "☢️ Nuclear path", button: "☢️ Nuclear", up: TT.annihilator.up }, gamma: { name: "☣️ Meltdown path", button: "☣️ Meltdown", up: ["Radioactive rounds", "Long-range reactor", "Gamma rounds", "Critical meltdown"] } }
      : type === "godthunder"
      ? { storm: { name: "⚡ Storm path", button: "⚡ God of Thunder", up: TT.godthunder.up } }
      : type === "antarctica"
      ? { ice: { name: "🐧 Antarctica path", button: "🐧 Antarctica", up: TT.antarctica.up } }
      : type === "wheatfarm"
      ? { wheat: { name: "🌾 Farming path", button: "🌾 Farming", up: TT.wheatfarm.up }, tractor: { name: "🚜 Tractor path", button: "🚜 Tractors", up: ["Rusty tractor", "Combine harvester", "Tractor fleet", "Harvest Day"] } }
      : BAKERY_FUSIONS.includes(type)
      ? { bake: { name: "🧁 Baking path", button: "🧁 Bake", up: TT[type].up } }
      : {
        power: {
          name: "💪 Power path",
          button: "💪 Power",
          up: TT[type].up,
        },
        speed: {
          name: "⚡ Speed path",
          button: "⚡ Speed",
          up: SPEED_UP[type],
        },
      };
const upNames = (t, path = t.path) => {
  const names = odyUp(t) ? odyUp(t)[path].map((u) => u.name) : pathsOf(t.type)[path].up,
    top = isSuper() && TIER5[t.type] && TIER5[t.type][path];
  return top ? [...names, top.name] : names;
};
const KEYS = Object.keys(TT);
// TWEAK ME: the Iron Immobilizer. Forged, not bought: spend the materials ONCE and it is yours forever. After that it only costs coins.
TT.immobilizer = {
  name: "Iron Immobilizer",
  cost: 5000,
  mats: { iron: 2, copper: 1 },
  range: 200,
  rate: 4,
  dmg: 10,
  orb: "#8a8f98",
  desc: "Super slow, but locks gummies in place. Stuns bosses too (not Omega)",
  up: ["Wider cage", "Longer lock", "Deep lock"],
};
// the materials still needed to place a gadget (nothing once you have paid them)
const matsFor = (type) => (ST.unlocked && ST.unlocked[type] ? null : TT[type].mats);
SPEED_UP.immobilizer = ["Quick clamp", "Quicker clamp", "Rapid cage"];
// TWEAK ME: mixed gadgets, made by fusing two different ones. They are not sold in the shop.
Object.assign(TT, {
  forklauncher: {
    name: "Fork Launcher",
    base: "fork",
    mix: ["fork", "pepper"],
    orb: "#ff8a3d",
    cost: 600,
    range: 150,
    rate: 0.5,
    dmg: 5,
    desc: "Flings forks that pin gummies in place",
    up: ["Long forks", "Steel forks", "Pitchfork", "Giant Pitchfork"],
  },
  vortex: {
    name: "Vortex Toaster",
    base: "fork",
    mix: ["fork", "toaster"],
    orb: "#b46bff",
    cost: 600,
    range: 165,
    rate: 1.8,
    dmg: 8,
    desc: "Magnet toast sucks a crowd into a clump",
    up: ["Stronger pull", "Heavy toast", "Black hole", "Supermassive"],
  },
  frostmag: {
    name: "Frost Magnet",
    base: "fork",
    mix: ["fork", "freezer"],
    orb: "#7fe3ff",
    cost: 600,
    range: 135,
    rate: 1,
    dmg: 3,
    desc: "Yanks, chills and freezes gummies solid",
    up: ["Cold forks", "Deep chill", "Absolute zero", "Permafrost"],
  },
  stormmag: {
    name: "Lightning Magnet",
    base: "fork",
    mix: ["fork", "micro"],
    orb: "#fff23d",
    cost: 600,
    range: 170,
    rate: 1,
    dmg: 6,
    desc: "Lightning jumps along, hitting harder each jump",
    up: ["High voltage", "Magnet coil", "Super charge", "Mega Storm"],
  },
  megamag: {
    name: "Mega Magnet",
    base: "fork",
    mix: ["fork", "fork"],
    orb: "#ff2f5e",
    cost: 600,
    range: 180,
    rate: 1.4,
    dmg: 6,
    desc: "Pulls EVERY gummy in range backwards",
    up: ["Bigger poles", "Iron grip", "Planet pull", "Black Hole Magnet"],
  },
  piggy: {
    name: "Piggy Magnet",
    base: "fork",
    mix: ["fork", "bakery"],
    orb: "#ff9ccb",
    cost: 600,
    range: 140,
    rate: 0.9,
    dmg: 3,
    desc: "Grabs big coins and saves up cookies",
    up: ["Fat piggy", "Gold piggy", "Treasure hog", "Golden Hog"],
  },
  iceshooter: {
    name: "Ice Shooter",
    base: "pepper",
    mix: ["pepper", "freezer"],
    orb: "#96d7ff",
    cost: 600,
    range: 150,
    rate: 0.4,
    dmg: 3,
    up: ["Colder cubes", "Rapid ice", "Blizzard blaster", "Absolute Zero"],
  },
  plasma: {
    name: "Plasma Zapper",
    base: "micro",
    mix: ["freezer", "micro"],
    orb: "#d58cff",
    cost: 600,
    range: 150,
    rate: 1.1,
    dmg: 7,
    up: ["Hot plasma", "Double coil", "Star core", "Star Furnace"],
  },
  icecube: {
    name: "Mega Cube Launcher",
    base: "toaster",
    mix: ["toaster", "freezer"],
    orb: "#96d7ff",
    cost: 600,
    range: 165,
    rate: 2,
    dmg: 6,
    up: ["Bigger cubes", "Faster freezer", "Iceberg", "Glacier Drop"],
  },
  fire: {
    name: "Fire Oven",
    base: "toaster",
    mix: ["micro", "toaster"],
    orb: "#ff6a1f",
    cost: 600,
    range: 165,
    rate: 1.4,
    dmg: 5,
    up: ["Hotter", "Chili oil", "Inferno", "Volcano Oven"],
  },
  gatling: {
    name: "Gatling Shaker",
    base: "pepper",
    mix: ["pepper", "pepper"],
    orb: "#b6ff3b",
    cost: 600,
    range: 155,
    rate: 0.18,
    dmg: 2,
    up: ["More barrels", "Oiled gears", "Pepper storm", "Cannon Barrage"],
  },
  megatoast: {
    name: "Mega Toaster",
    base: "toaster",
    mix: ["toaster", "toaster"],
    orb: "#ffb02e",
    cost: 600,
    range: 190,
    rate: 1,
    dmg: 7,
    up: ["Family loaf", "Extra crispy", "Bakery blast", "Bread Apocalypse"],
  },
  blizzard: {
    name: "Blizzard Machine",
    base: "freezer",
    mix: ["freezer", "freezer"],
    orb: "#e8fbff",
    cost: 600,
    range: 135,
    rate: 0.7,
    dmg: 2,
    up: ["Snowstorm", "Hailstones", "Ice age", "Whiteout"],
  },
  thunder: {
    name: "Thunder Oven",
    base: "micro",
    mix: ["micro", "micro"],
    orb: "#fff23d",
    cost: 600,
    range: 165,
    rate: 0.85,
    dmg: 8,
    up: ["Storm cloud", "Double bolt", "Mighty thunder", "Thor's Oven"],
  },
  bomber: {
    name: "Pepper Bomber",
    base: "toaster",
    mix: ["pepper", "toaster"],
    orb: "#ff3b3b",
    cost: 600,
    range: 175,
    rate: 1.3,
    dmg: 8,
    up: ["Bigger bombs", "Quick fuse", "Kaboom", "Mega Kaboom"],
  },
  laser: {
    name: "Laser Grinder",
    base: "pepper",
    mix: ["pepper", "micro"],
    orb: "#ff4fd8",
    cost: 600,
    range: 180,
    rate: 0.6,
    dmg: 5,
    up: ["Sharper beam", "Fast charge", "Mega laser", "Death Grinder"],
  },
  // TWEAK ME: Hydro Laser = Hose Tower + Laser Pointer. Its beam soaks gummies, and soaked gummies take extra damage.
  hydrolaser: {
    name: "Hydro Laser",
    base: "lasertower",
    mix: ["sink", "lasertower"],
    orb: "#35b8ff",
    cost: 600,
    range: 175,
    rate: 0.12,
    dmg: 1,
    desc: "A laser that soaks gummies. Soaked gummies take extra damage!",
    up: ["Twin streams", "Soaking beam", "Tsunami laser", "Tsunami Cannon"],
  },
  // TWEAK ME: Frost Hose = Hose Tower + Ice Tray. Every pulse soaks gummies and then freezes them solid, and leaves slowing puddles.
  frosthose: {
    name: "Frost Hose",
    base: "freezer",
    mix: ["sink", "freezer"],
    orb: "#8fe3ff",
    cost: 600,
    range: 130,
    rate: 1.6,
    dmg: 3,
    desc: "Soaks gummies, then freezes them solid. Leaves icy puddles!",
    up: ["Deep freeze", "Glacier puddles", "Frozen flood", "Frozen Tsunami"],
  },
  // TWEAK ME: Steam Oven = Hose Tower + Toast Popper. Wet toast soaks gummies. A soaked gummy that is on fire goes POOF in a steam blast.
  steamoven: {
    name: "Steam Oven",
    base: "toaster",
    mix: ["sink", "toaster"],
    orb: "#dfeaf5",
    cost: 600,
    range: 175,
    rate: 1.2,
    dmg: 6,
    desc: "Soggy toast soaks gummies. Soaked gummies that are burning blow up in steam!",
    up: ["Hot steam", "Soaking splash", "Steam storm", "Steam Explosion"],
  },
  // TWEAK ME: Laser Shaker = Laser Pointer + Pepper Shaker. Long range, fast pepper-lasers that pierce. Stay on one gummy and the shots heat up!
  lasershaker: {
    name: "Laser Shaker",
    base: "pepper",
    mix: ["lasertower", "pepper"],
    orb: "#ff2b4e",
    cost: 600,
    range: 240,
    rate: 0.9,
    dmg: 5,
    desc: "Long-range laser peppers that pierce and heat up on one target",
    up: ["Red hot lens", "Double barrel", "Death ray", "Sun Ray"],
  },
  // TWEAK ME: Prism Oven = Laser Pointer + Microwave. A laser through a prism splits into lots of beams. The front gummy gets the strongest beam.
  prismoven: {
    name: "Prism Oven",
    base: "micro",
    mix: ["lasertower", "micro"],
    orb: "#ff7ad9",
    cost: 600,
    range: 170,
    rate: 0.8,
    dmg: 3,
    desc: "Splits a laser into many beams. The front gummy gets the strongest one!",
    up: ["More beams", "Hot prism", "Rainbow storm", "Supernova Prism"],
  },
  // TWEAK ME: Frost Laser = Laser Pointer + Ice Tray. An icy beam that slows gummies and sometimes freezes them solid. Frozen gummies SHATTER for extra damage!
  frostlaser: {
    name: "Frost Laser",
    base: "lasertower",
    mix: ["lasertower", "freezer"],
    orb: "#9fe8ff",
    cost: 600,
    range: 180,
    rate: 0.12,
    dmg: 1,
    desc: "A freezing beam. Frozen gummies shatter for extra damage!",
    up: ["Cold snap", "Twin beams", "Absolute zero", "Frostbite Ray"],
  },
  // TWEAK ME: Laser Toaster = Laser Pointer + Toast Popper. The toast crashes down and lasers shoot out of the crash in every direction.
  lasertoaster: {
    name: "Laser Toaster",
    base: "toaster",
    mix: ["lasertower", "toaster"],
    orb: "#ff4f6a",
    cost: 600,
    range: 185,
    rate: 1.1,
    dmg: 6,
    desc: "Toast crashes down and lasers shoot out of the crash!",
    up: ["More rays", "Hot rays", "Disco toast", "Disco Inferno"],
  },
  // TWEAK ME: Bakery fusions. income = coins baked every 3 seconds.
  factory: {
    name: "Cookie Factory",
    base: "bakery",
    mix: ["bakery", "bakery"],
    orb: "#ffc928",
    cost: 1800,
    range: 0,
    rate: 3,
    dmg: 0,
    income: 105,
    up: ["Conveyor belt", "Night shift", "Cookie empire"],
  },
  coincannon: {
    name: "Coin Cannon",
    base: "pepper",
    mix: ["bakery", "pepper"],
    orb: "#ffd23f",
    cost: 1800,
    range: 150,
    rate: 0.45,
    dmg: 3,
    income: 42,
    up: ["Shiny coins", "Coin spray", "Jackpot"],
  },
  donut: {
    name: "Donut Launcher",
    base: "toaster",
    mix: ["bakery", "toaster"],
    orb: "#ff8cc6",
    cost: 1800,
    range: 170,
    rate: 1.3,
    dmg: 6,
    income: 42,
    up: ["Sprinkles", "Double glaze", "Giant donut"],
  },
  icecream: {
    name: "Ice Cream Truck",
    base: "freezer",
    mix: ["bakery", "freezer"],
    orb: "#ffb3d9",
    cost: 1800,
    range: 120,
    rate: 1,
    dmg: 2,
    income: 48,
    up: ["Extra scoop", "Waffle cone", "Sundae supreme"],
  },
  goldzap: {
    name: "Golden Zapper",
    base: "micro",
    mix: ["bakery", "micro"],
    orb: "#ffe45c",
    cost: 1800,
    range: 145,
    rate: 1.2,
    dmg: 5,
    income: 42,
    up: ["Gold coil", "Treasure spark", "Midas touch"],
  },
  cakemixer: {
    name: "Cake Mixer",
    base: "blender",
    mix: ["bakery", "blender"],
    orb: "#ffb3d9",
    cost: 1800,
    range: 80,
    rate: 0.2,
    dmg: 1,
    income: 36,
    desc: "Chops gummies and bakes coins",
    up: ["Whisk speed", "Big bowl", "Wedding cake"],
  },
  sugarlaser: {
    name: "Sugar Laser",
    base: "lasertower",
    mix: ["bakery", "lasertower"],
    orb: "#ff8cc6",
    cost: 1800,
    range: 140,
    rate: 0.18,
    dmg: 0.7,
    income: 36,
    desc: "A sweet beam that bakes coins",
    up: ["Sprinkle beam", "Caramel beam", "Rainbow beam"],
  },
  syrupfountain: {
    name: "Syrup Fountain",
    base: "sink",
    mix: ["bakery", "sink"],
    orb: "#c98a44",
    cost: 1800,
    range: 130,
    rate: 1,
    dmg: 11,
    income: 42,
    desc: "Sticky syrup that bakes coins",
    up: ["Thick syrup", "Chocolate river", "Syrup flood"],
  },
});
// TWEAK ME: BAKERY FUSION UPGRADES. Each one has its own path of 4 upgrades, and the 4th is its own tier 4.
// fn changes the gadget's numbers (s) on top of the one before. desc is what the menu says.
// income is coins baked every 3 seconds (every = seconds between bakes). A higher number in BAKE_MULT = more money.
const BAKE_MULT = [1, 1.65, 2.4, 3.3, 5];
const inc = (b, L) => Math.round(b.income * BAKE_MULT[L]);
const BAKE_UP = {
  factory: [
    { name: "Conveyor belt", desc: () => "Bakes $160 each time", fn: (s) => (s.income = 160) },
    { name: "Night shift", desc: () => "Bakes every 2 seconds instead of 3", fn: (s) => (s.every = 2) },
    { name: "Cookie empire", desc: () => "Bakes $200 each time, plus 2 cookies and $100 after every wave", fn: (s) => ((s.income = 200), (s.roundCookies = 2), (s.roundCoins = 100)) },
    { name: "Mega Factory", desc: () => "Bakes $260 every 1.5 seconds, plus 5 cookies and $500 after every wave", fn: (s) => ((s.income = 260), (s.every = 1.5), (s.roundCookies = 5), (s.roundCoins = 500)) },
  ],
  coincannon: [
    { name: "Shiny coins", desc: (b) => "Coins pierce 3 more gummies. Bakes $" + inc(b, 1), fn: (s, b) => ((s.pierce = 5), (s.income = inc(b, 1))) },
    { name: "Coin spray", desc: (b) => "Fires two coins at once. Bakes $" + inc(b, 2), fn: (s, b) => ((s.shots = 2), (s.income = inc(b, 2))) },
    { name: "Hot streak", desc: (b) => "Stay on one gummy and the coins hit up to 3 times harder. Bakes $" + inc(b, 3), fn: (s, b) => ((s.heat = 3), (s.income = inc(b, 3))) },
    { name: "Jackpot Cannon", desc: (b) => "Coins chase gummies, pierce 20, and fire twice as fast. Bakes $" + inc(b, 4), fn: (s, b) => ((s.homing = true), (s.pierce = 20), (s.rate *= 0.5), (s.dmg *= 2), (s.income = inc(b, 4))) },
  ],
  donut: [
    { name: "Hot sprinkles", desc: (b) => "Donuts set gummies on fire. Bakes $" + inc(b, 1), fn: (s, b) => ((s.burn = s.dmg * 0.6), (s.income = inc(b, 1))) },
    { name: "Double glaze", desc: (b) => "Throws two donuts at once. Bakes $" + inc(b, 2), fn: (s, b) => ((s.catapults = 2), (s.income = inc(b, 2))) },
    { name: "Long throw", desc: (b) => "Donuts fly 35% further and splash much bigger. Bakes $" + inc(b, 3), fn: (s, b) => ((s.range *= 1.35), (s.splash = 100), (s.income = inc(b, 3))) },
    { name: "Giant Donut", desc: (b) => "Giant donuts: 3 times the damage, a huge splash, three at once. Bakes $" + inc(b, 4), fn: (s, b) => ((s.dmg *= 3), (s.splash = 130), (s.catapults = 3), (s.income = inc(b, 4))) },
  ],
  icecream: [
    { name: "Extra scoop", desc: (b) => "Gummies move 20% slower. Bakes $" + inc(b, 1), fn: (s, b) => ((s.slow = 0.4), (s.income = inc(b, 1))) },
    { name: "Waffle cone", desc: (b) => "The truck's music reaches 40% further. Bakes $" + inc(b, 2), fn: (s, b) => ((s.range *= 1.4), (s.income = inc(b, 2))) },
    { name: "Triple scoop", desc: (b) => "Chills 40% faster, hits twice as hard, and gummies are slower still. Bakes $" + inc(b, 3), fn: (s, b) => ((s.slow = 0.3), (s.rate *= 0.6), (s.dmg *= 2), (s.income = inc(b, 3))) },
    { name: "Sundae Storm", desc: (b) => "Gummies crawl, and it chills twice as fast with 4 times the damage. Bakes $" + inc(b, 4), fn: (s, b) => ((s.slow = 0.15), (s.rate *= 0.5), (s.dmg *= 4), (s.income = inc(b, 4))) },
  ],
  goldzap: [
    { name: "Gold coil", desc: (b) => "Zaps 6 gummies at once instead of 3. Bakes $" + inc(b, 1), fn: (s, b) => ((s.chains = 6), (s.income = inc(b, 1))) },
    { name: "Treasure spark", desc: (b) => "Zaps hit 50% harder and come 20% faster. Bakes $" + inc(b, 2), fn: (s, b) => ((s.dmg *= 1.5), (s.rate *= 0.8), (s.income = inc(b, 2))) },
    { name: "Long arcs", desc: (b) => "Zaps jump to 9 gummies and reach 30% further. Bakes $" + inc(b, 3), fn: (s, b) => ((s.chains = 9), (s.range *= 1.3), (s.income = inc(b, 3))) },
    { name: "Midas Storm", desc: (b) => "Zaps 16 gummies at once, 3 times harder, twice as fast. Bakes $" + inc(b, 4), fn: (s, b) => ((s.chains = 16), (s.dmg *= 3), (s.rate *= 0.5), (s.income = inc(b, 4))) },
  ],
  cakemixer: [
    { name: "Whisk speed", desc: (b) => "Whisks 40% faster. Bakes $" + inc(b, 1), fn: (s, b) => ((s.rate *= 0.6), (s.income = inc(b, 1))) },
    { name: "Big bowl", desc: (b) => "A much bigger bowl that reaches 60% further. Bakes $" + inc(b, 2), fn: (s, b) => ((s.range *= 1.6), (s.income = inc(b, 2))) },
    { name: "Batter spin", desc: (b) => "Spinning batter flings gummies back down the track. Bakes $" + inc(b, 3), fn: (s, b) => ((s.yank = 40), (s.income = inc(b, 3))) },
    { name: "Wedding cake", desc: (b) => "Every 4 seconds sucks gummies in and flings them far back. Bakes $" + inc(b, 4), fn: (s, b) => ((s.range = Math.max(s.range, 190)), (s.suckEvery = 4), (s.launch = 220), (s.dmg *= 2), (s.income = inc(b, 4))) },
  ],
  sugarlaser: [
    { name: "Sprinkle beams", desc: (b) => "Fires 3 beams at once. Bakes $" + inc(b, 1), fn: (s, b) => ((s.beams = 3), (s.income = inc(b, 1))) },
    { name: "Caramel beam", desc: (b) => "Thick caramel beams hit 60% harder and reach 20% further. Bakes $" + inc(b, 2), fn: (s, b) => ((s.dmg *= 1.6), (s.range *= 1.2), (s.income = inc(b, 2))) },
    { name: "Candy bounce", desc: (b) => "Beams bounce off the walls 4 times, pierce everything and hit twice as hard. Bakes $" + inc(b, 3), fn: (s, b) => ((s.bounces = 4), (s.pierce = 40), (s.range *= 1.3), (s.dmg *= 2), (s.income = inc(b, 3))) },
    { name: "Rainbow Burst", desc: (b) => "12 rainbow beams spin around in every direction, 3 times the damage. Bakes $" + inc(b, 4), fn: (s, b) => ((s.directions = 12), (s.bounces = 3), (s.dmg *= 3), (s.income = inc(b, 4))) },
  ],
  syrupfountain: [
    { name: "Thick syrup", desc: (b) => "Gummies move slower in the syrup. Bakes $" + inc(b, 1), fn: (s, b) => ((s.slow = 0.45), (s.income = inc(b, 1))) },
    { name: "Chocolate river", desc: (b) => "Every pulse pushes gummies back, and reaches further. Bakes $" + inc(b, 2), fn: (s, b) => ((s.push = 40), (s.range *= 1.25), (s.income = inc(b, 2))) },
    { name: "Hot caramel", desc: (b) => "Pulses hit 80% harder and the gummies are stickier. Bakes $" + inc(b, 3), fn: (s, b) => ((s.dmg *= 1.8), (s.slow = 0.3), (s.income = inc(b, 3))) },
    { name: "Syrup Flood", desc: (b) => "A giant flood: 3 times the damage, a huge reach, pushes gummies way back. Bakes $" + inc(b, 4), fn: (s, b) => ((s.range *= 1.6), (s.push = 90), (s.slow = 0.2), (s.dmg *= 3), (s.rate *= 0.6), (s.income = inc(b, 4))) },
  ],
};
for (const [k, list] of Object.entries(BAKE_UP)) TT[k].up = list.map((u) => u.name);
// what each Bakery fusion can do before any upgrade, then the upgrades stacked on top
function bakeStats(t, s, b, L) {
  s.range = b.range;
  s.rate = b.rate * FUSE_SPEED;
  s.dmg = b.dmg * FUSE_BUFF;
  s.income = b.income;
  if (t.type === "coincannon") s.pierce = 2;
  if (t.type === "donut") s.splash = 70;
  if (t.type === "icecream") s.slow = 0.5;
  if (t.type === "goldzap") s.chains = 3;
  if (t.type === "sugarlaser") ((s.heat = 2), (s.beams = 1));
  if (t.type === "syrupfountain") ((s.slow = 0.6), (s.push = 0));
  for (let i = 0; i < L && i < 4; i++) BAKE_UP[t.type][i].fn(s, b);
}
// TWEAK ME: UNIQUE UPGRADES. A fusion listed here has its own upgrades on each path (instead of the same old damage, speed and range).
// name and desc are what the menu shows. fn changes the gadget's numbers (s), on top of the upgrades before it.
const CUSTOM_UP = {
  gatling: {
    // POWER path: the Relentless Gatling. It never stops, stuns, shoves, and ends in the Peppercorn Apocalypse.
    power: [
      { name: "Relentless Gatling", desc: () => "Never stops firing: it shoots twice as fast, with no breaks", fn: (s) => { s.rate *= 0.5; s.dmg *= 1.5; } },
      { name: "Hard Pepper", desc: () => "Hard peppercorns hit 50% harder, and every shot has a 20% chance to stun the gummy", fn: (s) => { s.dmg *= 1.5; s.stun = 0.6; s.stunChance = 0.2; } },
      { name: "Auto Gatling", desc: () => "Even faster shooting, and every hit shoves the gummy backwards", fn: (s) => { s.rate *= 0.6; s.dmg *= 1.5; s.push = 6; s.pierce = 4; } },
      { name: "Peppercorn Apocalypse", desc: () => "Hits 3 times harder. Every gummy popped by a peppercorn makes a free Pepper Shaker that fights for 35 seconds", fn: (s) => { s.dmg *= 3; s.pierce = 8; s.apocalypse = true; } },
    ],
    // SPEED path: the Spice Rack. Two barrels, hot ghost peppers, bouncing peppercorns and a pepper nova.
    speed: [
      { name: "Double Barrel", desc: () => "Two barrels shoot side by side, 40% faster", fn: (s) => { s.shots = 2; s.rate *= 0.6; s.dmg *= 1.3; } },
      { name: "Ghost Pepper", desc: () => "Ghost peppers set gummies on fire", fn: (s) => { s.dmg *= 1.3; s.burn = s.dmg * 0.8; } },
      { name: "Ricochet Corns", desc: () => "Peppercorns bounce to 2 more gummies after every hit, and reach further", fn: (s) => { s.bounce = 2; s.range *= 1.2; s.rate *= 0.8; } },
      { name: "Pepper Nova", desc: () => "Hits twice as hard, and every 2 seconds bursts a ring of 16 peppercorns in every direction", fn: (s) => { s.dmg *= 2; s.pierce = 6; s.range *= 1.2; s.nova = 2; } },
    ],
  },
  iceshooter: {
    // POWER path: the Hot 'n Cold path. Snow turns into lava, fire peppercorns pelt from the sides, and the Kingdom attacks everywhere.
    power: [
      { name: "Snow to Fire", desc: () => "Shots leave snow that slows gummies. After 3 seconds the snow turns into burning lava!", fn: (s) => { s.snow = { r: 42, time: 3, slow: 0.5, dps: s.dmg * 2, lavaLife: 4 }; } },
      { name: "Colder Cannon", desc: () => "Hits 60% harder, and the snow lasts twice as long (6 seconds) before it turns to lava", fn: (s) => { s.dmg *= 1.6; s.snow = { ...s.snow, time: 6, slow: 0.4, dps: s.dmg * 2 }; } },
      { name: "Pelting Peppercorns", desc: () => "Two extra shooters, one on each side, pelt gummies with fire peppercorns", fn: (s) => { s.sideRate = 0.4; s.sideDmg = s.dmg * 0.5; s.sideFire = true; s.burn = s.dmg * 0.6; } },
      { name: "Hot 'n Cold Kingdom", desc: () => "Hits 2.5 times harder, the lava lasts twice as long, and every 1.2 seconds it launches fire and ice peppercorns at EVERY gummy on the map", fn: (s) => { s.dmg *= 2.5; s.snow = { ...s.snow, dps: s.dmg * 2, lavaLife: 8 }; s.sideDmg = s.dmg * 0.4; s.burn = s.dmg * 0.4; s.kingdom = 1.2; } },
    ],
    // SPEED path: the Blizzard path. Colder corns, a fan of shots, shattering slowed gummies, and a blizzard from the sky.
    speed: [
      { name: "Snow Cone Rounds", desc: () => "Colder peppercorns slow gummies more and pierce 3 more gummies", fn: (s) => { s.slow = 0.3; s.pierce = 5; s.dmg *= 1.2; } },
      { name: "Frozen Fan", desc: () => "Shoots three peppercorns in a fan", fn: (s) => { s.fan = true; s.rate *= 0.8; } },
      { name: "Cold Snap", desc: () => "Gummies that are slowed take double damage from peppercorns", fn: (s) => { s.chillBonus = 2; } },
      { name: "Blizzard Barrage", desc: () => "Hits twice as hard, reaches further, and every 1.5 seconds a blizzard of ice shards rains down on 10 gummies anywhere on the map", fn: (s) => { s.dmg *= 2; s.range *= 1.3; s.blizzard = 1.5; } },
    ],
  },
  blizzard: {
    // POWER path: Deep Freeze. Frost marks freeze gummies solid, frozen gummies shatter, the ground turns to ice, and then a Whiteout hits the whole map.
    power: [
      { name: "Frostbite", desc: () => "Every pulse puts a frost mark on gummies. Three marks freeze a gummy solid for 1.5 seconds", fn: (s) => { s.slow = 0.32; s.frost = 3; s.freeze = 1.5; } },
      { name: "Shatter", desc: () => "Hits 60% harder, and frozen gummies take 3 times damage from every pulse", fn: (s) => { s.dmg *= 1.6; s.shatter = 3; } },
      { name: "Permafrost", desc: () => "Every pulse leaves icy ground that keeps slowing gummies for 5 seconds", fn: (s) => { s.slow = 0.24; s.ice = { r: 40, time: 5, slow: 0.35 }; } },
      { name: "Whiteout", desc: () => "Hits twice as hard, freezes gummies for longer, and every 12 seconds a whiteout freezes EVERY gummy on the whole map for 1.8 seconds", fn: (s) => { s.dmg *= 2; s.slow = 0.15; s.freeze = 2.2; s.whiteout = 12; s.whiteoutTime = 1.8; } },
    ],
    // SPEED path: Polar Winds. A wider, faster storm that shoves gummies backwards and rains icicles.
    speed: [
      { name: "Cold Front", desc: () => "Reaches 40% further and pulses 30% faster", fn: (s) => { s.range *= 1.4; s.rate *= 0.7; s.slow = 0.32; } },
      { name: "Snowdrift", desc: () => "Every pulse blows gummies backwards", fn: (s) => { s.push = 12; s.slow = 0.24; } },
      { name: "Icicle Rain", desc: () => "Hits 60% harder, and every pulse also drops 4 icicles on random gummies for 3 times damage", fn: (s) => { s.dmg *= 1.6; s.icicles = 4; } },
      { name: "Polar Vortex", desc: () => "A giant storm: reaches much further, pulses twice as fast, blows gummies back so hard they can hardly move forward, and rains 8 icicles", fn: (s) => { s.range *= 1.5; s.rate *= 0.5; s.push = 25; s.dmg *= 2; s.icicles = 8; s.slow = 0.12; } },
    ],
  },
  bomber: {
    // POWER path: Demolition. Cluster bombs, napalm, armor busting, and a giant Kaboom.
    power: [
      { name: "Cluster Bombs", desc: () => "Hits 20% harder, and every bomb splits into 4 little bombs when it lands", fn: (s) => { s.dmg *= 1.2; s.cluster = 4; } },
      { name: "Napalm", desc: () => "Bombs leave burning ground for 4 seconds and set gummies on fire", fn: (s) => { s.dmg *= 1.3; s.lava = s.dmg * 0.5; s.burn = s.dmg * 0.4; } },
      { name: "Armor Buster", desc: () => "Bombs are 40% bigger and hit armored gummies (like Jawbreakers and bosses) for double damage", fn: (s) => { s.armorBust = 2; s.splash *= 1.4; } },
      { name: "Mega Kaboom", desc: () => "Hits 2.5 times harder and throws 30% faster, and every 6 seconds a giant Kaboom drops on the gummy closest to the cookie jar and hits 10 times harder", fn: (s) => { s.dmg *= 2.5; s.rate *= 0.7; s.kaboom = 6; } },
    ],
    // SPEED path: Air Raid. Quick fuses, twin bombs, explosions that go off twice, and a bombing run along the track.
    speed: [
      { name: "Quick Fuse", desc: () => "Throws bombs 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Twin Bombs", desc: () => "Throws two bombs at once", fn: (s) => { s.catapults = 2; s.dmg *= 1.2; } },
      { name: "Chain Reaction", desc: () => "Every explosion goes off a second time, a bit bigger", fn: (s) => { s.echo = true; } },
      { name: "Carpet Bombs", desc: () => "Hits 50% harder and throws 30% faster, and every 5 seconds a bombing run drops 14 bombs along the track in front of the gummies closest to the cookie jar", fn: (s) => { s.dmg *= 1.5; s.rate *= 0.7; s.carpet = 5; } },
    ],
  },
  icecube: {
    // POWER path: Cold Storage. Big cubes, a shock when gummies thaw, frozen gummies take extra damage from EVERYTHING, and a falling glacier.
    power: [
      { name: "Big Cubes", desc: () => "Hits 20% harder, cubes are 40% bigger, and gummies stay frozen for 1.6 seconds", fn: (s) => { s.dmg *= 1.2; s.splash *= 1.4; s.stun = 1.6; } },
      { name: "Thermal Shock", desc: () => "Hits 20% harder, and a gummy takes a big hit (6 times the cube's damage) the moment it thaws out", fn: (s) => { s.dmg *= 1.2; s.thaw = 6; } },
      { name: "Freezer Burn", desc: () => "Throws 20% faster, and frozen gummies take 50% more damage from EVERY gadget you own", fn: (s) => { s.rate *= 0.8; s.amp = 0.5; } },
      { name: "Glacier Drop", desc: () => "Hits 2.5 times harder and throws 30% faster, and every 8 seconds a giant glacier crushes the biggest crowd of gummies and freezes everything near it for 3 seconds", fn: (s) => { s.dmg *= 2.5; s.rate *= 0.7; s.glacier = 8; } },
    ],
    // SPEED path: Cube Machine. Quick throws, bouncing cubes, a slippery ice rink, and a machine gun of cubes.
    speed: [
      { name: "Quick Freeze", desc: () => "Throws cubes 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Bouncing Cubes", desc: () => "After landing, every cube bounces on to the nearest other gummy and freezes it too", fn: (s) => { s.bounceCube = true; s.dmg *= 1.2; } },
      { name: "Slip 'n Slide", desc: () => "Cubes leave a slippery ice rink for 5 seconds. Gummies on it slow down and slide backwards", fn: (s) => { s.rink = { r: 55, time: 5, back: 35, slow: 0.4 }; } },
      { name: "Cube Machine", desc: () => "Throws cubes twice as fast, three at once", fn: (s) => { s.rate *= 0.5; s.catapults = 3; } },
    ],
  },
  megatoast: {
    // POWER path: Stack Attack. Crumbs that hurt, toast that stacks up, a toaster that warms up, and a sky full of toast.
    power: [
      { name: "Crumb Trail", desc: () => "Every slice leaves crumbs on the ground for 4 seconds that hurt any gummy standing in them", fn: (s) => { s.crumbs = { r: 45, time: 4, dps: s.dmg * 1.2 }; } },
      { name: "Toast Stack", desc: () => "Every slice that hits the same gummy stacks up: +20% damage for each slice, up to 5 stacks", fn: (s) => { s.stack = 0.2; s.dmg *= 1.2; } },
      { name: "Warm Up", desc: () => "The longer it keeps firing, the faster it gets, up to 3 times faster", fn: (s) => { s.warm = 3; s.splash *= 1.2; } },
      { name: "Bread Apocalypse", desc: () => "Hits twice as hard, and every 7 seconds 18 slices of toast rain down on gummies anywhere on the map", fn: (s) => { s.dmg *= 2; s.rainToast = 7; s.crumbs = { ...s.crumbs, dps: s.dmg * 1.2 }; } },
    ],
    // SPEED path: Skipping Toast. Fast pops, toast that skips along the track, lucky golden slices that pay coins, and a blizzard of toast.
    speed: [
      { name: "Quick Pop", desc: () => "Pops toast 40% faster and reaches 20% further", fn: (s) => { s.rate *= 0.6; s.range *= 1.2; } },
      { name: "Skipping Toast", desc: () => "After landing, the toast skips 2 more times along the track towards the cookie jar", fn: (s) => { s.skip = 2; } },
      { name: "Lucky Slice", desc: () => "1 slice in 6 is GOLDEN: it hits 5 times harder and pays $3", fn: (s) => { s.golden = 0.17; s.dmg *= 1.2; } },
      { name: "Toast Blizzard", desc: () => "Pops toast 2.5 times faster, 1 slice in 3 is golden, and every slice skips 3 times", fn: (s) => { s.rate *= 0.4; s.golden = 0.34; s.skip = 3; } },
    ],
  },
  laser: {
    // POWER path: Death Grinder. Sparks that arc, armor that gets ripped off, a beam through everything, and giant death rays.
    power: [
      { name: "Sparks", desc: () => "Hits 20% harder and pierces 8 gummies. Every hit shocks the gummy and arcs lightning to 2 nearby gummies for half damage", fn: (s) => { s.dmg *= 1.2; s.pierce = 8; s.arc = 2; } },
      { name: "Armor Shredder", desc: () => "Hits 30% harder, and every hit rips the armor off a gummy for good, so Jawbreakers and bosses take full damage", fn: (s) => { s.dmg *= 1.3; s.strip = true; } },
      { name: "Mega Laser", desc: () => "Hits 50% harder, reaches 30% further, and the beam pierces EVERY gummy in a line", fn: (s) => { s.dmg *= 1.5; s.range *= 1.3; s.pierce = 99; } },
      { name: "Death Grinder", desc: () => "Hits twice as hard and shoots 30% faster, and every 6 seconds it fires 5 giant death rays at the gummies closest to the cookie jar. Each ray hits everything in line for 8 times damage", fn: (s) => { s.dmg *= 2; s.rate *= 0.7; s.deathRay = 6; } },
    ],
    // SPEED path: Overdrive. A fast charge, twin lasers, gummies that burst when popped, and an overdrive mode.
    speed: [
      { name: "Fast Charge", desc: () => "Shoots 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Twin Lasers", desc: () => "Two lasers side by side, and 20% more damage", fn: (s) => { s.shots = 2; s.dmg *= 1.2; } },
      { name: "Gummy Grinder", desc: () => "Gummies popped by the lasers burst into sparks that hurt every gummy near them", fn: (s) => { s.burst = true; } },
      { name: "Grinder Gatling", desc: () => "Hits 50% harder and shoots 20% faster, and every 10 seconds it goes into OVERDRIVE for 4 seconds: it shoots 4 times faster and pierces everything", fn: (s) => { s.dmg *= 1.5; s.rate *= 0.8; s.overdrive = 10; } },
    ],
  },
  fire: {
    // POWER path: Inferno. Fire that spreads, flaming pizzas, dragon breath, and a river of lava.
    power: [
      { name: "Chili Oil", desc: () => "Hits 20% harder with a 30% bigger splash, and fire spreads: burning gummies set fire to the gummies right next to them", fn: (s) => { s.dmg *= 1.2; s.splash *= 1.3; s.burn = s.dmg; s.spread = 75; } },
      { name: "Pizza Oven", desc: () => "Hits 20% harder, and every 5th shot is a FLAMING PIZZA: 4 times the damage, a huge splash and burning ground", fn: (s) => { s.dmg *= 1.2; s.burn = s.dmg; s.pizza = 5; } },
      { name: "Dragon Breath", desc: () => "Every 1.5 seconds it also breathes a cone of fire at the closest gummy that burns and hurts everything in it", fn: (s) => { s.breath = 1.5; } },
      { name: "Volcano Oven", desc: () => "Hits 2.5 times harder and shoots 30% faster, and every 9 seconds the volcano erupts: a river of lava flows down the track in front of the gummies closest to the cookie jar", fn: (s) => { s.dmg *= 2.5; s.burn = s.dmg; s.rate *= 0.7; s.volcano = 9; } },
    ],
    // SPEED path: Flame Fountain. A fast flame, a ring of fire, backdraft explosions, and a fountain of fireballs.
    speed: [
      { name: "Fast Flame", desc: () => "Shoots 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Ring of Fire", desc: () => "Hits 20% harder, and the oven's own heat keeps every gummy near it burning", fn: (s) => { s.dmg *= 1.2; s.burn = s.dmg; s.aura = true; s.auraBurn = s.dmg * 1.2; } },
      { name: "Backdraft", desc: () => "Burning gummies explode when they pop, hurting and burning the gummies next to them (this works for every gadget you own)", fn: (s) => { s.backdraft = s.dmg * 1.5; } },
      { name: "Flame Fountain", desc: () => "Shoots 30% faster, throws 3 fireballs at once, and the ring of fire burns twice as hard", fn: (s) => { s.rate *= 0.7; s.catapults = 3; s.auraBurn *= 2; } },
    ],
  },
  lasertoaster: {
    // POWER path: Disco Inferno. A disco ball that keeps shooting, lasers that hunt, a bass drop, and a disco party.
    power: [
      { name: "Disco Ball", desc: () => "Shoots 4 lasers, and every crash leaves a disco ball for 3 seconds that keeps shooting lasers every half second", fn: (s) => { s.rays = 4; s.rayLen = 140; s.disco = true; } },
      { name: "Spotlight", desc: () => "Hits 30% harder, and the lasers hunt: each one aims at one of the closest gummies instead of shooting randomly", fn: (s) => { s.dmg *= 1.3; s.rays = 5; s.seek = true; } },
      { name: "Bass Drop", desc: () => "Every 4th toast is a BASS DROP: a shockwave shoves every gummy in a huge circle backwards and stuns them for a moment", fn: (s) => { s.bassDrop = 4; s.rayLen *= 1.2; } },
      { name: "Disco Inferno", desc: () => "Hits 60% harder and shoots 30% faster, with 8 lasers. Every 8 seconds a DISCO PARTY: 6 disco balls land on the track in front of the gummies closest to the cookie jar and shoot lasers for 4 seconds", fn: (s) => { s.dmg *= 1.6; s.rate *= 0.7; s.rays = 8; s.party = 8; } },
    ],
    // SPEED path: Strobe Storm. Faster toast, lasers that split, lasers that spin, and a storm of toast.
    speed: [
      { name: "Quick Toast", desc: () => "Pops toast 40% faster, with 4 lasers", fn: (s) => { s.rate *= 0.6; s.rays = 4; } },
      { name: "Prism Split", desc: () => "Every laser splits in two at its tip", fn: (s) => { s.split = true; } },
      { name: "Laser Sweep", desc: () => "After a crash the lasers spin around in a full circle, sweeping the ground, with 5 lasers", fn: (s) => { s.sweep = true; s.rays = 5; } },
      { name: "Strobe Storm", desc: () => "Pops toast 70% faster, 2 toasts at once, with 6 lasers each", fn: (s) => { s.rate *= 0.6; s.catapults = 2; s.rays = 6; } },
    ],
  },
  steamoven: {
    // POWER path: Steam Explosion. Pressure that builds, gummies that boil, steam vents, and a map-wide explosion.
    power: [
      { name: "Pressure Cooker", desc: () => "Hits 20% harder, and pressure builds: every toast that hits a gummy adds one. At 5 pressure the gummy bursts in a cloud of steam for 3 times damage, hurting the gummies next to it too", fn: (s) => { s.dmg *= 1.2; s.pressure = 5; } },
      { name: "Boiling Point", desc: () => "Soaked gummies slowly boil: they keep taking damage for as long as they stay wet (even from a Hose Tower's water)", fn: (s) => { s.boil = s.dmg * 0.5; } },
      { name: "Steam Vents", desc: () => "Every crash opens a steam vent for 5 seconds that scalds gummies and blows them backwards", fn: (s) => { s.vent = { r: 50, time: 5, back: 40, dps: s.dmg * 0.5 }; } },
      { name: "Steam Explosion", desc: () => "Hits twice as hard and shoots 20% faster, and every 8 seconds a giant steam explosion soaks and scalds EVERY gummy on the whole map for 6 times damage", fn: (s) => { s.dmg *= 2; s.rate *= 0.8; s.steamBlast = 8; } },
    ],
    // SPEED path: Sauna Storm. Quick toast, soaked gummies that take extra damage, steam that chains, and a hot rain storm.
    speed: [
      { name: "Quick Toast", desc: () => "Shoots 40% faster and reaches 20% further", fn: (s) => { s.rate *= 0.6; s.range *= 1.2; } },
      { name: "Slippery When Wet", desc: () => "Soaked gummies take 40% more damage from EVERY gadget you own", fn: (s) => { s.wetAmp = 0.4; } },
      { name: "Chain Steam", desc: () => "Steam hits 50% harder, and when a burning gummy blows up in steam the blast jumps to the soaked gummies next to it", fn: (s) => { s.steam *= 1.5; s.chainSteam = true; } },
      { name: "Sauna Storm", desc: () => "Shoots 40% faster and hits 50% harder, and every 6 seconds a hot rain storm soaks and scalds 12 random gummies anywhere on the map", fn: (s) => { s.rate *= 0.6; s.dmg *= 1.5; s.storm = 6; } },
    ],
  },
  lasershaker: {
    // POWER path: Sniper. A hot lens, an executioner, an eagle eye, and a Sun Ray.
    power: [
      { name: "Red Hot Lens", desc: () => "Hits 20% harder. Staying on one gummy heats the beam up to 5 times harder, and it sets gummies on fire", fn: (s) => { s.dmg *= 1.2; s.heat = 5; s.burn = s.dmg * 0.6; } },
      { name: "Executioner", desc: () => "Hits 20% harder and pierces 6 gummies. Gummies under 35% health take 3 times damage from the laser", fn: (s) => { s.dmg *= 1.2; s.pierce = 6; s.exec = true; } },
      { name: "Eagle Eye", desc: () => "Hits 30% harder, reaches twice as far, and pierces 12 gummies", fn: (s) => { s.dmg *= 1.3; s.range *= 2; s.pierce = 12; } },
      { name: "Sun Ray", desc: () => "Hits twice as hard and heats up even more. Every 10 seconds it fires a SUN RAY: a giant beam through the toughest gummy on the map and everything behind it for 12 times damage", fn: (s) => { s.dmg *= 2; s.heat = 8; s.sunRay = 10; } },
    ],
    // SPEED path: Laser Hail. Quick zaps, twin barrels, a prism shot, and a hail of lasers.
    speed: [
      { name: "Quick Zap", desc: () => "Shoots 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Double Barrel", desc: () => "Two barrels side by side, 20% more damage, and pierces 6 gummies", fn: (s) => { s.shots = 2; s.dmg *= 1.2; s.pierce = 6; } },
      { name: "Prism Shot", desc: () => "Every laser splits in three when it hits its first gummy", fn: (s) => { s.prism = true; } },
      { name: "Laser Hail", desc: () => "Shoots 30% faster and reaches 30% further, and every shot also rains 4 extra lasers on random gummies in range", fn: (s) => { s.rate *= 0.7; s.range *= 1.3; s.hail = 4; } },
    ],
  },
  prismoven: {
    // POWER path: Supernova. A sharp lens, a beam that heats up, a giant rainbow beam, and a supernova.
    power: [
      { name: "Focused Lens", desc: () => "Fires 5 beams, and the front gummy's beam hits 6 times harder", fn: (s) => { s.chains = 5; s.prism = 6; } },
      { name: "Burn Through", desc: () => "Staying on the same front gummy heats up every beam, up to 3 times harder", fn: (s) => { s.heat = 3; s.dmg *= 1.2; } },
      { name: "Rainbow Beam", desc: () => "The front gummy's beam becomes a giant rainbow that burns through everything behind it too", fn: (s) => { s.rainbow = true; s.range *= 1.2; } },
      { name: "Supernova", desc: () => "Hits twice as hard, and every 8 seconds the prism goes SUPERNOVA: a huge flash hits EVERY gummy on the map for 8 times damage and blows them backwards", fn: (s) => { s.dmg *= 2; s.chains = 8; s.nova = 8; } },
    ],
    // SPEED path: Rainbow Blaster. A quick flash, a wide prism, a spectrum of effects that set off combos, and a beam at every gummy.
    speed: [
      { name: "Quick Flash", desc: () => "Flashes 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Wide Prism", desc: () => "Reaches 30% further and fires 10 beams at once", fn: (s) => { s.range *= 1.3; s.chains = 10; } },
      { name: "Spectrum", desc: () => "Each flash adds a random effect (fire, cold, wet or poison) to the 3 gummies in front. The beams are electric, so COMBOS go off!", fn: (s) => { s.spectrum = true; } },
      { name: "Rainbow Blaster", desc: () => "Flashes twice as fast, and fires a beam at EVERY gummy in range", fn: (s) => { s.rate *= 0.5; s.chains = 99; } },
    ],
  },
  frostlaser: {
    // POWER path: Absolute Zero. Two beams, cold that spreads, gummies that shatter, and a beam that freezes its target solid.
    power: [
      { name: "Deep Chill", desc: () => "Two beams at once, 30% more damage, heats up to 3 times harder, slows gummies a lot and sometimes freezes them", fn: (s) => { s.beams = 2; s.dmg *= 1.3; s.heat = 3; s.slow = 0.5; s.stunChance = 0.05; } },
      { name: "Cold Spread", desc: () => "Frozen gummies take 2.5 times beam damage, and cold spreads: gummies next to a slowed gummy get slowed too (this works for every gadget you own)", fn: (s) => { s.shatter = 2.5; s.coldSpread = 70; } },
      { name: "Shatter Point", desc: () => "Frozen gummies with under 30% health SHATTER instantly (this works for every gadget you own)", fn: (s) => { s.shatterPt = 0.3; s.stunChance = 0.1; } },
      { name: "Frostbite Ray", desc: () => "Hits 2.5 times harder with 3 beams and reaches 50% further. The gummy at the front is frozen solid for as long as a beam stays on it (bosses just crawl)", fn: (s) => { s.dmg *= 2.5; s.beams = 3; s.range *= 1.5; s.lockFreeze = true; } },
    ],
    // SPEED path: Aurora. Three beams, a spinning frost snowflake, freezes that chain, and the Aurora Beam.
    speed: [
      { name: "Triple Beam", desc: () => "Three beams at once, and 20% more damage", fn: (s) => { s.beams = 3; s.dmg *= 1.2; s.slow = 0.55; } },
      { name: "Frost Spin", desc: () => "Instead of aimed beams, 6 frost beams spin around in every direction, and hit 50% harder", fn: (s) => { s.directions = 6; s.bounces = 0; s.dmg *= 1.5; } },
      { name: "Chain Freeze", desc: () => "When a gummy freezes solid, the cold jumps to the closest gummy and freezes it for 1 second too (this works for every gadget you own)", fn: (s) => { s.chainFreeze = true; s.stunChance = 0.1; } },
      { name: "Aurora Beam", desc: () => "12 spinning aurora beams in every direction, hitting 50% harder, slowing gummies to a crawl and freezing them more often", fn: (s) => { s.directions = 12; s.dmg *= 1.5; s.slow = 0.3; s.stunChance = 0.1; s.color2 = "#ffffff"; } },
    ],
  },
  hydrolaser: {
    // POWER path: Tsunami. An undertow, a beam that bends through soaked gummies, puddles everywhere, and a giant wave.
    power: [
      { name: "Undertow", desc: () => "Two beams that hit 30% harder, and every hit drags the gummy backwards a little", fn: (s) => { s.beams = 2; s.dmg *= 1.3; s.pull = 3; s.slow = 0.65; } },
      { name: "Refraction", desc: () => "Hits 30% harder, and when a beam hits a soaked gummy it bends and jumps to the closest other gummy", fn: (s) => { s.dmg *= 1.3; s.refract = true; } },
      { name: "Flood Zone", desc: () => "Hits 40% harder, soaked gummies take 80% more damage from the beam, and every hit leaves a puddle for 4 seconds that keeps gummies soaked and slow", fn: (s) => { s.dmg *= 1.4; s.wetBonus = 1.8; s.flood = { puddleR: 35, puddleLife: 4, slow: 0.6, puddleDps: 0 }; } },
      { name: "Tsunami Cannon", desc: () => "Hits 2.5 times harder with 3 beams, and every 12 seconds a TSUNAMI sweeps the whole track: it soaks every gummy, hits them, and pushes them back", fn: (s) => { s.dmg *= 2.5; s.beams = 3; s.tsunami = 12; } },
    ],
    // SPEED path: Aqua Storm. Three streams, water that spreads, a water cutter that bounces, and a spinning storm.
    speed: [
      { name: "Triple Stream", desc: () => "Three beams at once, 20% more damage", fn: (s) => { s.beams = 3; s.dmg *= 1.2; s.slow = 0.65; } },
      { name: "Drench", desc: () => "Soaked gummies soak the gummies next to them (this works for every gadget you own)", fn: (s) => { s.wetSpread = 80; } },
      { name: "Water Cutter", desc: () => "Beams bounce off the walls twice, pierce 20 gummies, hit 2.5 times harder, and reach 40% further. Soaked gummies take 2.2 times damage", fn: (s) => { s.bounces = 2; s.pierce = 20; s.dmg *= 2.5; s.wetBonus = 2.2; s.range *= 1.4; } },
      { name: "Aqua Storm", desc: () => "10 spinning water beams in every direction, bouncing off the walls, hitting 2.5 times harder. Soaked gummies take 2.6 times damage", fn: (s) => { s.directions = 10; s.bounces = 2; s.dmg *= 2.5; s.wetBonus = 2.6; s.color2 = "#bfe9ff"; } },
    ],
  },
  frosthose: {
    // POWER path: Frozen Flood. Gummies stay frozen longer, spiky ice, deep freeze pulses, and a freezing zone where nothing moves.
    power: [
      { name: "Frozen Pipes", desc: () => "Soaked gummies freeze solid for 3 seconds instead of 1.2 (this works whenever any ice hits a soaked gummy)", fn: (s) => { s.freezeTime = 3; } },
      { name: "Spike Ice", desc: () => "Hits 30% harder, and the icy puddles are bigger, last twice as long, and hurt every gummy standing in them", fn: (s) => { s.dmg *= 1.3; s.puddleR *= 1.3; s.puddleLife *= 2; s.puddleDps = s.dmg * 1.2; } },
      { name: "Deep Freeze Pulse", desc: () => "Every 3rd pulse is a DEEP FREEZE: every soaked gummy in range freezes solid for 2 seconds", fn: (s) => { s.deepEvery = 3; } },
      { name: "Frozen Tsunami", desc: () => "Hits 2.5 times harder and reaches 70% further. Soaked gummies refreeze right away, with no 4 second wait, so nothing moves inside the zone (bosses just crawl)", fn: (s) => { s.dmg *= 2.5; s.range *= 1.7; s.noFreezeCd = true; s.puddleDps = s.dmg * 1.2; } },
    ],
    // SPEED path: Sleet Storm. A cold drip, a wide spray, bursts when gummies thaw, and a sleet storm over the whole map.
    speed: [
      { name: "Cold Drip", desc: () => "Sprays 40% faster and reaches 20% further", fn: (s) => { s.rate *= 0.6; s.range *= 1.2; } },
      { name: "Wide Spray", desc: () => "Reaches 50% further, and the puddles are 60% bigger", fn: (s) => { s.range *= 1.5; s.puddleR *= 1.6; } },
      { name: "Thaw Burst", desc: () => "When a frozen gummy thaws out it bursts in sleet, soaking and chilling the gummies near it and hurting them (this works for every gadget you own)", fn: (s) => { s.thawBurst = s.dmg * 2; } },
      { name: "Sleet Storm", desc: () => "Sprays 40% faster, and every 6 seconds a sleet storm soaks 12 random gummies anywhere on the map, freezes them solid for 1 second, and hurts them", fn: (s) => { s.rate *= 0.6; s.storm2 = 6; } },
    ],
  },
  plasma: {
    // POWER path: Star Furnace. Plasma orbs that roll down the track, more coils, bigger orbs, and a giant star.
    power: [
      { name: "Plasma Orbs", desc: () => "Every 3 seconds the Zapper launches a plasma orb that rolls down the track towards the cookie jar for 6 seconds, shocking and hurting every gummy it touches", fn: (s) => { s.orbs = [{ every: 3, count: 1, r: 45, dps: s.dmg * 2.5, life: 6 }]; } },
      { name: "Double Coil", desc: () => "Hits 30% harder and zaps 7 gummies at once, and the orbs hit harder too", fn: (s) => { s.dmg *= 1.3; s.chains = 7; s.orbs[0].dps = s.dmg * 2.5; } },
      { name: "Star Core", desc: () => "Launches 2 orbs at a time, and the orbs are bigger and last 9 seconds", fn: (s) => { s.orbs[0].count = 2; s.orbs[0].r = 65; s.orbs[0].life = 9; } },
      { name: "Star Furnace", desc: () => "Hits 2.5 times harder and zaps 10 gummies at once, and every 8 seconds a giant STAR rolls down the track: a huge orb that does massive damage to everything it touches", fn: (s) => { s.dmg *= 2.5; s.chains = 10; s.orbs[0].dps = s.dmg * 2.5; s.orbs.push({ every: 8, count: 1, r: 110, dps: s.dmg * 5, life: 10 }); } },
    ],
    // SPEED path: Plasma Storm. A fast coil, a wide field, warp zaps, and zaps that reach the whole map.
    speed: [
      { name: "Fast Coil", desc: () => "Zaps 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Wide Field", desc: () => "Reaches 40% further and zaps 8 gummies at once", fn: (s) => { s.range *= 1.4; s.chains = 8; } },
      { name: "Warp Zap", desc: () => "Every zap has a 6% chance to WARP the gummy 250 steps backwards (not bosses)", fn: (s) => { s.warp = 0.06; } },
      { name: "Plasma Storm", desc: () => "Zaps 40% faster and hits 50% harder, and the storm reaches the WHOLE MAP: it zaps the 20 gummies closest to the cookie jar from anywhere", fn: (s) => { s.rate *= 0.6; s.dmg *= 1.5; s.range *= 12; s.chains = 20; } },
    ],
  },
  thunder: {
    // POWER path: Thor's Oven. Lightning that keeps burning, a conductor that boosts every Microwave, a thunderclap, and a chain of exploding gummies.
    power: [
      { name: "Electrocute", desc: () => "Zapped gummies keep taking electric damage for 3 more seconds", fn: (s) => { s.zapDot = 0.6; } },
      { name: "Lightning Conductor", desc: () => "Hits 40% harder and zaps 7 gummies. Every Microwave gadget you own zaps 3 more gummies and 20% faster", fn: (s) => { s.dmg *= 1.4; s.chains = 7; s.conduct = 3; } },
      { name: "Thunderclap", desc: () => "Hits 50% harder, and a second after each zap a thunderclap shoves the gummies near every target backwards", fn: (s) => { s.dmg *= 1.5; s.clap = true; } },
      { name: "Thor's Oven", desc: () => "Hits 3.5 times harder and zaps 16 gummies at once. A gummy killed by lightning explodes into chain lightning that hits 3 more gummies", fn: (s) => { s.dmg *= 3.5; s.chains = 16; s.killChain = true; } },
    ],
    // SPEED path: Lightning Overload. A quick charge, a long reach, double bolts, and an overload nova.
    speed: [
      { name: "Quick Charge", desc: () => "Zaps 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Storm Reach", desc: () => "Reaches 40% further, zaps 10 gummies at once, and hits 30% harder", fn: (s) => { s.range *= 1.4; s.chains = 10; s.dmg *= 1.3; } },
      { name: "Double Bolt", desc: () => "Every zap strikes twice, a quarter of a second apart", fn: (s) => { s.twice = true; } },
      { name: "Lightning Overload", desc: () => "Zaps 40% faster and hits twice as hard, with 20 targets. Every 20th zap is an OVERLOAD: a nova strikes EVERY gummy on the whole map for 4 times damage", fn: (s) => { s.rate *= 0.6; s.dmg *= 2; s.chains = 20; s.overload = 20; } },
    ],
  },
  vortex: {
    // POWER path: Supermassive. A heavier pull, gummies pinned in the clump, a crush that grows with the crowd, and a black hole.
    power: [
      { name: "Heavy Toast", desc: () => "Hits 80% harder, and the sucking circle is much bigger", fn: (s) => { s.dmg *= 1.8; s.vortex = 130; } },
      { name: "Event Horizon", desc: () => "Gummies sucked into the clump are pinned in place for a moment", fn: (s) => { s.pin = 0.8; } },
      { name: "Gravity Crush", desc: () => "The bigger the clump, the harder it crushes: every gummy in the clump adds 25% damage to every hit", fn: (s) => { s.crush = 0.25; } },
      { name: "Supermassive", desc: () => "Hits 3 times harder with an even bigger circle. Every 8 seconds a BLACK HOLE opens on the front gummy for 4 seconds: it drags every gummy near it into one spot and hurts them all", fn: (s) => { s.dmg *= 3; s.vortex = 200; s.blackHole = { every: 8, life: 4, r: 260, dps: s.dmg * 3 }; } },
    ],
    // SPEED path: Vortex Barrage. A fast spin, a robbery, shrapnel, and three vortexes at once.
    speed: [
      { name: "Fast Spin", desc: () => "Spins 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Robbery", desc: () => "Robs about 4 times as many coins from every gummy it grabs", fn: (s) => { s.steal = 15; } },
      { name: "Shrapnel", desc: () => "Hits 50% harder, and the metal the toast sucks up flies out again in 8 directions, hurting everything it hits", fn: (s) => { s.dmg *= 1.5; s.shards = 8; s.shardDmg = s.dmg * 0.8; } },
      { name: "Vortex Barrage", desc: () => "Spins twice as fast and hits 2.5 times harder, and opens 3 vortexes at once, on the 3 gummies closest to the cookie jar", fn: (s) => { s.rate *= 0.5; s.dmg *= 2.5; s.pulls = 3; s.multi = 3; s.vortex = 150; s.shardDmg = s.dmg * 0.8; } },
    ],
  },
  forklauncher: {
    // POWER path: Giant Pitchfork. Steel forks, skewered gummies, fork traps, and a giant pitchfork that pays out.
    power: [
      { name: "Steel Forks", desc: () => "Hits 80% harder, and gummies stay pinned longer", fn: (s) => { s.dmg *= 1.8; s.pin = 1.2; } },
      { name: "Skewer", desc: () => "A gummy that is still pinned from the last fling takes 3 times damage", fn: (s) => { s.skewer = 3; } },
      { name: "Fork Traps", desc: () => "Flings hit 7 gummies, and every pinned gummy leaves a fork planted in the ground for 6 seconds: the next gummy to walk over it gets pinned", fn: (s) => { s.pulls = 7; s.trap = true; } },
      { name: "Giant Pitchfork", desc: () => "Hits 3.5 times harder and flings at 14 gummies at once. Gummies stay pinned for 3 seconds, and a pinned gummy pays double coins when it is popped (for every gadget you own)", fn: (s) => { s.dmg *= 3.5; s.pulls = 14; s.pin = 3; s.forkLoot = true; } },
    ],
    // SPEED path: Fork Storm. A quick fling, a far fling, forks that hit harder down the line, and a storm of forks.
    speed: [
      { name: "Quick Fling", desc: () => "Flings 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Far Fling", desc: () => "Reaches 50% further and flings at 8 gummies at once", fn: (s) => { s.range *= 1.5; s.pulls = 8; } },
      { name: "Chain Forks", desc: () => "Each fork in a fling hits 50% harder than the one before it", fn: (s) => { s.jump = 0.5; } },
      { name: "Fork Storm", desc: () => "Flings 40% faster and hits twice as hard, at 16 gummies at once, and every pinned gummy leaves a fork trap", fn: (s) => { s.rate *= 0.6; s.dmg *= 2; s.pulls = 16; s.trap = true; } },
    ],
  },
  frostmag: {
    // POWER path: Permafrost. More forks, an anchor, frost that is shared between frozen gummies, and gummies that shatter.
    power: [
      { name: "Cold Forks", desc: () => "Hits 30% harder, grabs 12 gummies, and chills them harder", fn: (s) => { s.dmg *= 1.3; s.pulls = 12; s.slow = 0.25; } },
      { name: "Frozen Anchor", desc: () => "Every fling yanks gummies backwards, and pins them for 1 second", fn: (s) => { s.yank = 80; s.pin = 1; } },
      { name: "Shared Frost", desc: () => "Damage dealt to one frozen gummy is shared: 25% of it also hits every other frozen gummy (this works for every gadget you own)", fn: (s) => { s.iceLink = 0.25; } },
      { name: "Permafrost", desc: () => "Hits 2.5 times harder and grabs 20 gummies, frozen for 2 seconds. A frozen gummy that dies shatters, freezing the 4 closest gummies for 1.5 seconds and hurting them", fn: (s) => { s.dmg *= 2.5; s.pulls = 20; s.pin = 2; s.shatterFreeze = s.dmg * 2; } },
    ],
    // SPEED path: Flash Freeze. A quick frost, a wide frost, cold snaps, and a flash freeze on every other fling.
    speed: [
      { name: "Quick Frost", desc: () => "Flings 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Wide Frost", desc: () => "Reaches 50% further and grabs 14 gummies at once", fn: (s) => { s.range *= 1.5; s.pulls = 14; } },
      { name: "Cold Snap", desc: () => "Every 5th fling is a FLASH FREEZE: every gummy in reach is pinned for 1.8 seconds", fn: (s) => { s.flash = 5; } },
      { name: "Flash Freeze", desc: () => "Flings 40% faster and hits twice as hard, grabbing 24 gummies. Every 2nd fling is a flash freeze that pins everything in reach", fn: (s) => { s.rate *= 0.6; s.dmg *= 2; s.pulls = 24; s.flash = 2; s.pin = 1.2; } },
    ],
  },
  stormmag: {
    // POWER path: Mega Storm. A higher voltage, tesla coils planted on the track, a magnet coil, and coils that go wild.
    power: [
      { name: "High Voltage", desc: () => "Hits 20% harder and grabs 9 gummies, and every jump hits 50% harder than the one before", fn: (s) => { s.dmg *= 1.2; s.pulls = 9; s.jump = 0.5; } },
      { name: "Tesla Coils", desc: () => "Every fling plants a tesla coil on the front gummy for 8 seconds. Each coil zaps 3 gummies near it every half second", fn: (s) => { s.coil = { life: 8, n: 3, every: 0.6, r: 120, dmg: s.dmg * 0.5 }; } },
      { name: "Magnet Coil", desc: () => "Hits 30% harder, and every fling yanks gummies backwards and pins them for half a second. The coils hit harder too", fn: (s) => { s.dmg *= 1.3; s.yank = 60; s.pin = 0.5; s.coil.dmg = s.dmg * 0.5; } },
      { name: "Mega Storm", desc: () => "Hits 2.5 times harder and grabs 16 gummies. The tesla coils go wild: they last 14 seconds, zap 6 gummies at once, and strike twice as fast", fn: (s) => { s.dmg *= 2.5; s.pulls = 16; s.coil = { life: 14, n: 6, every: 0.3, r: 150, dmg: s.dmg * 0.5 }; } },
    ],
    // SPEED path: Spark Hurricane. A quick spark, a long spark, a lightning rod that goes for the toughest gummy, and a hurricane of sparks.
    speed: [
      { name: "Quick Spark", desc: () => "Sparks 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Long Spark", desc: () => "Reaches 50% further and grabs 12 gummies at once", fn: (s) => { s.range *= 1.5; s.pulls = 12; } },
      { name: "Lightning Rod", desc: () => "Hits 50% harder, and the lightning is drawn to the toughest gummy in reach first, hitting it for 3 times damage, then jumps on", fn: (s) => { s.dmg *= 1.5; s.rod = true; } },
      { name: "Spark Hurricane", desc: () => "Sparks 40% faster and hits 2.5 times harder, grabbing 20 gummies, and every jump hits 40% harder than the one before", fn: (s) => { s.rate *= 0.6; s.dmg *= 2.5; s.pulls = 20; s.jump = 0.4; } },
    ],
  },
  megamag: {
    // POWER path: Planet Pull. Bigger poles, an iron grip, a magnetic drag that never stops, and a rewind of time.
    power: [
      { name: "Bigger Poles", desc: () => "Hits 50% harder, reaches 40% further, and yanks gummies back twice as far", fn: (s) => { s.dmg *= 1.5; s.range *= 1.4; s.yank = 60; } },
      { name: "Iron Grip", desc: () => "Hits 80% harder, and every pulse pins every gummy in reach for a moment", fn: (s) => { s.dmg *= 1.8; s.pin = 0.6; } },
      { name: "Magnetic Drag", desc: () => "The magnet never lets go: every gummy in reach is dragged backwards all the time, even between pulses", fn: (s) => { s.drag = 35; } },
      { name: "Time Rewind", desc: () => "Hits 6 times harder, and every 10 seconds time REWINDS: every gummy on the whole map jumps back to where it was 3 seconds ago (bosses only partly)", fn: (s) => { s.dmg *= 6; s.rewind = 10; } },
    ],
    // SPEED path: Pulse Hurricane. A quick pulse, a huge field, magnetized gummies that clump together, and a hurricane of pulses.
    speed: [
      { name: "Quick Pulse", desc: () => "Pulses 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Huge Field", desc: () => "Hits 20% harder and reaches 60% further", fn: (s) => { s.dmg *= 1.2; s.range *= 1.6; } },
      { name: "Magnetized", desc: () => "Gummies the magnet hits become magnetic for 4 seconds, and drift towards each other into one big clump", fn: (s) => { s.magnetize = true; } },
      { name: "Pulse Hurricane", desc: () => "Pulses twice as fast and hits 3 times harder, and the bigger the clump the harder it crushes: every gummy in reach adds 10% damage to every hit", fn: (s) => { s.rate *= 0.5; s.dmg *= 3; s.crush = 0.1; } },
    ],
  },
  piggy: {
    // POWER path: Golden Hog. A fatter piggy, interest, a cookie jar, and jackpots.
    power: [
      { name: "Fat Piggy", desc: () => "Hits 30% harder, grabs 6 gummies, and robs $20 from each", fn: (s) => { s.dmg *= 1.3; s.pulls = 6; s.steal = 20; } },
      { name: "Interest", desc: () => "The piggy saves your money: at the end of every wave it pays 5% interest on your coins (up to $400)", fn: (s) => { s.interest = 0.05; s.interestCap = 400; } },
      { name: "Cookie Jar", desc: () => "Grabs 8 gummies and robs $28 from each, and saves up cookies faster: 1 cookie for every 8 gummies robbed", fn: (s) => { s.pulls = 8; s.steal = 28; s.cookieEvery = 8; } },
      { name: "Golden Hog", desc: () => "Hits 3 times harder, grabs 12 gummies and robs $35 from each. Every robbery has a 10% chance to be a JACKPOT worth 15 times as much", fn: (s) => { s.dmg *= 3; s.pulls = 12; s.steal = 35; s.jackpot = 0.1; } },
    ],
    // SPEED path: Piggy Bank Heist. A quick snout, a wide snout, a coin frenzy, and a heist of the whole map.
    speed: [
      { name: "Quick Snout", desc: () => "Grabs 40% faster", fn: (s) => { s.rate *= 0.6; } },
      { name: "Wide Snout", desc: () => "Reaches 50% further, grabs 8 gummies, and robs $20 from each", fn: (s) => { s.range *= 1.5; s.pulls = 8; s.steal = 20; } },
      { name: "Coin Frenzy", desc: () => "The more gummies robbed in one grab, the more each one pays: every robbery pays 25% more than the one before it", fn: (s) => { s.frenzy = 0.25; } },
      { name: "Piggy Bank Heist", desc: () => "Grabs 40% faster at 12 gummies, and every 12 seconds the piggy ROBS EVERY GUMMY ON THE WHOLE MAP at once, even ones it has never touched", fn: (s) => { s.rate *= 0.6; s.pulls = 12; s.heist = 12; } },
    ],
  },
};
for (const [k, paths] of Object.entries(CUSTOM_UP)) {
  TT[k].up = paths.power.map((u) => u.name);
  SPEED_UP[k] = paths.speed.map((u) => u.name);
}
function customStats(t, s, b, L) {
  s.range = b.range;
  s.rate = b.rate * FUSE_SPEED;
  s.dmg = b.dmg * FUSE_BUFF;
  if (t.type === "gatling") s.pierce = 2;
  if (t.type === "iceshooter") ((s.pierce = 2), (s.slow = 0.45));
  if (t.type === "blizzard") s.slow = 0.4;
  if (t.type === "bomber") s.splash = 100;
  if (t.type === "icecube") ((s.splash = 75), (s.stun = 1.2));
  if (t.type === "megatoast") s.splash = 85;
  if (t.type === "laser") s.pierce = 6;
  if (t.type === "fire") ((s.splash = 70), (s.burn = s.dmg));
  if (t.type === "lasertoaster") ((s.splash = 60), (s.rays = 2), (s.rayLen = 120), (s.rayDmg = 0.3));
  if (t.type === "lasershaker") ((s.color = "#ff2b4e"), (s.heat = 2), (s.pierce = 4));
  if (t.type === "prismoven") ((s.chains = 3), (s.prism = 3));
  if (t.type === "plasma") ((s.chains = 4), (s.slow = 0.5));
  if (t.type === "thunder") s.chains = 5;
  if (t.type === "vortex") ((s.pulls = 1), (s.steal = 4), (s.vortex = 90));
  if (t.type === "forklauncher") ((s.pulls = 4), (s.steal = 4), (s.pin = 0.7));
  if (t.type === "piggy") ((s.pulls = 4), (s.steal = 12), (s.cookieEvery = 20));
  if (t.type === "megamag") ((s.pulls = Infinity), (s.steal = 6), (s.yank = 30));
  if (t.type === "stormmag") ((s.pulls = 7), (s.steal = 4), (s.jump = 0.3));
  if (t.type === "frostmag") ((s.pulls = 8), (s.steal = 3), (s.slow = 0.35), (s.pin = 0.5));
  if (t.type === "frosthose") ((s.soak = true), (s.slow = 0.55), (s.puddleR = 30), (s.puddleLife = 4));
  if (t.type === "hydrolaser") ((s.heat = 2), (s.color = "#35b8ff"), (s.beams = 1), (s.wet = true), (s.wetBonus = 1.3), (s.slow = 0.75));
  if (t.type === "frostlaser") ((s.heat = 2), (s.color = "#9fe8ff"), (s.beams = 1), (s.slow = 0.7), (s.stunChance = 0.02), (s.shatter = 1.5));
  if (t.type === "steamoven") ((s.soak = true), (s.splash = 70), (s.burn = s.dmg * 0.5), (s.steam = 2), (s.slow = 0.7), (s.puddleR = 28), (s.puddleLife = 4));
  const steps = CUSTOM_UP[t.type][t.path];
  if (steps) for (let i = 0; i < L && i < 4; i++) steps[i].fn(s, b);
  if (s.interest && G) {
    // Interest: paid at the end of every wave, as a share of your coins
    s.roundCoins = Math.min(s.interestCap, Math.round((G.coins || 0) * s.interest));
    s.roundCookies = 0;
  }
  if (s.overdrive && t.odUntil > G.t) {
    s.rate *= 0.25; // OVERDRIVE
    s.pierce = 99;
  }
}
// TWEAK ME: the Radioactive Annihilator. Made by fusing two tier 4 Pepper Shakers.
TT.annihilator = {
  name: "Radioactive Annihilator",
  base: "pepper",
  mix: ["pepper", "pepper"],
  orb: "#8dff2f",
  cost: 600,
  range: 230,
  rate: 0.3,
  dmg: 40,
  desc: "Two tier 4 Pepper Shakers melted into one",
  up: ["Extra toxic", "Gatling cannon", "Nuclear fusion", "Nuclear warfare"],
};
const NUKE_FUSE = 80000; // price to fuse
const NUKE_UP = [20000, 30000, 50000, 80000]; // upgrade prices

// TWEAK ME: ANTARCTICA. Made by fusing two tier 4 Ice Trays. Four upgrades:
//   1 Below Zero: a snowman fights for you. 2 Hailstorm: every gummy 35% slower and hail rains on the map.
//   3 Budd and Avalanche: the snowman becomes Budd, and an avalanche rolls in every 30 seconds.
//   4 Iceberg: replaces the avalanche and the hail with a giant iceberg every 40 seconds.
TT.antarctica = {
  name: "Antarctica",
  base: "freezer",
  mix: ["freezer", "freezer"],
  orb: "#bfe9ff",
  cost: 600,
  range: 200,
  rate: 1.2,
  dmg: 20,
  desc: "Two tier 4 Ice Trays frozen into a whole polar kingdom",
  up: ["Below zero", "Hailstorm", "Budd and Avalanche", "Iceberg"],
};
const ICE_FUSE = 70000; // price to fuse
const ICE_UP = [12000, 20000, 35000, 70000]; // upgrade prices
const isBigFreezer = (t) => t.type === "freezer" && t.lvl > 3;

// TWEAK ME: GOD OF THUNDER. Made by fusing two tier 4 Microwaves. Four upgrades:
//   1 Thunderstorm: lightning falls from the sky. 2 Tornado: the Milk Flood button becomes a tornado (bosses back to the start, regular gummies wiped out).
//   3 Stormbreaker: a slash that calls down three bolts, 5% stronger every round. 4 Lightning God: the tornado halves boss health, recharges faster, and bolts reach the whole map.
TT.godthunder = {
  name: "God of Thunder",
  base: "micro",
  mix: ["micro", "micro"],
  orb: "#ffe14d",
  cost: 600,
  range: 200,
  rate: 1.2,
  dmg: 60,
  desc: "Two tier 4 Microwaves become a storm god with lightning and tornadoes",
  up: ["Thunderstorm", "Tornado", "Stormbreaker", "Lightning God"],
};
const GOD_FUSE = 90000; // price to fuse
const GOD_UP = [25000, 40000, 60000, 100000]; // upgrade prices
const isBigMicro = (t) => t.type === "micro" && t.lvl > 3;

// TWEAK ME: the Wheat Farm. Made by fusing two tier 4 Toast Poppers. It grows wheat towers that fight for a short time.
TT.wheatfarm = {
  name: "Wheat Farm",
  base: "toaster",
  mix: ["toaster", "toaster"],
  orb: "#e8c15a",
  cost: 600,
  range: 200, // how far from the farm wheat can grow (until Glowble farming)
  rate: 1,
  dmg: 50, // wheat tower damage is based on this
  desc: "Two tier 4 Toast Poppers planted into a farm",
  up: ["Glowble farming", "Fast farming", "Wheat monopoly", "True bread"],
};
const WHEAT_FUSE = 60000; // price to fuse
const WHEAT_UP = [12000, 20000, 35000, 60000]; // upgrade prices
const isBigToaster = (t) => t.type === "toaster" && t.lvl > 3;

// TWEAK ME: the Blend-o-Tron. Made by fusing THREE Blenders.
TT.megablender = {
  name: "Blend-o-Tron",
  base: "blender",
  mix: ["blender", "blender"],
  orb: "#ff4fd8",
  cost: 600,
  range: 115,
  rate: 0.15,
  dmg: 4,
  desc: "Needs 3 Blenders on the board",
  up: ["Wide suction", "Witchcraft", "Super maelstrom"],
};
const BLEND_UP = [3000, 6000, 15000]; // upgrade prices
// TWEAK ME: the ODYSSEY. Fuse two different fully upgraded fusions (Super mode only) into one gadget that fights with BOTH.
const ODYSSEY_COST = 120000;
TT.odyssey = {
  name: "Odyssey",
  cost: 20000,
  range: 150,
  rate: 1,
  dmg: 1,
  orb: "#ffd740",
  desc: "Two super fusions fighting as one!",
  up: ["Twin Power", "Odyssey Surge", "Cosmic Fury"],
};
SPEED_UP.odyssey = ["Twin Haste", "Odyssey Rush", "Cosmic Blur"];
const odysseyOk = (t) =>
  isSuper() && !!t.fused && t.lvl >= 3 && !!TT[t.type].mix && !["odyssey", "annihilator", "megablender", "wheatfarm", "antarctica", "godthunder"].includes(t.type);
const canOdyssey = (a, b) => a !== b && odysseyOk(a) && odysseyOk(b) && a.type !== b.type;
const odysseyPrice = (t) => Math.round(cheaper(ODYSSEY_COST, t.x, t.y) * (perk("fusecut") ? 0.6 : 1));
// TWEAK ME: ODYSSEY RECIPES (like Plants vs Zombies Fusion!). Every fusion has an element.
// Two elements make a named recipe with its own special power. t5 = which power, every = seconds between uses.
const ODY_ELEMENT = {
  fire: "fire", bomber: "fire", forklauncher: "pull", vortex: "pull", megamag: "pull", piggy: "coin",
  frostmag: "ice", frosthose: "ice", frostlaser: "ice", factory: "spam", coincannon: "coin", donut: "fire", icecream: "ice", goldzap: "coin", cakemixer: "poison", sugarlaser: "zap", syrupfountain: "poison", lasertoaster: "zap", iceshooter: "ice", icecube: "ice", blizzard: "ice",
  stormmag: "zap", hydrolaser: "zap", steamoven: "poison", lasershaker: "zap", prismoven: "plasma", plasma: "plasma", thunder: "zap", laser: "zap", gatling: "spam", megatoast: "spam",
};
const ODY_ICON = { fire: "🔥", ice: "❄️", zap: "⚡", pull: "🌀", spam: "🥞", plasma: "🟣", coin: "💰", poison: "☠️" };
const ODY_RECIPES = {
  "fire fire": { name: "Sun Core", t5: "meteor", every: 9, desc: "A blazing sun that lobs exploding fireballs, plus meteors", own: "sun" },
  "ice ice": { name: "Permafrost", t5: "shatter", every: 12, desc: "The ice shatters, hurting every gummy" },
  "zap zap": { name: "Tesla Titan", t5: "orbital", every: 9, desc: "A space laser blasts the toughest gummy" },
  "pull pull": { name: "Event Horizon", t5: "pull", every: 9, desc: "Drags ALL gummies far backwards" },
  "spam spam": { name: "Breakfast Buffet", t5: "toastrain", every: 5, desc: "Golden toast rains down and pays coins" },
  "fire ice": { name: "Thermal Shock", t5: "blast", every: 12, desc: "A huge blast takes a chunk of EVERY gummy" },
  "fire zap": { name: "Plasma Meteor", t5: "meteor", every: 6, desc: "Faster meteors, hotter and stronger", meteors: 12 },
  "fire pull": { name: "Lava Vortex", t5: "pull", every: 8, desc: "Drags gummies back and burns their health", pullHurt: 0.06 },
  "fire spam": { name: "Flaming Feast", t5: "cook", every: 5, desc: "Cooks the toughest gummies and pays coins", cookN: 4, cookPay: 25 },
  "ice zap": { name: "Cryo Storm", t5: "shatter", every: 8, desc: "Lightning cracks the ice more often" },
  "ice pull": { name: "Absolute Zero", t5: "pull", every: 8, desc: "Drags gummies back, frozen in place", pullHurt: 0.04 },
  "ice spam": { name: "Frozen Brunch", t5: "toastrain", every: 4, desc: "Icy toast rains down, even faster", burnToast: false },
  "pull zap": { name: "Gravity Bolt", t5: "orbital", every: 6, desc: "Space lasers strike more often" },
  "spam zap": { name: "Toast Tesla", t5: "toastrain", every: 3.5, desc: "Lightning toast rains down super fast" },
  "pull spam": { name: "Snack Snatcher", t5: "cook", every: 6, desc: "Grabs the toughest gummies and cooks them", cookN: 5, cookPay: 40 },
  "plasma plasma": { name: "Plasma Dragon", t5: "dragon", every: 10, desc: "A purple dragon flies down the path, melting every gummy it passes" },
  "fire plasma": { name: "Molten Core", t5: "meteor", every: 7, desc: "Melting purple goo and exploding meteors" },
  "ice plasma": { name: "Frostburn", t5: "shatter", every: 10, desc: "Melts them, freezes them, then shatters them" },
  "plasma zap": { name: "Ion Storm", t5: "orbital", every: 6, desc: "Chains of plasma and lightning, plus a space laser" },
  "plasma pull": { name: "Wormhole", t5: "pull", every: 8, desc: "Drags gummies back while they melt", pullHurt: 0.05 },
  "plasma spam": { name: "Goo Buffet", t5: "cook", every: 5, desc: "Melts the toughest gummies and pays coins", cookN: 4, cookPay: 30 },
  "coin coin": { name: "Jackpot", t5: "jackpot", every: 9, desc: "A slot machine spins, and three 7s blows up every gummy" },
  "coin fire": { name: "Gold Rush", t5: "meteor", every: 7, desc: "Random pickpocket hits and molten gold meteors" },
  "coin ice": { name: "Cold Cash", t5: "shatter", every: 10, desc: "Random pickpocket hits, and the ice shatters them" },
  "coin plasma": { name: "Liquid Gold", t5: "blast", every: 12, desc: "Melting, chaining, random hits and a huge golden blast" },
  "coin pull": { name: "Bank Robbery", t5: "pull", every: 8, desc: "Drags gummies back and picks their pockets", pullHurt: 0.05 },
  "coin spam": { name: "Money Muffins", t5: "toastrain", every: 4, desc: "Golden muffins rain down and pay coins" },
  "coin zap": { name: "Golden Thunder", t5: "orbital", every: 6, desc: "Random pickpocket hits, lightning and a space laser" },
  "poison poison": { name: "Toxic Flood", t5: "flood", every: 12, desc: "Green slime floods the whole map: every gummy gets sick and walks backwards" },
  "fire poison": { name: "Acid Burn", t5: "meteor", every: 7, desc: "Sick, dizzy gummies and exploding meteors" },
  "ice poison": { name: "Frostbite Flu", t5: "shatter", every: 10, desc: "They catch a nasty cold, then the ice shatters them" },
  "plasma poison": { name: "Mutant Goo", t5: "blast", every: 12, desc: "Melting, infecting, and a huge blast" },
  "coin poison": { name: "Dirty Money", t5: "cook", every: 6, desc: "Random pickpocket hits that make gummies sick", cookN: 4, cookPay: 35 },
  "poison pull": { name: "Swamp Thing", t5: "pull", every: 8, desc: "Drags sick gummies back into the swamp", pullHurt: 0.05 },
  "poison spam": { name: "Food Poisoning", t5: "toastrain", every: 4, desc: "Dodgy toast rains down and everyone feels ill" },
  "poison zap": { name: "Toxic Shock", t5: "orbital", every: 6, desc: "Infecting hits, lightning and a space laser" },
};
for (const r of Object.values(ODY_RECIPES)) r.own = r.own || "ody"; // every recipe fights with its own shot
// TWEAK ME: Odyssey upgrades. A recipe listed here gets its own Power and Speed paths, with a tier 4 each.
const ODY_UP = {
  "fire fire": {
    // POWER path: Supernova. Hotter fireballs, giant flares, more meteors, and an exploding star.
    power: [
      { name: "Hotter Core", desc: "Fireballs hit 60% harder" },
      { name: "Solar Flare", desc: "Every 3rd fireball is GIANT: 3 times the damage and a much bigger explosion" },
      { name: "Meteor Crown", desc: "Calls down 16 meteors instead of 8" },
      { name: "Supernova", desc: "Fireballs hit twice as hard again, and every 12 seconds the sun EXPLODES, burning away a quarter of every gummy's health on the whole map (bosses lose a tenth)" },
    ],
    // SPEED path: Solar Storm. Quick flames, twin fireballs, solar wind, and a storm of suns.
    speed: [
      { name: "Quick Flames", desc: "Shoots 35% faster" },
      { name: "Twin Suns", desc: "Throws 2 fireballs at once, at different gummies" },
      { name: "Solar Wind", desc: "Every 6 seconds a hot wind blows every gummy in reach backwards" },
      { name: "Solar Storm", desc: "Throws 6 fireballs at once, and shoots even faster" },
    ],
  },
  "ice ice": {
    // POWER path: Ice Age. Heavy snowballs, long freezes, deep cracks, and the whole map frozen solid.
    power: [
      { name: "Heavy Snowballs", desc: "Snowballs hit 60% harder" },
      { name: "Frozen Solid", desc: "Snowballs freeze gummies for twice as long" },
      { name: "Deep Cracks", desc: "The shatter cracks off 40% more health" },
      { name: "Ice Age", desc: "Snowballs hit twice as hard again, and every 14 seconds EVERY gummy on the whole map freezes solid for 3 seconds (bosses for 1)" },
    ],
    // SPEED path: Avalanche. Quick snowballs, three at once, fast cracking, and an avalanche.
    speed: [
      { name: "Quick Snowballs", desc: "Shoots 35% faster" },
      { name: "Triple Snowballs", desc: "Throws 3 snowballs at once, at different gummies" },
      { name: "Cracking Ice", desc: "The ice shatters twice as often" },
      { name: "Avalanche", desc: "Throws 6 snowballs at once, and every 9 seconds an AVALANCHE shoves every gummy on the map backwards" },
    ],
  },
  "zap zap": {
    // POWER path: Titan's Wrath. Big volts, long lightning, a stronger space laser, and lightning on the whole map.
    power: [
      { name: "High Voltage", desc: "Sparks hit 60% harder" },
      { name: "Long Lightning", desc: "Lightning jumps to 18 gummies instead of 9" },
      { name: "Titan Laser", desc: "The space laser hits 50% harder" },
      { name: "Titan's Wrath", desc: "Sparks hit twice as hard again, and every 12 seconds lightning strikes EVERY gummy on the whole map for a fifth of its health (bosses lose less)" },
    ],
    // SPEED path: Satellite Storm. Quick sparks, three at once, a fast satellite, and a whole fleet of them.
    speed: [
      { name: "Quick Sparks", desc: "Shoots 35% faster" },
      { name: "Triple Sparks", desc: "Throws 3 sparks at once, at different gummies" },
      { name: "Fast Satellite", desc: "The space laser fires twice as often" },
      { name: "Satellite Storm", desc: "Throws 6 sparks at once, and every 8 seconds a fleet of satellites fires a space laser at the 5 toughest gummies" },
    ],
  },
};
const odyUp = (t) => (t.parts ? ODY_UP[odyKey(t.parts[0], t.parts[1])] : null);
const odyKey = (a, b) => [ODY_ELEMENT[a], ODY_ELEMENT[b]].sort().join(" ");
const odyRecipe = (t) => (t.parts ? ODY_RECIPES[odyKey(t.parts[0], t.parts[1])] : null);
const odyIcons = (t) => t.parts.map((p) => ODY_ICON[ODY_ELEMENT[p]]).join("");
// two Odysseys close together, with different recipes, power each other up (Resonance)
const odyResonance = (t) =>
  G.tw.some((o) => o !== t && o.parts && Math.hypot(o.x - t.x, o.y - t.y) <= SYN_RANGE && odyRecipe(o) !== odyRecipe(t));
// the Odyssey's own special power, using the same tools as the tier 5 powers
function odyTick(t, dt) {
  const rc = odyRecipe(t);
  if (!rc) return;
  const speed = t.path === "speed",
    res = odyResonance(t),
    s = {
      ...rc,
      every: rc.every * (speed ? Math.pow(0.8, t.lvl) : 1) * (res ? 0.6 : 1),
      t5mul: (speed ? 0.8 : 1 + 0.6 * t.lvl) * (res ? 1.5 : 1),
    };
  if (rc.own === "sun" && t.path === "power" && t.lvl >= 3) s.meteors = 16;
  if (rc === ODY_RECIPES["ice ice"]) {
    if (t.path === "power" && t.lvl >= 3) s.t5mul *= 1.4;
    if (speed && t.lvl >= 3) s.every *= 0.5;
    permafrostTick(t, dt);
  }
  if (rc === ODY_RECIPES["zap zap"]) {
    if (t.path === "power" && t.lvl >= 3) s.t5mul *= 1.5;
    if (speed && t.lvl >= 3) s.every *= 0.5;
    teslaTick(t, dt);
  }
  t5Tick(t, s, dt);
  if (t.dragon) dragonTick(t, dt);
  if (t.slots) slotsTick(t, dt);
  if (t.flood) floodTick(t, dt);
  const shootDt = dt * (G.mb ? G.mb.speed : 1);
  if (rc.own === "sun") sunShoot(t, shootDt);
  else if (rc.own) odyShoot(t, shootDt);
}
// Permafrost's tier 4 powers: Ice Age and Avalanche
function permafrostTick(t, dt) {
  if (t.lvl < 4 || !G.running || !G.en.some((e) => !e.dead)) return;
  const age = t.path === "power";
  if ((t.icecd = (t.icecd ?? 5) - dt) > 0) return;
  t.icecd = age ? 14 : 9;
  G.fx.push({ k: "big", s: age ? "❄️ ICE AGE!" : "🏔️ AVALANCHE!", life: 1, max: 1 });
  G.fx.push({ k: "ring", x: t.x, y: t.y, r: 500, c: "143,220,255", life: 0.9, max: 0.9 });
  for (const o of G.en) {
    if (o.dead) continue;
    const boss = ET[o.type].boss;
    if (age) {
      if (!power(o, "noslow")) o.stunT = Math.max(o.stunT || 0, boss ? 1 : 3);
    } else {
      o.d = Math.max(0, o.d - (boss ? 60 : 220));
      [o.x, o.y] = posAt(o.d);
    }
    G.fx.push({ k: "flash", x: o.x, y: o.y, r: 45, c: "#8fdcff", life: 0.35, max: 0.35 });
  }
  G.shake = Math.max(G.shake, 0.5);
  snd(110, 0.7, "sawtooth", 0.1, 0.4);
}
// Tesla Titan's tier 4 powers: Titan's Wrath and Satellite Storm
function teslaTick(t, dt) {
  if (t.lvl < 4 || !G.running || !G.en.some((e) => !e.dead)) return;
  const wrath = t.path === "power";
  if ((t.zapcd = (t.zapcd ?? 5) - dt) > 0) return;
  t.zapcd = wrath ? 12 : 8;
  G.fx.push({ k: "big", s: wrath ? "⚡ TITAN'S WRATH!" : "🛰️ SATELLITE STORM!", life: 1, max: 1 });
  const live = G.en.filter((e) => !e.dead);
  if (wrath)
    for (const o of live) {
      G.fx.push({ k: "zap", c: ODY_COL.zap, x1: o.x, y1: -40, x2: o.x, y2: o.y, life: 0.4, max: 0.4 });
      hit(o, o.max * (ET[o.type].boss ? 0.08 : 0.2));
    }
  else
    for (const o of live.sort((a, b) => b.hp - a.hp).slice(0, 5)) {
      G.fx.push({ k: "ray", x1: o.x, y1: -40, x2: o.x, y2: o.y, width: 20, color: "#ff2b4e", life: 0.5, max: 0.5 });
      G.fx.push({ k: "flash", x: o.x, y: o.y, r: 90, c: "#ff2b4e", life: 0.35, max: 0.35 });
      hit(o, 250 * G.hpMul);
    }
  G.shake = Math.max(G.shake, 0.6);
  snd(200, 0.6, "sawtooth", 0.1, 4);
}
// Plasma Dragon: flies from the end of the path back to the start, melting each gummy it passes once
function dragonTick(t, dt) {
  const g = t.dragon;
  g.d -= (PLEN / 3.2) * dt;
  if (g.d < -120) {
    t.dragon = null;
    return;
  }
  const [x, y] = posAt(Math.max(0, g.d));
  for (const o of [...G.en]) {
    if (o.dead || g.seen.has(o) || o.d < g.d - 40) continue;
    g.seen.add(o);
    o.meltT = 3;
    G.fx.push({ k: "flash", x: o.x, y: o.y, r: 55, c: "#d14dff", life: 0.35, max: 0.35 });
    ignite(o, 15 * G.hpMul, 3);
    hit(o, o.max * Math.min(0.6, 0.25 * g.mul) * (ET[o.type].boss ? 0.4 : 1));
  }
  G.fx.push({ k: "dragon", x, y, d: Math.max(0, g.d), life: 0.07, max: 0.07 });
}
function drawDragon(f) {
  cx.save();
  cx.globalAlpha = 1;
  cx.lineWidth = 3;
  cx.strokeStyle = "#2b0738";
  // body: a chain of scales following the path behind the head
  for (let i = 9; i >= 1; i--) {
    const [bx, by] = posAt(f.d + i * 19),
      wob = Math.sin(G.t * 9 - i) * 7;
    cx.fillStyle = i % 2 ? "#c22bff" : "#8a12c4";
    cx.beginPath();
    cx.arc(bx, by + wob, 22 - i * 1.6, 0, 7);
    cx.fill();
    cx.stroke();
  }
  const [nx, ny] = posAt(f.d + 25);
  cx.translate(f.x, f.y);
  cx.rotate(Math.atan2(f.y - ny, f.x - nx));
  glow(10, 0, 90, "#d14dff", 0.6);
  // wings
  const flap = Math.sin(G.t * 10) * 0.35;
  for (const side of [-1, 1]) {
    cx.save();
    cx.rotate(side * flap);
    cx.fillStyle = "rgba(243,184,255,.85)";
    cx.beginPath();
    cx.moveTo(-10, side * 16);
    cx.lineTo(-35, side * 90);
    cx.quadraticCurveTo(-45, side * 55, -62, side * 66);
    cx.quadraticCurveTo(-60, side * 35, -78, side * 36);
    cx.lineTo(-38, side * 10);
    cx.closePath();
    cx.fill();
    cx.stroke();
    cx.restore();
  }
  // plasma breath
  for (let i = 0; i < 6; i++) {
    const r = 9 + i * 4;
    cx.fillStyle = i % 2 ? "rgba(209,77,255,.6)" : "rgba(243,184,255,.6)";
    cx.beginPath();
    cx.arc(48 + i * 17, Math.sin(G.t * 14 + i) * (4 + i * 2), r, 0, 7);
    cx.fill();
  }
  // head, horns, eyes
  cx.fillStyle = "#c22bff";
  cx.beginPath();
  cx.ellipse(8, 0, 38, 26, 0, 0, 7);
  cx.fill();
  cx.stroke();
  for (const side of [-1, 1]) {
    cx.fillStyle = "#f3b8ff";
    cx.beginPath();
    cx.moveTo(-10, side * 20);
    cx.lineTo(-38, side * 42);
    cx.lineTo(4, side * 24);
    cx.closePath();
    cx.fill();
    cx.stroke();
    cx.fillStyle = "#ffe14a";
    cx.beginPath();
    cx.arc(20, side * 11, 6, 0, 7);
    cx.fill();
    cx.stroke();
  }
  cx.restore();
}
// Jackpot: the reels spin, stop one by one, and three 7s blows up every gummy
function slotsTick(t, dt) {
  const m = t.slots;
  m.time += dt;
  if (m.time > 3.6) {
    t.slots = null;
    return;
  }
  if (!m.done && m.time >= 2.3) {
    m.done = true;
    G.fx.push({ k: "big", s: m.win ? "🎰 JACKPOT!!!" : "🎰 So close!", life: 1.2, max: 1.2 });
    for (const o of [...G.en]) {
      if (o.dead) continue;
      G.fx.push({ k: "flash", x: o.x, y: o.y, r: m.win ? 75 : 35, c: "#ffcf1f", life: 0.4, max: 0.4 });
      hit(o, m.win ? (ET[o.type].boss ? o.max * 0.3 : o.max * 10) : o.max * (ET[o.type].boss ? 0.03 : 0.08));
    }
    G.coins += (m.win ? 777 : 77) * moneyMult();
    G.shake = Math.max(G.shake, m.win ? 0.9 : 0.3);
    snd(m.win ? 880 : 220, 0.7, "square", 0.08, m.win ? 3 : 0.5);
  }
  G.fx.push({ k: "slots", time: m.time, reels: m.reels, life: 0.07, max: 0.07 });
}
function drawSlots(f) {
  const spin = ["7", "🍒", "🍋", "🔔", "🍪"],
    x = W / 2 - 135,
    y = 46;
  cx.save();
  cx.globalAlpha = 1;
  cx.fillStyle = "#c8102e";
  cx.strokeStyle = "#ffcf1f";
  cx.lineWidth = 6;
  cx.beginPath();
  cx.rect(x, y, 270, 110);
  cx.fill();
  cx.stroke();
  cx.textAlign = "center";
  cx.textBaseline = "middle";
  for (let i = 0; i < 3; i++) {
    const stopped = f.time >= 0.9 + i * 0.7,
      sym = stopped ? f.reels[i] : spin[Math.floor(f.time * 14 + i * 2) % spin.length];
    cx.fillStyle = "#fff";
    cx.fillRect(x + 15 + i * 84, y + 15, 72, 80);
    cx.fillStyle = "#c8102e";
    cx.font = sym === "7" ? '62px "Lilita One", sans-serif' : "48px sans-serif";
    cx.fillText(sym, x + 51 + i * 84, y + 57);
  }
  cx.restore();
}
// Poison: sick gummies lose health and pass it on. Dizzy gummies walk backwards for a bit.
function infect(e, dps, time) {
  if (e.dead || !dps) return;
  if (!(e.sickT > 0)) e.sickD = 0;
  e.sickT = Math.max(time, e.sickT || 0);
  e.sickD = Math.max(dps, e.sickD);
}
function confuse(e, time) {
  if (e.dead || e.dizzyCd > G.t || power(e, "noslow")) return;
  e.dizzyCd = G.t + 6; // then they get a break, so they can't be dizzy forever
  e.dizzyT = ET[e.type].boss ? time * 0.4 : time;
}
function sickTick(e, dt) {
  if (e.dizzyT > 0) e.dizzyT -= dt;
  if (!(e.sickT > 0)) return;
  e.sickT -= dt;
  if (!(e.shieldT > 0)) e.hp -= e.sickD * dt;
  if ((e.sneeze = (e.sneeze ?? 0.5) - dt) > 0) return;
  e.sneeze = 0.5;
  if (e.sickT < 0.6) return;
  for (const o of G.en)
    if (!o.dead && o !== e && !(o.sickT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= 70 + ET[o.type].r) {
      infect(o, e.sickD, e.sickT); // they catch what is left of it, so it dies out in the end
      G.fx.push({ k: "zap", c: "#9dff3d", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
    }
}
function floodTick(t, dt) {
  t.flood.time += dt;
  if (t.flood.time > 3.5) {
    t.flood = null;
    return;
  }
  G.fx.push({ k: "flood", time: t.flood.time, life: 0.07, max: 0.07 });
}
function drawFlood(f) {
  const rise = Math.min(1, f.time / 0.6, (3.5 - f.time) / 0.8),
    top = H * (1 - rise);
  cx.save();
  cx.globalAlpha = 0.42;
  cx.fillStyle = "#6fd000";
  cx.beginPath();
  cx.moveTo(0, H);
  for (let x = 0; x <= W + 30; x += 30) cx.lineTo(x, top + Math.sin(x * 0.02 + G.t * 3) * 16);
  cx.lineTo(W + 30, H);
  cx.closePath();
  cx.fill();
  cx.globalAlpha = 0.65;
  cx.fillStyle = "#d8ff8a";
  for (let i = 0; i < 16; i++) {
    const y = H - ((G.t * (50 + i * 7) + i * 97) % (H - top + 1));
    cx.beginPath();
    cx.arc((i * 173) % W, y, 6 + (i % 4) * 4, 0, 7);
    cx.fill();
  }
  cx.restore();
}
// Sun Core's own shot: a big fireball that explodes and leaves a fire puddle
function sunShoot(t, dt) {
  const L = t.lvl,
    pow = t.path === "power",
    spd = t.path === "speed";
  if (G.running && G.en.some((e) => !e.dead)) {
    // Supernova: the sun explodes
    if (pow && L >= 4 && (t.novacd = (t.novacd ?? 6) - dt) <= 0) {
      t.novacd = 12;
      G.fx.push({ k: "big", s: "☀️ SUPERNOVA!", life: 1, max: 1 });
      G.fx.push({ k: "ring", x: t.x, y: t.y, r: 500, c: "255,176,46", life: 0.9, max: 0.9 });
      for (const o of [...G.en])
        if (!o.dead) {
          G.fx.push({ k: "flash", x: o.x, y: o.y, r: 50, c: "#ffb020", life: 0.35, max: 0.35 });
          hit(o, o.max * (ET[o.type].boss ? 0.1 : 0.25));
        }
      G.shake = Math.max(G.shake, 0.6);
      snd(90, 0.7, "sawtooth", 0.12, 0.3);
    }
    // Solar Wind: blow gummies in reach backwards
    if (spd && L >= 3 && (t.windcd = (t.windcd ?? 3) - dt) <= 0) {
      t.windcd = 6;
      const reach = st(t).range;
      for (const o of G.en)
        if (!o.dead && Math.hypot(o.x - t.x, o.y - t.y) <= reach) {
          o.d = Math.max(0, o.d - (ET[o.type].boss ? 40 : 140));
          [o.x, o.y] = posAt(o.d);
        }
      G.fx.push({ k: "ring", x: t.x, y: t.y, r: reach, c: "255,215,64", life: 0.7, max: 0.7 });
      snd(400, 0.5, "triangle", 0.06, 0.5);
    }
  }
  t.cd -= dt;
  if (t.cd > 0) return;
  AIM = t.target || "first";
  const s = st(t),
    first = firstIn(t.x, t.y, s.range);
  if (!first) return;
  t.cd = spd ? (L >= 4 ? 0.22 : L >= 1 ? 0.26 : 0.4) : 0.8;
  t.flash = 0.2;
  t.shots = (t.shots || 0) + 1;
  const giant = pow && L >= 2 && t.shots % 3 === 0,
    mul = 3.5 * (pow && L >= 1 ? 1.6 : 1) * (pow && L >= 4 ? 2 : 1) * (giant ? 3 : 1),
    n = spd && L >= 4 ? 6 : spd && L >= 2 ? 2 : 1,
    near = G.en.filter((o) => !o.dead && o !== first && Math.hypot(o.x - t.x, o.y - t.y) <= s.range),
    targets = [first, ...near].slice(0, n);
  for (let i = 0; i < n; i++) {
    const e = targets[i % targets.length],
      dist = Math.hypot(e.x - t.x, e.y - t.y),
      dur = Math.max(0.3, dist / 320),
      [tx, ty] = posAt(e.d + ET[e.type].spd * gummySpeed() * (e.slowT > 0 ? e.slowF : 1) * dur);
    G.pr.push({ k: "toast", kind: "fire", lava: 8 * G.hpMul, burn: s.burn, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx, ty, t: 0, dur, dmg: s.dmg * mul, splash: giant ? 210 : 120, rot: 0 });
  }
  G.fx.push({ k: "flash", x: t.x, y: t.y - 14, r: giant ? 55 : 30, c: "#ffb020", life: 0.12, max: 0.12 });
  snd(200, 0.12, "sawtooth", 0.05, 1.5);
}
// every other recipe's own shot: a glowing orb that explodes, with one effect for each of its two elements (twice as strong if both are the same)
const ODY_COL = { fire: "#ff7a1f", ice: "#8fdcff", zap: "#ffe14a", pull: "#b06bff", spam: "#f0b45a", plasma: "#d14dff", coin: "#ffcf1f", poison: "#7ddc1f" };
function odyShoot(t, dt) {
  t.cd -= dt;
  if (t.cd > 0) return;
  AIM = t.target || "first";
  const s = st(t),
    e = firstIn(t.x, t.y, Math.max(s.range || 0, 150));
  if (!e) return;
  const key = odyKey(t.parts[0], t.parts[1]),
    upP = ODY_UP[key] && t.path === "power" ? t.lvl : 0,
    upS = ODY_UP[key] && t.path === "speed" ? t.lvl : 0;
  t.cd = t.path === "speed" ? (upS >= 1 ? 0.195 : 0.3) : 0.55;
  t.flash = 0.2;
  const els = odyKey(t.parts[0], t.parts[1]).split(" "),
    n = (el) => els.filter((x) => x === el).length,
    dmg = s.dmg * 3.5 * (upP >= 1 ? 1.6 : 1) * (upP >= 4 ? 2 : 1);
  const land = (p) => {
    if (p.roll) G.fx.push({ k: "txt", x: p.tx, y: p.ty - 30, s: (p.roll >= 2.4 ? "💰 " : "🎲 ") + "x" + p.roll.toFixed(1), life: 0.7, max: 0.7 });
    const near = G.en.filter((o) => !o.dead && Math.hypot(o.x - p.tx, o.y - p.ty) <= p.splash + ET[o.type].r);
    if (n("fire")) {
      puddle(p.tx, p.ty, dmg * 0.25 * n("fire"), 4);
      for (const o of near) ignite(o, dmg * 0.2 * n("fire"), 3);
    }
    if (n("ice"))
      for (const o of near) {
        o.slowT = 2;
        o.slowF = n("ice") > 1 ? 0.3 : 0.5;
        if (n("ice") > 1 && !(o.stunCd > 0) && !power(o, "noslow")) {
          o.stunT = key === "ice ice" && upP >= 2 ? 1.6 : 0.8;
          o.stunCd = 2.8;
        }
      }
    if (n("zap")) {
      const from = near[0] || e;
      G.en
        .filter((o) => !o.dead && !near.includes(o) && Math.hypot(o.x - from.x, o.y - from.y) <= 170)
        .slice(0, key === "zap zap" && upP >= 2 ? 18 : 3 + 3 * n("zap"))
        .forEach((o) => {
          G.fx.push({ k: "zap", c: ODY_COL.zap, x1: from.x, y1: from.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
          hit(o, dmg * 0.5);
        });
    }
    if (n("plasma")) {
      const melt = (o) => {
        ignite(o, dmg * 0.3 * n("plasma"), 3);
        o.meltT = 3;
      };
      near.forEach(melt);
      // hop from gummy to closest gummy, melting each one
      const done = new Set(near);
      let from = near[0] || e;
      for (let hop = 0; hop < 5 * n("plasma"); hop++) {
        let best = null,
          bd = 190;
        for (const o of G.en) {
          if (o.dead || done.has(o)) continue;
          const d = Math.hypot(o.x - from.x, o.y - from.y);
          if (d < bd) ((bd = d), (best = o));
        }
        if (!best) break;
        done.add(best);
        G.fx.push({ k: "zap", c: ODY_COL.plasma, x1: from.x, y1: from.y, x2: best.x, y2: best.y, life: 0.3, max: 0.3 });
        melt(best);
        hit(best, dmg * 0.4);
        from = best;
      }
    }
    if (n("coin")) for (const o of near) o.goldT = 3;
    if (n("poison"))
      for (const o of near) {
        infect(o, dmg * 0.25 * n("poison"), 4);
        confuse(o, n("poison") > 1 ? 1.6 : 1);
      }
    if (n("pull"))
      for (const o of near) {
        const heavy = ET[o.type].boss;
        o.d = Math.max(0, o.d - (heavy ? 25 : 90) * n("pull"));
        [o.x, o.y] = posAt(o.d);
      }
    if (n("spam")) {
      G.coins += near.length * 2 * n("spam") * moneyMult();
      for (let i = 0; i < 3; i++) {
        const a = (i * 6.283) / 3 + G.t;
        G.fx.push({ k: "drop", x: p.tx, y: p.ty, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, c: "#f0b45a", r: 5, life: 0.5, max: 0.5 });
      }
    }
  };
  const shots = upS >= 4 ? 6 : upS >= 2 ? 3 : 1,
    reach = Math.max(s.range || 0, 150),
    targets = [e, ...G.en.filter((o) => !o.dead && o !== e && Math.hypot(o.x - t.x, o.y - t.y) <= reach)].slice(0, shots);
  for (let i = 0; i < shots; i++) {
    const g = targets[i % targets.length],
      dur = Math.max(0.3, Math.hypot(g.x - t.x, g.y - t.y) / 340),
      [tx, ty] = posAt(g.d + ET[g.type].spd * gummySpeed() * (g.slowT > 0 ? g.slowF : 1) * dur);
    // coin element: a random roll for every hit, and Pickpocket (the richer you are, the harder it hits)
    const roll = n("coin") ? 0.3 + Math.random() * (n("coin") > 1 ? 3.7 : 2.7) : 0,
      rich = n("coin") ? Math.min(4, 1 + 0.5 * n("coin") * Math.log10(1 + Math.max(0, G.coins) / 1000)) : 1;
    G.pr.push({ k: "toast", kind: "ody", col: ODY_COL[els[0]], col2: ODY_COL[els[1]], onLand: land, roll, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx, ty, t: 0, dur, dmg: dmg * (roll || 1) * rich, splash: 105, rot: 0 });
  }
  G.fx.push({ k: "flash", x: t.x, y: t.y - 14, r: 26, c: ODY_COL[els[0]], life: 0.12, max: 0.12 });
  snd(260, 0.1, "triangle", 0.05, 1.8);
}
// the two halves of an Odyssey are hidden gadgets that stand in the same spot
function subsOf(t) {
  if (!t.sub)
    t.sub = t.parts.map((p, i) => ({ id: t.id + 0.31 * (i + 1), type: p, lvl: 3, ang: 0, cd: 0, flash: 0, spent: 0, fused: true, x: t.x, y: t.y, owner: t.owner || 0 }));
  const L = t.lvl,
    speed = t.path === "speed";
  t.sub.forEach((v, i) => {
    v.x = t.x;
    v.y = t.y;
    v.lvl = 3;
    v.path = t.partPaths[i];
    v.target = t.target;
    v.hush = !!odyRecipe(t)?.own; // an Odyssey with its own shot: the two halves only lend their numbers
    v.boostD = speed ? 1.6 + 0.3 * L : 2.5 + 1.0 * L;
    v.boostR = speed ? 1.6 + 0.5 * L : 1.2;
  });
  return t.sub;
}
// the numbers shown for an Odyssey: the best of both halves
function odysseyStats(t) {
  const [a, b] = subsOf(t).map(st),
    out = { ...a };
  for (const [k, v] of Object.entries(b)) {
    if (out[k] === undefined) out[k] = v;
    else if (typeof v === "number" && typeof out[k] === "number") out[k] = k === "rate" || k === "slow" ? Math.min(out[k], v) : Math.max(out[k], v);
    else if (v === true) out[k] = true;
  }
  out.dmg = a.dmg + b.dmg;
  const rc = odyRecipe(t);
  out.name = rc ? odyIcons(t) + " " + rc.name : TT.odyssey.name;
  return out;
}
// both halves, side by side, with a golden ring
function drawSunCore(t) {
  const pulse = Math.sin(G.t * 4) * 2,
    OUT = "#5a1d05"; // thick dark outline, like the cartoon plants
  glow(0, -4, 60 + pulse * 2, "#ff8a1f", 0.6);
  // chunky flame petals with outlines
  cx.lineJoin = "round";
  cx.lineWidth = 3;
  cx.strokeStyle = OUT;
  for (let i = 0; i < 10; i++) {
    const an = G.t * 0.8 + (i * Math.PI) / 5,
      r = 31 + Math.sin(G.t * 6 + i * 2) * 4;
    cx.fillStyle = i % 2 ? "#ff5a1f" : "#ffa31f";
    cx.beginPath();
    cx.moveTo(Math.cos(an - 0.3) * 19, -4 + Math.sin(an - 0.3) * 19);
    cx.lineTo(Math.cos(an) * r, -4 + Math.sin(an) * r);
    cx.lineTo(Math.cos(an + 0.3) * 19, -4 + Math.sin(an + 0.3) * 19);
    cx.closePath();
    cx.fill();
    cx.stroke();
  }
  // round face with a gradient and a shiny highlight
  const g = cx.createRadialGradient(-6, -12, 2, 0, -4, 24 + pulse * 0.4);
  g.addColorStop(0, "#fff2a0");
  g.addColorStop(0.5, "#ffc73f");
  g.addColorStop(1, "#ff7a1f");
  cx.fillStyle = g;
  cx.lineWidth = 3.5;
  cx.beginPath();
  cx.arc(0, -4, 22 + pulse * 0.4, 0, 7);
  cx.fill();
  cx.stroke();
  cx.fillStyle = "rgba(255,255,255,.7)";
  cx.beginPath();
  cx.ellipse(-9, -15, 5, 3, -0.6, 0, 7);
  cx.fill();
  // serious face: no cheeks, glowing slanted eyes, a stern frown
  for (const ex of [-7, 7]) {
    cx.fillStyle = "#1c0a02";
    cx.beginPath();
    cx.moveTo(ex - 6 * Math.sign(ex), -10);
    cx.lineTo(ex + 6 * Math.sign(ex), -5);
    cx.lineTo(ex - 6 * Math.sign(ex), -4);
    cx.closePath();
    cx.fill();
    cx.fillStyle = "#ffe14a";
    cx.beginPath();
    cx.arc(ex - 1 * Math.sign(ex), -6.5, 1.6, 0, 7);
    cx.fill();
  }
  // angry eyebrows
  cx.strokeStyle = OUT;
  cx.lineWidth = 3;
  cx.beginPath();
  cx.moveTo(-13, -14);
  cx.lineTo(-2, -9);
  cx.moveTo(13, -14);
  cx.lineTo(2, -9);
  cx.stroke();
  // stern frown
  cx.lineWidth = 2.5;
  cx.beginPath();
  cx.moveTo(-6, 8);
  cx.quadraticCurveTo(0, 2, 6, 8);
  cx.stroke();
}
// every Odyssey recipe gets its own look, no faces: a spinning ring from element 1 around a glowing core with an emblem from element 2
const ODY_LOOK = {
  fire: ["#ff5a1f", "#ffc73f"],
  ice: ["#5fc8ff", "#e8fbff"],
  zap: ["#ffd21f", "#c58bff"],
  pull: ["#8a4bd6", "#2a1050"],
  spam: ["#d9953f", "#fff0b0"],
  plasma: ["#c22bff", "#f3b8ff"],
  coin: ["#e8a800", "#fff3a0"],
  poison: ["#4fae0b", "#d8ff8a"],
};
function odyBlade(el, an, r0, r1) {
  const c = Math.cos(an),
    s = Math.sin(an),
    p = (d, w) => [c * d - s * w, -4 + s * d + c * w];
  cx.beginPath();
  const pts =
    el === "ice"
      ? [p(r0, 0), p((r0 + r1) / 2, 5), p(r1, 0), p((r0 + r1) / 2, -5)]
      : el === "zap"
        ? [p(r0, -3), p(r0 + (r1 - r0) * 0.5, -5), p(r0 + (r1 - r0) * 0.45, 0), p(r1, 4), p(r0 + (r1 - r0) * 0.6, 0), p(r0 + (r1 - r0) * 0.55, 5)]
        : el === "spam"
          ? [p(r0, -6), p(r1, -6), p(r1, 6), p(r0, 6)]
          : el === "pull"
            ? [p(r0, -5), p(r1, -2), p(r1 - 4, 6), p(r0, 5)]
            : [p(r0, -6), p(r1, 0), p(r0, 6)];
  pts.forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
  cx.closePath();
  cx.fill();
  cx.stroke();
}
function odyEmblem(el) {
  cx.lineJoin = cx.lineCap = "round";
  cx.lineWidth = 2.5;
  cx.strokeStyle = "#1c0a02";
  cx.fillStyle = "#fff";
  if (el === "fire") {
    cx.beginPath();
    cx.moveTo(0, -18);
    cx.quadraticCurveTo(9, -8, 6, 0);
    cx.quadraticCurveTo(0, 5, -6, 0);
    cx.quadraticCurveTo(-9, -8, 0, -18);
    cx.fill();
    cx.stroke();
  } else if (el === "ice") {
    cx.beginPath();
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI) / 3 + G.t * 0.5;
      cx.moveTo(Math.cos(a) * 11, -4 + Math.sin(a) * 11);
      cx.lineTo(-Math.cos(a) * 11, -4 - Math.sin(a) * 11);
    }
    cx.stroke();
  } else if (el === "zap") {
    cx.beginPath();
    [[3, -17], [-5, -4], [0, -4], [-3, 9], [6, -6], [1, -6]].forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
    cx.closePath();
    cx.fill();
    cx.stroke();
  } else if (el === "pull") {
    cx.beginPath();
    for (let i = 0; i < 40; i++) {
      const a = i * 0.3 - G.t * 3,
        r = 1 + i * 0.27;
      i ? cx.lineTo(Math.cos(a) * r, -4 + Math.sin(a) * r) : cx.moveTo(Math.cos(a) * r, -4 + Math.sin(a) * r);
    }
    cx.stroke();
  } else if (el === "poison") {
    cx.beginPath();
    cx.arc(0, -7, 12, 0, 7);
    cx.fill();
    cx.stroke();
    cx.fillRect(-7, 1, 14, 8);
    cx.strokeRect(-7, 1, 14, 8);
    cx.fillStyle = "#2f7a00";
    for (const ex of [-5, 5]) {
      cx.beginPath();
      cx.arc(ex, -8, 3.6, 0, 7);
      cx.fill();
    }
  } else if (el === "coin") {
    cx.fillStyle = "#ffcf1f";
    cx.beginPath();
    cx.arc(0, -4, 13, 0, 7);
    cx.fill();
    cx.stroke();
    cx.fillStyle = "#5a3d00";
    cx.font = "bold 19px sans-serif";
    cx.textAlign = "center";
    cx.textBaseline = "middle";
    cx.fillText("$", 0, -3);
    cx.textBaseline = "alphabetic";
  } else if (el === "plasma") {
    const drip = Math.sin(G.t * 3) * 2;
    cx.beginPath();
    cx.arc(0, -7, 10, Math.PI, 0);
    cx.lineTo(10, 1);
    cx.quadraticCurveTo(7, 10 + drip, 4, 2);
    cx.quadraticCurveTo(0, 13 - drip, -4, 2);
    cx.quadraticCurveTo(-7, 9 + drip, -10, 1);
    cx.closePath();
    cx.fill();
    cx.stroke();
  } else {
    for (let i = 2; i >= 0; i--) {
      cx.fillStyle = i % 2 ? "#ffd57a" : "#f0b45a";
      cx.beginPath();
      cx.ellipse(0, -4 + i * 4 - 4, 10, 4.5, 0, 0, 7);
      cx.fill();
      cx.stroke();
    }
  }
}
function drawOdyFusion(t, rc) {
  const [e1, e2] = odyKey(t.parts[0], t.parts[1]).split(" "),
    [c1] = ODY_LOOK[e1],
    [c2, c3] = ODY_LOOK[e2],
    pulse = Math.sin(G.t * 4) * 2;
  glow(0, -4, 56 + pulse * 2, c1, 0.55);
  cx.lineJoin = "round";
  cx.lineWidth = 3;
  cx.strokeStyle = "#1c0a02";
  for (let i = 0; i < 8; i++) {
    cx.fillStyle = i % 2 ? c1 : c3;
    odyBlade(e1, G.t * 0.9 + (i * Math.PI) / 4, 18, 32 + Math.sin(G.t * 5 + i) * 3);
  }
  const g = cx.createRadialGradient(-6, -12, 2, 0, -4, 22);
  g.addColorStop(0, c3);
  g.addColorStop(1, c2);
  cx.fillStyle = g;
  cx.lineWidth = 3.5;
  cx.beginPath();
  cx.arc(0, -4, 21 + pulse * 0.4, 0, 7);
  cx.fill();
  cx.stroke();
  odyEmblem(e2);
  for (let i = 0; i < 3; i++) {
    const an = G.t * 2.4 + (i * 6.283) / 3;
    sparkle(Math.cos(an) * 40, -4 + Math.sin(an) * 20, 5, c3);
  }
}
function drawOdyssey(t) {
  if (odyRecipe(t)?.own === "sun") return drawSunCore(t);
  if (odyRecipe(t)) return drawOdyFusion(t, odyRecipe(t));
  const [a, b] = subsOf(t);
  glow(0, -4, 44, "#ffd740", 0.55);
  for (const [v, ox] of [[a, -17], [b, 17]]) {
    cx.save();
    cx.translate(ox, ox > 0 ? -2 : 2);
    cx.scale(0.82, 0.82);
    drawTower(cx, v.type, 3, v.ang, 0, 0, baseOf(v.type) === "toaster" ? v.cd < 0.4 : v.flash > 0);
    cx.restore();
  }
  cx.strokeStyle = "#ffd740";
  cx.lineWidth = 2.5;
  cx.beginPath();
  cx.ellipse(0, -4, 40, 20, 0, 0, 7);
  cx.stroke();
  for (let i = 0; i < 3; i++) {
    const an = G.t * 2.4 + (i * 6.283) / 3;
    sparkle(Math.cos(an) * 40, -4 + Math.sin(an) * 20, 6, "#fff4b0");
  }
}
const baseOf = (type) => TT[type].base || type;
const mixOf = (a, b) =>
  Object.keys(TT).find(
    (k) =>
      TT[k].mix &&
      ((TT[k].mix[0] === a && TT[k].mix[1] === b) ||
        (TT[k].mix[0] === b && TT[k].mix[1] === a)),
  );
const isCastle = (t) => t.type !== "bakery" && t.lvl > 3;
const isBigPepper = (t) => t.type === "pepper" && t.lvl > 3;
const resultOf = (t, type) => (isBigPepper(t) ? "annihilator" : isBigToaster(t) ? "wheatfarm" : isBigFreezer(t) ? "antarctica" : isBigMicro(t) ? "godthunder" : mixOf(t.type, type));
// The closest other Blender, which also goes into a Blend-o-Tron.
const thirdBlender = (a, b) =>
  G.tw
    .filter((o) => o !== a && o !== b && o.type === "blender" && !o.fused)
    .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
const canFuse = (a, b) =>
  a !== b &&
  !a.fused &&
  !b.fused &&
  (a.type !== "blender" || b.type !== "blender" || !!thirdBlender(a, b)) &&
  ((isBigPepper(a) && isBigPepper(b)) ||
  (isBigToaster(a) && isBigToaster(b)) ||
  (isBigFreezer(a) && isBigFreezer(b)) ||
  (isBigMicro(a) && isBigMicro(b)) ||
    (!isCastle(a) && !isCastle(b) && !!mixOf(a.type, b.type)));
const canFuseAny = (a, b) => canFuse(a, b) || canOdyssey(a, b);
const fusePrice = (a, b) => (canFuse(a, b) ? fuseCost(a, b.type) : odysseyPrice(a));
function st(t) {
  if (t.type === "odyssey" && t.parts) return odysseyStats(t);
  if (BAKE_UP[t.type]) t.path = "bake"; // (older saves had Power or Speed here)
  const b = TT[t.type],
    L = t.lvl,
    s = { ...b };
  s.range = b.range * (1 + 0.12 * L);
  s.rate = b.rate * Math.pow(0.8, L);
  s.dmg = b.dmg * Math.pow(1.55, L);
  // Speed path: shoots much faster and further, but hits less hard than Power.
  if (t.path === "speed") {
    s.range = b.range * (1 + 0.22 * L);
    s.rate = b.rate * Math.pow(0.68, L);
    s.dmg = b.dmg * Math.pow(1.27, L);
  }
  if (isRegular(t.type)) {
    s.dmg *= REGULAR_NERF;
    if (s.rate) s.rate *= REGULAR_SLOW;
  }
  if (isFusion(t.type)) {
    s.dmg *= FUSE_BUFF;
    if (s.rate) s.rate *= FUSE_SPEED;
  }
  if (t.type === "pepper") {
    s.pierce = 1 + L;
    // TWEAK ME: speedy Pepper Shaker (Speed path).
    if (t.path === "speed") {
      if (L >= 1) {
        s.pierce += 2; // speedy wrist: through more gummies
        s.rate *= 0.85; // and shoots faster
      }
      if (L >= 2) s.shots = 2; // double shots
      if (L >= 3) s.homing = true; // shots come back around
      // TWEAK ME: Plasma Accelerator.
      if (L >= 4) {
        s.range = 260;
        s.beam = 300; // beam damage every second
        s.beamTime = 3; // seconds the beam stays on
        s.blast = 400; // damage of the plasma explosion
        s.reload = 2; // seconds to reload
        delete s.pierce;
        delete s.shots;
        delete s.homing;
      }
    }
    // TWEAK ME: spicy Pepper Shaker (Power path).
    if (t.path === "power") {
      if (L >= 1) s.dmg *= 1.3; // extra spicy
      if (L >= 2) s.burn = s.dmg * 0.8; // super spicy
      if (L >= 3) {
        // catapult: slow, but a huge hit from above
        s.dmg *= 3;
        s.burn = s.dmg * 0.3;
        s.rate = 1;
        s.splash = 55;
        delete s.pierce;
      }
      // TWEAK ME: Pepper Castle.
      if (L >= 4) {
        s.dmg *= 2;
        s.splash = 75;
        s.catapults = 3;
        s.stun = 1.2; // seconds
        s.stunChance = 0.35; // 0.35 means 35 times out of 100
        s.sideRate = 0.15; // side shakers: seconds between shots
        s.sideDmg = 6;
      }
    }
  }
  if (t.type === "toaster") s.splash = b.splash * (1 + 0.2 * L);
  // TWEAK ME: Toast Fortress and Toast Tornado.
  if (t.type === "toaster" && L >= 4) {
    if (t.path === "power") {
      s.dmg *= 3;
      s.splash = 130;
      s.catapults = 3; // loaves thrown at once
      s.burn = s.dmg * 0.4;
    } else {
      s.range = 250;
      s.rate = 0.12; // seconds between throws
      s.catapults = 2;
    }
  }
  if (t.type === "freezer") s.slow = [0.55, 0.42, 0.32, 0.24, 0.18][L];
  // TWEAK ME: Sink Tower. Wet gummies are slow, and every splash pushes them back.
  if (t.type === "sink") {
    s.slow = [0.7, 0.6, 0.5, 0.4, 0.3][L]; // puddle slowness (smaller = slower gummies)
    s.puddleR = 28 + 5 * L; // puddle size
    s.puddleLife = 4 + L; // seconds a puddle stays
    s.puddleEvery = 0.6; // seconds between new puddles
    s.streams = 1; // gummies hosed at once
    s.push = 0; // how hard the water shoves gummies back each second
    if (t.path === "power" && L >= 2) s.puddleR += 10;
    if (t.path === "power" && L >= 3) {
      s.dmg *= 1.5; // fire hose
      s.puddleDps = s.dmg * 0.3; // puddles hurt too
    }
    if (t.path === "power" && L >= 4) {
      s.dmg *= 3; // Tidal Hose
      s.push = 70;
      s.streams = 2;
      s.puddleR = 75;
      s.puddleLife = 9;
      s.puddleDps = s.dmg * 0.3;
    }
    if (t.path === "speed" && L >= 1) s.puddleEvery = 0.35;
    if (t.path === "speed" && L >= 3) s.streams = 2;
    if (t.path === "speed" && L >= 4) {
      s.streams = 5; // Flood Machine
      s.puddleEvery = 0.15;
      s.range = b.range * 2.4;
      s.dmg *= 1.5;
    }
  }
  // TWEAK ME: the Microwave's Power path: Oven, Lava Oven, Forge, Fiery Forge.
  if (t.type === "micro" && t.path === "power" && L >= 1) {
    s.dmg = b.dmg * 2.5 * Math.pow(1.55, L); // way more damage
    s.rate = 2; // slower
    s.range = b.range * (1.2 + 0.1 * L);
    s.splash = 70;
    s.oven = true;
    delete s.chains;
    if (L >= 2) {
      s.burn = s.dmg * 0.4;
      s.lava = s.dmg * 0.5; // lava puddle damage every second
    }
    if (L >= 3) {
      s.discount = 0.1; // 0.1 means 10% off
      s.money = 0.25; // 25% more money
    }
    if (L >= 4) {
      s.forge = true; // stops normal attacks
      s.global = true; // discount everywhere
      s.discount = 0.25;
      s.money = 0.5;
      s.range = 220;
      s.lava = 150; // super hot
      s.burn = 30; // burn given to nearby gadgets
    }
  }
  // TWEAK ME: the Microwave's Speed path: Air Fry, Heavy Duty, Deep Fry, Restaurant Chain.
  if (t.type === "micro" && t.path === "speed" && L >= 1) {
    s.rate = b.rate * 0.4 * Math.pow(0.85, L - 1); // way faster
    s.range = b.range * 0.85; // less range
    s.chains = 6; // gummies zapped at once
    if (L >= 2) {
      s.chains = 16;
      s.range = b.range * 1.25;
    }
    if (L >= 3) s.fry = true; // removes special powers
    if (L >= 4) {
      s.chains = Infinity;
      s.rate = 0.1;
      s.range = 2000; // the whole map
      s.roundCookies = 10;
      s.roundCoins = 200;
    }
  }
  // TWEAK ME: Fork Magnet. pulls = gummies yanked at once, steal = coins grabbed from each.
  if (t.type === "fork") {
    s.pulls = 2 + L;
    s.steal = 2 + L;
    if (t.path === "power" && L >= 3) s.yank = 45; // drags gummies backwards
    if (t.path === "speed" && L >= 3) s.steal *= 2; // coin vacuum
    // TWEAK ME: Magnet Scam.
    if (t.path === "speed" && L >= 4) {
      s.scam = 1.5; // ALL cash is multiplied by this
      s.steal *= 3; // this magnet grabs 3 times as much
    }
    // TWEAK ME: Metal Maelstrom.
    if (t.path === "power" && L >= 4) {
      s.range = 230;
      s.rate = 0.8;
      s.shards = 18; // bits of metal flung each time
      s.shardDmg = 20;
      s.shardStun = 1; // seconds
    }
  }
  // TWEAK ME: the Fork Magnet fusions. Each one has its own special trick.
  // TWEAK ME: Radioactive Annihilator upgrades.
  if (t.type === "annihilator") {
    s.range = b.range * (1 + 0.08 * L);
    s.rate = [0.3, 0.3, 0.1, 0.06, 0.06][L];
    s.dmg = b.dmg * (1 + 0.25 * L);
    s.pierce = 5 + L;
    if (L >= 1) {
      s.toxic = L >= 3 ? 60 : 20; // poison damage every second
      s.weak = L >= 3 ? 2 : 1.5; // poisoned gummies take this many times more damage
    }
    if (L >= 4) {
      s.beam = 1500; // ray of doom damage every second
      s.beamTime = 1e9;
      s.endless = true;
      s.nukeEvery = 30; // seconds between nukes
      s.nukeDmg = 6000;
      delete s.pierce;
    }
  }
  // TWEAK ME: Meltdown path for the Annihilator: a slower, much harder hitting gamma cannon.
  if (t.type === "annihilator" && t.path === "gamma") {
    for (const k of ["toxic", "weak", "beam", "beamTime", "endless", "nukeEvery", "nukeDmg"]) delete s[k];
    s.range = b.range * (1 + 0.12 * L);
    s.rate = [0.3, 0.45, 0.45, 0.55, 0.12][L];
    s.dmg = b.dmg * [1, 2.5, 3, 8, 8][L];
    s.pierce = [5, 8, 14, 14, 30][L];
    if (L >= 3) {
      s.toxic = 40;
      s.weak = 2.5;
    }
    if (L >= 4) {
      s.nukeEvery = 20; // seconds between nukes
      s.nukeDmg = 3500;
    }
  }
// TWEAK ME: Wheat Farm upgrades.
  if (t.type === "wheatfarm") {
    s.range = b.range * (1 + 0.06 * L);
    s.anywhere = L >= 1; // Glowble farming: wheat grows anywhere
    s.plantEvery = [3.2, 2.6, 1.9, 1.4, 1.0][L]; // seconds between new wheat towers
    s.wheatLife = [7, 8, 9, 10, 15][L]; // seconds a wheat tower lasts
    s.wheatMax = 4 + 2 * L; // most wheat towers at once
    s.wheatRange = 110 + 8 * L;
    s.wheatRate = [0.6, 0.55, 0.45, 0.35, 0.3][L];
    s.wheatDmg = b.dmg * [1, 1.5, 2, 3.5, 6][L];
    if (L >= 2) {
      s.tractorEvery = [0, 0, 7, 5, 4][L]; // Fast farming: hurls tractors
      s.tractorDmg = b.dmg * [0, 0, 6, 8, 12][L];
    }
    if (L >= 3) {
      s.discount = L >= 4 ? 0.35 : 0.25; // Wheat monopoly: toast poppers and bakeries cost less
      s.global = true;
      s.discOnly = ["toaster", "bakery"];
    }
    if (L >= 4) {
      s.wheatSplash = 70; // True bread
      s.wheatExplode = b.dmg * 8;
      s.sweepEvery = 30; // Full farm: seconds between big tractors
      s.sweepDmg = b.dmg * 10;
    }
  }
// TWEAK ME: Tractor path for the Wheat Farm: fewer wheat towers, but lots of big tractors.
  if (t.type === "wheatfarm" && t.path === "tractor") {
    for (const k of ["discount", "global", "discOnly", "wheatSplash", "wheatExplode", "sweepEvery", "sweepDmg", "tractorEvery"]) delete s[k];
    s.anywhere = L >= 1;
    s.plantEvery = 3.5;
    s.wheatMax = 3;
    s.wheatLife = [7, 7, 8, 8, 9][L];
    s.wheatDmg = b.dmg * [1, 1, 1.3, 1.6, 2][L];
    if (L >= 1) {
      s.tractorEvery = [0, 5, 3.5, 2.5, 1.8][L]; // seconds between hurled tractors
      s.tractorDmg = b.dmg * [0, 6, 9, 14, 22][L];
      s.tractorR = [0, 75, 100, 120, 140][L]; // how big the crash is
    }
    if (L >= 3) {
      s.sweepEvery = L >= 4 ? 15 : 30; // the big tractor that drives the whole track
      s.sweepDmg = b.dmg * (L >= 4 ? 20 : 10);
    }
  }
// TWEAK ME: Blender.
  if (t.type === "blender") {
    s.chop = true;
    if (t.path === "power" && L >= 2) s.slow = 0.55; // smoothie goo is sticky
    if (t.path === "power" && L >= 3) s.dmg *= 2; // mega blender
    if (t.path === "speed" && L >= 3) s.yank = 25; // fruit tornado throws gummies back
    // TWEAK ME: Pulp Apocalypse (Power) and Cyclone Blender (Speed).
    if (t.path === "power" && L >= 4) {
      s.dmg *= 2.5; // even more chopping
      s.slow = 0.35; // very sticky
      s.burn = s.dmg * 0.3; // boiling pulp
      s.range = b.range * 2.2;
    }
    if (t.path === "speed" && L >= 4) {
      s.rate = 0.08; // super fast spin
      s.range = b.range * 3;
      s.yank = 70; // throws gummies way back
    }
  }
  // TWEAK ME: Blend-o-Tron upgrades.
  if (t.type === "megablender") {
    s.chop = true;
    s.range = b.range * (1 + 0.1 * L);
    s.rate = b.rate;
    s.dmg = b.dmg * (1 + 0.3 * L);
    if (L >= 1) {
      s.range = 190; // wide suction
      s.suckEvery = 5; // seconds between big sucks
      s.launch = 160; // how far gummies fly back
    }
    if (L >= 2) s.witch = true; // popped gummies become buff smoothies
    if (L >= 3) {
      s.range = 2000; // the whole map is a blender
      s.dmg = 9;
      s.storm = true;
      const magnets = G.tw.filter((o) => TT[o.type].base === "fork" || o.type === "fork");
      s.magnets = magnets.length;
      s.dmg *= 1 + 0.25 * magnets.length; // every magnet makes it stronger
      s.metal = magnets.some((o) => o.type === "fork" && o.path === "power" && o.lvl >= 4);
      if (s.metal) s.dmg *= 3; // Metal Maelstrom: triple power
    }
  }
  // TWEAK ME: Shredder path for the Blend-o-Tron: a nonstop spinning blade box.
  if (t.type === "megablender" && t.path === "chop") {
    for (const k of ["suckEvery", "launch", "witch", "storm", "metal", "magnets"]) delete s[k];
    s.chop = true;
    s.range = b.range * (1 + 0.15 * L) + (L >= 2 ? 30 : 0);
    s.rate = b.rate * [1, 0.8, 0.55, 0.4][L];
    s.dmg = b.dmg * [1, 2.2, 3.8, 8][L];
  }
// TWEAK ME: Laser Pointer. heat = how many times stronger the beam can get.
  if (t.type === "lasertower") {
    s.heat = 2;
    s.beams = 1;
    if (t.path === "power") {
      if (L >= 1) s.heat = 5; // solar panels
      if (L >= 2) s.burn = s.dmg * 4; // heated laser
      if (L >= 3) {
        s.dmg = 4; // fire ray
        s.burn = 12;
        s.endlessPierce = true;
        s.range = 260;
      }
      if (L >= 4) {
        s.dmg = 9;
        s.burn = 30;
        s.range = 340;
        s.demise = 140; // lava damage every second, on the whole track
      }
    }
    if (t.path === "speed") {
      if (L >= 1) {
        s.beams = 3; // auto lasers
        s.dmg = 1.5;
        s.rate = 0.1;
      }
      if (L >= 2) {
        s.slow = 0.5; // blinding
        s.stunChance = 0.05; // 0.05 means 5 times out of 100
        s.dmg = 2;
      }
      if (L >= 3) {
        s.bounces = 5; // how many times the beam bounces off walls
        s.pierce = 40;
        s.range = 2000;
        s.dmg = 3;
      }
      if (L >= 4) {
        s.directions = 14;
        s.bounces = 4;
        s.dmg = 7;
      }
    }
  }
  // TWEAK ME: Hydro Laser. wetBonus = how much more damage a soaked gummy takes. slow = how slow the water makes them.
  // TWEAK ME: Frost Hose. slow = how slow the icy water makes gummies. Puddles are made under every gummy it freezes.
  // TWEAK ME: Steam Oven. steam = how many times its damage the steam blast does. slow = how slow the puddles make gummies.
  // TWEAK ME: Laser Shaker. heat = how many times stronger a shot gets when it stays on one gummy.
  // TWEAK ME: Prism Oven. chains = how many gummies get a beam. prism = how many times stronger the beam on the front gummy is.
  // TWEAK ME: Frost Laser. stunChance = how often a beam freezes a gummy solid. shatter = how many times more damage a frozen gummy takes.
  // TWEAK ME: Laser Toaster. rays = how many lasers shoot out of every crash. rayLen = how long they are. rayDmg = their damage compared to the toast.
  // TWEAK ME: God of Thunder. range grows each level and covers the whole map at level 4. bolts = sky bolts per attack.
  if (t.type === "godthunder") {
    s.range = [200, 240, 260, 280, 1200][L];
    s.bolts = L >= 1 && L < 3 ? L + 1 : 0;
    if (L >= 2) {
      s.tornado = true;
      s.tornadoWait = L >= 4 ? MILK_WAIT * 0.5 : MILK_WAIT; // seconds before the next tornado
      s.bossHalf = L >= 4; // the tornado halves boss health
    }
    if (L >= 3) {
      s.slash = true; // slash that calls three bolts
      s.stormUp = 1.05; // 5% stronger every round
    }
  }
  // TWEAK ME: Antarctica. Each upgrade turns something on:
  //   1 snowman (sdmg = snowball damage). 2 iceAge = how much slower EVERY gummy is, and hail. 3 Budd (a stronger snowman) and the avalanche.
  //   4 the iceberg (it replaces the hail and the avalanche).
  if (t.type === "antarctica") {
    s.slow = [0.5, 0.45, 0.4, 0.35, 0.3][L];
    if (L >= 1) {
      s.snowman = true;
      s.sdmg = b.dmg * [0, 1, 1.4, 3, 4][L];
      s.srange = 150;
      s.srate = 0.8;
    }
    if (L >= 2) s.iceAge = 0.35; // everything is slowed by 35%
    if (L >= 2 && L < 4) {
      s.hail = true;
      s.hailEvery = 0.3; // seconds between hailstones
      s.hailDmg = b.dmg * 1.5; // splash damage where a hailstone lands
      s.hailBuff = 6; // seconds a gadget stays buffed
    }
    if (L >= 3) {
      s.budd = true; // the snowman is Budd now
      s.srange = 190;
      s.srate = 0.6;
    }
    if (L === 3) {
      s.avalanche = 30; // seconds between avalanches
      s.avDmg = b.dmg * 8;
      s.avSlow = 0.4; // snow layer: 0.4 = 60% slower
    }
    if (L >= 4) {
      s.iceberg = 40; // seconds between icebergs
      s.bergDmg = b.dmg * 400; // catastrophic
      s.bergR = 170; // how wide the iceberg crashes
      s.bergSlow = 0.35; // permanent ice layer: 0.35 = 65% slower
    }
  }
  // TWEAK ME: Ice Age and Hailstorm.
  if (t.type === "freezer" && L >= 4) {
    if (t.path === "power") s.iceAge = 0.2; // every gummy is 20% slower
    else {
      s.hailEvery = 15; // seconds between hailstorms
      s.hailStun = 3; // seconds everything stays frozen
    }
  }
  if (t.type === "micro" && !s.oven && !(t.path === "speed" && L >= 1))
    s.chains = 2 + 2 * L;
  if (t.type === "bakery") {
    const p = PATHS[t.path];
    s.every = p ? p.every[L - 1] : 3;
    if (t.path === "cookie") {
      s.income = 0;
      s.cookies = p.amount[L - 1];
    } else s.income = p ? p.amount[L - 1] : b.income;
  }
  if (BAKE_UP[t.type]) bakeStats(t, s, b, L); // the Bakery fusions have their own upgrades
  if (CUSTOM_UP[t.type]) customStats(t, s, b, L); // these fusions have their own upgrades
  // TWEAK ME: tier 4 for the Pepper Shaker fusions. Power = huge hits, Speed = a blur of shots.
  if (L >= 4 && t.path === "power") {
  }
  if (L >= 4 && t.path === "speed") {
  }
  if (L >= 5 && tier5Of(t)) tier5Of(t).stats(s);
  for (const { syn } of synergiesOf(t)) {
    syn.up[t5Key(t)](s);
    s.synergy = syn.name;
  }
  if (t.hailT > 0) {
    // a hailstone landed on this gadget: stronger and faster for a while
    if (s.dmg) s.dmg *= 1.3;
    if (s.rate) s.rate /= 1.3;
  }
  if (s.range && G && G.mb) s.range *= G.mb.range; // Modifier Shop
  if (t.boostD) {
    s.dmg *= t.boostD;
    s.rate /= t.boostR;
    if (s.burn) s.burn *= t.boostD;
    if (s.beam) s.beam *= t.boostD;
  }
  if (G.conduct && baseOf(t.type) === "micro" && s.chains) {
    // Lightning Conductor: every Microwave gadget zaps more gummies, faster
    s.chains += G.conduct;
    if (s.rate) s.rate *= 0.8;
  }
  if (s.range) s.range *= (MAPS[mapKey].range || 1) * (1 + perk("range"));
  if (s.dmg) s.dmg *= 1 + perk("dmg");
  if (s.rate && perk("rate")) s.rate *= 1 - perk("rate");
  // One Cookie No More: nothing can make cookies
  if (modeKey === "one") {
    delete s.cookies;
    delete s.cookieEvery;
    if (s.roundCookies) s.roundCookies = 0;
  }
  return s;
}
// TWEAK ME: difficulty. Bigger numbers = harder.
const HARD_HP = 1.3; // gummy toughness
const HARD_GROWTH = 0.18; // extra toughness every wave after wave 4
const LATE_GROWTH = 0.01; // BTD6 style round scaling: after wave 20 toughness climbs faster and faster
const SUPER_GROWTH = 0.35; // Super mode: extra toughness every wave after wave 30
const HARD_SPEED = 0.9; // gummy speed
const gummySpeed = () => HARD_SPEED * (MAPS[mapKey].speed || 1) * MODES[modeKey].speed * (G && G.mb ? G.mb.walk : 1);
// TWEAK ME: fusion prices. Stronger fusions cost more.
const PRICES = {
  megablender: 1500,
  forklauncher: 650,
  vortex: 800,
  frostmag: 700,
  stormmag: 950,
  megamag: 1100,
  piggy: 750,
  factory: 1800,
  coincannon: 1800,
  donut: 1800,
  icecream: 1800,
  goldzap: 1800,
  cakemixer: 1800,
  sugarlaser: 1800,
  syrupfountain: 1800,
  gatling: 450,
  iceshooter: 500,
  blizzard: 550,
  bomber: 600,
  megatoast: 650,
  fire: 700,
  icecube: 750,
  laser: 800,
  plasma: 900,
  thunder: 1200,
  hydrolaser: 900,
  frosthose: 800,
  steamoven: 750,
  lasershaker: 850,
  prismoven: 900,
  frostlaser: 850,
  lasertoaster: 800,
};
// TWEAK ME: prices and power. 1.5 means 50% more, 0.75 means 25% cheaper.
const FUSE_PRICE = 1.5; // what it costs to make a fusion
const FUSE_UP_PRICE = 1.5; // what it costs to upgrade a fusion
const NORMAL_UP_PRICE = 0.75; // normal gadget upgrades (the first three)
const FUSE_BUFF = 1.3; // fusions hit this much harder...
const FUSE_SPEED = 0.85; // ...and shoot this much faster (smaller = faster)
const TIER4_PRICE = 0.6; // tier 4 upgrades cost this much of their old price
const REGULAR_NERF = 0.85; // regular gadgets hit this much as hard...
const REGULAR_SLOW = 1.1; // ...and shoot this much slower (bigger = slower)
const isRegular = (type) => !TT[type].mix && type !== "bakery";
const isFusion = (type) => !!TT[type].mix && !["annihilator", "megablender", "wheatfarm", "antarctica", "godthunder"].includes(type);
const priceOf = (a, b) => Math.round(PRICES[mixOf(a, b)] * FUSE_PRICE);
const cheapest = (t) =>
  Math.min(
    ...KEYS.filter((k) => mixOf(t.type, k)).map((k) =>
      fuseCost(t, k),
    ),
  );
// A Forge makes things cheaper nearby. The Fiery Forge makes everything cheaper.
function cheaper(price, x, y, type) {
  let off = 0;
  for (const o of G.tw) {
    const s = st(o);
    if (s.discount && (!s.discOnly || (type && s.discOnly.includes(baseOf(type)))) && (s.global || Math.hypot(o.x - x, o.y - y) <= s.range))
      off = Math.max(off, s.discount);
  }
  return Math.round(price * Math.max(0.4, 1 - off - perk("discount")));
}
// Extra money from the best Forge.
const moneyMult = () =>
  (1 + perk("money") + Math.max(0, ...G.tw.map((t) => st(t).money || 0))) *
  Math.max(1, ...G.tw.map((t) => st(t).scam || 1)) * // Magnet Scam stacks with the Forge
  (G.mb ? G.mb.coins : 1) *
  (modeKey === "bad" ? BAD_CASH : 1);
const fuseCost = (t, type) => Math.round(fuseCost0(t, type) * (perk("fusecut") ? 0.6 : 1));
const fuseCost0 = (t, type) => cheaper(isBigPepper(t) ? NUKE_FUSE : isBigToaster(t) ? WHEAT_FUSE : isBigFreezer(t) ? ICE_FUSE : isBigMicro(t) ? GOD_FUSE : priceOf(t.type, type), t.x, t.y, t.type);
const cheaperT = (type, price, x, y) => cheaper(price, x, y, type);
const upCostBase = (t) =>
  cheaperT(
    t.type,
    t.type === "annihilator"
      ? NUKE_UP[Math.min(t.lvl, 3)]
      : t.type === "godthunder"
        ? GOD_UP[Math.min(t.lvl, 3)]
      : t.type === "antarctica"
        ? ICE_UP[Math.min(t.lvl, 3)]
      : t.type === "wheatfarm"
        ? WHEAT_UP[Math.min(t.lvl, 3)]
      : t.type === "megablender"
        ? BLEND_UP[Math.min(t.lvl, 2)]
        : t.lvl === 4 && tier5Of(t)
        ? tier5Of(t).cost
        : ULTIMATE[t.type] && t.lvl === 3 && ULTIMATE[t.type][t.path]
      ? ULTIMATE[t.type][t.path]
      : (t.lvl === 2 && TIER3[t.type]?.[t.path]) || Math.round(TT[t.type].cost * (0.75 + 0.5 * t.lvl)),
    t.x,
    t.y,
  );
const upCost = (t) =>
  Math.round(upCostBase(t) * (t.lvl === 3 ? TIER4_PRICE : 1) * (isFusion(t.type) ? FUSE_UP_PRICE : t.lvl < 3 && !tier5Of(t) && !["annihilator", "megablender", "wheatfarm", "antarctica", "godthunder", "bakery"].includes(t.type) ? NORMAL_UP_PRICE : 1));
let best = 0;
try {
  best = +localStorage.getItem("pantry-best") || 0;
} catch (e) {}
let G,
  ptr = null;
function reset() {
  G = {
    coins: MODES[modeKey].coins + (modeKey === "sandbox" ? 0 : perk("startCoins")),
    lives: MODES[modeKey].cookies + (modeKey === "sandbox" ? 0 : perk("startCookies")),
    wave: 0,
    running: false,
    queue: [],
    spawnT: 0,
    en: [],
    add: [],
    tw: [],
    pr: [],
    fx: [],
    lava: [],
    orbs: [],
    waste: [],
    wheat: [],
    pud: [],
    ice: [],
    hail: [],
    bergs: [],
    trk: [],
    sel: null,
    place: null,
    speed: G ? G.speed : 1,
    auto: G ? G.auto : false,
    over: false,
    won: false,
    t: 0,
    shake: 0,
    nid: 0,
    autoT: 0,
    hpMul: 1,
    pcd: {},
    petcd: {},
    paused: false,
    mods: [],
    bads: [],
    mb: { dmg: 1, speed: 1, range: 1, coins: 1, walk: 1, boom: 0, hp: 1, leak: 1, thieves: 0, bandits: 0, twin: 0 },
  };
  if (perk("headstart") && modeKey !== "sandbox") G.mods.push(modRoll(3).i);
  modRecalc();
  if (modDlg.open) modDlg.close();
  if (badDlg.open) badDlg.close();
  // Co-op: two coin purses. G.coins always means the purse of whoever's turn it is.
  if (coopOn) {
    G.pc = [G.coins, G.coins];
    G.turn = 0;
    Object.defineProperty(G, "coins", {
      get() {
        return this.pc[this.turn];
      },
      set(v) {
        this.pc[this.turn] = v;
      },
      enumerable: true,
      configurable: true,
    });
  }
}
// ---------- audio
let AC = null,
  mute = false,
  lastPop = 0;
function audioInit() {
  if (AC) {
    // phones pause audio when the app goes to the background
    if (AC.state === "suspended") {
      const r = AC.resume();
      if (r && r.catch) r.catch(() => {});
    }
    return;
  }
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)();
  } catch (e) {}
}
function snd(f, d = 0.08, type = "square", v = 0.05, slide = 0) {
  if (!AC || mute) return;
  try {
    const t = AC.currentTime,
      o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f, t);
    if (slide)
      o.frequency.exponentialRampToValueAtTime(
        Math.max(30, f * slide),
        t + d,
      );
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  } catch (e) {}
}
function popSnd() {
  const n = performance.now();
  if (n - lastPop < 45) return;
  lastPop = n;
  snd(420 + Math.random() * 420, 0.07, "triangle", 0.07, 0.45);
}
// ---------- waves
// TWEAK ME: Boss Rush waves. Every wave is only bosses. They get more and more, and new kinds join later.
const RUSH_WIN = 20; // the wave you must clear to win Boss Rush
const RUSH_START = 0.3; // wave 1 bosses have this much of their toughness (0.3 = 30%) ...
const RUSH_RAMP = 0.07; // ... and every wave adds this much, until they are at full strength
const rushEase = () => (modeKey === "bossrush" ? Math.min(1, RUSH_START + RUSH_RAMP * (G.wave - 1)) : 1);
const winWave = () => (modeKey === "bossrush" ? RUSH_WIN : 30);
function bossRushWave(n) {
  const q = [],
    kinds = ["boss", "queen", "wizard", "dragon"];
  let t = 0;
  const add = (type, c, g) => {
    for (let i = 0; i < Math.round(c); i++) {
      q.push({ type, at: t });
      t += g;
    }
    t += 1.5;
  };
  add(kinds[(n - 1) % 4], 1 + Math.floor((n - 1) / 4), 3);
  if (n >= 6) add(kinds[(n + 1) % 4], Math.floor(n / 6), 3.5);
  if (n >= 11) add("hydra", Math.floor((n - 8) / 3), 4);
  if (n >= 16) add("titan", Math.floor((n - 12) / 4), 5);
  if (ST.asc) add(kinds[(n + 2) % 4], 1 + Math.floor(n / 8), 3.5); // ascended: even more bosses
  if (n % 5 === 0) add("bandit", 1, 2);
  return q;
}
// TWEAK ME: what shows up in each wave. n is the wave number.
function makeWave(n) {
  if (modeKey === "bossrush") return bossRushWave(n);
  const q = [];
  let t = 0;
  // TWEAK ME: late waves squeeze together. gap = seconds between gummies, it keeps shrinking every wave.
  const gap = Math.max(0.09, 0.85 * Math.pow(0.95, n));
  // weak gummies fade out: full until wave "start", gone by wave "end" (like BTD6, the weak ones stop showing up)
  const fade = (start, end) => (n <= start ? 1 : n >= end ? 0 : (end - n) / (end - start));
  const boost = n >= 20 ? 1.3 : 1; // the monster gummies come in bigger crowds late
  const add = (type, c, g = gap) => {
    c = Math.round(c);
    if (c <= 0) return;
    for (let i = 0; i < c; i++) {
      q.push({ type, at: t });
      t += g;
    }
    t += Math.max(0.15, 0.6 - n * 0.015); // pause between groups shrinks too
  };
  add("red", (6 + n * 2) * fade(8, 18));
  if (n >= 3) add("orange", Math.floor(n * 1.2) * fade(14, 26), gap * 0.7);
  if (n >= 4) add("zoom", Math.floor(n * 0.7) * fade(18, 32), gap * 0.6);
  if (n >= 5) add("green", Math.floor((n - 3) * 1.3) * fade(22, 36));
  if (n >= 6) add("sour", Math.floor((n - 4) * 0.7) * fade(26, 42));
  if (n >= 9) add("bear", Math.floor((n - 7) * 0.4), gap * 2);
  if (n >= 11) add("rainbow", Math.floor((n - 9) * 0.6));
  if (n >= 8) add("purple", Math.floor((n - 6) * 0.9));
  if (n >= 12) add("jaw", Math.floor((n - 10) * 0.6), gap * 1.6);
  if (n >= 15) add("jaw", Math.floor(n * 0.4), gap * 0.7); // tough armoured crowds instead of lonely reds
  // monster gummies for the late game
  if (n >= 16) add("iron", Math.floor((n - 14) * 0.5 * boost), Math.min(0.9, gap * 2));
  // (the Flash gummy was taken out: it was too fast to beat. Put the line back to bring it back!)
  // if (n >= 18) add("flash", Math.floor((n - 16) * 0.8 * boost), Math.min(0.35, gap));
  if (n >= 21) add("mama", Math.floor((n - 19) * 0.35 * boost), Math.min(1.4, gap * 3));
  if (n >= 24) add("diamond", Math.floor((n - 22) * 0.35 * boost), Math.min(1.4, gap * 3));
  if (n === 50 && isSuper()) add("omega", 1, 3);
  if (n >= 7 && n % 7 === 0) add("bandit", 1 + Math.floor(n / 28), 2); // TWEAK ME: how often bandits come
  if (n >= 6 && n % 3 === 0) add("thief", 1 + Math.floor(n / 15), 1.2); // TWEAK ME: how often thieves come
  if (n % 10 === 0) add(BOSSES[(n / 10 - 1) % BOSSES.length], n / 10, 3);
  if (modeKey === "super" || modeKey === "sandbox") {
    if (n >= 20) add("phantom", Math.floor((n - 18) * 0.5), 1.2);
    if (n >= 24) add("glitch", Math.floor((n - 22) * 0.4), 0.8);
    if (n >= 28 && n % 2 === 0) add("hydra", Math.floor((n - 26) / 3), 2.5);
    if (n >= 30 && n % 3 === 0) add("titan", Math.floor((n - 27) / 3), 4);
  }
  if (n >= 25 && n % 5 === 0) add("king", Math.floor((n - 15) / 10), 4);
  return q;
}
// TWEAK ME: the jar can only hold this many cookies (Sandbox has no limit).
const MAX_COOKIES = 100;
// Auto-save: your base is remembered between waves, so you can close the game and come back.
// TWEAK ME: the MODIFIER SHOP. It opens every MOD_EVERY waves. Modifiers last forever and stack up.
const MOD_EVERY = 10;
const MOD_REROLL = 300; // first reroll price (it doubles each time, and grows with the wave)
const RARITIES = [
  // chance = how often it shows up (out of 100), price = what it costs at wave 10
  { name: "Common", icon: "⚪", color: "#8d99a6", chance: 55, price: 500 },
  { name: "Rare", icon: "🔵", color: "#2f7fe0", chance: 28, price: 1500 },
  { name: "Epic", icon: "🟣", color: "#9b3fe0", chance: 13, price: 4500 },
  { name: "Legendary", icon: "🟡", color: "#e3a300", chance: 4, price: 15000 },
];
const MODIFIERS = [
  // r = rarity (0 Common, 1 Rare, 2 Epic, 3 Legendary). add = what it changes. 0.15 means 15%.
  { r: 0, name: "Sharp Sprinkles", desc: "All gadgets hit 15% harder", add: { dmg: 0.15 } },
  { r: 0, name: "Coffee Break", desc: "All gadgets shoot 10% faster", add: { speed: 0.1 } },
  { r: 0, name: "Tall Chairs", desc: "All gadgets reach 8% further", add: { range: 0.08 } },
  { r: 0, name: "Tip Jar", desc: "You earn 15% more coins", add: { coins: 0.15 } },
  { r: 1, name: "Extra Spicy", desc: "All gadgets hit 40% harder", add: { dmg: 0.4 } },
  { r: 1, name: "Energy Drink", desc: "All gadgets shoot 25% faster", add: { speed: 0.25 } },
  { r: 1, name: "Binoculars", desc: "All gadgets reach 18% further", add: { range: 0.18 } },
  { r: 1, name: "Good Business", desc: "You earn 40% more coins", add: { coins: 0.4 } },
  { r: 1, name: "Sticky Floor", desc: "WEIRD: the floor is sticky, so gummies walk 12% slower", add: { slower: 0.12 } },
  { r: 2, name: "Grandma's Secret", desc: "All gadgets hit twice as hard", add: { dmg: 1 } },
  { r: 2, name: "Turbo Kitchen", desc: "All gadgets shoot 60% faster", add: { speed: 0.6 } },
  { r: 2, name: "Glass Cannon", desc: "CURSED: all gadgets hit 3 times as hard, BUT gummies walk 25% faster", add: { dmg: 2, faster: 0.25 } },
  { r: 2, name: "Exploding Gummies", desc: "WEIRD: every 15th gummy you pop explodes and hurts its friends", add: { boom: 1 } },
  { r: 3, name: "Chef of Legend", desc: "All gadgets hit 4 times as hard", add: { dmg: 3 } },
  { r: 3, name: "Time Warp", desc: "All gadgets shoot twice as fast AND reach 25% further", add: { speed: 1, range: 0.25 } },
  { r: 3, name: "Deal With The Gummy Devil", desc: "CURSED: hit 8 times as hard, BUT gummies walk 50% faster", add: { dmg: 7, faster: 0.5 } },
  { r: 3, name: "Golden Kitchen", desc: "You earn 3 times the coins", add: { coins: 2 } },
  // (add new ones at the bottom, so saved games remember the right cards)
  { r: 0, name: "Lucky Spoon", desc: "Every hit has a 5% chance to be a CRIT that does 5 times the damage", add: { crit: 0.05 } },
  { r: 0, name: "Spare Cookie", desc: "You get 3 cookies back at the end of every wave", add: { cookies: 3 } },
  { r: 0, name: "Chewing Gum", desc: "WEIRD: there is gum on the path, so gummies walk 6% slower", add: { slower: 0.06 } },
  { r: 0, name: "Too Much Sugar", desc: "CURSED: gadgets shoot 30% faster, BUT gummies walk 10% faster", add: { speed: 0.3, faster: 0.1 } },
  { r: 1, name: "Four Leaf Waffle", desc: "Every hit has a 12% chance to be a CRIT that does 5 times the damage", add: { crit: 0.12 } },
  { r: 1, name: "Cookie Farm", desc: "You get 10 cookies back at the end of every wave", add: { cookies: 10 } },
  { r: 1, name: "Sniper Goggles", desc: "All gadgets reach 25% further and hit 15% harder", add: { range: 0.25, dmg: 0.15 } },
  { r: 1, name: "Dodgy Loan", desc: "CURSED: earn twice the coins, BUT gummies walk 20% faster", add: { coins: 1, faster: 0.2 } },
  { r: 2, name: "Loaded Dice", desc: "Every hit has a 25% chance to be a CRIT that does 5 times the damage", add: { crit: 0.25 } },
  { r: 2, name: "Infinite Jar", desc: "You get 30 cookies back at the end of every wave", add: { cookies: 30 } },
  { r: 2, name: "Quicksand", desc: "WEIRD: the path is quicksand, so gummies walk 25% slower", add: { slower: 0.25 } },
  { r: 2, name: "Fireworks Factory", desc: "WEIRD: gummies explode 3 times as often as with Exploding Gummies", add: { boom: 3 } },
  { r: 2, name: "Bank Manager", desc: "You earn twice the coins", add: { coins: 1 } },
  { r: 3, name: "Main Character", desc: "Hit twice as hard, shoot 50% faster, reach 25% further, earn 50% more", add: { dmg: 1, speed: 0.5, range: 0.25, coins: 0.5 } },
  { r: 3, name: "Plot Armour", desc: "You get 100 cookies back at the end of every wave", add: { cookies: 100 } },
  { r: 3, name: "Everything Is A Crit", desc: "Every hit has a 60% chance to be a CRIT that does 5 times the damage", add: { crit: 0.6 } },
  { r: 3, name: "Caffeine Overdose", desc: "CURSED: shoot 4 times as fast, BUT gummies walk 40% faster", add: { speed: 3, faster: 0.4 } },
  { r: 3, name: "Nuclear Popcorn", desc: "WEIRD: nearly every second gummy you pop EXPLODES", add: { boom: 7 } },
];
const modSum = (k) => (G && G.mods ? G.mods.reduce((n, i) => n + (MODIFIERS[i]?.add[k] || 0), 0) : 0);
function modRecalc() {
  G.mb = {
    dmg: (1 + modSum("dmg")) * badCut("dmg"),
    speed: (1 + modSum("speed")) * badCut("speed"),
    range: (1 + modSum("range")) * badCut("range"),
    hp: 1 + badSum("hp"),
    leak: 1 + badSum("leak"),
    thieves: badSum("thieves"),
    bandits: badSum("bandits"),
    twin: badSum("twin"),
    coins: 1 + modSum("coins"),
    walk: (1 + modSum("faster") + badSum("walk")) * Math.max(0.5, 1 - modSum("slower")),
    boom: modSum("boom") + perk("boom"),
    crit: Math.min(0.9, modSum("crit")),
    cookies: modSum("cookies"),
  };
  applyUps(G.mb);
}
function modRoll(force) {
  const L = upLvl("luck"),
    R = perk("rarefinds") ? 1 : 0,
    odds = [RARITIES[0].chance - 3 * L - 12 * R, RARITIES[1].chance, RARITIES[2].chance + 2 * L + 6 * R, RARITIES[3].chance + L + 6 * R];
  let x = Math.random() * 100,
    r = 0;
  while (r < 3 && x >= odds[r]) x -= odds[r++];
  if (force !== undefined) r = force;
  const pool = MODIFIERS.map((m, i) => i).filter((i) => MODIFIERS[i].r === r);
  return { i: pool[Math.floor(Math.random() * pool.length)], sold: false };
}
const modScale = () => Math.max(1, G.modDue / MOD_EVERY);
const modPrice = (i) => Math.round(RARITIES[MODIFIERS[i].r].price * modScale());
const rerollPrice = () => Math.round(rerollPrice0() * (perk("cheapreroll") ? 0.5 : 1));
const rerollPrice0 = () => (perk("freereroll") ? (G.modShop.rerolls ? Math.round(MOD_REROLL * modScale() * Math.pow(2, G.modShop.rerolls - 1)) : 0) : Math.round(MOD_REROLL * modScale() * Math.pow(2, G.modShop.rerolls)));
const modDlg = document.createElement("dialog");
modDlg.id = "modshop";
modDlg.style.cssText = "border:4px solid #2b211b;border-radius:20px;background:#fff8ea;color:#2b211b;padding:16px;width:min(720px,94vw);max-height:92vh;text-align:center";
document.body.appendChild(modDlg);
let modWasPaused = false;
function drawModShop() {
  const btn = "border:3px solid #2b211b;border-radius:12px;padding:10px 14px;font:inherit;font-weight:700;color:#2b211b;background:#ffd740;cursor:pointer";
  const picked = G.modShop.cards.some((c) => c.sold); // you only get ONE each time
  const cards = G.modShop.cards
    .map((c, n) => {
      const m = MODIFIERS[c.i],
        R = RARITIES[m.r],
        can = !picked && G.coins >= modPrice(c.i);
      return `<div style="flex:1 1 190px;border:4px solid ${R.color};border-radius:16px;padding:10px;background:#fff;display:flex;flex-direction:column;gap:6px;opacity:${picked && !c.sold ? 0.4 : 1}"><b style="color:${R.color}">${R.icon} ${R.name.toUpperCase()}</b><b style="font-size:1.15em">${m.name}</b><span style="flex:1">${m.desc}</span><button data-buy="${n}" style="${btn};opacity:${can ? 1 : 0.5}" ${can ? "" : "disabled"}>${c.sold ? "Got it! ✔" : picked ? "Only one!" : "Buy $" + modPrice(c.i)}</button></div>`;
    })
    .join("");
  const own = {};
  for (const i of G.mods || []) own[i] = (own[i] || 0) + 1;
  const have = Object.entries(own)
    .map(([i, n]) => RARITIES[MODIFIERS[i].r].icon + " " + MODIFIERS[i].name + (n > 1 ? " x" + n : ""))
    .join(" · ");
  modDlg.innerHTML = `<h2 style="margin:0 0 4px">🎁 Modifier Shop</h2><p style="margin:0 0 12px">Coins: <b>$${Math.floor(G.coins)}</b>. ${picked ? "You picked one! The shop is closing..." : "Pick ONE. You keep it forever. Not happy with the cards? Reroll first."}</p><div style="display:flex;gap:10px;flex-wrap:wrap">${cards}</div><p style="margin:12px 0"><small>${have ? "You have: " + have : "You have no modifiers yet."}</small></p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button data-reroll style="${btn};opacity:${!picked && G.coins >= rerollPrice() ? 1 : 0.5}" ${!picked && G.coins >= rerollPrice() ? "" : "disabled"}>🎲 Reroll $${rerollPrice()}</button><button data-done style="${btn};background:#5fe36a">${picked ? "Continue ▶" : "Skip ▶"}</button></div>`;
}
function openModShop() {
  if (!G.modShop) G.modShop = { rerolls: 0, cards: [modRoll(upSecret("luck") ? 3 : undefined), modRoll(), modRoll()] };
  modWasPaused = G.paused;
  G.paused = true;
  drawModShop();
  modDlg.showModal();
}
modDlg.addEventListener("cancel", (e) => e.preventDefault()); // Esc must not throw the shop away by accident
modDlg.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled || !G.modShop) return;
  if (b.dataset.buy !== undefined) {
    const c = G.modShop.cards[b.dataset.buy];
    if (G.modShop.cards.some((x) => x.sold) || G.coins < modPrice(c.i)) return;
    G.coins -= modPrice(c.i);
    c.sold = true;
    setTimeout(() => {
      if (modDlg.open && G.modShop && G.modShop.cards.some((x) => x.sold)) modDlg.querySelector("[data-done]").click();
    }, 1600);
    (G.mods = G.mods || []).push(c.i);
    modRecalc();
    snd(660, 0.25, "triangle", 0.07, 2);
  } else if (b.dataset.reroll !== undefined) {
    if (G.modShop.cards.some((x) => x.sold) || G.coins < rerollPrice()) return;
    G.coins -= rerollPrice();
    G.modShop.rerolls++;
    G.modShop.cards = [modRoll(upSecret("luck") ? 3 : undefined), modRoll(), modRoll()];
    snd(440, 0.2, "square", 0.05, 1.5);
  } else if (b.dataset.done !== undefined) {
    G.modDue = 0;
    G.modShop = null;
    modDlg.close();
    G.paused = modWasPaused;
    if (G.auto && !G.running) G.autoT = 1.2;
    autosave();
    return;
  }
  autosave();
  drawModShop();
});
// opens the shop once the wave is over and no other message is on screen
function modShopTick() {
  if (!G.modDue || modDlg.open || G.running || G.paused || G.over || NET.role === "guest" || !$("msg").hidden || document.querySelector("dialog[open]")) return;
  openModShop();
}
// TWEAK ME: BAD MODIFIERS mode. Every BAD_EVERY waves you must pick a card that helps the gummies.
const BAD_EVERY = 5;
const BAD_CASH = 4; // how many times the cash you earn in this mode
const BAD_PAY = [1000, 3000, 8000, 25000]; // what you get paid for picking a Common, Rare, Epic or Legendary (at wave 5, more later)
const BADS = [
  // add new ones at the bottom, so saved games remember the right cards
  { r: 0, name: "Jogging Shoes", desc: "Gummies walk 15% faster", add: { walk: 0.15 } },
  { r: 0, name: "Second Breakfast", desc: "Gummies have 30% more health", add: { hp: 0.3 } },
  { r: 0, name: "Big Appetite", desc: "Gummies that get through eat 50% more cookies", add: { leak: 0.5 } },
  { r: 0, name: "Foggy Glasses", desc: "Your gadgets reach 10% less far", cut: { range: 0.1 } },
  { r: 1, name: "Gym Membership", desc: "Gummies have 80% more health", add: { hp: 0.8 } },
  { r: 1, name: "Roller Skates", desc: "Gummies walk 30% faster", add: { walk: 0.3 } },
  { r: 1, name: "Thief Convention", desc: "4 extra Gummy Thieves come EVERY wave", add: { thieves: 4 } },
  { r: 1, name: "Butterfingers", desc: "Your gadgets shoot 15% slower", cut: { speed: 0.15 } },
  { r: 2, name: "Protein Shake", desc: "Gummies have 2.5 times the health", add: { hp: 1.5 } },
  { r: 2, name: "Bandit Family", desc: "3 extra Gummy Bandits come EVERY wave to nick your gadgets", add: { bandits: 3 } },
  { r: 2, name: "Blunt Forks", desc: "Your gadgets hit 35% less hard", cut: { dmg: 0.35 } },
  { r: 3, name: "Evil Twin", desc: "Every boss brings an identical twin", add: { twin: 1 } },
  { r: 3, name: "Gummy God", desc: "Gummies have 5 TIMES the health", add: { hp: 4 } },
  { r: 3, name: "Rocket Boots", desc: "Gummies walk 70% faster", add: { walk: 0.7 } },
];
const badSum = (k) => (G && G.bads ? G.bads.reduce((n, i) => n + (BADS[i]?.add?.[k] || 0), 0) : 0);
const badCut = (k) => (G && G.bads ? G.bads.reduce((n, i) => n * (1 - (BADS[i]?.cut?.[k] || 0)), 1) : 1);
function badRoll() {
  const cards = [];
  while (cards.length < 3) {
    let x = Math.random() * 100,
      r = 0;
    while (r < 3 && x >= RARITIES[r].chance) x -= RARITIES[r++].chance;
    const pool = BADS.map((m, i) => i).filter((i) => BADS[i].r === r && !cards.includes(i));
    if (pool.length) cards.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return cards;
}
const badPay = (i) => Math.round(BAD_PAY[BADS[i].r] * Math.max(1, G.badDue / BAD_EVERY) * (ST.asc ? 2 : 1));
const badDlg = document.createElement("dialog");
badDlg.id = "badpick";
badDlg.style.cssText = "border:4px solid #7a0c0c;border-radius:20px;background:#2a1018;color:#fff;padding:16px;width:min(720px,94vw);max-height:92vh;text-align:center";
document.body.appendChild(badDlg);
let badWasPaused = false;
function openBadPick() {
  if (!G.badCards) {
    G.badCards = badRoll();
    autosave(); // saved, so closing the game doesn't get you new cards
  }
  badWasPaused = G.paused;
  G.paused = true;
  const own = {};
  for (const i of G.bads || []) own[i] = (own[i] || 0) + 1;
  const have = Object.entries(own)
    .map(([i, n]) => BADS[i].name + (n > 1 ? " x" + n : ""))
    .join(" · ");
  const cards = G.badCards
    .map((i) => {
      const m = BADS[i],
        R = RARITIES[m.r];
      return `<div style="flex:1 1 190px;border:4px solid ${R.color};border-radius:16px;padding:10px;background:#fff;color:#2b211b;display:flex;flex-direction:column;gap:6px"><b style="color:${R.color}">${R.icon} ${R.name.toUpperCase()}</b><b style="font-size:1.15em">${m.name}</b><span style="flex:1">${m.desc}</span><b style="color:#1f7a2f">You get $${badPay(i)}</b><button data-bad="${i}" style="border:3px solid #2b211b;border-radius:12px;padding:10px;font:inherit;font-weight:700;color:#fff;background:#c8102e;cursor:pointer">Pick this 😈</button></div>`;
    })
    .join("");
  badDlg.innerHTML = `<h2 style="margin:0 0 4px">😈 Choose your doom</h2><p style="margin:0 0 12px">You HAVE to pick one${(G.badPicks || 1) > 1 ? " (and then another!)" : ""}. It helps the gummies forever.</p><div style="display:flex;gap:10px;flex-wrap:wrap">${cards}</div><p style="margin:12px 0 0"><small>${have ? "So far: " + have : "Nothing bad yet..."}</small></p>`;
  badDlg.showModal();
}
badDlg.addEventListener("cancel", (e) => e.preventDefault());
badDlg.addEventListener("click", (e) => {
  const b = e.target.closest("button[data-bad]");
  if (!b || !G.badDue) return;
  const i = +b.dataset.bad;
  G.coins += badPay(i);
  (G.bads = G.bads || []).push(i);
  G.badCards = null;
  modRecalc();
  badDlg.close();
  G.paused = badWasPaused;
  if (--G.badPicks > 0) {
    G.paused = badWasPaused; // one more! every modifier is a bad one now
    snd(140, 0.6, "sawtooth", 0.08, 0.5);
    return openBadPick();
  }
  G.badDue = 0;
  G.badPicks = 0;
  snd(140, 0.6, "sawtooth", 0.08, 0.5);
  if (G.auto && !G.running && !G.modDue) G.autoT = 1.2;
  autosave();
});
function badTick() {
  if (!G.badDue || badDlg.open || G.running || G.paused || G.over || NET.role === "guest" || !$("msg").hidden || document.querySelector("dialog[open]")) return;
  openBadPick();
}
// the extra gummies that bad modifiers send
function badWave(q) {
  const last = q.length ? q[q.length - 1].at : 0;
  if (G.mb.twin) for (const j of q.filter((j) => ET[j.type].boss)) for (let k = 0; k < G.mb.twin; k++) q.push({ type: j.type, at: j.at + 1.5 * (k + 1) });
  for (let k = 0; k < G.mb.thieves; k++) q.push({ type: "thief", at: (last * (k + 0.5)) / G.mb.thieves });
  for (let k = 0; k < G.mb.bandits; k++) q.push({ type: "bandit", at: (last * (k + 0.5)) / G.mb.bandits });
  return q.sort((a, b) => a.at - b.at);
}
// TWEAK ME: CASH OUT. After wave POT_AFTER a pot of bank money grows every wave. Cash out to keep it. Lose first and it's gone!
const POT_AFTER = 40;
const POT_GROW = 100; // wave 41 adds 100, wave 42 adds 200, wave 43 adds 300...
const CHECKPOINTS = { 20: 200, 30: 300, 50: 800 }; // bank money for beating these waves. This is safe, you keep it even if you lose.
function potWave() {
  const pay = modePay();
  if (!pay || G.pc || NET.role === "guest") return;
  G.safe = G.safe || {};
  if (CHECKPOINTS[G.wave] && !G.safe[G.wave]) {
    G.safe[G.wave] = 1;
    const n = Math.round(CHECKPOINTS[G.wave] * pay * ascMul());
    ST.bank = (ST.bank || 0) + n;
    saveStats();
    G.fx.push({ k: "txt", x: W / 2, y: H / 2 + 50, s: "🏁 Checkpoint! +$" + n + " in your bank, safe forever", life: 3, max: 3 });
  }
  if (G.wave > POT_AFTER && !G.cashed) {
    G.pot = (G.pot || 0) + Math.round(POT_GROW * (G.wave - POT_AFTER) * pay);
    G.fx.push({ k: "txt", x: W / 2, y: H / 2 + 80, s: "💸 The pot grew to $" + G.pot, life: 2, max: 2 });
  }
}
let cashArm = 0; // it takes two taps, so you can't cash out by accident
function potTick() {
  const b = $("cashout"),
    show = !!G.pot && !G.cashed && !G.over;
  b.hidden = !show;
  if (!show) return;
  b.disabled = G.running || G.paused;
  const text = G.running ? "💸 Pot: $" + G.pot + " (survive the wave!)" : performance.now() < cashArm ? "Sure? The pot stops growing. Tap again!" : "💸 CASH OUT $" + G.pot;
  if (b.textContent !== text) b.textContent = text;
}
$("cashout").addEventListener("click", () => {
  if (!G.pot || G.cashed || G.running || G.over || G.paused) return;
  if (performance.now() > cashArm) {
    cashArm = performance.now() + 3000;
    return;
  }
  cashArm = 0;
  G.cashed = true;
  ST.bank = (ST.bank || 0) + G.pot * ascMul();
  saveStats();
  G.fx.push({ k: "big", s: "💰 CASHED OUT $" + G.pot, life: 2.5, max: 2.5 });
  snd(880, 0.6, "triangle", 0.09, 2);
  G.pot = 0;
  autosave();
});
// TWEAK ME: the UPGRADE MENU. Bought with cookie bank money, kept forever.
const UP_COSTS = [300, 600, 1000, 1600, 2500, 4000, 6000, 9000, 13000, 18000]; // price of levels 1 to 10
const UP_SECRET = 50000; // price of the secret level
const UPGRADES = {
  dmg: { icon: "⚔️", name: "Damage", each: "Gadgets hit 10% harder per level", secret: "🔥❄️ Frostburn", secretDesc: "EVERY hit sets the gummy on fire AND chills it. Burning, chilled gummies take 30% extra damage from everything, and keep setting off STEAM!" },
  speed: { icon: "⚡", name: "Speed", each: "Gadgets shoot 6% faster per level", secret: "⏰ Time Lord", secretDesc: "Every 12 seconds TIME STOPS: every gummy freezes for 2.5 seconds while your gadgets keep firing. Plus gadgets shoot 40% faster" },
  coins: { icon: "💰", name: "Money", each: "Earn 10% more coins per level", secret: "🖨️ Money Printer", secretDesc: "A printer in the corner prints coins EVERY SECOND during a wave. Gets better every wave. Plus 50% more coins" },
  luck: { icon: "🍀", name: "Luck", each: "Per level: +2% crits, +0.5% chance a gummy bursts into coins, and better modifier cards", secret: "😇 The Chosen One", secretDesc: "Every modifier shop has a GUARANTEED Legendary, and your crits hit 10 times harder instead of 5" },
  range: { icon: "🎯", name: "Range", each: "Gadgets reach 5% further per level", secret: "🦅 Eagle Eye", secretDesc: "Every gadget can see the WHOLE MAP" },
};
const upLvl = (k) => Math.min(10, (ST.up && ST.up[k]) || 0);
const upSecret = (k) => ((ST.up && ST.up[k]) || 0) > 10;
function applyUps(mb) {
  mb.dmg *= 1 + 0.1 * upLvl("dmg");
  mb.speed *= (1 + 0.06 * upLvl("speed")) * (upSecret("speed") ? 1.4 : 1);
  mb.coins *= 1 + 0.1 * upLvl("coins") + (upSecret("coins") ? 0.5 : 0);
  mb.critMul = upSecret("luck") ? 10 : 5;
  if (ST.asc) mb.dmg *= 1 + 0.5 * ST.asc; // ascended: +50% damage
  if (fg("ironfists")) mb.dmg *= 1.6;
  if (fg("copperwire")) mb.speed *= 1.6;
  if (fg("coalfire")) mb.dmg *= 1.2;
  if (fg("bronzeage")) mb.speed *= 1.2;
  if (fg("saltshaker")) mb.coins *= 1.2;
  if (fg("leadboots")) mb.walk *= 0.9;
  if (fg("flintsparks")) mb.crit = Math.min(0.9, (mb.crit || 0) + 0.1);
  if (fg("gravity")) mb.walk *= 0.8;
  if (fg("star")) {
    mb.dmg *= 6;
    mb.speed *= 3;
    mb.coins *= 3;
  }
  // the crystal you have equipped (only one at a time)
  const eq = ST.equip;
  if (eq === "quartz") mb.speed *= 1.4;
  if (eq === "obsidian") mb.dmg *= 1.6;
  if (eq === "topaz") mb.coins *= 2;
  if (eq === "opal") {
    mb.dmg *= 1.25;
    mb.speed *= 1.25;
    mb.coins *= 1.25;
  }
  if (eq === "amethyst") {
    mb.crit = Math.min(0.9, (mb.crit || 0) + 0.3);
    mb.critMul = Math.max(mb.critMul, 12);
  }
  mb.range *= (1 + 0.05 * upLvl("range")) * (upSecret("range") ? 10 : 1);
  mb.crit = Math.min(0.9, (mb.crit || 0) + 0.02 * upLvl("luck"));
  mb.drop = 0.005 * upLvl("luck");
}
const upDlg = document.createElement("dialog");
upDlg.id = "upshop";
upDlg.style.cssText = "border:4px solid #2b211b;border-radius:20px;background:#fff8ea;color:#2b211b;padding:16px;width:min(560px,94vw);max-height:92vh;text-align:center";
document.body.appendChild(upDlg);
let upArm = null;
function drawUps() {
  const bank = Math.floor(ST.bank || 0),
    btn = "border:3px solid #2b211b;border-radius:12px;padding:8px 10px;font:inherit;font-weight:700;color:#2b211b;background:#ffd740;cursor:pointer;min-width:112px";
  const rows = Object.entries(UPGRADES)
    .map(([k, u]) => {
      const l = upLvl(k),
        done = upSecret(k),
        cost = l < 10 ? UP_COSTS[l] : UP_SECRET,
        can = !done && bank >= cost,
        label = done ? "MAXED 👑" : upArm === k ? "Sure? $" + cost : (l < 10 ? "$" : "🤫 $") + cost,
        text = l < 10 ? u.each : done ? u.secret + ": " + u.secretDesc : "❓ SECRET UPGRADE UNLOCKED. Buy it to find out what it is...";
      return `<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${done ? "#e3a300" : "#2b211b"};border-radius:14px;padding:8px;margin-top:8px;background:${done ? "#fff3b0" : "#fff"}"><span style="font-size:1.8em">${u.icon}</span><span style="flex:1"><b>${u.name}</b> <small>level ${l}/10</small><br><span style="letter-spacing:2px;color:#2e9e5b">${"■".repeat(l)}<span style="color:#cfc6b8">${"■".repeat(10 - l)}</span></span><br><small>${text}</small></span><button data-up="${k}" style="${btn};opacity:${can ? 1 : 0.5}" ${can ? "" : "disabled"}>${label}</button></div>`;
    })
    .join("");
  upDlg.innerHTML = `<h2 style="margin:0 0 4px">💪 Upgrades</h2><p style="margin:0">🏦 <b>$${bank}</b> in your cookie bank. Upgrades last forever, in every game.</p>${rows}<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${ST.turbo ? "#e3a300" : "#2b211b"};border-radius:14px;padding:8px;margin-top:8px;background:${ST.turbo ? "#fff3b0" : "#fff"}"><span style="font-size:1.8em">⏩</span><span style="flex:1"><b>${TURBO}x speed</b><br><small>Adds ${TURBO}x to the speed button</small></span><button data-turbo style="${btn};opacity:${!ST.turbo && bank >= TURBO_COST ? 1 : 0.5}" ${!ST.turbo && bank >= TURBO_COST ? "" : "disabled"}>${ST.turbo ? "UNLOCKED 👑" : upArm === "turbo" ? "Sure? $" + TURBO_COST : "🔒 $" + TURBO_COST}</button></div>${ascendBox(btn)}<button data-close style="${btn};background:#5fe36a;margin-top:12px">Done</button>`;
}
function ascendBox(btn) {
  const ok = canAscend(),
    all = maxedUps() === Object.keys(UPGRADES).length && treeNodes() === treeTotal;
  return `<div style="text-align:left;border:3px solid #ff7a1f;border-radius:14px;padding:8px;margin-top:12px;background:#fff1e0"><b>🔥 ASCEND${ST.asc ? " AGAIN (you have ascended " + ST.asc + " time" + (ST.asc > 1 ? "s" : "") + ")" : ""}</b> <small>Reset your upgrades and skill tree to zero. In return: <b>+50% damage</b> and <b>+1x bank money</b> forever ${ST.asc ? "on top of what you have" : ", the 🔥 Forge opens, and the game gets MENACING. Win games to find materials"}!<br>Needs: all 5 upgrades with their secret (${maxedUps()}/${Object.keys(UPGRADES).length}), the whole skill tree (${treeNodes()}/${treeTotal}) and $${ascendCost()}.</small><br><button data-ascend style="${btn};background:#ff7a1f;margin-top:6px;opacity:${ok ? 1 : 0.5}" ${ok ? "" : "disabled"}>${upArm === "ascend" ? "Sure? Everything resets!" : "🔥 Ascend $" + ascendCost()}</button></div>`;
}
upDlg.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.close !== undefined) return upDlg.close();
  if (b.dataset.ascend !== undefined) {
    if (!canAscend()) return;
    if (upArm !== "ascend") {
      upArm = "ascend"; // it resets everything, so it takes two taps
      return drawUps();
    }
    upArm = null;
    ST.bank -= ascendCost();
    ST.asc = (ST.asc || 0) + 1;
    ST.up = {};
    ST.skills = {};
    saveStats();
    rebuildPerks();
    modRecalc();
    forgeUi();
    $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
    snd(880, 1, "triangle", 0.1, 3);
    upDlg.close();
    drawForge();
    forgeDlg.showModal();
  forgeDlg.scrollTop = 0;
    return;
  }
  if (b.dataset.turbo !== undefined) {
    if (ST.turbo || (ST.bank || 0) < TURBO_COST) return;
    if (upArm !== "turbo") {
      upArm = "turbo"; // pricey, so it takes two taps
      return drawUps();
    }
    upArm = null;
    ST.bank -= TURBO_COST;
    ST.turbo = 1;
    saveStats();
    $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
    snd(880, 0.8, "triangle", 0.08, 2);
    return drawUps();
  }
  const k = b.dataset.up,
    l = (ST.up && ST.up[k]) || 0,
    cost = l < 10 ? UP_COSTS[l] : UP_SECRET;
  if (!UPGRADES[k] || l > 10 || (ST.bank || 0) < cost) return;
  if (l === 10 && upArm !== k) {
    upArm = k; // the secret is pricey, so it takes two taps
    return drawUps();
  }
  upArm = null;
  ST.bank -= cost;
  (ST.up = ST.up || {})[k] = l + 1;
  saveStats();
  modRecalc();
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
  snd(l === 10 ? 880 : 660, l === 10 ? 0.8 : 0.2, "triangle", 0.08, 2);
  drawUps();
});
$("hups").addEventListener("click", () => {
  upArm = null;
  drawUps();
  upDlg.showModal();
});
// TWEAK ME: SUPERPOWERS from the skill tree. wait = seconds before you can use it again.
const POWERS = {
  punch: { icon: "👊", name: "Mega Punch", wait: 30, use: (live) => {
    const e = live.sort((p, q) => q.d - p.d)[0];
    G.fx.push({ k: "flash", x: e.x, y: e.y, r: 120, c: "#ff4f6d", life: 0.5, max: 0.5 });
    hit(e, ET[e.type].boss ? e.max * 0.2 : e.max * 1000);
  } },
  meteor: { icon: "☄️", name: "Meteor Call", wait: 45, use: (live) => {
    for (const e of live) {
      G.fx.push({ k: "ray", x1: e.x - 120, y1: e.y - 260, x2: e.x, y2: e.y, width: 10, color: "#ff7a1f", life: 0.5, max: 0.5 });
      hit(e, e.max * (ET[e.type].boss ? 0.1 : 0.35));
    }
  } },
  freeze: { icon: "⏱️", name: "Time Freeze", wait: 60, use: (live) => {
    for (const e of live) e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? 2 : 4);
    G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "190,230,255", life: 1, max: 1 });
  } },
  tornado: { icon: "🌪️", name: "Tornado", wait: 90, use: (live) => {
    for (const e of live) {
      e.d = Math.max(0, e.d - (ET[e.type].boss ? 250 : 700));
      [e.x, e.y] = posAt(e.d);
    }
  } },
};
function usePower(k) {
  if (!perk(k) || NET.role === "guest" || !G.running || G.paused || G.over || (G.pcd[k] || 0) > 0) return;
  const live = G.en.filter((e) => !e.dead);
  if (!live.length) return;
  G.pcd[k] = POWERS[k].wait;
  G.fx.push({ k: "big", s: POWERS[k].icon + " " + POWERS[k].name.toUpperCase() + "!", life: 1.1, max: 1.1 });
  G.shake = Math.max(G.shake, 0.5);
  snd(150, 0.6, "sawtooth", 0.1, 2);
  POWERS[k].use(live);
}
$("powers").addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (b) usePower(b.dataset.p);
});
let powerKey = "";
function powersUi() {
  const box = $("powers"),
    have = NET.role === "guest" ? [] : Object.keys(POWERS).filter((k) => perk(k));
  box.hidden = !have.length;
  if (have.join() !== powerKey) {
    powerKey = have.join();
    box.innerHTML = have.map((k) => `<button type="button" data-p="${k}" title="${POWERS[k].name}" style="flex: 1; min-width: 0; padding: 8px 2px; font-weight: 700"></button>`).join("");
  }
  for (const b of box.children) {
    const k = b.dataset.p,
      left = Math.ceil(G.pcd[k] || 0),
      text = POWERS[k].icon + (left > 0 ? " " + left + "s" : "");
    if (b.textContent !== text) b.textContent = text;
    b.disabled = left > 0 || !G.running || G.paused || G.over;
  }
}
// TWEAK ME: PETS from the skill tree. every = seconds between each time they help.
const PETS = {
  dog: { icon: "🐶", every: 6, act: (live) => {
    const e = live.sort((p, q) => q.d - p.d)[0];
    if (!e) return null;
    if (!power(e, "noslow")) {
      e.d = Math.max(0, e.d - (ET[e.type].boss ? 50 : 160));
      [e.x, e.y] = posAt(e.d);
    }
    return { e, say: "WOOF!" };
  } },
  cat: { icon: "🐱", every: 8, act: () => {
    const n = Math.round((40 + G.wave * 5) * moneyMult());
    payAll(n);
    return { say: "+$" + n };
  } },
  duck: { icon: "🦆", every: 5, act: (live) => {
    const e = live.sort((p, q) => q.hp - p.hp)[0];
    if (!e) return null;
    G.fx.push({ k: "ring", x: e.x, y: e.y, r: 90, c: "255,230,120", life: 0.4, max: 0.4 });
    hit(e, e.max * (ET[e.type].boss ? 0.04 : 0.15));
    return { e, say: "QUACK! 🥚" };
  } },
  babydragon: { icon: "🐉", every: 10, act: (live) => {
    const front = live.sort((p, q) => q.d - p.d).slice(0, 5);
    if (!front.length) return null;
    for (const e of front) {
      ignite(e, 10 * G.hpMul, 3);
      hit(e, e.max * (ET[e.type].boss ? 0.03 : 0.1));
    }
    return { e: front[0], say: "🔥" };
  } },
};
function petPos(i) {
  return posAt(PLEN * (0.5 + 0.42 * Math.sin(G.t * 0.25 + i * 1.7)));
}
function skillTick(dt) {
  for (const k in G.pcd) if (G.pcd[k] > 0) G.pcd[k] -= dt;
  if (!G.running || NET.role === "guest") return;
  if (upSecret("speed") && (G.tlcd = (G.tlcd ?? 6) - dt) <= 0 && G.en.some((e) => !e.dead)) {
    G.tlcd = 12;
    G.fx.push({ k: "big", s: "⏰ TIME STOP!", life: 1.2, max: 1.2 });
    G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "190,230,255", life: 1, max: 1 });
    for (const e of G.en) if (!e.dead) e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? 1.2 : 2.5);
    snd(300, 0.8, "sine", 0.1, 0.3);
  }
  if (fg("anvil") && (G.anvcd = (G.anvcd ?? 10) - dt) <= 0 && G.en.some((e) => !e.dead)) {
    G.anvcd = 20;
    G.fx.push({ k: "big", s: "⏳ TIME ANVIL!", life: 1.2, max: 1.2 });
    G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "190,230,255", life: 1, max: 1 });
    for (const e of G.en) if (!e.dead) e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? 1 : 3);
    snd(300, 0.8, "sine", 0.1, 0.3);
  }
  if (ST.equip === "moonstone" && (G.moocd = (G.moocd ?? 8) - dt) <= 0 && G.en.some((e) => !e.dead)) {
    G.moocd = 20;
    G.fx.push({ k: "big", s: "🌙 MOONLIGHT!", life: 1.2, max: 1.2 });
    G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "200,200,255", life: 1, max: 1 });
    for (const e of G.en) if (!e.dead && !power(e, "noslow")) { e.slowT = 5; e.slowF = 0.25; }
    snd(500, 0.8, "sine", 0.08, 0.5);
  }
  if (ST.equip === "sunstone" && (G.suncd = (G.suncd ?? 6) - dt) <= 0 && G.en.some((e) => !e.dead)) {
    G.suncd = 15;
    G.fx.push({ k: "big", s: "🌞 SOLAR FLARE!", life: 1.2, max: 1.2 });
    G.fx.push({ k: "ring", x: W / 2, y: H / 2, r: 900, c: "255,200,60", life: 1, max: 1 });
    for (const e of [...G.en]) if (!e.dead) hit(e, e.max * (ET[e.type].boss ? 0.04 : 0.15));
    G.shake = Math.max(G.shake, 0.4);
    snd(120, 0.8, "sawtooth", 0.1, 0.4);
  }
  if (fg("void") && (G.vhcd = (G.vhcd ?? 6) - dt) <= 0 && G.en.some((e) => !e.dead)) {
    G.vhcd = 10;
    G.fx.push({ k: "big", s: "🌌 EVENT HORIZON!", life: 1.2, max: 1.2 });
    for (const e of G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d).slice(0, 10)) {
      G.fx.push({ k: "flash", x: e.x, y: e.y, r: 70, c: "#6a2bd6", life: 0.5, max: 0.5 });
      hit(e, ET[e.type].boss ? e.max * 0.1 : e.max * 1000);
    }
    snd(70, 0.8, "sine", 0.12, 3);
  }
  if (upSecret("coins") && (G.printT = (G.printT || 0) + dt) >= 1) {
    G.printT = 0;
    const n = Math.round((5 + G.wave * 3) * moneyMult());
    payAll(n);
    G.fx.push({ k: "txt", x: 60, y: H - 30, s: "🖨️ +$" + n, life: 0.7, max: 0.7 });
  }
  Object.keys(PETS).forEach((k, i) => {
    if (!perk(k) || (G.petcd[k] = (G.petcd[k] ?? PETS[k].every * 0.5) - dt) > 0) return;
    const live = G.en.filter((e) => !e.dead);
    if (!live.length) return;
    G.petcd[k] = PETS[k].every;
    const res = PETS[k].act(live);
    if (!res) return;
    const [x, y] = petPos(i);
    if (res.e) G.fx.push({ k: "zap", c: "#ffffff", x1: x, y1: y - 30, x2: res.e.x, y2: res.e.y, life: 0.3, max: 0.3 });
    G.fx.push({ k: "txt", x, y: y - 58, s: res.say, life: 1, max: 1 });
  });
}
function drawPets() {
  if (G.over || (!G.running && !G.wave && !G.tw.length)) return;
  Object.keys(PETS).forEach((k, i) => {
    if (!perk(k)) return;
    const [x, y] = petPos(i),
      hop = Math.abs(Math.sin(G.t * 6 + i)) * 10;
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
// TWEAK ME: the speeds on the speed button. The last one has to be unlocked with cookie bank money.
const SPEEDS = [1, 2, 3, 10, 20];
const TURBO = 100,
  TURBO_COST = 100000;
function nextSpeed() {
  const list = ST.turbo ? [...SPEEDS, TURBO] : SPEEDS;
  return list[(list.indexOf(G.speed) + 1) % list.length];
}
const maxedUps = () => Object.keys(UPGRADES).filter((k) => upSecret(k)).length;
const treeNodes = () => SKILL_PATHS.reduce((n, p) => n + p.nodes.filter((_, i) => ST.skills[p.id + i]).length, 0);
const treeTotal = SKILL_PATHS.reduce((n, p) => n + p.nodes.length, 0);
const ascendCost = () => ASCEND_COST * ((ST.asc || 0) + 1); // every time you ascend it costs more
const canAscend = () => maxedUps() === Object.keys(UPGRADES).length && treeNodes() === treeTotal && (ST.bank || 0) >= ascendCost();
const forgeDlg = document.createElement("dialog");
forgeDlg.id = "forge";
forgeDlg.style.cssText = "border:4px solid #5a1d05;border-radius:20px;background:#1d1210;color:#fff;padding:16px;width:min(640px,94vw);max-height:92vh;overflow:auto;text-align:center";
document.body.appendChild(forgeDlg);
function drawForge() {
  const bank = Math.floor(ST.bank || 0),
    btn = "border:3px solid #2b211b;border-radius:12px;padding:8px 10px;font:inherit;font-weight:700;color:#2b211b;background:#ff9d3d;cursor:pointer;min-width:120px";
  const mats = MATS.map((m) => `<span style="display:inline-block;margin:3px;padding:4px 8px;border-radius:10px;background:#3a2a24;opacity:${ST.mats[m.id] ? 1 : 0.45}">${m.icon} ${m.name} <b>${ST.mats[m.id] || 0}</b></span>`).join("");
  const crystals = CRYSTALS.map((c) => {
    const m = MATS.find((x) => x.id === c.id),
      have = !!ST.crystals[c.id],
      on = ST.equip === c.id,
      can = !have && bank >= c.cost && (ST.mats[c.id] || 0) >= CRYSTAL_GEMS;
    const label = on ? "EQUIPPED ✔" : have ? "Equip" : "Craft<br>$" + c.cost + "<br>" + m.icon + CRYSTAL_GEMS;
    return `<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${on ? "#5fe36a" : have ? "#ffd23f" : "#6b4a3a"};border-radius:14px;padding:8px;margin-top:8px;background:${on ? "#173a1f" : have ? "#4a3a12" : "#2a1b17"}"><span style="font-size:1.8em">${m.icon}</span><span style="flex:1"><b>${c.name}</b><br><small>${c.desc}</small></span><button ${have ? "data-equip" : "data-craft"}="${c.id}" style="${btn};opacity:${can || (have && !on) ? 1 : 0.5}" ${can || (have && !on) ? "" : "disabled"}>${label}</button></div>`;
  }).join("");
  const rows = FORGE.map((f) => {
    const have = fg(f.id),
      can = !have && bank >= f.cost && hasMats(f.mats);
    return `<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${have ? "#ffd23f" : "#6b4a3a"};border-radius:14px;padding:8px;margin-top:8px;background:${have ? "#4a3a12" : "#2a1b17"}"><span style="font-size:1.8em">${f.icon}</span><span style="flex:1"><b>${f.name}</b><br><small>${f.desc}</small></span><button data-forge="${f.id}" style="${btn};opacity:${can || have ? 1 : 0.5}" ${can ? "" : "disabled"}>${have ? "FORGED ✔" : "$" + f.cost + "<br>" + matStr(f.mats)}</button></div>`;
  }).join("");
  const eq = CRYSTALS.find((c) => c.id === ST.equip);
  forgeDlg.innerHTML = `<h2 style="margin:0 0 4px">🔥 The Forge</h2><p style="margin:0">🏦 <b>$${bank}</b> in your cookie bank · ascended ${ST.asc} time${ST.asc > 1 ? "s" : ""}: +${50 * ST.asc}% damage and ${ascMul()}x bank money</p><p style="margin:8px 0">${mats}</p><p style="margin:0 0 4px"><small>Win games to find materials. 🔒 The <b>Iron Immobilizer</b> tower is in the gadget shop: ${matsFor("immobilizer") ? "$5000 + " + matStr(TT.immobilizer.mats) + " the first time, then just $5000" : "unlocked forever ✔ $5000 each"}.</small></p><h3 style="margin:12px 0 0">💎 Crystals <small>(${CRYSTAL_GEMS} gems each, equip only one: ${eq ? eq.name : "none yet"})</small></h3>${crystals}<h3 style="margin:14px 0 0">🔨 Forge</h3>${rows}<button data-close style="${btn};background:#5fe36a;margin-top:12px">Done</button>`;
}
forgeDlg.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.close !== undefined) return forgeDlg.close();
  const keep = forgeDlg.scrollTop;
  if (b.dataset.craft !== undefined) {
    const c = CRYSTALS.find((x) => x.id === b.dataset.craft);
    if (!c || ST.crystals[c.id] || (ST.bank || 0) < c.cost || (ST.mats[c.id] || 0) < CRYSTAL_GEMS) return;
    ST.bank -= c.cost;
    ST.mats[c.id] -= CRYSTAL_GEMS;
    ST.crystals[c.id] = 1;
    if (!ST.equip) ST.equip = c.id;
    snd(990, 0.5, "triangle", 0.09, 2);
  } else if (b.dataset.equip !== undefined) {
    if (!ST.crystals[b.dataset.equip]) return;
    ST.equip = b.dataset.equip;
    snd(660, 0.2, "triangle", 0.07, 1.5);
  } else {
    const f = FORGE.find((x) => x.id === b.dataset.forge);
    if (!f || fg(f.id) || (ST.bank || 0) < f.cost || !hasMats(f.mats)) return;
    ST.bank -= f.cost;
    for (const [k, n] of Object.entries(f.mats)) ST.mats[k] -= n;
    ST.forge[f.id] = 1;
    snd(220, 0.6, "sawtooth", 0.1, 3);
  }
  saveStats();
  rebuildPerks();
  reset(); // so the new power is in place right away
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
  drawForge();
  forgeDlg.scrollTop = keep;
});
$("hforge").addEventListener("click", () => {
  drawForge();
  forgeDlg.showModal();
  forgeDlg.scrollTop = 0;
});
// once you have ascended the Forge opens up, and the Upgrades menu and Skill tree stay so you can climb again
// 🔥 The ascended main menu (only that one has fire): huge blue and purple fire climbing both walls.
// TWEAK ME: how big and how thick the fire is
const FIRE_WIDTH = 0.16; // how much of the screen each wall of fire covers (0.2 = a fifth)
const FIRE_AMOUNT = 420; // how many flame puffs a second, on each wall
const fireCv = document.createElement("canvas");
fireCv.id = "menufire";
$("msg").insertBefore(fireCv, $("msg").firstChild);
const fireCx = fireCv.getContext("2d");
// soft glowing sprites, from white-hot blue in the middle to dark purple at the tips
const makeSprites = (cols) =>
  cols.map(([r, g, b]) => {
    const sp = document.createElement("canvas");
    sp.width = sp.height = 64;
    const c = sp.getContext("2d"),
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
let fireBits = [],
  fireLast = 0,
  fireOn = false;
function menuFire(now) {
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
function forgeUi() {
  $("hforge").hidden = !ST.asc;
  $("msg").classList.toggle("asc", !!ST.asc); // blue and purple with flames
  MODES.one.about = ST.asc ? "Just ONE cookie, and nothing can make more! (Ascended: pays less money.)" : "Just ONE cookie, and nothing can make more!";
}
forgeUi();
const SAVE_KEY = "cookie-crusade-save";
function autosave() {
  if (!G || G.running || G.over || (!G.wave && !G.tw.length) || G.pc) return;
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, mode: modeKey, map: mapKey, wave: G.wave, coins: G.coins, pc: G.pc, turn: G.turn, lives: G.lives, superOn: !!G.superOn, won: !!G.won, wonSuper: !!G.wonSuper, lost: G.lost || 0, pot: G.pot, cashed: G.cashed, safe: G.safe, usedSecond: G.usedSecond, mods: G.mods, modDue: G.modDue, modShop: G.modShop, bads: G.bads, badDue: G.badDue, badCards: G.badCards, tw: G.tw }, (k, v) => (k === "sub" ? undefined : v)),
    );
  } catch (e) {}
}
function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
}
function loadSave() {
  try {
    const sv = JSON.parse(localStorage.getItem(SAVE_KEY));
    return sv && sv.v === 1 && Array.isArray(sv.tw) && MODES[sv.mode] && sv.mode !== "coop" && MAPS[sv.map] ? sv : null;
  } catch (e) {
    return null;
  }
}
// the best star score in Super mode
function starNote() {
  if (modeKey !== "super") return "";
  try {
    const n = +localStorage.getItem("cookie-stars-super") || 0;
    return n ? "  Best: " + "⭐".repeat(n) : "";
  } catch (e) {
    return "";
  }
}
function refreshContinue() {
  forgeUi();
  const sv = loadSave();
  $("cont").hidden = !sv;
  if (sv) $("cont").textContent = "▶ Continue: wave " + sv.wave + " (" + MODES[sv.mode].name + ", " + MAPS[sv.map].name + ")";
}
// Epic sounds
let noiseBuf = null;
function noise(d = 0.4, v = 0.1, cut = 1500) {
  if (!AC || mute) return;
  try {
    if (!noiseBuf) {
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t = AC.currentTime,
      src = AC.createBufferSource(),
      filter = AC.createBiquadFilter(),
      g = AC.createGain();
    src.buffer = noiseBuf;
    filter.type = "lowpass";
    filter.frequency.value = cut;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(filter).connect(g).connect(AC.destination);
    src.start(t);
    src.stop(t + d + 0.02);
  } catch (e) {}
}
const later = (ms, fn) => setTimeout(fn, ms);
// a monster roar. big = 2 makes it HUGE
function roar(big = 1) {
  snd(120 * big ** 0.3, 1.1, "sawtooth", 0.12 * big, 0.35);
  snd(90, 1.2, "square", 0.06 * big, 0.5);
  noise(0.9, 0.1 * big, 600);
  if (big > 1) later(350, () => (snd(60, 1.2, "sawtooth", 0.2, 0.5), noise(1, 0.15, 400)));
}
// a sound for each tier 5 power
function epic(kind) {
  if (kind === "meteor") {
    noise(0.7, 0.12, 400);
    snd(900, 0.5, "sawtooth", 0.06, 0.1);
    later(250, () => snd(80, 0.6, "sine", 0.2, 0.5));
  }
  if (kind === "toastrain") for (let i = 0; i < 4; i++) later(i * 70, () => snd(1200 + i * 300, 0.18, "triangle", 0.07));
  if (kind === "blast") {
    noise(0.8, 0.2, 300);
    snd(60, 0.9, "sine", 0.25, 0.4);
    snd(110, 0.5, "sawtooth", 0.08, 0.3);
  }
  if (kind === "shatter") {
    for (let i = 0; i < 6; i++) later(i * 40, () => snd(2000 + i * 400, 0.2, "triangle", 0.05));
    noise(0.3, 0.08, 6000);
  }
  if (kind === "cook") {
    noise(0.9, 0.07, 3000);
    snd(300, 0.3, "square", 0.04, 0.6);
  }
  if (kind === "pull") {
    snd(40, 1, "sine", 0.25, 4);
    snd(200, 1, "sawtooth", 0.07, 0.2);
  }
  if (kind === "orbital") {
    snd(300, 0.5, "sawtooth", 0.07, 6);
    later(450, () => (noise(0.7, 0.2, 500), snd(55, 0.7, "sine", 0.3, 0.5)));
  }
}
// the Gummy Bandit grabs a gadget. It stops working until the bandit is popped (or the wave ends).
function stealGadget(e) {
  const free = G.tw.filter((t) => !t.stolen && !t.parts);
  if (!free.length) return;
  const t = free[Math.floor(Math.random() * free.length)];
  t.stolen = e.id;
  e.lootId = t.id;
  G.fx.push({ k: "big", s: "🎭 Bandit stole your " + TT[t.type].name + "!", life: 2, max: 2 });
  snd(200, 0.3, "sawtooth", 0.07, 0.6);
}
// TWEAK ME: how the Gummy Thief steals
const THIEF_EVERY = 1; // seconds between each grab
const THIEF_PART = 0.03; // each grab takes this much of your coins (0.03 = 3%)
const THIEF_MAX = 150; // the most one grab can take at wave 10 (it grows with the wave)
function thiefTick(e, dt) {
  if (perk("alarm") || e.stunT > 0 || e.fried || (e.grabT = (e.grabT ?? THIEF_EVERY) - dt) > 0) return;
  e.grabT = THIEF_EVERY;
  const have = Math.floor(G.coins),
    take = Math.min(have, Math.round(Math.max(10, Math.min(have * THIEF_PART, THIEF_MAX * Math.max(1, G.wave / 10)))));
  if (take <= 0) return;
  G.coins -= take;
  e.from = G.turn || 0;
  e.sack = (e.sack || 0) + take;
  G.fx.push({ k: "txt", x: e.x, y: e.y - 30, s: "-$" + take, life: 0.8, max: 0.8 });
  snd(900, 0.08, "square", 0.03, 0.6);
}
function thiefPopped(e) {
  if (!e.sack) return;
  if (G.pc) G.pc[e.from] += e.sack;
  else G.coins += e.sack;
  G.fx.push({ k: "txt", x: e.x, y: e.y - 44, s: "💰 Got it back! +$" + e.sack, life: 1.4, max: 1.4 });
  e.sack = 0;
}
// Iron Immobilizer: everything in reach is locked in place. Bosses too, except Omega.
function immobTick(t, s, dt) {
  if (t.cd > 0 || !G.running) return;
  const list = G.en.filter((e) => !e.dead && e.type !== "omega" && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r);
  if (!list.length) return;
  t.cd = s.rate;
  t.flash = 0.3;
  const hold = 3.5 + (t.path === "power" ? 1 : 0.4) * t.lvl;
  for (const e of list) {
    e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? hold * 0.9 : hold);
    G.fx.push({ k: "zap", c: "#c9ced6", x1: t.x, y1: t.y - 6, x2: e.x, y2: e.y, life: 0.3, max: 0.3 });
    hit(e, s.dmg);
  }
  G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range, c: "200,206,214", life: 0.5, max: 0.5 });
  snd(110, 0.3, "square", 0.08, 0.5);
}
function mk(type, d) {
  if (type !== "dummy") {
    ST.seen = ST.seen || {};
    if (!ST.seen[type]) {
      ST.seen[type] = 1;
      saveStats();
    }
  }
  const first = type === "boss" && G.wave <= 10;
  const T = ET[type],
    hp = type === "dummy" ? T.hp : T.hp * G.hpMul * (first ? FIRST_BOSS_HP : 1) * rushEase() * (MAPS[mapKey].hp || 1) * MODES[modeKey].hp * (G.mb ? G.mb.hp || 1 : 1) * (modeKey === "bossrush" && ST.asc && T.boss ? 2.2 : 1);
  const [x, y] = posAt(d);
  return {
    id: G.nid++,
    big: modeKey === "bossrush" && ST.asc && T.boss ? 1.4 : 0, // ascended Boss Rush: giant bosses
    type,
    hp,
    max: hp,
    d,
    x,
    y,
    slowT: 0,
    slowF: 1,
    flash: 0,
    dx: 1,
  };
}
// TWEAK ME: the Milk Flood panic button.
const MILK_WAIT = 45; // seconds of wave time before you can use it again
const MILK_PUSH = 320; // how far gummies get washed back
const MILK_BOSS_PUSH = 120; // bosses are heavy, so they move less
function milkFlood() {
  if (NET.role === "guest") return netSend({ t: "cmd", c: "milk" });
  if (G.over || G.paused || (!G.running && modeKey !== "sandbox") || G.milk > 0 || !G.en.length) return;
  const god = G.tw.find((o) => o.type === "godthunder" && o.lvl >= 2);
  if (god) return tornado(st(god));
  G.milk = modeKey === "sandbox" ? 3 : MILK_WAIT * (1 - perk("milk"));
  for (const e of G.en) {
    const heavy = ET[e.type].boss;
    e.d = Math.max(0, e.d - (heavy ? MILK_BOSS_PUSH : MILK_PUSH));
    [e.x, e.y] = posAt(e.d);
    if (!heavy) e.stunT = Math.max(e.stunT || 0, 0.6);
  }
  questTick("milks");
  G.fx.push({ k: "milk", life: 1.6, max: 1.6 });
  G.fx.push({ k: "big", s: "MILK FLOOD!", life: 1.2, max: 1.2 });
  G.shake = 0.5;
  snd(160, 0.7, "sine", 0.12, 4);
}
// a river of milk rushing backwards along the track
function drawMilk() {
  for (const f of G.fx) {
    if (f.k !== "milk") continue;
    const gone = 1 - f.life / f.max,
      front = PLEN * (1 - Math.min(1, gone * 1.7)),
      fade = Math.min(1, (f.life / f.max) * 2.2);
    cx.save();
    cx.lineCap = "round";
    cx.lineJoin = "round";
    for (const [color, width] of [["#cfe6ff", 56], ["#ffffff", 40]]) {
      cx.globalAlpha = fade * 0.85;
      cx.strokeStyle = color;
      cx.lineWidth = width;
      cx.beginPath();
      for (let d = front; d < PLEN; d += 10) cx.lineTo(...posAt(d));
      cx.lineTo(...posAt(PLEN));
      cx.stroke();
    }
    cx.globalAlpha = fade;
    for (let i = 0; i < 18; i++) {
      const [x, y] = posAt(Math.min(PLEN, front + i * 5));
      cx.fillStyle = "#ffffff";
      cx.beginPath();
      cx.arc(x + Math.sin(i * 5 + G.t * 20) * 30, y + Math.cos(i * 3 + G.t * 17) * 30, 3 + (i % 4) * 2, 0, 7);
      cx.fill();
    }
    cx.restore();
  }
}
// what is coming in the next wave
const NAMES = { dummy: "Test Gummy (1 million health)", red: "Red", orange: "Orange", green: "Green", purple: "Purple", jaw: "Jawbreaker", sour: "Sour", zoom: "Zoomer", rainbow: "Rainbow", iron: "Iron", flash: "Flash", mama: "Mama", diamond: "Diamond", bear: "Bear", phantom: "Phantom", glitch: "Glitch", titan: "Titan", hydra: "Hydra", bandit: "Gummy Bandit", thief: "Gummy Thief" };
let peeked = 0;
function drawPeek() {
  const n = G.wave + 1;
  if (n + modeKey === peeked) return; // the mode matters too: Boss Rush has different waves
  peeked = n + modeKey;
  const count = {};
  for (const q of makeWave(n)) count[q.type] = (count[q.type] || 0) + 1;
  $("peek").innerHTML =
    "<span>Wave " + n + ":</span>" +
    Object.entries(count)
      .map(([type, c]) => {
        const T = ET[type],
          name = T.boss || NAMES[type] || type,
          size = T.boss ? 32 : 26;
        return `<span title="${name}" style="display: inline-flex; align-items: center; gap: 3px"><canvas class="pk" data-t="${type}" width="40" height="40" style="width: ${size}px; height: ${size}px; border-radius: 50%; background: ${T.col}"></canvas>${T.boss ? "👑 " + name + " " : ""}x${c}</span>`;
      })
      .join("");
  // little gummy faces: draw each gummy on the board for a moment, copy it, then put the board back
  for (const c of $("peek").querySelectorAll("canvas.pk")) {
    try {
      const r = ET[c.dataset.t].r,
        half = r + 12,
        px = Math.round((half + 4) * S),
        size = Math.round(half * 2 * S),
        keep = cx.getImageData(px - size / 2, px - size / 2, size, size);
      cx.save();
      cx.setTransform(S, 0, 0, S, 0, 0);
      drawGummy({ type: c.dataset.t, x: half + 4, y: half + 4, id: 1, dx: 1, hp: 1, max: 1, flash: 0 });
      cx.restore();
      const g = c.getContext("2d");
      g.clearRect(0, 0, 40, 40);
      g.drawImage(cv, px - size / 2, px - size / 2, size, size, 0, 0, 40, 40);
      cx.putImageData(keep, px - size / 2, px - size / 2);
      c.style.background = "none";
    } catch (err) {}
  }
}
function startWave() {
  if (NET.role === "guest") return G.running || G.over ? 0 : netSend({ t: "cmd", c: "wave" });
  if (G.running || G.over || G.paused || G.modDue || G.badDue) return;
  G.wave++;
  if (modeKey !== "sandbox") ST.played[mapKey] = 1;
  G.hpMul = HARD_HP + Math.max(0, G.wave - 4) * HARD_GROWTH + Math.pow(Math.max(0, G.wave - 20), 2) * LATE_GROWTH + (isSuper() ? Math.max(0, G.wave - 30) * SUPER_GROWTH : 0);
  G.queue = badWave(makeWave(G.wave));
  G.freeLeaks = 3;
  G.spawnT = 0;
  G.running = true;
  G.fx.push({ k: "big", s: "Wave " + G.wave, life: 1.4, max: 1.4 });
  snd(330, 0.12, "square", 0.05, 1.5);
}
function endWave() {
  G.running = false;
  if (G.wave % MOD_EVERY === 0 && !(modeKey === "bad" && ST.asc)) G.modDue = G.wave;
  potWave();
  if (modeKey === "bad" && G.wave % BAD_EVERY === 0) {
    G.badDue = G.wave;
    G.badPicks = ST.asc && G.wave % MOD_EVERY === 0 ? 2 : 1; // ascended: the good shop turns into a second bad pick
  }
  if (G.mb && G.mb.cookies && modeKey !== "one") G.lives += G.mb.cookies;
  for (const t of G.tw) t.stolen = 0; // any gadget a bandit ran off with comes home
  for (const t of G.tw) {
    const s = st(t);
    if (!s.roundCoins) continue;
    const coins = Math.round(s.roundCoins * moneyMult());
    payAll(coins);
    G.lives += s.roundCookies;
    G.fx.push({ k: "txt", x: t.x, y: t.y - 30, s: "+$" + coins + (s.roundCookies ? " +" + s.roundCookies + " cookies" : ""), life: 1.5, max: 1.5 });
  }
  if (modeKey !== "one" && modeKey !== "sandbox") G.lives += perk("restock");
  const lucky = perk("luckywave") && Math.random() < 0.25;
  if (lucky) G.fx.push({ k: "big", s: "🌠 LUCKY WAVE! 5x bonus", life: 1.5, max: 1.5 });
  const bonus = (40 + G.wave * 6) * (lucky ? 5 : 1);
  if (perk("interest")) {
    const n = Math.min(1000, Math.round(G.coins * 0.03));
    if (n > 0) {
      payAll(n);
      G.fx.push({ k: "txt", x: W / 2, y: H / 2 + 110, s: "📈 Interest +$" + n, life: 2, max: 2 });
    }
  }
  payAll(Math.round(bonus * moneyMult()));
  if (perk("waveCoins")) payAll(perk("waveCoins"));
  G.fx.push({
    k: "big",
    s: "+" + Math.round(bonus * moneyMult()) + " bonus",
    life: 1.2,
    max: 1.2,
  });
  if ((!G.pc || modeKey === "coop") && lbSave(modeKey, mapKey, G.wave))
    G.fx.push({ k: "big", s: "🏆 New best: wave " + G.wave, life: 1.6, max: 1.6 });
  if (G.wave > best && modeKey !== "sandbox") {
    best = G.wave;
    try {
      localStorage.setItem("pantry-best", best);
    } catch (e) {}
  }
  questTick("waves");
  questMax("reach", G.wave);
  saveStats();
  checkUnlocks();
  if (G.wave === 50 && isSuper() && !G.wonSuper) {
    G.wonSuper = true;
    for (let i = 0; i < 150; i++) {
      const an = Math.random() * 6.283,
        v = 100 + Math.random() * 500;
      G.fx.push({ k: "drop", star: i % 2 === 0, x: W / 2, y: H / 2, vx: Math.cos(an) * v, vy: Math.sin(an) * v, c: ["#ffd740", "#ff5fd0", "#4dc3ff", "#5fe36a", "#ffffff"][i % 5], r: 4 + Math.random() * 5, life: 2, max: 2 });
    }
    snd(523, 0.6, "triangle", 0.1, 2);
    later(300, () => snd(784, 0.8, "triangle", 0.1, 2));
    const lost = Math.round(G.lost || 0),
    stars = lost === 0 ? 3 : lost <= 20 ? 2 : 1;
  try {
    if (stars > (+localStorage.getItem("cookie-stars-super") || 0)) localStorage.setItem("cookie-stars-super", stars);
  } catch (e) {}
  checkUnlocks();
  const prize = payWin("super");
  show("🏆 SUPER VICTORY!", "You beat the OMEGA boss! " + "⭐".repeat(stars) + " You lost " + lost + " cookies" + (stars === 3 ? ": PERFECT!" : ".") + bankNote(prize) + grantMat() + " Want to keep going?", "Keep going");
    return;
  }
  if (G.wave === winWave() && !G.won) {
    G.won = true;
    const prize = payWin("clear");
    show(
      "Wave " + winWave() + " cleared",
      "The cookie jar is safe." + bankNote(prize) + grantMat() + " Waves keep getting nastier from here. Keep going?",
      "Keep going",
    );
    return;
  }
  if (G.auto) G.autoT = 1.2;
}
const INTRO = $("mp").innerHTML;
// The main menu: pick a map, then start cooking.
function mainMenu() {
  show("🍪 Cookie Crusade", "Stop the gummies before they eat every cookie!", "Let's cook");
  $("msg").classList.add("main");
  $("brand").hidden = true;
  $("mb").hidden = true;
  $("msg").classList.add("home");
  $("home").hidden = false;
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank || 0);
  refreshContinue();
}
// Step two: pick a map and a mode.
function pickMenu() {
  show("Gummies incoming", "", "Let's cook");
  $("pickback").hidden = false;
  $("mp").innerHTML = INTRO;
  $("msg").classList.add("main");
  $("brand").hidden = $("maps").hidden = false;
  $("modes").hidden = $("modeabout").hidden = false;
  mapPage = pageOfMap(mapKey);
  drawMapButtons();
  drawModeButtons();
  refreshContinue();
}
// The map slider: one page for each difficulty.
const MAP_PAGES = [["Easy", "😊 Easy"], ["Normal", "🍪 Normal"], ["Hard", "🔥 Hard"], ["Insane", "💀 Insane"], ["Special", "✨ Special"]];
const mapDiff = (m) => (m.level || "Normal").split(":")[0];
const pageOfMap = (key) => Math.max(0, MAP_PAGES.findIndex(([d]) => d === mapDiff(MAPS[key])));
let mapPage = 0;
function drawMapButtons() {
  const box = $("maps"),
    chosen = mapKey;
  box.innerHTML = "";
  const pager = document.createElement("div");
  pager.className = "pager";
  const go = (n) => {
    mapPage = (mapPage + n + MAP_PAGES.length) % MAP_PAGES.length;
    drawMapButtons();
  };
  const count = Object.values(MAPS).filter((m) => mapDiff(m) === MAP_PAGES[mapPage][0]).length;
  pager.innerHTML = '<button type="button" data-pg="-1" aria-label="Previous page">◀</button><b>' + MAP_PAGES[mapPage][1] + " · " + count + ' maps</b><button type="button" data-pg="1" aria-label="Next page">▶</button><div class="dots">' + MAP_PAGES.map((p, i) => '<button type="button" class="dot" data-dot="' + i + '" aria-label="' + p[1] + '"' + (i === mapPage ? ' aria-current="true"' : "") + "></button>").join("") + "</div>";
  pager.addEventListener("click", (e) => {
    const t = e.target.closest("button");
    if (!t) return;
    if (t.dataset.pg) go(Number(t.dataset.pg));
    else if (t.dataset.dot) {
      mapPage = Number(t.dataset.dot);
      drawMapButtons();
    }
  });
  let sx = null;
  box.ontouchstart = (e) => (sx = e.touches[0].clientX);
  box.ontouchend = (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
  };
  box.appendChild(pager);
  for (const [key, m] of Object.entries(MAPS)) {
    if (mapDiff(m) !== MAP_PAGES[mapPage][0]) continue;
    const open = mapOpen(key),
      fresh = open && m.unlock && !ST.played[key],
      b = document.createElement("button");
    b.type = "button";
    b.dataset.map = key;
    b.setAttribute("aria-pressed", String(key === chosen));
    b.innerHTML = `<canvas width="320" height="200"></canvas><b>${m.name}${fresh ? " 🆕" : ""}</b><small>${open ? m.level + (obstacleCount(key) ? " · " + obstacleCount(key) + " giant things" : "") : "🔒 " + m.unlock.text}</small>`;
    loadMap(key);
    const preview = b.querySelector("canvas").getContext("2d");
    preview.drawImage(bg, 0, 0, 320, 200);
    if (!open) {
      preview.fillStyle = "rgba(15,10,30,.72)";
      preview.fillRect(0, 0, 320, 200);
      preview.font = "72px sans-serif";
      preview.textAlign = "center";
      preview.fillText("🔒", 160, 118);
    }
    b.addEventListener("click", () => {
      if (!open) {
        $("modeabout").textContent = "🔒 " + m.name + " is locked: " + m.unlock.text + "!";
        return;
      }
      loadMap(key);
      reset();
      G.paused = true;
      lastKey = "";
      for (const o of box.children) o.setAttribute("aria-pressed", String(o === b));
    });
    box.appendChild(b);
  }
  loadMap(chosen);
}
// The leaderboard in the main menu: the best maps for the chosen mode, highest round first.
function drawLeaderboard() {
  const box = $("lb");
  if (modeKey === "sandbox") {
    box.hidden = true;
    return;
  }
  const rows = Object.keys(MAPS)
    .map((k) => [k, lbGet(modeKey, k)])
    .filter((r) => r[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  box.hidden = false;
  box.innerHTML =
    "<b>🏆 Highest rounds: " + MODES[modeKey].name + "</b>" +
    (rows.length
      ? rows.map((r, i) => "<span>" + ["🥇", "🥈", "🥉", "4.", "5."][i] + " " + MAPS[r[0]].name + " <i>wave " + r[1] + "</i></span>").join("")
      : "<span>No scores yet. Beat a wave to get on the board!</span>");
}
function drawModeButtons() {
  const box = $("modes");
  drawLeaderboard();
  box.innerHTML = "";
  if (!modeShown(modeKey)) {
    modeKey = "hard";
    reset();
    G.paused = true;
    lastKey = "";
  }
  $("modeabout").textContent = MODES[modeKey].about + starNote();
  for (const [key, m] of Object.entries(MODES)) {
    if (!modeShown(key)) continue;
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.mode = key;
    b.textContent = m.name;
    b.setAttribute("aria-pressed", String(key === modeKey));
    b.addEventListener("click", () => {
      modeKey = key;
      reset();
      G.paused = true;
      lastKey = "";
      drawModeButtons();
    });
    box.appendChild(b);
  }
}
// ---------- ONLINE CO-OP. Two browsers talk straight to each other (WebRTC).
// The host runs the whole game. The guest sends what they want to do and sees the host's game.
// To meet, they swap a few lines of text through the free ntfy.sh message board, under the secret code.
const NETFX = new Set(["big", "txt", "milk", "ring", "splat", "flash", "zap"]);
const NET = { role: null, ch: null, pc: null, es: null, acc: 0, last: 0 };
const me = () => (NET.role === "guest" ? 1 : 0);
const NTFY = "https://ntfy.sh/";
const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }] };
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to mix up
const makeCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
const topic = (code, end) => NTFY + "cookiecrusade-" + code.toLowerCase() + "-" + end;
const netSend = (m) => {
  if (NET.ch && NET.ch.readyState === "open" && NET.ch.bufferedAmount < 400000) NET.ch.send(JSON.stringify(m));
};
const netStatus = (txt) => ($("netmsg").textContent = txt);
function netClose() {
  try { NET.ch && NET.ch.close(); } catch (e) {}
  try { NET.pc && NET.pc.close(); } catch (e) {}
  try { NET.es && NET.es.close(); } catch (e) {}
  NET.role = NET.ch = NET.pc = NET.es = null;
  NET.ready = false;
}
const waitIce = (pc) =>
  new Promise((done) => {
    if (pc.iceGatheringState === "complete") return done();
    pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && done());
    setTimeout(done, 4000);
  });
function netWire(ch) {
  NET.ch = ch;
  ch.onopen = () => {
    NET.ready = true;
    $("net").hidden = true;
    $("msg").hidden = true;
    if (NET.role === "host") {
      netSend({ t: "hello", map: mapKey, mode: modeKey });
      G.turn = 0;
      G.paused = false;
    }
  };
  ch.onmessage = (ev) => {
    let m;
    try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === "hello" && NET.role === "guest") {
      coopOn = true;
      modeKey = MODES[m.mode] ? m.mode : "coop";
      loadMap(m.map);
      reset();
      G.turn = 1;
      lastKey = "";
      G.paused = false;
    }
    if (m.t === "s" && NET.role === "guest") netApply(m);
    if (m.t === "cmd" && NET.role === "host") netCmd(m);
    if (m.t === "pay" && NET.role === "guest" && m.amount > 0) {
      ST.bank = (ST.bank || 0) + m.amount;
      ST.done[m.id] = (ST.done[m.id] || 0) + 1;
      saveStats();
    }
    if (m.t === "show" && NET.role === "guest") {
      show(...m.a);
      if (m.over) G.over = true;
    }
  };
  ch.onclose = () => {
    if (!NET.role) return;
    const wasGuest = NET.role === "guest";
    netClose();
    if (wasGuest) {
      show("Connection lost", "Your friend left the game.", "Back to menu");
      G.over = true;
    } else G.fx.push({ k: "big", s: "Your friend left", life: 2, max: 2 });
  };
}
async function netHost() {
  const code = makeCode();
  NET.role = "host";
  $("netcode").textContent = code;
  netStatus("Making your game...");
  try {
    const pc = (NET.pc = new RTCPeerConnection(ICE));
    netWire(pc.createDataChannel("cc"));
    await pc.setLocalDescription(await pc.createOffer());
    await waitIce(pc);
    const r = await fetch(topic(code, "o"), { method: "POST", body: JSON.stringify(pc.localDescription) });
    if (!r.ok) throw new Error("post " + r.status);
    netStatus("Tell your friend this code, then wait here...");
    const es = (NET.es = new EventSource(topic(code, "a") + "/sse"));
    es.onmessage = async (ev) => {
      const m = JSON.parse(ev.data);
      if (m.event !== "message") return;
      es.close();
      await pc.setRemoteDescription(JSON.parse(m.message));
      netStatus("Friend found! Connecting...");
    };
  } catch (e) {
    netClose();
    netStatus("Could not make a game. Check the internet and try again.");
  }
}
async function netJoin(code) {
  code = code.trim().toUpperCase();
  if (code.length !== 5) return netStatus("Codes have 5 letters or numbers.");
  NET.role = "guest";
  netStatus("Looking for the game...");
  try {
    const r = await fetch(topic(code, "o") + "/json?poll=1&since=all");
    const lines = (await r.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((m) => m.event === "message");
    if (!lines.length) {
      netClose();
      return netStatus("No game with that code. Check it and try again.");
    }
    const pc = (NET.pc = new RTCPeerConnection(ICE));
    pc.ondatachannel = (e) => netWire(e.channel);
    await pc.setRemoteDescription(JSON.parse(lines[lines.length - 1].message));
    await pc.setLocalDescription(await pc.createAnswer());
    await waitIce(pc);
    await fetch(topic(code, "a"), { method: "POST", body: JSON.stringify(pc.localDescription) });
    netStatus("Connecting to your friend...");
    setTimeout(() => {
      if (NET.role === "guest" && !NET.ready) {
        netClose();
        netStatus("Could not connect. Ask your friend to make a new code.");
      }
    }, 25000);
  } catch (e) {
    netClose();
    netStatus("Could not join. Check the code and the internet.");
  }
}
// host: do what the guest asked, using the guest's coins
function netCmd(m) {
  const keep = [G.turn, G.sel, G.place, G.fusing];
  G.turn = 1;
  try {
    const t = G.tw.find((x) => x.id === m.id);
    if (m.c === "place" && TT[m.type]) tryPlace(m.type, m.x, m.y);
    else if (m.c === "up" && t) upgrade(t, m.path);
    else if (m.c === "sell" && t && t.owner === 1) {
      G.coins += Math.round(t.spent * sellRate());
      G.tw = G.tw.filter((x) => x !== t);
      if (keep[1] === t) keep[1] = null;
    } else if (m.c === "aim" && t && AIMS.includes(m.v)) t.target = m.v;
    else if (m.c === "wave") startWave();
    else if (m.c === "milk") milkFlood();
    else if (m.c === "speed") G.speed = nextSpeed();
    else if (m.c === "auto") {
      G.auto = !G.auto;
      if (G.auto && !G.running) G.autoT = 0.6;
    } else if (m.c === "fuse") {
      const b = G.tw.find((x) => x.id === m.b);
      if (t && b) doFuse(t, b);
    }
  } finally {
    [G.turn, G.sel, G.place, G.fusing] = keep;
  }
}
// host: tell the guest what the game looks like (15 times a second)
function netSnap() {
  const drop = (k, v) => (v instanceof Set || (k === "target" && typeof v === "object") || k === "sub" ? undefined : v);
  const base = { t: "s", pc: G.pc, lives: G.lives, wave: G.wave, running: G.running, over: G.over, won: G.won, milk: G.milk, hpMul: G.hpMul, lost: G.lost || 0, speed: G.speed, auto: G.auto, superOn: !!G.superOn, tw: G.tw, en: G.en };
  const fresh = G.fx.filter((f) => !f.sent && NETFX.has(f.k)).slice(0, 40);
  for (const f of fresh) f.sent = true;
  base.fx = fresh;
  try {
    netSend(JSON.parse(JSON.stringify({ ...base, pr: G.pr }, drop)));
  } catch (e) {
    try {
      netSend(JSON.parse(JSON.stringify(base, drop)));
    } catch (e2) {}
  }
}
// guest: take the host's picture of the game
function netApply(m) {
  const now = performance.now(),
    gap = Math.max(0.03, (now - NET.last) / 1000),
    old = new Map(G.en.map((e) => [e.id, e]));
  NET.last = now;
  for (const e of m.en) {
    const o = old.get(e.id);
    e.v = o ? Math.max(-400, Math.min(400, (e.d - o.d) / gap)) : 0;
  }
  const selId = G.sel && G.sel.id;
  for (const k of ["pc", "lives", "wave", "running", "over", "won", "milk", "hpMul", "lost", "speed", "auto", "superOn", "tw", "en", "pr"]) if (m[k] !== undefined) G[k] = m[k];
  if (m.fx && m.fx.length) {
    for (const f of m.fx) G.fx.push(f);
    if (m.fx.some((f) => f.k === "flash")) popSnd();
    if (m.fx.some((f) => f.k === "big" || f.k === "milk")) G.shake = 0.3;
  }
  G.pr = m.pr || [];
  G.sel = selId === undefined ? null : G.tw.find((t) => t.id === selId) || null;
}
// guest: move things smoothly between the host's pictures
function netGuestTick(dt) {
  G.t += dt;
  if (G.shake > 0) G.shake -= dt;
  for (const e of G.en) {
    if (!e.v || e.dead) continue;
    e.d += e.v * dt;
    [e.x, e.y] = posAt(e.d);
  }
  for (const t of G.tw) {
    if (t.cd > 0) t.cd -= dt;
    if (t.flash > 0) t.flash -= dt;
  }
  for (const f of G.fx) {
    f.life -= dt;
    if (f.vx !== undefined) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
  }
  G.fx = G.fx.filter((f) => f.life > 0);
}
const COOP_MODES = ["coop", "easy", "normal", "hard", "one", "super", "sandbox"];
let coopPick = "coop";
function drawCoopModes() {
  const box = $("netmodes");
  box.innerHTML = "";
  for (const k of COOP_MODES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = k === "coop" ? "🤝 Classic co-op" : MODES[k].name;
    b.title = MODES[k].about;
    b.setAttribute("aria-pressed", String(k === coopPick));
    b.addEventListener("click", () => {
      coopPick = k;
      drawCoopModes();
    });
    box.appendChild(b);
  }
}
function netLobby() {
  drawCoopModes();
  $("netchoose").hidden = false;
  $("netjoin").hidden = true;
  $("netcodebox").hidden = true;
  netStatus("");
  $("net").hidden = false;
}
$("netcreate").addEventListener("click", () => {
  audioInit();
  modeKey = coopPick;
  coopOn = true;
  reset();
  G.paused = true;
  lastKey = "";
  $("netchoose").hidden = true;
  $("netcodebox").hidden = false;
  netHost();
});
$("netjoinbtn").addEventListener("click", () => {
  $("netchoose").hidden = true;
  $("netjoin").hidden = false;
  netStatus("Type the 5 letter code from your friend.");
  $("netin").focus();
});
$("netgo").addEventListener("click", () => {
  audioInit();
  netJoin($("netin").value);
});
$("netin").addEventListener("keydown", (e) => e.key === "Enter" && $("netgo").click());
$("netback").addEventListener("click", () => {
  netClose();
  if (coopOn) {
    leaveCoop();
    reset();
    G.paused = true;
    lastKey = "";
    drawModeButtons();
  }
  $("net").hidden = true;
});
function show(t, p, b) {
  if (NET.role === "host" && NET.ready) netSend({ t: "show", a: [t, p, b], over: !!G.over });
  $("msg").classList.remove("main", "home");
  $("cont").hidden = true;
  $("brand").hidden = $("maps").hidden = true;
  $("modes").hidden = $("modeabout").hidden = true; $("lb").hidden = true;
  $("home").hidden = $("pickback").hidden = true;
  $("mb").hidden = false;
  $("mt").textContent = t;
  $("mp").textContent = p;
  $("mb").textContent = b;
  $("msg").hidden = false;
  G.paused = true;
}
// ---------- combat
// A deep fried gummy loses its special powers (armor, healing, splitting, no-slow).
const power = (e, name) => !e.fried && ET[e.type][name];
function hit(e, dmg) {
  if (e.dead || e.shieldT > 0) return; // nothing gets through a bubble shield
  if (power(e, "armor") && !e.stripped && !perk("pierce")) dmg = Math.max(dmg * 0.34, dmg - 1);
  if (perk("slayer") && ET[e.type].boss) dmg *= 1.5;
  if (G.mb) dmg *= G.mb.dmg * (G.mb.crit && Math.random() < G.mb.crit ? G.mb.critMul || 5 : 1); // Modifier Shop
  if (e.toxT > 0) dmg *= e.weak; // poison makes gummies weaker
  if (G.wetAmp && e.wetT > 0) dmg *= 1 + G.wetAmp; // Slippery When Wet
  if (G.amp && e.stunT > 0) dmg *= 1 + G.amp; // Freezer Burn: frozen gummies take extra damage from everything
  if (upSecret("dmg")) {
    if (e.burnT > 0 && e.slowT > 0) dmg *= 1.3; // Frostburn
    ignite(e, Math.max(dmg * 0.4, 2 * G.hpMul), 3);
    if (!power(e, "noslow")) {
      e.slowT = Math.max(e.slowT || 0, 1.6);
      e.slowF = Math.min(e.slowT > 1.6 ? e.slowF || 1 : 1, 0.7);
    }
  }
  if (ST.forge.bossbane && ET[e.type].boss) dmg *= 2;
  const eq = ST.equip;
  if (eq === "obsidian" && ET[e.type].boss) dmg *= 1.25;
  if (eq === "ruby") {
    if (e.burnT > 0) dmg *= 1.3;
    ignite(e, Math.max(dmg * 0.8, 3 * G.hpMul), 4);
  } else if (eq === "sapphire") {
    if (e.slowT > 0) dmg *= 1.25;
    if (!power(e, "noslow")) {
      e.slowT = Math.max(e.slowT || 0, 2);
      e.slowF = Math.min(e.slowT > 2 ? e.slowF || 1 : 1, 0.45);
      if (Math.random() < 0.1 && !(e.stunCd > 0)) {
        e.stunT = Math.max(e.stunT || 0, 1.5);
        e.stunCd = 3;
      }
    }
  } else if (eq === "emerald") {
    if (e.sickT > 0) dmg *= 1.25;
    infect(e, Math.max(dmg * 0.6, 3 * G.hpMul), 5);
  }
  e.hp -= dmg;
  if (perk("exec") && e.hp > 0 && e.hp < e.max * 0.1 && !ET[e.type].boss) e.hp = 0; // Executioner
  e.flash = 0.08;
  if (G.iceLink && e.stunT > 0 && !G.linking) {
    // Shared Frost: frozen gummies share the damage
    G.linking = true;
    for (const o of G.en) {
      if (o.dead || o === e || !(o.stunT > 0) || o.shieldT > 0) continue;
      o.hp -= dmg * G.iceLink;
      o.flash = 0.08;
      if (o.hp <= 0) kill(o);
    }
    G.linking = false;
  }
  if (e.hp <= 0) kill(e);
}
function chill(e, slow) {
  if (power(e, "noslow")) return;
  e.slowT = 1.6;
  e.slowF = slow;
  iceBlock(e);
}
// TWEAK ME: gummies soaked by a Hose Tower freeze solid when ice hits them.
const WET_FREEZE = 1.2; // seconds frozen solid (bosses only get a third of that)
function iceBlock(e) {
  if (!(e.wetT > 0) || e.freezeCd > 0 || power(e, "noslow")) return;
  e.wetT = 0;
  e.freezeCd = G.noFreezeCd ? 0.6 : 4; // can only be frozen solid every 4 seconds (Frozen Tsunami: almost no wait)
  const frozenFor = Math.max(WET_FREEZE, G.freezeTime || 0);
  e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? frozenFor / 3 : frozenFor);
  G.fx.push({ k: "ring", x: e.x, y: e.y, r: 34, c: "200,240,255", life: 0.5, max: 0.5 });
  G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "❄️ FROZEN!", life: 0.8, max: 0.8 });
  snd(1500, 0.1, "sine", 0.04, 0.6);
}
// Peppercorn Apocalypse: a gummy popped by a peppercorn leaves a free Pepper Shaker behind for a while
const CORN_LIFE = 35; // TWEAK ME: seconds a free Pepper Shaker lasts
const CORN_MAX = 12; // TWEAK ME: most free shakers at once (so the game does not slow down)
function cornShaker(e) {
  if (G.tw.filter((o) => o.temp > 0).length >= CORN_MAX) return;
  G.tw.push({ id: G.nid++, type: "pepper", x: e.x, y: e.y, lvl: 0, cd: 0, ang: 0, flash: 0, spent: 0, owner: G.turn || 0, temp: CORN_LIFE });
  G.fx.push({ k: "txt", x: e.x, y: e.y - 26, s: "🌶️", life: 0.8, max: 0.8 });
}
function kill(e) {
  if (e.dead) return;
  e.dead = true;
  if (e.sack) thiefPopped(e);
  if (G.mb && G.mb.boom && !G.modBooming && (G.modKills = (G.modKills || 0) + 1) >= 15 / G.mb.boom) {
    G.modKills = 0;
    G.modBooming = true;
    G.fx.push({ k: "ring", x: e.x, y: e.y, r: 170, c: "255,120,30", life: 0.5, max: 0.5 });
    G.fx.push({ k: "txt", x: e.x, y: e.y - 30, s: "💥 KABOOM!", life: 0.9, max: 0.9 });
    for (const o of G.en) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 170) hit(o, Math.max(o.max * (ET[o.type].boss ? 0.05 : 0.3), 20 * G.hpMul));
    G.modBooming = false;
  }
  if (G.cornKill) cornShaker(e);
  if (G.shatterFreeze && e.stunT > 0 && (G.sfDepth || 0) < 6) {
    // Permafrost: a frozen gummy shatters and freezes the gummies around it
    const sf = G.shatterFreeze;
    G.sfDepth = (G.sfDepth || 0) + 1;
    G.fx.push({ k: "ring", x: e.x, y: e.y, r: 120, c: "190,230,255", life: 0.35, max: 0.35 });
    G.en
      .filter((o) => !o.dead && o !== e)
      .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
      .slice(0, 4)
      .forEach((o) => {
        if (Math.hypot(o.x - e.x, o.y - e.y) > 180) return;
        if (!power(o, "noslow")) o.stunT = Math.max(o.stunT || 0, 1.5);
        hit(o, sf);
      });
    G.sfDepth--;
  }
  if (G.forkLoot && e.stunT > 0 && ET[e.type].bounty) {
    // Giant Pitchfork: a pinned gummy pays double coins
    const extra = Math.round(ET[e.type].bounty * moneyMult() * (MAPS[mapKey].coins || 1));
    payAll(extra);
    G.fx.push({ k: "txt", x: e.x, y: e.y - 34, s: "🍴 +$" + extra, life: 0.8, max: 0.8 });
  }
  if (G.zapChain) {
    // Thor's Oven: the gummy explodes into chain lightning
    const zd = G.zapChain;
    G.zapChain = 0;
    G.en
      .filter((o) => !o.dead && o !== e)
      .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
      .slice(0, 3)
      .forEach((o) => {
        G.fx.push({ k: "zap", c: "#fff23d", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
        o.shockT = 0.8;
        hit(o, zd);
      });
  }
  if (G.backdraft && e.burnT > 0 && (G.bdDepth || 0) < 8) {
    // Backdraft: a burning gummy explodes when it pops
    G.bdDepth = (G.bdDepth || 0) + 1;
    G.fx.push({ k: "ring", x: e.x, y: e.y, r: 90, c: "255,120,30", life: 0.3, max: 0.3 });
    for (const o of G.en)
      if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 90 + ET[o.type].r) {
        ignite(o, e.burnD, 2);
        hit(o, G.backdraft);
      }
    G.bdDepth--;
  }
  if (G.burstKill) {
    const bd = G.burstKill;
    G.burstKill = 0; // (one burst at a time, so it cannot go on forever)
    G.fx.push({ k: "ring", x: e.x, y: e.y, r: 110, c: "255,79,216", life: 0.3, max: 0.3 });
    for (const o of G.en) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 110 + ET[o.type].r) hit(o, bd);
  }
  const loot = e.lootId && G.tw.find((o) => o.id === e.lootId);
  if (loot) {
    loot.stolen = 0;
    G.fx.push({ k: "txt", x: loot.x, y: loot.y - 30, s: "Got it back!", life: 1.4, max: 1.4 });
    snd(880, 0.2, "triangle", 0.06, 1.5);
  }
  for (const w of G.tw) {
    if (w.type !== "megablender" || w.lvl < 2 || w.path === "chop") continue;
    if (Math.hypot(e.x - w.x, e.y - w.y) > st(w).range) continue;
    w.juice = Math.min(20, (w.juice || 0) + 1);
    G.fx.push({ k: "zap", c: "#ff4fd8", x1: e.x, y1: e.y, x2: w.x, y2: w.y - 10, life: 0.25, max: 0.25 });
  }
  const T = ET[e.type];
  if (modeKey !== "sandbox") {
    ST.kills++;
    questTick("kills");
    questTick("kill_" + e.type);
    if (T.boss) questTick("boss");
    if (T.bandit) questTick("bandit");
    if (T.boss) ST.bossKills++;
  }
  if (G.fx.filter((f) => f.k === "splat").length < 60)
    G.fx.push({
      k: "splat",
      x: e.x,
      y: e.y + T.r * 0.4,
      r: T.r * 0.9,
      c: T.col,
      dots: [0, 1, 2, 3, 4].map(() => [(Math.random() - 0.5) * T.r * 3.4, (Math.random() - 0.5) * T.r * 1.8, 1.5 + Math.random() * T.r * 0.22]),
      life: 3.5,
      max: 3.5,
    });
  G.fx.push({ k: "flash", x: e.x, y: e.y, r: T.r * 2.2, c: T.col, life: 0.22, max: 0.22 });
  for (let i = 0; i < 4; i++) {
    const a = Math.random() * 6.28,
      v = 60 + Math.random() * 90;
    G.fx.push({ k: "drop", star: true, x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: "#fff6c2", r: 3.5, life: 0.35, max: 0.35 });
  }
  payAll(T.bounty * moneyMult() * (MAPS[mapKey].coins || 1) * (T.boss && perk("bounty") ? 3 : 1));
  if (perk("lottery") && e.type !== "dummy" && Math.random() < 1 / 200) {
    const n = Math.round((500 + 20 * G.wave) * moneyMult());
    payAll(n);
    G.fx.push({ k: "big", s: "🎟️ JACKPOT! +$" + n, life: 1.5, max: 1.5 });
  }
  if (G.mb && G.mb.drop && e.type !== "dummy" && Math.random() < G.mb.drop) {
    const n = Math.round((100 + 10 * G.wave) * moneyMult());
    payAll(n);
    G.fx.push({ k: "txt", x: e.x, y: e.y - 30, s: "🍀 +$" + n, life: 1.1, max: 1.1 });
  }
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * 6.28,
      v = 40 + Math.random() * 120;
    G.fx.push({
      k: "drop",
      x: e.x,
      y: e.y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      c: T.col,
      r: 2 + Math.random() * T.r * 0.25,
      life: 0.5,
      max: 0.5,
    });
  }
  G.fx.push({
    k: "txt",
    x: e.x,
    y: e.y - 12,
    s: "+" + T.bounty,
    life: 0.7,
    max: 0.7,
  });
  if (T.split && !e.fried)
    for (let i = 0; i < (e.type === "boss" && G.wave <= 10 ? FIRST_BOSS_BABIES : T.n); i++)
      G.add.push(mk(T.split, Math.max(0, e.d - i * 14)));
  if (e.type === "omega") {
    for (let i = 0; i < 4; i++) G.fx.push({ k: "ring", x: e.x, y: e.y, r: 200 + i * 120, c: "255,215,64", life: 1 + i * 0.3, max: 1 + i * 0.3 });
    G.shake = 1.2;
  }
  if (e.type === "boss" || T.boss || T.insane || e.type === "king") {
    G.shake = 0.6;
    snd(90, 0.6, "sawtooth", 0.12, 0.3);
  } else popSnd();
}
// Plasma Accelerator: a solid beam, then a plasma explosion, then reload.
function plasmaBeam(t, s, dt) {
  if (t.reload > 0) {
    t.reload -= dt;
    return;
  }
  const e = firstIn(t.x, t.y, s.range);
  // the ray of doom switches off when nothing is in range
  if (s.endless && !e) {
    t.beam = 0;
    return;
  }
  if (!(t.beam > 0)) {
    if (!e) return;
    t.beam = s.beamTime;
    t.tick = 0;
    snd(200, 0.4, "sawtooth", 0.06, 4);
  }
  t.beam -= dt;
  if (e) {
    t.ang = Math.atan2(e.y - t.y, e.x - t.x);
    t.bx = e.x;
    t.by = e.y;
  }
  const dx = Math.cos(t.ang),
    dy = Math.sin(t.ang);
  t.tick -= dt;
  if (t.tick <= 0) {
    t.tick += 0.1;
    for (const o of G.en) {
      const along = (o.x - t.x) * dx + (o.y - t.y) * dy,
        side = Math.abs((o.y - t.y) * dx - (o.x - t.x) * dy);
      if (along > 0 && along < s.range && side < ET[o.type].r + 8)
        {
          if (s.hot) ignite(o, s.burn);
          if (s.toxic) {
            poison(o, s.toxic, s.weak);
            waste(o.x, o.y, s.toxic, s.weak);
          }
          hit(o, s.beam * 0.1);
        }
    }
    snd(1200, 0.05, "sawtooth", 0.015, 0.8);
  }
  G.fx.push({
    k: "beam",
    toxic: !!s.toxic,
    x1: t.x + dx * 18,
    y1: t.y + dy * 18,
    x2: t.x + dx * s.range,
    y2: t.y + dy * s.range,
    life: 0.05,
    max: 0.05,
  });
  if (t.beam <= 0) {
    t.reload = s.reload;
    for (const o of G.en)
      if (Math.hypot(o.x - t.bx, o.y - t.by) <= 90 + ET[o.type].r)
        hit(o, s.blast);
    for (const r of [50, 90])
      G.fx.push({ k: "ring", x: t.bx, y: t.by, r, c: "213,140,255", life: 0.5, max: 0.5 });
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * 6.28,
        v = 80 + Math.random() * 160;
      G.fx.push({ k: "drop", x: t.bx, y: t.by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#d58cff" : "#7df9ff", r: 4, life: 0.5, max: 0.5 });
    }
    G.shake = 0.3;
    snd(90, 0.4, "square", 0.08, 0.4);
  }
}
// Hailstorm: freezes everything on the map, even bosses.
// Tier 5 special powers. Each one waits for its timer, then does something big.
function t5Tick(t, s, dt) {
  if (!G.running) return;
  t.t5cd = (t.t5cd ?? s.every * 0.5) - dt;
  if (t.t5cd > 0) return;
  const live = G.en.filter((e) => !e.dead);
  if (!live.length) {
    t.t5cd = 0.5;
    return;
  }
  t.t5cd = s.every;
  epic(s.t5);
  const mul = s.t5mul || 1,
    scale = G.hpMul * mul, // later waves have tougher gummies, so these hit harder too
    pick = () => live[Math.floor(Math.random() * live.length)],
    boom = (x, y, r, c) => {
      G.fx.push({ k: "flash", x, y, r, c, life: 0.35, max: 0.35 });
      G.fx.push({ k: "ring", x, y, r: r * 1.4, c: "255,215,64", life: 0.5, max: 0.5 });
    },
    splash = (x, y, r, dmg) => {
      for (const o of live) if (!o.dead && Math.hypot(o.x - x, o.y - y) <= r + ET[o.type].r) hit(o, dmg);
    };
  if (s.t5 === "meteor") {
    for (let i = 0; i < (s.meteors || 8); i++) {
      const e = pick();
      if (e.dead) continue;
      boom(e.x, e.y, 80, "#ff7a1f");
      splash(e.x, e.y, 70, 40 * scale);
    }
    G.shake = Math.max(G.shake, 0.4);
    snd(120, 0.5, "sawtooth", 0.1, 0.4);
  }
  if (s.t5 === "toastrain") {
    for (let i = 0; i < 10; i++) {
      const e = pick();
      if (e.dead) continue;
      boom(e.x, e.y, 55, "#ffd23f");
      G.coins += 5 * moneyMult();
      splash(e.x, e.y, 45, 22 * scale);
      if (s.burnToast) for (const o of live) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= 60) ignite(o, 6 * scale, 3);
    }
    snd(520, 0.3, "triangle", 0.06, 1.5);
  }
  if (s.t5 === "blast" || s.t5 === "shatter") {
    const pct = (s.t5 === "blast" ? 0.12 : 0.15) * mul;
    for (const e of live) {
      if (e.dead) continue;
      boom(e.x, e.y, 40, s.t5 === "blast" ? "#ffb02e" : "#8fdcff");
      hit(e, Math.max(e.max * (ET[e.type].boss ? pct / 2 : pct), s.t5 === "blast" ? 60 * scale : 0));
    }
    G.fx.push({ k: "ring", x: t.x, y: t.y, r: 400, c: s.t5 === "blast" ? "255,176,46" : "143,220,255", life: 0.8, max: 0.8 });
    G.shake = Math.max(G.shake, 0.5);
    snd(90, 0.6, "sawtooth", 0.12, 0.3);
  }
  if (s.t5 === "cook") {
    for (const e of [...live].sort((a, b) => b.hp - a.hp).slice(0, s.cookN || 3)) {
      boom(e.x, e.y, 60, "#ff6a1f");
      hit(e, e.hp * 0.22);
      if (s.cookPay) G.coins += s.cookPay * moneyMult();
      if (!e.dead) ignite(e, 8 * scale, 3);
    }
    snd(300, 0.3, "square", 0.05, 0.6);
  }
  if (s.t5 === "pull") {
    for (const e of live) {
      const heavy = ET[e.type].boss;
      e.d = Math.max(0, e.d - (heavy ? 70 : 200));
      [e.x, e.y] = posAt(e.d);
      if (!heavy) e.stunT = Math.max(e.stunT || 0, 0.4);
      if (s.pullHurt) hit(e, e.max * (heavy ? s.pullHurt / 2 : s.pullHurt));
      G.fx.push({ k: "zap", c: "#b46bff", x1: t.x, y1: t.y, x2: e.x, y2: e.y, life: 0.3, max: 0.3 });
    }
    G.fx.push({ k: "ring", x: t.x, y: t.y, r: 300, c: "180,107,255", life: 0.7, max: 0.7 });
    snd(70, 0.7, "sine", 0.12, 3);
  }
  if (s.t5 === "dragon") {
    t.dragon = { d: PLEN, mul, seen: new Set() };
    G.fx.push({ k: "big", s: "🐉 PLASMA DRAGON!", life: 1, max: 1 });
    G.shake = Math.max(G.shake, 0.5);
    snd(90, 0.9, "sawtooth", 0.12, 3);
  }
  if (s.t5 === "jackpot") {
    const icons = ["🍒", "🍋", "🔔", "🍪"],
      win = Math.random() < 0.33,
      any = () => icons[Math.floor(Math.random() * icons.length)];
    t.slots = { time: 0, win, mul, reels: win ? ["7", "7", "7"] : ["7", "7", any()], done: false };
    snd(520, 0.4, "square", 0.05, 2);
  }
  if (s.t5 === "flood") {
    t.flood = { time: 0 };
    G.fx.push({ k: "big", s: "☠️ TOXIC FLOOD!", life: 1.2, max: 1.2 });
    for (const o of live) {
      infect(o, 14 * scale, 5);
      if (!power(o, "noslow")) o.dizzyT = ET[o.type].boss ? 1 : 3;
    }
    G.shake = Math.max(G.shake, 0.5);
    snd(80, 1, "sine", 0.12, 2);
  }
  if (s.t5 === "orbital") {
    const e = [...live].sort((a, b) => b.hp - a.hp)[0];
    G.fx.push({ k: "ray", x1: e.x, y1: -40, x2: e.x, y2: e.y, width: 26, color: "#ff2b4e", life: 0.5, max: 0.5 });
    boom(e.x, e.y, 120, "#ff2b4e");
    splash(e.x, e.y, 110, 120 * scale);
    hit(e, 300 * scale);
    G.shake = Math.max(G.shake, 0.6);
    snd(200, 0.6, "sawtooth", 0.1, 4);
  }
}
function hailstorm(t, s, dt) {
  if (t.hail > 0) t.hail -= dt;
  if (t.hail > 0 || !G.en.some((e) => !e.dead)) return;
  t.hail = s.hailEvery;
  for (const e of G.en) {
    if (e.dead) continue;
    e.stunT = s.hailStun;
    e.stunCd = s.hailStun + 2;
    hit(e, s.dmg);
  }
  for (let i = 0; i < 90; i++)
    G.fx.push({ k: "drop", x: Math.random() * W, y: Math.random() * H, vx: -60, vy: 220, c: i % 2 ? "#fff" : "#96d7ff", r: 4, life: 0.8, max: 0.8 });
  G.fx.push({ k: "txt", x: t.x, y: t.y - 40, s: "HAILSTORM!", life: 1.2, max: 1.2 });
  G.shake = 0.4;
  snd(1600, 0.5, "sawtooth", 0.06, 0.3);
}
function ignite(e, dps, time = 2) {
  if (!dps || e.dead) return;
  if (!(e.burnT > 0)) e.burnD = 0;
  e.burnT = Math.max(time, e.burnT || 0);
  e.burnD = Math.max(dps, e.burnD);
}
const puddle = (x, y, dps, life) => G.lava.push({ x, y, dps, life, r: 38 });
// Fiery Forge: no normal attack, it spits lava onto the track nearby.
function fieryForge(t, s, dt) {
  t.spit = (t.spit || 0) - dt;
  if (t.spit > 0 || !G.running) return;
  const spots = [];
  for (let d = 0; d < PLEN; d += 20) {
    const [x, y] = posAt(d);
    if (Math.hypot(x - t.x, y - t.y) <= s.range) spots.push([x, y]);
  }
  if (!spots.length) return;
  t.spit = 0.5;
  // every other spit aims at the front gummy
  t.aimed = !t.aimed;
  const e = t.aimed && firstIn(t.x, t.y, s.range);
  const [x, y] = e ? [e.x, e.y] : spots[Math.floor(Math.random() * spots.length)];
  puddle(x, y, s.lava, 5);
  G.fx.push({ k: "zap", c: "#ff6a1f", x1: t.x, y1: t.y - 10, x2: x, y2: y, life: 0.2, max: 0.2 });
  snd(90, 0.15, "sawtooth", 0.03, 1.8);
}
function poison(e, dps, weak, time = 4) {
  if (!dps || e.dead) return;
  if (!(e.toxT > 0)) e.toxD = e.weak = 0;
  e.toxT = Math.max(time, e.toxT || 0);
  e.toxD = Math.max(dps, e.toxD);
  e.weak = Math.max(weak, e.weak);
}
function waste(x, y, dps, weak) {
  // one puddle per spot, so they don't pile up
  const old = G.waste.find((w) => Math.hypot(w.x - x, w.y - y) < 30);
  if (old) {
    old.life = 5;
    old.dps = Math.max(old.dps, dps);
    old.weak = Math.max(old.weak, weak);
  } else if (distToPath(x, y) < 30) G.waste.push({ x, y, dps, weak, life: 5, r: dps > 30 ? 40 : 28 });
}
// ---- Hose Tower ----
function wet(e, slow) {
  if (power(e, "noslow")) return;
  if (!(e.slowT > 0) || slow < e.slowF) e.slowF = slow;
  e.slowT = Math.max(e.slowT || 0, 0.4);
  e.wetT = 1.5; // soaked: ice will freeze it solid
}
function addPuddle(x, y, s) {
  const old = G.pud.find((p) => Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = s.puddleLife;
    old.r = Math.max(old.r, s.puddleR);
    old.slow = Math.min(old.slow, s.slow);
    old.dps = Math.max(old.dps, s.puddleDps || 0);
    return;
  }
  if (G.pud.length > 90) G.pud.shift();
  G.pud.push({ x, y, r: s.puddleR, life: s.puddleLife, max: s.puddleLife, slow: s.slow, dps: s.puddleDps || 0, acc: 0 });
}
function hose(t, s, dt) {
  const list = G.en
    .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
    .sort((p, q) => (better(p, q) ? -1 : better(q, p) ? 1 : 0))
    .slice(0, s.streams);
  t.hose = list.map((e) => ({ x: e.x, y: e.y }));
  t.hoseAt = G.t;
  if (!list.length) return;
  t.ang = Math.atan2(list[0].y - t.y, list[0].x - t.x);
  t.hacc = (t.hacc || 0) + dt;
  t.pcd = (t.pcd || 0) - dt;
  const tick = t.hacc >= 0.2;
  for (const e of list) {
    wet(e, s.slow);
    if (s.push && !power(e, "noslow")) {
      e.d = Math.max(0, e.d - s.push * dt * (ET[e.type].boss ? 0.3 : 1));
      [e.x, e.y] = posAt(e.d);
    }
    if (tick) hit(e, s.dmg * t.hacc);
  }
  if (tick) t.hacc = 0;
  if (t.pcd <= 0) {
    t.pcd = s.puddleEvery;
    for (const e of list) addPuddle(e.x, e.y, s);
  }
}
// Snow to Fire: a patch of snow slows gummies, and when its time is up it turns into lava
// Things that happen a moment later, counted in game time
function after(sec, fn) {
  (G.sched = G.sched || []).push({ at: G.t + sec, fn });
}
// Pepper Bomber: little bombs after a Cluster Bomb lands, and a second blast for Chain Reaction
function bombBlast(p, s) {
  const blast = (x, y, r, dmg) => {
    G.fx.push({ k: "ring", x, y, r, c: "255,120,40", life: 0.3, max: 0.3 });
    for (const e of G.en) {
      if (e.dead || Math.hypot(e.x - x, e.y - y) > r + ET[e.type].r) continue;
      if (p.burn) {
        e.burnT = 3;
        e.burnD = Math.max(p.burn, e.burnD || 0);
      }
      hit(e, dmg * (p.armorBust && ET[e.type].armor ? p.armorBust : 1));
    }
    snd(130, 0.1, "square", 0.04, 0.5);
  };
  if (s.cluster)
    for (let i = 0; i < s.cluster; i++) {
      const a = (i * 6.283) / s.cluster + 0.6;
      after(0.1 + i * 0.06, () => blast(p.tx + Math.cos(a) * 60, p.ty + Math.sin(a) * 60, 42, p.dmg * 0.5));
    }
  if (s.echo) after(0.45, () => blast(p.tx, p.ty, p.splash * 1.3, p.dmg * 0.8));
}
// Ice Cube Launcher: a bouncing cube, and a slippery ice rink where gummies slide backwards
function addRink(x, y, rk) {
  const old = G.pud.find((p) => p.ice && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = rk.time;
    old.back = Math.max(old.back || 0, rk.back);
    return;
  }
  if (G.pud.length > 90) G.pud.shift();
  G.pud.push({ x, y, r: rk.r, life: rk.time, max: rk.time, ice: true, slow: rk.slow, back: rk.back, dps: 0, acc: 0 });
}
function cubeLand(p, s) {
  if (s.rink) addRink(p.tx, p.ty, s.rink);
  if (s.bounceCube) {
    let best = null,
      bd = 230;
    for (const e of G.en) {
      const d = Math.hypot(e.x - p.tx, e.y - p.ty);
      if (!e.dead && d > p.splash && d < bd) {
        bd = d;
        best = e;
      }
    }
    if (best)
      after(0.3, () => {
        if (best.dead) return;
        G.fx.push({ k: "ring", x: best.x, y: best.y, r: 45, c: "150,215,255", life: 0.3, max: 0.3 });
        if (p.stun && !power(best, "noslow") && !(best.stunCd > 0)) {
          best.stunT = p.stun;
          best.stunCd = p.stun + 2;
        }
        hit(best, p.dmg * 0.7);
      });
  }
}
// Mega Toaster: crumbs on the ground that hurt, and toast that skips along the track
function addCrumbs(x, y, cr) {
  const old = G.pud.find((p) => p.crumb && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = cr.time;
    old.dps = Math.max(old.dps, cr.dps);
    return;
  }
  if (G.pud.length > 90) G.pud.shift();
  G.pud.push({ x, y, r: cr.r, life: cr.time, max: cr.time, crumb: true, slow: 1, dps: cr.dps, acc: 0 });
}
function pathD(x, y) {
  let best = 0,
    bd = 1e9;
  for (let d = 0; d <= PLEN; d += 10) {
    const [px, py] = posAt(d),
      q = Math.hypot(px - x, py - y);
    if (q < bd) {
      bd = q;
      best = d;
    }
  }
  return best;
}
function toastLand(p, s) {
  if (s.crumbs) addCrumbs(p.tx, p.ty, s.crumbs);
  if (s.skip) {
    const d0 = pathD(p.tx, p.ty);
    for (let i = 1; i <= s.skip; i++)
      after(i * 0.22, () => {
        const [x, y] = posAt(Math.min(PLEN, d0 + i * 110));
        G.fx.push({ k: "ring", x, y, r: p.splash * 0.7, c: "246,170,60", life: 0.25, max: 0.25 });
        for (const e of G.en) if (!e.dead && Math.hypot(e.x - x, e.y - y) <= p.splash * 0.7 + ET[e.type].r) hit(e, p.dmg * 0.5);
        snd(160, 0.06, "square", 0.03, 0.5);
      });
  }
}
// Laser Toaster: lasers shoot out of a crash. The upgrades change where they go and what they leave behind.
function rayBurst(x, y, s, turn, mult = 1) {
  mult *= s.seek ? 0.7 : 1; // lasers that aim themselves hit a bit softer
  const aims = [];
  if (s.seek) {
    // Spotlight: every laser aims at one of the closest gummies
    const near = G.en
      .filter((o) => !o.dead)
      .sort((a, b) => Math.hypot(a.x - x, a.y - y) - Math.hypot(b.x - x, b.y - y))
      .slice(0, s.rays);
    for (let i = 0; i < s.rays; i++) aims.push(near.length ? Math.atan2(near[i % near.length].y - y, near[i % near.length].x - x) : turn + (i * 6.283) / s.rays);
  } else for (let i = 0; i < s.rays; i++) aims.push(turn + (i * 6.283) / s.rays);
  aims.forEach((a, i) => {
    const lines = laserPath(x, y, a, 0, s.rayLen);
    for (const [x1, y1, x2, y2] of lines) G.fx.push({ k: "ray", x1, y1, x2, y2, width: 3, color: i % 2 ? "#ff2b4e" : "#ff4fd8", life: 0.25, max: 0.25 });
    for (const e of onLines(lines, 99, 4)) {
      ignite(e, s.burn);
      hit(e, s.dmg * s.rayDmg * mult);
    }
    if (s.split) {
      // Prism Split: the laser splits in two at its tip
      const [, , tx, ty] = lines[0];
      for (const da of [-0.7, 0.7]) {
        const l2 = laserPath(tx, ty, a + da, 0, s.rayLen * 0.6);
        for (const [x1, y1, x2, y2] of l2) G.fx.push({ k: "ray", x1, y1, x2, y2, width: 2, color: "#ffb0f0", life: 0.25, max: 0.25 });
        for (const e of onLines(l2, 99, 4)) hit(e, s.dmg * s.rayDmg * 0.6 * mult);
      }
    }
  });
  snd(900, 0.05, "sawtooth", 0.02, 0.5);
}
function discoBall(x, y, s, life, mult = 1) {
  G.fx.push({ k: "txt", x, y: y - 10, s: "🪩", life, max: life });
  for (let t = 0.5; t <= life; t += 0.5) after(t, () => rayBurst(x, y, s, Math.random() * 6.283, mult));
}
function rayCrash(p, s) {
  const turn = Math.random() * 6.283;
  rayBurst(p.tx, p.ty, s, turn);
  if (s.disco) discoBall(p.tx, p.ty, s, 3); // Disco Ball
  if (s.sweep) for (let i = 1; i <= 6; i++) after(i * 0.1, () => rayBurst(p.tx, p.ty, s, turn + i * 0.3)); // Laser Sweep
}
// Bass Drop: a shockwave that shoves gummies back and stuns them for a moment
function bassDrop(p) {
  G.fx.push({ k: "ring", x: p.tx, y: p.ty, r: 230, c: "255,79,216", life: 0.5, max: 0.5 });
  G.fx.push({ k: "big", s: "🔊 BASS DROP!", life: 0.8, max: 0.8 });
  G.shake = Math.max(G.shake, 0.3);
  snd(70, 0.4, "sine", 0.12, 0.3);
  for (const e of G.en) {
    if (e.dead || Math.hypot(e.x - p.tx, e.y - p.ty) > 230 + ET[e.type].r || power(e, "noslow")) continue;
    e.d = Math.max(0, e.d - 90);
    [e.x, e.y] = posAt(e.d);
    if (!(e.stunCd > 0)) {
      e.stunT = 0.8;
      e.stunCd = 2.5;
    }
  }
}
// Steam Oven: a vent that scalds gummies and blows them backwards
function addVent(x, y, vt) {
  const old = G.pud.find((p) => p.vent && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = vt.time;
    return;
  }
  if (G.pud.length > 90) G.pud.shift();
  G.pud.push({ x, y, r: vt.r, life: vt.time, max: vt.time, vent: true, slow: 0.6, back: vt.back, dps: vt.dps, acc: 0 });
}
// Fork Launcher: a fork planted in the ground. The next gummy to walk over it gets pinned (one use).
function addTrap(x, y, pin) {
  if (G.pud.length > 90) G.pud.shift();
  G.pud.push({ x, y, r: 26, life: 6, max: 6, trap: Math.max(0.8, pin), slow: 1, dps: 0, acc: 0 });
}
function addSnow(x, y, sn) {
  if (G.pud.some((p) => p.snow && Math.hypot(p.x - x, p.y - y) < p.r * 0.6)) return;
  if (G.pud.length > 90) G.pud.shift();
  G.pud.push({ x, y, r: sn.r, life: sn.time, max: sn.time, snow: sn, slow: sn.slow, dps: 0, acc: 0 });
}
// Permafrost: icy ground that keeps slowing gummies (it never turns into lava)
function addIce(x, y, ice) {
  const old = G.pud.find((p) => p.ice && Math.hypot(p.x - x, p.y - y) < p.r * 0.6);
  if (old) {
    old.life = old.max = ice.time;
    return;
  }
  if (G.pud.length > 90) G.pud.shift();
  G.pud.push({ x, y, r: ice.r, life: ice.time, max: ice.time, ice: true, slow: ice.slow, dps: 0, acc: 0 });
}
// Plasma Orbs: glowing balls that roll down the track towards the jar and hurt everything they touch
function orbTick(dt) {
  for (const o of G.orbs) {
    if (o.coil) {
      // Tesla Coils: a coil on the ground zaps the gummies near it
      o.life -= dt;
      o.cd -= dt;
      if (o.cd <= 0) {
        o.cd = o.every;
        const near = G.en
          .filter((e) => !e.dead && Math.hypot(e.x - o.x, e.y - o.y) <= o.r + ET[e.type].r)
          .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))
          .slice(0, o.n);
        for (const e of near) {
          G.fx.push({ k: "zap", c: "#fff23d", x1: o.x, y1: o.y - 12, x2: e.x, y2: e.y, life: 0.15, max: 0.15 });
          hit(e, o.dmg); // (no shock, so the coils do not set off combos by themselves)
        }
      }
      continue;
    }
    if (o.hole) {
      // Supermassive: a black hole that drags gummies into one spot and hurts them
      o.life -= dt;
      o.acc += dt;
      for (const e of G.en) {
        if (e.dead || Math.hypot(e.x - o.x, e.y - o.y) > o.r + ET[e.type].r || power(e, "noslow")) continue;
        e.d += (o.d - e.d) * Math.min(1, 2.5 * dt);
        [e.x, e.y] = posAt(e.d);
      }
      if (o.acc >= 0.2) {
        for (const e of G.en) if (!e.dead && Math.hypot(e.x - o.x, e.y - o.y) <= o.r + ET[e.type].r) hit(e, o.dps * o.acc);
        o.acc = 0;
      }
      continue;
    }
    o.life -= dt;
    o.d += 55 * dt;
    [o.x, o.y] = posAt(o.d);
    o.acc += dt;
    if (o.acc >= 0.2) {
      for (const e of G.en) {
        if (e.dead || Math.hypot(e.x - o.x, e.y - o.y) > o.r + ET[e.type].r) continue;
        e.shockT = 0.6;
        hit(e, o.dps * o.acc);
      }
      o.acc = 0;
    }
  }
  G.orbs = G.orbs.filter((o) => o.life > 0 && (o.coil || o.d < PLEN));
}
function plantCoil(target, spec) {
  if (G.orbs.filter((o) => o.coil).length >= 8) return;
  G.orbs.push({ coil: true, x: target.x, y: target.y, d: 0, r: spec.r, n: spec.n, every: spec.every, cd: 0, dmg: spec.dmg, life: spec.life, acc: 0 });
}
function launchHole(spec) {
  const front = G.en.filter((e) => !e.dead).sort((a, b) => b.d - a.d)[0];
  if (front && G.orbs.length < 14) G.orbs.push({ hole: true, d: front.d, x: front.x, y: front.y, r: spec.r, dps: spec.dps, life: spec.life, acc: 0 });
}
function launchOrb(t, spec) {
  const d = pathD(t.x, t.y),
    [x, y] = posAt(d);
  if (G.orbs.length < 14) G.orbs.push({ d, x, y, r: spec.r, dps: spec.dps, life: spec.life, acc: 0 });
}
function drawOrbs() {
  for (const o of G.orbs) {
    const k = Math.min(1, o.life / 1);
    if (o.coil) {
      cx.globalAlpha = k;
      cx.fillStyle = "#6b5a2a";
      cx.fillRect(o.x - 4, o.y - 16, 8, 18);
      cx.fillStyle = "#fff23d";
      cx.beginPath();
      cx.arc(o.x, o.y - 18, 6 + Math.sin(G.t * 12) * 1.5, 0, 7);
      cx.fill();
      continue;
    }
    if (o.hole) {
      cx.globalAlpha = 0.5 * k;
      cx.fillStyle = "#1b0f33";
      cx.beginPath();
      cx.arc(o.x, o.y, o.r * 0.6, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.9 * k;
      cx.strokeStyle = "#b46bff";
      cx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.arc(o.x, o.y, o.r * (0.25 + 0.25 * i) + Math.sin(G.t * 6 + i) * 4, G.t * 3 + i, G.t * 3 + i + 3.8);
        cx.stroke();
      }
      continue;
    }
    cx.globalAlpha = 0.35 * k;
    cx.fillStyle = "#d58cff";
    cx.beginPath();
    cx.arc(o.x, o.y, o.r, 0, 7);
    cx.fill();
    cx.globalAlpha = 0.9 * k;
    cx.fillStyle = "#f3d9ff";
    cx.beginPath();
    cx.arc(o.x, o.y, o.r * 0.45 + Math.sin(G.t * 10) * 2, 0, 7);
    cx.fill();
    cx.strokeStyle = "#ffffff";
    cx.lineWidth = 2;
    for (let i = 0; i < 3; i++) {
      const a = G.t * 4 + i * 2.1;
      cx.beginPath();
      cx.moveTo(o.x, o.y);
      cx.lineTo(o.x + Math.cos(a) * o.r, o.y + Math.sin(a) * o.r * 0.8);
      cx.stroke();
    }
  }
  cx.globalAlpha = 1;
}
function puddleTick(dt) {
  for (const p of G.pud) {
    if (p.trap) {
      p.life -= dt;
      for (const e of G.en)
        if (!e.dead && !power(e, "noslow") && !(e.stunCd > 0) && Math.hypot(e.x - p.x, e.y - p.y) <= p.r + ET[e.type].r) {
          e.stunT = p.trap;
          e.stunCd = p.trap + 2;
          p.life = 0; // the trap is used up
          G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "🍴 TRAP!", life: 0.7, max: 0.7 });
          break;
        }
      continue;
    }
    p.life -= dt;
    p.acc += dt;
    const tick = p.acc >= 0.25;
    for (const e of G.en) {
      if (e.dead || Math.hypot(e.x - p.x, e.y - p.y) > p.r + ET[e.type].r) continue;
      if (p.back && !power(e, "noslow")) {
        e.d = Math.max(0, e.d - p.back * dt); // sliding backwards on the ice rink
        [e.x, e.y] = posAt(e.d);
      }
      if (p.snow || p.ice) chill(e, p.slow);
      else if (!p.crumb) wet(e, p.slow);
      if (p.dps && tick) hit(e, p.dps * p.acc);
    }
    if (tick) p.acc = 0;
    if (p.snow && p.life <= 0) puddle(p.x, p.y, p.snow.dps, p.snow.lavaLife); // the snow melts into lava
  }
  G.pud = G.pud.filter((p) => p.life > 0);
}
function drawPuddles() {
  for (const p of G.pud) {
    if (p.trap) {
      cx.globalAlpha = Math.min(1, p.life / 1);
      cx.font = "22px sans-serif";
      cx.textAlign = "center";
      cx.fillText("🍴", p.x, p.y + 6);
      continue;
    }
    if (p.vent) {
      cx.globalAlpha = 0.45 * Math.min(1, p.life / 1);
      cx.fillStyle = "#f4f8fc";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.6 * Math.min(1, p.life / 1);
      for (let i = 0; i < 3; i++) {
        const k = (G.t * 0.9 + i / 3) % 1;
        cx.beginPath();
        cx.arc(p.x + (i - 1) * p.r * 0.4, p.y - k * p.r * 1.2, 5 + k * 6, 0, 7);
        cx.fill();
      }
      continue;
    }
    if (p.crumb) {
      cx.globalAlpha = 0.6 * Math.min(1, p.life / 1);
      cx.fillStyle = "#c98a44";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.fillStyle = "#8a5a22";
      for (let i = 0; i < 8; i++) {
        cx.beginPath();
        cx.arc(p.x + Math.cos(i * 2.1 + p.x) * p.r * 0.7, p.y + Math.sin(i * 1.7 + p.y) * p.r * 0.4, 2.2, 0, 7);
        cx.fill();
      }
      continue;
    }
    if (p.ice) {
      cx.globalAlpha = 0.5 * Math.min(1, p.life / 1.2);
      cx.fillStyle = "#cdeeff";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.8 * Math.min(1, p.life / 1.2);
      cx.strokeStyle = "#ffffff";
      cx.lineWidth = 1.5;
      cx.beginPath();
      cx.moveTo(p.x - p.r * 0.5, p.y);
      cx.lineTo(p.x + p.r * 0.3, p.y - p.r * 0.25);
      cx.moveTo(p.x - p.r * 0.2, p.y + p.r * 0.2);
      cx.lineTo(p.x + p.r * 0.5, p.y + p.r * 0.05);
      cx.stroke();
      continue;
    }
    if (p.snow) {
      // white snow that glows orange as it gets ready to turn into lava
      const m = Math.max(0, (1 - p.life / p.max - 0.6) / 0.4);
      cx.globalAlpha = 0.75;
      cx.fillStyle = "rgb(" + Math.round(232 + 23 * m) + "," + Math.round(248 - 94 * m) + "," + Math.round(255 - 195 * m) + ")";
      cx.beginPath();
      cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
      cx.fill();
      cx.globalAlpha = 0.9;
      cx.fillStyle = "#fff";
      for (let i = 0; i < 4; i++) {
        cx.beginPath();
        cx.arc(p.x + Math.cos(i * 1.9 + p.x) * p.r * 0.5, p.y + Math.sin(i * 2.3 + p.y) * p.r * 0.3, 2.5, 0, 7);
        cx.fill();
      }
      continue;
    }
    const a = Math.min(1, p.life / 1.2);
    cx.globalAlpha = 0.55 * a;
    cx.fillStyle = "#2c86d8";
    cx.beginPath();
    cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 0.5 * a;
    cx.fillStyle = "#9fdcff";
    cx.beginPath();
    cx.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.12, p.r * 0.45, p.r * 0.2, 0, 0, 7);
    cx.fill();
    const k = (G.t * 0.8 + p.x * 0.01) % 1;
    cx.globalAlpha = 0.6 * a * (1 - k);
    cx.strokeStyle = "#ffffff";
    cx.lineWidth = 1.5;
    cx.beginPath();
    cx.ellipse(p.x, p.y, p.r * k, p.r * 0.62 * k, 0, 0, 7);
    cx.stroke();
  }
  cx.globalAlpha = 1;
}
function drawHoses() {
  for (const t of G.tw) {
    if (t.type !== "sink" || !t.hose || G.t - t.hoseAt > 0.15) continue;
    for (const h of t.hose) {
      const mx = (t.x + h.x) / 2,
        my = Math.min(t.y, h.y) - 22 - Math.hypot(h.x - t.x, h.y - t.y) * 0.12;
      cx.lineCap = "round";
      cx.strokeStyle = "rgba(77,184,255,.85)";
      cx.lineWidth = 6;
      cx.beginPath();
      cx.moveTo(t.x, t.y - 14);
      cx.quadraticCurveTo(mx, my, h.x, h.y);
      cx.stroke();
      cx.strokeStyle = "rgba(255,255,255,.8)";
      cx.lineWidth = 2;
      cx.setLineDash([8, 10]);
      cx.lineDashOffset = -G.t * 140;
      cx.stroke();
      cx.setLineDash([]);
      cx.fillStyle = "rgba(190,235,255,.8)";
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.arc(h.x + Math.sin(G.t * 20 + i * 2) * 10, h.y + Math.cos(G.t * 17 + i * 3) * 6, 3, 0, 7);
        cx.fill();
      }
      cx.lineCap = "butt";
    }
  }
}
// ---- Wheat Farm ----
const bossy = (e) => ET[e.type].boss || ET[e.type].insane || e.type === "boss" || e.type === "king";
// Finds a good spot to grow wheat: near the gummy the farm is aiming at, covering lots of track.
function wheatSpot(t, s, e) {
  let best = null,
    bs = -1e9;
  for (let i = 0; i < 40; i++) {
    const [px, py] = posAt(Math.max(0, e.d + Math.random() * 220 - 60)),
      a = Math.random() * 6.283,
      r = 28 + Math.random() * 50,
      x = px + Math.cos(a) * r,
      y = py + Math.sin(a) * r;
    if (x < 22 || x > W - 22 || y < 22 || y > H - 22 || (x > 870 && y < 175)) continue;
    if (distToPath(x, y) < 24 || blocked(x, y)) continue;
    if (!s.anywhere && Math.hypot(x - t.x, y - t.y) > s.range) continue;
    if (G.tw.some((o) => Math.hypot(o.x - x, o.y - y) < 30) || G.wheat.some((w) => Math.hypot(w.x - x, w.y - y) < 30)) continue;
    let sc = 0;
    for (let k = 0; k < 9; k++) {
      const [qx, qy] = posAt(e.d + k * 30);
      if (Math.hypot(qx - x, qy - y) <= s.wheatRange) sc++;
    }
    for (const o of G.en) if (!o.dead && Math.hypot(o.x - x, o.y - y) <= s.wheatRange) sc += 0.5;
    if (sc > bs) {
      bs = sc;
      best = { x, y };
    }
  }
  return best;
}
function farm(t, s, dt) {
  t.wcd = (t.wcd ?? 1) - dt;
  t.tcd = (t.tcd ?? 3) - dt;
  if (s.sweepEvery) t.swp = (t.swp ?? s.sweepEvery) - dt;
  if (!G.en.some((e) => !e.dead)) return;
  if (t.wcd <= 0 && G.wheat.filter((w) => w.from === t.id).length < s.wheatMax) {
    const e = firstIn(t.x, t.y, s.anywhere ? 9999 : s.range + s.wheatRange),
      spot = e && wheatSpot(t, s, e);
    t.wcd = spot ? s.plantEvery : 0.4;
    if (spot) {
      G.wheat.push({
        x: spot.x,
        y: spot.y,
        from: t.id,
        life: s.wheatLife,
        max: s.wheatLife,
        cd: 0.3,
        dmg: s.wheatDmg,
        rate: s.wheatRate,
        range: s.wheatRange,
        splash: s.wheatSplash || 0,
        explode: s.wheatExplode || 0,
        big: !!s.sweepEvery,
        sway: Math.random() * 6,
      });
      G.fx.push({ k: "ring", x: spot.x, y: spot.y, r: 30, c: "240,210,90", life: 0.4, max: 0.4 });
      snd(500, 0.06, "triangle", 0.03, 1.5);
    }
  }
  if (s.tractorEvery && t.tcd <= 0) {
    const e = firstIn(t.x, t.y, 9999);
    if (e) {
      t.tcd = s.tractorEvery;
      const dur = Math.max(0.5, Math.hypot(e.x - t.x, e.y - t.y) / 260),
        [tx, ty] = posAt(e.d + ET[e.type].spd * gummySpeed() * dur);
      G.trk.push({ kind: "hurl", sx: t.x, sy: t.y - 10, x: t.x, y: t.y, tx, ty, t: 0, dur, dmg: s.tractorDmg, r: s.tractorR || 75 });
      snd(180, 0.12, "sawtooth", 0.04, 1.4);
    }
  }
  if (s.sweepEvery && t.swp <= 0) {
    t.swp = s.sweepEvery;
    G.trk.push({ kind: "sweep", id: G.nid++, d: PLEN, prev: PLEN, x: 0, y: 0, dmg: s.sweepDmg });
    G.fx.push({ k: "big", s: "🚜 FARM TRACTOR!", life: 1.4, max: 1.4 });
    snd(120, 0.4, "sawtooth", 0.06, 1.3);
  }
}
function farmTick(dt) {
  for (const w of G.wheat) {
    w.life -= dt;
    w.cd -= dt;
    if (w.cd <= 0) {
      let b = null;
      for (const e of G.en)
        if (!e.dead && Math.hypot(e.x - w.x, e.y - w.y) <= w.range + ET[e.type].r && (!b || e.d > b.d)) b = e;
      if (b) {
        w.cd = w.rate;
        G.fx.push({ k: "zap", c: "#ffd96a", x1: w.x, y1: w.y - 20, x2: b.x, y2: b.y, life: 0.12, max: 0.12 });
        if (w.splash) {
          for (const o of G.en) if (o !== b && !o.dead && Math.hypot(o.x - b.x, o.y - b.y) <= w.splash) hit(o, w.dmg * 0.5);
          G.fx.push({ k: "ring", x: b.x, y: b.y, r: w.splash, c: "255,210,90", life: 0.3, max: 0.3 });
        }
        hit(b, w.dmg);
      }
    }
    if (w.life <= 0 && w.explode) {
      for (const e of G.en) if (!e.dead && Math.hypot(e.x - w.x, e.y - w.y) <= 100 + ET[e.type].r) hit(e, w.explode);
      G.fx.push({ k: "ring", x: w.x, y: w.y, r: 100, c: "255,200,80", life: 0.6, max: 0.6 });
      for (let i = 0; i < 8; i++) {
        const a = Math.random() * 6.28,
          v = 60 + Math.random() * 120;
        G.fx.push({ k: "drop", x: w.x, y: w.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#ffd23f" : "#c98a44", r: 5, life: 0.7, max: 0.7 });
      }
      snd(150, 0.2, "sawtooth", 0.04, 1.5);
    }
  }
  G.wheat = G.wheat.filter((w) => w.life > 0);
  for (const k of G.trk) {
    if (k.kind === "hurl") {
      k.t += dt;
      if (k.t < k.dur) continue;
      k.done = true;
      for (const e of G.en) {
        if (e.dead || Math.hypot(e.x - k.tx, e.y - k.ty) > (k.r || 75) + ET[e.type].r) continue;
        hit(e, k.dmg);
        if (e.dead) continue;
        e.d = Math.max(0, e.d - (bossy(e) ? 10 : 45));
        [e.x, e.y] = posAt(e.d);
        if (!bossy(e) && !power(e, "noslow")) e.stunT = Math.max(e.stunT || 0, 0.5);
      }
      G.fx.push({ k: "ring", x: k.tx, y: k.ty, r: k.r || 75, c: "255,120,60", life: 0.5, max: 0.5 });
      G.shake = Math.max(G.shake, 0.25);
      snd(90, 0.15, "square", 0.05, 1.5);
    } else {
      k.prev = k.d;
      k.d -= (PLEN / 2.8) * dt;
      [k.x, k.y] = posAt(Math.max(0, k.d));
      for (const e of G.en) {
        if (e.dead || e.trk === k.id || e.d < k.d - 45 || e.d > k.prev + 45) continue;
        e.trk = k.id;
        hit(e, k.dmg);
        if (e.dead) continue;
        if (bossy(e)) e.d = Math.max(0, e.d - 160);
        else {
          e.d = Math.max(0, e.d - 40);
          if (!power(e, "noslow")) e.stunT = Math.max(e.stunT || 0, 3);
        }
        [e.x, e.y] = posAt(e.d);
        G.fx.push({ k: "ring", x: e.x, y: e.y, r: 40, c: "255,210,90", life: 0.35, max: 0.35 });
      }
      if (k.d < -60) k.done = true;
    }
  }
  G.trk = G.trk.filter((k) => !k.done);
}
// draws one little tractor facing right
function tractorShape(c) {
  c.fillStyle = "rgba(0,0,0,.25)";
  c.beginPath();
  c.ellipse(0, 12, 22, 5, 0, 0, 7);
  c.fill();
  c.fillStyle = "#d9342b";
  c.fillRect(-14, -6, 26, 12);
  c.fillRect(8, -10, 8, 6);
  c.fillStyle = "#f5e6c8";
  c.fillRect(-12, -17, 12, 11);
  c.fillStyle = "#2b2320";
  c.fillRect(-15, -17, 16, 3);
  for (const [wx, wy, wr] of [[-9, 7, 8], [11, 9, 5]]) {
    c.beginPath();
    c.arc(wx, wy, wr, 0, 7);
    c.fillStyle = "#2b2320";
    c.fill();
    c.beginPath();
    c.arc(wx, wy, wr * 0.45, 0, 7);
    c.fillStyle = "#ffd23f";
    c.fill();
  }
}
function drawWheat() {
  for (const w of G.wheat) {
    cx.save();
    cx.translate(w.x, w.y);
    cx.globalAlpha = Math.min(1, w.life / 1.2);
    if (w.big) {
      cx.fillStyle = "rgba(255,210,90,.22)";
      cx.beginPath();
      cx.arc(0, -8, 26 + Math.sin(G.t * 4 + w.sway) * 2, 0, 7);
      cx.fill();
    }
    cx.fillStyle = "rgba(0,0,0,.25)";
    cx.beginPath();
    cx.ellipse(0, 6, 17, 6, 0, 0, 7);
    cx.fill();
    cx.fillStyle = "#7a5230";
    cx.beginPath();
    cx.ellipse(0, 4, 15, 6, 0, 0, 7);
    cx.fill();
    const sw = Math.sin(G.t * 3 + w.sway) * 3;
    for (let i = -2; i <= 2; i++) {
      const tx = i * 5 + sw * (1 - Math.abs(i) * 0.15),
        ty = -20 - (2 - Math.abs(i)) * 3;
      cx.strokeStyle = "#c9a23a";
      cx.lineWidth = 2.2;
      cx.beginPath();
      cx.moveTo(i * 4, 4);
      cx.lineTo(tx, ty);
      cx.stroke();
      cx.fillStyle = w.big ? "#ffe27a" : "#f4d56a";
      for (const o of [0, 5]) {
        cx.beginPath();
        cx.ellipse(tx, ty + o, 2.6, 4.4, 0, 0, 7);
        cx.fill();
      }
    }
    cx.fillStyle = "rgba(0,0,0,.4)";
    cx.fillRect(-12, 11, 24, 3);
    cx.fillStyle = "#f4d56a";
    cx.fillRect(-12, 11, 24 * Math.max(0, w.life / w.max), 3);
    cx.restore();
  }
}
function drawTractors() {
  for (const k of G.trk) {
    cx.save();
    if (k.kind === "hurl") {
      const p = Math.min(1, k.t / k.dur);
      cx.translate(k.sx + (k.tx - k.sx) * p, k.sy + (k.ty - k.sy) * p - Math.sin(p * Math.PI) * 90);
      cx.rotate(k.t * 9);
      cx.scale(0.8, 0.8);
    } else {
      const [bx, by] = posAt(Math.max(0, k.d - 14));
      cx.translate(k.x, k.y - 6);
      cx.rotate(Math.atan2(by - k.y, bx - k.x));
      cx.scale(1.3, 1.3);
    }
    tractorShape(cx);
    cx.restore();
  }
}
// Nuclear warfare: a nuke hits the whole track.
// ---- Antarctica ----
// One Antarctica: its snowman, its hailstones, its avalanche and its iceberg.
function antarctica(t, s, dt) {
  const live = G.en.some((e) => !e.dead);
  if (s.snowman) {
    const m = (t.sm = t.sm || { cd: 0, flash: 0 });
    m.x = t.x + 40;
    m.y = t.y + 26;
    m.budd = !!s.budd;
    m.cd -= dt;
    if (m.flash > 0) m.flash -= dt;
    if (m.cd <= 0) {
      const e = firstIn(m.x, m.y, s.srange);
      if (e) {
        m.cd = s.srate;
        m.flash = 0.2;
        G.fx.push({ k: "zap", c: "#ffffff", x1: m.x, y1: m.y - 24, x2: e.x, y2: e.y, life: 0.14, max: 0.14 });
        if (s.budd) {
          // Budd throws big snowballs that splash
          for (const o of G.en)
            if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= 60 + ET[o.type].r) {
              hit(o, s.sdmg * (o === e ? 1 : 0.5));
              chill(o, s.slow);
            }
          G.fx.push({ k: "ring", x: e.x, y: e.y, r: 60, c: "230,245,255", life: 0.3, max: 0.3 });
        } else {
          hit(e, s.sdmg);
          chill(e, s.slow);
        }
        snd(900, 0.05, "triangle", 0.03, 0.7);
      }
    }
  }
  if (!live) return;
  // hail: stones fall all over the map
  if (s.hail) {
    t.hcd = (t.hcd ?? 0) - dt;
    while (t.hcd <= 0) {
      t.hcd += s.hailEvery;
      const aimed = G.en.filter((e) => !e.dead);
      const e = aimed.length && Math.random() < 0.4 ? aimed[Math.floor(Math.random() * aimed.length)] : null;
      G.hail.push({
        x: e ? e.x + (Math.random() - 0.5) * 20 : 20 + Math.random() * (W - 40),
        y: e ? e.y + (Math.random() - 0.5) * 20 : 20 + Math.random() * (H - 40),
        t: 0,
        dur: 0.6,
        dmg: s.hailDmg,
        buff: s.hailBuff,
      });
    }
  }
  // avalanche: shoves everything back, stuns, and leaves snow on the track
  if (s.avalanche) {
    t.av = (t.av ?? 10) - dt;
    if (t.av <= 0) {
      t.av = s.avalanche;
      for (const e of G.en) {
        if (e.dead) continue;
        hit(e, s.avDmg);
        if (e.dead) continue;
        e.d = Math.max(0, e.d - (bossy(e) ? 40 : 220));
        [e.x, e.y] = posAt(e.d);
        if (!power(e, "noslow")) {
          e.stunT = Math.max(e.stunT || 0, bossy(e) ? 0.6 : 2);
          e.stunCd = e.stunT + 1;
        }
      }
      for (let d = 20; d < PLEN; d += 45) {
        const [x, y] = posAt(d);
        G.ice.push({ x, y, r: 48, slow: s.avSlow, life: 10, max: 10 });
      }
      for (let i = 0; i < 80; i++)
        G.fx.push({ k: "drop", x: Math.random() * W, y: Math.random() * H, vx: 80 + Math.random() * 120, vy: 60, c: i % 2 ? "#fff" : "#cdeeff", r: 5, life: 0.9, max: 0.9 });
      G.fx.push({ k: "big", s: "🏔️ AVALANCHE!", life: 1.4, max: 1.4 });
      G.shake = Math.max(G.shake, 0.8);
      snd(70, 0.8, "sawtooth", 0.1, 0.4);
    }
  }
  // iceberg: one giant iceberg falls on the toughest gummy
  if (s.iceberg) {
    t.bg = (t.bg ?? 15) - dt;
    if (t.bg <= 0) {
      t.bg = s.iceberg;
      let target = null;
      for (const e of G.en) if (!e.dead && (!target || e.hp > target.hp)) target = e;
      if (target) {
        G.bergs.push({ x: target.x, y: target.y, t: 0, dur: 1.3, dmg: s.bergDmg, r: s.bergR, slow: s.bergSlow });
        G.fx.push({ k: "big", s: "🧊 ICEBERG!", life: 1.4, max: 1.4 });
      }
    }
  }
}
// God of Thunder: a bolt from the sky onto one gummy, with a little splash
function skyBolt(e, dmg, splash) {
  G.fx.push({ k: "zap", c: "#fff7a8", x1: e.x + (Math.random() - 0.5) * 40, y1: -10, x2: e.x, y2: e.y, life: 0.22, max: 0.22 });
  G.fx.push({ k: "ring", x: e.x, y: e.y, r: splash, c: "255,240,120", life: 0.3, max: 0.3 });
  for (const o of G.en) if (!o.dead && Math.hypot(o.x - e.x, o.y - e.y) <= splash + ET[o.type].r) hit(o, o === e ? dmg : dmg * 0.5);
}
function godThunder(t, s, dt) {
  if (s.stormUp && t.sw == null) t.sw = G.wave;
  if (t.cd > 0) return;
  const list = G.en
    .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
    .sort((a, b) => b.d - a.d);
  if (!list.length) return;
  t.cd = s.rate;
  t.flash = 0.2;
  const first = list[0];
  if (s.slash) {
    // Stormbreaker: a slash, then three bolts. 5% stronger every round.
    const mult = Math.pow(s.stormUp, Math.max(0, G.wave - t.sw)),
      a = Math.atan2(first.y - t.y, first.x - t.x);
    for (let i = 0; i < 5; i++) {
      const an = a - 0.8 + i * 0.4;
      G.fx.push({ k: "zap", c: "#ffffff", x1: t.x, y1: t.y - 12, x2: t.x + Math.cos(an) * 55, y2: t.y - 12 + Math.sin(an) * 55, life: 0.18, max: 0.18 });
    }
    const rest = list.slice(1).sort((p, q) => Math.hypot(p.x - first.x, p.y - first.y) - Math.hypot(q.x - first.x, q.y - first.y));
    for (const e of [first, ...rest.slice(0, 2)]) skyBolt(e, s.dmg * mult, 45);
  } else if (s.bolts) {
    for (const e of list.slice(0, s.bolts)) skyBolt(e, s.dmg, 50);
  } else {
    G.fx.push({ k: "zap", c: "#fff7a8", x1: t.x, y1: t.y - 12, x2: first.x, y2: first.y, life: 0.15, max: 0.15 });
    hit(first, s.dmg);
  }
  snd(300 + Math.random() * 200, 0.08, "sawtooth", 0.04, 0.5);
}
// The Tornado replaces the Milk Flood. Bosses go back to the start, regular gummies are wiped out.
function tornado(s) {
  G.milk = modeKey === "sandbox" ? 3 : s.tornadoWait * (1 - perk("milk"));
  for (const e of [...G.en]) {
    if (e.dead) continue;
    if (bossy(e)) {
      if (s.bossHalf) e.hp /= 2;
      e.d = 0;
      [e.x, e.y] = posAt(0);
      e.stunT = Math.max(e.stunT || 0, 0.6);
    } else {
      e.shieldT = 0;
      hit(e, 1e15);
    }
  }
  for (let d = 20; d < PLEN; d += 60) {
    const [x, y] = posAt(d);
    G.fx.push({ k: "ring", x, y, r: 46, c: "200,215,255", life: 0.8, max: 0.8 });
    G.fx.push({ k: "zap", c: "#fff7a8", x1: x + (Math.random() - 0.5) * 40, y1: -10, x2: x, y2: y, life: 0.3, max: 0.3 });
  }
  G.fx.push({ k: "big", s: "🌪️ TORNADO!", life: 1.4, max: 1.4 });
  G.shake = 0.8;
  snd(110, 0.8, "sawtooth", 0.1, 3);
}
// Everything Antarctica drops from the sky, and the snow it leaves behind.
function antarcticaTick(dt) {
  for (const t of G.tw) if (t.hailT > 0) t.hailT -= dt;
  for (const h of G.hail) {
    h.t += dt;
    if (h.t < h.dur) continue;
    h.done = true;
    for (const e of G.en)
      if (!e.dead && Math.hypot(e.x - h.x, e.y - h.y) <= 50 + ET[e.type].r) hit(e, h.dmg);
    for (const o of G.tw) if (Math.hypot(o.x - h.x, o.y - h.y) <= 30) o.hailT = h.buff;
    G.fx.push({ k: "ring", x: h.x, y: h.y, r: 50, c: "200,235,255", life: 0.3, max: 0.3 });
  }
  G.hail = G.hail.filter((h) => !h.done);
  for (const b of G.bergs) {
    b.t += dt;
    if (b.t < b.dur) continue;
    b.done = true;
    for (const e of G.en) {
      if (e.dead || Math.hypot(e.x - b.x, e.y - b.y) > b.r + ET[e.type].r) continue;
      hit(e, b.dmg);
      if (e.dead || power(e, "noslow")) continue;
      e.stunT = Math.max(e.stunT || 0, bossy(e) ? 1.5 : 4);
      e.stunCd = e.stunT + 1;
    }
    // the ice stays for ever
    if (G.ice.filter((p) => p.life > 1e8).length >= 6) G.ice.splice(G.ice.findIndex((p) => p.life > 1e8), 1);
    G.ice.push({ x: b.x, y: b.y, r: b.r, slow: b.slow, life: 1e9, max: 1e9 });
    G.fx.push({ k: "ring", x: b.x, y: b.y, r: b.r, c: "190,235,255", life: 0.8, max: 0.8 });
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * 6.28,
        v = 80 + Math.random() * 200;
      G.fx.push({ k: "drop", star: true, x: b.x, y: b.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#ffffff" : "#9fdcff", r: 6, life: 0.9, max: 0.9 });
    }
    G.shake = Math.max(G.shake, 1.2);
    snd(50, 1, "sawtooth", 0.15, 0.3);
  }
  G.bergs = G.bergs.filter((b) => !b.done);
  for (const p of G.ice) {
    p.life -= dt;
    for (const e of G.en) {
      if (e.dead || power(e, "noslow") || Math.hypot(e.x - p.x, e.y - p.y) > p.r + ET[e.type].r) continue;
      if (!(e.slowT > 0) || p.slow < e.slowF) e.slowF = p.slow;
      e.slowT = Math.max(e.slowT || 0, 0.4);
    }
  }
  G.ice = G.ice.filter((p) => p.life > 0);
}
function drawAntarctica() {
  for (const p of G.ice || []) {
    const a = Math.min(1, p.life / 1.5);
    cx.globalAlpha = 0.6 * a;
    cx.fillStyle = "#d8f1ff";
    cx.beginPath();
    cx.ellipse(p.x, p.y, p.r, p.r * 0.62, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 0.7 * a;
    cx.fillStyle = "#ffffff";
    cx.beginPath();
    cx.ellipse(p.x - p.r * 0.2, p.y - p.r * 0.1, p.r * 0.5, p.r * 0.2, 0, 0, 7);
    cx.fill();
  }
  cx.globalAlpha = 1;
}
// the things that fall from the sky are drawn above the gadgets
function drawSky() {
  for (const h of G.hail || []) {
    const k = h.t / h.dur;
    cx.globalAlpha = 0.5;
    cx.fillStyle = "#000";
    cx.beginPath();
    cx.ellipse(h.x, h.y + 4, 8 * k, 3 * k, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 1;
    cx.fillStyle = "#ffffff";
    cx.strokeStyle = "#8fd3ff";
    cx.beginPath();
    cx.arc(h.x, h.y - (1 - k) * 160, 5, 0, 7);
    cx.fill();
    cx.stroke();
  }
  for (const b of G.bergs || []) {
    const k = b.t / b.dur;
    cx.globalAlpha = 0.25 + 0.3 * k;
    cx.fillStyle = "#000";
    cx.beginPath();
    cx.ellipse(b.x, b.y, b.r * k, b.r * 0.6 * k, 0, 0, 7);
    cx.fill();
    cx.globalAlpha = 1;
    const y = b.y - (1 - k * k) * 420;
    cx.fillStyle = "#cdeeff";
    cx.beginPath();
    cx.moveTo(b.x - 70, y);
    cx.lineTo(b.x - 30, y - 90);
    cx.lineTo(b.x - 5, y - 55);
    cx.lineTo(b.x + 25, y - 120);
    cx.lineTo(b.x + 70, y);
    cx.closePath();
    cx.fill();
    cx.fillStyle = "#ffffff";
    cx.beginPath();
    cx.moveTo(b.x - 30, y - 90);
    cx.lineTo(b.x - 5, y - 55);
    cx.lineTo(b.x - 20, y);
    cx.closePath();
    cx.fill();
  }
  cx.globalAlpha = 1;
}
function drawSnowman(t) {
  const m = t.sm;
  if (!m || m.x === undefined) return;
  const k = m.budd ? 1.35 : 1;
  cx.save();
  cx.translate(m.x, m.y);
  cx.scale(k, k);
  cx.fillStyle = "rgba(0,0,0,.2)";
  cx.beginPath();
  cx.ellipse(0, 12, 14, 5, 0, 0, 7);
  cx.fill();
  for (const [y, r] of [[4, 11], [-10, 8.5], [-22, 6.5]]) {
    cx.fillStyle = "#ffffff";
    cx.strokeStyle = "#a9cfe8";
    cx.beginPath();
    cx.arc(0, y, r, 0, 7);
    cx.fill();
    cx.stroke();
  }
  cx.fillStyle = "#2b2320";
  cx.fillRect(-3, -25, 2, 2);
  cx.fillRect(2, -25, 2, 2);
  cx.fillStyle = "#ff8a1f";
  cx.beginPath();
  cx.moveTo(0, -22);
  cx.lineTo(8 + (m.flash > 0 ? 4 : 0), -21);
  cx.lineTo(0, -20);
  cx.fill();
  cx.strokeStyle = "#6b4a2b";
  cx.lineWidth = 2;
  cx.beginPath();
  cx.moveTo(-8, -10);
  cx.lineTo(-17, m.flash > 0 ? -20 : -14);
  cx.moveTo(8, -10);
  cx.lineTo(17, m.flash > 0 ? -20 : -14);
  cx.stroke();
  if (m.budd) {
    // Budd has a top hat and a red scarf
    cx.fillStyle = "#2b2320";
    cx.fillRect(-7, -33, 14, 3);
    cx.fillRect(-4.5, -42, 9, 10);
    cx.fillStyle = "#e2352b";
    cx.fillRect(-8, -16, 16, 3);
    cx.fillRect(4, -16, 4, 9);
  }
  cx.restore();
}
function nuke(t, s, dt) {
  if (t.nuke > 0) t.nuke -= dt;
  if (t.nuke > 0 || !G.en.some((e) => !e.dead)) return;
  t.nuke = s.nukeEvery;
  for (const e of G.en) {
    if (e.dead) continue;
    poison(e, s.toxic, s.weak, 6);
    hit(e, s.nukeDmg);
  }
  for (let d = 20; d < PLEN; d += 70) {
    const [x, y] = posAt(d);
    G.fx.push({ k: "ring", x, y, r: 60, c: "160,255,60", life: 0.9, max: 0.9 });
    waste(x, y, s.toxic, s.weak);
    for (let i = 0; i < 4; i++) {
      const a = Math.random() * 6.28,
        v = 60 + Math.random() * 140;
      G.fx.push({ k: "drop", x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#ffd23f" : "#8dff2f", r: 5, life: 0.8, max: 0.8 });
    }
  }
  G.fx.push({ k: "big", s: "☢️ NUKE! ☢️", life: 1.4, max: 1.4 });
  G.shake = 1;
  snd(60, 1, "sawtooth", 0.14, 0.3);
}
// A laser line that can bounce off the walls. Gives back its straight pieces.
function laserPath(x, y, ang, bounces, length) {
  const lines = [];
  let dx = Math.cos(ang),
    dy = Math.sin(ang);
  for (let i = 0; i <= bounces; i++) {
    const tx = dx > 0 ? (W - x) / dx : dx < 0 ? -x / dx : 1e9,
      ty = dy > 0 ? (H - y) / dy : dy < 0 ? -y / dy : 1e9,
      d = Math.max(0, Math.min(tx, ty, length || 1e9)),
      nx = x + dx * d,
      ny = y + dy * d;
    lines.push([x, y, nx, ny]);
    if (length) break;
    if (tx <= ty) dx = -dx;
    if (ty <= tx) dy = -dy;
    x = nx;
    y = ny;
  }
  return lines;
}
// Every gummy touching those lines, up to a limit.
function onLines(lines, limit, wide) {
  const found = new Set();
  for (const [x1, y1, x2, y2] of lines) {
    const l = Math.hypot(x2 - x1, y2 - y1) || 1,
      dx = (x2 - x1) / l,
      dy = (y2 - y1) / l;
    for (const e of G.en) {
      if (e.dead || found.size >= limit) continue;
      const along = (e.x - x1) * dx + (e.y - y1) * dy,
        side = Math.abs((e.y - y1) * dx - (e.x - x1) * dy);
      if (along > 0 && along < l && side < ET[e.type].r + wide) found.add(e);
    }
  }
  return found;
}
// TWEAK ME: the Laser Pointer was too strong, so every laser hit does 30% less. 1 means no nerf.
const LASER_NERF = 0.7;
function laserHit(e, s, dmg) {
  dmg *= LASER_NERF;
  let soaked = false;
  if (s.wet) {
    soaked = e.wetT > 0;
    wet(e, s.slow);
    if (soaked) dmg *= s.wetBonus;
  } else if (s.slow) chill(e, s.slow);
  if (s.pull && !power(e, "noslow")) {
    // Undertow: the beam drags the gummy backwards
    e.d = Math.max(0, e.d - s.pull * (ET[e.type].boss ? 0.4 : 1));
    [e.x, e.y] = posAt(e.d);
  }
  if (s.flood) addPuddle(e.x, e.y, s.flood);
  if (s.refract && soaked) {
    // Refraction: a soaked gummy bends the beam on to the closest other gummy
    let best = null,
      bd = 160;
    for (const o of G.en) {
      const d = Math.hypot(o.x - e.x, o.y - e.y);
      if (!o.dead && o !== e && d < bd) {
        bd = d;
        best = o;
      }
    }
    if (best) {
      G.fx.push({ k: "zap", c: "#35b8ff", x1: e.x, y1: e.y, x2: best.x, y2: best.y, life: 0.1, max: 0.1 });
      wet(best, s.slow);
      hit(best, dmg * 0.7);
    }
  }
  if (s.shatter && e.stunT > 0) dmg *= s.shatter; // frozen gummies shatter
  if (s.stunChance && !power(e, "noslow") && !(e.stunCd > 0) && Math.random() < s.stunChance) {
    e.stunT = 0.8;
    e.stunCd = 3;
  }
  if (!s.slow && !s.wet) e.shockT = 0.6; // electric laser: shocked gummies can combo!
  ignite(e, s.burn);
  hit(e, dmg);
}
function laserPointer(t, s) {
  // Demolition demise: lava over the whole track
  if (s.demise && !(t.demise > G.t) && G.en.some((e) => !e.dead)) {
    t.demise = G.t + 4;
    for (let d = 20; d < PLEN; d += 55) {
      const [x, y] = posAt(d);
      puddle(x, y, s.demise, 4.2);
    }
    G.shake = Math.max(G.shake, 0.4);
    snd(70, 0.7, "sawtooth", 0.09, 0.5);
  }
  const list = G.en
    .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
    .sort((a, b) => b.d - a.d);
  if (!list.length) {
    t.hot = 0;
    t.lock = null;
    return;
  }
  t.cd = s.rate;
  // staying on the same gummy heats the beam up
  t.hot = t.lock === list[0].id ? (t.hot || 0) + s.rate : 0;
  t.lock = list[0].id;
  t.ang = Math.atan2(list[0].y - t.y, list[0].x - t.x);
  const boost = Math.min(s.heat, 1 + t.hot * 1.5),
    ray = (x1, y1, x2, y2, width, color) =>
      G.fx.push({ k: "ray", x1, y1, x2, y2, width, color, life: s.rate + 0.02, max: s.rate + 0.02 });
  const shoot = (lines, limit, width, color) => {
    for (const l of lines) ray(...l, width, color);
    return onLines(lines, limit, width);
  };
  if (s.directions && s.oneBeam) {
    // Rainbow Ray: all the beams squeeze into ONE giant rainbow beam
    const lines = laserPath(t.x, t.y, t.ang, s.bounces),
      RB = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
    RB.forEach((c, i) => {
      for (const l of lines) ray(...l, 14 - i * 2, c);
    });
    for (const e of onLines(lines, 99, 12)) laserHit(e, s, s.dmg);
  } else if (s.directions) {
    // Laser frenzy: every direction, all bouncing
    t.spin = (t.spin || 0) + 0.045;
    const struck = new Set();
    for (let i = 0; i < s.directions; i++) {
      const lines = laserPath(t.x, t.y, t.spin + (i * 6.283) / s.directions, s.bounces);
      for (const e of shoot(lines, 99, 3, s.color2 ? (i % 2 ? s.color2 : s.color) : i % 2 ? "#ff2b4e" : "#ff4fd8")) struck.add(e);
    }
    for (const e of struck) laserHit(e, s, s.dmg);
  } else if (s.bounces) {
    for (const target of list.slice(0, s.beams)) {
      const lines = laserPath(t.x, t.y, Math.atan2(target.y - t.y, target.x - t.x), s.bounces);
      for (const e of shoot(lines, s.pierce, 3, "#35e0ff")) laserHit(e, s, s.dmg);
    }
  } else if (s.endlessPierce) {
    // Fire ray: three lasers join into one giant beam
    const fx = t.x + Math.cos(t.ang) * 42,
      fy = t.y + Math.sin(t.ang) * 42;
    for (const turn of [-2.2, 0, 2.2])
      ray(t.x + Math.cos(t.ang + turn) * 26, t.y + Math.sin(t.ang + turn) * 26, fx, fy, 3, "#ffb02e");
    const lines = laserPath(fx, fy, t.ang, 0);
    for (const e of shoot(lines, 999, 6 + boost * 1.5, "#ff6a1f")) laserHit(e, s, s.dmg * boost);
    G.fx.push({ k: "drop", x: fx, y: fy, vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, c: "#ffd23f", r: 4, life: 0.3, max: 0.3 });
  } else {
    list.slice(0, s.beams).forEach((e, i) => {
      // auto lasers fire from little drones beside the pointer
      const a = G.t * 2 + i * 3.14,
        x = i ? t.x + Math.cos(a) * 30 : t.x,
        y = i ? t.y + Math.sin(a) * 22 : t.y - 4;
      ray(x, y, e.x, e.y, 1 + boost * 0.7, s.color || "#ff2b4e");
      laserHit(e, s, s.dmg * boost);
    });
  }
  snd(1500 + boost * 80, 0.04, "sine", 0.012, 1.1);
}
// which gummy a gadget goes for (the Aim button changes it)
const AIMS = ["first", "last", "strong", "weak"],
  AIM_NAMES = { first: "First", last: "Last", strong: "Strongest", weak: "Weakest" };
let AIM = "first";
const better = (e, b) => (AIM === "last" ? e.d < b.d : AIM === "strong" ? e.hp > b.hp : AIM === "weak" ? e.hp < b.hp : e.d > b.d);
function firstIn(x, y, r) {
  let b = null;
  for (const e of G.en) {
    if (e.dead) continue;
    if (
      Math.hypot(e.x - x, e.y - y) <= r + ET[e.type].r &&
      (!b || better(e, b))
    )
      b = e;
  }
  return b;
}
// Sandbox never runs out. One Cookie can never get a second cookie.
// coins for everybody (co-op players both get paid when a gummy pops)
const payAll = (n) => {
  if (G.pc) {
    G.pc[0] += n;
    G.pc[1] += n;
  } else G.coins += n;
};
const PLAYER = [
  { name: "Player 1", c: "#3b82f6", e: "🟦" },
  { name: "Player 2", c: "#ef4444", e: "🟥" },
];
function modeRules() {
  if (modeKey === "sandbox") {
    if (G.pc) G.pc = [MODES.sandbox.coins, MODES.sandbox.coins];
    else G.coins = MODES.sandbox.coins;
    G.lives = MODES.sandbox.cookies;
  }
  if (modeKey === "one") G.lives = Math.min(1, G.lives);
}
function update(dt) {
  modeRules();
  G.t += dt;
  skillTick(dt);
  if (G.sched && G.sched.length) {
    const due = G.sched.filter((j) => G.t >= j.at);
    G.sched = G.sched.filter((j) => G.t < j.at);
    for (const j of due) j.fn();
  }
  // free Pepper Shakers run out of time
  if (G.tw.some((t) => t.temp > 0)) {
    for (const t of G.tw) if (t.temp > 0) t.temp -= dt;
    if (G.tw.some((t) => t.temp !== undefined && t.temp <= 0)) {
      if (G.sel && G.sel.temp !== undefined && G.sel.temp <= 0) G.sel = null;
      G.tw = G.tw.filter((t) => !(t.temp !== undefined && t.temp <= 0));
    }
  }
  if (G.shake > 0) G.shake -= dt;
  if (!G.running && G.autoT > 0) {
    G.autoT -= dt;
    if (G.autoT <= 0) startWave();
  }
  if (G.running) {
    G.spawnT += dt;
    if (G.milk > 0) G.milk -= dt;
    while (G.queue.length && G.queue[0].at <= G.spawnT) {
      const type = G.queue.shift().type;
      G.en.push(mk(type, 0));
      if (ET[type].bandit) stealGadget(G.en[G.en.length - 1]);
      if (ET[type].boss) {
        G.fx.push({ k: "big", s: ET[type].boss + "!", life: 1.8, max: 1.8 });
        roar(type === "omega" ? 2 : 1);
      }
    }
  }
  // Ice Age slows every gummy on the whole map.
  const iceAge = Math.max(0, ...G.tw.map((t) => st(t).iceAge || 0));
  // Magnetized gummies drift towards the middle of all the magnetized gummies
  let magSum = 0,
    magN = 0;
  for (const e of G.en)
    if (!e.dead && e.magT > 0) {
      magSum += e.d;
      magN++;
    }
  G.magMean = magN > 1 ? magSum / magN : undefined;
  for (const e of G.en) {
    if (e.dead) continue;
    const T = ET[e.type];
    // Sour gummies grow their health back, unless they are on fire.
    if (T.regen && !e.fried && !(e.burnT > 0) && e.hp < e.max)
      e.hp = Math.min(e.max, e.hp + T.regen * G.hpMul * dt);
    if (e.shieldT > 0) e.shieldT -= dt;
    if (e.burnT > 0) {
      e.burnT -= dt;
      if (!(e.shieldT > 0)) e.hp -= e.burnD * dt;
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
      if (G.spread) {
        // Chili Oil: fire spreads to gummies right next to a burning one
        e.spreadCd = (e.spreadCd || 0) - dt;
        if (e.spreadCd <= 0) {
          e.spreadCd = 0.6;
          for (const o of G.en) if (!o.dead && o !== e && !(o.burnT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= G.spread + ET[o.type].r) ignite(o, e.burnD * 0.8, 2.5);
        }
      }
    }
    let f = 1;
    if (e.slowT > 0) {
      e.slowT -= dt;
      f = e.slowF;
    }
    if (e.stunCd > 0) e.stunCd -= dt;
    if (e.wetT > 0) e.wetT -= dt;
    if (e.shockT > 0) e.shockT -= dt;
    if (e.windT > 0) e.windT -= dt;
    if (e.freezeCd > 0) e.freezeCd -= dt;
    if (e.stkT > 0) e.stkT -= dt;
    if (G.shatterPt && e.stunT > 0 && e.hp < e.max * G.shatterPt && !ET[e.type].boss) {
      // Shatter Point: a frozen gummy that is nearly dead shatters
      G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "💎 SHATTER!", life: 0.7, max: 0.7 });
      kill(e);
      continue;
    }
    if (G.thawBurst && e.wasFrozen && !(e.stunT > 0)) {
      // Thaw Burst: a gummy that thaws out bursts in sleet
      e.wasFrozen = false;
      G.fx.push({ k: "ring", x: e.x, y: e.y, r: 100, c: "190,230,255", life: 0.35, max: 0.35 });
      for (const o of G.en)
        if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 100 + ET[o.type].r) {
          wet(o, 0.6);
          hit(o, G.thawBurst);
        }
    }
    if (G.wetSpread && e.wetT > 0) {
      // Drench: soaked gummies soak the gummies next to them
      e.wsCd = (e.wsCd || 0) - dt;
      if (e.wsCd <= 0) {
        e.wsCd = 0.5;
        for (const o of G.en) if (!o.dead && o !== e && !(o.wetT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= G.wetSpread + ET[o.type].r) wet(o, e.slowF || 0.7);
      }
    }
    if (G.coldSpread && e.slowT > 0) {
      // Cold Spread: slowed gummies slow the gummies next to them
      e.csCd = (e.csCd || 0) - dt;
      if (e.csCd <= 0) {
        e.csCd = 0.5;
        for (const o of G.en) if (!o.dead && o !== e && !(o.slowT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= G.coldSpread + ET[o.type].r) chill(o, Math.min(0.8, e.slowF || 0.7));
      }
    }
    if (G.chainFreeze && e.stunT > 0 && !(e.cfCd > 0)) {
      // Chain Freeze: the cold jumps to the closest gummy
      e.cfCd = 5;
      let best = null,
        bd = 130;
      for (const o of G.en) {
        const d = Math.hypot(o.x - e.x, o.y - e.y);
        if (!o.dead && o !== e && !(o.stunT > 0) && !power(o, "noslow") && d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best) {
        best.stunT = Math.max(best.stunT || 0, 1);
        G.fx.push({ k: "zap", c: "#bfe9ff", x1: e.x, y1: e.y, x2: best.x, y2: best.y, life: 0.3, max: 0.3 });
      }
    } else if (e.cfCd > 0) e.cfCd -= dt;
    if (e.magT > 0) {
      e.magT -= dt;
      if (G.magMean !== undefined && !power(e, "noslow")) {
        e.d += (G.magMean - e.d) * Math.min(1, 0.8 * dt);
        [e.x, e.y] = posAt(e.d);
      }
    }
    if (G.rewind) {
      // Time Rewind: remember where every gummy was
      e.histT = (e.histT || 0) - dt;
      if (e.histT <= 0) {
        e.histT = 0.25;
        (e.hist = e.hist || []).push(e.d);
        if (e.hist.length > 12) e.hist.shift();
      }
    }
    if (e.zapT > 0 && !(e.shieldT > 0)) {
      e.zapT -= dt;
      e.hp -= e.zapD * dt; // Electrocute
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
    }
    if (G.boil && e.wetT > 0 && !(e.shieldT > 0)) {
      e.hp -= G.boil * dt; // Boiling Point: soaked gummies boil
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
    }
    if (e.stunT > 0) {
      e.stunT -= dt;
      f = 0;
      if (G.thawBurst) e.wasFrozen = true;
      if (e.stunT <= 0 && e.thaw) {
        // Thermal Shock: thawing out hurts
        G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "💥 THAW!", life: 0.7, max: 0.7 });
        const th = e.thaw;
        e.thaw = 0;
        hit(e, th);
      }
    }
    if (e.flash > 0) e.flash -= dt;
    if (e.meltT > 0) e.meltT -= dt;
    if (e.goldT > 0) e.goldT -= dt;
    sickTick(e, dt);
    if (T.thief) thiefTick(e, dt);
    if (e.hp <= 0 && e.sickT > 0) {
      kill(e);
      continue;
    }
    reactions(e);
    if (e.toxT > 0) {
      e.toxT -= dt;
      if (!(e.shieldT > 0)) e.hp -= e.toxD * dt;
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
    }
    if (e.type === "omega" && !e.rage && e.hp < e.max * 0.5) {
      e.rage = true; // phase 2: faster, angrier, calls more friends
      e.shieldT = 3;
      G.fx.push({ k: "big", s: "OMEGA IS ENRAGED!", life: 2, max: 2 });
      for (let i = 0; i < 3; i++) G.fx.push({ k: "ring", x: e.x, y: e.y, r: 160 + i * 90, c: "255,43,43", life: 0.7 + i * 0.2, max: 0.7 + i * 0.2 });
      G.shake = 1;
      roar(2);
    }
    // boss special powers. Frozen or deep fried bosses can't use them.
    if (T.every && !e.fried && f > 0) {
      e.abT = (e.abT || 0) + dt;
      if (e.abT >= T.every / (e.rage ? 2 : 1)) {
        e.abT = 0;
        if (e.type === "queen") {
          G.add.push(
            mk("red", Math.max(0, e.d - 20)),
            mk("red", Math.max(0, e.d - 36)),
          );
          G.fx.push({
            k: "flash",
            x: e.x,
            y: e.y,
            r: 55,
            c: T.col,
            life: 0.3,
            max: 0.3,
          });
        }
        if (e.type === "omega") {
          G.add.push(mk("phantom", Math.max(0, e.d - 20)), mk("glitch", Math.max(0, e.d - 45)));
  if (e.rage) G.add.push(mk("phantom", Math.max(0, e.d - 70)), mk("glitch", Math.max(0, e.d - 90)));
          G.fx.push({ k: "ring", x: e.x, y: e.y, r: 140, c: "180,107,255", life: 0.6, max: 0.6 });
        }
        if (T.jump && e.d + T.jump < PLEN - 60) {
          G.fx.push({
            k: "flash",
            x: e.x,
            y: e.y,
            r: 60,
            c: "#c9a8ff",
            life: 0.35,
            max: 0.35,
          });
          e.d += T.jump;
          snd(500, 0.2, "sine", 0.06, 3);
        }
        if (T.shield) {
          e.shieldT = T.shield;
          snd(260, 0.25, "sine", 0.06, 2);
        }
      }
    }
    e.d += T.spd * gummySpeed() * f * (e.dizzyT > 0 ? -0.6 : 1) * (T.boss && perk("fright") ? 0.75 : 1) * (1 - iceAge) * (e.rage ? 1.5 : 1) * dt;
    if (e.dizzyT > 0 && e.d < 0) e.d = 0;
    const [x, y] = posAt(e.d);
    if (Math.abs(x - e.x) > 0.01) e.dx = Math.sign(x - e.x);
    e.x = x;
    e.y = y;
    if (e.d >= PLEN) {
      e.dead = true;
      if (e.sack) G.fx.push({ k: "txt", x: e.x - 60, y: e.y - 30, s: "😭 They got away with $" + e.sack, life: 1.8, max: 1.8 });
      let lostNow = Math.round((e.type === "boss" && G.wave <= 10 ? FIRST_BOSS_LEAK : T.leak) * (G.mb ? G.mb.leak || 1 : 1));
      if (perk("ironjar")) lostNow = Math.max(1, Math.round(lostNow * 0.6));
      if (perk("lid") && (G.freeLeaks || 0) > 0 && lostNow > 0) {
        G.freeLeaks--;
        lostNow = 0;
        G.fx.push({ k: "txt", x: e.x - 40, y: e.y - 30, s: "🫙 Jar Lid saved you!", life: 1.2, max: 1.2 });
      }
      G.lives -= lostNow;
      G.lost = (G.lost || 0) + lostNow;
      G.shake = 0.25;
      buzz(40);
      snd(140, 0.25, "sawtooth", 0.08, 0.5);
      if (G.lives <= 0 && !G.over && perk("second") && !G.usedSecond) {
        G.usedSecond = true;
        G.lives = modeKey === "one" ? 1 : 25;
        G.fx.push({ k: "big", s: "😇 SECOND CHANCE!", life: 2.5, max: 2.5 });
      }
      if (G.lives <= 0 && !G.over) {
        clearSave();
        saveStats();
        checkUnlocks();
        G.over = true;
        G.running = false;
        show(
          "The jar is empty",
          (G.pot ? "💥 Your $" + G.pot + " pot is GONE. " : "") + "The gummies got every last cookie. You held out to wave " +
            G.wave +
            ". Best so far: wave " +
            best +
            ".",
          "Try again",
        );
      }
    }
  }
  for (const w of G.waste) {
    w.life -= dt;
    for (const e of G.en)
      if (!e.dead && Math.hypot(e.x - w.x, e.y - w.y) <= w.r + ET[e.type].r)
        poison(e, w.dps, w.weak, 1);
  }
  G.waste = G.waste.filter((w) => w.life > 0);
  farmTick(dt);
  puddleTick(dt);
  orbTick(dt);
  antarcticaTick(dt);
  for (const l of G.lava) {
    l.life -= dt;
    for (const e of G.en)
      if (!e.dead && Math.hypot(e.x - l.x, e.y - l.y) <= l.r + ET[e.type].r)
        ignite(e, l.dps, 0.3);
  }
  G.lava = G.lava.filter((l) => l.life > 0);
  const stats = G.tw.map((o) => [o, st(o)]),
    forges = stats.filter(([, s]) => s.forge),
    haste = (1 + Math.max(0, ...stats.map(([, s]) => s.haste || 0))) * (G.mb ? G.mb.speed : 1);
  G.amp = Math.max(0, ...stats.map(([, s]) => s.amp || 0));
  G.spread = Math.max(0, ...stats.map(([, s]) => s.spread || 0));
  G.wetAmp = Math.max(0, ...stats.map(([, s]) => s.wetAmp || 0));
  G.boil = Math.max(0, ...stats.map(([, s]) => s.boil || 0));
  G.coldSpread = Math.max(0, ...stats.map(([, s]) => s.coldSpread || 0));
  G.wetSpread = Math.max(0, ...stats.map(([, s]) => s.wetSpread || 0));
  G.freezeTime = Math.max(0, ...stats.map(([, s]) => s.freezeTime || 0));
  G.noFreezeCd = stats.some(([, s]) => s.noFreezeCd);
  G.thawBurst = Math.max(0, ...stats.map(([, s]) => s.thawBurst || 0));
  G.conduct = Math.max(0, ...stats.map(([, s]) => s.conduct || 0));
  G.forkLoot = stats.some(([, s]) => s.forkLoot);
  G.iceLink = Math.max(0, ...stats.map(([, s]) => s.iceLink || 0));
  G.rewind = Math.max(0, ...stats.map(([, s]) => s.rewind || 0));
  G.shatterFreeze = Math.max(0, ...stats.map(([, s]) => s.shatterFreeze || 0));
  G.shatterPt = Math.max(0, ...stats.map(([, s]) => s.shatterPt || 0));
  G.chainFreeze = stats.some(([, s]) => s.chainFreeze);
  G.backdraft = Math.max(0, ...stats.map(([, s]) => s.backdraft || 0));
  for (const o of G.tw) if (o.parts) odyTick(o, dt);
  for (const t of G.tw.flatMap((o) => (o.parts ? subsOf(o) : [o]))) {
    if (G.pc) G.turn = t.owner || 0; // coins a gadget earns go to ITS owner
    if (t.hush || t.stolen) continue;
    const s = st(t);
    applyCombos(t, s);
    AIM = t.target || "first";
    // a Fiery Forge gives nearby gadgets burning attacks
    if (!s.forge)
      for (const [o, f] of forges)
        if (Math.hypot(o.x - t.x, o.y - t.y) <= f.range) {
          s.burn = Math.max(s.burn || 0, f.burn);
          s.hot = true;
        }
    // witch smoothies buff the gadgets around the Blend-o-Tron
    for (const w of G.tw)
      if (w.juice > 0 && w.type === "megablender" && w.path !== "chop" && Math.hypot(w.x - t.x, w.y - t.y) <= 200) {
        if (s.dmg) s.dmg *= 1 + 0.05 * w.juice;
        if (s.rate) s.rate /= 1 + 0.02 * w.juice;
        break;
      }
    if (t.juice > 0) t.juice = Math.max(0, t.juice - 0.4 * dt);
    t.cd -= dt * haste;
    if (t.flash > 0) t.flash -= dt;
    if (s.t5) t5Tick(t, s, dt);
    // Bakeries only bake while a wave is running.
    if ((s.income || s.cookies) && G.running) {
      t.icd = (t.icd || s.every || 3) - dt;
      if (t.icd <= 0) {
        t.icd = s.every || 3;
        G.coins += (s.income || 0) * moneyMult();
        G.lives += s.cookies || 0;
        G.fx.push({
          k: "txt",
          x: t.x,
          y: t.y - 30,
          s: s.cookies ? "+" + s.cookies + " cookie" : "+" + s.income,
          life: 0.9,
          max: 0.9,
        });
      }
    }
    if (s.forge) {
      fieryForge(t, s, dt);
      continue;
    }
    if (s.hailEvery) hailstorm(t, s, dt);
    if (s.nukeEvery) nuke(t, s, dt);
    if (t.type === "antarctica") antarctica(t, s, dt);
    if (t.type === "godthunder") {
      godThunder(t, s, dt);
      continue;
    }
    if (t.type === "immobilizer") {
      immobTick(t, s, dt);
      continue;
    }
    if (t.type === "sink") {
      hose(t, s, dt);
      continue;
    }
    if (t.type === "wheatfarm") {
      farm(t, s, dt);
      continue;
    }
    if (s.beam) {
      plasmaBeam(t, s, dt);
      continue;
    }
    if (s.sideRate) {
      t.scd = (t.scd || 0) - dt;
      const e = t.scd <= 0 && firstIn(t.x, t.y, s.range);
      if (e) {
        t.scd = s.sideRate;
        for (const dx of [-34, 34])
          G.pr.push({
            k: "pel",
            kind: "pepper",
            x: t.x + dx,
            y: t.y,
            tg: e,
            ang: Math.atan2(e.y - t.y, e.x - t.x - dx),
            pierce: 2,
            burn: s.hot || s.sideFire ? s.burn : 0,
            tint: s.sideFire ? "#ff6a1f" : undefined,
            dmg: s.sideDmg,
            hits: new Set(),
            life: 1,
          });
      }
    }
    // Piggy Bank Heist: rob every gummy on the map
    if (s.heist && G.running && G.en.length) {
      t.hecd = (t.hecd === undefined ? s.heist * 0.5 : t.hecd) - dt;
      if (t.hecd <= 0) {
        t.hecd = s.heist;
        G.fx.push({ k: "big", s: "🐷 HEIST!", life: 1, max: 1 });
        let robbedN = 0,
          total = 0;
        for (const e of G.en) {
          if (e.dead || e.robbed) continue;
          e.robbed = true;
          robbedN++;
          const loot = Math.round(s.steal * moneyMult() * (MAPS[mapKey].coins || 1));
          G.coins += loot;
          total += loot;
          if (s.cookieEvery && (t.robbed = (t.robbed || 0) + 1) >= s.cookieEvery) {
            t.robbed = 0;
            G.lives++;
          }
        }
        if (robbedN) G.fx.push({ k: "txt", x: t.x, y: t.y - 40, s: "+$" + total, life: 1.2, max: 1.2 });
      }
    }
    // Magnetic Drag: the magnet keeps dragging every gummy in reach backwards
    if (s.drag && G.running)
      for (const e of G.en)
        if (!e.dead && !power(e, "noslow") && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r) {
          e.d = Math.max(0, e.d - s.drag * dt * (ET[e.type].boss ? 0.4 : 1));
          [e.x, e.y] = posAt(e.d);
        }
    // Time Rewind: every gummy on the map jumps back to where it was a few seconds ago
    if (s.rewind && G.running && G.en.length) {
      t.rwcd = (t.rwcd === undefined ? s.rewind * 0.5 : t.rwcd) - dt;
      if (t.rwcd <= 0) {
        t.rwcd = s.rewind;
        G.fx.push({ k: "big", s: "⏪ TIME REWIND!", life: 1, max: 1 });
        G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "255,47,94", life: 0.7, max: 0.7 });
        for (const e of G.en) {
          if (e.dead || !e.hist || !e.hist.length) continue;
          const back = e.d - e.hist[0];
          if (back > 0) {
            e.d -= back * (ET[e.type].boss ? 0.4 : 1);
            [e.x, e.y] = posAt(e.d);
          }
          e.hist = [];
        }
      }
    }
    // Supermassive: a black hole on the front gummy
    if (s.blackHole && G.running && G.en.length) {
      t.bhcd = (t.bhcd === undefined ? s.blackHole.every * 0.5 : t.bhcd) - dt;
      if (t.bhcd <= 0) {
        t.bhcd = s.blackHole.every;
        G.fx.push({ k: "big", s: "🕳️ BLACK HOLE!", life: 1, max: 1 });
        launchHole(s.blackHole);
      }
    }
    // Plasma Orbs and the giant Star Furnace star
    if (s.orbs && G.running && G.en.length) {
      t.orbT = t.orbT || [];
      s.orbs.forEach((spec, i) => {
        t.orbT[i] = (t.orbT[i] === undefined ? spec.every * 0.3 : t.orbT[i]) - dt;
        if (t.orbT[i] <= 0) {
          t.orbT[i] = spec.every;
          for (let n = 0; n < spec.count; n++) after(n * 0.6, () => launchOrb(t, spec));
          if (spec.r >= 100) G.fx.push({ k: "big", s: "⭐ STAR!", life: 1, max: 1 });
        }
      });
    }
    // Sleet Storm: sleet on gummies anywhere on the map
    if (s.storm2 && G.running && G.en.length) {
      t.s2cd = (t.s2cd === undefined ? s.storm2 * 0.5 : t.s2cd) - dt;
      if (t.s2cd <= 0) {
        t.s2cd = s.storm2;
        G.fx.push({ k: "big", s: "🌨️ SLEET STORM!", life: 1, max: 1 });
        const alive = G.en.filter((o) => !o.dead);
        for (let i = alive.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [alive[i], alive[j]] = [alive[j], alive[i]];
        }
        for (const o of alive.slice(0, 12)) {
          G.fx.push({ k: "ray", x1: o.x, y1: o.y - 200, x2: o.x, y2: o.y, width: 5, color: "#dff3ff", life: 0.3, max: 0.3 });
          wet(o, s.slow);
          if (!power(o, "noslow")) o.stunT = Math.max(o.stunT || 0, 1);
          hit(o, s.dmg * 2);
        }
        snd(220, 0.4, "sine", 0.08, 0.3);
      }
    }
    // Tsunami Cannon: a giant wave sweeps the whole track
    if (s.tsunami && G.running && G.en.length) {
      t.tscd = (t.tscd === undefined ? s.tsunami * 0.5 : t.tscd) - dt;
      if (t.tscd <= 0) {
        t.tscd = s.tsunami;
        G.fx.push({ k: "big", s: "🌊 TSUNAMI!", life: 1.1, max: 1.1 });
        G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "53,184,255", life: 0.8, max: 0.8 });
        G.shake = Math.max(G.shake, 0.4);
        snd(90, 0.7, "sine", 0.12, 0.3);
        for (const o of G.en.slice()) {
          if (o.dead) continue;
          wet(o, s.slow);
          hit(o, s.dmg * 4);
          if (!o.dead && !power(o, "noslow")) {
            o.d = Math.max(0, o.d - 250 * (ET[o.type].boss ? 0.4 : 1));
            [o.x, o.y] = posAt(o.d);
          }
        }
      }
    }
    // Frostbite Ray: the gummy the beam is on stays frozen solid
    if (s.lockFreeze && t.lock) {
      const locked = G.en.find((o) => o.id === t.lock && !o.dead);
      if (locked && Math.hypot(locked.x - t.x, locked.y - t.y) <= s.range + ET[locked.type].r) {
        if (power(locked, "noslow")) {
          locked.slowT = 0.4;
          locked.slowF = 0.15;
        } else locked.stunT = Math.max(locked.stunT || 0, 0.3);
      }
    }
    // Supernova: a huge flash that hits every gummy on the map and blows them backwards
    if (s.nova && G.running && G.en.length) {
      t.nvcd = (t.nvcd === undefined ? s.nova * 0.5 : t.nvcd) - dt;
      if (t.nvcd <= 0) {
        t.nvcd = s.nova;
        G.fx.push({ k: "big", s: "✨ SUPERNOVA!", life: 1.1, max: 1.1 });
        G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "255,230,255", life: 0.8, max: 0.8 });
        G.shake = Math.max(G.shake, 0.4);
        snd(100, 0.6, "sawtooth", 0.1, 0.3);
        for (const o of G.en.slice()) {
          if (o.dead) continue;
          o.shockT = 0.8;
          hit(o, s.dmg * 8);
          if (!o.dead && !power(o, "noslow")) {
            o.d = Math.max(0, o.d - 150 * (ET[o.type].boss ? 0.4 : 1));
            [o.x, o.y] = posAt(o.d);
          }
        }
      }
    }
    // Sun Ray: a giant beam through the toughest gummy on the map
    if (s.sunRay && G.running && G.en.length) {
      t.sucd = (t.sucd === undefined ? s.sunRay * 0.5 : t.sucd) - dt;
      if (t.sucd <= 0) {
        t.sucd = s.sunRay;
        const tough = G.en.filter((o) => !o.dead).sort((a, b) => b.hp - a.hp)[0];
        if (tough) {
          const lines = laserPath(t.x, t.y, Math.atan2(tough.y - t.y, tough.x - t.x), 0, 3200);
          for (const [x1, y1, x2, y2] of lines) G.fx.push({ k: "ray", x1, y1, x2, y2, width: 20, color: "#ffe14d", life: 0.5, max: 0.5 });
          G.fx.push({ k: "big", s: "☀️ SUN RAY!", life: 1, max: 1 });
          for (const e of onLines(lines, 99, 16)) {
            ignite(e, s.dmg, 3);
            hit(e, s.dmg * 12);
          }
          G.shake = Math.max(G.shake, 0.3);
          snd(120, 0.5, "sawtooth", 0.09, 0.4);
        }
      }
    }
    // Steam Explosion: a giant blast that soaks and scalds every gummy on the map
    if (s.steamBlast && G.running && G.en.length) {
      t.sbcd = (t.sbcd === undefined ? s.steamBlast * 0.5 : t.sbcd) - dt;
      if (t.sbcd <= 0) {
        t.sbcd = s.steamBlast;
        G.fx.push({ k: "big", s: "💥 STEAM EXPLOSION!", life: 1.1, max: 1.1 });
        G.fx.push({ k: "ring", x: t.x, y: t.y, r: 700, c: "232,248,255", life: 0.7, max: 0.7 });
        G.shake = Math.max(G.shake, 0.4);
        for (const o of G.en.slice()) {
          if (o.dead) continue;
          wet(o, s.slow);
          hit(o, s.dmg * 6);
        }
      }
    }
    // Sauna Storm: hot rain on gummies anywhere on the map
    if (s.storm && G.running && G.en.length) {
      t.stcd = (t.stcd === undefined ? s.storm * 0.5 : t.stcd) - dt;
      if (t.stcd <= 0) {
        t.stcd = s.storm;
        G.fx.push({ k: "big", s: "⛈️ SAUNA STORM!", life: 1, max: 1 });
        const alive = G.en.filter((o) => !o.dead);
        for (let i = alive.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [alive[i], alive[j]] = [alive[j], alive[i]];
        }
        for (const o of alive.slice(0, 12)) {
          G.fx.push({ k: "ray", x1: o.x, y1: o.y - 200, x2: o.x, y2: o.y, width: 5, color: "#bfe3ff", life: 0.3, max: 0.3 });
          wet(o, s.slow);
          if (o.burnT > 0) {
            o.burnT = 0;
            hit(o, s.dmg * s.steam);
            G.fx.push({ k: "txt", x: o.x, y: o.y - 22, s: "💨 STEAM!", life: 0.8, max: 0.8 });
          }
          hit(o, s.dmg * 2);
        }
        snd(180, 0.4, "sine", 0.08, 0.3);
      }
    }
    // Disco Inferno: a disco party on the track in front of the gummies closest to the jar
    if (s.party && G.running && G.en.length) {
      t.pacd = (t.pacd === undefined ? s.party * 0.5 : t.pacd) - dt;
      if (t.pacd <= 0) {
        t.pacd = s.party;
        const front = G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d)[0];
        if (front) {
          G.fx.push({ k: "big", s: "🪩 DISCO PARTY!", life: 1, max: 1 });
          for (let i = 0; i < 6; i++) {
            const [bx, by] = posAt(Math.max(0, front.d + 30 - i * 75));
            after(i * 0.1, () => discoBall(bx, by, s, 4, 0.3));
          }
        }
      }
    }
    // Dragon Breath: a cone of fire at the closest gummy
    if (s.breath && G.running) {
      t.bcd2 = (t.bcd2 || 0) - dt;
      const target = t.bcd2 <= 0 && firstIn(t.x, t.y, s.range);
      if (target) {
        t.bcd2 = s.breath;
        const ang = Math.atan2(target.y - t.y, target.x - t.x);
        for (const da of [-0.4, -0.2, 0, 0.2, 0.4]) {
          const lines = laserPath(t.x, t.y, ang + da, 0, s.range * 1.1);
          for (const [x1, y1, x2, y2] of lines) G.fx.push({ k: "ray", x1, y1, x2, y2, width: 12, color: "#ff7a1f", life: 0.25, max: 0.25 });
        }
        for (const e of G.en) {
          if (e.dead || Math.hypot(e.x - t.x, e.y - t.y) > s.range * 1.1 + ET[e.type].r) continue;
          const off = Math.atan2(Math.sin(Math.atan2(e.y - t.y, e.x - t.x) - ang), Math.cos(Math.atan2(e.y - t.y, e.x - t.x) - ang));
          if (Math.abs(off) < 0.5) {
            ignite(e, s.burn, 3);
            hit(e, s.dmg * 1.5);
          }
        }
        snd(200, 0.3, "sawtooth", 0.07, 0.4);
      }
    }
    // Ring of Fire: the oven's heat keeps gummies near it burning
    if (s.aura && G.running && G.en.length) {
      t.acd = (t.acd || 0) - dt;
      if (t.acd <= 0) {
        t.acd = 0.5;
        let lit = false;
        for (const e of G.en)
          if (!e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range * 0.9 + ET[e.type].r) {
            ignite(e, s.auraBurn, 1.2);
            lit = true;
          }
        if (lit) G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range * 0.9, c: "255,110,30", life: 0.4, max: 0.4 });
      }
    }
    // Volcano Oven: a river of lava down the track in front of the gummies closest to the jar
    if (s.volcano && G.running && G.en.length) {
      t.vlcd = (t.vlcd === undefined ? s.volcano * 0.5 : t.vlcd) - dt;
      if (t.vlcd <= 0) {
        t.vlcd = s.volcano;
        const front = G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d)[0];
        if (front) {
          G.fx.push({ k: "big", s: "🌋 VOLCANO!", life: 1, max: 1 });
          for (let i = 0; i < 16; i++) {
            const [lx, ly] = posAt(Math.max(0, front.d + 40 - i * 45));
            after(i * 0.05, () => puddle(lx, ly, s.dmg * 1.6, 7));
          }
          G.shake = Math.max(G.shake, 0.3);
        }
      }
    }
    // Death Grinder: giant rays at the gummies closest to the jar, from any distance
    if (s.deathRay && G.running && G.en.length) {
      t.drcd = (t.drcd === undefined ? s.deathRay * 0.5 : t.drcd) - dt;
      if (t.drcd <= 0) {
        t.drcd = s.deathRay;
        const front = G.en
          .filter((o) => !o.dead)
          .sort((a, b) => b.d - a.d)
          .slice(0, 5);
        G.fx.push({ k: "big", s: "☠️ DEATH RAYS!", life: 1, max: 1 });
        for (const o of front) {
          const lines = laserPath(t.x, t.y, Math.atan2(o.y - t.y, o.x - t.x), 0, 2600);
          for (const [x1, y1, x2, y2] of lines) G.fx.push({ k: "ray", x1, y1, x2, y2, width: 9, color: "#ff2b8a", life: 0.35, max: 0.35 });
          for (const e of onLines(lines, 99, 10)) hit(e, s.dmg * 8);
        }
        G.shake = Math.max(G.shake, 0.25);
        snd(90, 0.4, "sawtooth", 0.09, 0.4);
      }
    }
    // Overdrive: every so often the Grinder shoots 4 times faster for a while
    if (s.overdrive && G.running && G.en.length) {
      t.odcd = (t.odcd === undefined ? s.overdrive * 0.5 : t.odcd) - dt;
      if (t.odcd <= 0) {
        t.odcd = s.overdrive;
        t.odUntil = G.t + 4;
        G.fx.push({ k: "big", s: "⚡ OVERDRIVE!", life: 1, max: 1 });
      }
    }
    // Bread Apocalypse: a sky full of toast
    if (s.rainToast && G.running && G.en.length) {
      t.rcd = (t.rcd === undefined ? s.rainToast * 0.5 : t.rcd) - dt;
      if (t.rcd <= 0) {
        t.rcd = s.rainToast;
        G.fx.push({ k: "big", s: "🍞 BREAD APOCALYPSE!", life: 1.1, max: 1.1 });
        for (let i = 0; i < 18; i++)
          after(i * 0.08, () => {
            const alive = G.en.filter((o) => !o.dead);
            if (!alive.length) return;
            const o = alive[Math.floor(Math.random() * alive.length)],
              bx = o.x + (Math.random() - 0.5) * 50;
            G.pr.push({ k: "toast", kind: t.type, sx: bx, sy: o.y - 330, x: bx, y: o.y - 330, tx: o.x, ty: o.y, t: 0, dur: 0.5, dmg: s.dmg * 0.8, splash: s.splash * 0.8, rot: 0 });
          });
      }
    }
    // Glacier Drop: a giant glacier lands on the biggest crowd of gummies
    if (s.glacier && G.running && G.en.length) {
      t.gcd = (t.gcd === undefined ? s.glacier * 0.5 : t.gcd) - dt;
      if (t.gcd <= 0) {
        t.gcd = s.glacier;
        const alive = G.en.filter((o) => !o.dead);
        let best = null,
          most = -1;
        for (const o of alive) {
          let n = 0;
          for (const q of alive) if (Math.hypot(q.x - o.x, q.y - o.y) < 150) n++;
          if (n > most) {
            most = n;
            best = o;
          }
        }
        if (best) {
          G.pr.push({ k: "toast", kind: t.type, stun: 3, thaw: s.thaw, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx: best.x, ty: best.y, t: 0, dur: 0.9, dmg: s.dmg * 8, splash: 260, rot: 0 });
          G.fx.push({ k: "big", s: "🧊 GLACIER DROP!", life: 1, max: 1 });
        }
      }
    }
    // Mega Kaboom and Carpet Bombs: bombs that fall on the gummies closest to the jar, from any distance
    if ((s.kaboom || s.carpet) && G.running && G.en.length) {
      t.bcd = (t.bcd === undefined ? (s.kaboom || s.carpet) * 0.5 : t.bcd) - dt;
      if (t.bcd <= 0) {
        t.bcd = s.kaboom || s.carpet;
        const front = G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d)[0];
        if (front && s.kaboom) {
          G.pr.push({ k: "toast", kind: "bomber", lava: s.lava, burn: s.burn, armorBust: s.armorBust, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx: front.x, ty: front.y, t: 0, dur: 0.9, dmg: s.dmg * 10, splash: 230, rot: 0 });
          G.fx.push({ k: "big", s: "💥 KABOOM!", life: 0.9, max: 0.9 });
        } else if (front) {
          G.fx.push({ k: "big", s: "✈️ BOMBING RUN!", life: 1, max: 1 });
          for (let i = 0; i < 14; i++) {
            const [bx, by] = posAt(Math.max(0, front.d - 20 - i * 45));
            after(i * 0.07, () => G.pr.push({ k: "toast", kind: "bomber", burn: s.burn, sx: bx, sy: by - 320, x: bx, y: by - 320, tx: bx, ty: by, t: 0, dur: 0.45, dmg: s.dmg * 1.2, splash: 75, rot: 0 }));
          }
        }
      }
    }
    // Whiteout: every so often the whole map freezes solid for a moment
    if (s.whiteout && G.running && G.en.length) {
      t.wcd = (t.wcd === undefined ? s.whiteout * 0.5 : t.wcd) - dt;
      if (t.wcd <= 0) {
        t.wcd = s.whiteout;
        for (const o of G.en) {
          if (o.dead) continue;
          if (power(o, "noslow")) {
            o.slowT = 3; // bosses cannot be frozen, but they crawl
            o.slowF = 0.25;
          } else o.stunT = Math.max(o.stunT || 0, s.whiteoutTime);
        }
        G.fx.push({ k: "big", s: "❄️ WHITEOUT!", life: 1.2, max: 1.2 });
        G.fx.push({ k: "ring", x: t.x, y: t.y, r: 600, c: "220,245,255", life: 0.8, max: 0.8 });
        snd(300, 0.5, "sine", 0.1, 0.4);
      }
    }
    // Hot 'n Cold Kingdom and Blizzard Barrage: volleys that reach gummies anywhere on the map
    if ((s.kingdom || s.blizzard) && G.en.length) {
      t.vcd = (t.vcd || 0) - dt;
      if (t.vcd <= 0) {
        t.vcd = s.kingdom || s.blizzard;
        const alive = G.en.filter((o) => !o.dead);
        if (s.kingdom) {
          // fire and ice peppercorns, one each way, at the gummies closest to the cookie jar
          alive
            .sort((a, b) => b.d - a.d)
            .slice(0, 14)
            .forEach((o, i) => {
              const fire = i % 2 === 0;
              G.pr.push({ k: "pel", kind: t.type, tint: fire ? "#ff6a1f" : "#7fe3ff", burn: fire ? s.burn : 0, slow: fire ? 0 : 0.3, x: t.x, y: t.y, tg: o, ang: Math.atan2(o.y - t.y, o.x - t.x), pierce: 3, dmg: s.dmg * 0.7, hits: new Set(), life: 2.4 });
            });
        } else {
          // ice shards rain from the sky onto random gummies
          for (let i = 0; i < Math.min(10, alive.length); i++) {
            const o = alive[Math.floor(Math.random() * alive.length)],
              x = o.x + (Math.random() - 0.5) * 70,
              y = o.y - 340;
            G.pr.push({ k: "pel", kind: t.type, tint: "#bfe9ff", slow: 0.25, x, y, tg: o, ang: Math.atan2(o.y - y, o.x - x), pierce: 4, dmg: s.dmg * 0.8, hits: new Set(), life: 1 });
          }
        }
        G.fx.push({ k: "ring", x: t.x, y: t.y, r: 90, c: s.kingdom ? "255,140,60" : "150,220,255", life: 0.4, max: 0.4 });
      }
    }
    if (baseOf(t.type) === "bakery" || t.cd > 0) continue;
    const base = baseOf(t.type);
    if (base === "pepper" || base === "toaster" || s.oven) {
      const e = firstIn(t.x, t.y, s.range);
      if (!e) continue;
      t.ang = Math.atan2(e.y - t.y, e.x - t.x);
      if (s.warm) {
        // Warm Up: the longer it keeps shooting, the faster it goes
        if (G.t - (t.lastFire || -9) > 1.5) t.warmT = 0;
        t.warmT = (t.warmT || 0) + s.rate;
        t.lastFire = G.t;
      }
      t.cd = s.warm ? s.rate / Math.min(s.warm, 1 + t.warmT * 0.25) : s.rate;
      if (base === "pepper" && !(t.type === "pepper" && s.splash)) {
        // two barrels shoot side by side
        // staying on one gummy heats the shots up, like the Laser Pointer
        let boost = 1;
        if (s.heat) {
          t.hot = t.lock === e.id ? (t.hot || 0) + s.rate : 0;
          t.lock = e.id;
          boost = Math.min(s.heat, 1 + t.hot * 1.5);
        }
        for (const side of s.shots === 2 ? [-7, 7] : [0])
          for (const da of s.fan ? [-0.22, 0, 0.22] : [0])
          G.pr.push({
            k: "pel",
            col: s.color,
            kind: t.type,
            toxic: s.toxic,
            weak: s.weak,
            slow: s.slow,
            burn: s.burn,
            snow: s.snow,
            chillBonus: s.chillBonus,
            stun: s.stun,
            chance: s.stunChance,
            push: s.push,
            bounce: s.bounce,
            corn: s.apocalypse,
            exec: s.exec,
            prism: s.prism,
            arc: s.arc,
            strip: s.strip,
            burst: s.burst,
            x: t.x + Math.cos(t.ang) * 20 - Math.sin(t.ang) * side,
            y: t.y + Math.sin(t.ang) * 20 + Math.cos(t.ang) * side,
            tg: da ? null : e,
            ang: t.ang + da,
            pierce: s.pierce,
            dmg: s.dmg * boost,
            hits: new Set(),
            homing: s.homing,
            life: Math.max(s.homing ? 1.6 : 1, s.range / 420),
          });
        G.fx.push({ k: "flash", x: t.x + Math.cos(t.ang) * 24, y: t.y + Math.sin(t.ang) * 24, r: 13, c: t.type === "annihilator" ? "#8dff2f" : "#ffd23f", life: 0.09, max: 0.09 });
        snd(900, 0.03, "square", 0.02, 0.6);
        // Pepper Nova: every few seconds a ring of peppercorns flies out in every direction
        if (s.nova && !(t.novaAt > G.t)) {
          t.novaAt = G.t + s.nova;
          for (let i = 0; i < 16; i++)
            G.pr.push({ k: "pel", kind: t.type, burn: s.burn, x: t.x, y: t.y, ang: (i * 6.283) / 16, pierce: s.pierce, dmg: s.dmg, hits: new Set(), life: 0.7 });
          G.fx.push({ k: "ring", x: t.x, y: t.y, r: 110, c: "182,255,59", life: 0.4, max: 0.4 });
        }
        if (s.hail) {
          // Laser Hail: extra lasers rain on random gummies in range
          const near = G.en.filter((o) => !o.dead && Math.hypot(o.x - t.x, o.y - t.y) <= s.range + ET[o.type].r);
          for (let i = 0; i < s.hail && near.length; i++) {
            const o = near[Math.floor(Math.random() * near.length)];
            G.fx.push({ k: "ray", x1: o.x + (Math.random() - 0.5) * 40, y1: o.y - 160, x2: o.x, y2: o.y, width: 3, color: "#ff2b4e", life: 0.2, max: 0.2 });
            hit(o, s.dmg * 0.6);
          }
        }
      } else {
        const dist = Math.hypot(e.x - t.x, e.y - t.y),
          dur = Math.max(0.3, dist / 320);
        const f = e.slowT > 0 ? e.slowF : 1;
        const [tx, ty] = posAt(
          e.d + ET[e.type].spd * gummySpeed() * f * dur,
        );
        const gold = s.golden && Math.random() < s.golden; // Lucky Slice
        const pizza = s.pizza && (t.shotN = (t.shotN || 0) + 1) % s.pizza === 0; // Pizza Oven
        const drop = s.bassDrop && (t.dropN = (t.dropN || 0) + 1) % s.bassDrop === 0; // Bass Drop
        G.pr.push({
          k: "toast",
          kind: s.oven ? "fire" : t.type,
          onLand: s.soak
            ? (p) => {
                addPuddle(p.tx, p.ty, s);
                if (s.vent) addVent(p.tx, p.ty, s.vent);
                for (const e of G.en) {
                  if (e.dead || Math.hypot(e.x - p.tx, e.y - p.ty) > p.splash + ET[e.type].r) continue;
                  wet(e, s.slow);
                  if (e.burnT > 0) {
                    e.burnT = 0; // the fire goes out in a cloud of steam
                    hit(e, s.dmg * s.steam);
                    G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "💨 STEAM!", life: 0.8, max: 0.8 });
                    if (s.chainSteam)
                      for (const o of G.en)
                        if (!o.dead && o !== e && o.wetT > 0 && Math.hypot(o.x - e.x, o.y - e.y) <= 100) {
                          hit(o, s.dmg * s.steam * 0.5); // Chain Steam
                          G.fx.push({ k: "zap", c: "#e8f8ff", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
                        }
                  }
                }
              }
            : s.rays
              ? (p) => rayCrash(p, s)
              : s.cluster || s.echo
                ? (p) => bombBlast(p, s)
                : s.bounceCube || s.rink
                  ? (p) => cubeLand(p, s)
                  : s.crumbs || s.skip
                    ? (p) => toastLand(p, s)
                    : undefined,
          armorBust: s.armorBust,
          thaw: s.thaw,
          pressure: s.pressure,
          steamMul: s.steam,
          lava: pizza ? s.dmg * 0.8 : s.lava,
          stun: s.stun,
          chance: s.stunChance,
          burn: s.burn,
          sx: t.x,
          sy: t.y - 10,
          x: t.x,
          y: t.y,
          tx,
          ty,
          t: 0,
          dur,
          dmg: s.dmg * (gold ? 5 : 1) * (pizza ? 4 : 1),
          drop,
          gold,
          stack: s.stack,
          splash: pizza ? Math.max(s.splash, 140) : s.splash,
          rot: 0,
        });
        // extra castle catapults aim at the next gummies in line

        if (s.catapults) {

          const shot = G.pr[G.pr.length - 1];

          const others = G.en

            .filter((o) => !o.dead && o !== e && Math.hypot(o.x - t.x, o.y - t.y) <= s.range)

            .sort((a, b) => b.d - a.d);

          for (let i = 1; i < s.catapults; i++) {

            const o = others[i - 1] || e;

            const [ox, oy] = posAt(o.d + ET[o.type].spd * gummySpeed() * dur - (others[i - 1] ? 0 : i * 40));

            G.pr.push({ ...shot, sx: t.x + (i === 1 ? -20 : 20), tx: ox, ty: oy });

          }

        }
        snd(260, 0.08, "triangle", 0.05, 1.6);
      }
    } else if (base === "freezer") {
      if (!firstIn(t.x, t.y, s.range)) continue;
      t.cd = s.rate;
      for (const e of G.en) {
        if (
          e.dead ||
          Math.hypot(e.x - t.x, e.y - t.y) > s.range + ET[e.type].r
        )
          continue;
        if (!power(e, "noslow")) {
          e.slowT = 1.6;
          e.slowF = s.slow;
          if (s.soak) {
            e.wetT = 1.5; // soaked first, so the ice freezes it solid
            addPuddle(e.x, e.y, s);
          }
          iceBlock(e);
        }
        ignite(e, s.burn);
        hit(e, s.dmg * (s.shatter && e.stunT > 0 ? s.shatter : 1)); // frozen gummies shatter
        if (s.push && !power(e, "noslow")) {
          e.d = Math.max(0, e.d - s.push * (ET[e.type].boss ? 0.4 : 1)); // blown backwards (bosses are heavy)
          [e.x, e.y] = posAt(e.d);
        }
        if (s.frost && !e.dead && !power(e, "noslow")) {
          // frost marks: enough of them freeze the gummy solid
          e.frost = (e.frost || 0) + 1;
          if (e.frost >= s.frost && !(e.stunCd > 0)) {
            e.frost = 0;
            e.stunT = s.freeze;
            e.stunCd = s.freeze + 1;
            G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "🥶 FROZEN", life: 0.7, max: 0.7 });
          }
        }
        if (s.ice) addIce(e.x, e.y, s.ice);
      }
      if (s.icicles) {
        // icicles drop on random gummies in reach
        const near = G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r);
        for (let i = 0; i < s.icicles && near.length; i++) {
          const e = near[Math.floor(Math.random() * near.length)];
          hit(e, s.dmg * 3);
          G.fx.push({ k: "zap", c: "#bfe9ff", x1: e.x + (Math.random() - 0.5) * 30, y1: e.y - 90, x2: e.x, y2: e.y, life: 0.25, max: 0.25 });
        }
      }
      if (s.deepEvery) {
        // Deep Freeze Pulse: every few pulses, every soaked gummy in range freezes solid
        t.pn = (t.pn || 0) + 1;
        if (t.pn % s.deepEvery === 0) {
          G.fx.push({ k: "big", s: "🧊 DEEP FREEZE!", life: 0.8, max: 0.8 });
          for (const e of G.en)
            if (!e.dead && e.wetT > 0 && !power(e, "noslow") && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r) e.stunT = Math.max(e.stunT || 0, 2);
        }
      }
      G.fx.push({
        k: "ring",
        x: t.x,
        y: t.y,
        r: s.range,
        c: "150,215,255",
        life: 0.45,
        max: 0.45,
      });
      snd(1400, 0.12, "sine", 0.025, 0.5);
    } else if (base === "sink") {
      if (!firstIn(t.x, t.y, s.range)) continue;
      t.cd = s.rate;
      for (const e of G.en) {
        if (e.dead || Math.hypot(e.x - t.x, e.y - t.y) > s.range + ET[e.type].r) continue;
        if (!power(e, "noslow")) {
          e.slowT = 1.6;
          e.slowF = s.slow;
          e.d = Math.max(0, e.d - s.push * (ET[e.type].boss ? 0.5 : 1)); // bosses are heavy
          [e.x, e.y] = posAt(e.d);
        }
        hit(e, s.dmg);
      }
      G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range, c: "77,184,255", life: 0.4, max: 0.4 });
      snd(700, 0.15, "sine", 0.03, 0.4);
    } else if (base === "micro") {
      const list = G.en
        .filter(
          (e) =>
            !e.dead &&
            Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r,
        )
        .sort((a, b) => b.d - a.d)
        .slice(0, s.chains);
      if (!list.length) continue;
      t.cd = s.rate;
      t.flash = 0.15;
      let boost = 1;
      if (s.heat) {
        // Burn Through: staying on the same front gummy heats every beam
        t.hot = t.lock === list[0].id ? (t.hot || 0) + s.rate : 0;
        t.lock = list[0].id;
        boost = Math.min(s.heat, 1 + t.hot * 0.8);
      }
      if (s.rainbow) {
        // Rainbow Beam: the front beam burns through everything behind the front gummy
        const front = list[0],
          lines = laserPath(t.x, t.y - 4, Math.atan2(front.y - t.y, front.x - t.x), 0, 2600),
          RB = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
        RB.forEach((c, i) => {
          for (const [x1, y1, x2, y2] of lines) G.fx.push({ k: "ray", x1, y1, x2, y2, width: 14 - i * 2, color: c, life: 0.25, max: 0.25 });
        });
        for (const e of onLines(lines, 99, 12)) if (e !== front) hit(e, s.dmg * s.prism * 0.6 * boost);
      }
      for (const [n, e] of list.entries()) {
        G.fx.push({
          k: "zap",
          c: TT[t.type].orb,
          x1: t.x,
          y1: t.y - 4,
          x2: e.x,
          y2: e.y,
          life: 0.16,
          max: 0.16,
        });
        if (s.slow) chill(e, s.slow);
        if (s.fry) e.fried = true;
        e.shockT = 0.8; // electric!
        if (s.warp && Math.random() < s.warp && !power(e, "noslow")) {
          // Warp Zap: the gummy is flung backwards along the track
          e.d = Math.max(0, e.d - 250);
          [e.x, e.y] = posAt(e.d);
          G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "🌀 WARP!", life: 0.7, max: 0.7 });
        }
        if (s.spectrum && n < 3) {
          // Spectrum: a random colour of light for the 3 gummies in front, and the beam is electric, so combos go off
          const k = Math.floor(Math.random() * 4);
          if (k === 0) ignite(e, s.dmg * 0.5, 2);
          else if (k === 1) chill(e, 0.6);
          else if (k === 2) wet(e, 0.7);
          else poison(e, s.dmg * 0.5, 1.2);
        }
        ignite(e, s.burn);
        if (s.zapDot) {
          // Electrocute: the lightning keeps hurting
          const before = e.zapT > 0 ? e.zapD || 0 : 0;
          e.zapT = 3;
          e.zapD = Math.max(before, s.dmg * s.zapDot);
        }
        G.zapChain = s.killChain ? s.dmg * 0.6 : 0; // Thor's Oven: a gummy killed by this zap chains on
        hit(e, (n === 0 && s.prism ? s.dmg * s.prism : s.dmg) * boost);
        G.zapChain = 0;
      }
      if (s.clap)
        after(1, () => {
          // Thunderclap: the sound shoves gummies near every target backwards
          for (const e of list) {
            G.fx.push({ k: "ring", x: e.x, y: e.y, r: 80, c: "255,242,61", life: 0.3, max: 0.3 });
            for (const o of G.en)
              if (!o.dead && !power(o, "noslow") && Math.hypot(o.x - e.x, o.y - e.y) <= 80) {
                o.d = Math.max(0, o.d - 50 * (ET[o.type].boss ? 0.4 : 1));
                [o.x, o.y] = posAt(o.d);
              }
          }
          snd(80, 0.2, "sine", 0.08, 0.3);
        });
      if (s.twice)
        after(0.25, () => {
          // Double Bolt: the same targets are struck again
          for (const e of list) {
            if (e.dead) continue;
            G.fx.push({ k: "zap", c: TT[t.type].orb, x1: t.x, y1: t.y - 4, x2: e.x, y2: e.y, life: 0.16, max: 0.16 });
            e.shockT = 0.8;
            hit(e, s.dmg * 0.7);
          }
        });
      if (s.overload) {
        // Lightning Overload: every so many zaps, a nova strikes every gummy on the map
        t.zapN = (t.zapN || 0) + 1;
        if (t.zapN >= s.overload) {
          t.zapN = 0;
          G.fx.push({ k: "big", s: "⚡ OVERLOAD!", life: 1, max: 1 });
          G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "255,242,61", life: 0.7, max: 0.7 });
          G.shake = Math.max(G.shake, 0.4);
          for (const o of G.en.slice()) {
            if (o.dead) continue;
            o.shockT = 0.8;
            hit(o, s.dmg * 4);
          }
        }
      }
      snd(180, 0.12, "sawtooth", 0.04, 2.5);
    } else if (base === "lasertower") {
      laserPointer(t, s);
    } else if (base === "blender") {
      // Wide suction: drag gummies in, then fling them back down the track
      if (s.suckEvery && !(t.suck > G.t)) {
        const caught = G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= Math.min(s.range, 220));
        if (caught.length) {
          t.suck = G.t + s.suckEvery;
          for (const e of caught) {
            G.fx.push({ k: "zap", c: "#b45cff", x1: e.x, y1: e.y, x2: t.x, y2: t.y, life: 0.3, max: 0.3 });
            if (!power(e, "noslow")) e.d = Math.max(0, e.d - s.launch);
            hit(e, s.dmg * 4);
          }
          G.fx.push({ k: "ring", x: t.x, y: t.y, r: 190, c: "180,92,255", life: 0.5, max: 0.5 });
          G.shake = Math.max(G.shake, 0.2);
          snd(500, 0.35, "sawtooth", 0.05, 0.25);
        }
      }
      // Metal Maelstrom magnet inside the storm: metal bits fly from the blender
      if (s.metal && !(t.fling > G.t)) {
        t.fling = G.t + 0.6;
        for (let i = 0; i < 12; i++) {
          const a = G.t * 2 + (i * 6.283) / 12;
          G.pr.push({ k: "pel", kind: "metal", x: t.x, y: t.y, ang: a, pierce: 5, dmg: 30, hits: new Set(), life: 1.2 });
        }
      }
      const list = G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r);
      if (!list.length) continue;
      t.cd = s.rate;
      t.whirl = G.t + 0.35; // blades spin fast for a moment
      for (const e of list) {
        e.windT = 0.8; // windy!
        if (s.slow) chill(e, s.slow);
        if (s.yank && !power(e, "noslow") && !(e.yankCd > G.t)) {
          e.yankCd = G.t + 3;
          e.d = Math.max(0, e.d - s.yank);
        }
        ignite(e, s.burn);
        hit(e, s.dmg);
        G.fx.push({ k: "drop", x: e.x, y: e.y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140, c: ["#b45cff", "#ff5fa2", "#ffd23f"][e.id % 3], r: 2.5, life: 0.25, max: 0.25 });
      }
      snd(90 + Math.random() * 40, 0.07, "sawtooth", 0.015, 1.4);
    } else if (base === "fork") {
      const list = G.en
        .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
        .sort((a, b) => b.d - a.d)
        .slice(0, s.pulls);
      if (!list.length) continue;
      let rodTarget = null;
      if (s.rod) {
        // Lightning Rod: the toughest gummy in reach goes first
        rodTarget = G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r).sort((a, b) => b.hp - a.hp)[0];
        if (rodTarget) {
          const i = list.indexOf(rodTarget);
          if (i >= 0) list.splice(i, 1);
          else if (list.length >= s.pulls) list.pop();
          list.unshift(rodTarget);
        }
      }
      if (s.coil) plantCoil(list[0], s.coil); // Tesla Coils
      t.cd = s.rate;
      t.ang = Math.atan2(list[0].y - t.y, list[0].x - t.x);
      // Vortex Toaster: suck everything near the front gummy into one clump
      if (s.vortex) {
        for (const front of list.slice(0, s.multi || 1)) {
          const spot = Math.max(0, front.d - 20);
          for (const e of G.en)
            if (!e.dead && e !== front && !list.includes(e) && Math.hypot(e.x - front.x, e.y - front.y) <= s.vortex) {
              if (!power(e, "noslow") && !(e.yankCd > G.t)) {
                e.yankCd = G.t + 4;
                e.d += (spot - e.d) * 0.8;
              }
              list.push(e);
            }
          G.fx.push({ k: "ring", x: front.x, y: front.y, r: s.vortex, c: "180,107,255", life: 0.45, max: 0.45 });
        }
      }
      // Gravity Crush: the bigger the clump, the harder every hit
      const crushMul = s.crush ? 1 + s.crush * Math.max(0, list.length - 1) : 1;
      let from = [t.x, t.y - 8],
        jumps = 0,
        robN = 0;
      for (const e of list) {
        const wasPinned = e.stunT > 0; // Skewer: already pinned from an earlier fling
        if (s.magnetize) e.magT = 4; // Magnetized
        e.stripped = true; // armor yanked off
        // each gummy can only be robbed once
        if (!e.robbed) {
          e.robbed = true;
          const jackpot = s.jackpot && Math.random() < s.jackpot; // Golden Hog
          const loot = Math.round(s.steal * moneyMult() * (MAPS[mapKey].coins || 1) * (1 + (s.frenzy || 0) * robN++) * (jackpot ? 15 : 1));
          G.coins += loot;
          if (jackpot) G.fx.push({ k: "txt", x: e.x, y: e.y - 36, s: "💰 JACKPOT!", life: 1, max: 1 });
          if (s.cookieEvery && (t.robbed = (t.robbed || 0) + 1) >= s.cookieEvery) {
            t.robbed = 0;
            G.lives++;
            G.fx.push({ k: "txt", x: t.x, y: t.y - 34, s: "+1 cookie", life: 1, max: 1 });
          }
          G.fx.push({ k: "txt", x: e.x, y: e.y - 18, s: "+$" + loot, life: 0.7, max: 0.7 });
        }
        if (s.pin && !power(e, "noslow") && !(e.stunCd > 0)) {
          e.stunT = s.pin;
          e.stunCd = s.pin + 2;
          if (s.trap) addTrap(e.x, e.y, s.pin); // Fork Traps: a fork stays planted in the ground
        }
        if (s.slow) chill(e, s.slow);
        if (s.yank && !power(e, "noslow") && !(e.yankCd > G.t)) {
          e.yankCd = G.t + 4;
          e.d = Math.max(0, e.d - s.yank);
        }
        G.fx.push({ k: "zap", c: TT[t.type].orb, x1: from[0], y1: from[1], x2: e.x, y2: e.y, life: 0.18, max: 0.18 });
        // Lightning Magnet: the spark jumps from gummy to gummy
        if (s.jump) from = [e.x, e.y];
        ignite(e, s.burn);
        hit(e, s.dmg * (1 + (s.jump || 0) * jumps++) * crushMul * (s.skewer && wasPinned ? s.skewer : 1) * (rodTarget && e === rodTarget ? 3 : 1));
      }
      // Metal Maelstrom: fling metal in every direction
      if (s.shards) {
        t.spin = (t.spin || 0) + 0.17;
        for (let i = 0; i < s.shards; i++) {
          const a = t.spin + (i * 6.283) / s.shards;
          G.pr.push({ k: "pel", kind: "metal", x: t.x, y: t.y, ang: a, rot: a, pierce: 4, dmg: s.shardDmg, stun: s.shardStun, burn: s.hot ? s.burn : 0, hits: new Set(), life: 0.7 });
        }
        G.shake = Math.max(G.shake, 0.08);
      }
      if (s.flash) {
        // Flash Freeze: every so many flings, everything in reach is pinned
        t.fcnt = (t.fcnt || 0) + 1;
        if (t.fcnt % s.flash === 0) {
          G.fx.push({ k: "big", s: "🧊 FLASH FREEZE!", life: 0.8, max: 0.8 });
          G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range, c: "150,215,255", life: 0.5, max: 0.5 });
          for (const e of G.en)
            if (!e.dead && !power(e, "noslow") && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r) e.stunT = Math.max(e.stunT || 0, 1.8);
        }
      }
      snd(700, 0.1, "triangle", 0.04, 0.5);
    }
  }
  for (const p of G.pr) {
    if (p.k === "pel") {
      if (p.back > 0) {
        // homing: fly on for a moment, then pick a gummy to swing back to
        p.back -= dt;
        if (p.back <= 0) {
          p.hits.clear();
          p.turning = true;
          let near = Infinity;
          for (const e of G.en) {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (!e.dead && d < near) {
              near = d;
              p.tg = e;
            }
          }
        }
      } else if (p.tg && !p.tg.dead) {
        const aim = Math.atan2(p.tg.y - p.y, p.tg.x - p.x);
        if (p.turning) {
          // swing round in a curve
          const turn = Math.atan2(Math.sin(aim - p.ang), Math.cos(aim - p.ang));
          p.ang += Math.max(-16 * dt, Math.min(16 * dt, turn));
        } else p.ang = aim;
      }
      p.x += Math.cos(p.ang) * 560 * dt;
      p.y += Math.sin(p.ang) * 560 * dt;
      p.life -= dt;
      for (const e of G.en) {
        if (e.dead || p.hits.has(e.id)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < ET[e.type].r + 5) {
          p.hits.add(e.id);
          if (p.slow) chill(e, p.slow);
          if (p.toxic) {
            poison(e, p.toxic, p.weak);
            waste(e.x, e.y, p.toxic, p.weak);
          }
          if (p.stun && (p.chance === undefined || Math.random() < p.chance) && !power(e, "noslow") && !(e.stunCd > 0)) {
            e.stunT = p.stun;
            e.stunCd = p.stun + 2;
          }
          if (p.push && !power(e, "noslow")) {
            e.d = Math.max(0, e.d - p.push * (ET[e.type].boss ? 0.3 : 1)); // shoved back (bosses are heavy)
            [e.x, e.y] = posAt(e.d);
          }
          if (p.burn) {
            e.burnT = Math.max(1.5, e.burnT || 0);
            e.burnD = Math.max(p.burn, e.burnD || 0);
          }
          if (p.snow) addSnow(e.x, e.y, p.snow); // snow that will turn into lava
          if (p.strip) e.stripped = true; // Armor Shredder: the armor is gone for good
          G.cornKill = p.corn; // a gummy popped by this shot can make a free Pepper Shaker
          G.burstKill = p.burst ? p.dmg * 0.6 : 0; // Gummy Grinder: a popped gummy bursts into sparks
          hit(e, p.dmg * (p.chillBonus && e.slowT > 0 ? p.chillBonus : 1) * (p.exec && e.hp < e.max * 0.35 ? 3 : 1)); // Executioner
          G.cornKill = false;
          G.burstKill = 0;
          if (p.arc) {
            // Sparks: the hit gummy is shocked and lightning arcs to the closest gummies
            e.shockT = 0.6;
            const near = G.en
              .filter((o) => !o.dead && o !== e && !p.hits.has(o.id) && Math.hypot(o.x - e.x, o.y - e.y) < 130)
              .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
              .slice(0, p.arc);
            for (const o of near) {
              G.fx.push({ k: "zap", c: "#ff4fd8", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.2, max: 0.2 });
              hit(o, p.dmg * 0.5);
            }
          }
          if (--p.pierce <= 0) {
            p.dead = true;
            break;
          }
          if (p.prism && !p.splitDone) {
            // Prism Shot: the laser splits in three
            p.splitDone = true;
            for (const da of [-0.3, 0.3]) G.pr.push({ ...p, ang: p.ang + da, tg: null, hits: new Set(p.hits), splitDone: true });
          }
          if (p.bounce > 0) {
            // ricochet: fly on to the closest gummy this peppercorn has not hit yet
            let best = null,
              bd = 170;
            for (const o of G.en) {
              const d = Math.hypot(o.x - p.x, o.y - p.y);
              if (!o.dead && !p.hits.has(o.id) && d < bd) {
                bd = d;
                best = o;
              }
            }
            if (best) {
              p.bounce--;
              p.tg = best;
              p.life = Math.max(p.life, 0.5);
            }
          }
          if (p.tg === e) p.tg = null;
          if (p.homing && !p.turning) {
            p.back = 0.12;
            p.tg = null;
          }
        }
      }
      if (
        p.life <= 0 ||
        p.x < -20 ||
        p.x > W + 20 ||
        p.y < -20 ||
        p.y > H + 20
      )
        p.dead = true;
    } else {
      p.t += dt;
      p.rot += dt * 12;
      const k = Math.min(1, p.t / p.dur);
      p.x = p.sx + (p.tx - p.sx) * k;
      p.y = p.sy + (p.ty - p.sy) * k - Math.sin(Math.PI * k) * 60;
      if (k >= 1) {
        p.dead = true;
        if (p.drop) bassDrop(p);
        if (p.gold) {
          payAll(3 * moneyMult());
          G.fx.push({ k: "txt", x: p.tx, y: p.ty - 24, s: "🥇 GOLDEN +$3", life: 0.9, max: 0.9 });
        }
        if (p.lava) puddle(p.tx, p.ty, p.lava, 4);
        if (p.onLand) p.onLand(p);
        for (const e of G.en)
          if (
            !e.dead &&
            Math.hypot(e.x - p.tx, e.y - p.ty) <=
              p.splash + ET[e.type].r
          ) {
            // After a stun a gummy gets a short break, so it can't be frozen forever.
            if (
              p.stun &&
              !power(e, "noslow") &&
              !(e.stunCd > 0) &&
              Math.random() < (p.chance || 1)
            ) {
              e.stunT = p.stun;
              e.stunCd = p.stun + 2;
              if (p.thaw) e.thaw = Math.max(e.thaw || 0, p.dmg * p.thaw); // a big hit when it thaws
            }
            if (p.burn) {
              e.burnT = 3;
              e.burnD = Math.max(p.burn, e.burnD || 0);
            }
            let mult = p.armorBust && ET[e.type].armor ? p.armorBust : 1;
            if (p.stack) {
              // Toast Stack: every slice on the same gummy hits harder
              e.stkN = (e.stkT > 0 ? e.stkN : 0) + 1;
              e.stkT = 4;
              mult *= 1 + p.stack * Math.min(5, e.stkN - 1);
            }
            hit(e, p.dmg * mult);
            if (p.pressure && !e.dead) {
              // Pressure Cooker: enough toast and the gummy bursts in steam
              e.prs = (e.prs || 0) + 1;
              if (e.prs >= p.pressure) {
                e.prs = 0;
                G.fx.push({ k: "ring", x: e.x, y: e.y, r: 90, c: "232,248,255", life: 0.35, max: 0.35 });
                G.fx.push({ k: "txt", x: e.x, y: e.y - 24, s: "💨 PRESSURE!", life: 0.8, max: 0.8 });
                hit(e, p.dmg * p.steamMul * 1.5);
                for (const o of G.en) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 90 + ET[o.type].r) hit(o, p.dmg * p.steamMul * 0.75);
              }
            }
          }
        G.fx.push({
          k: "ring",
          x: p.tx,
          y: p.ty,
          r: p.splash,
          c: p.stun && !p.chance
            ? "150,215,255"
            : p.burn
              ? "255,90,30"
              : "246,170,60",
          life: 0.3,
          max: 0.3,
        });
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * 6.28,
            v = 50 + Math.random() * 90;
          G.fx.push({
            k: "drop",
            x: p.tx,
            y: p.ty,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            c: "#d9a05b",
            r: 2.5,
            life: 0.45,
            max: 0.45,
          });
        }
        snd(110, 0.15, "square", 0.05, 0.5);
      }
    }
  }
  for (const f of G.fx) {
    f.life -= dt;
    if (f.k === "drop") {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.92;
      f.vy *= 0.92;
    }
    if (f.k === "txt") f.y -= 30 * dt;
  }
  if (G.add.length) {
    G.en.push(...G.add);
    G.add = [];
  }
  if (modeKey !== "sandbox" && G.lives > MAX_COOKIES) G.lives = MAX_COOKIES;
  G.saveT = (G.saveT || 0) - dt;
  if (G.saveT <= 0) {
    G.saveT = 2;
    autosave();
  }
  G.en = G.en.filter((e) => !e.dead);
  G.pr = G.pr.filter((p) => !p.dead);
  G.fx = G.fx.filter((f) => f.life > 0);
  if (G.running && !G.queue.length && !G.en.length && !G.over)
    endWave();
}
// ---------- drawing
function rr(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else c.rect(x, y, w, h);
}
// ---------- map decorations (pictures on the floor that never get in the way)
// TWEAK ME: what each map is decorated with. ["name", how many]. Change the numbers to add or remove decorations!
const MAP_DECOR = {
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
const dE = (c, x, y, rx, ry, fill, edge, w = 1.2) => {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = w;
    c.stroke();
  }
};
const dC = (c, x, y, r, fill, edge, w) => dE(c, x, y, r, r, fill, edge, w);
const dP = (c, fill, edge, ...pts) => {
  c.beginPath();
  for (const [x, y] of pts) c.lineTo(x, y);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (edge) {
    c.strokeStyle = edge;
    c.lineWidth = 1.2;
    c.stroke();
  }
};
const dL = (c, color, w, ...pts) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.stroke();
};
const dN = (c, n, R, fill, edge, turn = 0) =>
  dP(
    c,
    fill,
    edge,
    ...Array.from({ length: n }, (_, i) => [
      Math.cos(turn + (i * 6.283) / n) * R,
      Math.sin(turn + (i * 6.283) / n) * R,
    ]),
  );
const dS = (c, n, R, r2, fill, edge, turn = -Math.PI / 2) =>
  dP(
    c,
    fill,
    edge,
    ...Array.from({ length: n * 2 }, (_, i) => [
      Math.cos(turn + (i * Math.PI) / n) * (i % 2 ? r2 : R),
      Math.sin(turn + (i * Math.PI) / n) * (i % 2 ? r2 : R),
    ]),
  );
const pickOf = (r, list) => list[Math.floor(r() * list.length)];
const cap = (c, rad, fill, edge) => {
  c.beginPath();
  c.arc(0, 0, rad, Math.PI, 0);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 1.2;
  c.stroke();
};
const DECOR = {
  // kitchen
  tomato: (c) => {
    dC(c, 0, 0, 9, "#e03b2f", "#8f1d16");
    dC(c, -3, -3, 2.5, "rgba(255,255,255,.5)");
    c.save();
    c.translate(0, -7);
    dS(c, 5, 5, 2, "#3f9b3f");
    c.restore();
  },
  egg: (c) => {
    dE(c, 0, 0, 13, 10, "#ffffff", "#d9d4c7");
    dC(c, 1, 0, 5.5, "#ffc83a", "#e0a000");
    dC(c, -0.5, -1.5, 1.5, "rgba(255,255,255,.7)");
  },
  spoon: (c) => {
    dL(c, "#aab3bf", 3, [0, 0], [0, 18]);
    dE(c, 0, -6, 6, 8, "#cfd6df", "#8a93a0");
  },
  mushroom: (c) => {
    dE(c, 0, 4, 3.5, 6, "#f1e6d2", "#b8a98c");
    c.save();
    c.translate(0, 1);
    cap(c, 10, "#c98a6a", "#8a5a3a");
    c.restore();
  },
  plate: (c) => {
    dC(c, 0, 0, 15, "#f4f6fa", "#b9c0cc");
    dC(c, 0, 0, 10, null, "#d6dbe4");
  },
  // freezer
  iceCube: (c) => {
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
  snowflake: (c) => {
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
  fishStick: (c) => {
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
  pea: (c) => {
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
  rock: (c) => {
    dP(c, "#5a4440", "#2f2220", [-10, 6], [-7, -6], [0, -9], [9, -4], [11, 6]);
    dP(c, "rgba(255,255,255,.12)", null, [-7, -6], [0, -9], [2, -2], [-5, 0]);
  },
  crack: (c) => {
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
  lavaPool: (c) => {
    dE(c, 0, 0, 14, 8, "#b3260f");
    dE(c, 0, 0, 9, 5, "#ff6a1f");
    dE(c, 0, 0, 4, 2, "#ffd23f");
  },
  bone: (c) => {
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
  lollipop: (c, r) => {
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
  gumdrop: (c, r) => {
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
  candyCane: (c) => {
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
  peppermint: (c) => {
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
  planet: (c, r) => {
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
  ringedPlanet: (c, r) => {
    DECOR.planet(c, r);
    c.beginPath();
    c.ellipse(0, 0, 24, 6, -0.3, 0, 7);
    c.strokeStyle = "rgba(255,235,190,.85)";
    c.lineWidth = 2.5;
    c.stroke();
  },
  crater: (c) => dE(c, 0, 0, 13, 8, "rgba(0,0,0,.35)", "rgba(255,255,255,.14)"),
  sparkle4: (c) => {
    dS(c, 4, 9, 1.8, "#ffffff");
    dC(c, 0, 0, 2, "#fff6c2");
  },
  asteroid: (c) => {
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
  satellite: (c) => {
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
  honeycomb: (c) => {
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
  flower: (c, r) => {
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
  bee: (c) => {
    dE(c, -3, -6, 4, 2.6, "rgba(255,255,255,.75)");
    dE(c, 3, -6, 4, 2.6, "rgba(255,255,255,.75)");
    dE(c, 0, 0, 7, 5, "#ffd23f", "#3a2a00");
    for (const x of [-2, 2]) c.fillRect(x - 0.8, -4.5, 1.6, 9);
    dC(c, 7, 0, 2.5, "#3a2a00");
  },
  cattail: (c) => {
    dL(c, "#4f8a2a", 2, [0, 12], [0, -10]);
    dE(c, 0, -8, 3, 7, "#7a4a1e", "#4a2c10");
  },
  puddle: (c) => {
    dE(c, 0, 0, 15, 8, "#c98a1c");
    dE(c, 0, 0, 10, 5, "#f2ac1f");
  },
  // cheese cave
  cheeseHole: (c) => {
    dE(c, 0, 0, 10, 7, "#c9a22a");
    dE(c, 1, 1, 8, 5.5, "#b58a14");
  },
  cheeseWedge: (c) => {
    dP(c, "#ffd34d", "#c9a22a", [-12, 8], [12, 8], [12, -6]);
    for (const [x, y, r] of [
      [5, 4, 2],
      [-2, 5, 1.5],
      [9, -1, 1.5],
    ])
      dC(c, x, y, r, "#e0b02e");
  },
  mouse: (c) => {
    dL(c, "#d6a0a0", 1.5, [-10, 0], [-16, 3], [-21, 0]);
    dE(c, 0, 0, 10, 6, "#9aa0a8", "#5a5f68");
    dC(c, 8, 0, 5, "#aeb4bc", "#5a5f68");
    dC(c, 7, -5, 3, "#d6a0a0", "#5a5f68");
    dC(c, 7, 5, 3, "#d6a0a0", "#5a5f68");
    dC(c, 11, -1.5, 1, "#231a16");
    dC(c, 11, 1.5, 1, "#231a16");
  },
  crumb: (c) => {
    for (const [x, y, r] of [
      [-4, 0, 2],
      [3, 2, 1.6],
      [0, -3, 1.4],
    ])
      dC(c, x, y, r, "#ffd34d", "#c9a22a", 0.6);
  },
  stalagmite: (c) => {
    dP(c, "#8a6a2a", null, [-6, 6], [0, -10], [6, 6]);
    dP(c, "rgba(255,255,255,.18)", null, [-6, 6], [0, -10], [0, 6]);
  },
  // beach
  shell: (c, r) => {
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
  starfish: (c) => {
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
  umbrella: (c) => {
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
  crab: (c) => {
    for (const s of [-1, 1]) {
      dL(c, "#c8402a", 2, [s * 5, 2], [s * 12, 7]);
      dL(c, "#c8402a", 2, [s * 6, -1], [s * 13, 1]);
      dC(c, s * 12, -6, 4, "#e8553a", "#8f2a1a");
      dC(c, s * 3, -7, 1.6, "#ffffff");
    }
    dE(c, 0, 0, 10, 7, "#e8553a", "#8f2a1a");
  },
  ripple: (c) => {
    for (let i = 0; i < 3; i++) {
      c.beginPath();
      c.arc(0, 0, 6 + i * 5, 3.4, 5.9);
      c.strokeStyle = "rgba(255,255,255," + (0.6 - i * 0.15) + ")";
      c.lineWidth = 1.8;
      c.stroke();
    }
  },
  // circus
  balloon: (c, r) => {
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
  star: (c) => dS(c, 5, 12, 5, "#ffd23f", "#c98a00"),
  popcorn: (c) => {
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
  ball: (c) => {
    dC(c, 0, 0, 10, "#4dc3ff", "#1b6fb3");
    c.beginPath();
    c.arc(0, 0, 10, 0.6, 2.5);
    c.arc(0, 0, 4, 2.5, 0.6, true);
    c.fillStyle = "#ffffff";
    c.fill();
    dC(c, -3, -4, 2, "rgba(255,255,255,.6)");
  },
  pennant: (c, r) => {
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
  pine: (c) => {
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
    ])
      dC(c, x, y, 1.6, col);
  },
  gingerman: (c) => {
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
  mushroomRed: (c) => {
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
  cupcake: (c) => {
    dP(c, "#e9a0c4", "#b8688e", [-9, 0], [9, 0], [7, 12], [-7, 12]);
    for (const x of [-4, 0, 4])
      dL(c, "rgba(255,255,255,.5)", 1, [x, 1], [x * 0.8, 11]);
    dC(c, 0, -2, 10, "#fff0f6", "#e8b2cb");
    dC(c, 0, -8, 7, "#fff0f6", "#e8b2cb");
    dC(c, 0, -13, 4, "#fff0f6", "#e8b2cb");
    dC(c, 0, -17, 3, "#e03b3b", "#8f1d1d");
  },
  donut: (c, r) => {
    dC(c, 0, 0, 11, "#e8b074", "#a8743a");
    dC(c, 0, 0, 9.5, pickOf(r, ["#ff9fc8", "#9fe0ff", "#c8a0ff"]));
    dC(c, 0, 0, 3.5, "rgba(0,0,0,.28)", "rgba(0,0,0,.2)");
    for (const [x, y, col] of [
      [-6, -4, "#fff"],
      [5, -5, "#ffd23f"],
      [7, 2, "#fff"],
      [-3, 6, "#7be36a"],
      [-7, 1, "#ffd23f"],
    ])
      dC(c, x, y, 1.1, col);
  },
  cherry: (c) => {
    dL(c, "#3f7a2a", 1.5, [-4, 2], [0, -9], [4, 2]);
    dC(c, -4, 4, 4.5, "#e03b3b", "#8f1d1d");
    dC(c, 4, 4, 4.5, "#e03b3b", "#8f1d1d");
    dC(c, -5.5, 2.5, 1.2, "rgba(255,255,255,.7)");
    dC(c, 2.5, 2.5, 1.2, "rgba(255,255,255,.7)");
  },
  macaron: (c, r) => {
    const color = pickOf(r, ["#ffb0d4", "#b8e8ff", "#c9f0b0", "#ffe08a"]);
    dE(c, 0, -3, 11, 5, color, "rgba(0,0,0,.2)");
    dE(c, 0, 0, 11, 3, "#ffffff");
    dE(c, 0, 3, 11, 5, color, "rgba(0,0,0,.2)");
  },
  // soda ocean
  bubble: (c) => {
    dC(c, 0, 0, 8, "rgba(255,255,255,.3)", "#ffffff");
    dC(c, -3, -3, 2, "#ffffff");
    dC(c, 10, 5, 3.5, "rgba(255,255,255,.3)", "#ffffff");
    dC(c, -9, 6, 2.5, "rgba(255,255,255,.3)", "#ffffff");
  },
  lemon: (c) => {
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
  straw: (c) => {
    dL(c, "#ff4d6d", 5, [-14, 0], [14, 0]);
    c.setLineDash([4, 4]);
    dL(c, "#ffffff", 5, [-14, 0], [14, 0]);
    c.setLineDash([]);
  },
  // pizza panic
  pepperoni: (c) => {
    dC(c, 0, 0, 9, "#c0392b", "#7a1c14");
    for (const [x, y] of [
      [-3, -2],
      [3, 1],
      [-1, 4],
      [4, -4],
    ])
      dC(c, x, y, 1.4, "#8a2418");
  },
  mushroomSlice: (c) => {
    dE(c, 0, 5, 3, 5, "#e9dcc3", "#b8a98c");
    c.save();
    c.translate(0, 2);
    cap(c, 9, "#e9dcc3", "#b8a98c");
    c.restore();
  },
  olive: (c) => {
    dC(c, 0, 0, 6, "#2f2a2a");
    dC(c, 0, 0, 2.5, "rgba(255,255,255,.35)");
  },
  basil: (c) => {
    dE(c, 0, 0, 10, 5, "#4faa3a", "#2a6b1f");
    dL(c, "#2a6b1f", 1, [-9, 0], [9, 0]);
  },
  cheeseBlob: (c) => {
    dE(c, 0, 0, 12, 7, "rgba(255,215,90,.8)");
    dE(c, -2, -1, 6, 3, "rgba(255,240,170,.8)");
  },
  // haunted pantry
  tombstone: (c) => {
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
  pumpkin: (c) => {
    dE(c, 0, 0, 11, 9, "#ff8a1f", "#b3520a");
    dL(c, "rgba(120,50,0,.35)", 1.2, [-4, -8], [-5, 8]);
    dL(c, "rgba(120,50,0,.35)", 1.2, [4, -8], [5, 8]);
    dL(c, "#3f7a2a", 3, [0, -9], [1, -13]);
    dP(c, "#2b1a00", null, [-6, -2], [-2, -2], [-4, -5]);
    dP(c, "#2b1a00", null, [6, -2], [2, -2], [4, -5]);
    dL(c, "#2b1a00", 1.6, [-5, 3], [-2, 5], [2, 5], [5, 3]);
  },
  bat: (c) => {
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
  candle: (c) => {
    glowDot(c, 0, -7, 14, "255,200,90", 0.5);
    c.fillStyle = "#f3ead2";
    c.fillRect(-3, -2, 6, 12);
    c.strokeStyle = "#b8a98c";
    c.lineWidth = 1;
    c.strokeRect(-3, -2, 6, 12);
    dE(c, 0, -6, 2.2, 3.6, "#ffd23f");
  },
  ghostSmall: (c) => {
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
  cone: (c) => {
    dC(c, 0, 0, 9, "#ff7a1f", "#b34a0a");
    dC(c, 0, 0, 5.5, "#ffffff");
    dC(c, 0, 0, 2.5, "#ff7a1f");
  },
  trophy: (c) => {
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
  nebula: (c, r) => {
    const col = pickOf(r, ["170,90,255", "255,90,200", "90,160,255"]);
    const g = c.createRadialGradient(0, 0, 2, 0, 0, 42);
    g.addColorStop(0, "rgba(" + col + ",.35)");
    g.addColorStop(1, "rgba(" + col + ",0)");
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 42, 0, 7);
    c.fill();
  },
  ufo: (c) => {
    dE(c, 0, -3, 7, 6, "rgba(190,233,255,.9)", "#6c7690");
    dE(c, 0, 2, 15, 5, "#9aa5c0", "#3d4660");
    for (const x of [-8, 0, 8]) dC(c, x, 2, 1.4, "#ffd23f");
  },
  wormhole: (c) => {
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
  cloud: (c) => {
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
  rainbowArc: (c) => {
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
  heart: (c) => {
    dC(c, -4.5, -3, 5.5, "#ff6fa5");
    dC(c, 4.5, -3, 5.5, "#ff6fa5");
    dP(c, "#ff6fa5", null, [-9.6, -1], [9.6, -1], [0, 11]);
    dC(c, -5, -5, 1.5, "rgba(255,255,255,.6)");
  },
  // mystery island
  palm: (c) => {
    for (let i = 0; i < 7; i++) {
      c.save();
      c.rotate(i * 0.9);
      dE(c, 11, 0, 12, 3.4, "#3f9b3f", "#256b2a");
      c.restore();
    }
    dC(c, 0, 0, 3, "#7a4a1e");
    dC(c, 2, 2, 2, "#5a3417");
  },
  chest: (c) => {
    dBox(c, "#a8642c", -11, -7, 22, 14, 3);
    c.fillStyle = "#ffd23f";
    c.fillRect(-11, -1, 22, 3);
    dC(c, 0, 0.5, 2.6, "#ffd23f", "#8a5a00");
  },
  xmark: (c) => {
    dL(c, "#d4202a", 4, [-8, -8], [8, 8]);
    dL(c, "#d4202a", 4, [8, -8], [-8, 8]);
  },
  coconut: (c) => {
    dC(c, 0, 0, 6, "#7a4a1e", "#4a2c10");
    for (const [x, y] of [
      [-2, -1],
      [2, -1],
      [0, 2],
    ])
      dC(c, x, y, 0.9, "#2b1a0a");
  },
};
DECOR.fork = (c) => {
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
function glowDot(c, x, y, r, rgb, a) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, "rgba(" + rgb + "," + a + ")");
  g.addColorStop(1, "rgba(" + rgb + ",0)");
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
}
function dBox(c, fill, x, y, w, h, rad = 2) {
  rr(c, x, y, w, h, rad);
  c.fillStyle = fill;
  c.fill();
  c.strokeStyle = "rgba(35,22,25,.6)";
  c.lineWidth = 1;
  c.stroke();
}
// things that stand up (so they are not turned around) and flat things (that cast no shadow)
const DECOR_UP = new Set([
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
const DECOR_FLAT = new Set([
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
// GIANT things (forks, ice cubes, trees...) are obstacles: you cannot put a gadget on them. Hard maps have the most!
// TWEAK ME: ["name", how many, how giant]. Bigger "how giant" = more space covered.
const MAP_BIG = {
  kitchen: [["fork", 2, 4], ["tomato", 1, 4], ["plate", 1, 3.4]],
  freezer: [["iceCube", 3, 4], ["fishStick", 1, 4]],
  volcano: [["rock", 5, 4.2], ["lavaPool", 2, 3.6]],
  candy: [["lollipop", 2, 4], ["candyCane", 2, 4], ["gumdrop", 1, 4]],
  space: [["planet", 2, 4.2], ["asteroid", 2, 3.6]],
  honey: [["honeycomb", 2, 3.6], ["flower", 2, 4], ["cattail", 1, 4]],
  cheese: [["cheeseWedge", 2, 4], ["stalagmite", 3, 4]],
  beach: [["umbrella", 2, 3.4], ["shell", 2, 3.6], ["starfish", 1, 3.6]],
  circus: [["balloon", 3, 4], ["ball", 2, 4]],
  ginger: [["pine", 5, 4.2], ["gingerman", 1, 4]],
  cupcake: [["cupcake", 3, 4], ["donut", 2, 3.6]],
  soda: [["lemon", 2, 3.6], ["bubble", 2, 4.2]],
  pizza: [["pepperoni", 3, 4.4], ["mushroomSlice", 2, 4.2], ["olive", 2, 4]],
  haunted: [["tombstone", 4, 4], ["pumpkin", 2, 4]],
  arena: [["trophy", 2, 3.8], ["cone", 3, 3.8]],
  galaxy: [["ringedPlanet", 3, 4], ["asteroid", 3, 4], ["ufo", 1, 4]],
  rainbow: [["cloud", 3, 4], ["heart", 2, 4]],
  blackhole: [["planet", 3, 4.2], ["asteroid", 3, 4], ["wormhole", 1, 2]],
  island: [["palm", 4, 3.8], ["chest", 1, 4], ["crab", 1, 4]],
};
// new maps borrow the decorations and giant things of the map in their "looks"
for (const [k, m] of Object.entries(MAPS)) {
  if (!m.looks) continue;
  MAP_DECOR[k] = MAP_DECOR[m.looks];
  MAP_BIG[k] = MAP_BIG[m.looks];
}
// how wide each picture is, before it is made giant
const DECOR_SIZE = { wormhole: 30, ringedPlanet: 24, cloud: 16, palm: 22, umbrella: 16, plate: 15, lavaPool: 14, cheeseWedge: 12, ufo: 15, bubble: 10, rock: 11, pine: 12, tombstone: 9, trophy: 11, chest: 11, fork: 16, candyCane: 12, lollipop: 14, balloon: 12, cupcake: 14, cattail: 12, stalagmite: 10 };
// the little decorations: 0 = none, 1 = all of them, 2 = double
const SMALL_DECOR = 0;
// ---------- realistic giants: better shapes, then light and shadow are added to every giant
const lin = (c, x1, y1, x2, y2, ...stops) => {
  const g = c.createLinearGradient(x1, y1, x2, y2);
  stops.forEach(([at, col]) => g.addColorStop(at, col));
  return g;
};
const rad = (c, x1, y1, r1, x2, y2, r2, ...stops) => {
  const g = c.createRadialGradient(x1, y1, r1, x2, y2, r2);
  stops.forEach(([at, col]) => g.addColorStop(at, col));
  return g;
};
DECOR.rock = (c, r) => {
  const pts = Array.from({ length: 9 }, (_, i) => {
    const a = i * 0.698 + r() * 0.3,
      d = 9 + r() * 4;
    return [Math.cos(a) * d, Math.sin(a) * d * 0.85];
  });
  dP(c, "#6c6661", "#2f2b29", ...pts);
  for (let i = 0; i < pts.length; i++)
    dP(
      c,
      i < 4 ? "rgba(255,255,255,.16)" : "rgba(0,0,0,.2)",
      null,
      [0, 0],
      pts[i],
      pts[(i + 1) % pts.length],
    );
  dL(c, "rgba(0,0,0,.5)", 0.8, [-3, -4], [0, -1], [-2, 3], [1, 6]);
  dL(c, "rgba(0,0,0,.4)", 0.6, [3, -3], [5, 0], [4, 3]);
  for (let i = 0; i < 4; i++)
    dC(
      c,
      (r() - 0.5) * 14,
      (r() - 0.5) * 10,
      1.5 + r() * 2,
      "rgba(90,130,60,.55)",
    );
  for (let i = 0; i < 14; i++)
    dC(c, (r() - 0.5) * 17, (r() - 0.5) * 14, 0.45, "rgba(255,255,255,.28)");
};
DECOR.fork = (c) => {
  const steel = lin(
    c,
    -10,
    0,
    10,
    0,
    [0, "#8d96a5"],
    [0.3, "#f4f7fb"],
    [0.6, "#c4ccd6"],
    [1, "#737d8d"],
  );
  c.fillStyle = steel;
  c.strokeStyle = "#5f6877";
  c.lineWidth = 0.9;
  for (const x of [-8, -2.7, 2.7, 8]) {
    c.beginPath();
    c.moveTo(x - 1.5, -2);
    c.lineTo(x - 1.2, -17);
    c.quadraticCurveTo(x, -19.5, x + 1.2, -17);
    c.lineTo(x + 1.5, -2);
    c.closePath();
    c.fill();
    c.stroke();
    dL(c, "rgba(255,255,255,.85)", 0.6, [x - 0.5, -3], [x - 0.4, -16]);
  }
  c.beginPath();
  c.moveTo(-9.5, -3);
  c.quadraticCurveTo(-9.5, 3, -3, 4);
  c.lineTo(-2, 19);
  c.quadraticCurveTo(0, 22.5, 2, 19);
  c.lineTo(3, 4);
  c.quadraticCurveTo(9.5, 3, 9.5, -3);
  c.closePath();
  c.fill();
  c.stroke();
  dL(c, "rgba(255,255,255,.8)", 0.8, [-1, 6], [-0.7, 18]);
  for (let i = 0; i < 6; i++)
    dL(c, "rgba(90,100,120,.18)", 0.4, [-2, 6 + i * 2.2], [2, 6.8 + i * 2.2]);
};
DECOR.iceCube = (c) => {
  rr(c, -10, -10, 20, 20, 4);
  c.fillStyle = lin(
    c,
    -10,
    -10,
    10,
    10,
    [0, "rgba(235,250,255,.96)"],
    [0.5, "rgba(185,225,248,.9)"],
    [1, "rgba(120,180,225,.9)"],
  );
  c.fill();
  c.strokeStyle = "#7fb8dc";
  c.lineWidth = 1;
  c.stroke();
  rr(c, -7, -7, 14, 14, 3);
  c.strokeStyle = "rgba(255,255,255,.65)";
  c.stroke();
  dP(c, "rgba(255,255,255,.6)", null, [-9, -9], [-1, -9], [-9, -1]);
  dL(c, "rgba(255,255,255,.55)", 1.2, [2, -8], [8, -2]);
  dL(c, "rgba(255,255,255,.35)", 0.8, [-2, 8], [8, -4]);
  for (const [x, y, rr2] of [
    [3, 3, 1.3],
    [-3, 4, 0.9],
    [5, -1, 0.7],
  ])
    dC(c, x, y, rr2, "rgba(255,255,255,.5)", "rgba(255,255,255,.8)", 0.4);
};
DECOR.pine = (c) => {
  c.fillStyle = lin(
    c,
    -3,
    0,
    3,
    0,
    [0, "#4a2a12"],
    [0.5, "#7a4a22"],
    [1, "#3a200d"],
  );
  c.fillRect(-2.5, 4, 5, 8);
  for (const y of [6, 8, 10])
    dL(c, "rgba(0,0,0,.3)", 0.5, [-2, y], [2, y + 0.6]);
  for (let i = 0; i < 4; i++) {
    const w = 13 - i * 2.4,
      y0 = 7 - i * 7;
    const pts = [
      [-w, y0],
      [-w * 0.6, y0 - 2.2],
      [-w * 0.3, y0],
      [0, y0 - 2.4],
      [w * 0.3, y0],
      [w * 0.6, y0 - 2.2],
      [w, y0],
      [0, y0 - 12],
    ];
    c.beginPath();
    pts.forEach(([x, y], k) => (k ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.closePath();
    c.fillStyle = lin(
      c,
      -w,
      0,
      w,
      0,
      [0, "#2f7a3a"],
      [0.45, "#4aa14f"],
      [1, "#1c4f26"],
    );
    c.fill();
    c.strokeStyle = "#17401f";
    c.lineWidth = 0.7;
    c.stroke();
    for (const k of [-0.5, 0, 0.5])
      dL(c, "rgba(0,0,0,.2)", 0.5, [k * w, y0 - 1], [k * w * 0.3, y0 - 9]);
  }
};
DECOR.tombstone = (c, r) => {
  c.beginPath();
  c.moveTo(-8, 10);
  c.lineTo(-8, -4);
  c.arc(0, -4, 8, Math.PI, 0);
  c.lineTo(8, 10);
  c.closePath();
  c.fillStyle = lin(
    c,
    -8,
    -10,
    8,
    10,
    [0, "#b4b8c8"],
    [0.5, "#8a8fa6"],
    [1, "#5f6378"],
  );
  c.fill();
  c.strokeStyle = "#3f4356";
  c.lineWidth = 1;
  c.stroke();
  c.beginPath();
  c.moveTo(-5.5, 8);
  c.lineTo(-5.5, -4);
  c.arc(0, -4, 5.5, Math.PI, 0);
  c.lineTo(5.5, 8);
  c.strokeStyle = "rgba(0,0,0,.3)";
  c.lineWidth = 0.7;
  c.stroke();
  c.fillStyle = "#4a4e63";
  c.font = "bold 4px serif";
  c.textAlign = "center";
  c.fillText("RIP", 0, -1);
  dL(c, "rgba(30,30,45,.6)", 0.6, [2, -9], [0, -5], [3, -2], [1, 3]);
  for (let i = 0; i < 5; i++)
    dC(c, (r() - 0.5) * 14, 5 + r() * 5, 1 + r() * 1.5, "rgba(80,120,55,.6)");
};
DECOR.tomato = (c) => {
  dC(
    c,
    0,
    0,
    9.5,
    rad(
      c,
      -3,
      -4,
      1,
      0,
      0,
      11,
      [0, "#ff8b7a"],
      [0.4, "#e3382b"],
      [1, "#8f1710"],
    ),
    "#7a130d",
  );
  for (const a of [-0.9, 0, 0.9]) {
    c.beginPath();
    c.arc(0, 0, 9, a - 0.35 + 1.5, a + 0.35 + 1.5);
    c.strokeStyle = "rgba(0,0,0,.15)";
    c.lineWidth = 0.8;
    c.stroke();
  }
  dE(c, -3.5, -4.5, 3, 1.7, "rgba(255,255,255,.75)");
  c.save();
  c.translate(0, -7.5);
  dS(c, 6, 5.5, 1.8, "#3f9b3f", "#2a6b1f");
  dC(c, 0, 0, 1.3, "#7a5a1c");
  c.restore();
};
DECOR.plate = (c) => {
  dC(
    c,
    0,
    0,
    15,
    rad(c, -4, -4, 2, 0, 0, 16, [0, "#ffffff"], [1, "#d3d9e4"]),
    "#a9b2c2",
  );
  dC(c, 0, 0, 12.5, null, "#9ab4d6", 1.4);
  dC(
    c,
    0,
    0,
    10,
    rad(c, 2, 2, 1, 0, 0, 10, [0, "#eef1f7"], [1, "#fafbfd"]),
    "rgba(0,0,0,.1)",
  );
  for (let i = 0; i < 12; i++)
    dC(
      c,
      Math.cos(i * 0.5236) * 12.5,
      Math.sin(i * 0.5236) * 12.5,
      0.7,
      "#7a9bc8",
    );
};
DECOR.pepperoni = (c, r) => {
  dC(
    c,
    0,
    0,
    9.5,
    rad(
      c,
      -3,
      -3,
      1,
      0,
      0,
      10,
      [0, "#e0533f"],
      [0.7, "#b32d20"],
      [1, "#7a1a12"],
    ),
    "#5a120c",
  );
  for (let i = 0; i < 9; i++)
    dC(
      c,
      (r() - 0.5) * 14,
      (r() - 0.5) * 14,
      0.8 + r() * 0.8,
      "rgba(255,200,170,.55)",
    );
  dE(c, -3, -4, 3, 1.5, "rgba(255,255,255,.45)");
};
// light from the top left, soft shadows and a little grain
let grain = null;
function grainPattern(c) {
  if (!grain) {
    grain = document.createElement("canvas");
    grain.width = grain.height = 64;
    const gc = grain.getContext("2d"),
      img = gc.createImageData(64, 64);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = Math.random() < 0.5 ? 0 : 255;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = Math.random() * 45;
    }
    gc.putImageData(img, 0, 0);
  }
  return c.createPattern(grain, "repeat");
}
function putGiant(c, name, x, y, size, rad, rnd) {
  const flat = DECOR_FLAT.has(name),
    extent =
      Math.ceil(Math.max((DECOR_SIZE[name] || 12) * 1.7 * size, rad * 1.4)) +
      12,
    px = Math.ceil(extent * 2 * S),
    o = document.createElement("canvas");
  o.width = o.height = px;
  const oc = o.getContext("2d");
  oc.setTransform(S, 0, 0, S, extent * S, extent * S);
  oc.save();
  if (!DECOR_UP.has(name)) oc.rotate(rnd() * 6.283);
  oc.scale(size, size);
  DECOR[name](oc, rnd);
  oc.restore();
  if (!flat) {
    oc.globalCompositeOperation = "source-atop";
    oc.setTransform(S, 0, 0, S, extent * S, extent * S);
    const all = () => oc.fillRect(-extent, -extent, extent * 2, extent * 2);
    oc.fillStyle = lin(
      oc,
      -rad * 0.8,
      -rad,
      rad * 0.8,
      rad,
      [0, "rgba(255,255,255,.3)"],
      [0.45, "rgba(255,255,255,0)"],
      [1, "rgba(8,10,30,.42)"],
    );
    all();
    oc.fillStyle = rad_(oc, rad);
    all();
    oc.globalAlpha = 0.5;
    oc.fillStyle = grainPattern(oc);
    all();
    oc.globalAlpha = 1;
  }
  c.save();
  if (!flat) {
    c.shadowColor = "rgba(0,0,0,.45)";
    c.shadowBlur = rad * 0.3 * S;
    c.shadowOffsetX = rad * 0.22 * S;
    c.shadowOffsetY = rad * 0.3 * S;
  }
  c.drawImage(o, x - extent, y - extent, extent * 2, extent * 2);
  c.restore();
}
// darker edges, so things look round and solid
const rad_ = (c, R) =>
  rad(
    c,
    0,
    0,
    R * 0.5,
    0,
    0,
    R * 1.15,
    [0, "rgba(0,0,0,0)"],
    [1, "rgba(0,0,0,.28)"],
  );
let OBST = []; // the big things on this map: {x, y, r}
const obstacleCount = (key) =>
  (MAP_BIG[key] || []).reduce((n, [, count]) => n + count, 0);
// is this spot covered by something big?
const blocked = (x, y) =>
  OBST.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 20);
function drawDecor(c) {
  OBST = [];
  const set = (MAP_DECOR[mapKey] || []).map(([n, c]) => [n, Math.round(c * SMALL_DECOR)]);
  if (!set) return;
  let seed = 11;
  for (const ch of mapKey) seed = (seed * 31 + ch.charCodeAt(0)) % 9973;
  const r = () => (seed = (seed * 9301 + 49297) % 233280) / 233280,
    placed = [],
    put = (name, x, y, size) => {
      c.save();
      c.translate(x, y);
      if (!DECOR_FLAT.has(name))
        dE(c, 2 * size, 9 * size, 11 * size, 4 * size, "rgba(0,0,0,.16)");
      if (!DECOR_UP.has(name)) c.rotate(r() * 6.283);
      c.scale(size, size);
      DECOR[name](c, r);
      c.restore();
    };
  // the big ones first, close to the road so they take up good gadget spots
  for (const [name, count, scale] of MAP_BIG[mapKey] || [])
    for (let n = 0; n < count; n++) {
      const rad = (DECOR_SIZE[name] || 12) * scale * 0.9;
      for (let tries = 0; tries < 120; tries++) {
        const edge = rad * 0.5 + 20,
  x = edge + r() * (W - 2 * edge),
  y = edge + r() * (H - 2 * edge),
          d = distToPath(x, y);
        if (
          d < rad + 32 ||
          (tries < 80 && d > rad + 90) ||
          (x > 790 && y < 200) ||
          OBST.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + rad + 8)
        )
          continue;
        OBST.push({ x, y, r: rad });
        putGiant(c, name, x, y, scale, rad, r);
        break;
      }
    }
  // then the little ones fill the gaps
  for (const [name, count] of set)
    for (let n = 0; n < count; n++)
      for (let tries = 0; tries < 50; tries++) {
        const x = 22 + r() * (W - 44),
          y = 22 + r() * (H - 44);
        if (
          distToPath(x, y) < 50 ||
          OBST.some((o) => Math.hypot(o.x - x, o.y - y) < o.r + 16) ||
          placed.some(([px, py]) => Math.hypot(px - x, py - y) < 40)
        )
          continue;
        placed.push([x, y]);
        put(name, x, y, 0.85 + r() * 0.4);
        break;
      }
}
const bg = document.createElement("canvas");
bg.width = W * S;
bg.height = H * S;
function drawBg() {
  const c = bg.getContext("2d"),
    theme = MAPS[mapKey];
  c.setTransform(S, 0, 0, S, 0, 0);
  const ts = 40;
  for (let y = 0; y < H; y += ts)
    for (let x = 0; x < W; x += ts) {
      c.fillStyle = theme.tiles[((x + y) / ts) % 2];
      c.fillRect(x, y, ts, ts);
    }
  c.strokeStyle = theme.grid || (mapKey === "space" ? "rgba(150,160,255,.18)" : mapKey === "volcano" ? "rgba(255,140,60,.18)" : "rgba(255,255,255,.6)");
  c.lineWidth = 2;
  for (let x = 0; x <= W; x += ts) {
    c.beginPath();
    c.moveTo(x, 0);
    c.lineTo(x, H);
    c.stroke();
  }
  for (let y = 0; y <= H; y += ts) {
    c.beginPath();
    c.moveTo(0, y);
    c.lineTo(W, y);
    c.stroke();
  }
  const trace = () => {
    c.beginPath();
    PATH.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  c.lineJoin = "round";
  c.lineCap = "round";
  c.save();
  c.translate(0, 6);
  trace();
  c.strokeStyle = "rgba(0,0,0,.16)";
  c.lineWidth = 58;
  c.stroke();
  c.restore();
  trace();
  c.strokeStyle = theme.road[0];
  c.lineWidth = 58;
  c.stroke();
  trace();
  c.strokeStyle = theme.road[1];
  c.lineWidth = 50;
  c.stroke();
  trace();
  c.strokeStyle = theme.road[2];
  c.lineWidth = 30;
  c.stroke();
  trace();
  c.setLineDash([3, 37]);
  c.strokeStyle = "rgba(120,70,30,.35)";
  c.lineWidth = 36;
  c.stroke();
  c.setLineDash([]);
  let sd = 7;
  const rnd = () => (sd = (sd * 9301 + 49297) % 233280) / 233280;
  const cols = ["#e2453c", "#f6c744", "#8e5bd6", "#4f9be6", "#fff"];
  for (let i = 0; i < 70; i++) {
    const x = rnd() * W,
      y = rnd() * H;
    if (distToPath(x, y) < 40) continue;
    c.save();
    c.translate(x, y);
    c.rotate(rnd() * 6);
    c.fillStyle = cols[i % 5];
    rr(c, -4, -1.5, 8, 3, 1.5);
    c.fill();
    c.restore();
  }
  drawDecor(c);
}
function loadMap(key) {
  mapKey = key;
  PATH = MAPS[key].path;
  buildPath();
  drawBg();
}
drawBg();
// Each mixed gadget has its very own look.
function drawMix(c, type, ang, x, y, hot) {
  const box = (color, a, b, w, h, r) => {
    c.fillStyle = color;
    rr(c, a, b, w, h, r);
    c.fill();
  };
  const dot = (color, a, b, r) => {
    c.fillStyle = color;
    c.beginPath();
    c.arc(a, b, r, 0, 7);
    c.fill();
  };
  const spike = (color, ...p) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(p[0], p[1]);
    c.lineTo(p[2], p[3]);
    c.lineTo(p[4], p[5]);
    c.closePath();
    c.fill();
  };
  const time = G ? G.t : 0;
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
      const sx = i * 7 + Math.sin(time * 2 + i) * 3;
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
    const color = TT[type].orb;
    const fork = (a, b, turn, long = 18) => {
      c.save();
      c.translate(a, b);
      c.rotate(turn);
      box("#d3d8df", 0, -1.5, long, 3, 1);
      box("#d3d8df", long - 2, -5, 3, 10, 1);
      for (const y of [-5, -1, 3]) box("#d3d8df", long, y, 8, 2, 1);
      c.restore();
    };
    const horseshoe = (size) => {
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
// TWEAK ME: upgrade looks. Every gadget has its own parts for each path.
// Each line in a list is one upgrade: first, second, third (and fourth).
// B = box(colour, x, y, width, height)   D = dot(colour, x, y, size)
// P = pointy shape(colour, corners...)   L = line(colour, thickness, points...)
// O = hoop(colour, x, y, size, thickness)    up is a MINUS y number.
let pc;
function B(color, x, y, w, h) {
  pc.fillStyle = color;
  rr(pc, x, y, w, h, 2);
  pc.fill();
}
function D(color, x, y, r) {
  pc.fillStyle = color;
  pc.beginPath();
  pc.arc(x, y, r, 0, 7);
  pc.fill();
}
function trace(p) {
  pc.beginPath();
  pc.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 2) pc.lineTo(p[i], p[i + 1]);
}
function P(color, ...p) {
  trace(p);
  pc.closePath();
  pc.fillStyle = color;
  pc.fill();
}
function L(color, width, ...p) {
  trace(p);
  pc.strokeStyle = color;
  pc.lineWidth = width;
  pc.stroke();
}
function O(color, x, y, r, width) {
  pc.strokeStyle = color;
  pc.lineWidth = width;
  pc.beginPath();
  pc.arc(x, y, r, 0, 7);
  pc.stroke();
}
const both = (f) => [-1, 1].forEach(f); // draws on the left and the right
const wave = (speed, size) => Math.sin(G.t * speed) * size;
function orbit(n, rx, ry, y, speed, f) {
  for (let i = 0; i < n; i++) {
    const a = G.t * speed + (i * 6.283) / n;
    f(Math.cos(a) * rx, y + Math.sin(a) * ry, i);
  }
}
// TWEAK ME: how upgrades look. Each gadget path lists its parts: tiers 1, 2, 3 are small and match the upgrade name, tier 4 is the big one.
const ART = {
  lasertower: {
    power: [
      () => both((s) => P("#1d4f99", s * 17, -10, s * 28, -14, s * 28, -2, s * 17, 2)),
      () => O("#ff6a1f", 0, 2, 18, 2.5),
      () => {
        D("#ff3b3b", 0, -22, 5);
        D("#ffb02e", 0, -22, 2.5);
      },
      () => {
        both((s) => P("#3a1410", s * 22, 24, s * 36, -40, s * 14, -14));
        P("#ffd23f", -7, -30, 0, -52 - wave(12, 6), 7, -30);
        orbit(8, 44, 34, 2, -3, (x, y, i) => D(i % 2 ? "#ff3b3b" : "#ffb02e", x, y, 5));
      },
    ],
    speed: [
      () => {
        D("#4a4650", 21, -8, 5);
        D("#ff2b4e", 21, -8, 2);
      },
      () => D("#fff", 0, -22, 4 + wave(8, 1)),
      () => B("#cfd8e3", 22, -14, 3, 16),
      () => orbit(14, 42, 42, 2, 4, (x, y, i) => L(i % 2 ? "#ff2b4e" : "#ff4fd8", 4, x * 0.7, y * 0.7 + 0.6, x, y)),
    ],
  },
  blender: {
    power: [
      () => both((s) => P("#e6ebf2", s * 14, 2, s * 22, -2, s * 16, 7)),
      () => [-9, 7].forEach((x, i) => D("#b45cff", x, 21 + wave(6 + i, 2), 4)),
      () => B("#e2453c", -17, -31, 34, 7),
      () => {
        // pulp apocalypse: golden crown and bubbling pulp
        B("#ffd23f", -22, -40, 44, 7);
        [-18, -6, 6, 18].forEach((x) => P("#ffd23f", x - 5, -40, x, -54, x + 5, -40));
        [-26, 0, 26].forEach((x, i) => D("#ff5fa2", x, 30 + wave(8 + i, 3), 7));
        O("rgba(255,95,162,.7)", 0, 4, 38, 3);
      },
    ],
    speed: [
      () => both((s) => L("#4db8ff", 2.5, s * 19, -8, s * 27, -5)),
      () => O("rgba(200,235,255,.9)", 0, -2, 24, 2.5),
      () => orbit(3, 28, 18, -4, 6, (x, y, i) => D(["#ff3b3b", "#ffd23f", "#7ed67e"][i % 3], x, y, 4)),
      () => {
        // cyclone: whirling rings of wind
        [30, 42, 54].forEach((r, i) => O("rgba(200,235,255,.6)", wave(10 + i * 3, 3), -4, r, 2));
        orbit(10, 50, 38, -4, 13, (x, y, i) => D(["#4db8ff", "#fff"][i % 2], x, y, 4));
      },
    ],
  },
  fork: {
    power: [
      () => P("#d3d8df", -3, -17, 0, -30, 3, -17),
      () => O("#e2453c", 0, -23, 7, 3),
      () => both((s) => {
        L("#e2453c", 2.5, s * 31, -4, s * 21, -4);
        P("#e2453c", s * 20, -9, s * 20, 1, s * 14, -4);
      }),
      () => {
        // metal maelstrom: whirling steel storm
        [28, 38].forEach((r, i) => O("rgba(150,165,190,.65)", wave(9 + i * 3, 3), -4, r, 3));
        orbit(9, 42, 30, -4, 9, (x, y, i) => (i % 2 ? B("#c9d1dc", x - 7, y - 2, 14, 4) : P("#8a94a3", x - 5, y + 5, x, y - 7, x + 5, y + 5)));
        both((s) => P("#fff23d", s * 14, -26, s * 26, -44, s * 22, -30, s * 33, -34, s * 16, -16));
      },
    ],
    speed: [
      () => both((s) => L("#4db8ff", 2, s * 19, -6, s * 28, -8)),
      () => O("#4db8ff", 0, 0, 26, 1.5),
      () => {
        D("#ffd23f", 23, -10, 5);
        D("#c98a1f", 23, -10, 2);
      },
      () => {
        // magnet scam: sneaky top hat, mask, money bags and flying bills
        B("#1f1b24", -20, -23, 40, 6);
        B("#1f1b24", -12, -45, 24, 23);
        B("#3f9b3f", -12, -29, 24, 5);
        B("#1f1b24", -13, -12, 26, 7);
        both((s) => {
          D("#fff", s * 6, -8.5, 2.5);
          D("#c9a05b", s * 31, 14, 11);
          B("#8a5a2b", s * 31 - 5, 0, 10, 5);
          B("#3f9b3f", s * 31 - 1.5, 9, 3, 11);
        });
        orbit(4, 44, 30, -6, 3, (x, y) => (B("#7ed67e", x - 8, y - 5, 16, 10), D("#2f7d32", x, y, 3)));
      },
    ],
  },
  pepper: {
    power: [
      () => B("#e2453c", -9, -18, 18, 4),
      () => {
        P("#ff6a1f", -5, -18, 0, -30 - wave(10, 2), 5, -18);
        P("#ffd23f", -2.5, -18, 0, -25, 2.5, -18);
      },
      () => {
        P("#e2453c", 9, -12, 21, -24, 25, -19, 15, -9);
        B("#3f9b3f", 20, -28, 5, 4);
      },
      () => {
        // the castle: wall, two towers with mini shakers, flag
        B("#9aa0aa", -26, 10, 52, 14);
        [-24, -12, 0, 12].forEach((x) => B("#9aa0aa", x + 2, 5, 8, 7));
        B("#2b2320", -6, 15, 12, 9);
        both((s) => {
          B("#7d838e", s * 34 - 10, -2, 20, 28);
          [-10, -3, 4].forEach((x) => B("#7d838e", s * 34 + x, -7, 6, 6));
          D("#2f2d33", s * 34, -13, 8);
          D("#d3d8df", s * 34, -14, 5);
          L("#8a5a2b", 3, s * 34, 6, s * 40, 18);
        });
        L("#8a5a2b", 3, 0, -46, 0, -64);
        P("#e2453c", 1, -64, 20 + wave(6, 2), -59, 1, -53);
      },
    ],
    speed: [
      () => [-5, 5].forEach((y) => L("#4db8ff", 2, -27, y, -18, y)),
      () => both((s) => B("#8a8f98", s * 9 - 2, -22, 4, 8)),
      () => {
        O("#35a7ff", 0, 0, 22, 1.5);
        orbit(1, 22, 22, 0, 5, (x, y) => D("#35a7ff", x, y, 3));
      },
      () => {
        // the accelerator: a spinning plasma ring
        O("#4a4650", 0, 0, 31, 7);
        O("#d58cff", 0, 0, 31, 2.5);
        [0, 1, 2, 3, 4, 5].forEach((i) => {
          const a = (i * 6.283) / 6;
          D("#2f2d33", Math.cos(a) * 31, Math.sin(a) * 31, 5);
        });
        orbit(3, 31, 31, 0, 12, (x, y) => (D("#7df9ff", x, y, 4.5), D("#fff", x, y, 2)));
      },
    ],
  },
  toaster: {
    power: [
      () => D("#d9a05b", 24, 12, 6),
      () => B("#e3b071", 18, -4, 11, 11),
      () => {
        L("#d9a05b", 7, -24, 12, -14, 4);
        [-22, -18, -14].forEach((x) => D("#3f9b3f", x, 9 - (x + 22) * 0.4, 1.5));
      },
      () => {
        // the fortress: brick wall, towers with toast cannons, flag
        B("#b5653a", -26, 12, 52, 13);
        [-24, -12, 0, 12].forEach((x) => B("#b5653a", x + 2, 7, 8, 7));
        both((s) => {
          B("#8f4b2a", s * 34 - 10, -4, 20, 30);
          [-10, -3, 4].forEach((x) => B("#8f4b2a", s * 34 + x, -9, 6, 6));
          B("#d9a05b", s * 34 - 7, -22, 14, 13);
          B("#2b2320", s * 34 - 3, 6, 6, 9);
        });
        L("#8a5a2b", 3, 0, -38, 0, -58);
        P("#ffb02e", 1, -58, 20 + wave(6, 2), -53, 1, -47);
      },
    ],
    speed: [
      () => L("#c9d1dc", 2.5, -9, 14, 9, 17, -9, 20, 9, 23),
      () => P("#8a8f98", 18, 12, 30, -6, 32, 12),
      () => [0, 1, 2].forEach((i) => B("#e3b071", -31, -6 + i * 7, 7, 5)),
      () => {
        // the tornado: spinning wind rings and flying toast
        [0, 1, 2].forEach((i) => O("rgba(255,255,255,.7)", wave(8 + i, 4), 10 - i * 12, 22 + i * 6, 2.5));
        orbit(5, 38, 22, -8, 7, (x, y) => {
          B("#8a5a2b", x - 6, y - 6, 12, 12);
          B("#e3b071", x - 4, y - 4, 8, 8);
        });
      },
    ],
  },
  freezer: {
    power: [
      () => [[-24, 8], [-18, 15], [-27, 17]].forEach((p) => B("#bfe9ff", p[0], p[1], 6, 6)),
      () => O("#96d7ff", 0, 0, 21, 2),
      () => orbit(3, 24, 24, 0, 2, (x, y) => D("#fff", x, y, 3)),
      () => {
        // ice age: ice castle with crystal towers and a snowy flag
        B("#8fd0f5", -26, 12, 52, 13);
        [-24, -12, 0, 12].forEach((x) => B("#bfe9ff", x + 2, 7, 8, 7));
        both((s) => {
          B("#6fb8e8", s * 34 - 10, -4, 20, 30);
          P("#e8f8ff", s * 34 - 11, -4, s * 34, -30, s * 34 + 11, -4);
          D("#fff", s * 34, 8, 4);
        });
        L("#4a4650", 3, 0, -38, 0, -60);
        P("#fff", 1, -60, 20 + wave(6, 2), -55, 1, -49);
      },
    ],
    speed: [
      () => [-8, 0].forEach((y) => L("#8fdcff", 2, 19, y, 31, y)),
      () => O("#bfe9ff", 0, 0, 27, 1.5),
      () => [0, 1, 2, 3].forEach((i) => {
        const a = G.t * 8 + i * 1.57;
        L("#e8f8ff", 3, 0, -26, Math.cos(a) * 9, -26 + Math.sin(a) * 9);
      }),
      () => {
        // hailstorm: dark cloud raining hailstones
        [-14, 0, 14].forEach((x, i) => D("#6b7c93", x, i === 1 ? -42 : -37, 12));
        B("#6b7c93", -22, -39, 44, 11);
        [-18, -6, 6, 18].forEach((x, i) => D("#e8f8ff", x, -26 + ((G.t * 45 + i * 11) % 30), 3.5));
        orbit(6, 36, 28, 0, -5, (x, y) => D("#96d7ff", x, y, 4));
      },
    ],
  },
  micro: {
    power: [
      () => B("#ff6a1f", -9, 4, 18, 8),
      () => [-8, 0, 8].forEach((x, i) => D("#ff6a1f", x, 22 + ((G.t * 14 + i * 5) % 8), 2.5)),
      () => {
        D("#ffd23f", 24, -10, 6);
        D("#c98a1f", 24, -10, 2.5);
      },
      () => {
        // fiery forge: dark stone furnace, glowing mouth, chimneys, anvil
        B("#3a2f2d", -28, 8, 56, 18);
        B("#ff6a1f", -12, 13, 24, 11);
        B("#ffd23f", -6, 17, 12, 7 + wave(9, 2));
        both((s) => {
          B("#3a2f2d", s * 31 - 7, -30, 14, 44);
          B("#ff3b3b", s * 31 - 9, -34, 18, 6);
          D("#ffb02e", s * 31, -42 - ((G.t * 22 + s * 7 + 14) % 14), 5);
        });
        B("#8a8f98", -10, -24, 20, 6);
        B("#8a8f98", -4, -19, 8, 5);
      },
    ],
    speed: [
      () => [-6, 0, 6].forEach((x) => L("#4db8ff", 2, x, -22, x + 3, -28 - wave(8, 2))),
      () => both((s) => B("#8a8f98", s * 20 - 3, -8, 6, 16)),
      () => {
        B("#4a4650", -9, -30, 18, 4);
        [-6, 0, 6].forEach((x) => B("#ffd23f", x - 1.5, -37, 3, 7));
      },
      () => {
        // restaurant chain: striped awning, golden chain, neon sign
        B("#7a1f1f", -27, -33, 54, 8);
        [-27, -18, -9, 0, 9, 18].forEach((x, i) => {
          B(i % 2 ? "#fff" : "#e2453c", x, -26, 9, 9);
          D(i % 2 ? "#fff" : "#e2453c", x + 4.5, -17, 4.5);
        });
        B("#2b2320", -17, -50, 34, 15);
        [-9, 0, 9].forEach((x, i) => D((Math.floor(G.t * 5) + i) % 3 ? "#ffd23f" : "#fff", x, -42.5, 3.5));
        orbit(10, 37, 28, 0, 3, (x, y) => O("#ffd23f", x, y, 4, 2));
      },
    ],
  },
  bakery: {
    coin: [
      () => [14, 10, 6].forEach((y) => B("#ffd23f", 18, y, 12, 3)),
      () => {
        B("#3f9b3f", -33, 2, 15, 17);
        B("#d8f5c8", -30, 5, 9, 5);
      },
      () => {
        D("#ffd23f", 0, -32, 8);
        B("#8a5a00", -1.5, -37, 3, 10);
      },
      () => {
        P("#ffd23f", -34, 22, -20, 6, -6, 22);
        P("#ffe98a", 4, 22, 20, 4, 36, 22);
        orbit(4, 28, 12, -22, 3, (x, y) => D("#ffd23f", x, y, 4));
      },
    ],
    cookie: [
      () => {
        B("#8a8f98", -34, 14, 18, 4);
        [-30, -21].forEach((x) => D("#c98a44", x, 11, 4.5));
      },
      () => {
        D("#c98a44", 24, 8, 11);
        [19, 27, 24].forEach((x, i) => D("#4a2c17", x, 3 + i * 5, 2));
      },
      () => {
        D("#fff", 0, -33, 8);
        both((s) => D("#fff", s * 7, -29, 6));
        B("#fff", -9, -29, 18, 8);
      },
      () => orbit(5, 32, 14, -12, 1.5, (x, y) => (D("#c98a44", x, y, 5), D("#4a2c17", x, y, 1.8))),
    ],
  },
  gatling: {
    power: [
      () => both((s) => B("#5a5f68", s * 20 - 5, 6, 10, 15)),
      () => [-14, -5, 4, 13].forEach((x) => P("#ffd23f", x - 3, -16, x, -27, x + 3, -16)),
      () => {
        B("#2f4a1a", -12, -40, 24, 12);
        D("#e2453c", 0, -34, 4);
      },
    ],
    speed: [
      () => O("#b6ff3b", 0, 0, 25, 3),
      () => orbit(4, 25, 25, 0, 7, (x, y) => D("#fff", x, y, 4)),
      () => both((s) => P("#7be01f", s * 18, -14, s * 40, -24, s * 32, -10, s * 40, -4, s * 20, 2)),
    ],
  },
  megatoast: {
    power: [
      () => B("#e2453c", -30, 14, 60, 7),
      () => {
        P("#fff", -9, -34, -14, -47, -4, -43, 0, -52, 4, -43, 14, -47, 9, -34);
      },
      () => both((s) => (B("#c98a44", s * 30 - 6, -14, 12, 22), B("#f7e2b5", s * 30 - 3, -10, 6, 13))),
    ],
    speed: [
      () => both((s) => D("#4a4650", s * 21, 21, 6)),
      () => both((s) => B("#8a8f98", s * 32 - 4, -2, 8, 20)),
      () => both((s) => P("#4db8ff", s * 28, 18, s * 36, 18, s * 32, 32 + wave(30, 4))),
    ],
  },
  blizzard: {
    power: [
      () => orbit(6, 26, 26, 0, 0.5, (x, y) => P("#bfe9ff", x - 4, y, x, y - 8, x + 4, y, x, y + 8)),
      () => {
        D("#fff", 0, -26, 9);
        D("#fff", 0, -39, 6);
        P("#f39a2b", 0, -40, 11, -38, 0, -36);
      },
      () => both((s) => P("#5aa9d6", s * 20, 22, s * 30, -16, s * 38, 22)),
    ],
    speed: [
      () => O("#fff", 0, 0, 27, 2),
      () => orbit(3, 34, 34, 0, -5, (x, y) => O("#e8fbff", x, y, 7, 2)),
      () => [-28, -34, -40].forEach((y, i) => L("#96d7ff", 4, -18 + i * 5 + wave(8, 5), y, 18 - i * 5 + wave(8, 5), y)),
    ],
  },
  thunder: {
    power: [
      () => both((s) => B("#c9772b", s * 25 - 3, -8, 6, 27)),
      () => both((s) => D("#fff23d", s * 25, -12, 6 + wave(13, 2))),
      () => L("#fff23d", 4, -25, -12, -14, -42, -3, -32, 6, -50, 12, -34, 25, -12),
    ],
    speed: [
      () => both((s) => D("#8b93ad", s * 27, 4, 8)),
      () => [-16, -6, 6, 16].forEach((x, i) => L("#4db8ff", 2, x, 20, x - 3, 28 + ((G.t * 30 + i * 4) % 8))),
      () => ["#e2453c", "#ffd23f", "#46b35a"].forEach((c, i) => L(c, 3, -26 + i * 4, -24, 0, -46 + i * 4, 26 - i * 4, -24)),
    ],
  },
  bomber: {
    power: [
      () => both((s) => D("#2b2320", s * 25, 12, 8)),
      () => {
        D("#2b2320", 0, -28, 10);
        L("#c98a44", 2, 0, -38, 7, -44);
        D("#ffd23f", 8, -45, 3 + wave(25, 2));
      },
      () => orbit(8, 30, 30, 0, 1, (x, y) => P("#ff3b3b", x - 4, y + 3, x, y - 6, x + 4, y + 3)),
    ],
    speed: [
      () => B("#ff3b3b", -26, 16, 52, 5),
      () => both((s) => (B("#c98a44", s * 28 - 5, -10, 10, 24), L("#4a2c17", 2, s * 28 - 5, -2, s * 28 + 5, -2))),
      () => {
        L("#4a2c17", 3, -14, -14, -14, -40);
        P("#ffd23f", -14, -40, 10 + wave(10, 4), -34, -14, -27);
      },
    ],
  },
  laser: {
    power: [
      () => both((s) => P("#ff4fd8", s * 18, 18, s * 32, 22, s * 24, 4)),
      () => P("#fff", -6, -28, 0, -42, 6, -28, 0, -22),
      () => O("#ff4fd8", 0, -4, 31 + wave(6, 3), 5),
    ],
    speed: [
      () => both((s) => B("#4db8ff", s * 24 - 3, 0, 6, 18)),
      () => orbit(2, 28, 9, -4, 8, (x, y) => D("#7df9ff", x, y, 5)),
      () => orbit(3, 34, 34, 0, 4, (x, y) => L("#7df9ff", 3, x * 0.65, y * 0.65, x, y)),
    ],
  },
  iceshooter: {
    power: [
      () => B("#1d5f99", -24, 14, 48, 7),
      () => both((s) => B("#bfe9ff", s * 27 - 7, 2, 14, 14)),
      () => P("#e8f8ff", -14, -22, -18, -42, -7, -32, 0, -48, 7, -32, 18, -42, 14, -22),
    ],
    speed: [
      () => B("#4db8ff", -31, -12, 9, 26),
      () => L("#96d7ff", 4, -27, -12, -20, -30, 0, -26),
      () => [0, 1, 2].forEach((i) => D("#e8f8ff", -12 + i * 12, -30 - ((G.t * 25 + i * 7) % 20), 4)),
    ],
  },
  plasma: {
    power: [
      () => both((s) => D("#d58cff", s * 26, 10, 7)),
      () => O("#d58cff", 0, -12, 21, 3),
      () => orbit(3, 29, 13, -22, 3, (x, y) => (D("#fff", x, y, 6), D("#a53dff", x, y, 3.5))),
    ],
    speed: [
      () => both((s) => P("#7dffb0", s * 20, -4, s * 36, 4, s * 20, 12)),
      () => L("#7dffb0", 3, -17, -23, -10, -40, 0, -30, 10, -40, 17, -23),
      () => orbit(8, 33, 33, -4, -6, (x, y, i) => B(i % 2 ? "#7dffb0" : "#d58cff", x - 3, y - 3, 6, 6)),
    ],
  },
  icecube: {
    power: [
      () => both((s) => B("#1d3b5c", s * 26 - 4, -6, 8, 26)),
      () => both((s) => P("#e8f8ff", s * 22, -6, s * 28, -30, s * 34, -6)),
      () => {
        D("#2b2320", 0, 20, 8);
        D("#fff", 0, 19, 6);
        both((s) => D("#2b2320", s * 2.5, 18, 1.5));
      },
    ],
    speed: [
      () => B("#4a4650", -28, 18, 56, 8),
      () => [-20, -7, 7, 20].forEach((x) => D("#c9d1dc", x, 22, 3)),
      () => both((s) => (B("#bfe9ff", s * 31 - 6, -22 + wave(12, 4) * s, 12, 12), L("#4a4650", 3, s * 31, -10, s * 22, 4))),
    ],
  },
  fire: {
    power: [
      () => [-20, -7, 7, 20].forEach((x) => D("#8a8f98", x, 20, 6)),
      () => both((s) => P("#ff6a1f", s * 23, 14, s * 34, -14 - wave(11, 5), s * 38, 14)),
      () => {
        both((s) => P("#2b211b", s * 18, -14, s * 32, -36, s * 8, -16));
        both((s) => D("#fff23d", s * 7, -9, 3));
      },
    ],
    speed: [
      () => B("#2b211b", -33, -2, 12, 14),
      () => L("#c9772b", 4, -27, -2, -27, -24, -10, -22),
      () => orbit(7, 33, 25, -2, 6, (x, y, i) => D(i % 2 ? "#ffd23f" : "#ff3b3b", x, y, 4)),
    ],
  },
};
for (const k of Object.keys(TT)) if (TT[k].base === "fork") ART[k] = ART.fork;
ART.megablender = {
  chop: [
    () => orbit(4, 30, 24, 0, 10, (x, y) => D("#dfe8f5", x, y, 5)),
    () => both((s) => L("#e2453c", 3, s * 10, -4, s * 40, -4 + wave(10, 3))),
    () => {
      [40, 50].forEach((r, i) => O("rgba(226,69,60,.8)", wave(9 + i * 3, 3), 0, r, 3));
      orbit(8, 46, 34, 0, 12, (x, y) => D("#ffffff", x, y, 4));
    },
  ],
  blend: [
    () => orbit(3, 36, 28, 0, 6, (x, y) => O("rgba(180,92,255,.85)", x * 0.5, y * 0.5, 16, 3)),
    () => {
      // witch hat and bubbling cauldron smoke
      P("#2b1b3d", -18, -30, 4, -64, 8, -48, 18, -30);
      B("#2b1b3d", -27, -32, 54, 6);
      B("#8dff2f", -11, -39, 28, 5);
      both((s) => D("#ff4fd8", s * 33, 6 - ((G.t * 24 + s * 8 + 16) % 30), 5));
    },
    () => {
      [46, 56].forEach((r, i) => O("rgba(255,79,216,.7)", wave(7 + i * 4, 4), 0, r, 3));
      orbit(7, 52, 40, 0, 8, (x, y, i) => D(["#ff3b3b", "#ffd23f", "#7ed67e", "#b45cff"][i % 4], x, y, 6));
    },
  ],
};
ART.annihilator = {
  gamma: [
    () => both((s) => B("#8dff2f", s * 30 - 5, -6, 10, 24)),
    () => (L("#d4ff6a", 2.5, 0, -28, 0, -54), D("#ff3b3b", 0, -56, 4)),
    () => orbit(6, 40, 30, 2, 5, (x, y) => D("#c8ff5c", x, y, 5)),
    () => {
      // critical meltdown: a red hot ring
      O("#ff3b3b", 0, 2, 44 + wave(10, 3), 3);
      orbit(4, 44, 32, 2, -7, (x, y) => D("#ffd23f", x, y, 5));
    },
  ],
  nuke: [
    () => both((s) => (B("#6fd321", s * 31 - 8, 2, 16, 22), B("#2f2d33", s * 31 - 8, 9, 16, 4), D("#d4ff6a", s * 31, -3 - wave(7, 3), 4))),
    () => orbit(8, 36, 30, 2, 7, (x, y) => D("#c9d1dc", x, y, 4)),
    () => {
      O("#8dff2f", 0, 2, 40 + wave(8, 3), 2);
      orbit(3, 42, 16, 2, 4, (x, y) => D("#d4ff6a", x, y, 5));
      orbit(3, 16, 42, 2, -5, (x, y) => D("#d4ff6a", x, y, 5));
    },
    () => {
      // missile silos with nukes ready
      both((s) => {
        B("#4a5340", s * 44 - 9, 4, 18, 22);
        B("#e6ebf2", s * 44 - 5, -22, 10, 28);
        P("#e2453c", s * 44 - 5, -22, s * 44, -34, s * 44 + 5, -22);
        B("#ffd23f", s * 44 - 5, -10, 10, 5);
      });
    },
  ],
};
ART.wheatfarm = {
  tractor: [
    () => (B("#d9342b", 22, 4, 22, 10), B("#f5e6c8", 24, -6, 10, 10), D("#2b2320", 27, 16, 6), D("#2b2320", 40, 15, 4)),
    () => (B("#d9342b", -44, 4, 22, 10), B("#f5e6c8", -34, -6, 10, 10), D("#2b2320", -39, 16, 6), D("#2b2320", -26, 15, 4), D("#999999", -34, -10 - ((G.t * 20) % 20), 4)),
    () => orbit(3, 46, 32, 0, 4, (x, y) => (B("#d9342b", x - 8, y - 4, 16, 8), D("#2b2320", x, y + 5, 4))),
    () => {
      O("#ffd23f", 0, 0, 46 + wave(7, 3), 3);
      orbit(6, 48, 34, 0, 6, (x, y) => D("#ffe27a", x, y, 5));
    },
  ],
  wheat: [
    () => both((s) => (L("#c9a23a", 2.5, s * 32, 12, s * 32 + wave(4 + s, 2), -4), D("#f4d56a", s * 32 + wave(4 + s, 2), -6, 4))),
    () => both((s) => (B("#d9342b", s * 34 - 9, 4, 18, 9), D("#2b2320", s * 34 - 5, 15, 5), D("#2b2320", s * 34 + 6, 15, 4))),
    () => orbit(5, 40, 28, 0, 3, (x, y) => D("#ffd23f", x, y, 5)),
    () => {
      // true bread: a golden loaf crown and sparkling wheat
      B("#c98a44", -16, -42, 32, 12);
      D("#e0a85c", -8, -42, 7);
      D("#e0a85c", 8, -42, 7);
      O("#ffd23f", 0, 0, 44 + wave(6, 3), 2);
      orbit(6, 46, 32, 0, 5, (x, y) => D("#fff4b0", x, y, 4));
    },
  ],
};
ART.godthunder = {
  storm: [
    () => both((s) => D("#ffe14d", s * 28, 14 + wave(5 + s, 2), 5)),
    () => orbit(4, 34, 18, -26, 3, (x, y) => D("#bfd8ff", x, y, 4)),
    () => {
      B("#ffe14d", -26, -30, 52, 5);
      orbit(6, 38, 26, -2, 4, (x, y) => D("#ffffff", x, y, 4));
    },
    () => {
      O("#ffe14d", 0, 0, 46 + wave(7, 3), 3);
      orbit(8, 48, 34, 0, 6, (x, y, i) => D(["#ffffff", "#ffe14d"][i % 2], x, y, 5));
    },
  ],
};
ART.antarctica = {
  ice: [
    () => both((s) => D("#ffffff", s * 28, 14 + wave(5 + s, 2), 5)),
    () => orbit(4, 34, 18, -26, 3, (x, y) => D("#cdeeff", x, y, 4)),
    () => {
      B("#cdeeff", -26, -30, 52, 5);
      orbit(6, 38, 26, -2, 4, (x, y) => D("#ffffff", x, y, 4));
    },
    () => {
      O("#9fdcff", 0, 0, 46 + wave(7, 3), 3);
      orbit(8, 48, 34, 0, 6, (x, y, i) => D(["#ffffff", "#9fdcff"][i % 2], x, y, 5));
    },
  ],
};
// Draws the upgrade parts a gadget has earned so far.
ART.odyssey = { power: [], speed: [] };
// the Sink Tower's upgrade parts
ART.sink = {
  power: [
    () => B("#e2453c", -5, -24, 10, 4),
    () => both((s) => D("#bfe9ff", s * 22, 4 + wave(6 + s, 2), 4)),
    () => both((s) => B("#4a4650", s * 22 - 3, -6, 6, 18)),
    () => {
      // tidal wave: a big curling wave on top
      O("rgba(77,184,255,.8)", 0, -14, 28, 5);
      [-20, -8, 4, 16].forEach((x, i) => D("#ffffff", x, -34 + wave(5 + i, 3), 4));
    },
  ],
  speed: [
    () => D("#4db8ff", 12, 8 + wave(7, 3), 3),
    () => both((s) => L("#4db8ff", 2.5, s * 16, -6, s * 26, -2)),
    () => orbit(3, 26, 14, 0, 4, (x, y) => D("#bfe9ff", x, y, 3)),
    () => {
      // flood machine: spinning rings of water
      [30, 42].forEach((r, i) => O("rgba(77,184,255,.6)", wave(9 + i * 3, 3), -2, r, 3));
      orbit(8, 44, 30, -2, 8, (x, y, i) => D(["#4db8ff", "#fff"][i % 2], x, y, 4));
    },
  ],
};
ART.hydrolaser = ART.sink;
ART.frosthose = ART.freezer;
ART.steamoven = ART.toaster;
ART.lasershaker = ART.pepper;
ART.prismoven = ART.micro;
ART.frostlaser = ART.lasertower;
ART.lasertoaster = ART.toaster;
// the Bakery fusions have one path, "bake", drawn like their gadget's Power path
ART.factory = { bake: ART.bakery.coin };
ART.coincannon = { bake: ART.pepper.power };
ART.donut = { bake: ART.toaster.power };
ART.icecream = { bake: ART.freezer.power };
ART.goldzap = { bake: ART.micro.power };
ART.cakemixer = { bake: ART.blender.power };
ART.sugarlaser = { bake: ART.lasertower.power };
ART.syrupfountain = { bake: ART.sink.power };
function drawParts(t, c = cx) {
  if (!t.path || !ART[t.type]) return;
  pc = c;
  pc.save();
  for (const part of ART[t.type][t.path].slice(0, t.lvl)) part();
  pc.restore();
}
function drawTower(c, type, lvl, ang, x, y, hot) {
  if (type === "immobilizer") {
    c.save();
    c.translate(x, y);
    c.fillStyle = "rgba(0,0,0,.2)";
    c.beginPath();
    c.ellipse(2, 15, 20, 7, 0, 0, 7);
    c.fill();
    c.lineJoin = "round";
    c.lineWidth = 2.5;
    c.strokeStyle = "#2b2b30";
    c.fillStyle = "#6d727b";
    rr(c, -17, 4, 34, 11, 3);
    c.fill();
    c.stroke();
    c.fillStyle = "#8a8f98";
    rr(c, -17, -16, 34, 8, 3);
    c.fill();
    c.stroke();
    c.fillStyle = "#4a4e57";
    for (const bx of [-13, -5, 5, 13]) {
      rr(c, bx - 2, -10, 4, 16, 1);
      c.fill();
      c.stroke();
    }
    c.fillStyle = hot ? "#ffd23f" : "#c9ced6";
    c.beginPath();
    c.arc(0, -2, 5, 0, 7);
    c.fill();
    c.stroke();
    c.fillStyle = "#2b2b30";
    c.fillRect(-1.5, -3, 3, 6);
    c.restore();
    return;
  }
  if (type === "odyssey") {
    c.fillStyle = "#ffd740";
    c.beginPath();
    c.arc(x, y, 16, 0, 7);
    c.fill();
    return;
  }
  if (TT[type].mix || type === "bakery") {
    drawMix(c, type, ang, x, y, hot);
    return;
  }
  c.save();
  c.translate(x, y);
  c.fillStyle = "rgba(0,0,0,.2)";
  c.beginPath();
  c.ellipse(2, 15, 20, 7, 0, 0, 7);
  c.fill();
  if (type === "pepper") {
    c.save();
    c.rotate(ang);
    c.fillStyle = "#8a8f98";
    rr(c, 6, -4, 17, 8, 3);
    c.fill();
    c.restore();
    c.fillStyle = "#2f2d33";
    c.beginPath();
    c.arc(0, 0, 15, 0, 7);
    c.fill();
    c.fillStyle = "#d3d8df";
    c.beginPath();
    c.arc(0, -2, 11, 0, 7);
    c.fill();
    c.fillStyle = "#2f2d33";
    for (const [a, b] of [
      [-4, -6],
      [4, -6],
      [0, -2],
      [-4, 2],
      [4, 2],
    ]) {
      c.beginPath();
      c.arc(a, b, 1.5, 0, 7);
      c.fill();
    }
  } else if (type === "toaster") {
    if (hot) {
      c.fillStyle = "#e3b071";
      rr(c, -12, -17, 9, 9, 3);
      c.fill();
      rr(c, 3, -17, 9, 9, 3);
      c.fill();
    }
    const g = c.createLinearGradient(0, -12, 0, 14);
    g.addColorStop(0, "#f3f6f8");
    g.addColorStop(1, "#a9b2ba");
    c.fillStyle = g;
    rr(c, -18, -12, 36, 26, 9);
    c.fill();
    c.fillStyle = "#3a3a40";
    rr(c, -13, -10, 10, 4, 2);
    c.fill();
    rr(c, 3, -10, 10, 4, 2);
    c.fill();
    c.fillStyle = "#e2453c";
    rr(c, 17, -1, 5, 8, 2);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.7)";
    rr(c, -14, -3, 6, 12, 3);
    c.fill();
  } else if (type === "freezer") {
    c.fillStyle = "#bfe6ff";
    rr(c, -16, -16, 32, 32, 7);
    c.fill();
    c.strokeStyle = "#6fb8e8";
    c.lineWidth = 2.5;
    c.stroke();
    c.fillStyle = "rgba(255,255,255,.85)";
    for (const [a, b] of [
      [-11, -11],
      [1, -11],
      [-11, 1],
      [1, 1],
    ]) {
      rr(c, a, b, 10, 10, 3);
      c.fill();
    }
    c.strokeStyle = "#fff";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(12, -20);
    c.lineTo(12, -12);
    c.moveTo(8, -16);
    c.lineTo(16, -16);
    c.stroke();
  } else if (type === "lasertower") {
    c.fillStyle = "#4a4650";
    c.beginPath();
    c.arc(0, 4, 12, 0, 7);
    c.fill();
    c.save();
    c.rotate(ang);
    c.fillStyle = "#c9d1dc";
    rr(c, -17, -6, 34, 12, 6);
    c.fill();
    c.fillStyle = "#2f2d33";
    rr(c, -8, -6, 4, 12, 1);
    c.fill();
    c.fillStyle = "#ffd23f";
    rr(c, 0, -9, 8, 4, 2);
    c.fill();
    c.fillStyle = "#ff2b4e";
    c.beginPath();
    c.arc(18, 0, 4, 0, 7);
    c.fill();
    c.restore();
  } else if (type === "blender") {
    const time = G ? G.t : 0,
      near = G && G.tw.find((o) => o.type === "blender" && o.x === x && o.y === y),
      spin = time * (near && near.whirl > time ? 22 : 3);
    c.fillStyle = "#4a4650";
    rr(c, -15, 6, 30, 12, 4);
    c.fill();
    c.fillStyle = "#ffd23f";
    c.beginPath();
    c.arc(0, 12, 3, 0, 7);
    c.fill();
    c.fillStyle = "rgba(200,235,255,.85)";
    c.beginPath();
    c.moveTo(-14, -18);
    c.lineTo(14, -18);
    c.lineTo(10, 7);
    c.lineTo(-10, 7);
    c.fill();
    c.fillStyle = "rgba(180,92,255,.8)";
    c.beginPath();
    c.moveTo(-11, -6 + Math.sin(spin) * 2);
    c.lineTo(11, -6 - Math.sin(spin) * 2);
    c.lineTo(10, 6);
    c.lineTo(-10, 6);
    c.fill();
    c.strokeStyle = "#e6ebf2";
    c.lineWidth = 3;
    for (let i = 0; i < 4; i++) {
      const a = spin + i * 1.571;
      c.beginPath();
      c.moveTo(0, 2);
      c.lineTo(Math.cos(a) * 10, 2 + Math.sin(a) * 4);
      c.stroke();
    }
    c.fillStyle = "#2f2d33";
    rr(c, -16, -23, 32, 6, 3);
    c.fill();
  } else if (type === "sink") {
    // steel sink with water and a tap, plus a coiled green hose
    c.strokeStyle = "#2f9e44";
    c.lineWidth = 4;
    c.beginPath();
    c.arc(25, 9, 8, 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(25, 9, 3.5, 0, 7);
    c.stroke();
    c.fillStyle = "#cfd8e3";
    rr(c, -19, -3, 38, 22, 6);
    c.fill();
    c.strokeStyle = "#8a97a8";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = "#4db8ff";
    rr(c, -14, 1, 28, 13, 4);
    c.fill();
    c.fillStyle = "rgba(255,255,255,.65)";
    c.beginPath();
    c.arc(-6, 6, 2.5, 0, 7);
    c.fill();
    c.strokeStyle = "#b8c2d0";
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-8, -3);
    c.lineTo(-8, -16);
    c.lineTo(4, -16);
    c.lineTo(4, -9);
    c.stroke();
    c.fillStyle = "#e2453c";
    c.fillRect(-12, -21, 8, 4);
    c.fillStyle = "#4db8ff";
    c.beginPath();
    c.arc(4, -5, 2, 0, 7);
    c.fill();
  } else if (type === "fork") {
    // red horseshoe magnet with a fork pointing at the gummy
    c.fillStyle = "#4a4650";
    c.beginPath();
    c.arc(0, 2, 15, 0, 7);
    c.fill();
    c.save();
    c.rotate(ang);
    c.strokeStyle = "#e2453c";
    c.lineWidth = 8;
    c.beginPath();
    c.arc(0, 0, 10, Math.PI / 2, Math.PI * 1.5);
    c.stroke();
    c.fillStyle = "#e2453c";
    c.fillRect(0, -14, 8, 8);
    c.fillRect(0, 6, 8, 8);
    c.fillStyle = "#fff";
    c.fillRect(8, -14, 4, 8);
    c.fillRect(8, 6, 4, 8);
    c.fillStyle = "#d3d8df";
    c.fillRect(-6, -1.5, 20, 3);
    for (const y of [-5, -1, 3]) c.fillRect(13, y, 9, 2);
    c.fillRect(12, -5, 3, 10);
    c.restore();
  } else {
    c.fillStyle = "#f1f0ec";
    rr(c, -20, -14, 40, 28, 6);
    c.fill();
    c.strokeStyle = "#b9b8b2";
    c.lineWidth = 2;
    c.stroke();
    c.fillStyle = hot ? "#ffb347" : "#3a3f45";
    rr(c, -16, -10, 23, 20, 4);
    c.fill();
    if (hot) {
      c.fillStyle = "rgba(255,240,180,.8)";
      c.beginPath();
      c.arc(-4, 0, 5, 0, 7);
      c.fill();
    }
    c.fillStyle = "#9aa1a8";
    for (let i = 0; i < 3; i++) {
      rr(c, 10, -9 + i * 6, 6, 4, 1.5);
      c.fill();
    }
  }
  c.fillStyle = "#f6c744";
  c.strokeStyle = "#8a5a1f";
  c.lineWidth = 1;
  for (let i = 0; i < lvl; i++) {
    c.beginPath();
    c.arc((i - (lvl - 1) / 2) * 8, 22, 3, 0, 7);
    c.fill();
    c.stroke();
  }
  c.restore();
}
function drawGummy(e) {
  const T = ET[e.type],
    r = T.r,
    b = Math.sin(G.t * 9 + e.id) * 0.09;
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
  const dot = (color, x, y, size) => {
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
      const up = (G.t * 18 + e.id * 5) % 12;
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
  const spikes = (color, count, long, turn = 0) => {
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
    spikes("#e8fdff", 8, 8, G.t);
    dot("#fff", r * 0.45, r * 0.4, 2 + Math.abs(Math.sin(G.t * 5 + e.id)) * 3);
  }
  if (e.type === "king") {
    spikes("#ff3b6b", 12, 10, -G.t * 0.8);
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
        4 + Math.sin(G.t * 4 + i * 2) * 1.5,
      );
  }
  if (e.type === "bandit") {
    // a robber's mask, and the gadget it stole in its arms
    cx.fillStyle = "#231a16";
    cx.fillRect(-r * 0.9, -r * 0.4, r * 1.8, r * 0.5);
    dot("#fff", -r * 0.34, -r * 0.15, r * 0.14);
    dot("#fff", r * 0.34, -r * 0.15, r * 0.14);
    const loot = e.lootId && G.tw.find((o) => o.id === e.lootId);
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
        Math.cos(G.t * 3 + i * 2.1) * (r + 9),
        Math.sin(G.t * 3 + i * 2.1) * (r + 9),
        3,
      );
  }
  if (e.type === "dragon") {
    // flapping wings and horns
    const flap = Math.sin(G.t * 8) * 8;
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
      dot("#cfd4ff", -e.dx * i * r * 0.55, r * 0.35 + Math.sin(G.t * 8 + i) * 3, r * (1 - i * 0.18));
    }
    cx.globalAlpha = 1;
    dot("#ff3b6b", -r * 0.34 + e.dx * r * 0.2, -r * 0.1, 2.4);
    dot("#ff3b6b", r * 0.34 + e.dx * r * 0.2, -r * 0.1, 2.4);
  }
  if (e.type === "glitch") {
    // broken pixels in two colours, jumping about
    const jolt = Math.floor(G.t * 14 + e.id);
    for (let i = 0; i < 7; i++) {
      const px = (((jolt * 37 + i * 53) % 100) / 100 - 0.5) * r * 3.4,
        py = (((jolt * 71 + i * 29) % 100) / 100 - 0.5) * r * 2.6;
      cx.fillStyle = i % 2 ? "#ff2bd6" : "#19e6ff";
      cx.fillRect(px, py, 4, 4);
    }
    cx.fillStyle = "rgba(255,43,214,.5)";
    cx.fillRect(-r, -r * 0.2 + Math.sin(G.t * 30) * 4, r * 2, 3);
  }
  if (e.type === "titan") {
    spikes("#2c3040", 10, 14, G.t * 0.3);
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
        hy = -r * 0.85 + Math.sin(G.t * 4 + sd) * 3;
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
      shape(c, [Math.cos(an - 0.12) * r, Math.sin(an - 0.12) * r], [Math.cos(an) * (r + 20 + Math.sin(G.t * 5 + i) * 5), Math.sin(an) * (r + 20 + Math.sin(G.t * 5 + i) * 5)], [Math.cos(an + 0.12) * r, Math.sin(an + 0.12) * r]);
    });
    for (const [ex, ey] of [[-0.62, -0.5], [0.62, -0.5], [0, -0.72], [-0.3, 0.45], [0.3, 0.45]]) {
      dot("#ffffff", ex * r, ey * r, 6);
      dot("#ff2b6a", ex * r + e.dx * 1.5, ey * r, 3.2);
    }
    for (let i = 0; i < 4; i++) {
      const an = G.t * 2 + (i * 6.283) / 4;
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
    cx.fillRect(r * 0.4, -r - 4 - ((G.t * 20 + e.id) % 8), 4, 4);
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
    cx.fillText("💫", Math.cos(G.t * 6) * r * 0.6, -r * 1.1 + Math.sin(G.t * 6) * 3);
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
    cx.fillRect(e.x - w / 2, e.y - r - 6 - 4 * TS, w, 4 * TS);
    cx.fillStyle = "#5bd16d";
    cx.fillRect(
      e.x - w / 2,
      e.y - r - 6 - 4 * TS,
      w * Math.max(0, e.hp / e.max),
      4 * TS,
    );
  }
}
// TWEAK ME: upgrade colours. First upgrade, second, third.
const PLATE = ["#cd7f32", "#cfd8e3", "#ffc928", "#7df0ff", "#ff5fd0"];
const auraColor = (t) => (THEME[t.path] ? THEME[t.path].color : TT[t.type].orb || "#ffd740");
function star(x, y, points, outer, inner, turn) {
  cx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = turn + (i * Math.PI) / points,
      r = i % 2 ? inner : outer;
    cx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
  }
  cx.closePath();
}
// ---------- gadget details: every tier of every gadget bolts on something new (looks only)
// How fancy a gadget looks, from 0 (new) to 4 (top tier).
const tierOf = (t) => Math.min(4, t.parts ? t.lvl + 1 : t.fused ? Math.max(3, t.lvl + 2) : t.lvl);
// the colour of the extra lights on each kind of gadget
const TRIM = {
  pepper: "#ff5b3d",
  toaster: "#ffb02e",
  freezer: "#6fd8ff",
  micro: "#7dff6a",
  bakery: "#ffd23f",
  fork: "#ff5a8a",
  blender: "#c77dff",
  lasertower: "#ff2b4e",
  sink: "#4db8ff",
};
function circle(x, y, r, fill, stroke, width = 1) {
  cx.beginPath();
  cx.arc(x, y, r, 0, 7);
  if (fill) {
    cx.fillStyle = fill;
    cx.fill();
  }
  if (stroke) {
    cx.strokeStyle = stroke;
    cx.lineWidth = width;
    cx.stroke();
  }
}
function line(x1, y1, x2, y2, color, width) {
  cx.strokeStyle = color;
  cx.lineWidth = width;
  cx.beginPath();
  cx.moveTo(x1, y1);
  cx.lineTo(x2, y2);
  cx.stroke();
}
function shape(fill, ...points) {
  cx.beginPath();
  for (const [x, y] of points) cx.lineTo(x, y);
  cx.closePath();
  cx.fillStyle = fill;
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 0.8;
  cx.stroke();
}
function box(fill, x, y, w, h, r = 2) {
  rr(cx, x, y, w, h, r);
  cx.fillStyle = fill;
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 0.8;
  cx.stroke();
}
// TWEAK ME: the look of each upgrade path. color = its glow, dark/mid/light = its base.
const THEME = {
  power: {
    color: "#ff3a1f",
    dark: "#2a1210",
    mid: "#8e1f14",
    light: "#ff8a3d",
    points: 9,
    deep: 0.62,
  },
  speed: {
    color: "#1fd8ff",
    dark: "#0b2c52",
    mid: "#1677d9",
    light: "#d8fbff",
    points: 3,
    deep: 0.55,
  },
  coin: {
    color: "#ffd000",
    dark: "#7a5200",
    mid: "#e0a800",
    light: "#fff3a8",
    points: 24,
    deep: 0.9,
  },
  cookie: {
    color: "#ff6fb5",
    dark: "#4a2412",
    mid: "#a8642c",
    light: "#ffd1e8",
    points: 11,
    deep: 0.82,
  },
};
function flame(x, y, wide, tall, phase) {
  const flick = Math.sin(G.t * 13 + phase) * 4;
  for (const [color, k] of [
    ["#d4200a", 1],
    ["#ff8a1f", 0.68],
    ["#ffe45c", 0.38],
  ]) {
    cx.beginPath();
    cx.moveTo(x - wide * k, y);
    cx.quadraticCurveTo(
      x - wide * k,
      y - tall * k * 0.55,
      x + flick * k,
      y - (tall + flick) * k,
    );
    cx.quadraticCurveTo(x + wide * k, y - tall * k * 0.45, x + wide * k, y);
    cx.fillStyle = color;
    cx.fill();
  }
}
function coinDisc(x, y, r) {
  circle(x, y, r, "#ffc800", "#8a5c00", 1.2);
  circle(x, y, r * 0.6, null, "#fff3a8", 1);
}
function cookieDisc(x, y, r) {
  circle(x, y, r, "#c98a44", "#5a3417", 1.2);
  for (const [a, b] of [
    [-0.4, -0.3],
    [0.4, 0],
    [-0.1, 0.45],
    [0.15, -0.5],
  ])
    circle(x + a * r, y + b * r, r * 0.16, "#3a1e0c");
}
// Big pieces drawn BEHIND the gadget: one new one for tier 1, 2, 3 and 4.
const BEHIND = {
  // Power: a fiery armoured monster
  power: [
    () => {
      for (const s of [-1, 1]) {
        shape(
          "#8e1f14",
          [s * 12, -10],
          [s * 31, -14],
          [s * 34, 8],
          [s * 18, 14],
        );
        shape("#d9d2cc", [s * 28, -13], [s * 40, -22], [s * 33, -4]);
      }
    },
    () => {
      for (const s of [-1, 1]) {
        shape(
          "#f1e2c4",
          [s * 8, -13],
          [s * 28, -22],
          [s * 31, -44],
          [s * 21, -29],
          [s * 4, -19],
        );
        shape("#7a140e", [s * 28, -33], [s * 31, -44], [s * 24, -34]);
      }
    },
    (t) => {
      glow(0, -20, 52, "#ff5a1f", 0.7);
      for (let i = -3; i <= 3; i++)
        flame(
          i * 12,
          4 - (3 - Math.abs(i)) * 4,
          9,
          38 - Math.abs(i) * 5,
          t.id + i * 2,
        );
    },
    (t) => {
      const flap = Math.sin(G.t * 4 + t.id) * 6;
      for (const s of [-1, 1])
        shape(
          "#3a0b0b",
          [s * 12, -8],
          [s * 36, -52 - flap],
          [s * 63, -40 - flap],
          [s * 52, -26 - flap / 2],
          [s * 62, -10],
          [s * 44, -12],
          [s * 45, 8],
          [s * 28, -2],
          [s * 14, 10],
        );
      for (const s of [-1, 1])
        line(s * 12, -8, s * 36, -52 - flap, "#ff5a1f", 2.5);
    },
  ],
  // Speed: a sleek neon jet
  speed: [
    () => {
      for (const s of [-1, 1])
        shape("#1677d9", [s * 12, -2], [s * 38, -12], [s * 22, 4]);
      for (const s of [-1, 1])
        shape("#d8fbff", [s * 14, 6], [s * 34, 3], [s * 20, 11]);
    },
    (t) => {
      for (const s of [-1, 1]) {
        const long = 14 + Math.sin(G.t * 30 + t.id + s) * 4;
        glow(s * 25, 18, 14, "#1fd8ff", 0.9);
        shape("#6fe8ff", [s * 20, 10], [s * 30, 10], [s * 25, 14 + long]);
        shape(
          "#ffffff",
          [s * 23, 10],
          [s * 27, 10],
          [s * 25, 10 + long * 0.55],
        );
        box("#cfe0f2", s * 25 - 6, -12, 12, 23, 5);
        box("#1677d9", s * 25 - 6, -4, 12, 5, 1);
      }
    },
    (t) => {
      const flap = Math.sin(G.t * 9 + t.id) * 4;
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++)
          shape(
            i % 2 ? "#6fe8ff" : "#ffffff",
            [s * 14, -4 + i * 5],
            [s * (60 - i * 9), -36 + i * 14 - flap],
            [s * (42 - i * 6), -14 + i * 11],
          );
    },
    (t) => {
      glow(0, -4, 60, "#1fd8ff", 0.55);
      for (let i = 0; i < 2; i++) {
        const tilt = i ? -0.5 : 0.5,
          a = G.t * (i ? -5 : 6) + t.id;
        cx.beginPath();
        cx.ellipse(0, -6, 46, 17, tilt, 0, 7);
        cx.strokeStyle = "rgba(120,235,255,.85)";
        cx.lineWidth = 1.8;
        cx.stroke();
        cx.beginPath();
        cx.ellipse(0, -6, 46, 17, tilt, a, a + 1.4);
        cx.strokeStyle = "#ffffff";
        cx.lineWidth = 4;
        cx.stroke();
      }
    },
  ],
  // Coins: a golden treasure pile
  coin: [
    () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 3; i++) coinDisc(s * 26, 12 - i * 4, 6);
    },
    () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 6; i++) coinDisc(s * 37, 12 - i * 4, 6);
    },
    (t) => {
      for (let i = 0; i < 10; i++) {
        const a = Math.PI + (i * Math.PI) / 9;
        line(
          0,
          -8,
          Math.cos(a + Math.sin(G.t + t.id) * 0.1) * 54,
          -8 + Math.sin(a) * 54,
          "rgba(255,215,40,.75)",
          4,
        );
      }
    },
    (t) => {
      glow(0, -20, 58, "#ffd000", 0.75);
      for (let i = 0; i < 7; i++) {
        const k = (G.t * 0.6 + i / 7) % 1;
        coinDisc(-45 + ((i * 37 + t.id) % 90), -62 + k * 65, 5);
      }
    },
  ],
  // Cookies: a sweet shop with giant cookies and sprinkles
  cookie: [
    () => {
      for (const s of [-1, 1]) cookieDisc(s * 27, 8, 9);
    },
    () => {
      for (const s of [-1, 1]) {
        line(s * 31, 8, s * 31, -30, "#ffffff", 4);
        for (let i = 0; i < 5; i++)
          circle(s * 31, -34, 11 - i * 2.2, i % 2 ? "#ffffff" : "#ff6fb5");
      }
    },
    () => cookieDisc(0, -30, 22),
    (t) => {
      glow(0, -20, 55, "#ff6fb5", 0.6);
      for (let i = 0; i < 5; i++) {
        const a = G.t * 1.3 + (i * 6.283) / 5 + t.id;
        cookieDisc(Math.cos(a) * 49, -14 + Math.sin(a) * 28, 8);
      }
    },
  ],
};
// ICE TRAY: its own upgrade looks (instead of the fire, jet, coins and cookies the other gadgets get)
const iceSpike = (x, y, w, h) => shape("#bfeaff", [x - w, y], [x, y - h], [x + w, y], [x, y + h * 0.25]);
function snowflake(x, y, r, color = "#ffffff") {
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI) / 3 + G.t;
    line(x + Math.cos(a) * r, y + Math.sin(a) * r, x - Math.cos(a) * r, y - Math.sin(a) * r, color, 1.6);
  }
}
const ICE_BEHIND = {
  // Power: a frost fortress of crystal spires
  power: [
    () => {
      for (const s of [-1, 1]) {
        iceSpike(s * 26, 8, 6, 16);
        iceSpike(s * 34, 10, 4, 10);
      }
    },
    () => {
      for (const s of [-1, 1]) {
        shape("#8fd4ff", [s * 10, -10], [s * 22, -26], [s * 28, -50], [s * 18, -30], [s * 6, -16]);
        shape("#ffffff", [s * 24, -34], [s * 28, -50], [s * 22, -38]);
      }
    },
    (t) => {
      glow(0, -22, 52, "#7fd8ff", 0.65);
      for (let i = -2; i <= 2; i++) iceSpike(i * 14, 2, 7, 44 - Math.abs(i) * 9 + Math.sin(G.t * 3 + i + t.id) * 2);
    },
    (t) => {
      const flap = Math.sin(G.t * 3 + t.id) * 5;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++)
          shape(i % 2 ? "#e8fbff" : "#6fc3f5", [s * 12, -8], [s * (30 + i * 11), -54 + i * 10 - flap], [s * (22 + i * 11), -26 + i * 8]);
        snowflake(s * 52, -46 - flap, 5);
      }
    },
  ],
  // Speed: a blizzard
  speed: [
    () => {
      for (const s of [-1, 1]) shape("#e8fbff", [s * 12, 0], [s * 36, -9], [s * 24, 6]);
    },
    (t) => {
      for (let i = 0; i < 6; i++) {
        const k = (G.t * 1.5 + i / 6) % 1;
        line(-40 + k * 80, -34 + i * 8, -26 + k * 80, -34 + i * 8, "rgba(255,255,255,.85)", 2);
      }
    },
    (t) => {
      for (let i = 0; i < 4; i++) {
        const a = G.t * 2 + i * 1.57 + t.id;
        snowflake(Math.cos(a) * 40, -14 + Math.sin(a) * 22, 6);
      }
    },
    (t) => {
      const flap = Math.sin(G.t * 5 + t.id) * 6;
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++)
          shape(i % 2 ? "#ffffff" : "#9fdcff", [s * 12, -4], [s * (64 - i * 4), -50 + i * 11 - flap], [s * (50 - i * 4), -36 + i * 11 - flap]);
        glow(s * 56, -40 - flap, 14, "#d8fbff", 0.7);
      }
    },
  ],
};
// TOASTER: its own upgrade looks (toast, coils, butter and jam)
function toastSlice(x, y, w, h, crust = "#a8662a", crumb = "#f3d08a") {
  box(crust, x - w, y - h, w * 2, h * 2, w * 0.4);
  circle(x - w * 0.55, y - h, w * 0.55, crust);
  circle(x + w * 0.55, y - h, w * 0.55, crust);
  box(crumb, x - w * 0.72, y - h * 0.8, w * 1.44, h * 1.6, w * 0.3);
}
function coil(x, y, h, hot) {
  cx.beginPath();
  for (let i = 0; i <= 6; i++) cx.lineTo(x + (i % 2 ? 5 : -5), y - (h * i) / 6);
  cx.strokeStyle = hot ? "#ff5a1f" : "#ff9a3d";
  cx.lineWidth = 2.5;
  cx.stroke();
}
const TOAST_BEHIND = {
  // Power: a red-hot toast furnace
  power: [
    () => {
      for (const s of [-1, 1]) coil(s * 27, 14, 24, true);
    },
    () => {
      for (const s of [-1, 1]) toastSlice(s * 32, -8, 9, 16, "#3a2210", "#7a4a22");
    },
    (t) => {
      glow(0, -20, 52, "#ff5a1f", 0.7);
      for (let i = -2; i <= 2; i++) coil(i * 12, 4, 40 - Math.abs(i) * 6, true);
      for (let i = 0; i < 4; i++) {
        const k = (G.t * 0.7 + i / 4) % 1;
        circle(-22 + i * 15 + Math.sin(G.t * 3 + i) * 4, -30 - k * 30, 4 + k * 4, "rgba(80,70,70," + (0.6 - k * 0.6) + ")");
      }
    },
    (t) => {
      const flap = Math.sin(G.t * 4 + t.id) * 5;
      for (const s of [-1, 1]) {
        cx.save();
        cx.translate(s * 40, -34 - flap);
        cx.rotate(s * 0.7);
        toastSlice(0, 0, 18, 26, "#3a2210", "#c9792e");
        cx.restore();
        line(s * 12, -8, s * 36, -34 - flap, "#ff5a1f", 2.5);
      }
      for (let i = 0; i < 5; i++) {
        const k = (G.t * 0.8 + i / 5) % 1;
        circle(-40 + i * 20, -10 - k * 50, 2, "#ffb43d");
      }
    },
  ],
  // Speed: toast slices that zoom
  speed: [
    () => {
      for (const s of [-1, 1]) shape("#f3d08a", [s * 12, 0], [s * 36, -9], [s * 24, 6]);
    },
    () => {
      for (let i = 0; i < 6; i++) {
        const k = (G.t * 1.6 + i / 6) % 1;
        line(-40 + k * 80, -34 + i * 8, -24 + k * 80, -34 + i * 8, "rgba(255,225,160,.9)", 2);
      }
    },
    (t) => {
      for (let i = 0; i < 3; i++) {
        const a = G.t * 2.4 + i * 2.1 + t.id;
        cx.save();
        cx.translate(Math.cos(a) * 42, -14 + Math.sin(a) * 22);
        cx.rotate(a);
        toastSlice(0, 0, 6, 8);
        cx.restore();
      }
    },
    (t) => {
      const flap = Math.sin(G.t * 5 + t.id) * 6;
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          cx.save();
          cx.translate(s * (28 + i * 11), -20 - i * 8 - flap);
          cx.rotate(s * (0.5 + i * 0.22));
          toastSlice(0, 0, 8, 13, "#c9792e", i % 2 ? "#ffe9b0" : "#f3d08a");
          cx.restore();
        }
      glow(0, -20, 50, "#ffd27a", 0.5);
    },
  ],
};
const OWN_BEHIND = { freezer: ICE_BEHIND, toaster: TOAST_BEHIND };
// MICROWAVE: its own upgrade looks (radar dishes and spinning plates)
function dish(x, y, r, color) {
  cx.beginPath();
  cx.ellipse(x, y, r, r * 0.45, 0, 0, 7);
  cx.fillStyle = color;
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 1;
  cx.stroke();
}
function waveArcs(x, y, n, color, spread) {
  cx.strokeStyle = color;
  cx.lineWidth = 2.5;
  for (let i = 0; i < n; i++) {
    const k = (G.t * 1.2 + i / n) % 1;
    cx.globalAlpha = 1 - k;
    cx.beginPath();
    cx.arc(x, y, 8 + k * spread, -2.2, -0.9);
    cx.stroke();
  }
  cx.globalAlpha = 1;
}
const MICRO_BEHIND = {
  // Power: radar dishes blasting waves
  power: [
    () => {
      for (const s of [-1, 1]) {
        line(s * 26, 12, s * 26, -4, "#8a8f98", 3);
        dish(s * 26, -6, 8, "#cfd5dc");
      }
    },
    () => {
      for (const s of [-1, 1]) {
        line(s * 32, 12, s * 32, -24, "#8a8f98", 4);
        dish(s * 32, -28, 13, "#e6ebf2");
        circle(s * 32, -30, 3, "#ff3b3b");
      }
    },
    (t) => {
      glow(0, -22, 52, "#7dff6a", 0.6);
      for (const s of [-1, 1]) waveArcs(s * 32, -28, 3, "#7dff6a", 30);
    },
    (t) => {
      for (const s of [-1, 1]) {
        glow(s * 40, -40, 26, "#7dff6a", 0.7);
        for (let i = 0; i < 4; i++) {
          const k = (G.t * 1.5 + i / 4) % 1;
          cx.globalAlpha = 1 - k;
          cx.strokeStyle = i % 2 ? "#ffffff" : "#7dff6a";
          cx.lineWidth = 3;
          cx.beginPath();
          cx.arc(s * 14, -4, 20 + k * 50, s < 0 ? 3.6 : -0.5, s < 0 ? 4.9 : 0.8);
          cx.stroke();
        }
        cx.globalAlpha = 1;
        shape("#3a4a2a", [s * 14, -6], [s * 40, -52], [s * 54, -40], [s * 28, -2]);
      }
    },
  ],
  // Speed: spinning plates and hyper rings
  speed: [
    () => {
      for (const s of [-1, 1]) dish(s * 28, 8, 11, "#d8fbff");
    },
    (t) => {
      for (const s of [-1, 1]) {
        dish(s * 30, 8, 12, "#d8fbff");
        const a = G.t * 6 * s;
        circle(s * 30 + Math.cos(a) * 7, 8 + Math.sin(a) * 3, 2.5, "#1677d9");
      }
    },
    (t) => {
      for (let i = 0; i < 3; i++) {
        const a = G.t * 2.6 + i * 2.1 + t.id;
        dish(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 8, "#ffffff");
      }
    },
    (t) => {
      glow(0, -18, 50, "#4dd2ff", 0.55);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -16, 48 - i * 6, 16 - i * 2, G.t * (2 + i) , 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#4dd2ff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (const s of [-1, 1]) shape("#d8fbff", [s * 12, -4], [s * 58, -30], [s * 40, -6], [s * 56, 4], [s * 20, 6]);
    },
  ],
};
OWN_BEHIND.micro = MICRO_BEHIND;
// BLENDER: its own upgrade looks (spinning blades and a fruit whirlwind)
function bladeFan(x, y, r, spin, color) {
  for (let i = 0; i < 4; i++) {
    const a = spin + (i * Math.PI) / 2;
    shape(color, [x, y], [x + Math.cos(a - 0.35) * r, y + Math.sin(a - 0.35) * r * 0.5], [x + Math.cos(a + 0.25) * r, y + Math.sin(a + 0.25) * r * 0.5]);
  }
  circle(x, y, r * 0.18, "#4a2c6b");
}
const FRUIT = ["#ff3b5c", "#ffe14d", "#4d6bff", "#7be04a"];
const fruit = (x, y, r, i) => circle(x, y, r, FRUIT[i % 4], "rgba(35,22,25,.7)", 0.8);
const BLEND_BEHIND = {
  // Power: giant spinning blades
  power: [
    () => {
      for (const s of [-1, 1]) bladeFan(s * 27, 8, 11, G.t * 8 * s, "#cfd5dc");
    },
    () => {
      for (const s of [-1, 1]) {
        line(s * 32, 12, s * 32, -22, "#8a8f98", 4);
        bladeFan(s * 32, -24, 15, G.t * 9 * s, "#e6ebf2");
      }
    },
    (t) => {
      glow(0, -26, 55, "#c77dff", 0.65);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -8 - i * 14, 34 - i * 6, 9 - i, 0, 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#c77dff";
        cx.lineWidth = 3;
        cx.stroke();
      }
    },
    (t) => {
      for (const s of [-1, 1]) {
        glow(s * 44, -36, 30, "#c77dff", 0.6);
        bladeFan(s * 44, -36, 30, G.t * 7 * s, "#e6ebf2");
        bladeFan(s * 44, -36, 20, -G.t * 9 * s, "#c77dff");
        line(s * 12, -6, s * 44, -36, "#4a2c6b", 3);
      }
    },
  ],
  // Speed: a whirling smoothie vortex
  speed: [
    () => {
      for (const s of [-1, 1]) {
        cx.beginPath();
        cx.arc(s * 28, 6, 9, G.t * 6, G.t * 6 + 4.5);
        cx.strokeStyle = "#e8d4ff";
        cx.lineWidth = 3;
        cx.stroke();
      }
    },
    () => {
      for (let i = 0; i < 2; i++) {
        cx.beginPath();
        for (let k = 0; k < 30; k++) {
          const a = k * 0.3 + G.t * 4 + i * 3.14,
            r = 8 + k * 1.3;
          k ? cx.lineTo(Math.cos(a) * r, 6 + Math.sin(a) * r * 0.35) : cx.moveTo(Math.cos(a) * r, 6 + Math.sin(a) * r * 0.35);
        }
        cx.strokeStyle = i ? "#ffffff" : "#c77dff";
        cx.lineWidth = 2.5;
        cx.stroke();
      }
    },
    (t) => {
      for (let i = 0; i < 4; i++) {
        const a = G.t * 2.8 + i * 1.57 + t.id;
        fruit(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 6, i);
      }
    },
    (t) => {
      glow(0, -20, 52, "#e08aff", 0.6);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -18 - i * 6, 52 - i * 10, 18 - i * 3, G.t * (2 + i), 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#c77dff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const a = -G.t * 3 + i * 1.047;
        fruit(Math.cos(a) * 52, -18 + Math.sin(a) * 18, 5, i);
      }
    },
  ],
};
OWN_BEHIND.blender = BLEND_BEHIND;
// FORK MAGNET: its own upgrade looks (horseshoe magnets, flying forks, a coin vacuum)
function horseshoe(x, y, r, rot, red = "#e2453c", blue = "#e6ebf2") {
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot);
  cx.lineCap = "butt";
  cx.lineWidth = r * 0.5;
  cx.strokeStyle = red;
  cx.beginPath();
  cx.arc(0, 0, r, Math.PI, Math.PI * 1.5);
  cx.stroke();
  cx.strokeStyle = "#c8ccd2";
  cx.beginPath();
  cx.arc(0, 0, r, Math.PI * 1.5, Math.PI * 2);
  cx.stroke();
  cx.lineWidth = r * 0.5;
  line(-r, 0, -r, r * 0.9, red, r * 0.5);
  line(r, 0, r, r * 0.9, "#c8ccd2", r * 0.5);
  line(-r, r * 0.9 - 2, -r, r * 0.9 + 3, blue, r * 0.5);
  line(r, r * 0.9 - 2, r, r * 0.9 + 3, blue, r * 0.5);
  cx.restore();
}
function flyFork(x, y, len, rot, color = "#dfe4ea") {
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot);
  line(0, len * 0.5, 0, -len * 0.1, color, 2.5);
  for (const s of [-3, 0, 3]) line(s, -len * 0.1, s, -len * 0.5, color, 1.6);
  line(-3, -len * 0.1, 3, -len * 0.1, color, 2);
  cx.restore();
}
const FORK_BEHIND = {
  // Power: a metal maelstrom of flying forks
  power: [
    () => {
      for (const s of [-1, 1]) horseshoe(s * 27, 4, 9, s * 0.4);
    },
    () => {
      for (const s of [-1, 1]) {
        for (let i = 0; i < 2; i++) flyFork(s * (30 + i * 9), 8, 34 - i * 8, s * (0.15 + i * 0.2));
        horseshoe(s * 31, -20, 7, 0);
      }
    },
    (t) => {
      glow(0, -22, 52, "#8fa3ff", 0.6);
      for (let i = 0; i < 6; i++) {
        const a = G.t * 2.2 + (i * 6.283) / 6 + t.id;
        flyFork(Math.cos(a) * 40, -14 + Math.sin(a) * 22, 18, a + 1.57);
      }
    },
    (t) => {
      const flap = Math.sin(G.t * 4 + t.id) * 4;
      for (const s of [-1, 1]) {
        glow(s * 42, -30 - flap, 30, "#8fa3ff", 0.55);
        horseshoe(s * 42, -34 - flap, 26, s * 0.6);
        for (let i = 0; i < 3; i++) flyFork(s * (28 + i * 14), -12 - i * 14 - flap, 24, s * (0.9 + i * 0.3));
      }
      for (let i = 0; i < 3; i++) {
        const k = (G.t * 1.5 + i / 3) % 1;
        line(-30 + k * 60, -50, -22 + k * 60, -38, "#fff", 2);
      }
    },
  ],
  // Speed: a coin vacuum
  speed: [
    () => {
      for (const s of [-1, 1]) horseshoe(s * 27, 6, 9, s * 0.4, "#ffd000", "#fff3a8");
    },
    () => {
      for (let i = 0; i < 6; i++) {
        const k = (G.t * 0.9 + i / 6) % 1,
          a = (i * 6.283) / 6;
        coinDisc(Math.cos(a) * (44 - k * 36), -6 + Math.sin(a) * (24 - k * 20), 4 - k * 2);
      }
    },
    (t) => {
      glow(0, -20, 52, "#ffd000", 0.6);
      for (const s of [-1, 1]) horseshoe(s * 33, -16, 13, s * 0.5, "#ffd000", "#fff3a8");
      for (let i = 0; i < 4; i++) {
        const a = G.t * 2.4 + i * 1.57 + t.id;
        coinDisc(Math.cos(a) * 44, -14 + Math.sin(a) * 24, 5);
      }
    },
    (t) => {
      glow(0, -22, 56, "#ffd000", 0.6);
      for (const s of [-1, 1]) {
        horseshoe(s * 44, -34, 28, s * 0.6, "#ffd000", "#fff3a8");
        horseshoe(s * 44, -34, 16, s * 0.6, "#ffffff", "#ffffff");
      }
      for (let i = 0; i < 8; i++) {
        const k = (G.t * 1.1 + i / 8) % 1,
          a = (i * 6.283) / 8;
        coinDisc(Math.cos(a) * (60 - k * 50), -14 + Math.sin(a) * (30 - k * 24), 5 - k * 2);
      }
    },
  ],
};
OWN_BEHIND.fork = FORK_BEHIND;
// LASER TOWER: its own upgrade looks (red cannons and crystals, mirrors and prisms)
const RAINBOW = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
function prism(x, y, r, rot, color) {
  const p = (k) => [x + Math.cos(rot + k * 2.094) * r, y + Math.sin(rot + k * 2.094) * r];
  shape(color, p(0), p(1), p(2));
}
function mirror(x, y, w, rot) {
  cx.save();
  cx.translate(x, y);
  cx.rotate(rot);
  box("#d8fbff", -w, -2.5, w * 2, 5, 1.5);
  cx.restore();
}
const LASER_BEHIND = {
  // Power: red crystals and heavy cannons
  power: [
    () => {
      for (const s of [-1, 1]) {
        box("#4a4f5a", s * 27 - 5, -6, 10, 22, 3);
        box("#ff2b4e", s * 27 - 3, -12, 6, 8, 2);
      }
    },
    () => {
      for (const s of [-1, 1]) {
        shape("#ff2b4e", [s * 30, 12], [s * 24, -18], [s * 30, -34], [s * 36, -18]);
        shape("#ff9aad", [s * 30, 12], [s * 24, -18], [s * 30, -34]);
      }
    },
    (t) => {
      glow(0, -22, 52, "#ff2b4e", 0.65);
      for (let i = 0; i < 2; i++) {
        cx.beginPath();
        cx.arc(0, -20, 30 + i * 9, G.t * (i ? -1.5 : 1.5), G.t * (i ? -1.5 : 1.5) + 4.4);
        cx.strokeStyle = i ? "#ffffff" : "#ff2b4e";
        cx.lineWidth = 3;
        cx.stroke();
      }
    },
    (t) => {
      const flap = Math.sin(G.t * 3 + t.id) * 4;
      for (const s of [-1, 1]) {
        shape("#7a0f26", [s * 12, -6], [s * 30, -56 - flap], [s * 66, -46 - flap], [s * 50, -28], [s * 60, -8], [s * 30, -10]);
        shape("#ff2b4e", [s * 18, -10], [s * 32, -46 - flap], [s * 52, -40 - flap], [s * 40, -24]);
        line(s * 12, -6, s * 66, -46 - flap, "#ffd0d8", 2);
        glow(s * 62, -46 - flap, 12, "#ff2b4e", 0.8);
      }
    },
  ],
  // Speed: mirrors, bouncing beams and prisms
  speed: [
    () => {
      for (const s of [-1, 1]) mirror(s * 28, 4, 9, s * 0.7);
    },
    (t) => {
      for (const s of [-1, 1]) mirror(s * 34, -6, 9, s * 0.7);
      cx.beginPath();
      [[-34, -6], [0, -34], [34, -6], [0, 22], [-34, -6]].forEach(([x, y], i) => (i ? cx.lineTo(x, y) : cx.moveTo(x, y)));
      cx.strokeStyle = "rgba(77,200,255," + (0.5 + Math.sin(G.t * 12) * 0.3) + ")";
      cx.lineWidth = 2;
      cx.stroke();
    },
    (t) => {
      for (let i = 0; i < 3; i++) {
        const a = G.t * 2.2 + i * 2.1 + t.id;
        prism(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 7, a * 2, RAINBOW[(i * 2) % 6]);
      }
    },
    (t) => {
      glow(0, -22, 55, "#ffffff", 0.4);
      for (const s of [-1, 1]) {
        prism(s * 46, -34, 22, G.t * 0.8 * s, "rgba(220,245,255,.9)");
        prism(s * 46, -34, 12, -G.t * 1.2 * s, "#ffffff");
      }
      for (let i = 0; i < 6; i++) {
        const a = -2.6 + i * 0.4 + Math.sin(G.t * 2 + i) * 0.1;
        line(0, -20, Math.cos(a) * 66, -20 + Math.sin(a) * 44, RAINBOW[i], 2);
      }
    },
  ],
};
OWN_BEHIND.lasertower = LASER_BEHIND;
// SINK: its own upgrade looks (taps, tidal waves, bubbles and rubber ducks)
function tap(x, y, s) {
  line(x, y + 10, x, y - 6, "#b8c0cc", 4);
  line(x, y - 6, x + s * 7, y - 6, "#b8c0cc", 4);
  circle(x + s * 7, y - 3, 1.8, "#4db8ff");
}
function tidalWave(x, y, w, h, s) {
  cx.beginPath();
  cx.moveTo(x, y);
  cx.quadraticCurveTo(x + s * w * 0.3, y - h * 1.1, x + s * w * 0.9, y - h);
  cx.quadraticCurveTo(x + s * w * 0.55, y - h * 0.7, x + s * w * 0.6, y - h * 0.45);
  cx.quadraticCurveTo(x + s * w * 0.9, y - h * 0.1, x + s * w, y);
  cx.closePath();
  cx.fillStyle = "#3fa9f5";
  cx.fill();
  cx.strokeStyle = "rgba(35,22,25,.7)";
  cx.lineWidth = 0.8;
  cx.stroke();
  cx.beginPath();
  cx.arc(x + s * w * 0.86, y - h * 0.98, w * 0.08, 0, 7);
  cx.fillStyle = "#ffffff";
  cx.fill();
}
function duck(x, y, r) {
  circle(x, y, r, "#ffd21f", "#b8860b", 1);
  circle(x - r * 0.55, y - r * 0.9, r * 0.6, "#ffd21f", "#b8860b", 1);
  shape("#ff8a1f", [x - r * 1.1, y - r * 0.95], [x - r * 1.7, y - r * 0.8], [x - r * 1.1, y - r * 0.65]);
  circle(x - r * 0.6, y - r * 1.05, r * 0.14, "#1c0a02");
}
const bubble = (x, y, r) => circle(x, y, r, "rgba(200,235,255,.45)", "#ffffff", 1.2);
const SINK_BEHIND = {
  // Power: tidal waves
  power: [
    () => {
      for (const s of [-1, 1]) {
        tap(s * 27, 8, -s);
        for (let i = 0; i < 2; i++) circle(s * 27 - s * 7, 8 + ((G.t * 30 + i * 8) % 16), 1.6, "#4db8ff");
      }
    },
    () => {
      for (const s of [-1, 1]) {
        cx.beginPath();
        cx.moveTo(s * 30, 12);
        cx.quadraticCurveTo(s * 34, -40, s * 14, -30 - Math.sin(G.t * 6) * 3);
        cx.strokeStyle = "#7fd0ff";
        cx.lineWidth = 5;
        cx.stroke();
        cx.strokeStyle = "#ffffff";
        cx.lineWidth = 1.5;
        cx.stroke();
      }
    },
    (t) => {
      glow(0, -22, 52, "#4db8ff", 0.65);
      for (const s of [-1, 1]) tidalWave(s * 8, 8, 40, 42 + Math.sin(G.t * 3 + t.id) * 3, s);
    },
    (t) => {
      const sway = Math.sin(G.t * 2.5 + t.id) * 4;
      for (const s of [-1, 1]) {
        tidalWave(s * 10, 8, 62, 66 + sway, s);
        tidalWave(s * 10, 12, 44, 40 + sway, s);
      }
      glow(0, -30, 40, "#9fe0ff", 0.55);
      for (let i = 0; i < 6; i++) {
        const k = (G.t * 0.8 + i / 6) % 1;
        bubble(-30 + i * 12, -40 - k * 26, 3);
      }
    },
  ],
  // Speed: bubbles, ducks and a flood
  speed: [
    () => {
      for (const s of [-1, 1]) {
        bubble(s * 26, 8, 6);
        bubble(s * 32, -2, 3.5);
      }
    },
    (t) => {
      for (const s of [-1, 1]) duck(s * 30, 8 + Math.sin(G.t * 3 + s) * 2, 8);
      for (let i = 0; i < 4; i++) bubble(-30 + i * 20, -4 - ((G.t * 25 + i * 9) % 30), 3);
    },
    (t) => {
      for (let i = 0; i < 4; i++) {
        const a = G.t * 2.4 + i * 1.57 + t.id,
          x = Math.cos(a) * 42,
          y = -14 + Math.sin(a) * 22;
        if (i % 2) duck(x, y, 6);
        else bubble(x, y, 7);
      }
    },
    (t) => {
      glow(0, -16, 56, "#3fa9f5", 0.6);
      for (let i = 0; i < 4; i++) {
        cx.beginPath();
        cx.ellipse(0, 6, 28 + i * 11 + ((G.t * 14) % 11), 10 + i * 4, 0, 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#4db8ff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++) {
          const k = (G.t * 1.2 + i / 4) % 1;
          circle(s * (22 + k * 34), 0 - Math.sin(k * 3.14) * 50, 4 - k * 2, "#bfe8ff");
        }
      duck(0, -36 + Math.sin(G.t * 3) * 2, 10);
    },
  ],
};
OWN_BEHIND.sink = SINK_BEHIND;
// PEPPER SHAKER: its own upgrade looks (peppercorns, catapults, a pepper castle, a plasma accelerator)
const corn = (x, y, r) => {
  circle(x, y, r, "#2f2d33", "#111", 0.8);
  circle(x - r * 0.3, y - r * 0.3, r * 0.25, "rgba(255,255,255,.6)");
};
function catapult(x, y, s, fling) {
  line(x, y + 8, x + s * 10, y + 8, "#6b4a2a", 4);
  line(x + s * 5, y + 8, x + s * (5 - fling * 5), y - 10 - fling * 4, "#8a5c2e", 3.5);
  corn(x + s * (5 - fling * 5), y - 14 - fling * 4, 4.5);
}
function tower(x, y, w, h) {
  box("#8a8f98", x - w, y - h, w * 2, h, 2);
  for (let i = 0; i < 3; i++) box("#8a8f98", x - w + i * (w * 0.75), y - h - 5, w * 0.55, 5, 1);
  box("#2f2d33", x - 2, y - h * 0.6, 4, 7, 1.5);
}
const PEPPER_BEHIND = {
  // Power: a pepper castle
  power: [
    () => {
      for (const s of [-1, 1]) {
        corn(s * 27, 12, 6);
        corn(s * 33, 5, 5);
        corn(s * 24, 4, 4.5);
      }
    },
    () => {
      for (const s of [-1, 1]) catapult(s * 26, 8, s, 0.5 + Math.sin(G.t * 3 + s) * 0.5);
    },
    (t) => {
      for (const s of [-1, 1]) tower(s * 32, 12, 8, 30);
      tower(0, -10, 11, 24);
    },
    (t) => {
      glow(0, -26, 55, "#c4572f", 0.5);
      for (const s of [-1, 1]) {
        tower(s * 44, 12, 10, 52);
        shape("#c0392b", [s * 44 - 11, -44], [s * 44 + 11, -44], [s * 44, -62]);
        catapult(s * 22, -8, s, 0.5 + Math.sin(G.t * 4 + s) * 0.5);
      }
      for (let i = 0; i < 5; i++) {
        const k = (G.t * 0.7 + i / 5) % 1;
        corn(-30 + i * 15, -30 - k * 40, 3);
      }
    },
  ],
  // Speed: a plasma accelerator
  speed: [
    () => {
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) corn(s * (24 + ((G.t * 30 + i * 9) % 18)), 6 + i * 3, 2.2);
    },
    (t) => {
      for (const s of [-1, 1]) {
        box("#8a8f98", s * 29 - 5, -2, 10, 18, 3);
        box("#2f2d33", s * 29 - 6, -6, 12, 6, 2);
        line(s * 29, -10, s * 29 + 7, -10 + Math.sin(G.t * 10) * 3, "#c8ccd2", 2);
      }
    },
    (t) => {
      for (let i = 0; i < 4; i++) {
        const a = G.t * 3 + i * 1.57 + t.id;
        for (let k = 1; k <= 3; k++) circle(Math.cos(a - k * 0.18) * 42, -14 + Math.sin(a - k * 0.18) * 22, 3 - k * 0.6, "rgba(60,50,70," + (0.7 - k * 0.2) + ")");
        corn(Math.cos(a) * 42, -14 + Math.sin(a) * 22, 5);
      }
    },
    (t) => {
      glow(0, -18, 55, "#b06bff", 0.6);
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(0, -14, 48 - i * 9, 16 - i * 2, G.t * (2.5 + i), 0, 7);
        cx.strokeStyle = i % 2 ? "#ffffff" : "#b06bff";
        cx.lineWidth = 3;
        cx.stroke();
      }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(s * 18, -16 + i * 6, s * (60 - i * 4), -16 + i * 6, "rgba(200,160,255,.8)", 2);
    },
  ],
};
OWN_BEHIND.pepper = PEPPER_BEHIND;
// the base the gadget stands on: its shape and colour show which path it is on
function drawStand(t) {
  const tier = tierOf(t);
  if (!tier) return;
  const theme = THEME[t.path],
    color = theme ? theme.color : TRIM[baseOf(t.type)] || "#ffd740",
    skin = theme || {
      dark: "#2b2448",
      mid: "#6b6f86",
      light: "#e6ebf2",
      points: 8,
      deep: 0.8,
    };
  cx.save();
  cx.translate(0, 7);
  cx.scale(1, 0.78);
  const spin =
    t.path === "speed" ? G.t * (1 + tier) : t.path === "power" ? 0 : G.t * 0.5;
  const jagged = (r, turn) =>
    Array.from({ length: skin.points * 2 }, (_, i) => {
      const d = i % 2 ? r * skin.deep : r,
        a = (i * Math.PI) / skin.points + turn;
      return [Math.cos(a) * d, Math.sin(a) * d];
    });
  if (tier >= 3) glow(0, 0, 50, color, 0.45 + Math.sin(G.t * 4 + t.id) * 0.12);
  shape(skin.dark, ...jagged(27 + tier * 4, spin + t.id));
  if (tier >= 2)
    shape(skin.light, ...jagged(23 + tier * 2.5, -spin * 0.5 + t.id + 0.3));
  circle(0, 0, 23, skin.mid, skin.dark, 1.5);
  for (let i = 0; i < 3 + tier * 2; i++) {
    const a = (i * 6.283) / (3 + tier * 2);
    circle(Math.cos(a) * 20, Math.sin(a) * 20, 1.6, skin.light);
  }
  if (tier >= 4) {
    cx.setLineDash([9, 5, 2, 5]);
    cx.lineDashOffset = -G.t * 22;
    circle(0, 0, 40, null, color, 3);
    cx.lineDashOffset = G.t * 16;
    circle(0, 0, 45, null, "#ffffff", 1);
    cx.setLineDash([]);
  }
  cx.restore();
  // biggest pieces first, so smaller ones stay visible in front
  // a fusion is two gadgets in one: its left half is dressed like the first, its right half like the second
  const pair = t.parts ? [baseOf(t.parts[0]), baseOf(t.parts[1])] : TT[t.type].mix;
  if (pair)
    pair.forEach((g, side) => {
      const behind = (OWN_BEHIND[g] || BEHIND)[t.path];
      if (!behind) return;
      cx.save();
      cx.beginPath();
      cx.rect(side ? 0 : -300, -300, 300, 600);
      cx.clip();
      for (let i = tier - 1; i >= 0; i--) behind[i](t);
      cx.restore();
    });
  else {
    const behind = (OWN_BEHIND[baseOf(t.type)] || BEHIND)[t.path];
    if (behind) {
      cx.save();
      for (let i = tier - 1; i >= 0; i--) behind[i](t);
      cx.restore();
    }
  }
}
// For each gadget: what gets added at tier 1, 2, 3 and 4. s is -1 for left, 1 for right.
const EXTRAS = {
  pepper: [
    // chilli peppers
    () => {
      for (const s of [-1, 1]) {
        shape("#e2352b", [s * 14, 2], [s * 23, 6], [s * 24, 18], [s * 17, 10]);
        box("#3f9b3f", s * 15 - 2, -1, 4, 4);
      }
    },
    // peppercorn ammo belt
    () => {
      for (let i = -3; i <= 3; i++) {
        circle(i * 5.5, 19 - Math.abs(i) * 1.3, 3.2, "#d9ac4a", "#4a2c17", 0.8);
        circle(i * 5.5, 18 - Math.abs(i) * 1.3, 1.5, "#2b2320");
      }
    },
    // twin side cannons
    (t) => {
      for (const s of [-1, 1]) {
        cx.save();
        cx.translate(s * 23, -6);
        cx.rotate(t.ang);
        box("#555b68", -2, -3.5, 18, 7);
        box("#22202a", 14, -4.5, 5, 9);
        cx.restore();
        circle(s * 23, -6, 6, "#8a3a22", "#2b1a14", 1);
      }
    },
    // red war banner
    (t) => {
      const wave = Math.sin(G.t * 6 + t.id) * 3;
      line(0, -12, 0, -43, "#5a3a1a", 2.5);
      shape(
        "#d4202a",
        [1, -43],
        [22, -40 + wave],
        [16, -35],
        [22, -29 + wave],
        [1, -29],
      );
      circle(8, -36 + wave / 2, 3, "#ffd23f");
      circle(0, -45, 2.5, "#ffd23f");
    },
  ],
  toaster: [
    // popping toast slices
    () => {
      for (const s of [-1, 1]) {
        const y = -22 - Math.max(0, Math.sin(G.t * 3 + s)) * 5;
        box("#c98a44", s * 7 - 6, y, 12, 11, 4);
        box("#f7e2b5", s * 7 - 3.5, y + 3, 7, 6);
      }
    },
    // butter and jam jars
    () => {
      box("#ffe66b", -29, 2, 12, 9);
      box("#fff6c2", -27, 0, 8, 4);
      box("#b3245c", 18, -2, 11, 14, 3);
      box("#eceff3", 17, -5, 13, 4);
    },
    // smoking chimneys
    (t) => {
      for (const s of [-1, 1]) {
        box("#8c4a34", s * 20 - 4, -22, 8, 18);
        box("#5a2e20", s * 20 - 5, -25, 10, 4);
        for (let i = 0; i < 3; i++) {
          const k = (G.t * 0.8 + i / 3 + t.id * 0.1) % 1;
          circle(
            s * 20 + Math.sin(k * 6) * 3,
            -27 - k * 20,
            2 + k * 4,
            "rgba(235,230,230," + (0.7 - k * 0.7) + ")",
          );
        }
      }
    },
    // a giant golden crown
    () => {
      shape(
        "#ffd23f",
        [-15, -25],
        [-17, -43],
        [-8, -34],
        [0, -47],
        [8, -34],
        [17, -43],
        [15, -25],
      );
      for (const x of [-9, 0, 9])
        circle(x, -29, 2.4, x ? "#4fd8ff" : "#ff3b6b", "#fff", 0.7);
    },
  ],
  freezer: [
    // hanging icicles
    () => {
      for (let i = -2; i <= 2; i++)
        shape(
          "#dff6ff",
          [i * 7 - 3.5, 12],
          [i * 7 + 3.5, 12],
          [i * 7, i % 2 ? 22 : 28],
        );
    },
    // snow piles and a scarf
    () => {
      for (const s of [-1, 1])
        for (const [x, y, r] of [
          [23, 10, 6],
          [28, 13, 4],
          [19, 14, 4],
        ])
          circle(s * x, y, r, "#ffffff", "#a9d8ee", 0.8);
      box("#e2453c", -14, 9, 28, 5);
      box("#e2453c", 7, 11, 6, 12);
    },
    // tall ice crystals
    () => {
      for (const s of [-1, 1]) {
        shape("#8fdcff", [s * 15, 2], [s * 20, -28], [s * 26, 2]);
        shape("#e4f8ff", [s * 20, -28], [s * 20, 2], [s * 26, 2]);
        shape("#6fc4f2", [s * 23, 6], [s * 32, -12], [s * 31, 9]);
      }
    },
    // a spinning giant snowflake
    () => {
      glow(0, -34, 22, "#bfeeff", 0.9);
      for (let i = 0; i < 6; i++) {
        const a = (i * 6.283) / 6 + G.t,
          x = Math.cos(a),
          y = Math.sin(a);
        line(0, -34, x * 13, -34 + y * 13, "#2f8fd0", 3.5);
        line(0, -34, x * 13, -34 + y * 13, "#ffffff", 1.8);
        circle(x * 9, -34 + y * 9, 2, "#ffffff");
      }
    },
  ],
  micro: [
    // control dials
    (t) => {
      for (const x of [-9, 0, 9]) {
        circle(x, 18, 4, "#e8e8ee", "#40434d", 1);
        line(
          x,
          18,
          x + Math.cos(G.t * 2 + x + t.id) * 3.5,
          18 + Math.sin(G.t * 2 + x + t.id) * 3.5,
          "#d4202a",
          1.4,
        );
      }
    },
    // coiled power cables and plug
    () => {
      for (const s of [-1, 1])
        for (let i = 0; i < 4; i++)
          circle(s * (19 + i * 3), 9 - i * 4, 4, null, "#2f2d33", 2);
      box("#f6c744", 27, -9, 8, 8);
      line(29, -9, 29, -14, "#8a8f98", 1.5);
      line(33, -9, 33, -14, "#8a8f98", 1.5);
    },
    // radar dish
    (t) => {
      line(0, -12, 0, -26, "#40434d", 3);
      cx.save();
      cx.translate(0, -30);
      cx.rotate(Math.sin(G.t * 1.5 + t.id) * 0.9);
      cx.beginPath();
      cx.ellipse(0, 0, 15, 8, 0, 0, Math.PI);
      cx.fillStyle = "#dfe5ee";
      cx.fill();
      cx.strokeStyle = "#40434d";
      cx.lineWidth = 1.2;
      cx.stroke();
      line(0, 3, 0, -9, "#40434d", 1.5);
      circle(0, -10, 2.8, "#7dff6a");
      cx.restore();
    },
    // lightning towers with electricity jumping between them
    () => {
      for (const s of [-1, 1]) {
        shape("#8a8f98", [s * 24, 8], [s * 31, -34], [s * 38, 8]);
        circle(s * 31, -36, 5, "#7dff6a", "#fff", 1);
        glow(s * 31, -36, 14, "#7dff6a", 0.8);
      }
      cx.beginPath();
      cx.moveTo(-31, -36);
      for (let x = -22; x <= 22; x += 9)
        cx.lineTo(x, -42 + (Math.random() - 0.5) * 12);
      cx.lineTo(31, -36);
      cx.strokeStyle = "#caffc0";
      cx.lineWidth = 2;
      cx.stroke();
    },
  ],
  bakery: [
    // a tray of cookies
    () => {
      box("#8a8f98", -18, 15, 36, 7);
      for (const x of [-12, 0, 12]) {
        circle(x, 17, 4.5, "#d29a52", "#6b4320", 0.8);
        circle(x - 1, 16, 1, "#4a2c17");
        circle(x + 1.5, 18, 1, "#4a2c17");
      }
    },
    // flour sacks
    () => {
      for (const s of [-1, 1]) {
        box("#efe2c4", s * 26 - 7, -2, 14, 17, 6);
        box("#c9a24a", s * 26 - 4, -4, 8, 4);
        circle(s * 26, 7, 3, "#d29a52");
      }
    },
    // a spinning windmill
    () => {
      line(-24, -6, -24, -28, "#7a5230", 3);
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2 + G.t * 2,
          x = Math.cos(a),
          y = Math.sin(a);
        shape(
          "#fff4d8",
          [-24, -28],
          [-24 + x * 15, -28 + y * 15],
          [-24 + x * 13 - y * 5, -28 + y * 13 + x * 5],
        );
      }
      circle(-24, -28, 2.5, "#7a5230");
    },
    // a three layer cake with a candle
    (t) => {
      box("#ff8fb8", 11, -26, 28, 10);
      box("#fff0d6", 15, -35, 20, 9);
      box("#ff8fb8", 19, -43, 12, 8);
      box("#6fd8ff", 23.5, -50, 3, 7, 1);
      glow(25, -53, 9, "#ffb02e", 0.9);
      circle(25, -53 + Math.sin(G.t * 12 + t.id), 2.2, "#ffe066");
    },
  ],
  fork: [
    // metal bolts stuck on
    () => {
      for (const [x, y] of [
        [-18, 12],
        [18, 12],
        [-20, -6],
        [20, -6],
      ]) {
        circle(x, y, 4, "#cfd6e0", "#40434d", 1);
        line(x - 2, y - 2, x + 2, y + 2, "#40434d", 1.2);
      }
    },
    // two horseshoe magnets
    () => {
      for (const s of [-1, 1]) {
        cx.beginPath();
        cx.arc(s * 25, 5, 7, 0, Math.PI);
        cx.strokeStyle = "#d4202a";
        cx.lineWidth = 5;
        cx.stroke();
        box("#e8ecf2", s * 25 - 9.5, -2, 5, 7, 1);
        box("#e8ecf2", s * 25 + 4.5, -2, 5, 7, 1);
      }
    },
    // magnetic force waves
    () => {
      for (let i = 0; i < 3; i++) {
        const k = (G.t * 0.7 + i / 3) % 1;
        cx.globalAlpha = 1 - k;
        cx.beginPath();
        cx.arc(0, -14, 10 + k * 26, Math.PI * 1.15, Math.PI * 1.85);
        cx.strokeStyle = "#ff5a8a";
        cx.lineWidth = 3;
        cx.stroke();
      }
      cx.globalAlpha = 1;
    },
    // spoons and forks circling around
    () => {
      for (let i = 0; i < 4; i++) {
        const a = G.t * 2 + (i * Math.PI) / 2,
          x = Math.cos(a) * 36,
          y = Math.sin(a) * 20 - 8;
        glow(x, y, 9, "#ff5a8a", 0.6);
        line(x, y, x, y + 11, "#e6ebf2", 2.5);
        if (i % 2) circle(x, y - 2, 4, "#e6ebf2", "#40434d", 0.8);
        else
          for (const d of [-3, 0, 3])
            line(x + d, y + 1, x + d, y - 7, "#e6ebf2", 1.4);
      }
    },
  ],
  blender: [
    // fruit pieces
    () => {
      circle(-21, 11, 6, "#ff9b2e", "#a85a10", 1);
      circle(-21, 11, 2.5, "#ffd08a");
      circle(21, 12, 5.5, "#e2352b", "#7a140e", 1);
      circle(21, 6, 2, "#3f9b3f");
    },
    // juice tubes with bubbles
    (t) => {
      for (const s of [-1, 1]) {
        box("rgba(220,245,255,.85)", s * 25 - 4.5, -18, 9, 28, 4);
        box("#c77dff", s * 25 - 3, -6, 6, 14);
        circle(s * 25, 6 - ((G.t * 14 + t.id + s * 5) % 20), 1.6, "#ffffff");
      }
    },
    // spinning saw blades
    () => {
      for (const s of [-1, 1]) {
        const points = Array.from({ length: 16 }, (_, i) => {
          const r = i % 2 ? 6 : 11,
            a = (i * 6.283) / 16 + G.t * 9 * s;
          return [s * 27 + Math.cos(a) * r, 11 + Math.sin(a) * r];
        });
        shape("#e6ebf2", ...points);
        circle(s * 27, 11, 2.5, "#40434d");
      }
    },
    // a purple tornado on top
    () => {
      for (let i = 0; i < 6; i++) {
        cx.beginPath();
        cx.ellipse(
          Math.sin(G.t * 7 + i) * 3,
          -22 - i * 5,
          5 + i * 3,
          2 + i * 0.6,
          0,
          0,
          7,
        );
        cx.strokeStyle = i % 2 ? "#ffffff" : "#b45cff";
        cx.lineWidth = 2.5;
        cx.stroke();
      }
      glow(0, -38, 26, "#b45cff", 0.5);
    },
  ],
  lasertower: [
    // battery pack
    () => {
      box("#2f2d33", -14, 13, 28, 10);
      for (let i = 0; i < 4; i++)
        box(
          Math.sin(G.t * 4 - i) > -0.3 ? "#7dff6a" : "#45444c",
          -12 + i * 6.3,
          15,
          4.5,
          6,
          1,
        );
    },
    // glass lenses
    () => {
      for (const s of [-1, 1]) {
        line(s * 14, 2, s * 25, -8, "#40434d", 3);
        circle(s * 26, -10, 7.5, "rgba(190,235,255,.8)", "#c9972e", 2.5);
        circle(s * 24, -12, 2, "#ffffff");
      }
    },
    // floating focus rings
    () => {
      for (let i = 0; i < 3; i++) {
        cx.beginPath();
        cx.ellipse(
          0,
          -23 - i * 7 + Math.sin(G.t * 4 + i) * 2,
          15 - i * 4,
          5 - i,
          0,
          0,
          7,
        );
        cx.strokeStyle = i % 2 ? "#ffd23f" : "#ff2b4e";
        cx.lineWidth = 2.2;
        cx.stroke();
      }
    },
    // a giant red power crystal with mini crystals
    (t) => {
      const y = -50 + Math.sin(G.t * 3 + t.id) * 2.5;
      glow(0, y, 26, "#ff2b4e", 0.95);
      shape("#ff2b4e", [0, y - 13], [9, y], [0, y + 13], [-9, y]);
      shape("#ff9aad", [0, y - 13], [0, y + 13], [-9, y]);
      for (let i = 0; i < 3; i++) {
        const a = G.t * 2.5 + (i * 6.283) / 3,
          px = Math.cos(a) * 20,
          py = y + Math.sin(a) * 9;
        shape(
          "#ffd0d8",
          [px, py - 5],
          [px + 3, py],
          [px, py + 5],
          [px - 3, py],
        );
      }
    },
  ],
};
// tier 5: a rainbow crown of light
function drawSuper(t) {
  const hues = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
  glow(0, -10, 74, "#ffffff", 0.35);
  for (let i = 0; i < 6; i++) {
    const a = G.t * 2.2 + i * 1.047,
      x = Math.cos(a) * 52,
      y = Math.sin(a) * 27 - 6;
    glow(x, y, 15, hues[i], 0.8);
    sparkle(x, y, 7, hues[i]);
    cx.strokeStyle = hues[i];
    cx.lineWidth = 3;
    cx.beginPath();
    cx.ellipse(0, -6, 52, 27, 0, G.t * 2.2 + i * 1.047 - 0.9, G.t * 2.2 + i * 1.047);
    cx.stroke();
  }
}
// the parts bolted on top
function drawDetail(t) {
  const tier = tierOf(t);
  if (!tier) return;
  const parts = EXTRAS[baseOf(t.type)];
  if (!parts) return;
  cx.save();
  // tall parts go first so the ones near the front stay on top
  for (let i = tier - 1; i >= 0; i--) parts[i](t);
  if (t.lvl >= 5) drawSuper(t);
  cx.restore();
}
function drawPlate(t) {
  cx.fillStyle = THEME[t.path] && t.lvl > 1 ? THEME[t.path].color : PLATE[t.lvl - 1];
  cx.strokeStyle = "#4a2c17";
  cx.lineWidth = 2;
  // More spikes on the plate for every level.
  star(t.x, t.y, 4 + t.lvl * 3, 22 + t.lvl * 4, 19 + t.lvl * 2, 0);
  cx.fill();
  cx.stroke();
}
function drawAura(t) {
  const pulse = Math.sin(G.t * 5) * 4;
  cx.save();
  cx.fillStyle = auraColor(t);
  cx.globalAlpha = 0.35;
  cx.beginPath();
  cx.arc(t.x, t.y, 44 + pulse, 0, 7);
  cx.fill();
  cx.globalAlpha = 0.8;
  star(t.x, t.y, 8, 48 + pulse, 28, G.t * 1.5);
  cx.fill();
  cx.restore();
}
function drawSparks(t) {
  for (let i = 0; i < 4; i++) {
    const a = G.t * 3 + (i * Math.PI) / 2;
    cx.fillStyle = "#fff";
    cx.strokeStyle = auraColor(t);
    cx.lineWidth = 2;
    star(
      t.x + Math.cos(a) * 38,
      t.y + Math.sin(a) * 24,
      4,
      8,
      3,
      G.t * 6,
    );
    cx.fill();
    cx.stroke();
  }
}
function celebrate(t, count, colors, label) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * 6.28,
      v = 100 + Math.random() * 300;
    G.fx.push({
      k: "drop",
      x: t.x,
      y: t.y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      c: colors[i % colors.length],
      r: 3 + Math.random() * 4,
      life: 0.9,
      max: 0.9,
    });
  }
  for (let i = 0; i < 3; i++)
    G.fx.push({
      k: "ring",
      x: t.x,
      y: t.y,
      r: 40 + i * 28,
      c: "255,215,64",
      life: 0.5 + i * 0.2,
      max: 0.5 + i * 0.2,
    });
  G.fx.push({ k: "big", s: label, life: 1.3, max: 1.3 });
}
function drawJar() {
  const n = Math.min(5, Math.ceil(Math.max(0, G.lives) / 10)); // jar shows 5 at most
  cx.save();
  cx.translate(922, 104);
  cx.fillStyle = "rgba(0,0,0,.2)";
  cx.beginPath();
  cx.ellipse(0, 44, 32, 8, 0, 0, 7);
  cx.fill();
  const P = [
    [-11, 28],
    [11, 28],
    [0, 12],
    [-11, -4],
    [11, -4],
  ];
  for (let i = 0; i < n; i++) {
    const [a, b] = P[i];
    cx.fillStyle = "#c98a44";
    cx.beginPath();
    cx.arc(a, b, 10, 0, 7);
    cx.fill();
    cx.fillStyle = "#4a2c17";
    for (const [p, q] of [
      [-3, -3],
      [4, 1],
      [-1, 4],
    ]) {
      cx.beginPath();
      cx.arc(a + p, b + q, 1.7, 0, 7);
      cx.fill();
    }
  }
  rr(cx, -28, -26, 56, 72, 12);
  cx.fillStyle = "rgba(255,255,255,.25)";
  cx.fill();
  cx.strokeStyle = "rgba(255,255,255,.9)";
  cx.lineWidth = 3;
  cx.stroke();
  cx.fillStyle = "rgba(255,255,255,.5)";
  rr(cx, -22, -18, 6, 40, 3);
  cx.fill();
  cx.fillStyle = "#e2453c";
  rr(cx, -30, -38, 60, 13, 5);
  cx.fill();
  cx.fillStyle = "#b8322b";
  rr(cx, -10, -44, 20, 8, 3);
  cx.fill();
  cx.restore();
}
function valid(x, y) {
  if (x < 22 || x > W - 22 || y < 22 || y > H - 22) return false;
  if (x > 870 && y < 175) return false;
  if (distToPath(x, y) < 38) return false;
  if (blocked(x, y)) return false;
  return !G.tw.some((t) => Math.hypot(t.x - x, t.y - y) < 40);
}
// TWEAK ME: graphics. Bigger numbers = stronger effect. 0 turns it off.
const SHADOW = 0.34; // darkness of shadows
const GLOW = 1; // strength of glows
const sprites = new Map();
// a soft round blob of colour, fading out at the edge
function blob(color) {
  let p = sprites.get(color);
  if (p) return p;
  p = document.createElement("canvas");
  p.width = p.height = 64;
  const c = p.getContext("2d");
  c.fillStyle = color;
  c.fillRect(0, 0, 64, 64);
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, "rgba(0,0,0,1)");
  g.addColorStop(0.35, "rgba(0,0,0,.65)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  c.globalCompositeOperation = "destination-in";
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  sprites.set(color, p);
  return p;
}
function glow(x, y, r, color, alpha = 1) {
  const before = cx.globalAlpha;
  cx.globalAlpha = Math.min(1, alpha * GLOW);
  cx.drawImage(blob(color), x - r, y - r, r * 2, r * 2);
  cx.globalAlpha = before;
}
function shadow(x, y, wide, tall, strength = 1) {
  const before = cx.globalAlpha;
  cx.globalAlpha = Math.min(1, SHADOW * strength * 1.6);
  cx.drawImage(blob("#140a05"), x - wide, y - tall, wide * 2, tall * 2);
  cx.globalAlpha = before;
}
function sparkle(x, y, r, color) {
  cx.fillStyle = color;
  cx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      d = i % 2 ? r * 0.3 : r;
    cx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  cx.fill();
}
// warm lamp light in the middle, darker corners
const light = document.createElement("canvas");
light.width = W;
light.height = H;
{
  const c = light.getContext("2d");
  let g = c.createRadialGradient(W * 0.38, H * 0.25, 20, W * 0.45, H * 0.4, W * 0.55);
  g.addColorStop(0, "rgba(255,240,200,.22)");
  g.addColorStop(1, "rgba(255,240,200,0)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  g = c.createRadialGradient(W / 2, H / 2, H * 0.4, W / 2, H / 2, W * 0.66);
  g.addColorStop(0, "rgba(30,12,30,0)");
  g.addColorStop(1, "rgba(30,12,30,.38)");
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
}
// everything that lies flat on the counter
function drawGround() {
  cx.drawImage(light, 0, 0, W, H);
  for (const f of G.fx)
    if (f.k === "splat") {
      cx.globalAlpha = Math.min(0.5, f.life / 3);
      cx.fillStyle = f.c;
      cx.beginPath();
      cx.ellipse(f.x, f.y, f.r, f.r * 0.55, 0, 0, 7);
      for (const [a, b, size] of f.dots) {
        cx.moveTo(f.x + a + size, f.y + b);
        cx.arc(f.x + a, f.y + b, size, 0, 7);
      }
      cx.fill();
      cx.globalAlpha = 1;
    }
  for (const l of G.lava) glow(l.x, l.y, l.r * 1.7, "#ff7a1f", 0.4 * Math.min(1, l.life));
  for (const w of G.waste) glow(w.x, w.y, w.r * 1.7, "#8dff2f", 0.35 * Math.min(1, w.life));
  for (const t of G.tw) {
    const big = 1 + t.lvl * 0.1 + (t.fused ? 0.25 : 0);
    shadow(t.x + 7, t.y + 17 * big, 31 * big, 15 * big, 1.15);
    if (t.lvl >= 4 || t.fused) glow(t.x, t.y, 52 * big, auraColor(t), 0.34 + Math.sin(G.t * 4 + t.id) * 0.1);
  }
  for (const e of G.en) {
    const r = ET[e.type].r;
    shadow(e.x + 4, e.y + r * 0.95, r * 1.5, r * 0.7);
    if (e.burnT > 0) glow(e.x, e.y, r * 2.2, "#ff7a1f", 0.5);
    if (e.toxT > 0) glow(e.x, e.y, r * 2.2, "#8dff2f", 0.5);
    if (e.type === "boss" || ET[e.type].boss || ET[e.type].insane || e.type === "king" || e.type === "diamond")
      glow(e.x, e.y, r * 2.4, ET[e.type].col, 0.55);
  }
  // lobbed things cast a shadow that shows where they will land
  for (const p of G.pr)
    if (p.k === "toast") {
      const k = Math.min(1, p.t / p.dur),
        high = Math.sin(Math.PI * k);
      shadow(p.x, p.sy + (p.ty - p.sy) * k + 12, 17 - high * 6, 8 - high * 3, 1.2 - high * 0.5);
    }
}
// streaks and glows behind everything that flies
function drawTrails() {
  cx.lineCap = "round";
  for (const p of G.pr) {
    const color =
      p.col ? p.col : p.kind === "annihilator" ? "#8dff2f" : p.kind === "metal" ? "#dfe8f5" : p.homing ? "#35a7ff" : p.slow ? "#bfe9ff" : p.kind === "laser" ? "#ff4fd8" : p.kind === "fire" || p.kind === "pepper" || p.kind === "bomber" ? "#ff7a1f" : "#ffd98a";
    if (p.k === "pel") {
      for (const [long, width, alpha] of [[34, 3, 0.3], [18, 5, 0.55]]) {
        cx.globalAlpha = alpha;
        cx.strokeStyle = color;
        cx.lineWidth = width;
        cx.beginPath();
        cx.moveTo(p.x, p.y);
        cx.lineTo(p.x - Math.cos(p.ang) * long, p.y - Math.sin(p.ang) * long);
        cx.stroke();
      }
      cx.globalAlpha = 1;
      glow(p.x, p.y, 10, color, 0.7);
    } else glow(p.x, p.y, p.kind === "fire" ? 30 : 20, color, p.kind === "fire" ? 0.85 : 0.5);
  }
  cx.lineCap = "butt";
}
// ---------- fancy effects: lighting, particles and weather (looks only, never changes the game)
// TWEAK ME: fancy effects. 0 turns one off, 2 is double.
const DARKNESS = 1; // how moody the shadows get
const SHINE = 1; // how bright coloured lights are
const SPARKS = 1; // how many particles fly around
// the colour of the "room light" on each map. Darker colour = darker map.
const ROOM = {
  space: [112, 118, 178],
  volcano: [150, 108, 112],
  other: [190, 176, 196],
};
const lamp = document.createElement("canvas");
lamp.width = W / 4;
lamp.height = H / 4;
const lc = lamp.getContext("2d");
let V = [], // particles
  marks = [], // scorch marks on the floor
  seen = new WeakSet(),
  vGame = null,
  vTime = 0,
  vLives = 0,
  hurt = 0,
  whiteOut = 0,
  vdt = 0;
const rand = (a, b) => a + Math.random() * (b - a);
function puff(kind, x, y, color, size, speed, life, gravity = 0, lift = 0) {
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
function burst(n, ...args) {
  for (let i = 0; i < Math.round(n * SPARKS); i++) puff(...args);
}
function vfxUpdate() {
  if (vGame !== G) {
    vGame = G;
    V = [];
    marks = [];
    seen = new WeakSet();
    vTime = G.t;
    vLives = G.lives;
    hurt = whiteOut = 0;
  }
  vdt = Math.max(0, Math.min(0.05, G.t - vTime));
  vTime = G.t;
  if (G.lives < vLives) hurt = 1;
  vLives = G.lives;
  hurt = Math.max(0, hurt - vdt * 1.8);
  whiteOut = Math.max(0, whiteOut - vdt * 2.5);
  // watch for new things happening in the game and add extra sparkle to them
  for (const f of G.fx) {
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
    const often = (perSecond) => Math.random() < perSecond * vdt * SPARKS;
    for (const e of G.en) {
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
    for (const p of G.pr) {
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
    for (const l of G.lava)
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
    for (const t of G.tw)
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
    const fx = MAPS[mapKey].fx || (mapKey === "volcano" ? "embers" : mapKey === "space" ? "stars" : "dust");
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
function vfxFloor() {
  for (const m of marks)
    shadow(m.x, m.y, m.r, m.r * 0.6, Math.min(1.2, m.life / 3));
  cx.save();
  cx.globalCompositeOperation = "lighter";
  const tint = MAPS[mapKey].tint || (mapKey === "space" ? "#4b3fb0" : mapKey === "volcano" ? "#a82a0a" : "#6e5a30");
  for (let i = 0; i < 4; i++)
    glow(
      W * (0.15 + i * 0.25) + Math.sin(G.t * 0.17 + i * 2) * 120,
      H * 0.5 + Math.cos(G.t * 0.13 + i * 3) * 190,
      190,
      tint,
      0.17 * SHINE,
    );
  cx.restore();
}
// darken the room, then let every glowing thing light it back up
function vfxLight() {
  const room = MAPS[mapKey].room || ROOM[mapKey] || ROOM.other,
    shade = room.map((v) => Math.round(255 - (255 - v) * DARKNESS));
  lc.globalCompositeOperation = "source-over";
  lc.globalAlpha = 1;
  lc.fillStyle = "rgb(" + shade.join(",") + ")";
  lc.fillRect(0, 0, lamp.width, lamp.height);
  lc.globalCompositeOperation = "lighter";
  const lights = [];
  const add = (x, y, r, color, power, bloom = 0.22) =>
    lights.push([x, y, r, color, power, bloom]);
  add(W * 0.36, H * 0.22, 430, "#ffe6b8", 0.5, 0);
  add(922, 110, 120, "#ffd98a", 0.8, 0.12);
  for (const t of G.tw) {
    const strong = t.lvl >= 4 || t.fused;
    add(t.x, t.y, 66 + t.lvl * 11 + (t.fused ? 35 : 0), "#fff0d0", 0.6, 0);
    if (strong)
      add(
        t.x,
        t.y,
        110 + Math.sin(G.t * 3 + t.id) * 10,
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
  for (const p of G.pr)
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
  for (const e of G.en) {
    const r = ET[e.type].r;
    add(e.x, e.y, r * 3, "#ffffff", 0.22, 0);
    if (e.burnT > 0) add(e.x, e.y, 85, "#ff7a1f", 0.8, 0.18);
    if (e.toxT > 0) add(e.x, e.y, 70, "#8dff2f", 0.6, 0.15);
    if (ET[e.type].boss || e.type === "boss" || e.type === "king")
      add(e.x, e.y, r * 5 + Math.sin(G.t * 4) * 12, ET[e.type].col, 1, 0.3);
  }
  for (const l of G.lava) add(l.x, l.y, l.r * 3.4, "#ff6a1f", 0.85, 0.18);
  for (const w of G.waste) add(w.x, w.y, w.r * 3, "#7dff2f", 0.7, 0.14);
  for (const f of G.fx) {
    const a = Math.max(0, f.life / f.max);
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
function vfxParticles() {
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
function vfxScreen() {
  cx.save();
  if (whiteOut > 0) {
    cx.globalCompositeOperation = "lighter";
    cx.fillStyle = "rgba(255,235,200," + whiteOut * 0.3 + ")";
    cx.fillRect(0, 0, W, H);
    cx.globalCompositeOperation = "source-over";
  }
  const low = G.lives > 0 && G.lives <= 10 ? 0.22 + Math.sin(G.t * 5) * 0.1 : 0,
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
// which bosses are in a wave (remembered, so it is only worked out once)
let warnWave = 0,
  warnNames = "";
function bossesIn(n) {
  if (n !== warnWave) {
    warnWave = n;
    warnNames = [...new Set(makeWave(n).map((q) => ET[q.type].boss).filter(Boolean))].join(" + ");
  }
  return warnNames;
}
function words(text, y, size, color) {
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
  if (G.over) return;
  const coming = !G.running && bossesIn(G.wave + 1);
  if (coming) {
    const beat = 0.5 + Math.sin(performance.now() / 160) * 0.5;
    cx.fillStyle = "rgba(190,20,30," + (0.65 + beat * 0.3) + ")";
    rr(cx, W / 2 - 250, 12, 500, 76, 16);
    cx.fill();
    words("🚨 BOSS NEXT WAVE! 🚨", 48, 32, "#ffe45c");
    words(coming, 76, 20, "#ffffff");
  }
  const bosses = G.en.filter((e) => !e.dead && ET[e.type].boss).sort((a, b) => b.d - a.d);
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
function render() {
  cx.setTransform(S, 0, 0, S, 0, 0);
  TS = COARSE()
    ? Math.max(1, Math.min(2.4, (11 * (W / (cv.clientWidth || W))) / 15))
    : 1;
  if (G.shake > 0)
    cx.translate(
      (Math.random() - 0.5) * 8 * G.shake,
      (Math.random() - 0.5) * 8 * G.shake,
    );
  vfxUpdate();
  cx.drawImage(bg, 0, 0, W, H);
  drawGround();
  vfxFloor();
  drawWheat();
  drawPuddles();
  drawOrbs();
  drawAntarctica();
  for (const w of G.waste) {
    cx.globalAlpha = Math.min(0.75, w.life);
    for (const [color, size] of [["#2f6b14", 1], ["#6fd321", 0.7]]) {
      cx.fillStyle = color;
      cx.beginPath();
      cx.ellipse(w.x, w.y, w.r * size, w.r * size * 0.65, 0, 0, 7);
      cx.fill();
    }
    cx.fillStyle = "#d4ff6a";
    for (let i = 0; i < 3; i++) {
      cx.beginPath();
      cx.arc(w.x + (i - 1) * w.r * 0.4, w.y + Math.sin(G.t * 5 + i * 2 + w.x) * 6, 3, 0, 7);
      cx.fill();
    }
    cx.globalAlpha = 1;
  }
  const storm = G.tw.find((t) => t.type === "megablender" && t.lvl >= 3 && t.path !== "chop");
  if (storm) {
    const metal = st(storm).metal;
    cx.lineWidth = 6;
    for (let i = 0; i < 14; i++) {
      const r = 60 + i * 62,
        a = G.t * (3.2 - i * 0.18) + i * 1.7;
      cx.strokeStyle = metal && i % 2 ? "rgba(150,165,190,.5)" : "rgba(180,92,255,.35)";
      cx.beginPath();
      cx.arc(storm.x, storm.y, r, a, a + 2.2);
      cx.stroke();
      cx.beginPath();
      cx.arc(storm.x, storm.y, r, a + 3.14, a + 4.3);
      cx.stroke();
    }
  }
  for (const l of G.lava) {
    cx.globalAlpha = Math.min(0.85, l.life);
    for (const [color, size] of [["#b3260f", 1], ["#ff6a1f", 0.72], ["#ffd23f", 0.3 + Math.sin(G.t * 8 + l.x) * 0.08]]) {
      cx.fillStyle = color;
      cx.beginPath();
      cx.ellipse(l.x, l.y, l.r * size, l.r * size * 0.65, 0, 0, 7);
      cx.fill();
    }
    cx.globalAlpha = 1;
  }
  const ring = (x, y, r, f, s) => {
    cx.beginPath();
    cx.arc(x, y, r, 0, 7);
    cx.fillStyle = f;
    cx.fill();
    cx.strokeStyle = s;
    cx.lineWidth = 2;
    cx.stroke();
  };
  if (G.sel) {
    ring(
      G.sel.x,
      G.sel.y,
      st(G.sel).range,
      "rgba(255,255,255,.18)",
      "rgba(255,255,255,.8)",
    );
  }
  for (const t of G.tw) {
    if (G.fusing && G.sel && canFuseAny(G.sel, t)) {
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
    if (t.temp > 0) {
      // a free Pepper Shaker: a ring that shrinks as its time runs out
      cx.strokeStyle = "#b6ff3b";
      cx.lineWidth = 3;
      cx.beginPath();
      cx.arc(t.x, t.y, 24, -Math.PI / 2, -Math.PI / 2 + (6.283 * t.temp) / CORN_LIFE);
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
        cx.globalAlpha = G.sel === t || G.sel === other ? 0.9 : 0.35;
        cx.strokeStyle = "#ffd23f";
        cx.lineWidth = 3;
        cx.setLineDash([8, 6]);
        cx.lineDashOffset = -G.t * 20;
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
    if (G.pc) {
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
  if (G.fusing && G.sel)
    for (const t of G.tw) {
      if (!canFuseAny(G.sel, t)) continue;
      const price = fusePrice(G.sel, t);
      cx.font = "800 16px Nunito, sans-serif";
      cx.textAlign = "center";
      cx.lineWidth = 4;
      cx.strokeStyle = "#fff";
      cx.strokeText("$" + price, t.x, t.y + 36);
      cx.fillStyle = G.coins >= price ? "#18793a" : "#c9302c";
      cx.fillText("$" + price, t.x, t.y + 36);
    }
  for (const t of G.tw)
    for (const { syn, other } of synergiesOf(t)) {
      if (t.id > other.id) continue;
      cx.save();
      cx.lineCap = "round";
      for (const [color, width, alpha] of [["#ffd23f", 9, 0.35], ["#ffffff", 2.5, 0.9]]) {
        cx.globalAlpha = alpha;
        cx.strokeStyle = color;
        cx.lineWidth = width;
        cx.setLineDash([14, 10]);
        cx.lineDashOffset = -G.t * 40;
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
      sparkle(mx, my, 9 + Math.sin(G.t * 6) * 3, "#ffffff");
      cx.font = "800 14px Nunito, sans-serif";
      cx.textAlign = "center";
      cx.lineWidth = 4;
      cx.strokeStyle = "#2b211b";
      cx.strokeText("⭐ " + syn.name, mx, my - 16);
      cx.fillStyle = "#ffe45c";
      cx.fillText("⭐ " + syn.name, mx, my - 16);
    }
  for (const e of [...G.en].sort((a, b) => a.y - b.y)) drawGummy(e);
  drawTrails();
  for (const p of G.pr) {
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
      cx.rotate(p.ang + G.t * 18);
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
  for (const f of G.fx) {
    const a = Math.max(0, f.life / f.max);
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
      for (const [color, width] of [["rgba(255,90,60,.3)", f.width * 2.5], [f.color || "#ff2b4e", f.width], ["#fff", f.width * 0.35]]) {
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
      ]) {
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
      cx.font = `800 ${15 * TS}px Nunito, sans-serif`;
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
      drawDragon(f);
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
  if (G.place && ptr) {
    const ok = valid(ptr.x, ptr.y) && G.coins >= cheaper(TT[G.place].cost, ptr.x, ptr.y, G.place);
    ring(
      ptr.x,
      ptr.y,
      TT[G.place].range,
      ok ? "rgba(255,255,255,.22)" : "rgba(226,69,60,.25)",
      ok ? "#fff" : "#e2453c",
    );
    cx.globalAlpha = 0.75;
    drawTower(cx, G.place, 0, 0, ptr.x, ptr.y, false);
    cx.globalAlpha = 1;
  }
}
// ---------- UI
const shop = $("shop");
shop.innerHTML = KEYS.map(
  (k, i) =>
    `<button data-t="${k}" title="${TT[k].desc} (key ${i + 1})"><canvas width="104" height="104"></canvas>${TT[k].name}<small>${TT[k].desc}</small><span class="p">$${TT[k].cost}</span></button>`,
).join("");
shop.insertAdjacentHTML("beforeend", `<button data-t="immobilizer" hidden title="${TT.immobilizer.desc}"><canvas width="104" height="104"></canvas>${TT.immobilizer.name}<small>${TT.immobilizer.desc}</small><span class="p"></span></button>`);
const shopBtns = [...shop.querySelectorAll("button")];
for (const b of shopBtns) {
  const c = b.querySelector("canvas").getContext("2d");
  c.scale(2, 2);
  drawTower(c, b.dataset.t, 0, -0.6, 26, 24, true);
}
function pick(k) {
  if (!G || G.over) return;
  G.place = G.place === k ? null : k;
  G.sel = null;
}
let noClickUntil = 0; // ignore the click that follows a drag
shop.addEventListener("click", (e) => {
  if (performance.now() < noClickUntil) return;
  const b = e.target.closest("button");
  if (b) {
    audioInit();
    pick(b.dataset.t);
  }
});
let lastKey = "";
function ui() {
  // While a gadget is picked, the board takes the finger for aiming instead of scrolling.
  const ta = G.place ? "none" : "";
  if (cv.style.touchAction !== ta) cv.style.touchAction = ta;
  modeRules();
  const endless = modeKey === "sandbox";
  $("lives").textContent = endless ? "∞" : Math.max(0, G.lives);
  $("coins").textContent = endless ? "∞" : Math.floor(G.coins);
  $("who").hidden = !G.pc;
  if (G.pc) {
    const w = $("who");
    w.style.borderColor = PLAYER[me()].c;
    w.textContent = PLAYER[me()].e + " You are " + PLAYER[me()].name + " · friend has $" + Math.floor(G.pc[1 - me()]);
  }
  $("wave").textContent = G.wave;
  $("best").textContent = best;
  for (const b of shopBtns) {
    // the shop shows the price after a Fiery Forge discount
    const cost = cheaper(TT[b.dataset.t].cost, -9999, -9999, b.dataset.t),
      need = matsFor(b.dataset.t),
      label = b.querySelector(".p"),
      text = "$" + cost + (need ? " + " + matStr(need) : "");
    if (TT[b.dataset.t].mats && b.hidden !== !ST.asc) b.hidden = !ST.asc;
    if (label.textContent !== text) label.textContent = text;
    b.disabled = (G.coins < cost || (need && !hasMats(need))) && G.place !== b.dataset.t;
    b.classList.toggle("on", G.place === b.dataset.t);
  }
  const go = $("go");
  go.disabled = G.running || G.over;
  go.textContent = G.running
    ? "Wave " + G.wave + " in progress"
    : "Start wave " + (G.wave + 1);
  $("jump").hidden = !endless;
  $("superbtn").textContent = "🌟 Super powers: " + (G.superOn ? "ON" : "Off");
  $("superbtn").setAttribute("aria-pressed", String(!!G.superOn));
  drawPeek();
  const wait = Math.ceil(G.milk || 0);
  $("milk").disabled = wait > 0 || (!G.running && modeKey !== "sandbox") || G.over;
  $("milk").textContent = wait > 0 ? "🥛 Refilling... " + wait : G.tw.some((o) => o.type === "godthunder" && o.lvl >= 2) ? "🌪️ Tornado (M)" : "🥛 Milk Flood (M)";
  $("spd").textContent = "⏩ " + G.speed + "x";
  $("spd").title = "Game speed";
  $("auto").setAttribute("aria-pressed", String(G.auto));
  $("snd").textContent = mute ? "🔇 Off" : "🔊 On";
  $("snd").title = "Sound";
  const t = G.sel,
    armed = !!(
      t &&
      sellArm &&
      sellArm.id === t.id &&
      performance.now() < sellArm.until
    ),
    key = t
      ? [
          t.id,
          t.target,
          t.lvl,
          G.coins >= upCost(t),
          upCost(t),
          t.fused,
          G.fusing,
          G.sel && Math.floor(G.coins / 50),
          armed,
        ].join()
      : "none";
  if (key === lastKey) return;
  lastKey = key;
  const info = $("info");
  if (!t) {
    info.hidden = true;
    return;
  }
  info.hidden = false;
  // Popup docks on the side of the board away from the gadget.
  info.classList.toggle("dockright", t.x < W / 2);
  const s = st(t),
    T = TT[t.type],
    c = upCost(t),
    sv = Math.round(t.spent * sellRate());
  info.innerHTML =
    `<div class="ih"><b>${T.name}</b><span class="pips">${pips(t)}</span></div>${statList(s)}` +
    (needsPath(t)
      ? `<p class="upn">Pick a path. You can only choose one!</p><div class="row">${Object.entries(
          pathsOf(t.type),
        )
          .filter(([k]) => !noCookies(k))
          .map(
            ([k, p]) =>
              `<button id="up-${k}" ${G.coins < c ? "disabled" : ""}>${p.button} $${c}</button>`,
          )
          .join(
            "",
          )}</div><div class="row" style="margin-top:8px"><button id="sell">${armed ? "Tap again to sell" : "Sell +$" + sv}</button></div>`
      : (t.lvl < maxLvl(t)
          ? `<p class="upn">Next: ${upNames(t)[t.lvl]}<br><small>${upDesc(t.type, t.path, t.lvl, t)}</small></p>`
          : '<p class="upn">Fully upgraded</p>') +
        `<div class="row" style="margin-top:8px"><button id="up" ${t.lvl >= maxLvl(t) || castleTaken(t) || G.coins < c ? "disabled" : ""}>${t.lvl >= maxLvl(t) ? "Max" : castleTaken(t) ? "Only one allowed!" : "Upgrade $" + c}</button><button id="sell">${armed ? "Tap again to sell" : "Sell +$" + sv}</button></div>`) +
    (t.parts
      ? '<p class="upn">🌌 Odyssey! Two fusions in one.</p>'
      : t.fused
      ? odysseyOk(t) && !G.fusing
        ? `<p class="upn">⭐ Fused super gadget!</p><div class="row" style="margin-top:8px"><button id="fuse" ${G.coins < odysseyPrice(t) ? "disabled" : ""}>🌌 Odyssey fuse $${odysseyPrice(t)}</button></div><p class="upn"><small>Needs another maxed fusion (a different kind).</small></p>`
        : G.fusing
          ? '<p class="upn">Tap a green glowing fusion to make an Odyssey.<span class="only-mouse"> Esc cancels.</span></p>'
          : '<p class="upn">⭐ Fused super gadget!</p>'
      : !partners(t).length
        ? ""
        : G.fusing
          ? '<p class="upn">Tap a green glowing gadget to fuse.<span class="only-mouse"> Esc cancels.</span></p>'
          : `<div class="row" style="margin-top:8px"><button id="fuse" ${G.coins < cheapest(t) ? "disabled" : ""}>Fuse from $${cheapest(t)}</button></div>`) +
    comboNote(t) +
    (t.type === "bakery" ? "" : `<div class="row" style="margin-top:8px"><button id="aim">🎯 Aim: ${AIM_NAMES[t.target || "first"]}</button></div>`) +
    '<p class="hint only-mouse">Double-tap the gadget for the full menu.</p>' +
    '<div class="row only-touch" style="margin-top:8px"><button id="more">Full menu</button><button id="closep">Close</button></div>';
}
const partners = (t) =>
  isBigPepper(t) ? ["pepper"] : isBigToaster(t) ? ["toaster"] : isBigFreezer(t) ? ["freezer"] : isBigMicro(t) ? ["micro"] : isCastle(t) ? [] : KEYS.filter((k) => mixOf(t.type, k));
const needsPath = (t) => !t.path;
const pips = (t) =>
  "●".repeat(Math.min(t.lvl, maxLvl(t))) + "○".repeat(Math.max(0, maxLvl(t) - t.lvl));
// One list of upgrades for the big menu. The Bakery shows one list per path.
function upList(t, path) {
  const locked = t.path && t.path !== path;
  const lvl = locked ? -1 : t.lvl;
  const items = upNames(t, path)
    .map((name, i) => {
      const mark = i < lvl ? "✅" : i === lvl ? "👉" : "🔒";
      const price = upCost({ type: t.type, parts: t.parts, lvl: i, path, x: t.x, y: t.y });
      return `<li><span>${mark} ${name}<small>${upDesc(t.type, path, i, t)}</small></span><b>${i < lvl ? "Done" : "$" + price}</b></li>`;
    })
    .join("");
  const max = t.lvl >= maxLvl(t);
  const taken = !locked && castleTaken(t);
  const banned = noCookies(path);
  const label = banned
    ? "No cookies in this mode"
    : taken
    ? "Only one allowed!"
    : locked
    ? "Other path chosen"
    : max
      ? "Fully upgraded"
      : "Upgrade $" + upCost(t);
  return `<h4>${pathsOf(t.type)[path].name}</h4><ul>${items}</ul><button data-act="up" data-path="${path}" ${banned || locked || max || taken || G.coins < upCost(t) ? "disabled" : ""}>${label}</button>`;
}
function statList(s) {
  const rows = [];
  if (s.synergy) rows.push(["⭐ Synergy", s.synergy]);
  if (s.heat) rows.push(["Heats up to", s.heat + "x"], ["Beams", s.directions || s.beams]);
  if (s.endlessPierce) rows.push(["Pierce", "Endless"]);
  if (s.demise) rows.push(["Track lava per sec", s.demise]);
  if (s.bounces) rows.push(["Wall bounces", s.bounces]);
  if (s.suckEvery) rows.push(["Big suck every", s.suckEvery + "s"]);
  if (s.snowman) rows.push([s.budd ? "Budd's snowballs" : "Snowman's snowballs", Math.round(s.sdmg)]);
  if (s.hail) rows.push(["Hailstone splash", Math.round(s.hailDmg)]);
  if (s.avalanche) rows.push(["Avalanche every", s.avalanche + "s"]);
  if (s.iceberg) rows.push(["Iceberg every", s.iceberg + "s"], ["Iceberg damage", Math.round(s.bergDmg)]);
  if (s.witch) rows.push(["Witch smoothies", "Buff nearby"]);
  if (s.storm) rows.push(["Magnets helping", s.magnets], ["Metal Maelstrom", s.metal ? "TRIPLE!" : "Not yet"]);
  if (s.toxic) rows.push(["Poison per sec", s.toxic], ["Poisoned take", s.weak + "x"]);
  if (s.endless)
    rows.push(["Ray of doom per sec", s.beam], ["Nuke every", s.nukeEvery + "s"], ["Nuke damage", s.nukeDmg], ["Range", Math.round(s.range)]);
  else if (s.beam)
    rows.push(
      ["Beam damage per sec", s.beam],
      ["Explosion", s.blast],
      ["Reload", s.reload + "s"],
      ["Range", s.range],
    );
  else if (s.dmg)
    rows.push(
      ["Damage", s.dmg.toFixed(1)],
      ["Range", s.range >= 2000 ? "Everywhere" : Math.round(s.range)],
      ["Shots per sec", (1 / s.rate).toFixed(1)],
    );
  if (s.income)
    rows.push([`Bakes every ${s.every || 3}s`, "$" + s.income]);
  if (s.cookies)
    rows.push([`Cookies every ${s.every}s`, "+" + s.cookies]);
  if (s.pierce) rows.push(["Pierce", s.pierce]);
  if (s.shots) rows.push(["Shots at once", s.shots]);
  if (s.homing) rows.push(["Homing", "Yes"]);
  if (s.catapults) rows.push(["Catapults", s.catapults]);
  if (s.stunChance) rows.push(["Stun chance", Math.round(s.stunChance * 100) + "%"]);
  if (s.sideRate) rows.push(["Side shakers", 2]);
  if (s.splash) rows.push(["Splash", Math.round(s.splash)]);
  if (s.discount) rows.push([s.global ? "Discount everywhere" : "Discount nearby", Math.round(s.discount * 100) + "%"]);
  if (s.money) rows.push(["Extra money", Math.round(s.money * 100) + "%"]);
  if (s.lava) rows.push(["Lava per sec", Math.round(s.lava)]);
  if (s.pulls) rows.push(["Yanks at once", s.pulls === Infinity ? "ALL" : s.pulls], ["Coins grabbed", "$" + s.steal]);
  if (s.yank) rows.push(["Drags back", "Yes"]);
  if (s.scam) rows.push(["ALL cash", s.scam + "x"]);
  if (s.shards) rows.push(["Metal bits", s.shards], ["Metal damage", s.shardDmg], ["Stuns for", s.shardStun + "s"]);
  if (s.pin) rows.push(["Pins for", s.pin.toFixed(1) + "s"]);
  if (s.vortex) rows.push(["Suck circle", s.vortex]);
  if (s.jump) rows.push(["Harder per jump", s.jump * 100 + "%"]);
  if (s.cookieEvery) rows.push(["1 cookie per", s.cookieEvery + " robbed"]);
  if (s.iceAge) rows.push(["Slows ALL gummies", s.iceAge * 100 + "%"]);
  if (s.hailEvery) rows.push(["Hailstorm every", s.hailEvery + "s"]);
  if (s.slow) rows.push(["Slows to", Math.round(s.slow * 100) + "%"]);
  if (s.chains) rows.push(["Targets", s.chains === Infinity ? "ALL" : s.chains]);
  if (s.fry) rows.push(["Deep fry", "Yes"]);
  if (s.roundCoins)
    rows.push(["Every round", "$" + s.roundCoins + " + " + s.roundCookies + " cookies"]);
  if (s.stun) rows.push(["Stuns for", s.stun.toFixed(1) + "s"]);
  if (s.burn) rows.push(["Burn per sec", s.burn.toFixed(1)]);
  return `<dl>${rows.map((r) => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join("")}</dl>`;
}
// TWEAK ME: upgrade descriptions for the special ones. Others are worked out from the stats.
// The name is gadget, path, upgrade number.
const UP_DESC = {
  "pepper power 1": "Spicier peppercorns: much more damage",
  "pepper power 2": "Peppercorns set gummies on fire for a moment",
  "pepper power 3": "Lobs a giant chilli from above. Slow but HUGE damage",
  "pepper power 4": "A castle! 3 catapults, side shakers, big splash, can stun",
  "pepper speed 1": "Shoots faster and goes through more gummies",
  "pepper speed 2": "Two peppercorns at once",
  "pepper speed 3": "Shots swing back around to hit again",
  "pepper speed 4": "Solid plasma beam, then a giant explosion, then reload",
  "toaster power 4": "A fortress! 3 huge burning loaves at once",
  "toaster speed 4": "A tornado of toast: 2 at once, super fast",
  "micro power 1": "Lobs fireballs: slower, WAY more damage, range and splash",
  "micro power 2": "Burns gummies and leaves lava on the track",
  "micro power 3": "Cheaper prices nearby and 25% more money",
  "fork power 1": "Sharper: more damage, yanks 1 more gummy",
  "fork power 2": "Stronger magnet: even more damage and coins",
  "fork power 3": "Mega pull: drags gummies backwards!",
  "fork power 4": "Metal Maelstrom: flings metal everywhere and stuns gummies",
  "fork speed 4": "Magnet Scam: 1.5x cash from everything, 3x from this magnet",
  "godthunder storm 1": "Thunderstorm: lightning falls from the sky on 2 gummies at a time",
  "godthunder storm 2": "Tornado: the Milk Flood button becomes a tornado that sends bosses back to the start and wipes out regular gummies",
  "godthunder storm 3": "Stormbreaker: a slash calls down 3 lightning bolts, and it gets 5% stronger every round",
  "godthunder storm 4": "Lightning God: the tornado halves boss health and recharges faster, and lightning smites gummies from anywhere on the map",
  "antarctica ice 1": "Below zero: a snowman fights for you, throwing snowballs",
  "antarctica ice 2": "Hailstorm: every gummy 35% slower, and hail rains on the map: splash damage on gummies, buffs on gadgets",
  "antarctica ice 3": "Budd the snowman fights for you, and every 30s an avalanche shoves everything back, stuns, and leaves a snow layer",
  "antarctica ice 4": "Iceberg: replaces the avalanche and the hail with a giant iceberg every 40s: catastrophic damage, stun, and a PERMANENT ice layer",
  "annihilator nuke 1": "Toxic waste puddles and poison: poisoned gummies take more damage",
  "annihilator nuke 2": "Gatling cannon: way faster shooting",
  "annihilator nuke 3": "Nuclear fusion: even faster, much stronger poison",
  "annihilator nuke 4": "Nukes the whole track every 30s and fires a solid ray of doom",
  "annihilator gamma 1": "Radioactive rounds: much harder hitting shots",
  "annihilator gamma 2": "Long-range reactor: reaches way further and pierces more",
  "annihilator gamma 3": "Gamma rounds: huge damage and strong poison",
  "annihilator gamma 4": "Critical meltdown: super fast gamma gatling and a nuke every 20s",
  "megablender chop 1": "Razor blades: spins faster and chops harder",
  "megablender chop 2": "Frenzy spin: way faster spinning with a wider reach",
  "megablender chop 3": "Total shredder: the box chops everything nearby to bits",
  "wheatfarm tractor 1": "Rusty tractor: hurls tractors at gummies",
  "wheatfarm tractor 2": "Combine harvester: bigger tractor crashes, more often",
  "wheatfarm tractor 3": "Tractor fleet: even more tractors, plus a big tractor drives the whole track every 30s",
  "wheatfarm tractor 4": "Harvest Day: huge crashes and the big tractor every 15s",
  "wheatfarm wheat 1": "Glowble farming: wheat towers grow anywhere, in the best spots for your aim",
  "wheatfarm wheat 2": "Fast farming: hurls tractors at gummies and grows wheat faster",
  "wheatfarm wheat 3": "Wheat monopoly: toast poppers and bakeries cost less, wheat is stronger and faster",
  "wheatfarm wheat 4": "True bread: splashy wheat that lasts longer and explodes, plus a tractor every 30s that shoves bosses back and stuns gummies",
  "sink power 1": "Pressure pump: the stream hits harder and puddles are soggier",
  "sink power 2": "Soaking puddles: much bigger puddles",
  "sink power 3": "Fire hose: hits much harder and puddles hurt gummies",
  "sink power 4": "Tidal Hose: two huge streams that shove gummies back, with giant puddles",
  "sink speed 1": "Quick puddles: leaves puddles much more often",
  "sink speed 2": "Long hose: reaches further",
  "sink speed 3": "Twin streams: hoses two gummies at once",
  "sink speed 4": "Flood Machine: five streams and puddles everywhere",
  "blender power 1": "Sharp blades: more damage and faster",
  "blender power 2": "Sticky smoothie goo slows gummies",
  "blender power 3": "Mega blender: HUGE chopping damage",
  "blender speed 1": "Turbo spin: chops much faster",
  "blender speed 2": "Wide jug: bigger reach",
  "blender speed 3": "Fruit tornado: throws gummies backwards",
  "blender power 4": "Pulp Apocalypse: giant range, monster chopping, boiling sticky pulp",
  "blender speed 4": "Cyclone Blender: spins crazy fast, reaches far, flings gummies way back",
  "megablender blend 1": "Wide suction: drags gummies in, then launches them back",
  "megablender blend 2": "Witchcraft: popped gummies become smoothies that power up nearby gadgets",
  "megablender blend 3": "Super maelstrom: the whole map blends! Magnets make it stronger, Metal Maelstrom most",
  "lasertower power 1": "Solar panels: the beam can heat up much more",
  "lasertower power 2": "Heated laser burns gummies",
  "lasertower power 3": "Fire ray: three lasers join into one, goes through everything",
  "lasertower power 4": "Demolition demise: fills the whole track with lava",
  "lasertower speed 1": "Auto lasers shoot on their own, way more damage",
  "lasertower speed 2": "Blinding laser: slows, and sometimes stuns",
  "lasertower speed 3": "Bounces off walls, whole map, goes through loads",
  "lasertower speed 4": "Lasers in every direction, all bouncing",
  "fork speed 1": "Yanks faster, 1 more gummy",
  "fork speed 2": "Bigger magnet field, more gummies",
  "fork speed 3": "Coin vacuum: grabs DOUBLE coins",
  "micro speed 1": "Zaps 6 at once, way faster, but less range",
  "micro speed 2": "Zaps 16 at once with more range",
  "micro speed 3": "Deep fries gummies: their special powers are gone",
  "micro speed 4": "Zaps EVERY gummy anywhere, super fast, +$200 and +10 cookies a round",
  "micro power 4": "Spews super lava, nearby gadgets burn, 25% off everywhere",
  "freezer power 4": "Ice Age: EVERY gummy on the map is slower",
  "freezer speed 4": "Hailstorm freezes everything, even bosses",
};
for (const [type, paths] of Object.entries(TIER5))
  for (const [path, up] of Object.entries(paths)) UP_DESC[type + " " + path + " 5"] = up.desc + synNote(type + " " + path);
Object.assign(UP_DESC, {
  "odyssey power 1": "Both halves hit 3.5x as hard",
  "odyssey power 2": "Both halves hit 4.5x as hard",
  "odyssey power 3": "Both halves hit 5.5x as hard",
  "odyssey speed 1": "Both halves shoot 2.1x faster",
  "odyssey speed 2": "Both halves shoot 2.6x faster",
  "odyssey speed 3": "Both halves shoot 3.1x faster",
});
function upDesc(type, path, i, t) {
  if (t && odyUp(t) && odyUp(t)[path][i]) return odyUp(t)[path][i].desc;
  if (type === "bakery") {
    const p = PATHS[path];
    return `Bakes ${path === "cookie" ? p.amount[i] + (p.amount[i] === 1 ? " cookie" : " cookies") : "$" + p.amount[i]} every ${p.every[i]}s`;
  }
  if (BAKE_UP[type]) return BAKE_UP[type][i].desc(TT[type]);
  if (CUSTOM_UP[type] && CUSTOM_UP[type][path] && CUSTOM_UP[type][path][i]) return CUSTOM_UP[type][path][i].desc(TT[type]);
  const special = UP_DESC[`${type} ${path} ${i + 1}`];
  if (special) return special;
  const a = st({ type, path, lvl: i }),
    b = st({ type, path, lvl: i + 1 }),
    more = (x, y) => Math.round((y / x - 1) * 100) + "%",
    list = [
      "+" + more(a.dmg, b.dmg) + " damage",
      "+" + more(b.rate, a.rate) + " shooting speed",
      "more range",
    ];
  if (b.pierce > a.pierce) list.push("goes through more gummies");
  if (b.splash > a.splash) list.push("bigger splash");
  if (b.chains > a.chains) list.push("+" + (b.chains - a.chains) + " targets");
  if (b.slow < a.slow) list.push("slows more");
  if (b.stun > a.stun) list.push("longer stun");
  if (b.pulls > a.pulls) list.push("yanks more gummies");
  if (b.steal > a.steal) list.push("more coins");
  if (b.pin > a.pin) list.push("longer pin");
  if (b.burn > a.burn) list.push("hotter burn");
  return list.join(", ");
}
// ---------- the full gadget menu (double-click a gadget)
const menu = document.createElement("dialog");
menu.className = "gmenu";
document.body.appendChild(menu);
let menuT = null,
  wasPaused = false;
function drawMenu() {
  const t = menuT,
    T = TT[t.type];
  const ups = Object.keys(pathsOf(t.type))
    .map((k) => upList(t, k))
    .join("");
  const fusions = t.parts
    ? `<p>🌌 ${odyRecipe(t) ? odyIcons(t) + " <b>" + odyRecipe(t).name + "</b>: " + odyRecipe(t).desc + "." : "Odyssey"}<br><small>${t.parts.map((k) => TT[k].name).join(" + ")}${odyResonance(t) ? " · ⭐ Resonance: powers up faster and stronger!" : " · Put another Odyssey with a different recipe close by for Resonance"}</small></p>`
    : t.fused
    ? `<p>⭐ Made from ${(t.type === "megablender" ? ["blender", "blender", "blender"] : T.mix).map((k) => TT[k].name).join(" + ")}</p>`
    : !partners(t).length
      ? "<p>This gadget can't be fused.</p>"
      : "<ul>" +
        partners(t)
          .map((k) => {
            const have = G.tw.some(
              (o) => o.type === k && canFuse(t, o),
            );
            return `<li class="${have ? "ready" : ""}"><span>+ ${TT[k].name}<small>makes ${TT[resultOf(t, k)].name} for $${fuseCost(t, k)}</small><small>${TT[resultOf(t, k)].base === "fork" || k === "blender" || isBigPepper(t) || isBigToaster(t) || isBigFreezer(t) || isBigMicro(t) ? TT[resultOf(t, k)].desc : ""}</small></span><b>${have ? "Ready" : "Place one"}</b></li>`;
          })
          .join("") +
        `</ul><button data-act="fuse" ${G.tw.some((o) => canFuse(t, o) && G.coins >= fuseCost(t, o.type)) ? "" : "disabled"}>Choose partner</button>`;
  // written below the regular fusions: the tier 4 fusion and the Odyssey recipes
  let more = "";
  const big = t.type === "pepper" ? "annihilator" : t.type === "toaster" ? "wheatfarm" : t.type === "freezer" ? "antarctica" : t.type === "micro" ? "godthunder" : null;
  if (big && !t.fused && !t.parts)
    more += "<p><b>⭐ Tier 4 fusion</b><br>Two tier 4 " + T.name + "s make <b>" + TT[big].name + "</b> for $" + cheaper(big === "annihilator" ? NUKE_FUSE : big === "antarctica" ? ICE_FUSE : big === "godthunder" ? GOD_FUSE : WHEAT_FUSE, t.x, t.y, t.type) + "<br><small>" + TT[big].desc + "</small></p>";
  if (!t.parts) {
    const el = ODY_ELEMENT[t.type];
    if (el) {
      more += "<p><b>🌌 Odyssey</b> (Super mode)<br><small>Fuse two different fully upgraded fusions for $" + odysseyPrice(t) + ". " + T.name + " is " + ODY_ICON[el] + " " + el + ", so it makes:</small></p><ul>";
      for (const [key, r] of Object.entries(ODY_RECIPES)) {
        const [x, y] = key.split(" ");
        if (x !== el && y !== el) continue;
        const other = x === el ? y : x;
        more += "<li><span>" + ODY_ICON[el] + ODY_ICON[other] + " + " + other + "<small><b>" + r.name + "</b>: " + r.desc + "</small></span></li>";
      }
      more += "</ul>";
    } else if (t.fused) more += "<p><b>🌌 Odyssey</b><br><small>This fusion cannot join an Odyssey.</small></p>";
    else more += "<p><b>🌌 Odyssey</b><br><small>Fuse two different fully upgraded fusions in Super mode to make an Odyssey.</small></p>";
  }
  menu.innerHTML =
    `<header><canvas width="160" height="160"></canvas><div><h2>${T.name}</h2><span class="pips">${pips(t)}</span><p>Coins: $${Math.floor(G.coins)}</p></div><button data-act="close">✕</button></header>` +
    `<div class="cols"><section><h3>Stats</h3>${statList(st(t))}</section>` +
    `<section><h3>Upgrades</h3>${ups}</section>` +
    `<section><h3>Fusions</h3>${fusions}${more}</section></div>`;
  const icon = menu.querySelector("canvas").getContext("2d");
  icon.scale(2, 2);
  drawTower(icon, t.type, t.lvl, -0.6, 40, 48, true);
  icon.translate(40, 48);
  drawParts(t, icon);
}
function openMenu(t) {
  if (menu.open) return;
  menuT = G.sel = t;
  wasPaused = G.paused;
  G.paused = true;
  try {
    drawMenu();
    menu.showModal();
  } catch (err) {
    G.paused = wasPaused; // never leave the game frozen if a menu fails to draw
    console.error(err);
  }
}
menu.addEventListener("close", () => {
  G.paused = wasPaused;
  lastKey = "";
});
menu.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  if (b.dataset.act === "up") {
    upgrade(menuT, b.dataset.path);
    drawMenu();
  }
  if (b.dataset.act === "fuse") {
    G.fusing = true;
    G.place = null;
    menu.close();
  }
  if (b.dataset.act === "close") menu.close();
});
const noCookies = (path) => modeKey === "one" && path === "cookie";
function upgrade(t, path) {
  if (NET.role === "guest") {
    if (t.lvl < maxLvl(t) && !castleTaken(t) && G.coins >= upCost(t) && !noCookies(path || t.path)) netSend({ t: "cmd", c: "up", id: t.id, path });
    return;
  }
  if (noCookies(path || t.path)) return;
  if (t.lvl >= maxLvl(t) || castleTaken(t) || G.coins < upCost(t)) return;
  if (needsPath(t)) {
    if (!path) return;
    t.path = path;
  }
  const c = upCost(t);
  G.coins -= c;
  t.spent += c;
  t.lvl++;
  if (perk("freeup") && Math.random() < 0.15) {
    G.coins += c;
    t.spent -= c;
    G.fx.push({ k: "txt", x: t.x, y: t.y - 50, s: "🙊 Oops, that one was free", life: 1.6, max: 1.6 });
  }
  questTick("upgrades");
  snd(660, 0.15, "triangle", 0.06, 1.5);
  buzz(25);
  celebrate(t, 30, [PLATE[t.lvl - 1], "#fff"], "LEVEL UP!");
}
let sellArm = null; // on touch screens, selling takes two taps
$("info").addEventListener("click", (e) => {
  const t = G.sel;
  if (!t) return;
  if (e.target.id === "up") upgrade(t);
  if (e.target.id === "more") openMenu(t);
  if (e.target.id === "aim") {
    t.target = AIMS[(AIMS.indexOf(t.target || "first") + 1) % AIMS.length];
    if (NET.role === "guest") netSend({ t: "cmd", c: "aim", id: t.id, v: t.target });
  }
  if (e.target.id === "closep") {
    G.sel = null;
    G.fusing = false;
  }
  if (e.target.id.startsWith("up-")) upgrade(t, e.target.id.slice(3));
  if (e.target.id === "fuse" && (t.fused ? odysseyOk(t) && G.coins >= odysseyPrice(t) : G.coins >= cheapest(t))) {
    G.fusing = true;
    G.place = null;
  }
  if (e.target.id === "sell") {
    const now = performance.now();
    if (COARSE() && !(sellArm && sellArm.id === t.id && now < sellArm.until)) {
      sellArm = { id: t.id, until: now + 2500 };
      buzz(10);
      return;
    }
    sellArm = null;
    buzz(15);
    if (G.pc && (t.owner || 0) !== me()) {
      G.fx.push({ k: "txt", x: t.x, y: t.y - 30, s: "Not your gadget", life: 1, max: 1 });
      return;
    }
    if (NET.role === "guest") {
      netSend({ t: "cmd", c: "sell", id: t.id });
      G.sel = null;
      return;
    }
    G.coins += Math.round(t.spent * sellRate());
    G.tw = G.tw.filter((x) => x !== t);
    G.sel = null;
    snd(300, 0.1, "square", 0.04, 0.6);
  }
  lastKey = "";
});
// Restart takes two taps, so you can't wipe your game by accident.
let restartArm = 0;
$("restart").addEventListener("click", () => {
  const b = $("restart");
  if (performance.now() > restartArm) {
    restartArm = performance.now() + 2500;
    b.textContent = "Sure? Tap again";
    setTimeout(() => {
      if (performance.now() >= restartArm) b.textContent = "🔄 Restart";
    }, 2600);
    return;
  }
  restartArm = 0;
  b.textContent = "🔄 Restart";
  b.blur();
  netClose();
  leaveCoop();
  reset();
  lastKey = "";
  mainMenu();
});
$("go").addEventListener("click", () => {
  audioInit();
  startWave();
});
// Sandbox only: choose which wave comes next. Any gummies on the board are cleared away.
function setNextWave(n) {
  if (modeKey !== "sandbox" || G.over || G.paused || !Number.isFinite(n)) return;
  G.wave = Math.max(1, Math.min(999, Math.round(n))) - 1;
  G.running = false;
  G.en = [];
  G.add = [];
  G.queue = [];
  G.pr = [];
  G.autoT = 0;
}
for (const b of $("jump").querySelectorAll("[data-jump]"))
  b.addEventListener("click", () => setNextWave(G.wave + 1 + Number(b.dataset.jump)));
$("jumpto").addEventListener("click", () => {
  const answer = prompt("Which wave do you want next?", G.wave + 1);
  if (answer && answer.trim()) setNextWave(Number(answer));
});
// Sandbox only: spawn any gummy or boss right now. You do not need to start a wave.
for (const k of Object.keys(ET)) {
  const o = document.createElement("option");
  o.value = k;
  o.textContent = (ET[k].boss ? "👑 " : "") + (NAMES[k] || ET[k].boss || k);
  $("spawnsel").append(o);
}
function spawnGummy(n) {
  if (modeKey !== "sandbox" || G.over || G.paused) return;
  const type = $("spawnsel").value;
  for (let i = 0; i < n; i++) G.en.push(mk(type, i * 14));
  if (ET[type].boss) G.fx.push({ k: "big", s: ET[type].boss + "!", life: 1.8, max: 1.8 });
}
$("spawnbtn").addEventListener("click", () => spawnGummy(1));
$("spawn10").addEventListener("click", () => spawnGummy(10));
$("superbtn").addEventListener("click", () => {
  if (modeKey === "sandbox") G.superOn = !G.superOn;
  lastKey = "";
});
$("milk").addEventListener("click", () => {
  audioInit();
  milkFlood();
});
addEventListener("keydown", (e) => {
  if (e.key === "m" || e.key === "M") milkFlood();
});
$("spd").addEventListener("click", () => {
  if (NET.role === "guest") return netSend({ t: "cmd", c: "speed" });
  G.speed = nextSpeed();
});
$("auto").addEventListener("click", () => {
  if (NET.role === "guest") return netSend({ t: "cmd", c: "auto" });
  G.auto = !G.auto;
  if (G.auto && !G.running) G.autoT = 0.6;
});
$("snd").addEventListener("click", () => {
  audioInit();
  mute = !mute;
});
// ---------- the skill tree screen
let treePick = null;
const SVGNS = "http://www.w3.org/2000/svg";
const svgEl = (tag, attrs, parent, text) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};
const skillState = (p, i) => (ST.skills[p.id + i] ? "owned" : i === 0 || ST.skills[p.id + (i - 1)] ? "avail" : "locked");
function drawTree() {
  const svg = $("treesvg");
  svg.innerHTML = "";
  $("treebank").textContent = "🏦 $" + Math.floor(ST.bank || 0);
  const rx = 500, ry = 770;
  SKILL_PATHS.forEach((p, pi) => {
    const x = (1000 / SKILL_PATHS.length) * (pi + 0.5),
      ys = [630, 465, 300, 135];
    svgEl("text", { x, y: 24, fill: p.color, "text-anchor": "middle", "font-size": SKILL_PATHS.length > 6 ? 17 : 22, "font-weight": 800 }, svg, p.name);
    let px = rx, py = ry;
    p.nodes.forEach((n, i) => {
      const y = ys[i],
        on = skillState(p, i) !== "locked" ,
        bright = i === 0 || ST.skills[p.id + (i - 1)];
      const line = svgEl("path", { d: i === 0 ? `M${px},${py} Q${px},${y + 60} ${x},${y}` : `M${px},${py} L${x},${y}`, fill: "none", stroke: bright ? p.color : "#4a4468", "stroke-width": bright ? 5 : 3, opacity: bright ? 0.9 : 0.6 }, svg);
      px = x;
      py = y;
    });
    p.nodes.forEach((n, i) => {
      const y = ys[i], state = skillState(p, i);
      const g = svgEl("g", { class: "tnode " + state, tabindex: 0 }, svg);
      svgEl("circle", { class: "ring", cx: x, cy: y, r: SKILL_PATHS.length > 6 ? 31 : 36, fill: state === "owned" ? p.color : "#1d1840", stroke: state === "locked" ? "#4a4468" : p.color, "stroke-width": treePick && treePick[0] === p && treePick[1] === i ? 7 : 4 }, g);
      svgEl("text", { x, y: y + 11, "text-anchor": "middle", "font-size": 30, opacity: state === "locked" ? 0.35 : 1 }, g, n.icon);
      svgEl("text", { x, y: y + 56, "text-anchor": "middle", "font-size": SKILL_PATHS.length > 6 ? 13 : 15, fill: state === "owned" ? "#fff" : "#b9b3e6", "font-weight": 700 }, g, state === "owned" ? "✔ " + n.name : "$" + n.cost);
      g.addEventListener("click", () => {
        treePick = [p, i];
        drawTree();
      });
    });
  });
  svgEl("circle", { cx: rx, cy: ry, r: 34, fill: "#ffd740", stroke: "#fff", "stroke-width": 4 }, svg);
  svgEl("text", { x: rx, y: ry + 11, "text-anchor": "middle", "font-size": 32 }, svg, "🍪");
  const info = $("treeinfo");
  if (!treePick) return (info.textContent = "Tap a skill to see what it does. Earn money by winning games!");
  const [p, i] = treePick, n = p.nodes[i], state = skillState(p, i);
  info.innerHTML = `<b>${n.icon} ${n.name}</b> · ${n.desc}<br>`;
  if (state === "owned") info.append("✔ You have this one!");
  else if (state === "locked") info.append("🔒 Get the skill before it first. Cost $" + n.cost);
  else {
    const can = (ST.bank || 0) >= n.cost,
      b = document.createElement("button");
    b.type = "button";
    b.textContent = can ? "Buy for $" + n.cost : "Need $" + (n.cost - Math.floor(ST.bank || 0)) + " more";
    b.disabled = !can;
    b.addEventListener("click", () => {
      if ((ST.bank || 0) < n.cost || ST.skills[p.id + i]) return;
      ST.bank -= n.cost;
      ST.skills[p.id + i] = 1;
      saveStats();
      rebuildPerks();
      snd(660, 0.25, "triangle", 0.08, 2);
      reset();
      G.paused = true;
      drawTree();
    });
    info.append(b);
  }
}
$("htree").addEventListener("click", () => {
  audioInit();
  treePick = null;
  $("tree").hidden = false;
  drawTree();
});
$("treeclose").addEventListener("click", () => {
  $("tree").hidden = true;
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank || 0);
});
$("hplay").addEventListener("click", () => {
  audioInit();
  if (coopOn || modeKey === "coop") {
    leaveCoop();
    modeKey = ST.asc ? "hard" : "normal";
    reset();
    G.paused = true;
  }
  pickMenu();
});
$("hcoop").addEventListener("click", () => {
  audioInit();
  modeKey = "coop";
  coopOn = false;
  reset();
  G.paused = true;
  lastKey = "";
  netLobby();
});
// The four little menu buttons (How to play, Combo book, Gummy pedia, Daily quests) each open a big page.
const bigPage = document.createElement("dialog");
bigPage.className = "bigpage";
document.body.appendChild(bigPage);
bigPage.addEventListener("click", (e) => {
  if (e.target === bigPage || e.target.closest("[data-closepage]")) bigPage.close(); // tapping outside the page closes it too
});
function openPage(title, body) {
  bigPage.innerHTML = '<header><h2>' + title + '</h2><button data-closepage type="button">✕ Close</button></header><div class="bpbody">' + body + "</div>";
  if (!bigPage.open) bigPage.showModal();
  bigPage.querySelector(".bpbody").scrollTop = 0;
}
$("hhow").addEventListener("click", () => openPage("❓ How to play", INTRO));
$("hbook").addEventListener("click", () => {
  const got = ST.combos || {};
  const names = Object.keys(COMBO_HELP);
  openPage(
    "📖 Combo book",
    "<p><b>" + names.filter((n) => got[n]).length + " of " + names.length + " found.</b> Every combo is listed here, so you can plan ahead. The ✅ ones you have already made!</p>" +
      names.map((n) => (got[n] ? '<div class="bprow">✅ <div><b>' + n + "</b><small>" + COMBO_HELP[n] + " (x" + got[n] + ")</small></div></div>" : '<div class="bprow">⬜ <div><b>' + n + "</b><small>" + COMBO_HELP[n] + "</small></div></div>")).join(""),
  );
});
// The Gummy pedia: every gummy, filled in the first time you meet it.
$("hpedia").addEventListener("click", () => {
  const seen = ST.seen || {};
  const types = Object.keys(ET).filter((k) => k !== "dummy");
  const speed = (s) => (s < 45 ? "slow" : s < 100 ? "medium" : s < 160 ? "fast" : "super fast");
  const row = (k) => {
    const T = ET[k];
    if (!seen[k]) return '<div class="bprow locked"><i class="bpdot" style="background:#ccc"></i><div><b>???</b><small>not met yet</small></div></div>';
    const bits = [T.boss ? "👑 boss" : "", speed(T.spd), "toughness " + T.hp, "pays $" + T.bounty, "eats " + T.leak + " 🍪", T.armor ? "armored" : "", T.noslow ? "can't be slowed" : "", T.bandit ? "steals a gadget" : "", T.thief ? "steals your coins" : "", T.split ? "splits into " + (NAMES[T.split] || T.split) : ""].filter(Boolean);
    return '<div class="bprow"><i class="bpdot" style="background:' + T.col + '"></i><div><b>' + (T.boss || NAMES[k] || k) + "</b><small>" + bits.join(", ") + "</small></div></div>";
  };
  openPage("🍬 Gummy pedia", "<p><b>" + types.filter((k) => seen[k]).length + " of " + types.length + " met.</b> Gummies fill in the first time they show up in a game.</p>" + types.map(row).join(""));
});
$("hquests").addEventListener("click", () => {
  const dq = dailyQuests();
  openPage(
    "📅 Daily quests",
    "<p><b>" + dq.ids.filter((id) => dq.done[id]).length + " of " + dq.ids.length + " done today.</b> New quests tomorrow! They count in every mode except Sandbox.</p>" +
      dq.ids
        .map((id) => {
          const q = QUESTS[id],
            p = Math.min(dq.prog[id] || 0, q.goal);
          return '<div class="bprow' + (dq.done[id] ? " done" : "") + '">' + (dq.done[id] ? "✅" : "⬜") + '<div style="flex:1"><b>' + questText(id) + "</b><small>" + (dq.done[id] ? "Done! You won $" + q.pay : p + " of " + q.goal + " · wins $" + q.pay) + '</small><div class="bpbar"><i style="width:' + Math.round((p / q.goal) * 100) + '%"></i></div></div></div>';
        })
        .join(""),
  );
});
$("pickback").addEventListener("click", () => mainMenu());
$("cont").addEventListener("click", () => {
  const sv = loadSave();
  if (!sv) return;
  audioInit();
  modeKey = sv.mode;
  loadMap(sv.map);
  reset();
  Object.assign(G, { wave: sv.wave, coins: sv.coins, lives: sv.lives, superOn: sv.superOn, won: sv.won, wonSuper: sv.wonSuper, lost: sv.lost || 0, pot: sv.pot || 0, cashed: !!sv.cashed, safe: sv.safe || {}, usedSecond: !!sv.usedSecond, mods: sv.mods || [], modDue: sv.modDue || 0, modShop: sv.modShop || null, bads: sv.bads || [], badDue: sv.badDue || 0, badCards: sv.badCards || null, tw: sv.tw });
  modRecalc();
  if (G.pc && Array.isArray(sv.pc)) {
    G.pc = sv.pc;
    G.turn = sv.turn || 0;
  }
  G.nid = 1000 + Math.max(0, ...sv.tw.map((t) => t.id || 0));
  $("msg").hidden = true;
  G.paused = false;
  lastKey = "";
});
$("mb").addEventListener("click", () => {
  audioInit();
  if (modeKey === "coop" && !coopOn && !NET.role && !G.over && !G.wave && $("msg").classList.contains("main")) return netLobby();
  $("msg").hidden = true;
  if (G.over) {
    netClose();
    leaveCoop();
    reset();
    lastKey = "";
    mainMenu(); // pick a map for the next game
    return;
  }
  G.paused = false;
  if (G.won && G.auto) G.autoT = 1;
});
function toL(e) {
  const r = cv.getBoundingClientRect();
  return {
    x: ((e.clientX - r.left) / r.width) * W,
    y: ((e.clientY - r.top) / r.height) * H,
  };
}
// ---------- touch placement: drag a gadget out of the shop, or pick one and
// press, slide and let go on the board. The ghost floats above the fingertip
// so you can see where it will land. Mouse play is unchanged.
const LIFT = 60; // css pixels the ghost floats above a fingertip
function aimAt(e, lift) {
  const r = cv.getBoundingClientRect(),
    k = W / r.width,
    x = (e.clientX - r.left) * k,
    y = (e.clientY - r.top - lift) * k;
  const fingerOn =
    e.clientX >= r.left &&
    e.clientX <= r.right &&
    e.clientY >= r.top &&
    e.clientY <= r.bottom + lift;
  return fingerOn && x >= 0 && x <= W && y >= 0 && y <= H ? { x, y } : null;
}
// Fuse gadget a with gadget near (the host does it for both players).
function doFuse(a, near) {
  if (!(near && canFuseAny(a, near) && G.coins >= fusePrice(a, near))) {
    snd(120, 0.08, "square", 0.03);
    return false;
  }
    const price = fusePrice(a, near);
    G.coins -= price;
    questTick("fuses");
    if (!canFuse(a, near)) {
      // Odyssey: both halves keep fighting side by side
      if (modeKey !== "sandbox") {
        ST.odysseys++;
        saveStats();
        checkUnlocks();
      }
      a.parts = [a.type, near.type];
      a.partPaths = [a.path || "power", near.path || "power"];
      a.sub = null;
      a.type = "odyssey";
      a.cd = 0;
      a.spent += near.spent + price;
      a.lvl = 0;
      a.path = undefined;
      G.tw = G.tw.filter((x) => x !== near);
      snd(660, 0.5, "sawtooth", 0.08, 3);
      G.shake = 0.8;
      celebrate(a, 120, ["#ffd740", "#ff5fd0", "#4dc3ff", "#fff"], "ODYSSEY!");
      G.fusing = false;
      lastKey = "";
      return;
    }
    const third = a.type === "blender" && near.type === "blender" && thirdBlender(a, near);
    a.type = resultOf(a, near.type);
    a.cd = 0;
    a.spent += near.spent + price;
    if (near.lvl > a.lvl) a.path = near.path;
    a.lvl = Math.max(a.lvl, near.lvl);
    if (BAKERY_FUSIONS.includes(a.type)) {
      a.path = "bake";
      a.lvl = Math.min(a.lvl, 3); // the 4th upgrade is bought on the fusion itself
    }
    if (TT[a.type].base === "fork") {
      if (a.path === "coin") a.path = "power";
      if (a.path === "cookie") a.path = "speed";
      a.lvl = Math.min(a.lvl, MAXL);
    }
    a.fused = true;
    if (third) {
      a.spent += third.spent;
      a.lvl = 0;
      a.path = undefined; // pick Blend or Shredder
      G.tw = G.tw.filter((x) => x !== third);
    }
    if (a.type === "wheatfarm") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined; // pick Farming or Tractors
      a.wcd = a.tcd = a.swp = undefined;
    }
    if (a.type === "godthunder") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined;
      a.sw = undefined;
    }
    if (a.type === "antarctica") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined;
      a.sm = a.av = a.bg = a.hcd = undefined;
    }
    if (a.type === "annihilator") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined; // pick Nuclear or Meltdown
      a.beam = a.reload = 0;
    }
    G.tw = G.tw.filter((x) => x !== near);
    snd(880, 0.3, "sawtooth", 0.06, 2);
    G.shake = 0.6;
    celebrate(
      a,
      80,
      [auraColor(a), "#ffd740", "#fff"],
      TT[a.type].name.toUpperCase() + "!",
    );
  return true;
}
// Puts a gadget down if the spot is free and there are enough coins.
function tryPlace(type, x, y, keep, say) {
  const T = TT[type],
    mats = matsFor(type);
  const cost = cheaper(T.cost, x, y, type);
  if (NET.role === "guest" && valid(x, y) && G.coins >= cost) {
    netSend({ t: "cmd", c: "place", type, x, y });
    G.place = keep && G.coins >= T.cost ? G.place : null;
    G.sel = null;
    return true;
  }
  if (!valid(x, y) || G.coins < cost || (mats && !hasMats(mats))) {
    snd(120, 0.08, "square", 0.03);
    buzz([20, 40, 20]);
    if (say)
      G.fx.push({
        k: "txt",
        x,
        y,
        s: G.coins < cost ? "Need more coins" : mats && valid(x, y) ? "Need " + matStr(mats) : "Not here",
        life: 0.9,
        max: 0.9,
      });
    return false;
  }
  G.coins -= cost;
  if (mats) {
    for (const [k, n] of Object.entries(mats)) ST.mats[k] -= n;
    (ST.unlocked = ST.unlocked || {})[type] = 1;
    saveStats();
    G.fx.push({ k: "big", s: "🔓 " + T.name + " is yours forever!", life: 2, max: 2 });
  }
  G.tw.push({
    id: G.nid++,
    type,
    x,
    y,
    lvl: 0,
    cd: 0,
    ang: 0,
    flash: 0,
    spent: cost,
    owner: G.turn || 0,
  });
  if (perk("critbuy") && Math.random() < 0.2) {
    const back = Math.round(cost / 2),
      made = G.tw[G.tw.length - 1];
    G.coins += back;
    made.spent -= back;
    G.fx.push({ k: "txt", x, y: y - 40, s: "💥 CRIT! Half price", life: 1.4, max: 1.4 });
  }
  questTick("place");
  questTick("place_" + type);
  snd(520, 0.1, "triangle", 0.06, 1.4);
  buzz(15);
  G.place = keep && G.coins >= T.cost ? G.place : null;
  G.sel = null;
  return true;
}
let aim = null; // a finger placing the picked gadget on the board
let drag = null; // a finger dragging a gadget out of the shop
shop.addEventListener("pointerdown", (e) => {
  const b = e.target.closest("button");
  if (!b || b.disabled || G.paused || G.over || e.pointerType === "mouse") return;
  drag = {
    t: b.dataset.t,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    moved: false,
    lift: e.pointerType === "touch" ? LIFT : 0,
  };
});
addEventListener("pointermove", (e) => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved) {
    if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 14) return;
    drag.moved = true;
    G.place = drag.t;
    G.sel = null;
  }
  ptr = aimAt(e, drag.lift);
});
function endDrag(e, cancelled) {
  if (!drag || e.pointerId !== drag.id) return;
  const d = drag;
  drag = null;
  if (!d.moved) return; // only a tap: the click handler does the rest
  noClickUntil = performance.now() + 400;
  const p = cancelled ? null : aimAt(e, d.lift);
  ptr = null;
  if (p) tryPlace(d.t, p.x, p.y, false, true);
  G.place = null;
}
addEventListener("pointerup", (e) => endDrag(e, false));
addEventListener("pointercancel", (e) => endDrag(e, true));
cv.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") {
    if (aim && e.pointerId === aim.id) {
      if (!aim.moved && Math.hypot(e.clientX - aim.x, e.clientY - aim.y) < 10) return;
      aim.moved = true;
      ptr = aimAt(e, LIFT);
    }
    return;
  }
  ptr = toL(e);
});
function endAim(e, cancelled) {
  if (!aim || e.pointerId !== aim.id) return;
  const a = aim;
  aim = null;
  // a quick tap places right under the finger; a slide places where the ghost is
  const p = cancelled ? null : a.moved ? ptr : toL(e);
  ptr = null;
  if (p && G.place && !G.paused) tryPlace(G.place, p.x, p.y, false, true);
}
cv.addEventListener("pointerup", (e) => {
  if (e.pointerType === "touch") endAim(e, false);
});
cv.addEventListener("pointercancel", (e) => {
  if (e.pointerType === "touch") endAim(e, true);
});
cv.addEventListener("dblclick", (e) => {
  const p = toL(e);
  if (G.paused || G.fusing || G.place) return;
  const t = G.tw.find((o) => Math.hypot(o.x - p.x, o.y - p.y) < 24);
  if (t) openMenu(t);
});
cv.addEventListener("pointerleave", (e) => {
  if (e.pointerType === "mouse") ptr = null;
});
cv.addEventListener("pointerdown", (e) => {
  audioInit();
  const touch = e.pointerType === "touch";
  const p = toL(e);
  if (!touch) ptr = p;
  if (G.paused) return;
  if (G.place) {
    if (touch) {
      aim = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      return;
    }
    tryPlace(G.place, p.x, p.y, e.shiftKey);
    return;
  }
  let near = null;
  if (touch) {
    // fingers are fat: look further out, and take the closest gadget
    const reach = Math.max(24, 22 * (W / cv.getBoundingClientRect().width));
    let best = reach;
    for (const t of G.tw) {
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      if (d < best) {
        best = d;
        near = t;
      }
    }
  } else
    for (const t of G.tw)
      if (Math.hypot(t.x - p.x, t.y - p.y) < 24) near = t;
  if (G.fusing && G.sel) {
    const a = G.sel;
    if (NET.role === "guest") {
      if (near && canFuseAny(a, near) && G.coins >= fusePrice(a, near)) netSend({ t: "cmd", c: "fuse", id: a.id, b: near.id });
      else snd(120, 0.08, "square", 0.03);
    } else doFuse(a, near);
    G.fusing = false;
    lastKey = "";
    return;
  }
  G.sel = near;
  lastKey = "";
});
addEventListener("keydown", (e) => {
  if (e.target.closest && e.target.closest("button") && e.key === " ")
    return;
  const i = +e.key - 1;
  if (i >= 0 && i < KEYS.length) {
    audioInit();
    pick(KEYS[i]);
  }
  if (e.key === "Escape") {
    G.fusing = false;
    G.place = null;
    G.sel = null;
  }
  if (e.key === " ") {
    e.preventDefault();
    audioInit();
    startWave();
  }
});
// ---------- install as an app: needs the service worker in sw.js.
// Skipped on localhost and on the tailnet preview (.ts.net) so the live-reload dev server keeps working.
// 📲 Install button: Chrome and Android install it as an app. On iPhone it shows how.
{
  let deferred = null;
  const btn = $("install"),
    standalone = matchMedia("(display-mode: standalone)").matches || navigator.standalone,
    ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios && !standalone) btn.hidden = false;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
  });
  addEventListener("appinstalled", () => (btn.hidden = true));
  btn.addEventListener("click", async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      btn.hidden = true;
    } else alert("To install: tap the Share button, then 'Add to Home Screen'.");
  });
}
if ("serviceWorker" in navigator && location.protocol === "https:" && !location.hostname.endsWith(".ts.net"))
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
// ---------- touch extras: fullscreen button, and keep the screen awake
const fsBtn = $("fs");
if (COARSE() && document.fullscreenEnabled) {
  fsBtn.hidden = false;
  fsBtn.parentElement.classList.add("four");
  fsBtn.addEventListener("click", () => {
    try {
      const r = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();
      if (r && r.catch) r.catch(() => {});
    } catch (err) {}
  });
}
let wake = null;
async function keepAwake() {
  try {
    if (
      COARSE() &&
      navigator.wakeLock &&
      !wake &&
      document.visibilityState === "visible"
    ) {
      wake = await navigator.wakeLock.request("screen");
      wake.addEventListener("release", () => {
        wake = null;
      });
    }
  } catch (err) {}
}
addEventListener("pointerdown", keepAwake);
document.addEventListener("visibilitychange", keepAwake);
reset();
mainMenu();
let last = performance.now();
function loop(n) {
  const dt = Math.min(0.05, (n - last) / 1000);
  last = n;
  if (NET.role === "guest") {
    if (!G.paused) netGuestTick(dt);
  } else if (!G.paused)
    for (let i = 0, t0 = performance.now(); i < G.speed && !G.paused && (i < 10 || performance.now() - t0 < 40); i++) {
      const who = G.turn;
      update(dt);
      G.turn = who;
    }
  if (NET.role === "host" && NET.ready && (NET.acc += dt) >= 0.066) {
    NET.acc = 0;
    netSnap();
  }
  badTick();
  modShopTick();
  potTick();
  menuFire(n);
  powersUi();
  render();
  ui();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
