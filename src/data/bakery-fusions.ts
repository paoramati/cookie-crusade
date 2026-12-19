import type { Gadget, Stats, Thing, Tower, UpgradeStep } from "../types";
import {
  FUSE_BUFF,
  FUSE_SPEED,
  TT,
} from "../game";

// TWEAK ME: BAKERY FUSION UPGRADES. Each one has its own path of 4 upgrades, and the 4th is its own tier 4.
// fn changes the gadget's numbers (s) on top of the one before. desc is what the menu says.
// income is coins baked every 3 seconds (every = seconds between bakes). A higher number in BAKE_MULT = more money.
const BAKE_MULT = [1, 1.65, 2.4, 3.3, 5];
const inc = (b: Thing, L: number) => Math.round(b.income * BAKE_MULT[L]);
export const BAKE_UP: Record<string, UpgradeStep[]> = {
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
export function bakeStats(t: Tower, s: Stats, b: Gadget, L: number) {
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
