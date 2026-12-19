// @ts-nocheck
import {
  MODES,
  badDlg,
  modDlg,
  modRecalc,
  modRoll,
  perk,
  shared,
} from "../game";

export function reset() {
  shared.G = {
    coins: MODES[shared.modeKey].coins + (shared.modeKey === "sandbox" ? 0 : perk("startCoins")),
    lives: MODES[shared.modeKey].cookies + (shared.modeKey === "sandbox" ? 0 : perk("startCookies")),
    wave: 0,
    running: false,
    queue: [],
    spawnT: 0,
    en: [],
    add: [],
    tw: [],
    pr: [],
    fx: [],
    lava: [],
    orbs: [],
    waste: [],
    wheat: [],
    pud: [],
    ice: [],
    hail: [],
    bergs: [],
    trk: [],
    sel: null,
    place: null,
    speed: shared.G ? shared.G.speed : 1,
    auto: shared.G ? shared.G.auto : false,
    over: false,
    won: false,
    t: 0,
    shake: 0,
    nid: 0,
    autoT: 0,
    hpMul: 1,
    pcd: {},
    petcd: {},
    paused: false,
    mods: [],
    bads: [],
    mb: { dmg: 1, speed: 1, range: 1, coins: 1, walk: 1, boom: 0, hp: 1, leak: 1, thieves: 0, bandits: 0, twin: 0 },
  };
  if (perk("headstart") && shared.modeKey !== "sandbox") shared.G.mods.push(modRoll(3).i);
  modRecalc();
  if (modDlg.open) modDlg.close();
  if (badDlg.open) badDlg.close();
  // Co-op: two coin purses. G.coins always means the purse of whoever's turn it is.
  if (shared.coopOn) {
    shared.G.pc = [shared.G.coins, shared.G.coins];
    shared.G.turn = 0;
    Object.defineProperty(shared.G, "coins", {
      get() {
        return this.pc[this.turn];
      },
      set(v) {
        this.pc[this.turn] = v;
      },
      enumerable: true,
      configurable: true,
    });
  }
}
