import {
  shared,
} from "../game";

// ---------- audio
export let AC: AudioContext | null = null;
shared.mute = false;
export let lastPop = 0;

export function audioInit() {
  if (AC) {
    // phones pause audio when the app goes to the background
    if (AC.state === "suspended") {
      const r = AC.resume();
      if (r && r.catch) r.catch(() => {});
    }
    return;
  }
  try {
    AC = new (window.AudioContext || (window as any).webkitAudioContext)();
  } catch (e) {}
}
export function snd(f: number, d = 0.08, type = "square", v = 0.05, slide = 0) {
  if (!AC || shared.mute) return;
  try {
    const t = AC.currentTime,
      o = AC.createOscillator(),
      g = AC.createGain();
    o.type = type as OscillatorType;
    o.frequency.setValueAtTime(f, t);
    if (slide)
      o.frequency.exponentialRampToValueAtTime(
        Math.max(30, f * slide),
        t + d,
      );
    g.gain.setValueAtTime(v, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(AC.destination);
    o.start(t);
    o.stop(t + d + 0.02);
  } catch (e) {}
}
export function popSnd() {
  const n = performance.now();
  if (n - lastPop < 45) return;
  lastPop = n;
  snd(420 + Math.random() * 420, 0.07, "triangle", 0.07, 0.45);
}
