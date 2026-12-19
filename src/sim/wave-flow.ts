import {
  BAD_EVERY,
  H,
  HARD_GROWTH,
  HARD_HP,
  LATE_GROWTH,
  MOD_EVERY,
  NET,
  ST,
  SUPER_GROWTH,
  W,
  badWave,
  bankNote,
  checkUnlocks,
  grantMat,
  isSuper,
  later,
  lbSave,
  makeWave,
  moneyMult,
  netSend,
  payAll,
  payWin,
  perk,
  potWave,
  questMax,
  questTick,
  saveStats,
  shared,
  show,
  snd,
  st,
  winWave,
} from "../game";

export function startWave() {
  if (NET.role === "guest") return shared.G.running || shared.G.over ? 0 : netSend({ t: "cmd", c: "wave" });
  if (shared.G.running || shared.G.over || shared.G.paused || shared.G.modDue || shared.G.badDue) return;
  shared.G.wave++;
  if (shared.modeKey !== "sandbox") ST.played[shared.mapKey] = 1;
  shared.G.hpMul = HARD_HP + Math.max(0, shared.G.wave - 4) * HARD_GROWTH + Math.pow(Math.max(0, shared.G.wave - 20), 2) * LATE_GROWTH + (isSuper() ? Math.max(0, shared.G.wave - 30) * SUPER_GROWTH : 0);
  shared.G.queue = badWave(makeWave(shared.G.wave));
  shared.G.freeLeaks = 3;
  shared.G.spawnT = 0;
  shared.G.running = true;
  shared.G.fx.push({ k: "big", s: "Wave " + shared.G.wave, life: 1.4, max: 1.4 });
  snd(330, 0.12, "square", 0.05, 1.5);
}
export function endWave() {
  shared.G.running = false;
  if (shared.G.wave % MOD_EVERY === 0 && !(shared.modeKey === "bad" && ST.asc)) shared.G.modDue = shared.G.wave;
  potWave();
  if (shared.modeKey === "bad" && shared.G.wave % BAD_EVERY === 0) {
    shared.G.badDue = shared.G.wave;
    shared.G.badPicks = ST.asc && shared.G.wave % MOD_EVERY === 0 ? 2 : 1; // ascended: the good shop turns into a second bad pick
  }
  if (shared.G.mb && shared.G.mb.cookies && shared.modeKey !== "one") shared.G.lives += shared.G.mb.cookies;
  for (const t of shared.G.tw) t.stolen = 0; // any gadget a bandit ran off with comes home
  for (const t of shared.G.tw) {
    const s = st(t);
    if (!s.roundCoins) continue;
    const coins = Math.round(s.roundCoins * moneyMult());
    payAll(coins);
    shared.G.lives += s.roundCookies;
    shared.G.fx.push({ k: "txt", x: t.x, y: t.y - 30, s: "+$" + coins + (s.roundCookies ? " +" + s.roundCookies + " cookies" : ""), life: 1.5, max: 1.5 });
  }
  if (shared.modeKey !== "one" && shared.modeKey !== "sandbox") shared.G.lives += perk("restock");
  const lucky = perk("luckywave") && Math.random() < 0.25;
  if (lucky) shared.G.fx.push({ k: "big", s: "🌠 LUCKY WAVE! 5x bonus", life: 1.5, max: 1.5 });
  const bonus = (40 + shared.G.wave * 6) * (lucky ? 5 : 1);
  if (perk("interest")) {
    const n = Math.min(1000, Math.round(shared.G.coins * 0.03));
    if (n > 0) {
      payAll(n);
      shared.G.fx.push({ k: "txt", x: W / 2, y: H / 2 + 110, s: "📈 Interest +$" + n, life: 2, max: 2 });
    }
  }
  payAll(Math.round(bonus * moneyMult()));
  if (perk("waveCoins")) payAll(perk("waveCoins"));
  shared.G.fx.push({
    k: "big",
    s: "+" + Math.round(bonus * moneyMult()) + " bonus",
    life: 1.2,
    max: 1.2,
  });
  if ((!shared.G.pc || shared.modeKey === "coop") && lbSave(shared.modeKey, shared.mapKey, shared.G.wave))
    shared.G.fx.push({ k: "big", s: "🏆 New best: wave " + shared.G.wave, life: 1.6, max: 1.6 });
  if (shared.G.wave > shared.best && shared.modeKey !== "sandbox") {
    shared.best = shared.G.wave;
    try {
      localStorage.setItem("pantry-best", shared.best as unknown as string);
    } catch (e) {}
  }
  questTick("waves");
  questMax("reach", shared.G.wave);
  saveStats();
  checkUnlocks();
  if (shared.G.wave === 50 && isSuper() && !shared.G.wonSuper) {
    shared.G.wonSuper = true;
    for (let i = 0; i < 150; i++) {
      const an = Math.random() * 6.283,
        v = 100 + Math.random() * 500;
      shared.G.fx.push({ k: "drop", star: i % 2 === 0, x: W / 2, y: H / 2, vx: Math.cos(an) * v, vy: Math.sin(an) * v, c: ["#ffd740", "#ff5fd0", "#4dc3ff", "#5fe36a", "#ffffff"][i % 5], r: 4 + Math.random() * 5, life: 2, max: 2 });
    }
    snd(523, 0.6, "triangle", 0.1, 2);
    later(300, () => snd(784, 0.8, "triangle", 0.1, 2));
    const lost = Math.round(shared.G.lost || 0),
    stars = lost === 0 ? 3 : lost <= 20 ? 2 : 1;
  try {
    if (stars > (+localStorage.getItem("cookie-stars-super")! || 0)) localStorage.setItem("cookie-stars-super", stars as unknown as string);
  } catch (e) {}
  checkUnlocks();
  const prize = payWin("super");
  show("🏆 SUPER VICTORY!", "You beat the OMEGA boss! " + "⭐".repeat(stars) + " You lost " + lost + " cookies" + (stars === 3 ? ": PERFECT!" : ".") + bankNote(prize) + grantMat() + " Want to keep going?", "Keep going");
    return;
  }
  if (shared.G.wave === winWave() && !shared.G.won) {
    shared.G.won = true;
    const prize = payWin("clear");
    show(
      "Wave " + winWave() + " cleared",
      "The cookie jar is safe." + bankNote(prize) + grantMat() + " Waves keep getting nastier from here. Keep going?",
      "Keep going",
    );
    return;
  }
  if (shared.G.auto) shared.G.autoT = 1.2;
}
