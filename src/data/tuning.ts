import type { Tower } from "../types";
import {
  BAD_CASH,
  BLEND_UP,
  WIZ_UP,
  VOLCANO_UP,
  ROBOT_UP,
  GLOBE_UP,
  GOD_FUSE,
  GOD_UP,
  ICE_FUSE,
  ICE_UP,
  KEYS,
  MAPS,
  MODES,
  NUKE_FUSE,
  NUKE_UP,
  TIER3,
  TT,
  ULTIMATE,
  WHEAT_FUSE,
  WHEAT_UP,
  baseOf,
  isBigFreezer,
  isBigMicro,
  isBigPepper,
  isBigToaster,
  mixOf,
  perk,
  shared,
  st,
  tier5Of,
} from "../game";

// TWEAK ME: difficulty. Bigger numbers = harder.
export const HARD_HP = 1.3; // gummy toughness
export const HARD_GROWTH = 0.18; // extra toughness every wave after wave 4
export const LATE_GROWTH = 0.01; // BTD6 style round scaling: after wave 20 toughness climbs faster and faster
export const SUPER_GROWTH = 0.35; // Super mode: extra toughness every wave after wave 30
const HARD_SPEED = 0.9; // gummy speed
export const gummySpeed = () => HARD_SPEED * (MAPS[shared.mapKey].speed || 1) * MODES[shared.modeKey].speed * (shared.G && shared.G.mb ? shared.G.mb.walk : 1);
// TWEAK ME: fusion prices. Stronger fusions cost more.
const PRICES: Record<string, number> = {
  megablender: 1500,
  pepperwizard: 1500,
  breadvolcano: 1500,
  megarobot: 1500,
  snowglobe: 1500,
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
export const FUSE_BUFF = 1.3; // fusions hit this much harder...
export const FUSE_SPEED = 0.85; // ...and shoot this much faster (smaller = faster)
const TIER4_PRICE = 0.6; // tier 4 upgrades cost this much of their old price
export const REGULAR_NERF = 0.85; // regular gadgets hit this much as hard...
export const REGULAR_SLOW = 1.1; // ...and shoot this much slower (bigger = slower)
export const isRegular = (type: string) => !TT[type].mix && type !== "bakery";
export const isFusion = (type: string) => !!TT[type].mix && !["annihilator", "megablender", "pepperwizard", "breadvolcano", "megarobot", "snowglobe", "wheatfarm", "antarctica", "godthunder"].includes(type);
const priceOf = (a: string, b: string) => Math.round(PRICES[mixOf(a, b)!] * FUSE_PRICE);
export const cheapest = (t: Tower) =>
  Math.min(
    ...KEYS.filter((k) => mixOf(t.type, k)).map((k) =>
      fuseCost(t, k),
    ),
  );
// A Forge makes things cheaper nearby. The Fiery Forge makes everything cheaper.
export function cheaper(price: number, x: number, y: number, type?: string) {
  let off = 0;
  for (const o of shared.G.tw) {
    const s = st(o);
    if (s.discount && (!s.discOnly || (type && s.discOnly.includes(baseOf(type)))) && (s.global || Math.hypot(o.x - x, o.y - y) <= s.range))
      off = Math.max(off, s.discount);
  }
  return Math.round(price * Math.max(0.4, 1 - off - perk("discount")));
}
// Extra money from the best Forge.
export const moneyMult = () =>
  (1 + perk("money") + Math.max(0, ...shared.G.tw.map((t) => st(t).money || 0))) *
  Math.max(1, ...shared.G.tw.map((t) => st(t).scam || 1)) * // Magnet Scam stacks with the Forge
  (shared.G.mb ? shared.G.mb.coins : 1) *
  (shared.modeKey === "bad" ? BAD_CASH : 1);
export const fuseCost = (t: Tower, type: string) => Math.round(fuseCost0(t, type) * (perk("fusecut") ? 0.6 : 1));
const fuseCost0 = (t: Tower, type: string) => cheaper(isBigPepper(t) ? NUKE_FUSE : isBigToaster(t) ? WHEAT_FUSE : isBigFreezer(t) ? ICE_FUSE : isBigMicro(t) ? GOD_FUSE : priceOf(t.type, type), t.x, t.y, t.type);
const cheaperT = (type: string, price: number, x: number, y: number) => cheaper(price, x, y, type);
const upCostBase = (t: Tower) =>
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
      : t.type === "pepperwizard"
        ? WIZ_UP[Math.min(t.lvl, 2)]
      : t.type === "breadvolcano"
        ? VOLCANO_UP[Math.min(t.lvl, 2)]
      : t.type === "megarobot"
        ? ROBOT_UP[Math.min(t.lvl, 2)]
      : t.type === "snowglobe"
        ? GLOBE_UP[Math.min(t.lvl, 2)]
      : t.type === "megablender"
        ? BLEND_UP[Math.min(t.lvl, 2)]
        : t.lvl === 4 && tier5Of(t)
        ? tier5Of(t)!.cost
        : ULTIMATE[t.type] && t.lvl === 3 && ULTIMATE[t.type][t.path!]
      ? ULTIMATE[t.type][t.path!]
      : (t.lvl === 2 && TIER3[t.type]?.[t.path!]) || Math.round(TT[t.type].cost * (0.75 + 0.5 * t.lvl)),
    t.x,
    t.y,
  );
export const upCost = (t: Tower) =>
  Math.round(upCostBase(t) * (t.lvl === 3 ? TIER4_PRICE : 1) * (isFusion(t.type) ? FUSE_UP_PRICE : t.lvl < 3 && !tier5Of(t) && !["annihilator", "megablender", "pepperwizard", "breadvolcano", "megarobot", "snowglobe", "wheatfarm", "antarctica", "godthunder", "bakery"].includes(t.type) ? NORMAL_UP_PRICE : 1));
shared.best = 0;

try {
  shared.best = +localStorage.getItem("pantry-best")! || 0;
} catch (e) {}
shared.ptr = null;
