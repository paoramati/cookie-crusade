import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

// Writes sw.js with the list of built files, so the installed app works offline.
// The cache gets a new name whenever any of them changes.
function serviceWorker(): Plugin {
  return {
    name: "cookie-service-worker",
    apply: "build",
    enforce: "post",
    generateBundle(_, bundle) {
      const built = Object.keys(bundle).filter((f) => !f.endsWith(".map") && f !== "index.html");
      const files = ["./", "index.html", ...built, ...readdirSync("public")];
      const source = readFileSync("src/sw.js", "utf8");
      const hash = createHash("sha256").update(source).update(readFileSync("index.html"));
      for (const f of built) {
        const item = bundle[f];
        hash.update(f).update(item.type === "chunk" ? item.code : item.source);
      }
      for (const f of readdirSync("public")) hash.update(readFileSync("public/" + f));
      this.emitFile({
        type: "asset",
        fileName: "sw.js",
        source: source.replace('"__CACHE__"', JSON.stringify("cookie-crusade-" + hash.digest("hex").slice(0, 10))).replace('["__FILES__"]', JSON.stringify(files)),
      });
    },
  };
}

// While developing, show code errors in a red box on the game itself.
function errorBox(): Plugin {
  return {
    name: "cookie-error-box",
    apply: "serve",
    transformIndexHtml: () => [
      {
        tag: "script",
        injectTo: "head-prepend",
        children: `(() => {
  const box = document.createElement("pre");
  box.style.cssText = "position:fixed;z-index:99999;left:8px;right:8px;bottom:8px;margin:0;padding:10px 14px;border-radius:10px;background:#b3261e;color:#fff;font:14px/1.4 monospace;white-space:pre-wrap;display:none;max-height:40vh;overflow:auto";
  document.addEventListener("DOMContentLoaded", () => document.body.append(box));
  const show = (m) => { box.textContent = "Error: " + m; box.style.display = "block"; };
  addEventListener("error", (e) => show(e.message + (e.filename ? "  (" + e.filename.split("/").pop().split("?")[0] + " line " + e.lineno + ")" : "")));
  addEventListener("unhandledrejection", (e) => show(String(e.reason)));
})()`,
      },
    ],
  };
}

export default defineConfig({
  base: "./",
  // .ts.net: the always-on box serves the dev server over Tailscale (see box/README.md)
  server: { port: 5173, strictPort: true, host: "127.0.0.1", allowedHosts: [".ts.net"] },
  build: { target: "es2023", cssTarget: ["chrome123", "safari17.5", "firefox120"], sourcemap: true },
  plugins: [serviceWorker(), errorBox()],
});
