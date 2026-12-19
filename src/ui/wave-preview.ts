import {
  $,
  ET,
  S,
  cv,
  cx,
  drawGummy,
  makeWave,
  shared,
} from "../game";

// what is coming in the next wave
export const NAMES: Record<string, string> = { dummy: "Test Gummy (1 million health)", red: "Red", orange: "Orange", green: "Green", purple: "Purple", jaw: "Jawbreaker", sour: "Sour", zoom: "Zoomer", rainbow: "Rainbow", iron: "Iron", flash: "Flash", mama: "Mama", diamond: "Diamond", bear: "Bear", phantom: "Phantom", glitch: "Glitch", titan: "Titan", hydra: "Hydra", bandit: "Gummy Bandit", thief: "Gummy Thief" };
let peeked = 0;
export function drawPeek() {
  const n = shared.G.wave + 1;
  if (((n + shared.modeKey) as unknown) === peeked) return; // the mode matters too: Boss Rush has different waves
  peeked = (n + shared.modeKey) as unknown as number;
  const count: Record<string, number> = {};
  for (const q of makeWave(n)) count[q.type] = (count[q.type] || 0) + 1;
  $("peek").innerHTML =
    "<span>Wave " + n + ":</span>" +
    Object.entries(count)
      .map(([type, c]) => {
        const T = ET[type],
          name = T.boss || NAMES[type] || type,
          size = T.boss ? 32 : 26;
        return `<span title="${name}" style="display: inline-flex; align-items: center; gap: 3px"><canvas class="pk" data-t="${type}" width="40" height="40" style="width: ${size}px; height: ${size}px; border-radius: 50%; background: ${T.col}"></canvas>${T.boss ? "👑 " + name + " " : ""}x${c}</span>`;
      })
      .join("");
  // little gummy faces: draw each gummy on the board for a moment, copy it, then put the board back
  for (const c of $("peek").querySelectorAll<HTMLCanvasElement>("canvas.pk")) {
    try {
      const r = ET[c.dataset.t!].r,
        half = r + 12,
        px = Math.round((half + 4) * S),
        size = Math.round(half * 2 * S),
        keep = cx.getImageData(px - size / 2, px - size / 2, size, size);
      cx.save();
      cx.setTransform(S, 0, 0, S, 0, 0);
      drawGummy({ type: c.dataset.t!, x: half + 4, y: half + 4, id: 1, dx: 1, hp: 1, max: 1, flash: 0 } as any);
      cx.restore();
      const g = c.getContext("2d")!;
      g.clearRect(0, 0, 40, 40);
      g.drawImage(cv, px - size / 2, px - size / 2, size, size, 0, 0, 40, 40);
      cx.putImageData(keep, px - size / 2, px - size / 2);
      c.style.background = "none";
    } catch (err) {}
  }
}
