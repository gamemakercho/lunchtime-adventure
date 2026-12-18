import { createServer } from "vite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const server = await createServer({
  configFile: false,
  optimizeDeps: { noDiscovery: true, include: [] },
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
});
try {
  const {
    configure,
    canDeposit,
    coverage,
    carton,
    white,
    banana,
    step,
    gesture,
    project,
    snap,
    repairPuzzle,
    actionKey,
  } = await server.ssrLoadModule("/src/model.ts");
  const { walk } = await server.ssrLoadModule("/src/route.ts");
  const rules = JSON.parse(readFileSync("public/school.json", "utf8"));
  configure(rules);
  function complete(initial) {
    let m = initial;
    assert.equal(canDeposit(m, m.targetId), false);
    let actions = 0;
    while (step(m) !== "drop") {
      assert.ok(++actions <= 8);
      const key = actionKey(m);
      if (key === "sort") m.straw.sorted = true;
      else {
        const a = gesture(m, key);
        m = project(m, key, a, { x: a.x + a.dx, y: a.y + a.dy });
        assert.ok(snap(m, key));
      }
    }
    assert.ok(canDeposit(m, m.targetId));
    assert.ok(!canDeposit(m, "trash"));
    m.deposited = true;
    assert.ok(!canDeposit(m, m.targetId));
  }
  for (const kind of [white, banana]) {
    complete(carton(kind, "full"));
    for (let at = 0; at < 3; at++)
      for (const defect of kind === banana
        ? ["pull", "open", "press", "fold"]
        : ["open", "press", "fold"]) {
        const group = repairPuzzle(kind, at, defect);
        assert.equal(group.filter((m) => canDeposit(m, m.targetId)).length, 2);
        assert.equal(step(group[at]), defect);
        complete(group[at]);
      }
  }
  for (let i = 0; i < 300; i++)
    complete(repairPuzzle().find((m) => step(m) !== "drop"));
  const m = carton(white, "test", true);
  m.pressMask.fill(false, 6);
  assert.equal(coverage(m), 0.75);
  assert.ok(!canDeposit(m, "milk"));
  m.pressMask[6] = true;
  assert.ok(canDeposit(m, "milk"));
  for (const fps of [30, 60, 90, 120]) {
    for (const speed of [72, 95]) {
      const w = {
        at: 0,
        speed,
        risk: 0,
        stop: 0,
        stops: 0,
        stable: 0,
        warned: false,
        trip: false,
      };
      for (let i = 0; i < fps * 10; i++) {
        w.speed = speed;
        walk(w, 1 / fps);
      }
      assert.equal(w.stops > 0, speed === 95);
    }
  }
  rules.preparedStates.brickStraw.straw = false;
  rules.requiredFlaps.brickStraw = ["bottomLeft", "bottomRight"];
  rules.requiredFinish.brickStraw = [];
  rules.destinations.brickStraw = "brick";
  configure(rules);
  complete(carton(banana, "custom"));
  console.log(
    "Carton gates, 21 repair combinations, 300 random repairs, rule variation and walking simulation passed.",
  );
} finally {
  await server.close();
}
