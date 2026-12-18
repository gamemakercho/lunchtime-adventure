import { launch } from "./lib.mjs";
import assert from "node:assert/strict";
const url = process.argv[2];
if (!url) throw new Error("테스트할 배포 URL이 필요합니다.");
const { page, shot, drag, wait, tap, close } = await launch(
  1366,
  768,
  url,
  false,
);
try {
  const expectScene = async (scene) =>
    page.waitForSelector('canvas[data-scene="' + scene + '"]', {
      timeout: 80000,
    });
  await expectScene("title");
  await shot("pc-title");
  await tap(680, 661);
  await expectScene("walk");
  await shot("pc-walk");
  await tap(1210, 56);
  await expectScene("pause");
  await tap(640, 401);
  await expectScene("walk");
  await expectScene("queue");
  await wait(1750);
  await shot("pc-queue");
  await tap((1774 - 832) * 0.955, 625);
  await expectScene("choose");
  await tap(984, 699);
  await expectScene("serve");
  await drag(640, 606, 566, 606);
  await wait(950);
  await shot("pc-serve");
  const urls = await page.evaluate(() =>
    performance.getEntriesByType("resource").map((a) => a.name),
  );
  assert.ok(
    urls.every((k) => k.startsWith(locationPrefix()) || k.startsWith("data:")),
  );
  function locationPrefix() {
    return url;
  }
  console.log("Subdirectory / PC", url, urls.length, "local assets OK");
} finally {
  await close();
}
