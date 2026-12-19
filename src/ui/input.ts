import type { TapEvent } from "../types";
import {
  KEYS,
  LIFT,
  NET,
  W,
  aimAt,
  audioInit,
  canFuseAny,
  cv,
  doFuse,
  fusePrice,
  netSend,
  openMenu,
  pick,
  shared,
  snd,
  startWave,
  toL,
  tryPlace,
} from "../game";

function endDrag(e: PointerEvent, cancelled: boolean) {
  if (!shared.drag || e.pointerId !== shared.drag.id) return;
  const d = shared.drag;
  shared.drag = null;
  if (!d.moved) return; // only a tap: the click handler does the rest
  shared.noClickUntil = performance.now() + 400;
  const p = cancelled ? null : aimAt(e, d.lift);
  shared.ptr = null;
  if (p) tryPlace(d.t, p.x, p.y, false, true);
  shared.G.place = null;
}
addEventListener("pointerup", (e) => endDrag(e, false));
addEventListener("pointercancel", (e) => endDrag(e, true));
cv.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") {
    if (shared.aim && e.pointerId === shared.aim.id) {
      if (!shared.aim.moved && Math.hypot(e.clientX - shared.aim.x, e.clientY - shared.aim.y) < 10) return;
      shared.aim.moved = true;
      shared.ptr = aimAt(e, LIFT);
    }
    return;
  }
  shared.ptr = toL(e);
});
function endAim(e: PointerEvent, cancelled: boolean) {
  if (!shared.aim || e.pointerId !== shared.aim.id) return;
  const a = shared.aim;
  shared.aim = null;
  // a quick tap places right under the finger; a slide places where the ghost is
  const p = cancelled ? null : a.moved ? shared.ptr : toL(e);
  shared.ptr = null;
  if (p && shared.G.place && !shared.G.paused) tryPlace(shared.G.place, p.x, p.y, false, true);
}
cv.addEventListener("pointerup", (e) => {
  if (e.pointerType === "touch") endAim(e, false);
});
cv.addEventListener("pointercancel", (e) => {
  if (e.pointerType === "touch") endAim(e, true);
});
cv.addEventListener("dblclick", (e) => {
  const p = toL(e as PointerEvent);
  if (shared.G.paused || shared.G.fusing || shared.G.place) return;
  const t = shared.G.tw.find((o) => Math.hypot(o.x - p.x, o.y - p.y) < 24);
  if (t) openMenu(t);
});
cv.addEventListener("pointerleave", (e) => {
  if (e.pointerType === "mouse") shared.ptr = null;
});
cv.addEventListener("pointerdown", (e) => {
  audioInit();
  const touch = e.pointerType === "touch";
  const p = toL(e as PointerEvent);
  if (!touch) shared.ptr = p;
  if (shared.G.paused) return;
  if (shared.G.place) {
    if (touch) {
      shared.aim = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      return;
    }
    tryPlace(shared.G.place, p.x, p.y, e.shiftKey);
    return;
  }
  let near = null;
  if (touch) {
    // fingers are fat: look further out, and take the closest gadget
    const reach = Math.max(24, 22 * (W / cv.getBoundingClientRect().width));
    let best = reach;
    for (const t of shared.G.tw) {
      const d = Math.hypot(t.x - p.x, t.y - p.y);
      if (d < best) {
        best = d;
        near = t;
      }
    }
  } else
    for (const t of shared.G.tw)
      if (Math.hypot(t.x - p.x, t.y - p.y) < 24) near = t;
  if (shared.G.fusing && shared.G.sel) {
    const a = shared.G.sel;
    if (NET.role === "guest") {
      if (near && canFuseAny(a, near) && shared.G.coins >= fusePrice(a, near)) netSend({ t: "cmd", c: "fuse", id: a.id, b: near.id });
      else snd(120, 0.08, "square", 0.03);
    } else doFuse(a, near!);
    shared.G.fusing = false;
    shared.lastKey = "";
    return;
  }
  shared.G.sel = near;
  shared.lastKey = "";
});
addEventListener("keydown", (e) => {
  if ((e as TapEvent).target.closest && (e as TapEvent).target.closest("button") && e.key === " ")
    return;
  const i = +e.key - 1;
  if (i >= 0 && i < KEYS.length) {
    audioInit();
    pick(KEYS[i]);
  }
  if (e.key === "Escape") {
    shared.G.fusing = false;
    shared.G.place = null;
    shared.G.sel = null;
  }
  if (e.key === " ") {
    e.preventDefault();
    audioInit();
    startWave();
  }
});
