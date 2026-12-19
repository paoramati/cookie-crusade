import type { Gadget, Stats, Ctx, Thing, Tower, UpgradeStep } from "../types";
import {
  FUSE_BUFF,
  FUSE_SPEED,
  SPEED_UP,
  TT,
  shared,
} from "../game";

// TWEAK ME: UNIQUE UPGRADES. A fusion listed here has its own upgrades on each path (instead of the same old damage, speed and range).
// name and desc are what the menu shows. fn changes the gadget's numbers (s), on top of the upgrades before it.
export const CUSTOM_UP: Record<string, Record<string, UpgradeStep[]>> = {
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
      { name: "Armor Buster", desc: () => "Bombs are 40% bigger and hit armored gummies (like Jawbreakers and bosses) for double damage", fn: (s) => { s.armorBust = 2; s.splash! *= 1.4; } },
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
      { name: "Big Cubes", desc: () => "Hits 20% harder, cubes are 40% bigger, and gummies stay frozen for 1.6 seconds", fn: (s) => { s.dmg *= 1.2; s.splash! *= 1.4; s.stun = 1.6; } },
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
      { name: "Warm Up", desc: () => "The longer it keeps firing, the faster it gets, up to 3 times faster", fn: (s) => { s.warm = 3; s.splash! *= 1.2; } },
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
      { name: "Sparks", desc: () => "Hits 20% harder and pierces 8 gummies. Every hit shocks the gummy and arcs lightning to 2 nearby gummies for half damage", fn: (s: Stats) => { s.dmg *= 1.2; s.pierce = 8; s.arc = 2; } },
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
      { name: "Chili Oil", desc: () => "Hits 20% harder with a 30% bigger splash, and fire spreads: burning gummies set fire to the gummies right next to them", fn: (s) => { s.dmg *= 1.2; s.splash! *= 1.3; s.burn = s.dmg; s.spread = 75; } },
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
      { name: "Prism Split", desc: () => "Every laser splits in two at its tip", fn: (s: Stats) => { s.split = true; } },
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
export function customStats(t: Tower, s: Stats, b: Gadget, L: number) {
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
  const steps = CUSTOM_UP[t.type][t.path!];
  if (steps) for (let i = 0; i < L && i < 4; i++) steps[i].fn(s, b);
  if (s.interest && shared.G) {
    // Interest: paid at the end of every wave, as a share of your coins
    s.roundCoins = Math.min(s.interestCap, Math.round((shared.G.coins || 0) * s.interest));
    s.roundCookies = 0;
  }
  if (s.overdrive && t.odUntil > shared.G.t) {
    s.rate *= 0.25; // OVERDRIVE
    s.pierce = 99;
  }
}
