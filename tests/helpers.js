// Shared harness for browser tests. The only seam: the served game in a real browser.
// GAME_DIR picks what is served (default: the build in dist/). Randomness and time are
// controlled from outside, so a scenario always plays out the same way.
const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { after, before } = require("node:test");
const { chromium } = require("playwright");

const ROOT = path.join(__dirname, "..");
const GAME_DIR = path.resolve(ROOT, process.env.GAME_DIR || "dist");
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png" };

let browser, server, baseUrl;

function setup({ args = [] } = {}) {
  before(async () => {
    server = http.createServer((req, res) => {
      const url = decodeURIComponent(req.url.split("?")[0]);
      const file = path.join(GAME_DIR, url === "/" ? "index.html" : url);
      fs.readFile(file, (err, buf) => {
        if (err) return res.writeHead(404).end();
        res.writeHead(200, { "Content-Type": TYPES[path.extname(file)] || "application/octet-stream" }).end(buf);
      });
    });
    await new Promise((done) => server.listen(0, "127.0.0.1", done));
    baseUrl = "http://127.0.0.1:" + server.address().port + "/";
    browser = await chromium.launch({ headless: true, channel: process.env.CI ? "chrome" : undefined, args: ["--disable-accelerated-2d-canvas", ...args] });
  });
  after(async () => {
    await browser?.close();
    server?.close();
  });
}

// storage: { key: value } put in localStorage before the game starts.
async function play(t, { query = "", storage = {}, seed = 1, viewport = { width: 1280, height: 900 } } = {}) {
  const context = await browser.newContext({ viewport, serviceWorkers: "block", timezoneId: "UTC" });
  t.after(() => context.close());
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await page.addInitScript(
    ({ storage, seed }) => {
      let s = seed >>> 0;
      Math.random = () => {
        s = (s + 0x6d2b79f5) >>> 0;
        let x = Math.imul(s ^ (s >>> 15), 1 | s);
        x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
        return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
      };
      if (!sessionStorage.getItem("seeded")) {
        sessionStorage.setItem("seeded", "1");
        for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, typeof v === "string" ? v : JSON.stringify(v));
      }
    },
    { storage, seed },
  );
  await page.clock.install({ time: new Date("2026-01-15T12:00:00Z") });
  await page.clock.pauseAt(new Date("2026-01-15T12:00:05Z"));
  // 20 frames a second is the game's largest time step: same game, far less drawing.
  await page.addInitScript(() => {
    window.requestAnimationFrame = (f) =>
      setTimeout(() => {
        f(performance.now());
        // Nothing is ever shown while the clock is faked, so make the canvas draw
        // now or the queued drawing piles up until the page runs out of memory.
        document.querySelector("#cv").getContext("2d").getImageData(0, 0, 1, 1);
      }, 50);
  });
  await page.goto(baseUrl + query);
  await page.clock.runFor(200);
  return { context, page, errors };
}

const click = async (page, selector) => {
  await page.locator(selector).first().click();
  await page.clock.runFor(50);
};

async function clickBoard(page, x, y) {
  const board = await page.locator("#cv").boundingBox();
  await page.mouse.click(board.x + (board.width * x) / 960, board.y + (board.height * y) / 600);
  await page.clock.runFor(50);
}

// What a player can see or keep. Canvas pixels differ between machines, so they
// are only compared when CANVAS_DIR points at goldens recorded on this machine.
async function observe(page) {
  return page.evaluate(() => {
    const text = (s) => document.querySelector(s)?.textContent.replace(/\s+/g, " ").trim();
    const shown = [...document.querySelectorAll("button, h2, #peek, #bank, #modeabout, #lb, #netmsg, dialog[open]")]
      .filter((e) => e.checkVisibility())
      .map((e) => e.textContent.replace(/\s+/g, " ").trim().slice(0, 300));
    const storage = {};
    for (const k of Object.keys(localStorage).sort()) storage[k] = JSON.parse(localStorage.getItem(k));
    return { lives: text("#lives"), coins: text("#coins"), wave: text("#wave"), shown, storage };
  });
}

function compare(file, value) {
  if (process.env.GOLDEN === "record") {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(value, null, 1) + "\n");
  } else assert.deepEqual(value, JSON.parse(fs.readFileSync(file, "utf8")));
}

// Snapshots for refactoring: GOLDEN=record saves what the game does now,
// GOLDEN=compare checks it still does exactly that (see HACKING.md). Otherwise
// this does nothing, so changing how the game plays does not fail any test.
async function golden(name, page) {
  if (!process.env.GOLDEN) return;
  const dir = path.join(__dirname, "golden");
  compare(path.join(dir, name + ".json"), JSON.parse(JSON.stringify(await observe(page))));
  const pixels = await page.evaluate(() => document.querySelector("#cv").toDataURL());
  compare(path.join(dir, name + ".canvas.json"), crypto.createHash("sha256").update(pixels).digest("hex"));
}

module.exports = { setup, url: () => baseUrl, newContext: (o) => browser.newContext(o), play, click, clickBoard, observe, golden };
