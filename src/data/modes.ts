import type { Segment } from "../types";
import type { ModeDef } from "../types";
import {
  MAPS,
  ST,
  shared,
} from "../game";

// TWEAK ME: game modes. coins and cookies you start with. hp and speed: 2 means double.
export const MODES: Record<string, ModeDef> = {
  easy: { name: "😊 Easy", about: "More coins and cookies, weaker gummies", coins: 700, cookies: 100, hp: 0.7, speed: 0.85 },
  normal: { name: "🍪 Normal", about: "The usual game", coins: 450, cookies: 50, hp: 1, speed: 1 },
  hard: { name: "🔥 Hard", about: "Fewer coins and cookies, tough fast gummies", coins: 400, cookies: 30, hp: 1.5, speed: 1.15 },
  one: { name: "☝️ One Cookie No More", about: "Just ONE cookie, and nothing can make more!", coins: 1400, cookies: 1, hp: 1, speed: 1 },
  sandbox: { name: "🏖️ Sandbox", about: "Endless coins and cookies. Try anything!", coins: 1e9, cookies: 999, hp: 1, speed: 1 },
  // TWEAK ME: co-op. Two players share the board and the cookie jar, but each has their own coins.
  coop: { name: "🤝 Co-op", about: "Play online with a friend! One of you makes a code, the other types it in. One board, one cookie jar, your own coins each.", coins: 450, cookies: 80, hp: 1.5, speed: 1.05 },
  // TWEAK ME: Boss Rush. Nothing but bosses! Clear wave 20 to win.
  bossrush: { name: "👑 Boss Rush", about: "Nothing but bosses, wave after wave! Lots of coins to start, but every boss that escapes eats a LOT of cookies. Clear wave 20 to win.", coins: 1500, cookies: 100, hp: 1, speed: 1 },
  // after you ASCEND, Easy and Normal go away and these two take their place
  annihilation: { name: "💀 Annihilation", about: "Only for ascended players. Brutal, fast, tough gummies and just 20 cookies. Pays a LOT.", coins: 350, cookies: 20, hp: 2.5, speed: 1.25 },
  impossible: { name: "☠️ Impossible", about: "Only for ascended players. Not meant to be beaten. 10 cookies, monstrous gummies. Pays a fortune.", coins: 300, cookies: 10, hp: 4, speed: 1.4 },
  bad: { name: "😈 Bad Modifiers", about: "FOUR TIMES the cash! But every 5 waves you have to pick a modifier that helps the gummies. The nastier it is, the more it pays.", coins: 1800, cookies: 50, hp: 1, speed: 1 },
  super: { name: "🌟 Super", about: "Tougher gummies, but you unlock tier 5 upgrades!", coins: 450, cookies: 50, hp: 1.6, speed: 1.1 },
};
shared.modeKey = "normal";

export const modeShown = (k: string) => (ST.asc ? k !== "easy" && k !== "normal" : k !== "annihilation" && k !== "impossible");
shared.coopOn = false;
 // true while playing online co-op (any game mode can be co-op)
export const leaveCoop = () => { if (shared.coopOn) { shared.coopOn = false; shared.modeKey = "coop"; } };
shared.mapKey = "kitchen";
shared.PATH = MAPS[shared.mapKey].path;

export const segs: Segment[] = [];
shared.PLEN = 0;
