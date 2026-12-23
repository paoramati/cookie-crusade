import type { Stats, TapEvent, Tower } from "../types";
import {
  $,
  AIMS,
  BAKE_UP,
  COARSE,
  CUSTOM_UP,
  GOD_FUSE,
  ICE_FUSE,
  NET,
  NUKE_FUSE,
  ODY_ELEMENT,
  ODY_ICON,
  ODY_RECIPES,
  PATHS,
  PLATE,
  TIER5,
  TT,
  WHEAT_FUSE,
  buzz,
  canFuse,
  castleTaken,
  celebrate,
  cheaper,
  cheapest,
  drawParts,
  drawTower,
  fuseCost,
  isBigFreezer,
  isBigMicro,
  isBigPepper,
  isBigToaster,
  maxLvl,
  me,
  needsPath,
  netSend,
  odyIcons,
  odyRecipe,
  odyResonance,
  odyUp,
  odysseyOk,
  odysseyPrice,
  partners,
  pathsOf,
  perk,
  pips,
  questTick,
  resultOf,
  sellRate,
  shared,
  snd,
  st,
  synNote,
  upCost,
  upNames,
} from "../game";

// One list of upgrades for the big menu. The Bakery shows one list per path.
function upList(t: Tower, path: string) {
  const locked = t.path && t.path !== path;
  const lvl = locked ? -1 : t.lvl;
  const items = upNames(t, path)
    .map((name: string, i: number) => {
      const mark = i < lvl ? "✅" : i === lvl ? "👉" : "🔒";
      const price = upCost({ type: t.type, parts: t.parts, lvl: i, path, x: t.x, y: t.y } as Tower);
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
  return `<h4>${pathsOf(t.type)[path].name}</h4><ul>${items}</ul><button data-act="up" data-path="${path}" ${banned || locked || max || taken || shared.G.coins < upCost(t) ? "disabled" : ""}>${label}</button>`;
}
export function statList(s: Stats) {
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
const UP_DESC: Record<string, string> = {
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
  "pepperwizard magic 1": "Big swirl: wider tornado that rolls further",
  "pepperwizard magic 2": "Twin twisters: two tornadoes every cast",
  "pepperwizard magic 3": "Mega storm: giant tornadoes that hit super hard",
  "breadvolcano lava 1": "Bouncing slices: the loaf breaks into slices that hit more gummies",
  "breadvolcano lava 2": "Bowling loaf: a loaf also rolls down the path knocking gummies over",
  "breadvolcano lava 3": "Mega eruption: giant squash, more slices, longer roll",
  "megarobot robot 1": "Big waves: two energy rings that reach further",
  "megarobot robot 2": "Laser tummy: a giant laser blasts through every gummy in a line",
  "megarobot robot 3": "Robot overload: three huge rings, fat laser, zaps faster",
  "snowglobe globe 1": "Ice shards: smashed gummies throw shards that freeze more gummies",
  "snowglobe globe 2": "Shard storm: shards make even more shards",
  "snowglobe globe 3": "Giant globe: huge globes, faster, and shards go one step deeper",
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
export function upDesc(type: string, path: string, i: number, t: Tower) {
  if (t && odyUp(t) && odyUp(t)![path][i]) return odyUp(t)![path][i].desc;
  if (type === "bakery") {
    const p = PATHS[path];
    return `Bakes ${path === "cookie" ? p.amount[i] + (p.amount[i] === 1 ? " cookie" : " cookies") : "$" + p.amount[i]} every ${p.every[i]}s`;
  }
  if (BAKE_UP[type]) return BAKE_UP[type][i].desc(TT[type]);
  if (CUSTOM_UP[type] && CUSTOM_UP[type][path] && CUSTOM_UP[type][path][i]) return CUSTOM_UP[type][path][i].desc(TT[type]);
  const special = UP_DESC[`${type} ${path} ${i + 1}`];
  if (special) return special;
  const a = st({ type, path, lvl: i } as Tower),
    b = st({ type, path, lvl: i + 1 } as Tower),
    more = (x: number, y: number) => Math.round((y / x - 1) * 100) + "%",
    list = [
      "+" + more(a.dmg, b.dmg) + " damage",
      "+" + more(b.rate, a.rate) + " shooting speed",
      "more range",
    ];
  if (b.pierce > a.pierce) list.push("goes through more gummies");
  if (b.splash! > a.splash!) list.push("bigger splash");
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
let menuT: Tower = null!,
  wasPaused = false;
function drawMenu() {
  const t = menuT,
    T = TT[t.type];
  const ups = Object.keys(pathsOf(t.type))
    .map((k) => upList(t, k))
    .join("");
  const fusions = t.parts
    ? `<p>🌌 ${odyRecipe(t) ? odyIcons(t) + " <b>" + odyRecipe(t)!.name + "</b>: " + odyRecipe(t)!.desc + "." : "Odyssey"}<br><small>${t.parts.map((k: string) => TT[k].name).join(" + ")}${odyResonance(t) ? " · ⭐ Resonance: powers up faster and stronger!" : " · Put another Odyssey with a different recipe close by for Resonance"}</small></p>`
    : t.fused
    ? `<p>⭐ Made from ${(t.type === "megablender" ? ["blender", "blender", "blender"] : t.type === "pepperwizard" ? ["pepper", "pepper", "pepper"] : t.type === "breadvolcano" ? ["toaster", "toaster", "toaster"] : t.type === "megarobot" ? ["micro", "micro", "micro"] : t.type === "snowglobe" ? ["freezer", "freezer", "freezer"] : T.mix)!.map((k) => TT[k].name).join(" + ")}</p>`
    : !partners(t).length
      ? "<p>This gadget can't be fused.</p>"
      : "<ul>" +
        partners(t)
          .map((k) => {
            const have = shared.G.tw.some(
              (o) => o.type === k && canFuse(t, o),
            );
            return `<li class="${have ? "ready" : ""}"><span>+ ${TT[k].name}<small>makes ${TT[resultOf(t, k)!].name} for $${fuseCost(t, k)}</small><small>${TT[resultOf(t, k)!].base === "fork" || k === "blender" || resultOf(t, k) === "pepperwizard" || resultOf(t, k) === "breadvolcano" || resultOf(t, k) === "megarobot" || resultOf(t, k) === "snowglobe" || isBigPepper(t) || isBigToaster(t) || isBigFreezer(t) || isBigMicro(t) ? TT[resultOf(t, k)!].desc : ""}</small></span><b>${have ? "Ready" : "Place one"}</b></li>`;
          })
          .join("") +
        `</ul><button data-act="fuse" ${shared.G.tw.some((o) => canFuse(t, o) && shared.G.coins >= fuseCost(t, o.type)) ? "" : "disabled"}>Choose partner</button>`;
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
    `<header><canvas width="160" height="160"></canvas><div><h2>${T.name}</h2><span class="pips">${pips(t)}</span><p>Coins: $${Math.floor(shared.G.coins)}</p></div><button data-act="close">✕</button></header>` +
    `<div class="cols"><section><h3>Stats</h3>${statList(st(t))}</section>` +
    `<section><h3>Upgrades</h3>${ups}</section>` +
    `<section><h3>Fusions</h3>${fusions}${more}</section></div>`;
  const icon = menu.querySelector("canvas")!.getContext("2d")!;
  icon.scale(2, 2);
  drawTower(icon, t.type, t.lvl, -0.6, 40, 48, true);
  icon.translate(40, 48);
  drawParts(t, icon);
}
export function openMenu(t: Tower) {
  if (menu.open) return;
  menuT = shared.G.sel = t;
  wasPaused = shared.G.paused;
  shared.G.paused = true;
  try {
    drawMenu();
    menu.showModal();
  } catch (err) {
    shared.G.paused = wasPaused; // never leave the game frozen if a menu fails to draw
    console.error(err);
  }
}
menu.addEventListener("close", () => {
  shared.G.paused = wasPaused;
  shared.lastKey = "";
});
menu.addEventListener("click", (e) => {
  const b = (e as TapEvent).target.closest("button");
  if (!b) return;
  if (b.dataset.act === "up") {
    upgrade(menuT, b.dataset.path as any);
    drawMenu();
  }
  if (b.dataset.act === "fuse") {
    shared.G.fusing = true;
    shared.G.place = null;
    menu.close();
  }
  if (b.dataset.act === "close") menu.close();
});
export const noCookies = (path: string) => shared.modeKey === "one" && path === "cookie";
export function upgrade(t: Tower, path?: number) {
  if (NET.role === "guest") {
    if (t.lvl < maxLvl(t) && !castleTaken(t) && shared.G.coins >= upCost(t) && !noCookies((path || t.path) as string)) netSend({ t: "cmd", c: "up", id: t.id, path });
    return;
  }
  if (noCookies((path || t.path) as string)) return;
  if (t.lvl >= maxLvl(t) || castleTaken(t) || shared.G.coins < upCost(t)) return;
  if (needsPath(t)) {
    if (!path) return;
    t.path = path as unknown as string;
  }
  const c = upCost(t);
  shared.G.coins -= c;
  t.spent += c;
  t.lvl++;
  if (perk("freeup") && Math.random() < 0.15) {
    shared.G.coins += c;
    t.spent -= c;
    shared.G.fx.push({ k: "txt", x: t.x, y: t.y - 50, s: "🙊 Oops, that one was free", life: 1.6, max: 1.6 });
  }
  questTick("upgrades");
  snd(660, 0.15, "triangle", 0.06, 1.5);
  buzz(25);
  celebrate(t, 30, [PLATE[t.lvl - 1], "#fff"], "LEVEL UP!");
}
export let sellArm: { id: number; until: number } | null = null; // on touch screens, selling takes two taps
$("info").addEventListener("click", (e) => {
  const t = shared.G.sel;
  if (!t) return;
  if ((e as TapEvent).target.id === "up") upgrade(t);
  if ((e as TapEvent).target.id === "more") openMenu(t);
  if ((e as TapEvent).target.id === "aim") {
    t.target = AIMS[(AIMS.indexOf(t.target || "first") + 1) % AIMS.length];
    if (NET.role === "guest") netSend({ t: "cmd", c: "aim", id: t.id, v: t.target });
  }
  if ((e as TapEvent).target.id === "closep") {
    shared.G.sel = null;
    shared.G.fusing = false;
  }
  if ((e as TapEvent).target.id.startsWith("up-")) upgrade(t, (e as TapEvent).target.id.slice(3) as any);
  if ((e as TapEvent).target.id === "fuse" && (t.fused ? odysseyOk(t) && shared.G.coins >= odysseyPrice(t) : shared.G.coins >= cheapest(t))) {
    shared.G.fusing = true;
    shared.G.place = null;
  }
  if ((e as TapEvent).target.id === "sell") {
    const now = performance.now();
    if (COARSE() && !(sellArm && sellArm.id === t.id && now < sellArm.until)) {
      sellArm = { id: t.id, until: now + 2500 };
      buzz(10);
      return;
    }
    sellArm = null;
    buzz(15);
    if (shared.G.pc && (t.owner || 0) !== me()) {
      shared.G.fx.push({ k: "txt", x: t.x, y: t.y - 30, s: "Not your gadget", life: 1, max: 1 });
      return;
    }
    if (NET.role === "guest") {
      netSend({ t: "cmd", c: "sell", id: t.id });
      shared.G.sel = null;
      return;
    }
    shared.G.coins += Math.round(t.spent * sellRate());
    shared.G.tw = shared.G.tw.filter((x) => x !== t);
    shared.G.sel = null;
    snd(300, 0.1, "square", 0.04, 0.6);
  }
  shared.lastKey = "";
});
