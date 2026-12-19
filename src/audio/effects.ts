import {
  AC,
  shared,
  snd,
} from "../game";

// Epic sounds
let noiseBuf: AudioBuffer | null = null;
function noise(d = 0.4, v = 0.1, cut = 1500) {
  if (!AC || shared.mute) return;
  try {
    if (!noiseBuf) {
      noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const t = AC.currentTime,
      src = AC.createBufferSource(),
      filter = AC.createBiquadFilter(),
      g = AC.createGain();
    src.buffer = noiseBuf;
    filter.type = "lowpass";
    filter.frequency.value = cut;
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    src.connect(filter).connect(g).connect(AC.destination);
    src.start(t);
    src.stop(t + d + 0.02);
  } catch (e) {}
}
export const later = (ms: number, fn: () => void) => setTimeout(fn, ms);
// a monster roar. big = 2 makes it HUGE
export function roar(big = 1) {
  snd(120 * big ** 0.3, 1.1, "sawtooth", 0.12 * big, 0.35);
  snd(90, 1.2, "square", 0.06 * big, 0.5);
  noise(0.9, 0.1 * big, 600);
  if (big > 1) later(350, () => (snd(60, 1.2, "sawtooth", 0.2, 0.5), noise(1, 0.15, 400)));
}
// a sound for each tier 5 power
export function epic(kind: string) {
  if (kind === "meteor") {
    noise(0.7, 0.12, 400);
    snd(900, 0.5, "sawtooth", 0.06, 0.1);
    later(250, () => snd(80, 0.6, "sine", 0.2, 0.5));
  }
  if (kind === "toastrain") for (let i = 0; i < 4; i++) later(i * 70, () => snd(1200 + i * 300, 0.18, "triangle", 0.07));
  if (kind === "blast") {
    noise(0.8, 0.2, 300);
    snd(60, 0.9, "sine", 0.25, 0.4);
    snd(110, 0.5, "sawtooth", 0.08, 0.3);
  }
  if (kind === "shatter") {
    for (let i = 0; i < 6; i++) later(i * 40, () => snd(2000 + i * 400, 0.2, "triangle", 0.05));
    noise(0.3, 0.08, 6000);
  }
  if (kind === "cook") {
    noise(0.9, 0.07, 3000);
    snd(300, 0.3, "square", 0.04, 0.6);
  }
  if (kind === "pull") {
    snd(40, 1, "sine", 0.25, 4);
    snd(200, 1, "sawtooth", 0.07, 0.2);
  }
  if (kind === "orbital") {
    snd(300, 0.5, "sawtooth", 0.07, 6);
    later(450, () => (noise(0.7, 0.2, 500), snd(55, 0.7, "sine", 0.3, 0.5)));
  }
}
