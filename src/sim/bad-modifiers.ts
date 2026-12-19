import type { TapEvent, Thing } from "../types";
import {
  $,
  ET,
  NET,
  RARITIES,
  ST,
  autosave,
  modRecalc,
  shared,
  snd,
} from "../game";

// TWEAK ME: BAD MODIFIERS mode. Every BAD_EVERY waves you must pick a card that helps the gummies.
export const BAD_EVERY = 5;
export const BAD_CASH = 4; // how many times the cash you earn in this mode
const BAD_PAY = [1000, 3000, 8000, 25000]; // what you get paid for picking a Common, Rare, Epic or Legendary (at wave 5, more later)
const BADS: { r: number; name: string; desc: string; add?: Record<string, number>; cut?: Record<string, number>; [k: string]: any }[] = [
  // add new ones at the bottom, so saved games remember the right cards
  { r: 0, name: "Jogging Shoes", desc: "Gummies walk 15% faster", add: { walk: 0.15 } },
  { r: 0, name: "Second Breakfast", desc: "Gummies have 30% more health", add: { hp: 0.3 } },
  { r: 0, name: "Big Appetite", desc: "Gummies that get through eat 50% more cookies", add: { leak: 0.5 } },
  { r: 0, name: "Foggy Glasses", desc: "Your gadgets reach 10% less far", cut: { range: 0.1 } },
  { r: 1, name: "Gym Membership", desc: "Gummies have 80% more health", add: { hp: 0.8 } },
  { r: 1, name: "Roller Skates", desc: "Gummies walk 30% faster", add: { walk: 0.3 } },
  { r: 1, name: "Thief Convention", desc: "4 extra Gummy Thieves come EVERY wave", add: { thieves: 4 } },
  { r: 1, name: "Butterfingers", desc: "Your gadgets shoot 15% slower", cut: { speed: 0.15 } },
  { r: 2, name: "Protein Shake", desc: "Gummies have 2.5 times the health", add: { hp: 1.5 } },
  { r: 2, name: "Bandit Family", desc: "3 extra Gummy Bandits come EVERY wave to nick your gadgets", add: { bandits: 3 } },
  { r: 2, name: "Blunt Forks", desc: "Your gadgets hit 35% less hard", cut: { dmg: 0.35 } },
  { r: 3, name: "Evil Twin", desc: "Every boss brings an identical twin", add: { twin: 1 } },
  { r: 3, name: "Gummy God", desc: "Gummies have 5 TIMES the health", add: { hp: 4 } },
  { r: 3, name: "Rocket Boots", desc: "Gummies walk 70% faster", add: { walk: 0.7 } },
];
export const badSum = (k: string) => (shared.G && shared.G.bads ? shared.G.bads.reduce((n, i) => n + (BADS[i]?.add?.[k] || 0), 0) : 0);
export const badCut = (k: string) => (shared.G && shared.G.bads ? shared.G.bads.reduce((n, i) => n * (1 - (BADS[i]?.cut?.[k] || 0)), 1) : 1);
function badRoll() {
  const cards: any[] = [];
  while (cards.length < 3) {
    let x = Math.random() * 100,
      r = 0;
    while (r < 3 && x >= RARITIES[r].chance) x -= RARITIES[r++].chance;
    const pool = BADS.map((m, i) => i).filter((i) => BADS[i].r === r && !cards.includes(i));
    if (pool.length) cards.push(pool[Math.floor(Math.random() * pool.length)]);
  }
  return cards;
}
const badPay = (i: number) => Math.round(BAD_PAY[BADS[i].r] * Math.max(1, shared.G.badDue / BAD_EVERY) * (ST.asc ? 2 : 1));
export const badDlg = document.createElement("dialog");
badDlg.id = "badpick";
badDlg.style.cssText = "border:4px solid #7a0c0c;border-radius:20px;background:#2a1018;color:#fff;padding:16px;width:min(720px,94vw);max-height:92vh;text-align:center";
document.body.appendChild(badDlg);
let badWasPaused = false;
function openBadPick() {
  if (!shared.G.badCards) {
    shared.G.badCards = badRoll();
    autosave(); // saved, so closing the game doesn't get you new cards
  }
  badWasPaused = shared.G.paused;
  shared.G.paused = true;
  const own: Record<number, number> = {};
  for (const i of shared.G.bads || []) own[i] = (own[i] || 0) + 1;
  const have = Object.entries(own)
    .map(([i, n]) => BADS[i as any].name + (n > 1 ? " x" + n : ""))
    .join(" · ");
  const cards = shared.G.badCards
    .map((i: number) => {
      const m = BADS[i],
        R = RARITIES[m.r];
      return `<div style="flex:1 1 190px;border:4px solid ${R.color};border-radius:16px;padding:10px;background:#fff;color:#2b211b;display:flex;flex-direction:column;gap:6px"><b style="color:${R.color}">${R.icon} ${R.name.toUpperCase()}</b><b style="font-size:1.15em">${m.name}</b><span style="flex:1">${m.desc}</span><b style="color:#1f7a2f">You get $${badPay(i)}</b><button data-bad="${i}" style="border:3px solid #2b211b;border-radius:12px;padding:10px;font:inherit;font-weight:700;color:#fff;background:#c8102e;cursor:pointer">Pick this 😈</button></div>`;
    })
    .join("");
  badDlg.innerHTML = `<h2 style="margin:0 0 4px">😈 Choose your doom</h2><p style="margin:0 0 12px">You HAVE to pick one${(shared.G.badPicks || 1) > 1 ? " (and then another!)" : ""}. It helps the gummies forever.</p><div style="display:flex;gap:10px;flex-wrap:wrap">${cards}</div><p style="margin:12px 0 0"><small>${have ? "So far: " + have : "Nothing bad yet..."}</small></p>`;
  badDlg.showModal();
}
badDlg.addEventListener("cancel", (e) => e.preventDefault());
badDlg.addEventListener("click", (e) => {
  const b = (e as TapEvent).target.closest("button[data-bad]") as HTMLButtonElement;
  if (!b || !shared.G.badDue) return;
  const i = +b.dataset.bad!;
  shared.G.coins += badPay(i);
  (shared.G.bads = shared.G.bads || []).push(i);
  shared.G.badCards = null;
  modRecalc();
  badDlg.close();
  shared.G.paused = badWasPaused;
  if (--shared.G.badPicks > 0) {
    shared.G.paused = badWasPaused; // one more! every modifier is a bad one now
    snd(140, 0.6, "sawtooth", 0.08, 0.5);
    return openBadPick();
  }
  shared.G.badDue = 0;
  shared.G.badPicks = 0;
  snd(140, 0.6, "sawtooth", 0.08, 0.5);
  if (shared.G.auto && !shared.G.running && !shared.G.modDue) shared.G.autoT = 1.2;
  autosave();
});
export function badTick() {
  if (!shared.G.badDue || badDlg.open || shared.G.running || shared.G.paused || shared.G.over || NET.role === "guest" || !$("msg").hidden || document.querySelector("dialog[open]")) return;
  openBadPick();
}
// the extra gummies that bad modifiers send
export function badWave(q: Thing) {
  const last = q.length ? q[q.length - 1].at : 0;
  if (shared.G.mb.twin) for (const j of q.filter((j: Thing) => ET[j.type].boss)) for (let k = 0; k < shared.G.mb.twin; k++) q.push({ type: j.type, at: j.at + 1.5 * (k + 1) });
  for (let k = 0; k < shared.G.mb.thieves; k++) q.push({ type: "thief", at: (last * (k + 0.5)) / shared.G.mb.thieves });
  for (let k = 0; k < shared.G.mb.bandits; k++) q.push({ type: "bandit", at: (last * (k + 0.5)) / shared.G.mb.bandits });
  return q.sort((a: any, b: Thing) => a.at - b.at);
}
