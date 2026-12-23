import type { TapEvent, Tower } from "../types";
import {
  $,
  AIM_NAMES,
  KEYS,
  PLAYER,
  ST,
  TT,
  W,
  audioInit,
  castleTaken,
  cheaper,
  cheapest,
  comboNote,
  cv,
  drawPeek,
  drawTower,
  hasMats,
  isBigFreezer,
  isBigMicro,
  isBigPepper,
  isBigToaster,
  isCastle,
  matStr,
  matsFor,
  maxLvl,
  me,
  mixOf,
  modeRules,
  noCookies,
  odysseyOk,
  odysseyPrice,
  pathsOf,
  sellArm,
  sellRate,
  shared,
  st,
  statList,
  upCost,
  upDesc,
  upNames,
  TRIPLES,
} from "../game";

// ---------- UI
export const shop = $("shop");
shop.innerHTML = KEYS.map(
  (k, i) =>
    `<button data-t="${k}" title="${TT[k].desc} (key ${i + 1})"><canvas width="104" height="104"></canvas>${TT[k].name}<small>${TT[k].desc}</small><span class="p">$${TT[k].cost}</span></button>`,
).join("");
shop.insertAdjacentHTML("beforeend", `<button data-t="immobilizer" hidden title="${TT.immobilizer.desc}"><canvas width="104" height="104"></canvas>${TT.immobilizer.name}<small>${TT.immobilizer.desc}</small><span class="p"></span></button>`);
const shopBtns = [...shop.querySelectorAll("button")];
for (const b of shopBtns) {
  const c = b.querySelector("canvas")!.getContext("2d")!;
  c.scale(2, 2);
  drawTower(c, b.dataset.t!, 0, -0.6, 26, 24, true);
}
export function pick(k: string) {
  if (!shared.G || shared.G.over) return;
  shared.G.place = shared.G.place === k ? null : k;
  shared.G.sel = null;
}
shared.noClickUntil = 0;
 // ignore the click that follows a drag
shop.addEventListener("click", (e) => {
  if (performance.now() < shared.noClickUntil) return;
  const b = (e as TapEvent).target.closest("button");
  if (b) {
    audioInit();
    pick(b.dataset.t!);
  }
});
shared.lastKey = "";

