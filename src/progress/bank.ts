import {
  MAPS,
  ST,
  shared,
} from "../game";

// TWEAK ME: the COOKIE BANK. You win money for clearing wave 30 (and wave 50 in Super mode).
// Harder maps pay more, harder modes pay more, and winning the same thing again pays less. Sandbox pays nothing.
export const WIN_PAY: Record<string, number> = { clear: 400, super: 1000 }; // starting prize for each kind of win
const MODE_PAY: Record<string, number> = { annihilation: 4, impossible: 6, easy: 0.5, normal: 1, hard: 2, one: 2.5, coop: 1.5, super: 3, bossrush: 2.5, sandbox: 0 }; // harder mode = bigger number
// ascended players get less money from One Cookie No More
export const modePay = () => MODE_PAY[shared.modeKey] * (ST.asc && shared.modeKey === "one" ? 0.4 : 1);
export const REPEAT_PAY = 0.5; // each time you repeat the same win, the prize is multiplied by this
export const MIN_PAY = 0.1; // ...but it never drops below this share of the prize
export function mapPay(key: string) {
  const m = MAPS[key],
    level = m.level || "";
  let x = (m.hp || 1) * Math.max(1, m.speed || 1) / Math.sqrt(m.coins || 1);
  if (level.startsWith("Easy")) x *= 0.8;
  if (level.startsWith("Hard")) x *= 1.3;
  return Math.max(0.6, x);
}
