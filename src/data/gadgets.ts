import type { Gadget, Stats } from "../types";
// TWEAK ME: gadgets. cost, range, rate (seconds between shots, lower is faster), dmg. Add a new gadget by copying one.
export const TT: Record<string, Gadget> = {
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
TT.bakery = <Gadget>{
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
export const PATHS: Record<string, { name: string; button: string; up: string[]; [numbers: string]: any }> = {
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
export const ULTIMATE: Record<string, Record<string, number>> = {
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
export const TIER3: Record<string, Record<string, number>> = {
  lasertower: { power: 1500, speed: 2500 }, // Fire ray, Super ricochet
  pepper: { power: 600, speed: 750 }, // Catapult, Homing shots
  micro: { power: 1800, speed: 2000 }, // Forge, Deep Fry
};
// TWEAK ME: Tier 5 upgrades. Only in Super mode, and only one of each at a time.
// cost = price, every = seconds between uses of its special power, stats = what changes.
export const TIER5: Record<string, Record<string, { name: string; cost: number; desc: string; stats: (s: Stats) => void }>> = {
  pepper: {
    power: { name: "Meteor Shower", cost: 60000, desc: "Meteors rain on 8 gummies every 5 seconds, anywhere on the map", stats: (s: Stats) => { s.t5 = "meteor"; s.every = 5; s.dmg *= 1.5; } },
    speed: { name: "Time Warp", cost: 75000, desc: "Slows EVERY gummy by 25%, and the plasma beam hits way harder", stats: (s: Stats) => { s.iceAge = 0.25; s.beam = 450; s.blast = 600; } },
  },
  toaster: {
    power: { name: "Breakfast Blast", cost: 65000, desc: "Every 9 seconds a giant blast takes a big chunk of EVERY gummy's health", stats: (s: Stats) => { s.t5 = "blast"; s.every = 9; } },
    speed: { name: "Golden Toast Rain", cost: 80000, desc: "Golden toast rains on 10 gummies every 3 seconds, and pays $5 a hit", stats: (s: Stats) => { s.t5 = "toastrain"; s.every = 3; } },
  },
  freezer: {
    power: { name: "Glacier", cost: 60000, desc: "Slows every gummy 30%, and every 10 seconds the ice shatters for 15% of every gummy's health", stats: (s: Stats) => { s.iceAge = 0.3; s.t5 = "shatter"; s.every = 10; } },
    speed: { name: "Cold Snap", cost: 75000, desc: "ALL your gadgets shoot 30% faster", stats: (s: Stats) => { s.haste = 0.3; } },
  },
  micro: {
    power: { name: "Mega Meal", cost: 90000, desc: "Every 4 seconds it cooks the 3 toughest gummies: 22% of their health gone, and on fire", stats: (s: Stats) => { s.t5 = "cook"; s.every = 4; } },
    speed: { name: "Franchise Empire", cost: 100000, desc: "+25 cookies and +$1500 every round, and 25% more coins from everything", stats: (s: Stats) => { s.roundCookies = 25; s.roundCoins = 1500; s.money = 0.25; } },
  },
  fork: {
    power: { name: "Black Hole", cost: 45000, desc: "Every 7 seconds ALL gummies get dragged far backwards", stats: (s: Stats) => { s.t5 = "pull"; s.every = 7; } },
    speed: { name: "Golden Magnet", cost: 50000, desc: "Grabs triple the coins, and ALL money you earn is doubled", stats: (s: Stats) => { s.steal *= 3; s.scam = 2; } },
  },
  lasertower: {
    power: { name: "Orbital Strike", cost: 100000, desc: "Every 8 seconds a giant space laser blasts the toughest gummy", stats: (s: Stats) => { s.t5 = "orbital"; s.every = 8; } },
    speed: { name: "Rainbow Ray", cost: 110000, desc: "ONE giant rainbow beam that bounces 8 times and burns everything it touches", stats: (s: Stats) => { s.directions = 28; s.oneBeam = true; s.bounces = 8; s.dmg = 60; } },
  },
};