export function ui() {
  // While a gadget is picked, the board takes the finger for aiming instead of scrolling.
  const ta = shared.G.place ? "none" : "";
  if (cv.style.touchAction !== ta) cv.style.touchAction = ta;
  modeRules();
  const endless = shared.modeKey === "sandbox";
  $("lives").textContent = (endless ? "∞" : Math.max(0, shared.G.lives)) as string;
  $("coins").textContent = (endless ? "∞" : Math.floor(shared.G.coins)) as string;
  $("who").hidden = !shared.G.pc;
  if (shared.G.pc) {
    const w = $("who");
    w.style.borderColor = PLAYER[me()].c;
    w.textContent = PLAYER[me()].e + " You are " + PLAYER[me()].name + " · friend has $" + Math.floor(shared.G.pc[1 - me()]);
  }
  $("wave").textContent = shared.G.wave as unknown as string;
  $("best").textContent = shared.best as unknown as string;
  for (const b of shopBtns) {
    // the shop shows the price after a Fiery Forge discount
    const cost = cheaper(TT[b.dataset.t!].cost, -9999, -9999, b.dataset.t),
      need = matsFor(b.dataset.t!),
      label = b.querySelector(".p"),
      text = "$" + cost + (need ? " + " + matStr(need) : "");
    if (TT[b.dataset.t!].mats && b.hidden !== !ST.asc) b.hidden = !ST.asc;
    if (label!.textContent !== text) label!.textContent = text;
    b.disabled = <boolean>(shared.G.coins < cost || (need && !hasMats(need))) && shared.G.place !== b.dataset.t;
    b.classList.toggle("on", shared.G.place === b.dataset.t);
  }
  const go = $<HTMLButtonElement>("go");
  go.disabled = shared.G.running || shared.G.over;
  go.textContent = shared.G.running
    ? "Wave " + shared.G.wave + " in progress"
    : "Start wave " + (shared.G.wave + 1);
  $("jump").hidden = !endless;
  $("superbtn").textContent = "🌟 Super powers: " + (shared.G.superOn ? "ON" : "Off");
  $("superbtn").setAttribute("aria-pressed", String(!!shared.G.superOn));
  drawPeek();
  const wait = Math.ceil(shared.G.milk || 0);
  $<HTMLButtonElement>("milk").disabled = wait > 0 || (!shared.G.running && shared.modeKey !== "sandbox") || shared.G.over;
  $("milk").textContent = wait > 0 ? "🥛 Refilling... " + wait : shared.G.tw.some((o) => o.type === "godthunder" && o.lvl >= 2) ? "🌪️ Tornado (M)" : "🥛 Milk Flood (M)";
  $("spd").textContent = "⏩ " + shared.G.speed + "x";
  $("spd").title = "Game speed";
  $("auto").setAttribute("aria-pressed", String(shared.G.auto));
  $("snd").textContent = shared.mute ? "🔇 Off" : "🔊 On";
  $("snd").title = "Sound";
  const t = shared.G.sel,
    armed = !!(
      t &&
      sellArm &&
      sellArm.id === t.id &&
      performance.now() < sellArm.until
    ),
    key = t
      ? [
          t.id,
          t.target,
          t.lvl,
          shared.G.coins >= upCost(t),
          upCost(t),
          t.fused,
          shared.G.fusing,
          shared.G.sel && Math.floor(shared.G.coins / 50),
          armed,
        ].join()
      : "none";
  if (key === shared.lastKey) return;
  shared.lastKey = key;
  const info = $("info");
  if (!t) {
    info.hidden = true;
    return;
  }
  info.hidden = false;
  // Popup docks on the side of the board away from the gadget.
  info.classList.toggle("dockright", t.x < W / 2);
  const s = st(t),
    T = TT[t.type],
    c = upCost(t),
    sv = Math.round(t.spent * sellRate());
  info.innerHTML =
    `<div class="ih"><b>${T.name}</b><span class="pips">${pips(t)}</span></div>${statList(s)}` +
    (needsPath(t)
      ? `<p class="upn">Pick a path. You can only choose one!</p><div class="row">${Object.entries(
          pathsOf(t.type),
        )
          .filter(([k]) => !noCookies(k))
          .map(
            ([k, p]) =>
              `<button id="up-${k}" ${shared.G.coins < c ? "disabled" : ""}>${p.button} $${c}</button>`,
          )
          .join(
            "",
          )}</div><div class="row" style="margin-top:8px"><button id="sell">${armed ? "Tap again to sell" : "Sell +$" + sv}</button></div>`
      : (t.lvl < maxLvl(t)
          ? `<p class="upn">Next: ${upNames(t)[t.lvl]}<br><small>${upDesc(t.type, t.path!, t.lvl, t)}</small></p>`
          : '<p class="upn">Fully upgraded</p>') +
        `<div class="row" style="margin-top:8px"><button id="up" ${t.lvl >= maxLvl(t) || castleTaken(t) || shared.G.coins < c ? "disabled" : ""}>${t.lvl >= maxLvl(t) ? "Max" : castleTaken(t) ? "Only one allowed!" : "Upgrade $" + c}</button><button id="sell">${armed ? "Tap again to sell" : "Sell +$" + sv}</button></div>`) +
    (t.parts
      ? '<p class="upn">🌌 Odyssey! Two fusions in one.</p>'
      : t.fused && (!TRIPLES[t.type] || odysseyOk(t))
      ? odysseyOk(t) && !shared.G.fusing
        ? `<p class="upn">⭐ Fused super gadget!</p><div class="row" style="margin-top:8px"><button id="fuse" ${shared.G.coins < odysseyPrice(t) ? "disabled" : ""}>🌌 Odyssey fuse $${odysseyPrice(t)}</button></div><p class="upn"><small>Needs another maxed fusion (a different kind).</small></p>`
        : shared.G.fusing
          ? '<p class="upn">Tap a green glowing fusion to make an Odyssey.<span class="only-mouse"> Esc cancels.</span></p>'
          : '<p class="upn">⭐ Fused super gadget!</p>'
      : !partners(t).length
        ? ""
        : shared.G.fusing
          ? '<p class="upn">Tap a green glowing gadget to fuse.<span class="only-mouse"> Esc cancels.</span></p>'
          : `<div class="row" style="margin-top:8px"><button id="fuse" ${shared.G.coins < cheapest(t) ? "disabled" : ""}>Fuse from $${cheapest(t)}</button></div>`) +
    comboNote(t) +
    (t.type === "bakery" ? "" : `<div class="row" style="margin-top:8px"><button id="aim">🎯 Aim: ${AIM_NAMES[t.target || "first"]}</button></div>`) +
    '<p class="hint only-mouse">Double-tap the gadget for the full menu.</p>' +
    '<div class="row only-touch" style="margin-top:8px"><button id="more">Full menu</button><button id="closep">Close</button></div>';
}
export const partners = (t: Tower) =>
  isBigPepper(t) ? ["pepper"] : isBigToaster(t) ? ["toaster"] : isBigFreezer(t) ? ["freezer"] : isBigMicro(t) ? ["micro"] : isCastle(t) ? [] : KEYS.filter((k) => mixOf(t.type, k));
export const needsPath = (t: Tower) => !t.path;
export const pips = (t: Tower) =>
  "●".repeat(Math.min(t.lvl, maxLvl(t))) + "○".repeat(Math.max(0, maxLvl(t) - t.lvl));
