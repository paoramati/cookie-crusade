import type { Thing } from "../types";
import {
  $,
  SKILL_PATHS,
  ST,
  audioInit,
  leaveCoop,
  netLobby,
  pickMenu,
  rebuildPerks,
  reset,
  saveStats,
  shared,
  snd,
} from "../game";

// ---------- the skill tree screen
let treePick: [any, number] | null = null;
const SVGNS = "http://www.w3.org/2000/svg";
const svgEl = (tag: string, attrs: Record<string, string | number>, parent: Element, text?: string) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v as string);
  if (text !== undefined) e.textContent = text;
  if (parent) parent.appendChild(e);
  return e;
};
const skillState = (p: any, i: number) => (ST.skills[p.id + i] ? "owned" : i === 0 || ST.skills[p.id + (i - 1)] ? "avail" : "locked");
function drawTree() {
  const svg = $("treesvg");
  svg.innerHTML = "";
  $("treebank").textContent = "🏦 $" + Math.floor(ST.bank || 0);
  const rx = 500, ry = 770;
  SKILL_PATHS.forEach((p, pi) => {
    const x = (1000 / SKILL_PATHS.length) * (pi + 0.5),
      ys = [630, 465, 300, 135];
    svgEl("text", { x, y: 24, fill: p.color, "text-anchor": "middle", "font-size": SKILL_PATHS.length > 6 ? 17 : 22, "font-weight": 800 }, svg, p.name);
    let px = rx, py = ry;
    p.nodes.forEach((n, i) => {
      const y = ys[i],
        on = skillState(p, i) !== "locked" ,
        bright = i === 0 || ST.skills[p.id + (i - 1)];
      const line = svgEl("path", { d: i === 0 ? `M${px},${py} Q${px},${y + 60} ${x},${y}` : `M${px},${py} L${x},${y}`, fill: "none", stroke: bright ? p.color : "#4a4468", "stroke-width": bright ? 5 : 3, opacity: bright ? 0.9 : 0.6 }, svg);
      px = x;
      py = y;
    });
    p.nodes.forEach((n, i) => {
      const y = ys[i], state = skillState(p, i);
      const g = svgEl("g", { class: "tnode " + state, tabindex: 0 }, svg);
      svgEl("circle", { class: "ring", cx: x, cy: y, r: SKILL_PATHS.length > 6 ? 31 : 36, fill: state === "owned" ? p.color : "#1d1840", stroke: state === "locked" ? "#4a4468" : p.color, "stroke-width": treePick && treePick[0] === p && treePick[1] === i ? 7 : 4 }, g);
      svgEl("text", { x, y: y + 11, "text-anchor": "middle", "font-size": 30, opacity: state === "locked" ? 0.35 : 1 }, g, n.icon);
      svgEl("text", { x, y: y + 56, "text-anchor": "middle", "font-size": SKILL_PATHS.length > 6 ? 13 : 15, fill: state === "owned" ? "#fff" : "#b9b3e6", "font-weight": 700 }, g, state === "owned" ? "✔ " + n.name : "$" + n.cost);
      g.addEventListener("click", () => {
        treePick = [p, i];
        drawTree();
      });
    });
  });
  svgEl("circle", { cx: rx, cy: ry, r: 34, fill: "#ffd740", stroke: "#fff", "stroke-width": 4 }, svg);
  svgEl("text", { x: rx, y: ry + 11, "text-anchor": "middle", "font-size": 32 }, svg, "🍪");
  const info = $("treeinfo");
  if (!treePick) return (info.textContent = "Tap a skill to see what it does. Earn money by winning games!");
  const [p, i] = treePick, n = p.nodes[i], state = skillState(p, i);
  info.innerHTML = `<b>${n.icon} ${n.name}</b> · ${n.desc}<br>`;
  if (state === "owned") info.append("✔ You have this one!");
  else if (state === "locked") info.append("🔒 Get the skill before it first. Cost $" + n.cost);
  else {
    const can = (ST.bank || 0) >= n.cost,
      b = document.createElement("button");
    b.type = "button";
    b.textContent = can ? "Buy for $" + n.cost : "Need $" + (n.cost - Math.floor(ST.bank || 0)) + " more";
    b.disabled = !can;
    b.addEventListener("click", () => {
      if ((ST.bank || 0) < n.cost || ST.skills[p.id + i]) return;
      ST.bank -= n.cost;
      ST.skills[p.id + i] = 1;
      saveStats();
      rebuildPerks();
      snd(660, 0.25, "triangle", 0.08, 2);
      reset();
      shared.G.paused = true;
      drawTree();
    });
    info.append(b);
  }
}
$("htree").addEventListener("click", () => {
  audioInit();
  treePick = null;
  $("tree").hidden = false;
  drawTree();
});
$("treeclose").addEventListener("click", () => {
  $("tree").hidden = true;
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank || 0);
});
$("hplay").addEventListener("click", () => {
  audioInit();
  if (shared.coopOn || shared.modeKey === "coop") {
    leaveCoop();
    shared.modeKey = ST.asc ? "hard" : "normal";
    reset();
    shared.G.paused = true;
  }
  pickMenu();
});
$("hcoop").addEventListener("click", () => {
  audioInit();
  shared.modeKey = "coop";
  shared.coopOn = false;
  reset();
  shared.G.paused = true;
  shared.lastKey = "";
  netLobby();
});
