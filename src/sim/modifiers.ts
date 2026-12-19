import type { TapEvent } from "../types";
import {
  $,
  NET,
  applyUps,
  autosave,
  badCut,
  badSum,
  perk,
  shared,
  snd,
  upLvl,
  upSecret,
} from "../game";

// TWEAK ME: the jar can only hold this many cookies (Sandbox has no limit).
export const MAX_COOKIES = 100;
// Auto-save: your base is remembered between waves, so you can close the game and come back.
// TWEAK ME: the MODIFIER SHOP. It opens every MOD_EVERY waves. Modifiers last forever and stack up.
export const MOD_EVERY = 10;
const MOD_REROLL = 300; // first reroll price (it doubles each time, and grows with the wave)
export const RARITIES = [
  // chance = how often it shows up (out of 100), price = what it costs at wave 10
  { name: "Common", icon: "⚪", color: "#8d99a6", chance: 55, price: 500 },
  { name: "Rare", icon: "🔵", color: "#2f7fe0", chance: 28, price: 1500 },
  { name: "Epic", icon: "🟣", color: "#9b3fe0", chance: 13, price: 4500 },
  { name: "Legendary", icon: "🟡", color: "#e3a300", chance: 4, price: 15000 },
];
const MODIFIERS: { r: number; name: string; desc: string; add?: Record<string, number>; [k: string]: any }[] = [
  // r = rarity (0 Common, 1 Rare, 2 Epic, 3 Legendary). add = what it changes. 0.15 means 15%.
  { r: 0, name: "Sharp Sprinkles", desc: "All gadgets hit 15% harder", add: { dmg: 0.15 } },
  { r: 0, name: "Coffee Break", desc: "All gadgets shoot 10% faster", add: { speed: 0.1 } },
  { r: 0, name: "Tall Chairs", desc: "All gadgets reach 8% further", add: { range: 0.08 } },
  { r: 0, name: "Tip Jar", desc: "You earn 15% more coins", add: { coins: 0.15 } },
  { r: 1, name: "Extra Spicy", desc: "All gadgets hit 40% harder", add: { dmg: 0.4 } },
  { r: 1, name: "Energy Drink", desc: "All gadgets shoot 25% faster", add: { speed: 0.25 } },
  { r: 1, name: "Binoculars", desc: "All gadgets reach 18% further", add: { range: 0.18 } },
  { r: 1, name: "Good Business", desc: "You earn 40% more coins", add: { coins: 0.4 } },
  { r: 1, name: "Sticky Floor", desc: "WEIRD: the floor is sticky, so gummies walk 12% slower", add: { slower: 0.12 } },
  { r: 2, name: "Grandma's Secret", desc: "All gadgets hit twice as hard", add: { dmg: 1 } },
  { r: 2, name: "Turbo Kitchen", desc: "All gadgets shoot 60% faster", add: { speed: 0.6 } },
  { r: 2, name: "Glass Cannon", desc: "CURSED: all gadgets hit 3 times as hard, BUT gummies walk 25% faster", add: { dmg: 2, faster: 0.25 } },
  { r: 2, name: "Exploding Gummies", desc: "WEIRD: every 15th gummy you pop explodes and hurts its friends", add: { boom: 1 } },
  { r: 3, name: "Chef of Legend", desc: "All gadgets hit 4 times as hard", add: { dmg: 3 } },
  { r: 3, name: "Time Warp", desc: "All gadgets shoot twice as fast AND reach 25% further", add: { speed: 1, range: 0.25 } },
  { r: 3, name: "Deal With The Gummy Devil", desc: "CURSED: hit 8 times as hard, BUT gummies walk 50% faster", add: { dmg: 7, faster: 0.5 } },
  { r: 3, name: "Golden Kitchen", desc: "You earn 3 times the coins", add: { coins: 2 } },
  // (add new ones at the bottom, so saved games remember the right cards)
  { r: 0, name: "Lucky Spoon", desc: "Every hit has a 5% chance to be a CRIT that does 5 times the damage", add: { crit: 0.05 } },
  { r: 0, name: "Spare Cookie", desc: "You get 3 cookies back at the end of every wave", add: { cookies: 3 } },
  { r: 0, name: "Chewing Gum", desc: "WEIRD: there is gum on the path, so gummies walk 6% slower", add: { slower: 0.06 } },
  { r: 0, name: "Too Much Sugar", desc: "CURSED: gadgets shoot 30% faster, BUT gummies walk 10% faster", add: { speed: 0.3, faster: 0.1 } },
  { r: 1, name: "Four Leaf Waffle", desc: "Every hit has a 12% chance to be a CRIT that does 5 times the damage", add: { crit: 0.12 } },
  { r: 1, name: "Cookie Farm", desc: "You get 10 cookies back at the end of every wave", add: { cookies: 10 } },
  { r: 1, name: "Sniper Goggles", desc: "All gadgets reach 25% further and hit 15% harder", add: { range: 0.25, dmg: 0.15 } },
  { r: 1, name: "Dodgy Loan", desc: "CURSED: earn twice the coins, BUT gummies walk 20% faster", add: { coins: 1, faster: 0.2 } },
  { r: 2, name: "Loaded Dice", desc: "Every hit has a 25% chance to be a CRIT that does 5 times the damage", add: { crit: 0.25 } },
  { r: 2, name: "Infinite Jar", desc: "You get 30 cookies back at the end of every wave", add: { cookies: 30 } },
  { r: 2, name: "Quicksand", desc: "WEIRD: the path is quicksand, so gummies walk 25% slower", add: { slower: 0.25 } },
  { r: 2, name: "Fireworks Factory", desc: "WEIRD: gummies explode 3 times as often as with Exploding Gummies", add: { boom: 3 } },
  { r: 2, name: "Bank Manager", desc: "You earn twice the coins", add: { coins: 1 } },
  { r: 3, name: "Main Character", desc: "Hit twice as hard, shoot 50% faster, reach 25% further, earn 50% more", add: { dmg: 1, speed: 0.5, range: 0.25, coins: 0.5 } },
  { r: 3, name: "Plot Armour", desc: "You get 100 cookies back at the end of every wave", add: { cookies: 100 } },
  { r: 3, name: "Everything Is A Crit", desc: "Every hit has a 60% chance to be a CRIT that does 5 times the damage", add: { crit: 0.6 } },
  { r: 3, name: "Caffeine Overdose", desc: "CURSED: shoot 4 times as fast, BUT gummies walk 40% faster", add: { speed: 3, faster: 0.4 } },
  { r: 3, name: "Nuclear Popcorn", desc: "WEIRD: nearly every second gummy you pop EXPLODES", add: { boom: 7 } },
];
const modSum = (k: string) => (shared.G && shared.G.mods ? shared.G.mods.reduce((n, i) => n + (MODIFIERS[i as any]?.add![k] || 0), 0) : 0);
export function modRecalc() {
  shared.G.mb = {
    dmg: (1 + modSum("dmg")) * badCut("dmg"),
    speed: (1 + modSum("speed")) * badCut("speed"),
    range: (1 + modSum("range")) * badCut("range"),
    hp: 1 + badSum("hp"),
    leak: 1 + badSum("leak"),
    thieves: badSum("thieves"),
    bandits: badSum("bandits"),
    twin: badSum("twin"),
    coins: 1 + modSum("coins"),
    walk: (1 + modSum("faster") + badSum("walk")) * Math.max(0.5, 1 - modSum("slower")),
    boom: modSum("boom") + perk("boom"),
    crit: Math.min(0.9, modSum("crit")),
    cookies: modSum("cookies"),
  };
  applyUps(shared.G.mb);
}
export function modRoll(force?: number) {
  const L = upLvl("luck"),
    R = perk("rarefinds") ? 1 : 0,
    odds = [RARITIES[0].chance - 3 * L - 12 * R, RARITIES[1].chance, RARITIES[2].chance + 2 * L + 6 * R, RARITIES[3].chance + L + 6 * R];
  let x = Math.random() * 100,
    r = 0;
  while (r < 3 && x >= odds[r]) x -= odds[r++];
  if (force !== undefined) r = force;
  const pool = MODIFIERS.map((m, i) => i).filter((i) => MODIFIERS[i as any].r === r);
  return { i: pool[Math.floor(Math.random() * pool.length)], sold: false };
}
const modScale = () => Math.max(1, shared.G.modDue / MOD_EVERY);
const modPrice = (i: number) => Math.round(RARITIES[MODIFIERS[i as any].r].price * modScale());
const rerollPrice = () => Math.round(rerollPrice0() * (perk("cheapreroll") ? 0.5 : 1));
const rerollPrice0 = () => (perk("freereroll") ? (shared.G.modShop.rerolls ? Math.round(MOD_REROLL * modScale() * Math.pow(2, shared.G.modShop.rerolls - 1)) : 0) : Math.round(MOD_REROLL * modScale() * Math.pow(2, shared.G.modShop.rerolls)));
export const modDlg = document.createElement("dialog");
modDlg.id = "modshop";
modDlg.style.cssText = "border:4px solid #2b211b;border-radius:20px;background:#fff8ea;color:#2b211b;padding:16px;width:min(720px,94vw);max-height:92vh;text-align:center";
document.body.appendChild(modDlg);
let modWasPaused = false;
function drawModShop() {
  const btn = "border:3px solid #2b211b;border-radius:12px;padding:10px 14px;font:inherit;font-weight:700;color:#2b211b;background:#ffd740;cursor:pointer";
  const picked = shared.G.modShop.cards.some((c: any) => c.sold); // you only get ONE each time
  const cards: any[] = shared.G.modShop.cards
    .map((c: any, n: number) => {
      const m = MODIFIERS[c.i],
        R = RARITIES[m.r],
        can = !picked && shared.G.coins >= modPrice(c.i);
      return `<div style="flex:1 1 190px;border:4px solid ${R.color};border-radius:16px;padding:10px;background:#fff;display:flex;flex-direction:column;gap:6px;opacity:${picked && !c.sold ? 0.4 : 1}"><b style="color:${R.color}">${R.icon} ${R.name.toUpperCase()}</b><b style="font-size:1.15em">${m.name}</b><span style="flex:1">${m.desc}</span><button data-buy="${n}" style="${btn};opacity:${can ? 1 : 0.5}" ${can ? "" : "disabled"}>${c.sold ? "Got it! ✔" : picked ? "Only one!" : "Buy $" + modPrice(c.i)}</button></div>`;
    })
    .join("");
  const own: Record<number, number> = {};
  for (const i of shared.G.mods || []) own[i] = (own[i] || 0) + 1;
  const have = Object.entries(own)
    .map(([i, n]) => RARITIES[MODIFIERS[i as any].r].icon + " " + MODIFIERS[i as any].name + (n > 1 ? " x" + n : ""))
    .join(" · ");
  modDlg.innerHTML = `<h2 style="margin:0 0 4px">🎁 Modifier Shop</h2><p style="margin:0 0 12px">Coins: <b>$${Math.floor(shared.G.coins)}</b>. ${picked ? "You picked one! The shop is closing..." : "Pick ONE. You keep it forever. Not happy with the cards? Reroll first."}</p><div style="display:flex;gap:10px;flex-wrap:wrap">${cards}</div><p style="margin:12px 0"><small>${have ? "You have: " + have : "You have no modifiers yet."}</small></p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><button data-reroll style="${btn};opacity:${!picked && shared.G.coins >= rerollPrice() ? 1 : 0.5}" ${!picked && shared.G.coins >= rerollPrice() ? "" : "disabled"}>🎲 Reroll $${rerollPrice()}</button><button data-done style="${btn};background:#5fe36a">${picked ? "Continue ▶" : "Skip ▶"}</button></div>`;
}
function openModShop() {
  if (!shared.G.modShop) shared.G.modShop = { rerolls: 0, cards: [modRoll(upSecret("luck") ? 3 : undefined), modRoll(), modRoll()] };
  modWasPaused = shared.G.paused;
  shared.G.paused = true;
  drawModShop();
  modDlg.showModal();
}
modDlg.addEventListener("cancel", (e) => e.preventDefault()); // Esc must not throw the shop away by accident
modDlg.addEventListener("click", (e) => {
  const b = (e as TapEvent).target.closest("button");
  if (!b || b.disabled || !shared.G.modShop) return;
  if (b.dataset.buy !== undefined) {
    const c = shared.G.modShop.cards[b.dataset.buy];
    if (shared.G.modShop.cards.some((x: any) => x.sold) || shared.G.coins < modPrice(c.i)) return;
    shared.G.coins -= modPrice(c.i);
    c.sold = true;
    setTimeout(() => {
      if (modDlg.open && shared.G.modShop && shared.G.modShop.cards.some((x: any) => x.sold)) modDlg.querySelector<HTMLButtonElement>("[data-done]")!.click();
    }, 1600);
    (shared.G.mods = shared.G.mods || []).push(c.i);
    modRecalc();
    snd(660, 0.25, "triangle", 0.07, 2);
  } else if (b.dataset.reroll !== undefined) {
    if (shared.G.modShop.cards.some((x: any) => x.sold) || shared.G.coins < rerollPrice()) return;
    shared.G.coins -= rerollPrice();
    shared.G.modShop.rerolls++;
    shared.G.modShop.cards = [modRoll(upSecret("luck") ? 3 : undefined), modRoll(), modRoll()];
    snd(440, 0.2, "square", 0.05, 1.5);
  } else if (b.dataset.done !== undefined) {
    shared.G.modDue = 0;
    shared.G.modShop = null;
    modDlg.close();
    shared.G.paused = modWasPaused;
    if (shared.G.auto && !shared.G.running) shared.G.autoT = 1.2;
    autosave();
    return;
  }
  autosave();
  drawModShop();
});
// opens the shop once the wave is over and no other message is on screen
export function modShopTick() {
  if (!shared.G.modDue || modDlg.open || shared.G.running || shared.G.paused || shared.G.over || NET.role === "guest" || !$("msg").hidden || document.querySelector("dialog[open]")) return;
  openModShop();
}
