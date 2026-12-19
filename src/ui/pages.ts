import type { TapEvent } from "../types";
import {
  $,
  COMBO_HELP,
  ET,
  INTRO,
  NAMES,
  QUESTS,
  ST,
  dailyQuests,
  questText,
} from "../game";

// The four little menu buttons (How to play, Combo book, Gummy pedia, Daily quests) each open a big page.
const bigPage = document.createElement("dialog");
bigPage.className = "bigpage";
document.body.appendChild(bigPage);
bigPage.addEventListener("click", (e) => {
  if (e.target === bigPage || (e as TapEvent).target.closest("[data-closepage]")) bigPage.close(); // tapping outside the page closes it too
});
function openPage(title: string, body: string) {
  bigPage.innerHTML = '<header><h2>' + title + '</h2><button data-closepage type="button">✕ Close</button></header><div class="bpbody">' + body + "</div>";
  if (!bigPage.open) bigPage.showModal();
  bigPage.querySelector(".bpbody")!.scrollTop = 0;
}
$("hhow").addEventListener("click", () => openPage("❓ How to play", INTRO));
$("hbook").addEventListener("click", () => {
  const got = ST.combos || {};
  const names = Object.keys(COMBO_HELP);
  openPage(
    "📖 Combo book",
    "<p><b>" + names.filter((n) => got[n]).length + " of " + names.length + " found.</b> Every combo is listed here, so you can plan ahead. The ✅ ones you have already made!</p>" +
      names.map((n) => (got[n] ? '<div class="bprow">✅ <div><b>' + n + "</b><small>" + COMBO_HELP[n] + " (x" + got[n] + ")</small></div></div>" : '<div class="bprow">⬜ <div><b>' + n + "</b><small>" + COMBO_HELP[n] + "</small></div></div>")).join(""),
  );
});
// The Gummy pedia: every gummy, filled in the first time you meet it.
$("hpedia").addEventListener("click", () => {
  const seen = ST.seen || {};
  const types = Object.keys(ET).filter((k) => k !== "dummy");
  const speed = (s: number) => (s < 45 ? "slow" : s < 100 ? "medium" : s < 160 ? "fast" : "super fast");
  const row = (k: string) => {
    const T = ET[k];
    if (!seen[k]) return '<div class="bprow locked"><i class="bpdot" style="background:#ccc"></i><div><b>???</b><small>not met yet</small></div></div>';
    const bits = [T.boss ? "👑 boss" : "", speed(T.spd), "toughness " + T.hp, "pays $" + T.bounty, "eats " + T.leak + " 🍪", T.armor ? "armored" : "", T.noslow ? "can't be slowed" : "", T.bandit ? "steals a gadget" : "", T.thief ? "steals your coins" : "", T.split ? "splits into " + (NAMES[T.split] || T.split) : ""].filter(Boolean);
    return '<div class="bprow"><i class="bpdot" style="background:' + T.col + '"></i><div><b>' + (T.boss || NAMES[k] || k) + "</b><small>" + bits.join(", ") + "</small></div></div>";
  };
  openPage("🍬 Gummy pedia", "<p><b>" + types.filter((k) => seen[k]).length + " of " + types.length + " met.</b> Gummies fill in the first time they show up in a game.</p>" + types.map(row).join(""));
});
$("hquests").addEventListener("click", () => {
  const dq = dailyQuests();
  openPage(
    "📅 Daily quests",
    "<p><b>" + dq.ids.filter((id: string) => dq.done[id]).length + " of " + dq.ids.length + " done today.</b> New quests tomorrow! They count in every mode except Sandbox.</p>" +
      dq.ids
        .map((id: string) => {
          const q = QUESTS[id],
            p = Math.min(dq.prog[id] || 0, q.goal);
          return '<div class="bprow' + (dq.done[id] ? " done" : "") + '">' + (dq.done[id] ? "✅" : "⬜") + '<div style="flex:1"><b>' + questText(id) + "</b><small>" + (dq.done[id] ? "Done! You won $" + q.pay : p + " of " + q.goal + " · wins $" + q.pay) + '</small><div class="bpbar"><i style="width:' + Math.round((p / q.goal) * 100) + '%"></i></div></div></div>';
        })
        .join(""),
  );
});
