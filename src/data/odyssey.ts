import type { Tower, UpgradeStep } from "../types";
import {
  SYN_RANGE,
  shared,
} from "../game";

// TWEAK ME: ODYSSEY RECIPES (like Plants vs Zombies Fusion!). Every fusion has an element.
// Two elements make a named recipe with its own special power. t5 = which power, every = seconds between uses.
export const ODY_ELEMENT: Record<string, string> = {
  fire: "fire", bomber: "fire", forklauncher: "pull", vortex: "pull", megamag: "pull", piggy: "coin",
  frostmag: "ice", frosthose: "ice", frostlaser: "ice", factory: "spam", coincannon: "coin", donut: "fire", icecream: "ice", goldzap: "coin", cakemixer: "poison", sugarlaser: "zap", syrupfountain: "poison", lasertoaster: "zap", iceshooter: "ice", icecube: "ice", blizzard: "ice",
  stormmag: "zap", hydrolaser: "zap", steamoven: "poison", lasershaker: "zap", prismoven: "plasma", plasma: "plasma", thunder: "zap", laser: "zap", gatling: "spam", megatoast: "spam",
};
export const ODY_ICON: Record<string, string> = { fire: "🔥", ice: "❄️", zap: "⚡", pull: "🌀", spam: "🥞", plasma: "🟣", coin: "💰", poison: "☠️" };
export const ODY_RECIPES: Record<string, { name: string; t5: string; every: number; desc: string; own?: string; [power: string]: any }> = {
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
export const ODY_UP: Record<string, Record<string, { name: string; desc: string }[]>> = {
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
export const odyUp = (t: Tower) => (t.parts ? ODY_UP[odyKey(t.parts[0], t.parts[1])] : null);
export const odyKey = (a: string, b: string) => [ODY_ELEMENT[a], ODY_ELEMENT[b]].sort().join(" ");
export const odyRecipe = (t: Tower) => (t.parts ? ODY_RECIPES[odyKey(t.parts[0], t.parts[1])] : null);
export const odyIcons = (t: Tower) => t.parts!.map((p) => ODY_ICON[ODY_ELEMENT[p]]).join("");
// two Odysseys close together, with different recipes, power each other up (Resonance)
export const odyResonance = (t: Tower) =>
  shared.G.tw.some((o) => o !== t && o.parts && Math.hypot(o.x - t.x, o.y - t.y) <= SYN_RANGE && odyRecipe(o) !== odyRecipe(t));
