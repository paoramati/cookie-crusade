// @ts-nocheck
import {
  NET,
  badTick,
  mainMenu,
  menuFire,
  modShopTick,
  netGuestTick,
  netSnap,
  potTick,
  powersUi,
  render,
  reset,
  shared,
  ui,
  update,
} from "../game";

reset();
mainMenu();
let last = performance.now();
function loop(n) {
  const dt = Math.min(0.05, (n - last) / 1000);
  last = n;
  if (NET.role === "guest") {
    if (!shared.G.paused) netGuestTick(dt);
  } else if (!shared.G.paused)
    for (let i = 0, t0 = performance.now(); i < shared.G.speed && !shared.G.paused && (i < 10 || performance.now() - t0 < 40); i++) {
      const who = shared.G.turn;
      update(dt);
      shared.G.turn = who;
    }
  if (NET.role === "host" && NET.ready && (NET.acc += dt) >= 0.066) {
    NET.acc = 0;
    netSnap();
  }
  badTick();
  modShopTick();
  potTick();
  menuFire(n);
  powersUi();
  render();
  ui();
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
