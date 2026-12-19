// Two real pages connect over WebRTC. The ntfy.sh message board they use to
// find each other is replaced with one held in memory.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { setup, newContext, url } = require("./helpers");

setup({ args: ["--disable-features=WebRtcHideLocalIpsWithMdns"] });

const board = new Map();
const posted = [];
async function fakeNtfy(context) {
  let open = true;
  context.on("close", () => (open = false));
  await context.route(/https:\/\/ntfy\.sh\/.*/, async (route) => {
    const url = new URL(route.request().url());
    const [, topic, kind] = url.pathname.split("/");
    const headers = { "Access-Control-Allow-Origin": "*" };
    if (route.request().method() === "POST") {
      board.set(topic, route.request().postData());
      posted.push(topic.slice(-1));
      return route.fulfill({ status: 200, headers, body: "{}" });
    }
    // Stop waiting when the test ends, or a failed test would keep the run alive forever.
    if (kind === "sse") while (open && !board.has(topic)) await new Promise((r) => setTimeout(r, 100));
    if (!open) return;
    // like the real board, a topic with nothing posted yet has no messages
    const line = board.has(topic) ? JSON.stringify({ event: "message", message: board.get(topic) }) : "";
    return route.fulfill(kind === "sse" ? { status: 200, headers, contentType: "text/event-stream", body: "data: " + line + "\n\n" } : { status: 200, headers, body: line + "\n" });
  });
}

test("a guest joins with the code, builds a gadget and sees the host's wave", async (t) => {
  const open = async () => {
    const context = await newContext({ serviceWorkers: "block" });
    t.after(() => context.close());
    await fakeNtfy(context);
    await context.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.goto(url());
    await page.locator("#hcoop").click();
    return { page, errors };
  };
  const host = await open();
  await host.page.locator("#netcreate").click();
  await host.page.waitForFunction(() => /^[A-Z0-9]{5}$/.test(document.querySelector("#netcode").textContent));
  const code = await host.page.locator("#netcode").textContent();
  // the code is shown before it is published, and a test types faster than a friend does
  await host.page.locator("#netmsg").filter({ hasText: "Tell your friend" }).waitFor();
  const guest = await open();
  await guest.page.locator("#netjoinbtn").click();
  await guest.page.locator("#netin").fill(code);
  await guest.page.locator("#netgo").click();
  try {
    await host.page.locator("#net").waitFor({ state: "hidden", timeout: 20000 });
    await guest.page.locator("#net").waitFor({ state: "hidden", timeout: 20000 });
  } catch (e) {
    // say how far the two got, since WebRTC failures are silent
    const says = (p) => p.locator("#netmsg").textContent();
    throw new Error(`no connection. host: "${await says(host.page)}" guest: "${await says(guest.page)}" posted: ${posted} errors: ${[...host.errors, ...guest.errors]}`);
  }

  await guest.page.locator('#shop button[data-t="pepper"]').click();
  const board = await guest.page.locator("#cv").boundingBox();
  await guest.page.mouse.click(board.x + (board.width * 500) / 960, board.y + (board.height * 100) / 600);
  const coins = (p) => p.locator("#coins").textContent();
  const before = await coins(host.page);
  await guest.page.waitForFunction((n) => document.querySelector("#coins").textContent !== n, before);
  await guest.page.locator("#go").click();
  await host.page.waitForFunction(() => document.querySelector("#wave").textContent === "1");
  await guest.page.waitForFunction(() => document.querySelector("#wave").textContent === "1");
  assert.deepEqual([...host.errors, ...guest.errors], []);
});
