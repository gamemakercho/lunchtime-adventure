import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdirSync } from "node:fs";
export async function launch(
  width = 1280,
  height = 800,
  url = "http://127.0.0.1:5173/",
  touch = true,
  configure,
) {
  const browser = await chromium.launch({
    channel: process.env.BROWSER || "chrome",
    headless: true,
    args: ["--autoplay-policy=no-user-gesture-required"],
  });
  const page = await browser.newPage({
    viewport: { width, height },
    hasTouch: touch,
    isMobile: touch,
  });
  const errors = [];
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(String(e));
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text());
      errors.push(m.text());
    }
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  if (configure) await configure(page);
  await page.goto(url);
  await page.waitForSelector("#load", { state: "detached", timeout: 15000 });
  const cd = await page.context().newCDPSession(page);
  const wait = (t) => page.waitForTimeout(t);
  await wait(250);
  const b = await page.locator("canvas").boundingBox();
  const point = (x, y) => ({
    x: b.x + (x * b.width) / 1280,
    y: b.y + (y * b.height) / 800,
  });
  const send = (type, ...pts) =>
    cd.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: pts.map(([x, y], id) => ({ ...point(x, y), id })),
    });
  async function tap(x, y) {
    const p = point(x, y);
    if (touch) await page.touchscreen.tap(p.x, p.y);
    else await page.mouse.click(p.x, p.y);
    await wait(88);
  }
  async function drag(x, y, X, Y, n = 8) {
    if (touch) await send("Start", [x, y]);
    else {
      const a = point(x, y);
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
    }
    for (let i = 1; i <= n; i++) {
      const a = x + ((X - x) * i) / n,
        b = y + ((Y - y) * i) / n;
      if (touch) await send("Move", [a, b]);
      else {
        const t = point(a, b);
        await page.mouse.move(t.x, t.y);
      }
    }
    if (touch) await send("End");
    else await page.mouse.up();
    await wait(70);
  }
  const read = () => page.evaluate(() => window.inspect());
  const shots = process.env.SHOTS || "../shots";
  mkdirSync(shots, { recursive: true });
  const shot = async (name) => {
    await wait(92);
    await page.screenshot({ path: shots + "/" + name + ".png" });
  };
  const close = async () => {
    await browser.close();
    assert.deepEqual(errors, []);
  };
  return {
    browser,
    page,
    read,
    tap,
    drag,
    send,
    shot,
    wait,
    close,
    point,
    errors,
  };
}
