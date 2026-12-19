import type { Mods, TapEvent } from "../types";
import {
  $,
  ST,
  TURBO,
  TURBO_COST,
  ascendCost,
  canAscend,
  drawForge,
  fg,
  forgeDlg,
  forgeUi,
  maxedUps,
  modRecalc,
  rebuildPerks,
  saveStats,
  snd,
  treeNodes,
  treeTotal,
} from "../game";

// TWEAK ME: the UPGRADE MENU. Bought with cookie bank money, kept forever.
const UP_COSTS = [300, 600, 1000, 1600, 2500, 4000, 6000, 9000, 13000, 18000]; // price of levels 1 to 10
const UP_SECRET = 50000; // price of the secret level
export const UPGRADES: Record<string, { icon: string; name: string; each: string; secret: string; secretDesc: string; [k: string]: any }> = {
  dmg: { icon: "⚔️", name: "Damage", each: "Gadgets hit 10% harder per level", secret: "🔥❄️ Frostburn", secretDesc: "EVERY hit sets the gummy on fire AND chills it. Burning, chilled gummies take 30% extra damage from everything, and keep setting off STEAM!" },
  speed: { icon: "⚡", name: "Speed", each: "Gadgets shoot 6% faster per level", secret: "⏰ Time Lord", secretDesc: "Every 12 seconds TIME STOPS: every gummy freezes for 2.5 seconds while your gadgets keep firing. Plus gadgets shoot 40% faster" },
  coins: { icon: "💰", name: "Money", each: "Earn 10% more coins per level", secret: "🖨️ Money Printer", secretDesc: "A printer in the corner prints coins EVERY SECOND during a wave. Gets better every wave. Plus 50% more coins" },
  luck: { icon: "🍀", name: "Luck", each: "Per level: +2% crits, +0.5% chance a gummy bursts into coins, and better modifier cards", secret: "😇 The Chosen One", secretDesc: "Every modifier shop has a GUARANTEED Legendary, and your crits hit 10 times harder instead of 5" },
  range: { icon: "🎯", name: "Range", each: "Gadgets reach 5% further per level", secret: "🦅 Eagle Eye", secretDesc: "Every gadget can see the WHOLE MAP" },
};
export const upLvl = (k: string) => Math.min(10, (ST.up && ST.up[k]) || 0);
export const upSecret = (k: string) => ((ST.up && ST.up[k]) || 0) > 10;
export function applyUps(mb: Mods) {
  mb.dmg *= 1 + 0.1 * upLvl("dmg");
  mb.speed *= (1 + 0.06 * upLvl("speed")) * (upSecret("speed") ? 1.4 : 1);
  mb.coins *= 1 + 0.1 * upLvl("coins") + (upSecret("coins") ? 0.5 : 0);
  mb.critMul = upSecret("luck") ? 10 : 5;
  if (ST.asc) mb.dmg *= 1 + 0.5 * ST.asc; // ascended: +50% damage
  if (fg("ironfists")) mb.dmg *= 1.6;
  if (fg("copperwire")) mb.speed *= 1.6;
  if (fg("coalfire")) mb.dmg *= 1.2;
  if (fg("bronzeage")) mb.speed *= 1.2;
  if (fg("saltshaker")) mb.coins *= 1.2;
  if (fg("leadboots")) mb.walk *= 0.9;
  if (fg("flintsparks")) mb.crit = Math.min(0.9, (mb.crit || 0) + 0.1);
  if (fg("gravity")) mb.walk *= 0.8;
  if (fg("star")) {
    mb.dmg *= 6;
    mb.speed *= 3;
    mb.coins *= 3;
  }
  // the crystal you have equipped (only one at a time)
  const eq = ST.equip;
  if (eq === "quartz") mb.speed *= 1.4;
  if (eq === "obsidian") mb.dmg *= 1.6;
  if (eq === "topaz") mb.coins *= 2;
  if (eq === "opal") {
    mb.dmg *= 1.25;
    mb.speed *= 1.25;
    mb.coins *= 1.25;
  }
  if (eq === "amethyst") {
    mb.crit = Math.min(0.9, (mb.crit || 0) + 0.3);
    mb.critMul = Math.max(mb.critMul, 12);
  }
  mb.range *= (1 + 0.05 * upLvl("range")) * (upSecret("range") ? 10 : 1);
  mb.crit = Math.min(0.9, (mb.crit || 0) + 0.02 * upLvl("luck"));
  mb.drop = 0.005 * upLvl("luck");
}
const upDlg = document.createElement("dialog");
upDlg.id = "upshop";
upDlg.style.cssText = "border:4px solid #2b211b;border-radius:20px;background:#fff8ea;color:#2b211b;padding:16px;width:min(560px,94vw);max-height:92vh;text-align:center";
document.body.appendChild(upDlg);
let upArm: string | null = null;
function drawUps() {
  const bank = Math.floor(ST.bank || 0),
    btn = "border:3px solid #2b211b;border-radius:12px;padding:8px 10px;font:inherit;font-weight:700;color:#2b211b;background:#ffd740;cursor:pointer;min-width:112px";
  const rows = Object.entries(UPGRADES)
    .map(([k, u]) => {
      const l = upLvl(k),
        done = upSecret(k),
        cost = l < 10 ? UP_COSTS[l] : UP_SECRET,
        can = !done && bank >= cost,
        label = done ? "MAXED 👑" : upArm === k ? "Sure? $" + cost : (l < 10 ? "$" : "🤫 $") + cost,
        text = l < 10 ? u.each : done ? u.secret + ": " + u.secretDesc : "❓ SECRET UPGRADE UNLOCKED. Buy it to find out what it is...";
      return `<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${done ? "#e3a300" : "#2b211b"};border-radius:14px;padding:8px;margin-top:8px;background:${done ? "#fff3b0" : "#fff"}"><span style="font-size:1.8em">${u.icon}</span><span style="flex:1"><b>${u.name}</b> <small>level ${l}/10</small><br><span style="letter-spacing:2px;color:#2e9e5b">${"■".repeat(l)}<span style="color:#cfc6b8">${"■".repeat(10 - l)}</span></span><br><small>${text}</small></span><button data-up="${k}" style="${btn};opacity:${can ? 1 : 0.5}" ${can ? "" : "disabled"}>${label}</button></div>`;
    })
    .join("");
  upDlg.innerHTML = `<h2 style="margin:0 0 4px">💪 Upgrades</h2><p style="margin:0">🏦 <b>$${bank}</b> in your cookie bank. Upgrades last forever, in every game.</p>${rows}<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${ST.turbo ? "#e3a300" : "#2b211b"};border-radius:14px;padding:8px;margin-top:8px;background:${ST.turbo ? "#fff3b0" : "#fff"}"><span style="font-size:1.8em">⏩</span><span style="flex:1"><b>${TURBO}x speed</b><br><small>Adds ${TURBO}x to the speed button</small></span><button data-turbo style="${btn};opacity:${!ST.turbo && bank >= TURBO_COST ? 1 : 0.5}" ${!ST.turbo && bank >= TURBO_COST ? "" : "disabled"}>${ST.turbo ? "UNLOCKED 👑" : upArm === "turbo" ? "Sure? $" + TURBO_COST : "🔒 $" + TURBO_COST}</button></div>${ascendBox(btn)}<button data-close style="${btn};background:#5fe36a;margin-top:12px">Done</button>`;
}
function ascendBox(btn: any) {
  const ok = canAscend(),
    all = maxedUps() === Object.keys(UPGRADES).length && treeNodes() === treeTotal;
  return `<div style="text-align:left;border:3px solid #ff7a1f;border-radius:14px;padding:8px;margin-top:12px;background:#fff1e0"><b>🔥 ASCEND${ST.asc ? " AGAIN (you have ascended " + ST.asc + " time" + (ST.asc > 1 ? "s" : "") + ")" : ""}</b> <small>Reset your upgrades and skill tree to zero. In return: <b>+50% damage</b> and <b>+1x bank money</b> forever ${ST.asc ? "on top of what you have" : ", the 🔥 Forge opens, and the game gets MENACING. Win games to find materials"}!<br>Needs: all 5 upgrades with their secret (${maxedUps()}/${Object.keys(UPGRADES).length}), the whole skill tree (${treeNodes()}/${treeTotal}) and $${ascendCost()}.</small><br><button data-ascend style="${btn};background:#ff7a1f;margin-top:6px;opacity:${ok ? 1 : 0.5}" ${ok ? "" : "disabled"}>${upArm === "ascend" ? "Sure? Everything resets!" : "🔥 Ascend $" + ascendCost()}</button></div>`;
}
upDlg.addEventListener("click", (e) => {
  const b = (e as TapEvent).target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.close !== undefined) return upDlg.close();
  if (b.dataset.ascend !== undefined) {
    if (!canAscend()) return;
    if (upArm !== "ascend") {
      upArm = "ascend"; // it resets everything, so it takes two taps
      return drawUps();
    }
    upArm = null;
    ST.bank -= ascendCost();
    ST.asc = (ST.asc || 0) + 1;
    ST.up = {};
    ST.skills = {};
    saveStats();
    rebuildPerks();
    modRecalc();
    forgeUi();
    $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
    snd(880, 1, "triangle", 0.1, 3);
    upDlg.close();
    drawForge();
    forgeDlg.showModal();
  forgeDlg.scrollTop = 0;
    return;
  }
  if (b.dataset.turbo !== undefined) {
    if (ST.turbo || (ST.bank || 0) < TURBO_COST) return;
    if (upArm !== "turbo") {
      upArm = "turbo"; // pricey, so it takes two taps
      return drawUps();
    }
    upArm = null;
    ST.bank -= TURBO_COST;
    ST.turbo = 1;
    saveStats();
    $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
    snd(880, 0.8, "triangle", 0.08, 2);
    return drawUps();
  }
  const k = b.dataset.up,
    l = (ST.up && ST.up[k!]) || 0,
    cost = l < 10 ? UP_COSTS[l] : UP_SECRET;
  if (!UPGRADES[k!] || l > 10 || (ST.bank || 0) < cost) return;
  if (l === 10 && upArm !== k) {
    upArm = k!; // the secret is pricey, so it takes two taps
    return drawUps();
  }
  upArm = null;
  ST.bank -= cost;
  (ST.up = ST.up || {})[k!] = l + 1;
  saveStats();
  modRecalc();
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
  snd(l === 10 ? 880 : 660, l === 10 ? 0.8 : 0.2, "triangle", 0.08, 2);
  drawUps();
});
$("hups").addEventListener("click", () => {
  upArm = null;
  drawUps();
  upDlg.showModal();
});
