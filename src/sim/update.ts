import type { Thing } from "../types";
import {
  ET,
  FIRST_BOSS_LEAK,
  H,
  MAPS,
  MAX_COOKIES,
  MODES,
  TT,
  W,
  addIce,
  addPuddle,
  addSnow,
  addTrap,
  addVent,
  after,
  antarctica,
  antarcticaTick,
  applyCombos,
  autosave,
  baseOf,
  bassDrop,
  bombBlast,
  buzz,
  checkUnlocks,
  chill,
  clearSave,
  cubeLand,
  discoBall,
  endWave,
  farm,
  farmTick,
  fieryForge,
  firstIn,
  godThunder,
  gummySpeed,
  hailstorm,
  hit,
  hose,
  iceBlock,
  ignite,
  immobTick,
  kill,
  laserPath,
  laserPointer,
  launchHole,
  launchOrb,
  mk,
  moneyMult,
  nuke,
  odyTick,
  onLines,
  orbTick,
  perk,
  plantCoil,
  plasmaBeam,
  poison,
  posAt,
  power,
  puddle,
  puddleTick,
  rayCrash,
  reactions,
  roar,
  saveStats,
  shared,
  show,
  sickTick,
  skillTick,
  snd,
  st,
  startWave,
  stealGadget,
  subsOf,
  t5Tick,
  thiefTick,
  toastLand,
  waste,
  wet,
  wizard,
  volcano,
  robot,
  snowGlobe,
} from "../game";

