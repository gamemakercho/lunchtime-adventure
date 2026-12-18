import { launch } from "./lib.mjs";
import assert from "node:assert/strict";
const { page, read, shot, drag, wait, tap, close } = await launch(
  1366,
  768,
  "http://127.0.0.1:5173/?milk",
  false,
  async (page) => {
    await page.route("**/school.json", async (route) => {
      const res = await route.fetch(),
        data = await res.json();
      data.destinations.brickStraw = "brick";
      data.destinationLabels.milk = "지붕팩";
      await route.fulfill({ json: data });
    });
  },
);
const ready = () =>
  page.waitForFunction(() => window.inspect().milk.mode === "work");
try {
  await ready();
  await drag(480, 252, 590, 252);
  await drag(282, 252, 180, 252);
  await drag(382, 275, 382, 588);
  await drag(382, 578, 382, 450);
  await wait(320);
  await drag(382, 416, 1094, 485);
  await wait(250);
  assert.equal((await read()).milk.current.deposited, false);
  await shot("pc-split-wrong");
  await drag(382, 416, 820, 485);
  await ready();
  await drag(389, 209, 389, 110);
  await wait(320);
  await drag(120, 485, 698, 259);
  await wait(200);
  for (const y of [296, 576])
    for (const x of [503, 261]) await drag(x, y, x + (x > 382 ? 110 : -110), y);
  await drag(382, 275, 382, 588);
  await drag(382, 578, 382, 450);
  await wait(380);
  await shot("pc-split");
  await drag(382, 416, 1094, 485);
  await wait(250);
  assert.equal((await read()).result.count, 2);
  console.log("Mouse, 1366 × 768, split destination check passed");
} finally {
  await close();
}
