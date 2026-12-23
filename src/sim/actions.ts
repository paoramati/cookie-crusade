import type { TapEvent, Tower } from "../types";
import {
  BAKERY_FUSIONS,
  LIFT,
  MAXL,
  NET,
  ST,
  TT,
  aimAt,
  auraColor,
  buzz,
  canFuse,
  canFuseAny,
  celebrate,
  cheaper,
  checkUnlocks,
  fusePrice,
  hasMats,
  matStr,
  matsFor,
  netSend,
  perk,
  questTick,
  resultOf,
  saveStats,
  shared,
  shop,
  snd,
  thirdBlender,
  valid,
} from "../game";

// Fuse gadget a with gadget near (the host does it for both players).
export function doFuse(a: Tower, near: Tower) {
  if (!(near && canFuseAny(a, near) && shared.G.coins >= fusePrice(a, near))) {
    snd(120, 0.08, "square", 0.03);
    return false;
  }
    const price = fusePrice(a, near);
    shared.G.coins -= price;
    questTick("fuses");
    if (!canFuse(a, near)) {
      // Odyssey: both halves keep fighting side by side
      if (shared.modeKey !== "sandbox") {
        ST.odysseys++;
        saveStats();
        checkUnlocks();
      }
      a.parts = [a.type, near.type];
      a.partPaths = [a.path || "power", near.path || "power"];
      a.sub = null;
      a.type = "odyssey";
      a.cd = 0;
      a.spent += near.spent + price;
      a.lvl = 0;
      a.path = undefined;
      shared.G.tw = shared.G.tw.filter((x) => x !== near);
      snd(660, 0.5, "sawtooth", 0.08, 3);
      shared.G.shake = 0.8;
      celebrate(a, 120, ["#ffd740", "#ff5fd0", "#4dc3ff", "#fff"], "ODYSSEY!");
      shared.G.fusing = false;
      shared.lastKey = "";
      return;
    }
    const third = a.type === "blender" && near.type === "blender" && thirdBlender(a, near);
    a.type = resultOf(a, near.type)!;
    a.cd = 0;
    a.spent += near.spent + price;
    if (near.lvl > a.lvl) a.path = near.path;
    a.lvl = Math.max(a.lvl, near.lvl);
    if (BAKERY_FUSIONS.includes(a.type)) {
      a.path = "bake";
      a.lvl = Math.min(a.lvl, 3); // the 4th upgrade is bought on the fusion itself
    }
    if (TT[a.type].base === "fork") {
      if (a.path === "coin") a.path = "power";
      if (a.path === "cookie") a.path = "speed";
      a.lvl = Math.min(a.lvl, MAXL);
    }
    a.fused = true;
    if (third) {
      a.spent += third.spent;
      a.lvl = 0;
      a.path = undefined; // pick Blend or Shredder
      shared.G.tw = shared.G.tw.filter((x) => x !== third);
    }
    if (a.type === "wheatfarm") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined; // pick Farming or Tractors
      a.wcd = a.tcd = a.swp = undefined;
    }
    if (a.type === "pepperwizard" || a.type === "breadvolcano" || a.type === "megarobot" || a.type === "snowglobe") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined;
    }
    if (a.type === "godthunder") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined;
      a.sw = undefined;
    }
    if (a.type === "antarctica") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined;
      a.sm = a.av = a.bg = a.hcd = undefined;
    }
    if (a.type === "annihilator") {
      // starts fresh on its own upgrade path
      a.lvl = 0;
      a.path = undefined; // pick Nuclear or Meltdown
      a.beam = a.reload = 0;
    }
    shared.G.tw = shared.G.tw.filter((x) => x !== near);
    snd(880, 0.3, "sawtooth", 0.06, 2);
    shared.G.shake = 0.6;
    celebrate(
      a,
      80,
      [auraColor(a), "#ffd740", "#fff"],
      TT[a.type].name.toUpperCase() + "!",
    );
  return true;
}
// Puts a gadget down if the spot is free and there are enough coins.
export function tryPlace(type: string, x: number, y: number, keep?: boolean, say?: boolean) {
  const T = TT[type],
    mats = matsFor(type);
  const cost = cheaper(T.cost, x, y, type);
  if (NET.role === "guest" && valid(x, y) && shared.G.coins >= cost) {
    netSend({ t: "cmd", c: "place", type, x, y });
    shared.G.place = keep && shared.G.coins >= T.cost ? shared.G.place : null;
    shared.G.sel = null;
    return true;
  }
  if (!valid(x, y) || shared.G.coins < cost || (mats && !hasMats(mats))) {
    snd(120, 0.08, "square", 0.03);
    buzz([20, 40, 20]);
    if (say)
      shared.G.fx.push({
        k: "txt",
        x,
        y,
        s: shared.G.coins < cost ? "Need more coins" : mats && valid(x, y) ? "Need " + matStr(mats) : "Not here",
        life: 0.9,
        max: 0.9,
      });
    return false;
  }
  shared.G.coins -= cost;
  if (mats) {
    for (const [k, n] of Object.entries(mats)) ST.mats[k] -= n;
    (ST.unlocked = ST.unlocked || {})[type] = 1;
    saveStats();
    shared.G.fx.push({ k: "big", s: "🔓 " + T.name + " is yours forever!", life: 2, max: 2 });
  }
  shared.G.tw.push({
    id: shared.G.nid++,
    type,
    x,
    y,
    lvl: 0,
    cd: 0,
    ang: 0,
    flash: 0,
    spent: cost,
    owner: shared.G.turn || 0,
  });
  if (perk("critbuy") && Math.random() < 0.2) {
    const back = Math.round(cost / 2),
      made = shared.G.tw[shared.G.tw.length - 1];
    shared.G.coins += back;
    made.spent -= back;
    shared.G.fx.push({ k: "txt", x, y: y - 40, s: "💥 CRIT! Half price", life: 1.4, max: 1.4 });
  }
  questTick("place");
  questTick("place_" + type);
  snd(520, 0.1, "triangle", 0.06, 1.4);
  buzz(15);
  shared.G.place = keep && shared.G.coins >= T.cost ? shared.G.place : null;
  shared.G.sel = null;
  return true;
}
shared.aim = null;
 // a finger placing the picked gadget on the board
shared.drag = null;
 // a finger dragging a gadget out of the shop
shop.addEventListener("pointerdown", (e) => {
  const b = (e as TapEvent).target.closest("button");
  if (!b || b.disabled || shared.G.paused || shared.G.over || e.pointerType === "mouse") return;
  shared.drag = {
    t: b.dataset.t,
    id: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    moved: false,
    lift: e.pointerType === "touch" ? LIFT : 0,
  };
});
addEventListener("pointermove", (e) => {
  if (!shared.drag || e.pointerId !== shared.drag.id) return;
  if (!shared.drag.moved) {
    if (Math.hypot(e.clientX - shared.drag.x, e.clientY - shared.drag.y) < 14) return;
    shared.drag.moved = true;
    shared.G.place = shared.drag.t;
    shared.G.sel = null;
  }
  shared.ptr = aimAt(e, shared.drag.lift);
});
