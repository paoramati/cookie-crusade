// @ts-nocheck
import {
  ST,
  saveStats,
} from "../game";

// 🌳 SKILL TREE. Spend your cookie bank money on permanent powers.
// TWEAK ME: each path is a row of skills. You must buy them in order, bottom to top.
// perk names: startCoins, startCookies, money (extra coins from gummies), restock (cookies after each wave),
// rate (0.1 = shoot 10% faster), waveCoins (extra coins after each wave),
// dmg, range (0.1 = 10% more), discount (cheaper gadgets), milk (shorter Milk Flood wait), sell (better sell price)
export const SKILL_PATHS = [
  { id: "pow", name: "🦸 Powers", color: "#ff4f6d", nodes: [
    { name: "Mega Punch", icon: "👊", cost: 800, desc: "A button that punches the front gummy into next week (bosses lose a fifth of their health). Every 30 seconds", perk: { punch: 1 } },
    { name: "Meteor Call", icon: "☄️", cost: 2500, desc: "A button that drops meteors on every gummy on the map. Every 45 seconds", perk: { meteor: 1 } },
    { name: "Time Freeze", icon: "⏱️", cost: 7000, desc: "A button that freezes every gummy for 4 seconds. Every 60 seconds", perk: { freeze: 1 } },
    { name: "Tornado", icon: "🌪️", cost: 18000, desc: "A button that blows every gummy way back down the path. Every 90 seconds", perk: { tornado: 1 } },
  ] },
  { id: "rule", name: "🎭 Rules", color: "#ffd740", nodes: [
    { name: "Thief Alarm", icon: "🚨", cost: 800, desc: "Gummy Thieves can't steal a single coin from you", perk: { alarm: 1 } },
    { name: "No Regrets", icon: "♻️", cost: 2500, desc: "Selling a gadget gives you ALL your money back", perk: { sell: 0.3 } },
    { name: "Head Start", icon: "🎁", cost: 7000, desc: "Every new game starts with a free random Legendary modifier", perk: { headstart: 1 } },
    { name: "Second Chance", icon: "😇", cost: 18000, desc: "The first time the jar empties each game, it doesn't count. You get cookies back and keep going", perk: { second: 1 } },
  ] },
  { id: "pet", name: "🐾 Pets", color: "#5fe36a", nodes: [
    { name: "Biscuit", icon: "🐶", cost: 800, desc: "A dog who barks the front gummy backwards every 6 seconds", perk: { dog: 1 } },
    { name: "Sprinkles", icon: "🐱", cost: 2500, desc: "A cat who finds you coins every 8 seconds. Nobody asks where from", perk: { cat: 1 } },
    { name: "Admiral Quack", icon: "🦆", cost: 7000, desc: "A duck who drops an egg bomb on the toughest gummy every 5 seconds", perk: { duck: 1 } },
    { name: "Toasty", icon: "🐉", cost: 18000, desc: "A baby dragon who sets the 5 front gummies on fire every 10 seconds", perk: { babydragon: 1 } },
  ] },
  { id: "odd", name: "🤪 Weird", color: "#4db8ff", nodes: [
    { name: "Free Reroll", icon: "🎲", cost: 800, desc: "The first reroll in every modifier shop is free", perk: { freereroll: 1 } },
    { name: "Crit Gadgets", icon: "💥", cost: 2500, desc: "Every gadget you place has a 20% chance to be a CRIT and cost half price", perk: { critbuy: 1 } },
    { name: "Oops, Free", icon: "🙊", cost: 7000, desc: "Every upgrade has a 15% chance to be completely free", perk: { freeup: 1 } },
    { name: "Stage Fright", icon: "😰", cost: 18000, desc: "Bosses are shy and walk 25% slower", perk: { fright: 1 } },
  ] },
  { id: "def", name: "🛡️ Defence", color: "#c58bff", nodes: [
    { name: "Jar Lid", icon: "🫙", cost: 800, desc: "The first 3 gummies that escape each wave eat NOTHING", perk: { lid: 1 } },
    { name: "Fresh Batch", icon: "🥐", cost: 2500, desc: "Get 2 cookies back after every wave", perk: { restock: 2 } },
    { name: "Cookie Fortress", icon: "🏰", cost: 7000, desc: "Start every game with 40 more cookies", perk: { startCookies: 40 } },
    { name: "Iron Jar", icon: "🔒", cost: 18000, desc: "Gummies that escape eat 40% fewer cookies", perk: { ironjar: 1 } },
  ] },
  { id: "cmb", name: "🗡️ Combat", color: "#ff9d3d", nodes: [
    { name: "Boss Slayer", icon: "🗡️", cost: 800, desc: "Gadgets hit bosses 50% harder", perk: { slayer: 1 } },
    { name: "Armour Piercer", icon: "🔩", cost: 2500, desc: "Armour does nothing. Armoured gummies take full damage", perk: { pierce: 1 } },
    { name: "Executioner", icon: "🪓", cost: 7000, desc: "Any gummy (not bosses) that drops under 10% health just pops", perk: { exec: 1 } },
    { name: "Chain Reaction", icon: "💣", cost: 18000, desc: "Every 8th gummy you pop explodes and hurts its friends", perk: { boom: 2 } },
  ] },
  { id: "wlt", name: "🏦 Wealth", color: "#2ee6c8", nodes: [
    { name: "Sale Day", icon: "🏷️", cost: 800, desc: "All gadgets cost 10% less", perk: { discount: 0.1 } },
    { name: "Bounty Hunter", icon: "🎯", cost: 2500, desc: "Bosses pay 3 times the coins", perk: { bounty: 1 } },
    { name: "Interest", icon: "📈", cost: 7000, desc: "After every wave you earn 3% interest on your coins (up to $1000)", perk: { interest: 1 } },
    { name: "Cheap Fusions", icon: "🧬", cost: 18000, desc: "Fusions and Odysseys cost 40% less", perk: { fusecut: 1 } },
  ] },
  { id: "gam", name: "🎰 Gambler", color: "#ff7ad9", nodes: [
    { name: "Lottery Ticket", icon: "🎟️", cost: 800, desc: "Every gummy you pop has a 1 in 200 chance to win a jackpot of coins", perk: { lottery: 1 } },
    { name: "Half Price Rerolls", icon: "🎲", cost: 2500, desc: "Rerolls in the modifier shop cost half", perk: { cheapreroll: 1 } },
    { name: "Rare Finds", icon: "💎", cost: 7000, desc: "Modifier shops show way more Epics and Legendaries", perk: { rarefinds: 1 } },
    { name: "Lucky Wave", icon: "🌠", cost: 18000, desc: "Every wave has a 1 in 4 chance to pay a 5 times bonus", perk: { luckywave: 1 } },
  ] },
];
// the old skill tree was replaced: everything spent on it goes back in the bank, once
if (!ST.treeV2) {
  const paid = [100, 200, 400, 800, 1600, 3200, 6400];
  for (const id of ["eco", "jar", "atk", "spd", "smt"])
    paid.forEach((c, i) => {
      if (ST.skills[id + i]) {
        ST.bank = (ST.bank || 0) + c;
        delete ST.skills[id + i];
      }
    });
  ST.treeV2 = 1;
  saveStats();
}
