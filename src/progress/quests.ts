import {
  MIN_PAY,
  NET,
  REPEAT_PAY,
  ST,
  WIN_PAY,
  ascMul,
  mapPay,
  modePay,
  netSend,
  saveStats,
  shared,
  snd,
} from "../game";

// 📅 DAILY QUESTS. Three new quests every day. Finish one to win money for the cookie bank.
// TWEAK ME: the quest list. text = what to do ({n} becomes the goal), goal = how many, pay = bank money for finishing.
export const QUESTS: Record<string, { text: string; goal: number; pay: number }> = {
  kills: { text: "Pop {n} gummies", goal: 200, pay: 60 },
  waves: { text: "Beat {n} waves", goal: 8, pay: 60 },
  combos: { text: "Make {n} element combos", goal: 10, pay: 80 },
  fuses: { text: "Fuse {n} gadgets", goal: 2, pay: 80 },
  place: { text: "Place {n} gadgets", goal: 15, pay: 40 },
  bandit: { text: "Pop {n} Gummy Bandit", goal: 1, pay: 100 },
  boss: { text: "Pop {n} boss", goal: 1, pay: 120 },
  upgrades: { text: "Upgrade gadgets {n} times", goal: 12, pay: 50 },
  milks: { text: "Use Milk Flood {n} times", goal: 3, pay: 50 },
  reach: { text: "Reach wave {n} in one game", goal: 15, pay: 90 },
  kill_jaw: { text: "Pop {n} Jawbreakers", goal: 10, pay: 70 },
  kill_rainbow: { text: "Pop {n} Rainbow gummies", goal: 15, pay: 60 },
  kill_sour: { text: "Pop {n} Sour gummies", goal: 20, pay: 50 },
  kill_bear: { text: "Pop {n} Bears", goal: 8, pay: 60 },
  place_bakery: { text: "Place {n} Bakeries", goal: 3, pay: 50 },
  place_micro: { text: "Place {n} Microwaves", goal: 3, pay: 60 },
};
const QUESTS_PER_DAY = 3; // TWEAK ME: how many quests each day
export const questText = (id: string) => QUESTS[id].text.replace("{n}", QUESTS[id].goal as unknown as string);
// today's quests. A new day brings new quests (the same ones for everybody on that day).
export function dailyQuests() {
  const d = new Date(),
    day = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
  if (!ST.daily || ST.daily.day !== day) {
    let sd = 7;
    for (const ch of day) sd = (sd * 31 + ch.charCodeAt(0)) % 233280;
    const pool = Object.keys(QUESTS),
      ids = [];
    while (ids.length < QUESTS_PER_DAY && pool.length) {
      sd = (sd * 9301 + 49297) % 233280;
      ids.push(pool.splice(Math.floor((sd / 233280) * pool.length), 1)[0]);
    }
    ST.daily = { day, ids, prog: {}, done: {} };
    saveStats();
  }
  return ST.daily;
}
export function questTick(id: string, n = 1) {
  if (shared.modeKey === "sandbox" || NET.role === "guest") return;
  const dq = dailyQuests();
  if (!dq.ids.includes(id) || dq.done[id]) return;
  dq.prog[id] = (dq.prog[id] || 0) + n;
  if (dq.prog[id] < QUESTS[id].goal) return;
  dq.done[id] = 1;
  ST.bank = (ST.bank || 0) + QUESTS[id].pay * ascMul();
  saveStats();
  shared.G.fx.push({ k: "big", s: "📅 QUEST DONE! +$" + QUESTS[id].pay + " for the bank", life: 2.2, max: 2.2 });
  snd(880, 0.3, "triangle", 0.07, 1.5);
}
// for quests like "reach wave 15": the best number so far, not a running count
export function questMax(id: string, v: number) {
  if (shared.modeKey === "sandbox" || NET.role === "guest") return;
  const dq = dailyQuests(),
    n = v - (dq.prog[id] || 0);
  if (n > 0) questTick(id, n);
}
// pay for a win and say how much. Returns the coins won (0 in Sandbox).
export function payWin(kind: string) {
  const pay = modePay();
  if (!pay || shared.G.pc && NET.role === "guest") return 0;
  const id = shared.modeKey + "|" + shared.mapKey + "|" + kind,
    times = ST.done[id] || 0,
    amount = Math.max(1, Math.round(WIN_PAY[kind] * mapPay(shared.mapKey) * pay * Math.max(MIN_PAY, Math.pow(REPEAT_PAY, times)) * ascMul()));
  ST.done[id] = times + 1;
  ST.bank = (ST.bank || 0) + amount;
  saveStats();
  if (shared.G.pc && NET.role === "host") netSend({ t: "pay", id, amount }); // player 2 gets paid too
  return amount;
}
export const bankNote = (n: number, times?: number) => (n ? " 🏦 You won $" + n + " for the cookie bank!" : "");
