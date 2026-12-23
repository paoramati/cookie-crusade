import type { Tower } from "../types";
import {
  PATHS,
  TIER5,
  TT,
  isSuper,
  odyUp,
} from "../game";

// TWEAK ME: names for every gadget's speed path (its power path names are the "up" lists).
export const SPEED_UP: Record<string, string[]> = {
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
export const BAKERY_FUSIONS = ["factory", "coincannon", "donut", "icecream", "goldzap", "cakemixer", "sugarlaser", "syrupfountain"];
export const pathsOf = (type: string) =>
  type === "bakery"
    ? PATHS
    : type === "megablender"
      ? { blend: { name: "🌀 Blend path", button: "🌀 Blend", up: TT.megablender.up }, chop: { name: "🔪 Shredder path", button: "🔪 Shredder", up: ["Razor blades", "Frenzy spin", "Total shredder"] } }
      : type === "annihilator"
      ? { nuke: { name: "☢️ Nuclear path", button: "☢️ Nuclear", up: TT.annihilator.up }, gamma: { name: "☣️ Meltdown path", button: "☣️ Meltdown", up: ["Radioactive rounds", "Long-range reactor", "Gamma rounds", "Critical meltdown"] } }
      : type === "pepperwizard"
      ? { magic: { name: "🧙 Wizard path", button: "🧙 Wizard", up: TT.pepperwizard.up } }
      : type === "breadvolcano"
      ? { lava: { name: "🌋 Volcano path", button: "🌋 Volcano", up: TT.breadvolcano.up } }
      : type === "megarobot"
      ? { robot: { name: "🤖 Robot path", button: "🤖 Robot", up: TT.megarobot.up } }
      : type === "snowglobe"
      ? { globe: { name: "🔮 Globe path", button: "🔮 Globe", up: TT.snowglobe.up } }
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
export const upNames = (t: Tower, path = t.path) => {
  const names = odyUp(t) ? odyUp(t)![path!].map((u: any) => u.name) : pathsOf(t.type)[path!].up,
    top = isSuper() && TIER5[t.type] && TIER5[t.type][path!];
  return top ? [...names, top.name] : names;
};
export const KEYS = Object.keys(TT);
