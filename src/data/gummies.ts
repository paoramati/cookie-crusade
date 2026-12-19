import type { Gummy } from "../types";
// TWEAK ME: gummy stats. hp = toughness, spd = speed, bounty = coins when popped, leak = cookies lost if it escapes.
export const ET: Record<string, Gummy> = {
  red: { hp: 1, spd: 62, r: 11, col: "#e2453c", bounty: 1, leak: 1 },
  // TWEAK ME: the Test Gummy. It is only in Sandbox. A million health, very slow, and it never eats cookies.
  dummy: { hp: 1000000, spd: 12, r: 18, col: "#9aa0a6", bounty: 0, leak: 0 },
  orange: {
    hp: 1,
    spd: 200,
    r: 10,
    col: "#f39a2b",
    bounty: 2,
    leak: 1,
  },
  green: { hp: 4, spd: 55, r: 13, col: "#46b35a", bounty: 3, leak: 2 },
  purple: {
    hp: 3,
    spd: 72,
    r: 13,
    col: "#8e5bd6",
    bounty: 3,
    leak: 3,
    split: "red",
    n: 3,
  },
  jaw: {
    hp: 22,
    spd: 38,
    r: 16,
    col: "#4f9be6",
    bounty: 8,
    leak: 5,
    armor: 1,
    noslow: 1,
    split: "green",
    n: 2,
  },
  sour: {
    hp: 6,
    spd: 60,
    r: 13,
    col: "#c8e620",
    bounty: 5,
    leak: 3,
    regen: 0.8, // health it grows back every second
  },
  zoom: { hp: 2, spd: 165, r: 8, col: "#ffe135", bounty: 3, leak: 1 },
  rainbow: {
    hp: 7,
    spd: 70,
    r: 14,
    col: "#ff5fa2",
    bounty: 5,
    leak: 4,
    split: "orange",
    n: 4,
  },
  // TWEAK ME: late game monster gummies.
  iron: { hp: 130, spd: 34, r: 18, col: "#7d8794", bounty: 30, leak: 10, armor: 1 },
  flash: { hp: 55, spd: 150, r: 11, col: "#35e0ff", bounty: 20, leak: 6, noslow: 1 },
  mama: { hp: 220, spd: 28, r: 23, col: "#b0306f", bounty: 45, leak: 14, split: "bear", n: 3 },
  diamond: { hp: 450, spd: 30, r: 21, col: "#9ff3ff", bounty: 80, leak: 18, armor: 1, noslow: 1 },
  king: { boss: "Gummy King", hp: 2500, spd: 20, r: 36, col: "#3b1d63", bounty: 600, leak: 30, armor: 1, noslow: 1, regen: 15, split: "diamond", n: 3 },
  bear: {
    hp: 45,
    spd: 30,
    r: 20,
    col: "#a8622d",
    bounty: 14,
    leak: 8,
  },
  boss: {
    boss: "Jelly Boss",
    hp: 320,
    spd: 24,
    r: 30,
    col: "#d6336c",
    bounty: 120,
    leak: 30,
    armor: 1,
    noslow: 1,
    split: "jaw",
    n: 4,
  },
  // TWEAK ME: more bosses. every = seconds between uses of their special power.
  queen: {
    hp: 320,
    spd: 22,
    r: 31,
    col: "#5fc92e",
    bounty: 140,
    leak: 30,
    split: "purple",
    n: 5,
    boss: "Slime Queen",
    every: 3.5,
  },
  wizard: {
    hp: 280,
    spd: 24,
    r: 28,
    col: "#5b3fd1",
    bounty: 160,
    leak: 30,
    noslow: 1,
    boss: "Gummy Wizard",
    every: 5,
    jump: 70,
  },
  dragon: {
    hp: 360,
    spd: 21,
    r: 33,
    col: "#d9481c",
    bounty: 200,
    leak: 40,
    armor: 1,
    boss: "Bubble Dragon",
    every: 7,
    shield: 1.5,
  },
// TWEAK ME: the Gummy Bandit. Every 7th wave one runs in and steals a gadget. Pop it to get the gadget back!
bandit: { hp: 30, spd: 75, r: 14, col: "#7a4fb5", bounty: 40, leak: 3, bandit: 1 },
// TWEAK ME: the Gummy Thief. It steals your coins as it walks. Pop it to get them all back. If it reaches the jar, they are gone!
thief: { hp: 45, spd: 58, r: 14, col: "#2e9e5b", bounty: 30, leak: 2, thief: 1 },
// TWEAK ME: INSANE gummies. They show up in Super mode and Sandbox from wave 20.
phantom: { hp: 900, spd: 58, r: 17, col: "#9aa5ff", bounty: 150, leak: 15, insane: 1, every: 4, shield: 1.2 }, // goes ghost: nothing can hurt it
glitch: { hp: 700, spd: 110, r: 13, col: "#1fff9c", bounty: 130, leak: 12, insane: 1, noslow: 1, every: 3, jump: 120 }, // teleports forward
titan: { hp: 5000, spd: 21, r: 44, col: "#4a4f66", bounty: 700, leak: 60, insane: 1, armor: 1, noslow: 1, regen: 25, split: "iron", n: 4 },
hydra: { hp: 3000, spd: 26, r: 30, col: "#c21f8f", bounty: 400, leak: 40, insane: 1, armor: 1, split: "mama", n: 3 },
// the final boss of Super mode (wave 50). Every few seconds it shields, teleports and calls ghosts.
omega: { hp: 12000, spd: 17, r: 48, col: "#3a1070", bounty: 5000, leak: 100, insane: 1, boss: "OMEGA", armor: 1, noslow: 1, regen: 30, every: 5, shield: 2, jump: 80, split: "hydra", n: 3 },
};
// TWEAK ME: which boss shows up at wave 10, 20, 30 and 40. Then it starts again.
export const BOSSES = ["boss", "queen", "wizard", "dragon"];
// TWEAK ME: the first boss (wave 10) is weaker than later ones.
export const FIRST_BOSS_HP = 0.45; // 0.45 means 45% of normal toughness
export const FIRST_BOSS_LEAK = 20; // cookies the first boss steals if it escapes
export const FIRST_BOSS_BABIES = 2; // jaws that jump out when it pops
