import { launch } from "./lib.mjs";
import assert from "node:assert/strict";
const { page, read, shot, drag, wait, tap, close, send } = await launch(
  1280,
  800,
  "http://127.0.0.1:5173/?milk",
);
const state = async () => (await read()).milk;
const cur = async () => (await state()).current;
await shot("milk-intro");
await page.waitForFunction(() => window.inspect().milk.mode === "work");
await shot("white");
await drag(282, 252, 405, 252);
await tap(282, 252);
await tap(282, 252);
assert.equal((await cur()).flaps.roofLeft, 0);
await drag(282, 252, 235, 252);
assert.ok((await cur()).flaps.roofLeft < 1);
await shot("partial");
await drag(263, 252, 165, 252);
assert.equal((await cur()).flaps.roofLeft, 1);
await shot("left");
await drag(382, 290, 382, 580);
await wait(250);
assert.ok(!(await cur()).pressMask.some(Boolean));
await drag(482, 252, 585, 252);
await shot("open");
await send("Start", [382, 275]);
await send("Move", [382, 452]);
await shot("press");
await send("Cancel");
assert.ok(!(await cur()).pressMask.some(Boolean));
await drag(382, 275, 382, 461);
await drag(382, 438, 382, 591);
await shot("base");
await drag(382, 578, 382, 460);
await wait(320);
await shot("flat");
await drag(382, 416, 1170, 521);
await wait(300);
assert.ok((await cur()).corrected);
await shot("wrong");
async function drop() {
  await drag(382, 416, 931, 482);
  await wait(1320);
}
await drop();
await shot("banana");
await drag(389, 209, 389, 110);
await shot("straw");
await drag(382, 416, 938, 485);
await wait(250);
assert.ok(!(await cur()).deposited);
await drag(120, 485, 695, 521);
await wait(170);
for (const y of [296, 576])
  for (const x of [503, 261]) {
    await drag(x, y, x + (x > 382 ? 110 : -110), y);
    if (x === 503 && y === 296) await shot("one");
  }
await shot("flaps");
await drag(382, 278, 382, 590);
await shot("pressed");
await drag(382, 578, 382, 465);
await wait(300);
await shot("banana-flat");
await drop();
await shot("find");
const group = (await state()).group;
const i = group.findIndex(
  (m) =>
    !m.straw.sorted ||
    Object.values(m.flaps).includes(0) ||
    m.pressMask.includes(false) ||
    Object.values(m.finishFolds).includes(0),
);
await tap(130 + i * 210, 423);
await shot("fix");
const m = await cur();
console.log("repair", m);
if (!m.straw.removed) {
  await drag(389, 209, 389, 110);
  await drag(120, 485, 695, 521);
  await wait(180);
}
for (const [k, v] of Object.entries(m.flaps))
  if (v === 0) {
    const x = k.endsWith("Left") ? 261 : 503,
      y = k.startsWith("bottom") ? 576 : k.startsWith("roof") ? 252 : 296;
    await drag(x, y, x + (x > 382 ? 110 : -110), y);
  }
if (m.pressMask.includes(false)) await drag(382, 275, 382, 584);
if (Object.values(m.finishFolds).includes(0)) await drag(382, 578, 382, 466);
await drop();
await tap(205, 602);
await shot("own");
await drag(482, 252, 585, 252);
await drag(282, 252, 162, 252);
await drag(382, 275, 382, 584);
await drag(382, 578, 382, 463);
await drag(382, 416, 930, 480);
await wait(250);
await shot("lid");
await tap(938, 409);
await shot("closed");
console.log((await read()).result);
assert.equal((await read()).result.count, 4);
await close();
