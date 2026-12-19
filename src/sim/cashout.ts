import {
  $,
  H,
  NET,
  ST,
  W,
  ascMul,
  autosave,
  modePay,
  saveStats,
  shared,
  snd,
} from "../game";

// TWEAK ME: CASH OUT. After wave POT_AFTER a pot of bank money grows every wave. Cash out to keep it. Lose first and it's gone!
const POT_AFTER = 40;
const POT_GROW = 100; // wave 41 adds 100, wave 42 adds 200, wave 43 adds 300...
const CHECKPOINTS: Record<number, number> = { 20: 200, 30: 300, 50: 800 }; // bank money for beating these waves. This is safe, you keep it even if you lose.
export function potWave() {
  const pay = modePay();
  if (!pay || shared.G.pc || NET.role === "guest") return;
  shared.G.safe = shared.G.safe || {};
  if (CHECKPOINTS[shared.G.wave] && !shared.G.safe[shared.G.wave]) {
    shared.G.safe[shared.G.wave] = 1;
    const n = Math.round(CHECKPOINTS[shared.G.wave] * pay * ascMul());
    ST.bank = (ST.bank || 0) + n;
    saveStats();
    shared.G.fx.push({ k: "txt", x: W / 2, y: H / 2 + 50, s: "🏁 Checkpoint! +$" + n + " in your bank, safe forever", life: 3, max: 3 });
  }
  if (shared.G.wave > POT_AFTER && !shared.G.cashed) {
    shared.G.pot = (shared.G.pot || 0) + Math.round(POT_GROW * (shared.G.wave - POT_AFTER) * pay);
    shared.G.fx.push({ k: "txt", x: W / 2, y: H / 2 + 80, s: "💸 The pot grew to $" + shared.G.pot, life: 2, max: 2 });
  }
}
let cashArm = 0; // it takes two taps, so you can't cash out by accident
export function potTick() {
  const b = $<HTMLButtonElement>("cashout"),
    show = !!shared.G.pot && !shared.G.cashed && !shared.G.over;
  b.hidden = !show;
  if (!show) return;
  b.disabled = shared.G.running || shared.G.paused;
  const text = shared.G.running ? "💸 Pot: $" + shared.G.pot + " (survive the wave!)" : performance.now() < cashArm ? "Sure? The pot stops growing. Tap again!" : "💸 CASH OUT $" + shared.G.pot;
  if (b.textContent !== text) b.textContent = text;
}
$<HTMLButtonElement>("cashout").addEventListener("click", () => {
  if (!shared.G.pot || shared.G.cashed || shared.G.running || shared.G.over || shared.G.paused) return;
  if (performance.now() > cashArm) {
    cashArm = performance.now() + 3000;
    return;
  }
  cashArm = 0;
  shared.G.cashed = true;
  ST.bank = (ST.bank || 0) + shared.G.pot * ascMul();
  saveStats();
  shared.G.fx.push({ k: "big", s: "💰 CASHED OUT $" + shared.G.pot, life: 2.5, max: 2.5 });
  snd(880, 0.6, "triangle", 0.09, 2);
  shared.G.pot = 0;
  autosave();
});
