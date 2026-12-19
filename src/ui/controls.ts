import {
  $,
  ET,
  NAMES,
  NET,
  audioInit,
  leaveCoop,
  mainMenu,
  milkFlood,
  mk,
  netClose,
  netSend,
  nextSpeed,
  reset,
  shared,
  startWave,
} from "../game";

// Restart takes two taps, so you can't wipe your game by accident.
let restartArm = 0;
$("restart").addEventListener("click", () => {
  const b = $("restart");
  if (performance.now() > restartArm) {
    restartArm = performance.now() + 2500;
    b.textContent = "Sure? Tap again";
    setTimeout(() => {
      if (performance.now() >= restartArm) b.textContent = "🔄 Restart";
    }, 2600);
    return;
  }
  restartArm = 0;
  b.textContent = "🔄 Restart";
  b.blur();
  netClose();
  leaveCoop();
  reset();
  shared.lastKey = "";
  mainMenu();
});
$("go").addEventListener("click", () => {
  audioInit();
  startWave();
});
// Sandbox only: choose which wave comes next. Any gummies on the board are cleared away.
function setNextWave(n: number) {
  if (shared.modeKey !== "sandbox" || shared.G.over || shared.G.paused || !Number.isFinite(n)) return;
  shared.G.wave = Math.max(1, Math.min(999, Math.round(n))) - 1;
  shared.G.running = false;
  shared.G.en = [];
  shared.G.add = [];
  shared.G.queue = [];
  shared.G.pr = [];
  shared.G.autoT = 0;
}
for (const b of $("jump").querySelectorAll<HTMLElement>("[data-jump]"))
  b.addEventListener("click", () => setNextWave(shared.G.wave + 1 + Number(b.dataset.jump)));
$("jumpto").addEventListener("click", () => {
  const answer = prompt("Which wave do you want next?", (shared.G.wave + 1) as unknown as string);
  if (answer && answer.trim()) setNextWave(Number(answer));
});
// Sandbox only: spawn any gummy or boss right now. You do not need to start a wave.
for (const k of Object.keys(ET)) {
  const o = document.createElement("option");
  o.value = k;
  o.textContent = (ET[k].boss ? "👑 " : "") + (NAMES[k] || ET[k].boss || k);
  $("spawnsel").append(o);
}
function spawnGummy(n: number) {
  if (shared.modeKey !== "sandbox" || shared.G.over || shared.G.paused) return;
  const type = $<HTMLButtonElement>("spawnsel").value;
  for (let i = 0; i < n; i++) shared.G.en.push(mk(type, i * 14));
  if (ET[type].boss) shared.G.fx.push({ k: "big", s: ET[type].boss + "!", life: 1.8, max: 1.8 });
}
$("spawnbtn").addEventListener("click", () => spawnGummy(1));
$("spawn10").addEventListener("click", () => spawnGummy(10));
$("superbtn").addEventListener("click", () => {
  if (shared.modeKey === "sandbox") shared.G.superOn = !shared.G.superOn;
  shared.lastKey = "";
});
$("milk").addEventListener("click", () => {
  audioInit();
  milkFlood();
});
addEventListener("keydown", (e) => {
  if (e.key === "m" || e.key === "M") milkFlood();
});
$("spd").addEventListener("click", () => {
  if (NET.role === "guest") return netSend({ t: "cmd", c: "speed" });
  shared.G.speed = nextSpeed();
});
$("auto").addEventListener("click", () => {
  if (NET.role === "guest") return netSend({ t: "cmd", c: "auto" });
  shared.G.auto = !shared.G.auto;
  if (shared.G.auto && !shared.G.running) shared.G.autoT = 0.6;
});
$("snd").addEventListener("click", () => {
  audioInit();
  shared.mute = !shared.mute;
});
