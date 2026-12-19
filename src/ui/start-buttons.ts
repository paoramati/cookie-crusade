import type { Tower } from "../types";
import {
  $,
  NET,
  audioInit,
  leaveCoop,
  loadMap,
  loadSave,
  mainMenu,
  modRecalc,
  netClose,
  netLobby,
  reset,
  shared,
} from "../game";

$("pickback").addEventListener("click", () => mainMenu());
$("cont").addEventListener("click", () => {
  const sv = loadSave();
  if (!sv) return;
  audioInit();
  shared.modeKey = sv.mode;
  loadMap(sv.map);
  reset();
  Object.assign(shared.G, { wave: sv.wave, coins: sv.coins, lives: sv.lives, superOn: sv.superOn, won: sv.won, wonSuper: sv.wonSuper, lost: sv.lost || 0, pot: sv.pot || 0, cashed: !!sv.cashed, safe: sv.safe || {}, usedSecond: !!sv.usedSecond, mods: sv.mods || [], modDue: sv.modDue || 0, modShop: sv.modShop || null, bads: sv.bads || [], badDue: sv.badDue || 0, badCards: sv.badCards || null, tw: sv.tw });
  modRecalc();
  if (shared.G.pc && Array.isArray(sv.pc)) {
    shared.G.pc = sv.pc;
    shared.G.turn = sv.turn || 0;
  }
  shared.G.nid = 1000 + Math.max(0, ...sv.tw.map((t: Tower) => t.id || 0));
  $("msg").hidden = true;
  shared.G.paused = false;
  shared.lastKey = "";
});
$("mb").addEventListener("click", () => {
  audioInit();
  if (shared.modeKey === "coop" && !shared.coopOn && !NET.role && !shared.G.over && !shared.G.wave && $("msg").classList.contains("main")) return netLobby();
  $("msg").hidden = true;
  if (shared.G.over) {
    netClose();
    leaveCoop();
    reset();
    shared.lastKey = "";
    mainMenu(); // pick a map for the next game
    return;
  }
  shared.G.paused = false;
  if (shared.G.won && shared.G.auto) shared.G.autoT = 1;
});
