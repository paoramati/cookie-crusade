import type { Tower } from "../types";
import {
  $,
  NET,
  netSend,
  shared,
} from "../game";

export function show(t: string, p: string, b: string) {
  if (NET.role === "host" && NET.ready) netSend({ t: "show", a: [t, p, b], over: !!shared.G.over });
  $("msg").classList.remove("main", "home");
  $("cont").hidden = true;
  $("brand").hidden = $("maps").hidden = true;
  $("modes").hidden = $("modeabout").hidden = true; $("lb").hidden = true;
  $("home").hidden = $("pickback").hidden = true;
  $("mb").hidden = false;
  $("mt").textContent = t;
  $("mp").textContent = p;
  $("mb").textContent = b;
  $("msg").hidden = false;
  shared.G.paused = true;
}