// Sandbox never runs out. One Cookie can never get a second cookie.
// coins for everybody (co-op players both get paid when a gummy pops)
export const payAll = (n: number) => {
  if (shared.G.pc) {
    shared.G.pc[0] += n;
    shared.G.pc[1] += n;
  } else shared.G.coins += n;
};
export const PLAYER = [
  { name: "Player 1", c: "#3b82f6", e: "🟦" },
  { name: "Player 2", c: "#ef4444", e: "🟥" },
];
export function modeRules() {
  if (shared.modeKey === "sandbox") {
    if (shared.G.pc) shared.G.pc = [MODES.sandbox.coins, MODES.sandbox.coins];
    else shared.G.coins = MODES.sandbox.coins;
    shared.G.lives = MODES.sandbox.cookies;
  }
  if (shared.modeKey === "one") shared.G.lives = Math.min(1, shared.G.lives);
}
export function update(dt: number) {
  modeRules();
  shared.G.t += dt;
  skillTick(dt);
  if (shared.G.sched && shared.G.sched.length) {
    const due = shared.G.sched.filter((j: Thing) => shared.G.t >= j.at);
    shared.G.sched = shared.G.sched.filter((j: Thing) => shared.G.t < j.at);
    for (const j of due) j.fn();
  }
  // free Pepper Shakers run out of time
  if (shared.G.tw.some((t) => t.temp! > 0)) {
    for (const t of shared.G.tw) if (t.temp! > 0) t.temp! -= dt;
    if (shared.G.tw.some((t) => t.temp !== undefined && t.temp <= 0)) {
      if (shared.G.sel && shared.G.sel.temp !== undefined && shared.G.sel.temp <= 0) shared.G.sel = null;
      shared.G.tw = shared.G.tw.filter((t) => !(t.temp !== undefined && t.temp <= 0));
    }
  }
  if (shared.G.shake > 0) shared.G.shake -= dt;
  if (!shared.G.running && shared.G.autoT > 0) {
    shared.G.autoT -= dt;
    if (shared.G.autoT <= 0) startWave();
  }
  if (shared.G.running) {
    shared.G.spawnT += dt;
    if (shared.G.milk > 0) shared.G.milk -= dt;
    while (shared.G.queue.length && shared.G.queue[0].at <= shared.G.spawnT) {
      const type = shared.G.queue.shift().type;
      shared.G.en.push(mk(type, 0));
      if (ET[type].bandit) stealGadget(shared.G.en[shared.G.en.length - 1]);
      if (ET[type].boss) {
        shared.G.fx.push({ k: "big", s: ET[type].boss + "!", life: 1.8, max: 1.8 });
        roar(type === "omega" ? 2 : 1);
      }
    }
  }
  // Ice Age slows every gummy on the whole map.
  const iceAge = Math.max(0, ...shared.G.tw.map((t) => st(t).iceAge || 0));
  // Magnetized gummies drift towards the middle of all the magnetized gummies
  let magSum = 0,
    magN = 0;
  for (const e of shared.G.en)
    if (!e.dead && e.magT > 0) {
      magSum += e.d;
      magN++;
    }
  shared.G.magMean = magN > 1 ? magSum / magN : undefined;
  for (const e of shared.G.en) {
    if (e.dead) continue;
    const T = ET[e.type];
    // Sour gummies grow their health back, unless they are on fire.
    if (T.regen && !e.fried && !(e.burnT > 0) && e.hp < e.max)
      e.hp = Math.min(e.max, e.hp + T.regen * shared.G.hpMul * dt);
    if (e.shieldT > 0) e.shieldT -= dt;
    if (e.burnT > 0) {
      e.burnT -= dt;
      if (!(e.shieldT > 0)) e.hp -= e.burnD * dt;
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
      if (shared.G.spread) {
        // Chili Oil: fire spreads to gummies right next to a burning one
        e.spreadCd = (e.spreadCd || 0) - dt;
        if (e.spreadCd <= 0) {
          e.spreadCd = 0.6;
          for (const o of shared.G.en) if (!o.dead && o !== e && !(o.burnT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= shared.G.spread + ET[o.type].r) ignite(o, e.burnD * 0.8, 2.5);
        }
      }
    }
    let f = 1;
    if (e.slowT > 0) {
      e.slowT -= dt;
      f = e.slowF;
    }
    if (e.stunCd > 0) e.stunCd -= dt;
    if (e.wetT > 0) e.wetT -= dt;
    if (e.shockT > 0) e.shockT -= dt;
    if (e.windT > 0) e.windT -= dt;
    if (e.freezeCd > 0) e.freezeCd -= dt;
    if (e.stkT > 0) e.stkT -= dt;
    if (shared.G.shatterPt && e.stunT > 0 && e.hp < e.max * shared.G.shatterPt && !ET[e.type].boss) {
      // Shatter Point: a frozen gummy that is nearly dead shatters
      shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "💎 SHATTER!", life: 0.7, max: 0.7 });
      kill(e);
      continue;
    }
    if (shared.G.thawBurst && e.wasFrozen && !(e.stunT > 0)) {
      // Thaw Burst: a gummy that thaws out bursts in sleet
      e.wasFrozen = false;
      shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 100, c: "190,230,255", life: 0.35, max: 0.35 });
      for (const o of shared.G.en)
        if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 100 + ET[o.type].r) {
          wet(o, 0.6);
          hit(o, shared.G.thawBurst);
        }
    }
    if (shared.G.wetSpread && e.wetT > 0) {
      // Drench: soaked gummies soak the gummies next to them
      e.wsCd = (e.wsCd || 0) - dt;
      if (e.wsCd <= 0) {
        e.wsCd = 0.5;
        for (const o of shared.G.en) if (!o.dead && o !== e && !(o.wetT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= shared.G.wetSpread + ET[o.type].r) wet(o, e.slowF || 0.7);
      }
    }
    if (shared.G.coldSpread && e.slowT > 0) {
      // Cold Spread: slowed gummies slow the gummies next to them
      e.csCd = (e.csCd || 0) - dt;
      if (e.csCd <= 0) {
        e.csCd = 0.5;
        for (const o of shared.G.en) if (!o.dead && o !== e && !(o.slowT > 0) && Math.hypot(o.x - e.x, o.y - e.y) <= shared.G.coldSpread + ET[o.type].r) chill(o, Math.min(0.8, e.slowF || 0.7));
      }
    }
    if (shared.G.chainFreeze && e.stunT > 0 && !(e.cfCd > 0)) {
      // Chain Freeze: the cold jumps to the closest gummy
      e.cfCd = 5;
      let best = null,
        bd = 130;
      for (const o of shared.G.en) {
        const d = Math.hypot(o.x - e.x, o.y - e.y);
        if (!o.dead && o !== e && !(o.stunT > 0) && !power(o, "noslow") && d < bd) {
          bd = d;
          best = o;
        }
      }
      if (best) {
        best.stunT = Math.max(best.stunT || 0, 1);
        shared.G.fx.push({ k: "zap", c: "#bfe9ff", x1: e.x, y1: e.y, x2: best.x, y2: best.y, life: 0.3, max: 0.3 });
      }
    } else if (e.cfCd > 0) e.cfCd -= dt;
    if (e.magT > 0) {
      e.magT -= dt;
      if (shared.G.magMean !== undefined && !power(e, "noslow")) {
        e.d += (shared.G.magMean - e.d) * Math.min(1, 0.8 * dt);
        [e.x, e.y] = posAt(e.d);
      }
    }
    if (shared.G.rewind) {
      // Time Rewind: remember where every gummy was
      e.histT = (e.histT || 0) - dt;
      if (e.histT <= 0) {
        e.histT = 0.25;
        (e.hist = e.hist || []).push(e.d);
        if (e.hist.length > 12) e.hist.shift();
      }
    }
    if (e.zapT > 0 && !(e.shieldT > 0)) {
      e.zapT -= dt;
      e.hp -= e.zapD * dt; // Electrocute
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
    }
    if (shared.G.boil && e.wetT > 0 && !(e.shieldT > 0)) {
      e.hp -= shared.G.boil * dt; // Boiling Point: soaked gummies boil
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
    }
    if (e.stunT > 0) {
      e.stunT -= dt;
      f = 0;
      if (shared.G.thawBurst) e.wasFrozen = true;
      if (e.stunT <= 0 && e.thaw) {
        // Thermal Shock: thawing out hurts
        shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "💥 THAW!", life: 0.7, max: 0.7 });
        const th = e.thaw;
        e.thaw = 0;
        hit(e, th);
      }
    }
    if (e.flash > 0) e.flash -= dt;
    if (e.meltT > 0) e.meltT -= dt;
    if (e.goldT > 0) e.goldT -= dt;
    sickTick(e, dt);
    if (T.thief) thiefTick(e, dt);
    if (e.hp <= 0 && e.sickT > 0) {
      kill(e);
      continue;
    }
    reactions(e);
    if (e.toxT > 0) {
      e.toxT -= dt;
      if (!(e.shieldT > 0)) e.hp -= e.toxD * dt;
      if (e.hp <= 0) {
        kill(e);
        continue;
      }
    }
    if (e.type === "omega" && !e.rage && e.hp < e.max * 0.5) {
      e.rage = true; // phase 2: faster, angrier, calls more friends
      e.shieldT = 3;
      shared.G.fx.push({ k: "big", s: "OMEGA IS ENRAGED!", life: 2, max: 2 });
      for (let i = 0; i < 3; i++) shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 160 + i * 90, c: "255,43,43", life: 0.7 + i * 0.2, max: 0.7 + i * 0.2 });
      shared.G.shake = 1;
      roar(2);
    }
    // boss special powers. Frozen or deep fried bosses can't use them.
    if (T.every && !e.fried && f > 0) {
      e.abT = (e.abT || 0) + dt;
      if (e.abT >= T.every / (e.rage ? 2 : 1)) {
        e.abT = 0;
        if (e.type === "queen") {
          shared.G.add.push(
            mk("red", Math.max(0, e.d - 20)),
            mk("red", Math.max(0, e.d - 36)),
          );
          shared.G.fx.push({
            k: "flash",
            x: e.x,
            y: e.y,
            r: 55,
            c: T.col,
            life: 0.3,
            max: 0.3,
          });
        }
        if (e.type === "omega") {
          shared.G.add.push(mk("phantom", Math.max(0, e.d - 20)), mk("glitch", Math.max(0, e.d - 45)));
  if (e.rage) shared.G.add.push(mk("phantom", Math.max(0, e.d - 70)), mk("glitch", Math.max(0, e.d - 90)));
          shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 140, c: "180,107,255", life: 0.6, max: 0.6 });
        }
        if (T.jump && e.d + T.jump < shared.PLEN - 60) {
          shared.G.fx.push({
            k: "flash",
            x: e.x,
            y: e.y,
            r: 60,
            c: "#c9a8ff",
            life: 0.35,
            max: 0.35,
          });
          e.d += T.jump;
          snd(500, 0.2, "sine", 0.06, 3);
        }
        if (T.shield) {
          e.shieldT = T.shield;
          snd(260, 0.25, "sine", 0.06, 2);
        }
      }
    }
    e.d += T.spd * gummySpeed() * f * (e.dizzyT > 0 ? -0.6 : 1) * (T.boss && perk("fright") ? 0.75 : 1) * (1 - iceAge) * (e.rage ? 1.5 : 1) * dt;
    if (e.dizzyT > 0 && e.d < 0) e.d = 0;
    const [x, y] = posAt(e.d);
    if (Math.abs(x - e.x) > 0.01) e.dx = Math.sign(x - e.x);
    e.x = x;
    e.y = y;
    if (e.d >= shared.PLEN) {
      e.dead = true;
      if (e.sack) shared.G.fx.push({ k: "txt", x: e.x - 60, y: e.y - 30, s: "😭 They got away with $" + e.sack, life: 1.8, max: 1.8 });
      let lostNow = Math.round((e.type === "boss" && shared.G.wave <= 10 ? FIRST_BOSS_LEAK : T.leak) * (shared.G.mb ? shared.G.mb.leak || 1 : 1));
      if (perk("ironjar")) lostNow = Math.max(1, Math.round(lostNow * 0.6));
      if (perk("lid") && (shared.G.freeLeaks || 0) > 0 && lostNow > 0) {
        shared.G.freeLeaks--;
        lostNow = 0;
        shared.G.fx.push({ k: "txt", x: e.x - 40, y: e.y - 30, s: "🫙 Jar Lid saved you!", life: 1.2, max: 1.2 });
      }
      shared.G.lives -= lostNow;
      shared.G.lost = (shared.G.lost || 0) + lostNow;
      shared.G.shake = 0.25;
      buzz(40);
      snd(140, 0.25, "sawtooth", 0.08, 0.5);
      if (shared.G.lives <= 0 && !shared.G.over && perk("second") && !shared.G.usedSecond) {
        shared.G.usedSecond = true;
        shared.G.lives = shared.modeKey === "one" ? 1 : 25;
        shared.G.fx.push({ k: "big", s: "😇 SECOND CHANCE!", life: 2.5, max: 2.5 });
      }
      if (shared.G.lives <= 0 && !shared.G.over) {
        clearSave();
        saveStats();
        checkUnlocks();
        shared.G.over = true;
        shared.G.running = false;
        show(
          "The jar is empty",
          (shared.G.pot ? "💥 Your $" + shared.G.pot + " pot is GONE. " : "") + "The gummies got every last cookie. You held out to wave " +
            shared.G.wave +
            ". Best so far: wave " +
            shared.best +
            ".",
          "Try again",
        );
      }
    }
  }
  for (const w of shared.G.waste) {
    w.life -= dt;
    for (const e of shared.G.en)
      if (!e.dead && Math.hypot(e.x - w.x, e.y - w.y) <= w.r + ET[e.type].r)
        poison(e, w.dps, w.weak, 1);
  }
  shared.G.waste = shared.G.waste.filter((w) => w.life > 0);
  farmTick(dt);
  puddleTick(dt);
  orbTick(dt);
  antarcticaTick(dt);
  for (const l of shared.G.lava) {
    l.life -= dt;
    for (const e of shared.G.en)
      if (!e.dead && Math.hypot(e.x - l.x, e.y - l.y) <= l.r + ET[e.type].r)
        ignite(e, l.dps, 0.3);
  }
  shared.G.lava = shared.G.lava.filter((l) => l.life > 0);
  const stats = shared.G.tw.map((o) => [o, st(o)]),
    forges = stats.filter(([, s]) => s.forge),
    haste = (1 + Math.max(0, ...stats.map(([, s]) => s.haste || 0))) * (shared.G.mb ? shared.G.mb.speed : 1);
  shared.G.amp = Math.max(0, ...stats.map(([, s]) => s.amp || 0));
  shared.G.spread = Math.max(0, ...stats.map(([, s]) => s.spread || 0));
  shared.G.wetAmp = Math.max(0, ...stats.map(([, s]) => s.wetAmp || 0));
  shared.G.boil = Math.max(0, ...stats.map(([, s]) => s.boil || 0));
  shared.G.coldSpread = Math.max(0, ...stats.map(([, s]) => s.coldSpread || 0));
  shared.G.wetSpread = Math.max(0, ...stats.map(([, s]) => s.wetSpread || 0));
  shared.G.freezeTime = Math.max(0, ...stats.map(([, s]) => s.freezeTime || 0));
  shared.G.noFreezeCd = stats.some(([, s]) => s.noFreezeCd);
  shared.G.thawBurst = Math.max(0, ...stats.map(([, s]) => s.thawBurst || 0));
  shared.G.conduct = Math.max(0, ...stats.map(([, s]) => s.conduct || 0));
  shared.G.forkLoot = stats.some(([, s]) => s.forkLoot);
  shared.G.iceLink = Math.max(0, ...stats.map(([, s]) => s.iceLink || 0));
  shared.G.rewind = Math.max(0, ...stats.map(([, s]) => s.rewind || 0));
  shared.G.shatterFreeze = Math.max(0, ...stats.map(([, s]) => s.shatterFreeze || 0));
  shared.G.shatterPt = Math.max(0, ...stats.map(([, s]) => s.shatterPt || 0));
  shared.G.chainFreeze = stats.some(([, s]) => s.chainFreeze);
  shared.G.backdraft = Math.max(0, ...stats.map(([, s]) => s.backdraft || 0));
  for (const o of shared.G.tw) if (o.parts) odyTick(o, dt);
  for (const t of shared.G.tw.flatMap((o) => (o.parts ? subsOf(o) : [o]))) {
    if (shared.G.pc) shared.G.turn = t.owner || 0; // coins a gadget earns go to ITS owner
    if (t.hush || t.stolen) continue;
    const s = st(t);
    applyCombos(t, s);
    shared.AIM = t.target || "first";
    // a Fiery Forge gives nearby gadgets burning attacks
    if (!s.forge)
      for (const [o, f] of forges)
        if (Math.hypot(o.x - t.x, o.y - t.y) <= f.range) {
          s.burn = Math.max(s.burn || 0, f.burn);
          s.hot = true;
        }
    // witch smoothies buff the gadgets around the Blend-o-Tron
    for (const w of shared.G.tw)
      if (w.juice > 0 && w.type === "megablender" && w.path !== "chop" && Math.hypot(w.x - t.x, w.y - t.y) <= 200) {
        if (s.dmg) s.dmg *= 1 + 0.05 * w.juice;
        if (s.rate) s.rate /= 1 + 0.02 * w.juice;
        break;
      }
    if (t.juice > 0) t.juice = Math.max(0, t.juice - 0.4 * dt);
    t.cd -= dt * haste;
    if (t.flash > 0) t.flash -= dt;
    if (s.t5) t5Tick(t, s, dt);
    // Bakeries only bake while a wave is running.
    if ((s.income || s.cookies) && shared.G.running) {
      t.icd = (t.icd || s.every || 3) - dt;
      if (t.icd <= 0) {
        t.icd = s.every || 3;
        shared.G.coins += (s.income || 0) * moneyMult();
        shared.G.lives += s.cookies || 0;
        shared.G.fx.push({
          k: "txt",
          x: t.x,
          y: t.y - 30,
          s: s.cookies ? "+" + s.cookies + " cookie" : "+" + s.income,
          life: 0.9,
          max: 0.9,
        });
      }
    }
    if (s.forge) {
      fieryForge(t, s, dt);
      continue;
    }
    if (s.hailEvery) hailstorm(t, s, dt);
    if (s.nukeEvery) nuke(t, s, dt);
    if (t.type === "antarctica") antarctica(t, s, dt);
    if (t.type === "pepperwizard") {
      wizard(t, s, dt);
      continue;
    }
    if (t.type === "breadvolcano") {
      volcano(t, s, dt);
      continue;
    }
    if (t.type === "megarobot") {
      robot(t, s, dt);
      continue;
    }
    if (t.type === "snowglobe") {
      snowGlobe(t, s, dt);
      continue;
    }
    if (t.type === "godthunder") {
      godThunder(t, s, dt);
      continue;
    }
    if (t.type === "immobilizer") {
      immobTick(t, s, dt);
      continue;
    }
    if (t.type === "sink") {
      hose(t, s, dt);
      continue;
    }
    if (t.type === "wheatfarm") {
      farm(t, s, dt);
      continue;
    }
    if (s.beam) {
      plasmaBeam(t, s, dt);
      continue;
    }
    if (s.sideRate) {
      t.scd = (t.scd || 0) - dt;
      const e = t.scd <= 0 && firstIn(t.x, t.y, s.range);
      if (e) {
        t.scd = s.sideRate;
        for (const dx of [-34, 34])
          shared.G.pr.push({
            k: "pel",
            kind: "pepper",
            x: t.x + dx,
            y: t.y,
            tg: e,
            ang: Math.atan2(e.y - t.y, e.x - t.x - dx),
            pierce: 2,
            burn: s.hot || s.sideFire ? s.burn : 0,
            tint: s.sideFire ? "#ff6a1f" : undefined,
            dmg: s.sideDmg,
            hits: new Set(),
            life: 1,
          });
      }
    }
    // Piggy Bank Heist: rob every gummy on the map
    if (s.heist && shared.G.running && shared.G.en.length) {
      t.hecd = (t.hecd === undefined ? s.heist * 0.5 : t.hecd) - dt;
      if (t.hecd <= 0) {
        t.hecd = s.heist;
        shared.G.fx.push({ k: "big", s: "🐷 HEIST!", life: 1, max: 1 });
        let robbedN = 0,
          total = 0;
        for (const e of shared.G.en) {
          if (e.dead || e.robbed) continue;
          e.robbed = true;
          robbedN++;
          const loot = Math.round(s.steal * moneyMult() * (MAPS[shared.mapKey].coins || 1));
          shared.G.coins += loot;
          total += loot;
          if (s.cookieEvery && (t.robbed = (t.robbed || 0) + 1) >= s.cookieEvery) {
            t.robbed = 0;
            shared.G.lives++;
          }
        }
        if (robbedN) shared.G.fx.push({ k: "txt", x: t.x, y: t.y - 40, s: "+$" + total, life: 1.2, max: 1.2 });
      }
    }
    // Magnetic Drag: the magnet keeps dragging every gummy in reach backwards
    if (s.drag && shared.G.running)
      for (const e of shared.G.en)
        if (!e.dead && !power(e, "noslow") && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r) {
          e.d = Math.max(0, e.d - s.drag * dt * (ET[e.type].boss ? 0.4 : 1));
          [e.x, e.y] = posAt(e.d);
        }
    // Time Rewind: every gummy on the map jumps back to where it was a few seconds ago
    if (s.rewind && shared.G.running && shared.G.en.length) {
      t.rwcd = (t.rwcd === undefined ? s.rewind * 0.5 : t.rwcd) - dt;
      if (t.rwcd <= 0) {
        t.rwcd = s.rewind;
        shared.G.fx.push({ k: "big", s: "⏪ TIME REWIND!", life: 1, max: 1 });
        shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "255,47,94", life: 0.7, max: 0.7 });
        for (const e of shared.G.en) {
          if (e.dead || !e.hist || !e.hist.length) continue;
          const back = e.d - e.hist[0];
          if (back > 0) {
            e.d -= back * (ET[e.type].boss ? 0.4 : 1);
            [e.x, e.y] = posAt(e.d);
          }
          e.hist = [];
        }
      }
    }
    // Supermassive: a black hole on the front gummy
    if (s.blackHole && shared.G.running && shared.G.en.length) {
      t.bhcd = (t.bhcd === undefined ? s.blackHole.every * 0.5 : t.bhcd) - dt;
      if (t.bhcd <= 0) {
        t.bhcd = s.blackHole.every;
        shared.G.fx.push({ k: "big", s: "🕳️ BLACK HOLE!", life: 1, max: 1 });
        launchHole(s.blackHole);
      }
    }
    // Plasma Orbs and the giant Star Furnace star
    if (s.orbs && shared.G.running && shared.G.en.length) {
      t.orbT = t.orbT || [];
      s.orbs.forEach((spec: any, i: number) => {
        t.orbT[i] = (t.orbT[i] === undefined ? spec.every * 0.3 : t.orbT[i]) - dt;
        if (t.orbT[i] <= 0) {
          t.orbT[i] = spec.every;
          for (let n = 0; n < spec.count; n++) after(n * 0.6, () => launchOrb(t, spec));
          if (spec.r >= 100) shared.G.fx.push({ k: "big", s: "⭐ STAR!", life: 1, max: 1 });
        }
      });
    }
    // Sleet Storm: sleet on gummies anywhere on the map
    if (s.storm2 && shared.G.running && shared.G.en.length) {
      t.s2cd = (t.s2cd === undefined ? s.storm2 * 0.5 : t.s2cd) - dt;
      if (t.s2cd <= 0) {
        t.s2cd = s.storm2;
        shared.G.fx.push({ k: "big", s: "🌨️ SLEET STORM!", life: 1, max: 1 });
        const alive = shared.G.en.filter((o) => !o.dead);
        for (let i = alive.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [alive[i], alive[j]] = [alive[j], alive[i]];
        }
        for (const o of alive.slice(0, 12)) {
          shared.G.fx.push({ k: "ray", x1: o.x, y1: o.y - 200, x2: o.x, y2: o.y, width: 5, color: "#dff3ff", life: 0.3, max: 0.3 });
          wet(o, s.slow);
          if (!power(o, "noslow")) o.stunT = Math.max(o.stunT || 0, 1);
          hit(o, s.dmg * 2);
        }
        snd(220, 0.4, "sine", 0.08, 0.3);
      }
    }
    // Tsunami Cannon: a giant wave sweeps the whole track
    if (s.tsunami && shared.G.running && shared.G.en.length) {
      t.tscd = (t.tscd === undefined ? s.tsunami * 0.5 : t.tscd) - dt;
      if (t.tscd <= 0) {
        t.tscd = s.tsunami;
        shared.G.fx.push({ k: "big", s: "🌊 TSUNAMI!", life: 1.1, max: 1.1 });
        shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "53,184,255", life: 0.8, max: 0.8 });
        shared.G.shake = Math.max(shared.G.shake, 0.4);
        snd(90, 0.7, "sine", 0.12, 0.3);
        for (const o of shared.G.en.slice()) {
          if (o.dead) continue;
          wet(o, s.slow);
          hit(o, s.dmg * 4);
          if (!o.dead && !power(o, "noslow")) {
            o.d = Math.max(0, o.d - 250 * (ET[o.type].boss ? 0.4 : 1));
            [o.x, o.y] = posAt(o.d);
          }
        }
      }
    }
    // Frostbite Ray: the gummy the beam is on stays frozen solid
    if (s.lockFreeze && t.lock) {
      const locked = shared.G.en.find((o) => o.id === t.lock && !o.dead);
      if (locked && Math.hypot(locked.x - t.x, locked.y - t.y) <= s.range + ET[locked.type].r) {
        if (power(locked, "noslow")) {
          locked.slowT = 0.4;
          locked.slowF = 0.15;
        } else locked.stunT = Math.max(locked.stunT || 0, 0.3);
      }
    }
    // Supernova: a huge flash that hits every gummy on the map and blows them backwards
    if (s.nova && shared.G.running && shared.G.en.length) {
      t.nvcd = (t.nvcd === undefined ? s.nova * 0.5 : t.nvcd) - dt;
      if (t.nvcd <= 0) {
        t.nvcd = s.nova;
        shared.G.fx.push({ k: "big", s: "✨ SUPERNOVA!", life: 1.1, max: 1.1 });
        shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "255,230,255", life: 0.8, max: 0.8 });
        shared.G.shake = Math.max(shared.G.shake, 0.4);
        snd(100, 0.6, "sawtooth", 0.1, 0.3);
        for (const o of shared.G.en.slice()) {
          if (o.dead) continue;
          o.shockT = 0.8;
          hit(o, s.dmg * 8);
          if (!o.dead && !power(o, "noslow")) {
            o.d = Math.max(0, o.d - 150 * (ET[o.type].boss ? 0.4 : 1));
            [o.x, o.y] = posAt(o.d);
          }
        }
      }
    }
    // Sun Ray: a giant beam through the toughest gummy on the map
    if (s.sunRay && shared.G.running && shared.G.en.length) {
      t.sucd = (t.sucd === undefined ? s.sunRay * 0.5 : t.sucd) - dt;
      if (t.sucd <= 0) {
        t.sucd = s.sunRay;
        const tough = shared.G.en.filter((o) => !o.dead).sort((a, b) => b.hp - a.hp)[0];
        if (tough) {
          const lines = laserPath(t.x, t.y, Math.atan2(tough.y - t.y, tough.x - t.x), 0, 3200);
          for (const [x1, y1, x2, y2] of lines) shared.G.fx.push({ k: "ray", x1, y1, x2, y2, width: 20, color: "#ffe14d", life: 0.5, max: 0.5 });
          shared.G.fx.push({ k: "big", s: "☀️ SUN RAY!", life: 1, max: 1 });
          for (const e of onLines(lines, 99, 16)) {
            ignite(e, s.dmg, 3);
            hit(e, s.dmg * 12);
          }
          shared.G.shake = Math.max(shared.G.shake, 0.3);
          snd(120, 0.5, "sawtooth", 0.09, 0.4);
        }
      }
    }
    // Steam Explosion: a giant blast that soaks and scalds every gummy on the map
    if (s.steamBlast && shared.G.running && shared.G.en.length) {
      t.sbcd = (t.sbcd === undefined ? s.steamBlast * 0.5 : t.sbcd) - dt;
      if (t.sbcd <= 0) {
        t.sbcd = s.steamBlast;
        shared.G.fx.push({ k: "big", s: "💥 STEAM EXPLOSION!", life: 1.1, max: 1.1 });
        shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 700, c: "232,248,255", life: 0.7, max: 0.7 });
        shared.G.shake = Math.max(shared.G.shake, 0.4);
        for (const o of shared.G.en.slice()) {
          if (o.dead) continue;
          wet(o, s.slow);
          hit(o, s.dmg * 6);
        }
      }
    }
    // Sauna Storm: hot rain on gummies anywhere on the map
    if (s.storm && shared.G.running && shared.G.en.length) {
      t.stcd = (t.stcd === undefined ? s.storm * 0.5 : t.stcd) - dt;
      if (t.stcd <= 0) {
        t.stcd = s.storm;
        shared.G.fx.push({ k: "big", s: "⛈️ SAUNA STORM!", life: 1, max: 1 });
        const alive = shared.G.en.filter((o) => !o.dead);
        for (let i = alive.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [alive[i], alive[j]] = [alive[j], alive[i]];
        }
        for (const o of alive.slice(0, 12)) {
          shared.G.fx.push({ k: "ray", x1: o.x, y1: o.y - 200, x2: o.x, y2: o.y, width: 5, color: "#bfe3ff", life: 0.3, max: 0.3 });
          wet(o, s.slow);
          if (o.burnT > 0) {
            o.burnT = 0;
            hit(o, s.dmg * s.steam);
            shared.G.fx.push({ k: "txt", x: o.x, y: o.y - 22, s: "💨 STEAM!", life: 0.8, max: 0.8 });
          }
          hit(o, s.dmg * 2);
        }
        snd(180, 0.4, "sine", 0.08, 0.3);
      }
    }
    // Disco Inferno: a disco party on the track in front of the gummies closest to the jar
    if (s.party && shared.G.running && shared.G.en.length) {
      t.pacd = (t.pacd === undefined ? s.party * 0.5 : t.pacd) - dt;
      if (t.pacd <= 0) {
        t.pacd = s.party;
        const front = shared.G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d)[0];
        if (front) {
          shared.G.fx.push({ k: "big", s: "🪩 DISCO PARTY!", life: 1, max: 1 });
          for (let i = 0; i < 6; i++) {
            const [bx, by] = posAt(Math.max(0, front.d + 30 - i * 75));
            after(i * 0.1, () => discoBall(bx, by, s, 4, 0.3));
          }
        }
      }
    }
    // Dragon Breath: a cone of fire at the closest gummy
    if (s.breath && shared.G.running) {
      t.bcd2 = (t.bcd2 || 0) - dt;
      const target = t.bcd2 <= 0 && firstIn(t.x, t.y, s.range);
      if (target) {
        t.bcd2 = s.breath;
        const ang = Math.atan2(target.y - t.y, target.x - t.x);
        for (const da of [-0.4, -0.2, 0, 0.2, 0.4]) {
          const lines = laserPath(t.x, t.y, ang + da, 0, s.range * 1.1);
          for (const [x1, y1, x2, y2] of lines) shared.G.fx.push({ k: "ray", x1, y1, x2, y2, width: 12, color: "#ff7a1f", life: 0.25, max: 0.25 });
        }
        for (const e of shared.G.en) {
          if (e.dead || Math.hypot(e.x - t.x, e.y - t.y) > s.range * 1.1 + ET[e.type].r) continue;
          const off = Math.atan2(Math.sin(Math.atan2(e.y - t.y, e.x - t.x) - ang), Math.cos(Math.atan2(e.y - t.y, e.x - t.x) - ang));
          if (Math.abs(off) < 0.5) {
            ignite(e, s.burn, 3);
            hit(e, s.dmg * 1.5);
          }
        }
        snd(200, 0.3, "sawtooth", 0.07, 0.4);
      }
    }
    // Ring of Fire: the oven's heat keeps gummies near it burning
    if (s.aura && shared.G.running && shared.G.en.length) {
      t.acd = (t.acd || 0) - dt;
      if (t.acd <= 0) {
        t.acd = 0.5;
        let lit = false;
        for (const e of shared.G.en)
          if (!e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range * 0.9 + ET[e.type].r) {
            ignite(e, s.auraBurn, 1.2);
            lit = true;
          }
        if (lit) shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range * 0.9, c: "255,110,30", life: 0.4, max: 0.4 });
      }
    }
    // Volcano Oven: a river of lava down the track in front of the gummies closest to the jar
    if (s.volcano && shared.G.running && shared.G.en.length) {
      t.vlcd = (t.vlcd === undefined ? s.volcano * 0.5 : t.vlcd) - dt;
      if (t.vlcd <= 0) {
        t.vlcd = s.volcano;
        const front = shared.G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d)[0];
        if (front) {
          shared.G.fx.push({ k: "big", s: "🌋 VOLCANO!", life: 1, max: 1 });
          for (let i = 0; i < 16; i++) {
            const [lx, ly] = posAt(Math.max(0, front.d + 40 - i * 45));
            after(i * 0.05, () => puddle(lx, ly, s.dmg * 1.6, 7));
          }
          shared.G.shake = Math.max(shared.G.shake, 0.3);
        }
      }
    }
    // Death Grinder: giant rays at the gummies closest to the jar, from any distance
    if (s.deathRay && shared.G.running && shared.G.en.length) {
      t.drcd = (t.drcd === undefined ? s.deathRay * 0.5 : t.drcd) - dt;
      if (t.drcd <= 0) {
        t.drcd = s.deathRay;
        const front = shared.G.en
          .filter((o) => !o.dead)
          .sort((a, b) => b.d - a.d)
          .slice(0, 5);
        shared.G.fx.push({ k: "big", s: "☠️ DEATH RAYS!", life: 1, max: 1 });
        for (const o of front) {
          const lines = laserPath(t.x, t.y, Math.atan2(o.y - t.y, o.x - t.x), 0, 2600);
          for (const [x1, y1, x2, y2] of lines) shared.G.fx.push({ k: "ray", x1, y1, x2, y2, width: 9, color: "#ff2b8a", life: 0.35, max: 0.35 });
          for (const e of onLines(lines, 99, 10)) hit(e, s.dmg * 8);
        }
        shared.G.shake = Math.max(shared.G.shake, 0.25);
        snd(90, 0.4, "sawtooth", 0.09, 0.4);
      }
    }
    // Overdrive: every so often the Grinder shoots 4 times faster for a while
    if (s.overdrive && shared.G.running && shared.G.en.length) {
      t.odcd = (t.odcd === undefined ? s.overdrive * 0.5 : t.odcd) - dt;
      if (t.odcd <= 0) {
        t.odcd = s.overdrive;
        t.odUntil = shared.G.t + 4;
        shared.G.fx.push({ k: "big", s: "⚡ OVERDRIVE!", life: 1, max: 1 });
      }
    }
    // Bread Apocalypse: a sky full of toast
    if (s.rainToast && shared.G.running && shared.G.en.length) {
      t.rcd = (t.rcd === undefined ? s.rainToast * 0.5 : t.rcd) - dt;
      if (t.rcd <= 0) {
        t.rcd = s.rainToast;
        shared.G.fx.push({ k: "big", s: "🍞 BREAD APOCALYPSE!", life: 1.1, max: 1.1 });
        for (let i = 0; i < 18; i++)
          after(i * 0.08, () => {
            const alive = shared.G.en.filter((o) => !o.dead);
            if (!alive.length) return;
            const o = alive[Math.floor(Math.random() * alive.length)],
              bx = o.x + (Math.random() - 0.5) * 50;
            shared.G.pr.push({ k: "toast", kind: t.type, sx: bx, sy: o.y - 330, x: bx, y: o.y - 330, tx: o.x, ty: o.y, t: 0, dur: 0.5, dmg: s.dmg * 0.8, splash: s.splash! * 0.8, rot: 0 });
          });
      }
    }
    // Glacier Drop: a giant glacier lands on the biggest crowd of gummies
    if (s.glacier && shared.G.running && shared.G.en.length) {
      t.gcd = (t.gcd === undefined ? s.glacier * 0.5 : t.gcd) - dt;
      if (t.gcd <= 0) {
        t.gcd = s.glacier;
        const alive = shared.G.en.filter((o) => !o.dead);
        let best = null,
          most = -1;
        for (const o of alive) {
          let n = 0;
          for (const q of alive) if (Math.hypot(q.x - o.x, q.y - o.y) < 150) n++;
          if (n > most) {
            most = n;
            best = o;
          }
        }
        if (best) {
          shared.G.pr.push({ k: "toast", kind: t.type, stun: 3, thaw: s.thaw, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx: best.x, ty: best.y, t: 0, dur: 0.9, dmg: s.dmg * 8, splash: 260, rot: 0 });
          shared.G.fx.push({ k: "big", s: "🧊 GLACIER DROP!", life: 1, max: 1 });
        }
      }
    }
    // Mega Kaboom and Carpet Bombs: bombs that fall on the gummies closest to the jar, from any distance
    if ((s.kaboom || s.carpet) && shared.G.running && shared.G.en.length) {
      t.bcd = (t.bcd === undefined ? (s.kaboom || s.carpet) * 0.5 : t.bcd) - dt;
      if (t.bcd <= 0) {
        t.bcd = s.kaboom || s.carpet;
        const front = shared.G.en.filter((o) => !o.dead).sort((a, b) => b.d - a.d)[0];
        if (front && s.kaboom) {
          shared.G.pr.push({ k: "toast", kind: "bomber", lava: s.lava, burn: s.burn, armorBust: s.armorBust, sx: t.x, sy: t.y - 14, x: t.x, y: t.y, tx: front.x, ty: front.y, t: 0, dur: 0.9, dmg: s.dmg * 10, splash: 230, rot: 0 });
          shared.G.fx.push({ k: "big", s: "💥 KABOOM!", life: 0.9, max: 0.9 });
        } else if (front) {
          shared.G.fx.push({ k: "big", s: "✈️ BOMBING RUN!", life: 1, max: 1 });
          for (let i = 0; i < 14; i++) {
            const [bx, by] = posAt(Math.max(0, front.d - 20 - i * 45));
            after(i * 0.07, () => shared.G.pr.push({ k: "toast", kind: "bomber", burn: s.burn, sx: bx, sy: by - 320, x: bx, y: by - 320, tx: bx, ty: by, t: 0, dur: 0.45, dmg: s.dmg * 1.2, splash: 75, rot: 0 }));
          }
        }
      }
    }
    // Whiteout: every so often the whole map freezes solid for a moment
    if (s.whiteout && shared.G.running && shared.G.en.length) {
      t.wcd = (t.wcd === undefined ? s.whiteout * 0.5 : t.wcd) - dt;
      if (t.wcd <= 0) {
        t.wcd = s.whiteout;
        for (const o of shared.G.en) {
          if (o.dead) continue;
          if (power(o, "noslow")) {
            o.slowT = 3; // bosses cannot be frozen, but they crawl
            o.slowF = 0.25;
          } else o.stunT = Math.max(o.stunT || 0, s.whiteoutTime);
        }
        shared.G.fx.push({ k: "big", s: "❄️ WHITEOUT!", life: 1.2, max: 1.2 });
        shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 600, c: "220,245,255", life: 0.8, max: 0.8 });
        snd(300, 0.5, "sine", 0.1, 0.4);
      }
    }
    // Hot 'n Cold Kingdom and Blizzard Barrage: volleys that reach gummies anywhere on the map
    if ((s.kingdom || s.blizzard) && shared.G.en.length) {
      t.vcd = (t.vcd || 0) - dt;
      if (t.vcd <= 0) {
        t.vcd = s.kingdom || s.blizzard;
        const alive = shared.G.en.filter((o) => !o.dead);
        if (s.kingdom) {
          // fire and ice peppercorns, one each way, at the gummies closest to the cookie jar
          alive
            .sort((a, b) => b.d - a.d)
            .slice(0, 14)
            .forEach((o, i) => {
              const fire = i % 2 === 0;
              shared.G.pr.push({ k: "pel", kind: t.type, tint: fire ? "#ff6a1f" : "#7fe3ff", burn: fire ? s.burn : 0, slow: fire ? 0 : 0.3, x: t.x, y: t.y, tg: o, ang: Math.atan2(o.y - t.y, o.x - t.x), pierce: 3, dmg: s.dmg * 0.7, hits: new Set(), life: 2.4 });
            });
        } else {
          // ice shards rain from the sky onto random gummies
          for (let i = 0; i < Math.min(10, alive.length); i++) {
            const o = alive[Math.floor(Math.random() * alive.length)],
              x = o.x + (Math.random() - 0.5) * 70,
              y = o.y - 340;
            shared.G.pr.push({ k: "pel", kind: t.type, tint: "#bfe9ff", slow: 0.25, x, y, tg: o, ang: Math.atan2(o.y - y, o.x - x), pierce: 4, dmg: s.dmg * 0.8, hits: new Set(), life: 1 });
          }
        }
        shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 90, c: s.kingdom ? "255,140,60" : "150,220,255", life: 0.4, max: 0.4 });
      }
    }
    if (baseOf(t.type) === "bakery" || t.cd > 0) continue;
    const base = baseOf(t.type);
    if (base === "pepper" || base === "toaster" || s.oven) {
      const e = firstIn(t.x, t.y, s.range);
      if (!e) continue;
      t.ang = Math.atan2(e.y - t.y, e.x - t.x);
      if (s.warm) {
        // Warm Up: the longer it keeps shooting, the faster it goes
        if (shared.G.t - (t.lastFire || -9) > 1.5) t.warmT = 0;
        t.warmT = (t.warmT || 0) + s.rate;
        t.lastFire = shared.G.t;
      }
      t.cd = s.warm ? s.rate / Math.min(s.warm, 1 + t.warmT * 0.25) : s.rate;
      if (base === "pepper" && !(t.type === "pepper" && s.splash)) {
        // two barrels shoot side by side
        // staying on one gummy heats the shots up, like the Laser Pointer
        let boost = 1;
        if (s.heat) {
          t.hot = t.lock === e.id ? (t.hot || 0) + s.rate : 0;
          t.lock = e.id;
          boost = Math.min(s.heat, 1 + t.hot * 1.5);
        }
        for (const side of s.shots === 2 ? [-7, 7] : [0])
          for (const da of s.fan ? [-0.22, 0, 0.22] : [0])
          shared.G.pr.push({
            k: "pel",
            col: s.color,
            kind: t.type,
            toxic: s.toxic,
            weak: s.weak,
            slow: s.slow,
            burn: s.burn,
            snow: s.snow,
            chillBonus: s.chillBonus,
            stun: s.stun,
            chance: s.stunChance,
            push: s.push,
            bounce: s.bounce,
            corn: s.apocalypse,
            exec: s.exec,
            prism: s.prism,
            arc: s.arc,
            strip: s.strip,
            burst: s.burst,
            x: t.x + Math.cos(t.ang) * 20 - Math.sin(t.ang) * side,
            y: t.y + Math.sin(t.ang) * 20 + Math.cos(t.ang) * side,
            tg: da ? null : e,
            ang: t.ang + da,
            pierce: s.pierce,
            dmg: s.dmg * boost,
            hits: new Set(),
            homing: s.homing,
            life: Math.max(s.homing ? 1.6 : 1, s.range / 420),
          });
        shared.G.fx.push({ k: "flash", x: t.x + Math.cos(t.ang) * 24, y: t.y + Math.sin(t.ang) * 24, r: 13, c: t.type === "annihilator" ? "#8dff2f" : "#ffd23f", life: 0.09, max: 0.09 });
        snd(900, 0.03, "square", 0.02, 0.6);
        // Pepper Nova: every few seconds a ring of peppercorns flies out in every direction
        if (s.nova && !(t.novaAt > shared.G.t)) {
          t.novaAt = shared.G.t + s.nova;
          for (let i = 0; i < 16; i++)
            shared.G.pr.push({ k: "pel", kind: t.type, burn: s.burn, x: t.x, y: t.y, ang: (i * 6.283) / 16, pierce: s.pierce, dmg: s.dmg, hits: new Set(), life: 0.7 });
          shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 110, c: "182,255,59", life: 0.4, max: 0.4 });
        }
        if (s.hail) {
          // Laser Hail: extra lasers rain on random gummies in range
          const near = shared.G.en.filter((o) => !o.dead && Math.hypot(o.x - t.x, o.y - t.y) <= s.range + ET[o.type].r);
          for (let i = 0; i < s.hail && near.length; i++) {
            const o = near[Math.floor(Math.random() * near.length)];
            shared.G.fx.push({ k: "ray", x1: o.x + (Math.random() - 0.5) * 40, y1: o.y - 160, x2: o.x, y2: o.y, width: 3, color: "#ff2b4e", life: 0.2, max: 0.2 });
            hit(o, s.dmg * 0.6);
          }
        }
      } else {
        const dist = Math.hypot(e.x - t.x, e.y - t.y),
          dur = Math.max(0.3, dist / 320);
        const f = e.slowT > 0 ? e.slowF : 1;
        const [tx, ty] = posAt(
          e.d + ET[e.type].spd * gummySpeed() * f * dur,
        );
        const gold = s.golden && Math.random() < s.golden; // Lucky Slice
        const pizza = s.pizza && (t.shotN = (t.shotN || 0) + 1) % s.pizza === 0; // Pizza Oven
        const drop = s.bassDrop && (t.dropN = (t.dropN || 0) + 1) % s.bassDrop === 0; // Bass Drop
        shared.G.pr.push({
          k: "toast",
          kind: s.oven ? "fire" : t.type,
          onLand: s.soak
            ? (p: Thing) => {
                addPuddle(p.tx, p.ty, s);
                if (s.vent) addVent(p.tx, p.ty, s.vent);
                for (const e of shared.G.en) {
                  if (e.dead || Math.hypot(e.x - p.tx, e.y - p.ty) > p.splash + ET[e.type].r) continue;
                  wet(e, s.slow);
                  if (e.burnT > 0) {
                    e.burnT = 0; // the fire goes out in a cloud of steam
                    hit(e, s.dmg * s.steam);
                    shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "💨 STEAM!", life: 0.8, max: 0.8 });
                    if (s.chainSteam)
                      for (const o of shared.G.en)
                        if (!o.dead && o !== e && o.wetT > 0 && Math.hypot(o.x - e.x, o.y - e.y) <= 100) {
                          hit(o, s.dmg * s.steam * 0.5); // Chain Steam
                          shared.G.fx.push({ k: "zap", c: "#e8f8ff", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.25, max: 0.25 });
                        }
                  }
                }
              }
            : s.rays
              ? (p: any) => rayCrash(p, s)
              : s.cluster || s.echo
                ? (p: any) => bombBlast(p, s)
                : s.bounceCube || s.rink
                  ? (p: any) => cubeLand(p, s)
                  : s.crumbs || s.skip
                    ? (p: any) => toastLand(p, s)
                    : undefined,
          armorBust: s.armorBust,
          thaw: s.thaw,
          pressure: s.pressure,
          steamMul: s.steam,
          lava: pizza ? s.dmg * 0.8 : s.lava,
          stun: s.stun,
          chance: s.stunChance,
          burn: s.burn,
          sx: t.x,
          sy: t.y - 10,
          x: t.x,
          y: t.y,
          tx,
          ty,
          t: 0,
          dur,
          dmg: s.dmg * (gold ? 5 : 1) * (pizza ? 4 : 1),
          drop,
          gold,
          stack: s.stack,
          splash: pizza ? Math.max(s.splash!, 140) : s.splash,
          rot: 0,
        });
        // extra castle catapults aim at the next gummies in line

        if (s.catapults) {

          const shot = shared.G.pr[shared.G.pr.length - 1];

          const others = shared.G.en

            .filter((o) => !o.dead && o !== e && Math.hypot(o.x - t.x, o.y - t.y) <= s.range)

            .sort((a, b) => b.d - a.d);

          for (let i = 1; i < s.catapults; i++) {

            const o = others[i - 1] || e;

            const [ox, oy] = posAt(o.d + ET[o.type].spd * gummySpeed() * dur - (others[i - 1] ? 0 : i * 40));

            shared.G.pr.push({ ...shot, sx: t.x + (i === 1 ? -20 : 20), tx: ox, ty: oy });

          }

        }
        snd(260, 0.08, "triangle", 0.05, 1.6);
      }
    } else if (base === "freezer") {
      if (!firstIn(t.x, t.y, s.range)) continue;
      t.cd = s.rate;
      for (const e of shared.G.en) {
        if (
          e.dead ||
          Math.hypot(e.x - t.x, e.y - t.y) > s.range + ET[e.type].r
        )
          continue;
        if (!power(e, "noslow")) {
          e.slowT = 1.6;
          e.slowF = s.slow;
          if (s.soak) {
            e.wetT = 1.5; // soaked first, so the ice freezes it solid
            addPuddle(e.x, e.y, s);
          }
          iceBlock(e);
        }
        ignite(e, s.burn);
        hit(e, s.dmg * (s.shatter && e.stunT > 0 ? s.shatter : 1)); // frozen gummies shatter
        if (s.push && !power(e, "noslow")) {
          e.d = Math.max(0, e.d - s.push * (ET[e.type].boss ? 0.4 : 1)); // blown backwards (bosses are heavy)
          [e.x, e.y] = posAt(e.d);
        }
        if (s.frost && !e.dead && !power(e, "noslow")) {
          // frost marks: enough of them freeze the gummy solid
          e.frost = (e.frost || 0) + 1;
          if (e.frost >= s.frost && !(e.stunCd > 0)) {
            e.frost = 0;
            e.stunT = s.freeze;
            e.stunCd = s.freeze + 1;
            shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "🥶 FROZEN", life: 0.7, max: 0.7 });
          }
        }
        if (s.ice) addIce(e.x, e.y, s.ice);
      }
      if (s.icicles) {
        // icicles drop on random gummies in reach
        const near = shared.G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r);
        for (let i = 0; i < s.icicles && near.length; i++) {
          const e = near[Math.floor(Math.random() * near.length)];
          hit(e, s.dmg * 3);
          shared.G.fx.push({ k: "zap", c: "#bfe9ff", x1: e.x + (Math.random() - 0.5) * 30, y1: e.y - 90, x2: e.x, y2: e.y, life: 0.25, max: 0.25 });
        }
      }
      if (s.deepEvery) {
        // Deep Freeze Pulse: every few pulses, every soaked gummy in range freezes solid
        t.pn = (t.pn || 0) + 1;
        if (t.pn % s.deepEvery === 0) {
          shared.G.fx.push({ k: "big", s: "🧊 DEEP FREEZE!", life: 0.8, max: 0.8 });
          for (const e of shared.G.en)
            if (!e.dead && e.wetT > 0 && !power(e, "noslow") && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r) e.stunT = Math.max(e.stunT || 0, 2);
        }
      }
      shared.G.fx.push({
        k: "ring",
        x: t.x,
        y: t.y,
        r: s.range,
        c: "150,215,255",
        life: 0.45,
        max: 0.45,
      });
      snd(1400, 0.12, "sine", 0.025, 0.5);
    } else if (base === "sink") {
      if (!firstIn(t.x, t.y, s.range)) continue;
      t.cd = s.rate;
      for (const e of shared.G.en) {
        if (e.dead || Math.hypot(e.x - t.x, e.y - t.y) > s.range + ET[e.type].r) continue;
        if (!power(e, "noslow")) {
          e.slowT = 1.6;
          e.slowF = s.slow;
          e.d = Math.max(0, e.d - s.push * (ET[e.type].boss ? 0.5 : 1)); // bosses are heavy
          [e.x, e.y] = posAt(e.d);
        }
        hit(e, s.dmg);
      }
      shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range, c: "77,184,255", life: 0.4, max: 0.4 });
      snd(700, 0.15, "sine", 0.03, 0.4);
    } else if (base === "micro") {
      const list = shared.G.en
        .filter(
          (e) =>
            !e.dead &&
            Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r,
        )
        .sort((a, b) => b.d - a.d)
        .slice(0, s.chains);
      if (!list.length) continue;
      t.cd = s.rate;
      t.flash = 0.15;
      let boost = 1;
      if (s.heat) {
        // Burn Through: staying on the same front gummy heats every beam
        t.hot = t.lock === list[0].id ? (t.hot || 0) + s.rate : 0;
        t.lock = list[0].id;
        boost = Math.min(s.heat, 1 + t.hot * 0.8);
      }
      if (s.rainbow) {
        // Rainbow Beam: the front beam burns through everything behind the front gummy
        const front = list[0],
          lines = laserPath(t.x, t.y - 4, Math.atan2(front.y - t.y, front.x - t.x), 0, 2600),
          RB = ["#ff4d4d", "#ffa733", "#ffe14d", "#5fe36a", "#4dc3ff", "#b06bff"];
        RB.forEach((c, i) => {
          for (const [x1, y1, x2, y2] of lines) shared.G.fx.push({ k: "ray", x1, y1, x2, y2, width: 14 - i * 2, color: c, life: 0.25, max: 0.25 });
        });
        for (const e of onLines(lines, 99, 12)) if (e !== front) hit(e, s.dmg * s.prism * 0.6 * boost);
      }
      for (const [n, e] of list.entries()) {
        shared.G.fx.push({
          k: "zap",
          c: TT[t.type].orb,
          x1: t.x,
          y1: t.y - 4,
          x2: e.x,
          y2: e.y,
          life: 0.16,
          max: 0.16,
        });
        if (s.slow) chill(e, s.slow);
        if (s.fry) e.fried = true;
        e.shockT = 0.8; // electric!
        if (s.warp && Math.random() < s.warp && !power(e, "noslow")) {
          // Warp Zap: the gummy is flung backwards along the track
          e.d = Math.max(0, e.d - 250);
          [e.x, e.y] = posAt(e.d);
          shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 22, s: "🌀 WARP!", life: 0.7, max: 0.7 });
        }
        if (s.spectrum && n < 3) {
          // Spectrum: a random colour of light for the 3 gummies in front, and the beam is electric, so combos go off
          const k = Math.floor(Math.random() * 4);
          if (k === 0) ignite(e, s.dmg * 0.5, 2);
          else if (k === 1) chill(e, 0.6);
          else if (k === 2) wet(e, 0.7);
          else poison(e, s.dmg * 0.5, 1.2);
        }
        ignite(e, s.burn);
        if (s.zapDot) {
          // Electrocute: the lightning keeps hurting
          const before = e.zapT > 0 ? e.zapD || 0 : 0;
          e.zapT = 3;
          e.zapD = Math.max(before, s.dmg * s.zapDot);
        }
        shared.G.zapChain = s.killChain ? s.dmg * 0.6 : 0; // Thor's Oven: a gummy killed by this zap chains on
        hit(e, (n === 0 && s.prism ? s.dmg * s.prism : s.dmg) * boost);
        shared.G.zapChain = 0;
      }
      if (s.clap)
        after(1, () => {
          // Thunderclap: the sound shoves gummies near every target backwards
          for (const e of list) {
            shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 80, c: "255,242,61", life: 0.3, max: 0.3 });
            for (const o of shared.G.en)
              if (!o.dead && !power(o, "noslow") && Math.hypot(o.x - e.x, o.y - e.y) <= 80) {
                o.d = Math.max(0, o.d - 50 * (ET[o.type].boss ? 0.4 : 1));
                [o.x, o.y] = posAt(o.d);
              }
          }
          snd(80, 0.2, "sine", 0.08, 0.3);
        });
      if (s.twice)
        after(0.25, () => {
          // Double Bolt: the same targets are struck again
          for (const e of list) {
            if (e.dead) continue;
            shared.G.fx.push({ k: "zap", c: TT[t.type].orb, x1: t.x, y1: t.y - 4, x2: e.x, y2: e.y, life: 0.16, max: 0.16 });
            e.shockT = 0.8;
            hit(e, s.dmg * 0.7);
          }
        });
      if (s.overload) {
        // Lightning Overload: every so many zaps, a nova strikes every gummy on the map
        t.zapN = (t.zapN || 0) + 1;
        if (t.zapN >= s.overload) {
          t.zapN = 0;
          shared.G.fx.push({ k: "big", s: "⚡ OVERLOAD!", life: 1, max: 1 });
          shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 800, c: "255,242,61", life: 0.7, max: 0.7 });
          shared.G.shake = Math.max(shared.G.shake, 0.4);
          for (const o of shared.G.en.slice()) {
            if (o.dead) continue;
            o.shockT = 0.8;
            hit(o, s.dmg * 4);
          }
        }
      }
      snd(180, 0.12, "sawtooth", 0.04, 2.5);
    } else if (base === "lasertower") {
      laserPointer(t, s);
    } else if (base === "blender") {
      // Wide suction: drag gummies in, then fling them back down the track
      if (s.suckEvery && !(t.suck > shared.G.t)) {
        const caught = shared.G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= Math.min(s.range, 220));
        if (caught.length) {
          t.suck = shared.G.t + s.suckEvery;
          for (const e of caught) {
            shared.G.fx.push({ k: "zap", c: "#b45cff", x1: e.x, y1: e.y, x2: t.x, y2: t.y, life: 0.3, max: 0.3 });
            if (!power(e, "noslow")) e.d = Math.max(0, e.d - s.launch);
            hit(e, s.dmg * 4);
          }
          shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: 190, c: "180,92,255", life: 0.5, max: 0.5 });
          shared.G.shake = Math.max(shared.G.shake, 0.2);
          snd(500, 0.35, "sawtooth", 0.05, 0.25);
        }
      }
      // Metal Maelstrom magnet inside the storm: metal bits fly from the blender
      if (s.metal && !(t.fling > shared.G.t)) {
        t.fling = shared.G.t + 0.6;
        for (let i = 0; i < 12; i++) {
          const a = shared.G.t * 2 + (i * 6.283) / 12;
          shared.G.pr.push({ k: "pel", kind: "metal", x: t.x, y: t.y, ang: a, pierce: 5, dmg: 30, hits: new Set(), life: 1.2 });
        }
      }
      const list = shared.G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r);
      if (!list.length) continue;
      t.cd = s.rate;
      t.whirl = shared.G.t + 0.35; // blades spin fast for a moment
      for (const e of list) {
        e.windT = 0.8; // windy!
        if (s.slow) chill(e, s.slow);
        if (s.yank && !power(e, "noslow") && !(e.yankCd > shared.G.t)) {
          e.yankCd = shared.G.t + 3;
          e.d = Math.max(0, e.d - s.yank);
        }
        ignite(e, s.burn);
        hit(e, s.dmg);
        shared.G.fx.push({ k: "drop", x: e.x, y: e.y, vx: (Math.random() - 0.5) * 140, vy: (Math.random() - 0.5) * 140, c: ["#b45cff", "#ff5fa2", "#ffd23f"][e.id % 3], r: 2.5, life: 0.25, max: 0.25 });
      }
      snd(90 + Math.random() * 40, 0.07, "sawtooth", 0.015, 1.4);
    } else if (base === "fork") {
      const list = shared.G.en
        .filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r)
        .sort((a, b) => b.d - a.d)
        .slice(0, s.pulls);
      if (!list.length) continue;
      let rodTarget = null;
      if (s.rod) {
        // Lightning Rod: the toughest gummy in reach goes first
        rodTarget = shared.G.en.filter((e) => !e.dead && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r).sort((a, b) => b.hp - a.hp)[0];
        if (rodTarget) {
          const i = list.indexOf(rodTarget);
          if (i >= 0) list.splice(i, 1);
          else if (list.length >= s.pulls) list.pop();
          list.unshift(rodTarget);
        }
      }
      if (s.coil) plantCoil(list[0] as any, s.coil); // Tesla Coils
      t.cd = s.rate;
      t.ang = Math.atan2(list[0].y - t.y, list[0].x - t.x);
      // Vortex Toaster: suck everything near the front gummy into one clump
      if (s.vortex) {
        for (const front of list.slice(0, s.multi || 1)) {
          const spot = Math.max(0, front.d - 20);
          for (const e of shared.G.en)
            if (!e.dead && e !== front && !list.includes(e) && Math.hypot(e.x - front.x, e.y - front.y) <= s.vortex) {
              if (!power(e, "noslow") && !(e.yankCd > shared.G.t)) {
                e.yankCd = shared.G.t + 4;
                e.d += (spot - e.d) * 0.8;
              }
              list.push(e);
            }
          shared.G.fx.push({ k: "ring", x: front.x, y: front.y, r: s.vortex, c: "180,107,255", life: 0.45, max: 0.45 });
        }
      }
      // Gravity Crush: the bigger the clump, the harder every hit
      const crushMul = s.crush ? 1 + s.crush * Math.max(0, list.length - 1) : 1;
      let from = [t.x, t.y - 8],
        jumps = 0,
        robN = 0;
      for (const e of list) {
        const wasPinned = e.stunT > 0; // Skewer: already pinned from an earlier fling
        if (s.magnetize) e.magT = 4; // Magnetized
        e.stripped = true; // armor yanked off
        // each gummy can only be robbed once
        if (!e.robbed) {
          e.robbed = true;
          const jackpot = s.jackpot && Math.random() < s.jackpot; // Golden Hog
          const loot = Math.round(s.steal * moneyMult() * (MAPS[shared.mapKey].coins || 1) * (1 + (s.frenzy || 0) * robN++) * (jackpot ? 15 : 1));
          shared.G.coins += loot;
          if (jackpot) shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 36, s: "💰 JACKPOT!", life: 1, max: 1 });
          if (s.cookieEvery && (t.robbed = (t.robbed || 0) + 1) >= s.cookieEvery) {
            t.robbed = 0;
            shared.G.lives++;
            shared.G.fx.push({ k: "txt", x: t.x, y: t.y - 34, s: "+1 cookie", life: 1, max: 1 });
          }
          shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 18, s: "+$" + loot, life: 0.7, max: 0.7 });
        }
        if (s.pin && !power(e, "noslow") && !(e.stunCd > 0)) {
          e.stunT = s.pin;
          e.stunCd = s.pin + 2;
          if (s.trap) addTrap(e.x, e.y, s.pin); // Fork Traps: a fork stays planted in the ground
        }
        if (s.slow) chill(e, s.slow);
        if (s.yank && !power(e, "noslow") && !(e.yankCd > shared.G.t)) {
          e.yankCd = shared.G.t + 4;
          e.d = Math.max(0, e.d - s.yank);
        }
        shared.G.fx.push({ k: "zap", c: TT[t.type].orb, x1: from[0], y1: from[1], x2: e.x, y2: e.y, life: 0.18, max: 0.18 });
        // Lightning Magnet: the spark jumps from gummy to gummy
        if (s.jump) from = [e.x, e.y];
        ignite(e, s.burn);
        hit(e, s.dmg * (1 + (s.jump || 0) * jumps++) * crushMul * (s.skewer && wasPinned ? s.skewer : 1) * (rodTarget && e === rodTarget ? 3 : 1));
      }
      // Metal Maelstrom: fling metal in every direction
      if (s.shards) {
        t.spin = (t.spin || 0) + 0.17;
        for (let i = 0; i < s.shards; i++) {
          const a = t.spin + (i * 6.283) / s.shards;
          shared.G.pr.push({ k: "pel", kind: "metal", x: t.x, y: t.y, ang: a, rot: a, pierce: 4, dmg: s.shardDmg, stun: s.shardStun, burn: s.hot ? s.burn : 0, hits: new Set(), life: 0.7 });
        }
        shared.G.shake = Math.max(shared.G.shake, 0.08);
      }
      if (s.flash) {
        // Flash Freeze: every so many flings, everything in reach is pinned
        t.fcnt = (t.fcnt || 0) + 1;
        if (t.fcnt % s.flash === 0) {
          shared.G.fx.push({ k: "big", s: "🧊 FLASH FREEZE!", life: 0.8, max: 0.8 });
          shared.G.fx.push({ k: "ring", x: t.x, y: t.y, r: s.range, c: "150,215,255", life: 0.5, max: 0.5 });
          for (const e of shared.G.en)
            if (!e.dead && !power(e, "noslow") && Math.hypot(e.x - t.x, e.y - t.y) <= s.range + ET[e.type].r) e.stunT = Math.max(e.stunT || 0, 1.8);
        }
      }
      snd(700, 0.1, "triangle", 0.04, 0.5);
    }
  }
  for (const p of shared.G.pr) {
    if (p.k === "pel") {
      if (p.back > 0) {
        // homing: fly on for a moment, then pick a gummy to swing back to
        p.back -= dt;
        if (p.back <= 0) {
          p.hits.clear();
          p.turning = true;
          let near = Infinity;
          for (const e of shared.G.en) {
            const d = Math.hypot(e.x - p.x, e.y - p.y);
            if (!e.dead && d < near) {
              near = d;
              p.tg = e;
            }
          }
        }
      } else if (p.tg && !p.tg.dead) {
        const aim = Math.atan2(p.tg.y - p.y, p.tg.x - p.x);
        if (p.turning) {
          // swing round in a curve
          const turn = Math.atan2(Math.sin(aim - p.ang), Math.cos(aim - p.ang));
          p.ang += Math.max(-16 * dt, Math.min(16 * dt, turn));
        } else p.ang = aim;
      }
      p.x += Math.cos(p.ang) * 560 * dt;
      p.y += Math.sin(p.ang) * 560 * dt;
      p.life -= dt;
      for (const e of shared.G.en) {
        if (e.dead || p.hits.has(e.id)) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < ET[e.type].r + 5) {
          p.hits.add(e.id);
          if (p.slow) chill(e, p.slow);
          if (p.toxic) {
            poison(e, p.toxic, p.weak);
            waste(e.x, e.y, p.toxic, p.weak);
          }
          if (p.stun && (p.chance === undefined || Math.random() < p.chance) && !power(e, "noslow") && !(e.stunCd > 0)) {
            e.stunT = p.stun;
            e.stunCd = p.stun + 2;
          }
          if (p.push && !power(e, "noslow")) {
            e.d = Math.max(0, e.d - p.push * (ET[e.type].boss ? 0.3 : 1)); // shoved back (bosses are heavy)
            [e.x, e.y] = posAt(e.d);
          }
          if (p.burn) {
            e.burnT = Math.max(1.5, e.burnT || 0);
            e.burnD = Math.max(p.burn, e.burnD || 0);
          }
          if (p.snow) addSnow(e.x, e.y, p.snow); // snow that will turn into lava
          if (p.strip) e.stripped = true; // Armor Shredder: the armor is gone for good
          shared.G.cornKill = p.corn; // a gummy popped by this shot can make a free Pepper Shaker
          shared.G.burstKill = p.burst ? p.dmg * 0.6 : 0; // Gummy Grinder: a popped gummy bursts into sparks
          hit(e, p.dmg * (p.chillBonus && e.slowT > 0 ? p.chillBonus : 1) * (p.exec && e.hp < e.max * 0.35 ? 3 : 1)); // Executioner
          shared.G.cornKill = false;
          shared.G.burstKill = 0;
          if (p.arc) {
            // Sparks: the hit gummy is shocked and lightning arcs to the closest gummies
            e.shockT = 0.6;
            const near = shared.G.en
              .filter((o) => !o.dead && o !== e && !p.hits.has(o.id) && Math.hypot(o.x - e.x, o.y - e.y) < 130)
              .sort((a, b) => Math.hypot(a.x - e.x, a.y - e.y) - Math.hypot(b.x - e.x, b.y - e.y))
              .slice(0, p.arc);
            for (const o of near) {
              shared.G.fx.push({ k: "zap", c: "#ff4fd8", x1: e.x, y1: e.y, x2: o.x, y2: o.y, life: 0.2, max: 0.2 });
              hit(o, p.dmg * 0.5);
            }
          }
          if (--p.pierce <= 0) {
            p.dead = true;
            break;
          }
          if (p.prism && !p.splitDone) {
            // Prism Shot: the laser splits in three
            p.splitDone = true;
            for (const da of [-0.3, 0.3]) shared.G.pr.push({ ...p, ang: p.ang + da, tg: null, hits: new Set(p.hits), splitDone: true });
          }
          if (p.bounce > 0) {
            // ricochet: fly on to the closest gummy this peppercorn has not hit yet
            let best = null,
              bd = 170;
            for (const o of shared.G.en) {
              const d = Math.hypot(o.x - p.x, o.y - p.y);
              if (!o.dead && !p.hits.has(o.id) && d < bd) {
                bd = d;
                best = o;
              }
            }
            if (best) {
              p.bounce--;
              p.tg = best;
              p.life = Math.max(p.life, 0.5);
            }
          }
          if (p.tg === e) p.tg = null;
          if (p.homing && !p.turning) {
            p.back = 0.12;
            p.tg = null;
          }
        }
      }
      if (
        p.life <= 0 ||
        p.x < -20 ||
        p.x > W + 20 ||
        p.y < -20 ||
        p.y > H + 20
      )
        p.dead = true;
    } else {
      p.t += dt;
      p.rot += dt * 12;
      const k = Math.min(1, p.t / p.dur);
      p.x = p.sx + (p.tx - p.sx) * k;
      p.y = p.sy + (p.ty - p.sy) * k - Math.sin(Math.PI * k) * 60;
      if (k >= 1) {
        p.dead = true;
        if (p.drop) bassDrop(p);
        if (p.gold) {
          payAll(3 * moneyMult());
          shared.G.fx.push({ k: "txt", x: p.tx, y: p.ty - 24, s: "🥇 GOLDEN +$3", life: 0.9, max: 0.9 });
        }
        if (p.lava) puddle(p.tx, p.ty, p.lava, 4);
        if (p.onLand) p.onLand(p);
        for (const e of shared.G.en)
          if (
            !e.dead &&
            Math.hypot(e.x - p.tx, e.y - p.ty) <=
              p.splash + ET[e.type].r
          ) {
            // After a stun a gummy gets a short break, so it can't be frozen forever.
            if (
              p.stun &&
              !power(e, "noslow") &&
              !(e.stunCd > 0) &&
              Math.random() < (p.chance || 1)
            ) {
              e.stunT = p.stun;
              e.stunCd = p.stun + 2;
              if (p.thaw) e.thaw = Math.max(e.thaw || 0, p.dmg * p.thaw); // a big hit when it thaws
            }
            if (p.burn) {
              e.burnT = 3;
              e.burnD = Math.max(p.burn, e.burnD || 0);
            }
            let mult = p.armorBust && ET[e.type].armor ? p.armorBust : 1;
            if (p.stack) {
              // Toast Stack: every slice on the same gummy hits harder
              e.stkN = (e.stkT > 0 ? e.stkN : 0) + 1;
              e.stkT = 4;
              mult *= 1 + p.stack * Math.min(5, e.stkN - 1);
            }
            hit(e, p.dmg * mult);
            if (p.pressure && !e.dead) {
              // Pressure Cooker: enough toast and the gummy bursts in steam
              e.prs = (e.prs || 0) + 1;
              if (e.prs >= p.pressure) {
                e.prs = 0;
                shared.G.fx.push({ k: "ring", x: e.x, y: e.y, r: 90, c: "232,248,255", life: 0.35, max: 0.35 });
                shared.G.fx.push({ k: "txt", x: e.x, y: e.y - 24, s: "💨 PRESSURE!", life: 0.8, max: 0.8 });
                hit(e, p.dmg * p.steamMul * 1.5);
                for (const o of shared.G.en) if (!o.dead && o !== e && Math.hypot(o.x - e.x, o.y - e.y) <= 90 + ET[o.type].r) hit(o, p.dmg * p.steamMul * 0.75);
              }
            }
          }
        shared.G.fx.push({
          k: "ring",
          x: p.tx,
          y: p.ty,
          r: p.splash,
          c: p.stun && !p.chance
            ? "150,215,255"
            : p.burn
              ? "255,90,30"
              : "246,170,60",
          life: 0.3,
          max: 0.3,
        });
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * 6.28,
            v = 50 + Math.random() * 90;
          shared.G.fx.push({
            k: "drop",
            x: p.tx,
            y: p.ty,
            vx: Math.cos(a) * v,
            vy: Math.sin(a) * v,
            c: "#d9a05b",
            r: 2.5,
            life: 0.45,
            max: 0.45,
          });
        }
        snd(110, 0.15, "square", 0.05, 0.5);
      }
    }
  }
  for (const f of shared.G.fx) {
    f.life -= dt;
    if (f.k === "drop") {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.92;
      f.vy *= 0.92;
    }
    if (f.k === "txt") f.y -= 30 * dt;
  }
  if (shared.G.add.length) {
    shared.G.en.push(...shared.G.add);
    shared.G.add = [];
  }
  if (shared.modeKey !== "sandbox" && shared.G.lives > MAX_COOKIES) shared.G.lives = MAX_COOKIES;
  shared.G.saveT = (shared.G.saveT || 0) - dt;
  if (shared.G.saveT <= 0) {
    shared.G.saveT = 2;
    autosave();
  }
  shared.G.en = shared.G.en.filter((e) => !e.dead);
  shared.G.pr = shared.G.pr.filter((p) => !p.dead);
  shared.G.fx = shared.G.fx.filter((f) => f.life > 0);
  if (shared.G.running && !shared.G.queue.length && !shared.G.en.length && !shared.G.over)
    endWave();
}
