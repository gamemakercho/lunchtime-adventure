import { launch } from "./lib.mjs";
import assert from "node:assert/strict";
const { page, shot, read, tap, send, wait, close, drag } = await launch(
  1024,
  640,
  "http://127.0.0.1:5173/?milk",
);
const ready = () =>
  page.waitForFunction(() => window.inspect().milk.mode === "work");
const now = async () => (await read()).milk.current;
try {
  await ready();
  await send("Start", [282, 252]);
  await send("Move", [235, 252], [482, 252]);
  await send("Move", [240, 252], [603, 252]);
  await send("Cancel");
  await wait(100);
  assert.deepEqual((await now()).flaps, { roofLeft: 0, roofRight: 0 });
  await send("Start", [282, 252]);
  await send("Move", [196, 252]);
  await page.setViewportSize({ width: 640, height: 1024 });
  await shot("portrait");
  await send("Cancel").catch(() => {});
  await page.setViewportSize({ width: 1024, height: 640 });
  await wait(200);
  assert.equal((await now()).flaps.roofLeft, 0);
  await drag(282, 252, 141, 470, 1);
  assert.equal((await now()).flaps.roofLeft, 0);
  await tap(1150, 735);
  for (const [x, y, X, Y] of [
    [482, 252, 593, 252],
    [282, 252, 171, 252],
    [382, 277, 382, 575],
    [382, 577, 382, 469],
    [382, 416, 938, 485],
  ]) {
    await tap(x, y);
    await tap(X, Y);
  }
  await wait(250);
  assert.equal((await now()).deposited, true);
  assert.equal((await now()).usedHint, true);
  await ready();
  await drag(389, 209, 389, 170);
  assert.ok((await now()).straw.pull < 1);
  await drag(389, 165, 389, 85);
  assert.equal((await now()).straw.removed, true);
  await drag(120, 485, 938, 485);
  await wait(260);
  assert.equal((await now()).straw.sorted, false);
  await drag(120, 485, 695, 521);
  await wait(200);
  for (const [x, y] of [
    [261, 296],
    [503, 296],
    [503, 576],
  ])
    await drag(x, y, x + (x < 382 ? -100 : 100), y);
  await drag(382, 279, 382, 580);
  await wait(260);
  assert.ok(!(await now()).pressMask.some(Boolean));
  await drag(382, 416, 938, 485);
  await wait(260);
  assert.equal((await now()).deposited, false);
  await drag(261, 576, 158, 576);
  await drag(382, 411, 382, 616);
  await wait(270);
  assert.ok(!(await now()).pressMask.some(Boolean));
  await drag(382, 280, 382, 420);
  assert.ok((await now()).pressMask.filter(Boolean).length < 7);
  await tap(1210, 56);
  await tap(640, 495);
  await ready();
  assert.equal((await read()).result.count, 0);
  console.log(
    "cancel, rotation, two-touch, straw, incomplete carton, restart OK",
  );
} finally {
  await close();
}
