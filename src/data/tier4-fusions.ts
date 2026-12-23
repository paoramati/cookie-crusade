import type { Thing, Tower } from "../types";
import {
  SPEED_UP,
  TT,
  cheaper,
  isSuper,
  perk,
} from "../game";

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
export const NUKE_FUSE = 80000; // price to fuse
export const NUKE_UP = [20000, 30000, 50000, 80000]; // upgrade prices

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
export const ICE_FUSE = 70000; // price to fuse
export const ICE_UP = [12000, 20000, 35000, 70000]; // upgrade prices
export const isBigFreezer = (t: Tower) => t.type === "freezer" && t.lvl > 3;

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
export const GOD_FUSE = 90000; // price to fuse
export const GOD_UP = [25000, 40000, 60000, 100000]; // upgrade prices
export const isBigMicro = (t: Tower) => t.type === "micro" && t.lvl > 3;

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
export const WHEAT_FUSE = 60000; // price to fuse
export const WHEAT_UP = [12000, 20000, 35000, 60000]; // upgrade prices
export const isBigToaster = (t: Tower) => t.type === "toaster" && t.lvl > 3;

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
export const BLEND_UP = [3000, 6000, 15000]; // upgrade prices
// TWEAK ME: the Salt and Pepper Wizard. A Gatling Shaker (two Pepper Shakers) plus one more Pepper Shaker.
// Its staff throws a tornado that rolls back down the path and keeps chopping gummies.
TT.pepperwizard = {
  name: "Salt and Pepper Wizard",
  base: "pepper",
  mix: ["gatling", "pepper"],
  orb: "#ffffff",
  cost: 600,
  range: 160, // how close a gummy must be before it casts
  rate: 2, // seconds between tornadoes
  dmg: 4, // damage every chop (5 chops a second)
  desc: "Three Pepper Shakers in one. Its staff throws salt and pepper tornadoes",
  up: ["Big swirl", "Twin twisters", "Mega storm"],
};
export const WIZ_UP = [3000, 6000, 15000]; // upgrade prices
// TWEAK ME: the Bread Volcano. A Mega Toaster (two Toast Poppers) plus one more Toast Popper.
// It shakes, glows red, then POPS a giant loaf that squashes gummies flat.
TT.breadvolcano = {
  name: "Bread Volcano",
  base: "toaster",
  mix: ["megatoast", "toaster"],
  orb: "#ff5a1f",
  cost: 600,
  range: 210,
  rate: 2.6, // seconds between pops
  dmg: 35, // squash damage
  desc: "Three Toast Poppers in one. Erupts giant loaves of bread",
  up: ["Bouncing slices", "Bowling loaf", "Mega eruption"],
};
export const VOLCANO_UP = [3000, 6000, 15000]; // upgrade prices
// TWEAK ME: the Mega-Wave Robot. A Thunder Oven (two Microwaves) plus one more Microwave.
// It beeps three times, its door swings open, and rings of energy ripple out.
TT.megarobot = {
  name: "Mega-Wave Robot",
  base: "micro",
  mix: ["thunder", "micro"],
  orb: "#4de1ff",
  cost: 600,
  range: 170, // how far the rings spread
  rate: 2.4, // seconds between zaps
  dmg: 22, // damage when a ring passes over a gummy
  desc: "Three Microwaves stacked into a robot. BEEP BEEP BEEP, ZAP! Its ripples make more ripples",
  up: ["Big waves", "Laser tummy", "Robot overload"],
};
export const ROBOT_UP = [3000, 6000, 15000]; // upgrade prices
// TWEAK ME: the Mega Snow Globe. A Blizzard Machine (two Ice Trays) plus one more Ice Tray.
// It traps gummies in a globe, freezes them solid, shakes, and SMASH!
TT.snowglobe = {
  name: "Mega Snow Globe",
  base: "freezer",
  mix: ["blizzard", "freezer"],
  orb: "#d6f4ff",
  cost: 600,
  range: 170, // how far away it can drop a globe
  rate: 4, // seconds between globes
  dmg: 25, // damage when the globe smashes
  desc: "Three Ice Trays in one. Traps gummies, freezes them, shakes and SMASH!",
  up: ["Ice shards", "Shard storm", "Giant globe"],
};
export const GLOBE_UP = [3000, 6000, 15000]; // upgrade prices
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
export const odysseyOk = (t: Tower) =>
  isSuper() && !!t.fused && t.lvl >= 3 && !!TT[t.type].mix && !["odyssey", "annihilator", "megablender", "pepperwizard", "breadvolcano", "megarobot", "snowglobe", "wheatfarm", "antarctica", "godthunder"].includes(t.type);
export const canOdyssey = (a: Tower, b: Tower) => a !== b && odysseyOk(a) && odysseyOk(b) && a.type !== b.type;
export const odysseyPrice = (t: Tower) => Math.round(cheaper(ODYSSEY_COST, t.x, t.y) * (perk("fusecut") ? 0.6 : 1));
