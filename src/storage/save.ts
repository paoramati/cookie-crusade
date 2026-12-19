// @ts-nocheck
import {
  $,
  MAPS,
  MODES,
  forgeUi,
  shared,
} from "../game";

const SAVE_KEY = "cookie-crusade-save";
export function autosave() {
  if (!shared.G || shared.G.running || shared.G.over || (!shared.G.wave && !shared.G.tw.length) || shared.G.pc) return;
  try {
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify({ v: 1, mode: shared.modeKey, map: shared.mapKey, wave: shared.G.wave, coins: shared.G.coins, pc: shared.G.pc, turn: shared.G.turn, lives: shared.G.lives, superOn: !!shared.G.superOn, won: !!shared.G.won, wonSuper: !!shared.G.wonSuper, lost: shared.G.lost || 0, pot: shared.G.pot, cashed: shared.G.cashed, safe: shared.G.safe, usedSecond: shared.G.usedSecond, mods: shared.G.mods, modDue: shared.G.modDue, modShop: shared.G.modShop, bads: shared.G.bads, badDue: shared.G.badDue, badCards: shared.G.badCards, tw: shared.G.tw }, (k, v) => (k === "sub" ? undefined : v)),
    );
  } catch (e) {}
}
export function clearSave() {
  try {
    localStorage.removeItem(SAVE_KEY);
  } catch (e) {}
}
export function loadSave() {
  try {
    const sv = JSON.parse(localStorage.getItem(SAVE_KEY));
    return sv && sv.v === 1 && Array.isArray(sv.tw) && MODES[sv.mode] && sv.mode !== "coop" && MAPS[sv.map] ? sv : null;
  } catch (e) {
    return null;
  }
}
// the best star score in Super mode
export function starNote() {
  if (shared.modeKey !== "super") return "";
  try {
    const n = +localStorage.getItem("cookie-stars-super") || 0;
    return n ? "  Best: " + "⭐".repeat(n) : "";
  } catch (e) {
    return "";
  }
}
export function refreshContinue() {
  forgeUi();
  const sv = loadSave();
  $("cont").hidden = !sv;
  if (sv) $("cont").textContent = "▶ Continue: wave " + sv.wave + " (" + MODES[sv.mode].name + ", " + MAPS[sv.map].name + ")";
}
