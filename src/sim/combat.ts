import type { Enemy, Stats, Tower } from "../types";
import {
  ET,
  FIRST_BOSS_BABIES,
  MAPS,
  ST,
  firstIn,
  ignite,
  infect,
  mk,
  moneyMult,
  payAll,
  perk,
  poison,
  popSnd,
  questTick,
  shared,
  snd,
  st,
  thiefPopped,
  upSecret,
  waste,
} from "../game";

// ---------- combat
// A deep fried gummy loses its special powers (armor, healing, splitting, no-slow).
export const power = (e: Enemy, name: string) => !e.fried && ET[e.type][name];
export function hit(e: Enemy, dmg: number) {
  if (e.dead || e.shieldT > 0) return; // nothing gets through a bubble shield
  if (power(e, "armor") && !e.stripped && !perk("pierce")) dmg = Math.max(dmg * 0.34, dmg - 1);
  if (perk("slayer") && ET[e.type].boss) dmg *= 1.5;
  if (shared.G.mb) dmg *= shared.G.mb.dmg * (shared.G.mb.crit && Math.random() < shared.G.mb.crit ? shared.G.mb.critMul || 5 : 1); // Modifier Shop
  if (e.toxT > 0) dmg *= e.weak; // poison makes gummies weaker
  if (shared.G.wetAmp && e.wetT > 0) dmg *= 1 + shared.G.wetAmp; // Slippery When Wet
  if (shared.G.amp && e.stunT > 0) dmg *= 1 + shared.G.amp; // Freezer Burn: frozen gummies take extra damage from everything
  if (upSecret("dmg")) {
    if (e.burnT > 0 && e.slowT > 0) dmg *= 1.3; // Frostburn
    ignite(e, Math.max(dmg * 0.4, 2 * shared.G.hpMul), 3);
    if (!power(e, "noslow")) {
      e.slowT = Math.max(e.slowT || 0, 1.6);
      e.slowF = Math.min(e.slowT > 1.6 ? e.slowF || 1 : 1, 0.7);
    }
  }
  if (ST.forge.bossbane && ET[e.type].boss) dmg *= 2;
  const eq = ST.equip;
  if (eq === "obsidian" && ET[e.type].boss) dmg *= 1.25;
  if (eq === "ruby") {
    if (e.burnT > 0) dmg *= 1.3;
    ignite(e, Math.max(dmg * 0.8, 3 * shared.G.hpMul), 4);
  } else if (eq === "sapphire") {
    if (e.slowT > 0) dmg *= 1.25;
    if (!power(e, "noslow")) {
      e.slowT = Math.max(e.slowT || 0, 2);
      e.slowF = Math.min(e.slowT > 2 ? e.slowF || 1 : 1, 0.45);
      if (Math.random() < 0.1 && !(e.stunCd > 0)) {
        e.stunT = Math.max(e.stunT || 0, 1.5);
        e.stunCd = 3;
      }
    }
  } else if (eq === "emerald") {
    if (e.sickT > 0) dmg *= 1.25;
    infect(e, Math.max(dmg * 0.6, 3 * shared.G.hpMul), 5);
  }
  e.hp -= dmg;
  if (perk("exec") && e.hp > 0 && e.hp < e.max * 0.1 && !ET[e.type].boss) e.hp = 0; // Executioner
  e.flash = 0.08;
  if (shared.G.iceLink && e.stunT > 0 && !shared.G.linking) {
    // Shared Frost: frozen gummies share the damage
    shared.G.linking = true;
    for (const o of shared.G.en) {
      if (o.dead || o === e || !(o.stunT > 0) || o.shieldT > 0) continue;
      o.hp -= dmg * shared.G.iceLink;
      o.flash = 0.08;
      if (o.hp <= 0) kill(o);
    }
    shared.G.linking = false;
  }
  if (e.hp <= 0) kill(e);
}
export function chill(e: Enemy, slow: number) {
  if (power(e, "noslow")) return;
  e.slowT = 1.6;
  e.slowF = slow;
  iceBlock(e);
}
// TWEAK ME: gummies soaked by a Hose Tower freeze solid when ice hits them.
const WET_FREEZE = 1.2; // seconds frozen solid (bosses only get a third of that)
export function iceBlock(e: Enemy) {
  if (!(e.wetT > 0) || e.freezeCd > 0 || power(e, "noslow")) return;
  e.wetT = 0;
  e.freezeCd = shared.G.noFreezeCd ? 0.6 : 4; // can only be frozen solid every 4 seconds (Frozen Tsunami: almost no wait)
  const frozenFor = Math.max(WET_FREEZE, shared.G.freezeTime || 0);
  e.stunT = Math.max(e.stunT || 0, ET[e.type].boss ? frozenFor / 3 : frozenFor);
  shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 34, c: "200,240,255", life: 0.5, max: 0.5 });
  shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "❄️ FROZEN!", life: 0.8, max: 0.8 });
  snd(1500, 0.1, "sine", 0.04, 0.6);
}
// Peppercorn Apocalypse: a gummy popped by a peppercorn leaves a free Pepper Shaker behind for a while
export const CORN_LIFE = 35; // TWEAK ME: seconds a free Pepper Shaker lasts
const CORN_MAX = 12; // TWEAK ME: most free shakers at once (so the game does not slow down)
function cornShaker(e: Enemy) {
  if (shared.G.tw.filter((o) => o.temp! > 0).length >= CORN_MAX) return;
  shared.G.tw.push({ id: shared.G.nid++, type: "pepper", x: e.x, y: e.y, lvl: 0, cd: 0, ang: 0, flash: 0, spent: 0, owner: shared.G.turn || 0, temp: CORN_LIFE });
  shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 26, s: "🌶️", life: 0.8, max: 0.8 });
}
export function kill(e: Enemy) {
  if (e.dead) return;
  e.dead = true;
  if (e.sack) thiefPopped(e);
  if (shared.G.mb && shared.G.mb.boom && !shared.G.modBooming && (shared.G.modKills = (shared.G.modKills || 0) + 1) >= 15 / shared.G.mb.boom) {
    shared.G.modKills = 0;
    shared.G.modBooming = true;
    shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 170, c: "255,120,30", life: 0.5, max: 0.5 });
    shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 30, s: "💥 KABOOM!", life: 0.9, max: 0.9 });
    for (const o of shared.G.en) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 170) hit(o, Math.max(o.max * (ET[o.type].boss ? 0.05 : 0.3), 20 * shared.G.hpMul));
    shared.G.modBooming = false;
  }
  if (shared.G.cornKill) cornShaker(e);
  if (shared.G.shatterFreeze && e.stunT > 0 && (shared.G.sfDepth || 0) < 6) {
    // Permafrost: a frozen gummy shatters and freezes the gummies around it
    const sf = shared.G.shatterFreeze;
    shared.G.sfDepth = (shared.G.sfDepth || 0) + 1;
    shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 120, c: "190,230,255", life: 0.35, max: 0.35 });
    shared.G.en
      .filter((o) => !o.dead && o !== e)
      .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
      .slice(0, 4)
      .forEach((o) => {
        if (Math.hypot(o.x - e.x, o.y - e.y) > 180) return;
        if (!power(o, "noslow")) o.stunT = Math.max(o.stunT || 0, 1.5);
        hit(o, sf);
      });
    shared.G.sfDepth--;
  }
  if (shared.G.forkLoot && e.stunT > 0 && ET[e.type].bounty) {
    // Giant Pitchfork: a pinned gummy pays double coins
    const extra = Math.round(ET[e.type].bounty * moneyMult() * (MAPS[shared.mapKey].coins || 1));
    payAll(extra);
    shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 34, s: "🍴 +$" + extra, life: 0.8, max: 0.8 });
  }
  if (shared.G.zapChain) {
    // Thor's Oven: the gummy explodes into chain lightning
    const zd = shared.G.zapChain;
    shared.G.zapChain = 0;
    shared.G.en
      .filter((o) => !o.dead && o !== e)
      .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
      .slice(0, 3)
      .forEach((o) => {
        shared.G.fx.push({ k: "zap", c: "#fff23d", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
        o.shockT = 0.8;
        hit(o, zd);
      });
  }
  if (shared.G.backdraft && e.burnT > 0 && (shared.G.bdDepth || 0) < 8) {
    // Backdraft: a burning gummy explodes when it pops
    shared.G.bdDepth = (shared.G.bdDepth || 0) + 1;
    shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 90, c: "255,120,30", life: 0.3, max: 0.3 });
    for (const o of shared.G.en)
      if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 90 + ET[o.type].r) {
        ignite(o, e.burnD, 2);
        hit(o, shared.G.backdraft);
      }
    shared.G.bdDepth--;
  }
  if (shared.G.burstKill) {
    const bd = shared.G.burstKill;
    shared.G.burstKill = 0; // (one burst at a time, so it cannot go on forever)
    shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 110, c: "255,79,216", life: 0.3, max: 0.3 });
    for (const o of shared.G.en) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 110 + ET[o.type].r) hit(o, bd);
  }
  const loot = e.lootId && shared.G.tw.find((o) => o.id === e.lootId);
  if (loot) {
    loot.stolen = 0;
    shared.G.fx.push({ k: "txt", x: loot.x, y: loot.y - 30, s: "Got it back!", life: 1.4, max: 1.4 });
    snd(880, 0.2, "triangle", 0.06, 1.5);
  }
  for (const w of shared.G.tw) {
    if (w.type !== "megablender" || w.lvl < 2 || w.path === "chop") continue;
    if (Math.hypot(e.x - w.x, e.y - w.y) > st(w).range) continue;
    w.juice = Math.min(20, (w.juice || 0) + 1);
    shared.G.fx.push({ k: "zap", c: "#ff4fd8", x1: e.x, y1: e.y, x2: w.x, y2: w.y - 10, life: 0.25, max: 0.25 });
  }
  const T = ET[e.type];
  if (shared.modeKey !== "sandbox") {
    ST.kills++;
    questTick("kills");
    questTick("kill_" + e.type);
    if (T.boss) questTick("boss");
    if (T.bandit) questTick("bandit");
    if (T.boss) ST.bossKills++;
  }
  if (shared.G.fx.filter((f) => f.k === "splat").length < 60)
    shared.G.fx.push({
      k: "splat",
      x: e.x,
      y: e.y + T.r * 0.4,
      r: T.r * 0.9,
      c: T.col,
      dots: [0, 1, 2, 3, 4].map(() => [(Math.random() - 0.5) * T.r * 3.4, (Math.random() - 0.5) * T.r * 1.8, 1.5 + Math.random() * T.r * 0.22]),
      life: 3.5,
      max: 3.5,
    });
  shared.G.fx.push({ k: "flash", x: e.x, y: e.y, r: T.r * 2.2, c: T.col, life: 0.22, max: 0.22 });
  for (let i = 0; i < 4; i++) {
    const a = Math.random() * 6.28,
      v = 60 + Math.random() * 90;
    shared.G.fx.push({ k: "drop", star: true, x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: "#fff6c2", r: 3.5, life: 0.35, max: 0.35 });
  }
  payAll(T.bounty * moneyMult() * (MAPS[shared.mapKey].coins || 1) * (T.boss && perk("bounty") ? 3 : 1));
  if (perk("lottery") && e.type !== "dummy" && Math.random() < 1 / 200) {
    const n = Math.round((500 + 20 * shared.G.wave) * moneyMult());
    payAll(n);
    shared.G.fx.push({ k: "big", s: "🎟️ JACKPOT! +$" + n, life: 1.5, max: 1.5 });
  }
  if (shared.G.mb && shared.G.mb.drop && e.type !== "dummy" && Math.random() < shared.G.mb.drop) {
    const n = Math.round((100 + 10 * shared.G.wave) * moneyMult());
    payAll(n);
    shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 30, s: "🍀 +$" + n, life: 1.1, max: 1.1 });
  }
  for (let i = 0; i < 10; i++) {
    const a = Math.random() * 6.28,
      v = 40 + Math.random() * 120;
    shared.G.fx.push({
      k: "drop",
      x: e.x,
      y: e.y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      c: T.col,
      r: 2 + Math.random() * T.r * 0.25,
      life: 0.5,
      max: 0.5,
    });
  }
  shared.G.fx.push({
    k: "txt",
    x: e.x,
    y: e.y - 12,
    s: "+" + T.bounty,
    life: 0.7,
    max: 0.7,
  });
  if (T.split && !e.fried)
    for (let i = 0; i < (e.type === "boss" && shared.G.wave <= 10 ? FIRST_BOSS_BABIES : T.n)!; i++)
      shared.G.add.push(mk(T.split, Math.max(0, e.d - i * 14)));
  if (e.type === "omega") {
    for (let i = 0; i < 4; i++) shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 200 + i * 120, c: "255,215,64", life: 1 + i * 0.3, max: 1 + i * 0.3 });
    shared.G.shake = 1.2;
  }
  if (e.type === "boss" || T.boss || T.insane || e.type === "king") {
    shared.G.shake = 0.6;
    snd(90, 0.6, "sawtooth", 0.12, 0.3);
  } else popSnd();
}
// Plasma Accelerator: a solid beam, then a plasma explosion, then reload.
export function plasmaBeam(t: Tower, s: Stats, dt: number) {
  if (t.reload > 0) {
    t.reload -= dt;
    return;
  }
  const e = firstIn(t.x, t.y, s.range);
  // the ray of doom switches off when nothing is in range
  if (s.endless && !e) {
    t.beam = 0;
    return;
  }
  if (!(t.beam > 0)) {
    if (!e) return;
    t.beam = s.beamTime;
    t.tick = 0;
    snd(200, 0.4, "sawtooth", 0.06, 4);
  }
  t.beam -= dt;
  if (e) {
    t.ang = Math.atan2(e.y - t.y, e.x - t.x);
    t.bx = e.x;
    t.by = e.y;
  }
  const dx = Math.cos(t.ang),
    dy = Math.sin(t.ang);
  t.tick -= dt;
  if (t.tick <= 0) {
    t.tick += 0.1;
    for (const o of shared.G.en) {
      const along = (o.x - t.x) * dx + (o.y - t.y) * dy,
        side = Math.abs((o.y - t.y) * dx - (o.x - t.x) * dy);
      if (along > 0 && along < s.range && side < ET[o.type].r + 8)
        {
          if (s.hot) ignite(o, s.burn);
          if (s.toxic) {
            poison(o, s.toxic, s.weak);
            waste(o.x, o.y, s.toxic, s.weak);
          }
          hit(o, s.beam * 0.1);
        }
    }
    snd(1200, 0.05, "sawtooth", 0.015, 0.8);
  }
  shared.G.fx.push({
    k: "beam",
    toxic: !!s.toxic,
    x1: t.x + dx * 18,
    y1: t.y + dy * 18,
    x2: t.x + dx * s.range,
    y2: t.y + dy * s.range,
    life: 0.05,
    max: 0.05,
  });
  if (t.beam <= 0) {
    t.reload = s.reload;
    for (const o of shared.G.en)
      if (Math.hypot(o.x - t.bx, o.y - t.by) <= 90 + ET[o.type].r)
        hit(o, s.blast);
    for (const r of [50, 90])
      shared.G.fx.push({ k: "ring", x: t.bx, y: t.by, r, c: "213,140,255", life: 0.5, max: 0.5 });
    for (let i = 0; i < 24; i++) {
      const a = Math.random() * 6.28,
        v = 80 + Math.random() * 160;
      shared.G.fx.push({ k: "drop", x: t.bx, y: t.by, vx: Math.cos(a) * v, vy: Math.sin(a) * v, c: i % 2 ? "#d58cff" : "#7df9ff", r: 4, life: 0.5, max: 0.5 });
    }
    shared.G.shake = 0.3;
    snd(90, 0.4, "square", 0.08, 0.4);
  }
}
