import type { TapEvent } from "../types";
import {
  $,
  ASCEND_COST,
  CRYSTALS,
  CRYSTAL_GEMS,
  FORGE,
  MATS,
  SKILL_PATHS,
  ST,
  TT,
  UPGRADES,
  ascMul,
  fg,
  hasMats,
  matStr,
  matsFor,
  rebuildPerks,
  reset,
  saveStats,
  snd,
  upSecret,
} from "../game";

export const maxedUps = () => Object.keys(UPGRADES).filter((k) => upSecret(k)).length;
export const treeNodes = () => SKILL_PATHS.reduce((n, p) => n + p.nodes.filter((_, i) => ST.skills[p.id + i]).length, 0);
export const treeTotal = SKILL_PATHS.reduce((n, p) => n + p.nodes.length, 0);
export const ascendCost = () => ASCEND_COST * ((ST.asc || 0) + 1); // every time you ascend it costs more
export const canAscend = () => maxedUps() === Object.keys(UPGRADES).length && treeNodes() === treeTotal && (ST.bank || 0) >= ascendCost();
export const forgeDlg = document.createElement("dialog");
forgeDlg.id = "forge";
forgeDlg.style.cssText = "border:4px solid #5a1d05;border-radius:20px;background:#1d1210;color:#fff;padding:16px;width:min(640px,94vw);max-height:92vh;overflow:auto;text-align:center";
document.body.appendChild(forgeDlg);
export function drawForge() {
  const bank = Math.floor(ST.bank || 0),
    btn = "border:3px solid #2b211b;border-radius:12px;padding:8px 10px;font:inherit;font-weight:700;color:#2b211b;background:#ff9d3d;cursor:pointer;min-width:120px";
  const mats = MATS.map((m) => `<span style="display:inline-block;margin:3px;padding:4px 8px;border-radius:10px;background:#3a2a24;opacity:${ST.mats[m.id] ? 1 : 0.45}">${m.icon} ${m.name} <b>${ST.mats[m.id] || 0}</b></span>`).join("");
  const crystals = CRYSTALS.map((c) => {
    const m = MATS.find((x) => x.id === c.id),
      have = !!ST.crystals[c.id],
      on = ST.equip === c.id,
      can = !have && bank >= c.cost && (ST.mats[c.id] || 0) >= CRYSTAL_GEMS;
    const label = on ? "EQUIPPED ✔" : have ? "Equip" : "Craft<br>$" + c.cost + "<br>" + m!.icon + CRYSTAL_GEMS;
    return `<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${on ? "#5fe36a" : have ? "#ffd23f" : "#6b4a3a"};border-radius:14px;padding:8px;margin-top:8px;background:${on ? "#173a1f" : have ? "#4a3a12" : "#2a1b17"}"><span style="font-size:1.8em">${m!.icon}</span><span style="flex:1"><b>${c.name}</b><br><small>${c.desc}</small></span><button ${have ? "data-equip" : "data-craft"}="${c.id}" style="${btn};opacity:${can || (have && !on) ? 1 : 0.5}" ${can || (have && !on) ? "" : "disabled"}>${label}</button></div>`;
  }).join("");
  const rows = FORGE.map((f) => {
    const have = fg(f.id),
      can = !have && bank >= f.cost && hasMats(f.mats);
    return `<div style="display:flex;gap:10px;align-items:center;text-align:left;border:3px solid ${have ? "#ffd23f" : "#6b4a3a"};border-radius:14px;padding:8px;margin-top:8px;background:${have ? "#4a3a12" : "#2a1b17"}"><span style="font-size:1.8em">${f.icon}</span><span style="flex:1"><b>${f.name}</b><br><small>${f.desc}</small></span><button data-forge="${f.id}" style="${btn};opacity:${can || have ? 1 : 0.5}" ${can ? "" : "disabled"}>${have ? "FORGED ✔" : "$" + f.cost + "<br>" + matStr(f.mats)}</button></div>`;
  }).join("");
  const eq = CRYSTALS.find((c) => c.id === ST.equip);
  forgeDlg.innerHTML = `<h2 style="margin:0 0 4px">🔥 The Forge</h2><p style="margin:0">🏦 <b>$${bank}</b> in your cookie bank · ascended ${ST.asc} time${ST.asc > 1 ? "s" : ""}: +${50 * ST.asc}% damage and ${ascMul()}x bank money</p><p style="margin:8px 0">${mats}</p><p style="margin:0 0 4px"><small>Win games to find materials. 🔒 The <b>Iron Immobilizer</b> tower is in the gadget shop: ${matsFor("immobilizer") ? "$5000 + " + matStr(TT.immobilizer.mats!) + " the first time, then just $5000" : "unlocked forever ✔ $5000 each"}.</small></p><h3 style="margin:12px 0 0">💎 Crystals <small>(${CRYSTAL_GEMS} gems each, equip only one: ${eq ? eq.name : "none yet"})</small></h3>${crystals}<h3 style="margin:14px 0 0">🔨 Forge</h3>${rows}<button data-close style="${btn};background:#5fe36a;margin-top:12px">Done</button>`;
}
forgeDlg.addEventListener("click", (e) => {
  const b = (e as TapEvent).target.closest("button");
  if (!b || b.disabled) return;
  if (b.dataset.close !== undefined) return forgeDlg.close();
  const keep = forgeDlg.scrollTop;
  if (b.dataset.craft !== undefined) {
    const c = CRYSTALS.find((x) => x.id === b.dataset.craft);
    if (!c || ST.crystals[c.id] || (ST.bank || 0) < c.cost || (ST.mats[c.id] || 0) < CRYSTAL_GEMS) return;
    ST.bank -= c.cost;
    ST.mats[c.id] -= CRYSTAL_GEMS;
    ST.crystals[c.id] = 1;
    if (!ST.equip) ST.equip = c.id;
    snd(990, 0.5, "triangle", 0.09, 2);
  } else if (b.dataset.equip !== undefined) {
    if (!ST.crystals[b.dataset.equip]) return;
    ST.equip = b.dataset.equip;
    snd(660, 0.2, "triangle", 0.07, 1.5);
  } else {
    const f = FORGE.find((x) => x.id === b.dataset.forge);
    if (!f || fg(f.id) || (ST.bank || 0) < f.cost || !hasMats(f.mats)) return;
    ST.bank -= f.cost;
    for (const [k, n] of Object.entries(f.mats)) ST.mats[k] -= n;
    ST.forge[f.id] = 1;
    snd(220, 0.6, "sawtooth", 0.1, 3);
  }
  saveStats();
  rebuildPerks();
  reset(); // so the new power is in place right away
  $("bank").textContent = "🏦 Cookie bank: $" + Math.floor(ST.bank);
  drawForge();
  forgeDlg.scrollTop = keep;
});
$("hforge").addEventListener("click", () => {
  drawForge();
  forgeDlg.showModal();
  forgeDlg.scrollTop = 0;
});
