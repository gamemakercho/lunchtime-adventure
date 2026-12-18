import { launch } from "./lib.mjs";
import assert from "node:assert/strict";
const safe = !!process.env.SAFE;
const { page, shot, read, tap, drag, send, wait, close } = await launch(
  safe ? 1280 : 1024,
  safe ? 800 : 640,
);
const state = async () => await read();
const until = async (test) =>
  page.waitForFunction(test, undefined, { timeout: 85000 });
const click = async (id) => {
  const a = (await state()).buttons.find((b) => b.id === id);
  assert.ok(a, id + " absent");
  await tap(a.x, a.y);
};
async function shotState(n) {
  console.log(n, (await read()).phase, (await read()).result.count);
  await shot(n);
}
async function play() {
  await shotState("01-title");
  await click("sound");
  assert.equal((await read()).muted, true);
  await click("sound");
  await click("start");
  await send("Start", [1064, 709]);
  if (!safe) {
    await until(() => window.inspect().route.team[0].stop > 0);
    await shotState("02-warning");
    await send("End");
    await wait(200);
    await click("pause");
    await shot("pause");
    await click("resume");
    await send("Start", [1064, 709]);
    await until(() => window.inspect().route.stage === 1);
    await shotState("03-outdoor");
    await until(() => window.inspect().route.team[0].trip);
    await send("End");
    await shot("trip");
  } else {
    let down = true,
      photos = [false, false];
    while (true) {
      const s = await read(),
        r = s.route;
      if (r.stage === 2 || r.mode === "queue") break;
      if (down && r.team[0].speed > 73) {
        await send("End");
        down = false;
      }
      if (!down && r.team[0].speed < 65) {
        await send("Start", [1064, 709]);
        down = true;
      }
      if (!photos[r.stage] && r.team[0].at > r.stage * 1190 + 380 && !down) {
        photos[r.stage] = true;
        await shot(r.stage ? "03-outdoor" : "02-corridor");
      }
      await wait(37);
    }
    if (down) await send("End");
  }
  await until(() => window.inspect().route.stage === 2);
  await shotState("04-entry");
  await until(() => window.inspect().route.mode === "queue");
  await wait(1800);
  await shotState("05-queue");
  async function walkTo(where) {
    const r = (await read()).route;
    const x =
      where === "gap"
        ? 1318
        : 1090 + 76 * (4 + r.run.rank + (r.run.cut ? 4 : 1));
    await tap((x - r.sx) * r.scale, r.oy + 569 * r.scale);
  }
  if (!safe) {
    await walkTo("gap");
    await until(() => window.inspect().result.cut);
    await wait(2300);
    await shotState("06-correct");
  }
  await walkTo("end");
  await until(() => window.inspect().phase === "serve");
  await shotState("07-choice");
  await click(safe ? "gableTop" : "brickStraw");
  if (!safe) {
    await click("little");
    await click("alternative");
  }
  await shotState("08-serve");
  for (let i = 0; i < 9; i++) {
    const s = (await read()).meal,
      slot = s.run.meals.indexOf(""),
      food = ["egg", "spinach", "egg", "kimchi"][s.slot % 4];
    if (slot < 0) break;
    if (s.run.meals.includes(food)) {
      await click("pass");
      continue;
    }
    const X = [563, 727, 616, 693][s.slot % 4] - [-150, 0, 150][slot];
    await drag(s.x, 579, X, 579, 4);
    await wait(1100);
  }
  await shotState("09-served");
  await click("seatMap");
  await wait(1500);
  await shot("10-seat");
  await click("seat");
  await until(() => window.inspect().phase === "eat");
  await shotState("11-eat");
  if (safe) await click("pictures");
  for (let i = 0; i < 3; i++) {
    await click("bite" + i);
    await wait(550);
  }
  await shot("12-music");
  await wait(850);
  await click("endMeal");
  await until(() => window.inspect().milk?.mode === "work");
  async function drop() {
    await drag(382, 416, 938, 482, 5);
    await wait(280);
  }
  async function fourPacks(practice = false) {
    for (let i = 0; i < 4; i++) {
      if (i === 3 && practice) {
        await until(() => window.inspect().milk.mode === "choose");
        await click("brickStraw");
      }
      if (i === 2) {
        await until(() => window.inspect().milk.mode === "find");
        const group = (await state()).milk.group;
        const j = group.findIndex(
          (m) =>
            !m.straw.sorted ||
            Object.values(m.flaps).includes(0) ||
            m.pressMask.includes(false) ||
            Object.values(m.finishFolds).includes(0),
        );
        await tap(130 + j * 210, 423);
      }
      await until(() => window.inspect().milk.mode === "work");
      if (!practice) await shotState("13-round" + i);
      const m = (await state()).milk.current;
      if (i === 3 && !safe) {
        await click("leave");
        await click("help");
        await drag(382, 416, 938, 482);
        await wait(250);
        assert.equal((await read()).milk.current.deposited, false);
      }
      if (!m.straw.removed) {
        await drag(389, 209, 389, 110, 4);
        await drag(120, 485, 695, 521, 6);
        await wait(180);
      }
      for (const [k, v] of Object.entries(m.flaps))
        if (v === 0) {
          const x = k.endsWith("Left") ? 261 : 503,
            y = k.startsWith("bottom") ? 576 : k.startsWith("roof") ? 252 : 296;
          await drag(x, y, x + (x > 382 ? 110 : -110), y, 4);
        }
      if (m.pressMask.includes(false)) await drag(382, 275, 382, 584);
      if (Object.values(m.finishFolds).includes(0))
        await drag(382, 578, 382, 466, 4);
      await drop();
      assert.ok((await read()).milk.current.deposited);
    }
    await click("lid");
    if (!practice) await shotState("14-closed");
    await click("finish");
  }
  await fourPacks();
  await wait(1440);
  await shot("15-back");
  await click("back");
  await until(() => window.inspect().phase === "return");
  await shotState("16-return");
  await drag(330, 606, 1047, 273);
  await shot("17-retry");
  assert.equal((await read()).result.returnMistake, true);
  if ((await read()).result.left.length) await drag(270, 674, 190, 267);
  await drag(668, 599, 521, 271);
  await drag(866, 599, 521, 271);
  await shot("18-stack");
  await drag(330, 606, 1047, 273);
  await until(() => window.inspect().phase === "result");
  await shotState("19-result");
  const s = (await read()).result;
  console.log(s.stars, s.rank, s.independent, s.walkErrors);
  assert.equal(s.independent, safe);
  assert.ok(s.count <= 10 && s.count >= 8);
  if (safe) {
    assert.equal(s.count, 10);
    assert.equal(s.rank, 1);
    await click("practice");
    await fourPacks(true);
    await until(() => window.inspect().phase === "result");
    assert.deepEqual((await read()).result, s);
    console.log("Practice score and record unchanged");
  }
  await click("friend");
  assert.equal((await read()).result.count, 0);
  assert.equal((await read()).result.milk.length, 0);
  await shot("20-friend");
  assert.notEqual((await read()).result.runId, s.runId);
  assert.equal((await read()).result.choice, null);
}
try {
  await play();
} catch (e) {
  await shot("error");
  console.error(e);
  console.log((await read()).phase, (await read()).result);
  process.exitCode = 1;
} finally {
  await close();
}
