import type { Fx, Net } from "../types";
import {
  $,
  AIMS,
  MODES,
  ST,
  TT,
  audioInit,
  doFuse,
  drawModeButtons,
  leaveCoop,
  loadMap,
  milkFlood,
  nextSpeed,
  popSnd,
  posAt,
  reset,
  saveStats,
  sellRate,
  shared,
  show,
  startWave,
  tryPlace,
  upgrade,
} from "../game";

// ---------- ONLINE CO-OP. Two browsers talk straight to each other (WebRTC).
// The host runs the whole game. The guest sends what they want to do and sees the host's game.
// To meet, they swap a few lines of text through the free ntfy.sh message board, under the secret code.
const NETFX = new Set(["big", "txt", "milk", "ring", "splat", "flash", "zap"]);
export const NET: Net = { role: null, ch: null, pc: null, es: null, acc: 0, last: 0 };
export const me = () => (NET.role === "guest" ? 1 : 0);
const NTFY = "https://ntfy.sh/";
const ICE = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun.cloudflare.com:3478" }] };
const CODE_CHARS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789"; // no 0/O or 1/I to mix up
const makeCode = () => Array.from({ length: 5 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");
const topic = (code: string, end: string) => NTFY + "cookiecrusade-" + code.toLowerCase() + "-" + end;
export const netSend = (m: any) => {
  if (NET.ch && NET.ch.readyState === "open" && NET.ch.bufferedAmount < 400000) NET.ch.send(JSON.stringify(m));
};
const netStatus = (txt: string) => ($("netmsg").textContent = txt);
export function netClose() {
  try { NET.ch && NET.ch.close(); } catch (e) {}
  try { NET.pc && NET.pc.close(); } catch (e) {}
  try { NET.es && NET.es.close(); } catch (e) {}
  NET.role = NET.ch = NET.pc = NET.es = null;
  NET.ready = false;
}
const waitIce = (pc: RTCPeerConnection) =>
  new Promise<void>((done) => {
    if (pc.iceGatheringState === "complete") return done();
    pc.addEventListener("icegatheringstatechange", () => pc.iceGatheringState === "complete" && done());
    setTimeout(done, 4000);
  });
function netWire(ch: RTCDataChannel) {
  NET.ch = ch;
  ch.onopen = () => {
    NET.ready = true;
    $("net").hidden = true;
    $("msg").hidden = true;
    if (NET.role === "host") {
      netSend({ t: "hello", map: shared.mapKey, mode: shared.modeKey });
      shared.G.turn = 0;
      shared.G.paused = false;
    }
  };
  ch.onmessage = (ev: MessageEvent) => {
    let m;
    try { m = JSON.parse(ev.data); } catch (e) { return; }
    if (m.t === "hello" && NET.role === "guest") {
      shared.coopOn = true;
      shared.modeKey = MODES[m.mode] ? m.mode : "coop";
      loadMap(m.map);
      reset();
      shared.G.turn = 1;
      shared.lastKey = "";
      shared.G.paused = false;
    }
    if (m.t === "s" && NET.role === "guest") netApply(m);
    if (m.t === "cmd" && NET.role === "host") netCmd(m);
    if (m.t === "pay" && NET.role === "guest" && m.amount > 0) {
      ST.bank = (ST.bank || 0) + m.amount;
      ST.done[m.id] = (ST.done[m.id] || 0) + 1;
      saveStats();
    }
    if (m.t === "show" && NET.role === "guest") {
      show(...(m.a as [string, string, string]));
      if (m.over) shared.G.over = true;
    }
  };
  ch.onclose = () => {
    if (!NET.role) return;
    const wasGuest = NET.role === "guest";
    netClose();
    if (wasGuest) {
      show("Connection lost", "Your friend left the game.", "Back to menu");
      shared.G.over = true;
    } else shared.G.fx.push({ k: "big", s: "Your friend left", life: 2, max: 2 });
  };
}
async function netHost() {
  const code = makeCode();
  NET.role = "host";
  $("netcode").textContent = code;
  netStatus("Making your game...");
  try {
    const pc = (NET.pc = new RTCPeerConnection(ICE));
    netWire(pc.createDataChannel("cc"));
    await pc.setLocalDescription(await pc.createOffer());
    await waitIce(pc);
    const r = await fetch(topic(code, "o"), { method: "POST", body: JSON.stringify(pc.localDescription) });
    if (!r.ok) throw new Error("post " + r.status);
    netStatus("Tell your friend this code, then wait here...");
    const es = (NET.es = new EventSource(topic(code, "a") + "/sse"));
    es.onmessage = async (ev) => {
      const m = JSON.parse(ev.data);
      if (m.event !== "message") return;
      es.close();
      await pc.setRemoteDescription(JSON.parse(m.message));
      netStatus("Friend found! Connecting...");
    };
  } catch (e) {
    netClose();
    netStatus("Could not make a game. Check the internet and try again.");
  }
}
async function netJoin(code: string) {
  code = code.trim().toUpperCase();
  if (code.length !== 5) return netStatus("Codes have 5 letters or numbers.");
  NET.role = "guest";
  netStatus("Looking for the game...");
  try {
    const r = await fetch(topic(code, "o") + "/json?poll=1&since=all");
    const lines = (await r.text()).split("\n").filter(Boolean).map((l) => JSON.parse(l)).filter((m) => m.event === "message");
    if (!lines.length) {
      netClose();
      return netStatus("No game with that code. Check it and try again.");
    }
    const pc = (NET.pc = new RTCPeerConnection(ICE));
    pc.ondatachannel = (e) => netWire(e.channel);
    await pc.setRemoteDescription(JSON.parse(lines[lines.length - 1].message));
    await pc.setLocalDescription(await pc.createAnswer());
    await waitIce(pc);
    await fetch(topic(code, "a"), { method: "POST", body: JSON.stringify(pc.localDescription) });
    netStatus("Connecting to your friend...");
    setTimeout(() => {
      if (NET.role === "guest" && !NET.ready) {
        netClose();
        netStatus("Could not connect. Ask your friend to make a new code.");
      }
    }, 25000);
  } catch (e) {
    netClose();
    netStatus("Could not join. Check the code and the internet.");
  }
}
// host: do what the guest asked, using the guest's coins
function netCmd(m: any) {
  const keep = [shared.G.turn, shared.G.sel, shared.G.place, shared.G.fusing];
  shared.G.turn = 1;
  try {
    const t = shared.G.tw.find((x) => x.id === m.id);
    if (m.c === "place" && TT[m.type]) tryPlace(m.type, m.x, m.y);
    else if (m.c === "up" && t) upgrade(t, m.path);
    else if (m.c === "sell" && t && t.owner === 1) {
      shared.G.coins += Math.round(t.spent * sellRate());
      shared.G.tw = shared.G.tw.filter((x) => x !== t);
      if (keep[1] === t) keep[1] = null;
    } else if (m.c === "aim" && t && AIMS.includes(m.v)) t.target = m.v;
    else if (m.c === "wave") startWave();
    else if (m.c === "milk") milkFlood();
    else if (m.c === "speed") shared.G.speed = nextSpeed();
    else if (m.c === "auto") {
      shared.G.auto = !shared.G.auto;
      if (shared.G.auto && !shared.G.running) shared.G.autoT = 0.6;
    } else if (m.c === "fuse") {
      const b = shared.G.tw.find((x) => x.id === m.b);
      if (t && b) doFuse(t, b);
    }
  } finally {
    [shared.G.turn, shared.G.sel, shared.G.place, shared.G.fusing] = keep;
  }
}
// host: tell the guest what the game looks like (15 times a second)
export function netSnap() {
  const drop = (k: string, v: number) => ((v as unknown) instanceof Set || (k === "target" && typeof v === "object") || k === "sub" ? undefined : v);
  const base: Record<string, any> = { t: "s", pc: shared.G.pc, lives: shared.G.lives, wave: shared.G.wave, running: shared.G.running, over: shared.G.over, won: shared.G.won, milk: shared.G.milk, hpMul: shared.G.hpMul, lost: shared.G.lost || 0, speed: shared.G.speed, auto: shared.G.auto, superOn: !!shared.G.superOn, tw: shared.G.tw, en: shared.G.en };
  const fresh = shared.G.fx.filter((f) => !f.sent && NETFX.has(f.k!)).slice(0, 40);
  for (const f of fresh) f.sent = true;
  base.fx = fresh;
  try {
    netSend(JSON.parse(JSON.stringify({ ...base, pr: shared.G.pr }, drop)));
  } catch (e) {
    try {
      netSend(JSON.parse(JSON.stringify(base, drop)));
    } catch (e2) {}
  }
}
// guest: take the host's picture of the game
function netApply(m: any) {
  const now = performance.now(),
    gap = Math.max(0.03, (now - NET.last) / 1000),
    old = new Map(shared.G.en.map((e) => [e.id, e]));
  NET.last = now;
  for (const e of m.en) {
    const o = old.get(e.id);
    e.v = o ? Math.max(-400, Math.min(400, (e.d - o.d) / gap)) : 0;
  }
  const selId = shared.G.sel && shared.G.sel.id;
  for (const k of ["pc", "lives", "wave", "running", "over", "won", "milk", "hpMul", "lost", "speed", "auto", "superOn", "tw", "en", "pr"]) if (m[k] !== undefined) shared.G[k] = m[k];
  if (m.fx && m.fx.length) {
    for (const f of m.fx) shared.G.fx.push(f);
    if (m.fx.some((f: Fx) => f.k === "flash")) popSnd();
    if (m.fx.some((f: Fx) => f.k === "big" || f.k === "milk")) shared.G.shake = 0.3;
  }
  shared.G.pr = m.pr || [];
  shared.G.sel = selId === undefined ? null : shared.G.tw.find((t) => t.id === selId) || null;
}
// guest: move things smoothly between the host's pictures
export function netGuestTick(dt: number) {
  shared.G.t += dt;
  if (shared.G.shake > 0) shared.G.shake -= dt;
  for (const e of shared.G.en) {
    if (!e.v || e.dead) continue;
    e.d += e.v * dt;
    [e.x, e.y] = posAt(e.d);
  }
  for (const t of shared.G.tw) {
    if (t.cd > 0) t.cd -= dt;
    if (t.flash > 0) t.flash -= dt;
  }
  for (const f of shared.G.fx) {
    f.life -= dt;
    if (f.vx !== undefined) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
    }
  }
  shared.G.fx = shared.G.fx.filter((f) => f.life > 0);
}
const COOP_MODES = ["coop", "easy", "normal", "hard", "one", "super", "sandbox"];
let coopPick = "coop";
function drawCoopModes() {
  const box = $("netmodes");
  box.innerHTML = "";
  for (const k of COOP_MODES) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = k === "coop" ? "🤝 Classic co-op" : MODES[k].name;
    b.title = MODES[k].about;
    b.setAttribute("aria-pressed", String(k === coopPick));
    b.addEventListener("click", () => {
      coopPick = k;
      drawCoopModes();
    });
    box.appendChild(b);
  }
}
export function netLobby() {
  drawCoopModes();
  $("netchoose").hidden = false;
  $("netjoin").hidden = true;
  $("netcodebox").hidden = true;
  netStatus("");
  $("net").hidden = false;
}
$("netcreate").addEventListener("click", () => {
  audioInit();
  shared.modeKey = coopPick;
  shared.coopOn = true;
  reset();
  shared.G.paused = true;
  shared.lastKey = "";
  $("netchoose").hidden = true;
  $("netcodebox").hidden = false;
  netHost();
});
$("netjoinbtn").addEventListener("click", () => {
  $("netchoose").hidden = true;
  $("netjoin").hidden = false;
  netStatus("Type the 5 letter code from your friend.");
  $("netin").focus();
});
$("netgo").addEventListener("click", () => {
  audioInit();
  netJoin($<HTMLButtonElement>("netin").value);
});
$("netin").addEventListener("keydown", (e) => e.key === "Enter" && $("netgo").click());
$("netback").addEventListener("click", () => {
  netClose();
  if (shared.coopOn) {
    leaveCoop();
    reset();
    shared.G.paused = true;
    shared.lastKey = "";
    drawModeButtons();
  }
  $("net").hidden = true;
});
