// A crafted saved game with every gadget on the board, so one run exercises
// nearly all of the combat and drawing code.
const GADGETS = {
  pepper: ["power", "speed"], toaster: ["power", "speed"], freezer: ["power", "speed"], micro: ["power", "speed"], bakery: ["coin", "cookie"],
  fork: ["power", "speed"], blender: ["power", "speed"], lasertower: ["power", "speed"], sink: ["power", "speed"], immobilizer: ["power", "speed"],
  forklauncher: ["power", "speed"], vortex: ["power", "speed"], frostmag: ["power", "speed"], stormmag: ["power", "speed"], megamag: ["power", "speed"],
  piggy: ["power", "speed"], iceshooter: ["power", "speed"], plasma: ["power", "speed"], icecube: ["power", "speed"], fire: ["power", "speed"],
  gatling: ["power", "speed"], megatoast: ["power", "speed"], blizzard: ["power", "speed"], thunder: ["power", "speed"], bomber: ["power", "speed"],
  laser: ["power", "speed"], hydrolaser: ["power", "speed"], frosthose: ["power", "speed"], steamoven: ["power", "speed"], lasershaker: ["power", "speed"],
  prismoven: ["power", "speed"], frostlaser: ["power", "speed"], lasertoaster: ["power", "speed"], factory: ["bake"], coincannon: ["bake"],
  donut: ["bake"], icecream: ["bake"], goldzap: ["bake"], cakemixer: ["bake"], sugarlaser: ["bake"], syrupfountain: ["bake"],
  annihilator: ["nuke", "gamma"], antarctica: ["ice"], godthunder: ["storm"], wheatfarm: ["wheat", "tractor"], megablender: ["blend", "chop"],
};

const BASE = ["pepper", "toaster", "freezer", "micro", "bakery", "fork", "blender", "lasertower", "sink", "immobilizer"];
const at = (i) => ({ x: 60 + (i % 12) * 75, y: 70 + Math.floor(i / 12) * 62 });

// pick: which of each gadget's upgrade paths to use. level: upgrades bought.
function save({ mode, wave, pick = 0, level = 3, odysseys = [], only, ...rest }) {
  const tw = Object.entries(GADGETS).filter(([type]) => !only || only.includes(type)).map(([type, paths], i) => ({
    id: i, type, ...at(i), lvl: level, path: paths[pick % paths.length], cd: 0, ang: 0, flash: 0, spent: 1000, owner: 0, fused: !BASE.includes(type),
  }));
  odysseys.forEach(([a, b], n) => {
    const i = tw.length;
    tw.push({ id: i, type: "odyssey", ...at(i), lvl: 3, path: n % 2 ? "speed" : "power", parts: [a, b], partPaths: ["power", "power"], cd: 0, ang: 0, flash: 0, spent: 1000, owner: 0, fused: true });
  });
  return { v: 1, mode, map: "kitchen", wave, coins: 500000, lives: 100, superOn: mode === "super", won: false, wonSuper: false, lost: 0, safe: {}, mods: [], bads: [], tw, ...rest };
}

module.exports = { GADGETS, save };
