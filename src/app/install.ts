import {
  $,
  COARSE,
} from "../game";

// ---------- install as an app: needs the service worker in sw.js.
// Skipped on localhost and on the tailnet preview (.ts.net) so the live-reload dev server keeps working.
// 📲 Install button: Chrome and Android install it as an app. On iPhone it shows how.
{
  let deferred: any = null;
  const btn = $("install"),
    standalone = matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone,
    ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  if (ios && !standalone) btn.hidden = false;
  addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e;
    btn.hidden = false;
  });
  addEventListener("appinstalled", () => (btn.hidden = true));
  btn.addEventListener("click", async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice.catch(() => {});
      deferred = null;
      btn.hidden = true;
    } else alert("To install: tap the Share button, then 'Add to Home Screen'.");
  });
}
if ("serviceWorker" in navigator && location.protocol === "https:" && !location.hostname.endsWith(".ts.net"))
  addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
// ---------- touch extras: fullscreen button, and keep the screen awake
const fsBtn = $("fs");
if (COARSE() && document.fullscreenEnabled) {
  fsBtn.hidden = false;
  fsBtn.parentElement!.classList.add("four");
  fsBtn.addEventListener("click", () => {
    try {
      const r = document.fullscreenElement
        ? document.exitFullscreen()
        : document.documentElement.requestFullscreen();
      if (r && r.catch) r.catch(() => {});
    } catch (err) {}
  });
}
let wake: WakeLockSentinel | null = null;
async function keepAwake() {
  try {
    if (
      COARSE() &&
      navigator.wakeLock &&
      !wake &&
      document.visibilityState === "visible"
    ) {
      wake = await navigator.wakeLock.request("screen");
      wake.addEventListener("release", () => {
        wake = null;
      });
    }
  } catch (err) {}
}
addEventListener("pointerdown", keepAwake);
document.addEventListener("visibilitychange", keepAwake);
