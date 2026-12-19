import type { MapDef, TapEvent } from "../types";
import {
  $,
  MAPS,
  MODES,
  ST,
  bg,
  lbGet,
  loadMap,
  mapOpen,
  modeShown,
  obstacleCount,
  refreshContinue,
  reset,
  shared,
  show,
  starNote,
} from "../game";

export const INTRO = $("mp").innerHTML;
// The main menu: pick a map, then start cooking.
export function mainMenu() {
  show("🍪 Cookie Crusade", "Stop the gummies before they eat every cookie!", "Let's cook");
  $("msg").classList.add("main");
  $("brand").hidden = true;
  $("mb").hidden = true;
  $("msg").classList.add("home");
  $("home").hidden = false;
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank || 0);
  refreshContinue();
}
// Step two: pick a map and a mode.
export function pickMenu() {
  show("Gummies incoming", "", "Let's cook");
  $("pickback").hidden = false;
  $("mp").innerHTML = INTRO;
  $("msg").classList.add("main");
  $("brand").hidden = $("maps").hidden = false;
  $("modes").hidden = $("modeabout").hidden = false;
  mapPage = pageOfMap(shared.mapKey);
  drawMapButtons();
  drawModeButtons();
  refreshContinue();
}
// The map slider: one page for each difficulty.
const MAP_PAGES = [["Easy", "😊 Easy"], ["Normal", "🍪 Normal"], ["Hard", "🔥 Hard"], ["Insane", "💀 Insane"], ["Special", "✨ Special"]];
const mapDiff = (m: MapDef) => (m.level || "Normal").split(":")[0];
const pageOfMap = (key: string) => Math.max(0, MAP_PAGES.findIndex(([d]) => d === mapDiff(MAPS[key])));
let mapPage = 0;
function drawMapButtons() {
  const box = $("maps"),
    chosen = shared.mapKey;
  box.innerHTML = "";
  const pager = document.createElement("div");
  pager.className = "pager";
  const go = (n: number) => {
    mapPage = (mapPage + n + MAP_PAGES.length) % MAP_PAGES.length;
    drawMapButtons();
  };
  const count = Object.values(MAPS).filter((m) => mapDiff(m) === MAP_PAGES[mapPage][0]).length;
  pager.innerHTML = '<button type="button" data-pg="-1" aria-label="Previous page">◀</button><b>' + MAP_PAGES[mapPage][1] + " · " + count + ' maps</b><button type="button" data-pg="1" aria-label="Next page">▶</button><div class="dots">' + MAP_PAGES.map((p, i) => '<button type="button" class="dot" data-dot="' + i + '" aria-label="' + p[1] + '"' + (i === mapPage ? ' aria-current="true"' : "") + "></button>").join("") + "</div>";
  pager.addEventListener("click", (e) => {
    const t = (e as TapEvent).target.closest("button");
    if (!t) return;
    if (t.dataset.pg) go(Number(t.dataset.pg));
    else if (t.dataset.dot) {
      mapPage = Number(t.dataset.dot);
      drawMapButtons();
    }
  });
  let sx: number | null = null;
  box.ontouchstart = (e) => (sx = e.touches[0].clientX);
  box.ontouchend = (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx;
    sx = null;
    if (Math.abs(dx) > 60) go(dx < 0 ? 1 : -1);
  };
  box.appendChild(pager);
  for (const [key, m] of Object.entries(MAPS)) {
    if (mapDiff(m) !== MAP_PAGES[mapPage][0]) continue;
    const open = mapOpen(key),
      fresh = open && m.unlock && !ST.played[key],
      b = document.createElement("button");
    b.type = "button";
    b.dataset.map = key;
    b.setAttribute("aria-pressed", String(key === chosen));
    b.innerHTML = `<canvas width="320" height="200"></canvas><b>${m.name}${fresh ? " 🆕" : ""}</b><small>${open ? m.level + (obstacleCount(key) ? " · " + obstacleCount(key) + " giant things" : "") : "🔒 " + m.unlock!.text}</small>`;
    loadMap(key);
    const preview = b.querySelector("canvas")!.getContext("2d")!;
    preview.drawImage(bg, 0, 0, 320, 200);
    if (!open) {
      preview.fillStyle = "rgba(15,10,30,.72)";
      preview.fillRect(0, 0, 320, 200);
      preview.font = "72px sans-serif";
      preview.textAlign = "center";
      preview.fillText("🔒", 160, 118);
    }
    b.addEventListener("click", () => {
      if (!open) {
        $("modeabout").textContent = "🔒 " + m.name + " is locked: " + m.unlock!.text + "!";
        return;
      }
      loadMap(key);
      reset();
      shared.G.paused = true;
      shared.lastKey = "";
      for (const o of box.children) o.setAttribute("aria-pressed", String(o === b));
    });
    box.appendChild(b);
  }
  loadMap(chosen);
}
// The leaderboard in the main menu: the best maps for the chosen mode, highest round first.
function drawLeaderboard() {
  const box = $("lb");
  if (shared.modeKey === "sandbox") {
    box.hidden = true;
    return;
  }
  const rows = Object.keys(MAPS)
    .map((k) => [k, lbGet(shared.modeKey, k)] as [string, number])
    .filter((r) => r[1] > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  box.hidden = false;
  box.innerHTML =
    "<b>🏆 Highest rounds: " + MODES[shared.modeKey].name + "</b>" +
    (rows.length
      ? rows.map((r, i) => "<span>" + ["🥇", "🥈", "🥉", "4.", "5."][i] + " " + MAPS[r[0]].name + " <i>wave " + r[1] + "</i></span>").join("")
      : "<span>No scores yet. Beat a wave to get on the board!</span>");
}
export function drawModeButtons() {
  const box = $("modes");
  drawLeaderboard();
  box.innerHTML = "";
  if (!modeShown(shared.modeKey)) {
    shared.modeKey = "hard";
    reset();
    shared.G.paused = true;
    shared.lastKey = "";
  }
  $("modeabout").textContent = MODES[shared.modeKey].about + starNote();
  for (const [key, m] of Object.entries(MODES)) {
    if (!modeShown(key)) continue;
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.mode = key;
    b.textContent = m.name;
    b.setAttribute("aria-pressed", String(key === shared.modeKey));
    b.addEventListener("click", () => {
      shared.modeKey = key;
      reset();
      shared.G.paused = true;
      shared.lastKey = "";
      drawModeButtons();
    });
    box.appendChild(b);
  }
}
