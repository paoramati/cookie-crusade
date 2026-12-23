import type { Stats, Thing, Tower } from "../types";
import {
  BAKE_UP,
  CUSTOM_UP,
  FUSE_BUFF,
  FUSE_SPEED,
  MAPS,
  MILK_WAIT,
  PATHS,
  REGULAR_NERF,
  REGULAR_SLOW,
  TT,
  bakeStats,
  baseOf,
  canOdyssey,
  customStats,
  fuseCost,
  isBigFreezer,
  isBigMicro,
  isBigPepper,
  isBigToaster,
  isCastle,
  isFusion,
  isRegular,
  mixOf,
  odysseyPrice,
  odysseyStats,
  perk,
  shared,
  synergiesOf,
  t5Key,
  tier5Of,
} from "../game";

// The closest other Blender, which also goes into a Blend-o-Tron.
export const thirdBlender = (a: Tower, b: Tower) =>
  shared.G.tw
    .filter((o) => o !== a && o !== b && o.type === "blender" && !o.fused)
    .sort((p, q) => Math.hypot(p.x - a.x, p.y - a.y) - Math.hypot(q.x - a.x, q.y - a.y))[0];
// Triple fusions: a double fusion (two of the same gadget) plus one more makes three.
export const TRIPLES: Record<string, string> = { gatling: "pepper", megatoast: "toaster", thunder: "micro", blizzard: "freezer" };
const triplePair = (a: Tower, b: Tower) => TRIPLES[a.type] === b.type || TRIPLES[b.type] === a.type;
export const canFuse = (a: Tower, b: Tower) =>
  a !== b &&
  ((!a.fused && !b.fused) || triplePair(a, b)) &&
  (a.type !== "blender" || b.type !== "blender" || !!thirdBlender(a, b)) &&
  ((isBigPepper(a) && isBigPepper(b)) ||
  (isBigToaster(a) && isBigToaster(b)) ||
  (isBigFreezer(a) && isBigFreezer(b)) ||
  (isBigMicro(a) && isBigMicro(b)) ||
    (!isCastle(a) && !isCastle(b) && !!mixOf(a.type, b.type)));
export const canFuseAny = (a: Tower, b: Tower) => canFuse(a, b) || canOdyssey(a, b);
export const fusePrice = (a: Tower, b: Tower) => (canFuse(a, b) ? fuseCost(a, b.type) : odysseyPrice(a));
export function st(t: Tower): Stats {
  if (t.type === "odyssey" && t.parts) return odysseyStats(t);
  if (BAKE_UP[t.type]) t.path = "bake"; // (older saves had Power or Speed here)
  const b = TT[t.type],
    L = t.lvl,
    s: Stats = { ...b };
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
  if (t.type === "toaster") s.splash = b.splash! * (1 + 0.2 * L);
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
      const magnets = shared.G.tw.filter((o) => TT[o.type].base === "fork" || o.type === "fork");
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
// TWEAK ME: Salt and Pepper Wizard upgrades.
  if (t.type === "pepperwizard") {
    s.range = b.range * (1 + 0.12 * L);
    s.rate = b.rate;
    s.dmg = b.dmg * [1, 1.6, 2.2, 5][L];
    s.width = [34, 52, 52, 80][L]; // how wide the tornado is
    s.roll = [260, 380, 420, 700][L]; // how far it rolls down the path
    s.twisters = L >= 2 ? 2 : 1;
  }
// TWEAK ME: Bread Volcano upgrades.
  if (t.type === "breadvolcano") {
    s.range = b.range * (1 + 0.12 * L);
    s.rate = b.rate;
    s.dmg = b.dmg * [1, 1.4, 2, 4.5][L];
    s.width = [70, 75, 80, 120][L]; // how big the squash is
    s.slices = [0, 5, 6, 10][L]; // bouncing slices after the squash
    s.roll = [0, 0, 340, 600][L]; // how far the loaf rolls down the path
  }
// TWEAK ME: Mega-Wave Robot upgrades.
  if (t.type === "megarobot") {
    s.range = b.range * [1, 1.35, 1.45, 2][L];
    s.rate = b.rate * [1, 1, 1, 0.7][L];
    s.dmg = b.dmg * [1, 1.5, 2, 4.5][L];
    s.waves = [1, 2, 2, 3][L]; // rings per zap
    s.rippleDepth = L >= 3 ? 3 : 2; // TWEAK ME: how many times a ripple can make another ripple
    s.ray = L >= 2 ? (L >= 3 ? 40 : 22) : 0; // how thick the laser is
  }
// TWEAK ME: Mega Snow Globe upgrades.
  if (t.type === "snowglobe") {
    s.range = b.range * (1 + 0.12 * L);
    s.rate = b.rate * [1, 1, 0.9, 0.75][L];
    s.dmg = b.dmg * [1, 1.4, 2, 4.5][L];
    s.width = [60, 65, 70, 115][L]; // how big the globe is
    s.rippleDepth = [0, 1, 2, 3][L]; // how many times ice shards make more shards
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
    const p = PATHS[t.path!];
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
  if (L >= 5 && tier5Of(t)) tier5Of(t)!.stats(s);
  for (const { syn } of synergiesOf(t)) {
    syn.up[t5Key(t)](s);
    s.synergy = syn.name;
  }
  if (t.hailT > 0) {
    // a hailstone landed on this gadget: stronger and faster for a while
    if (s.dmg) s.dmg *= 1.3;
    if (s.rate) s.rate /= 1.3;
  }
  if (s.range && shared.G && shared.G.mb) s.range *= shared.G.mb.range; // Modifier Shop
  if (t.boostD) {
    s.dmg *= t.boostD;
    s.rate /= t.boostR;
    if (s.burn) s.burn *= t.boostD;
    if (s.beam) s.beam *= t.boostD;
  }
  if (shared.G.conduct && baseOf(t.type) === "micro" && s.chains) {
    // Lightning Conductor: every Microwave gadget zaps more gummies, faster
    s.chains += shared.G.conduct;
    if (s.rate) s.rate *= 0.8;
  }
  if (s.range) s.range *= (MAPS[shared.mapKey].range || 1) * (1 + perk("range"));
  if (s.dmg) s.dmg *= 1 + perk("dmg");
  if (s.rate && perk("rate")) s.rate *= 1 - perk("rate");
  // One Cookie No More: nothing can make cookies
  if (shared.modeKey === "one") {
    delete s.cookies;
    delete s.cookieEvery;
    if (s.roundCookies) s.roundCookies = 0;
  }
  return s;
}
