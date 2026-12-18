import Phaser from "phaser";
import "@fontsource/jua";
import {
  begin,
  buttons,
  hit,
  hold,
  btn,
  zone,
  sprite,
  box,
  panel,
  txt,
  backgrounds,
  pics,
  sprites,
  type Pt,
} from "./art";
import { unlock, toggle, muted, music } from "./sound";
import { configure, newRun, result } from "./model";
import { Milk } from "./milk";
import { Meal } from "./meal";
import { Route } from "./route";
import { diary } from "./diary";
let phase = "route",
  route: Route,
  meal: Meal;
function go(id: string) {
  cancel();
  phase = id;
  milk = undefined;
  if (id === "serve") meal = new Meal(run, go);
  if (id === "result")
    window.dispatchEvent(
      new CustomEvent("lunch-result", { detail: result(run) }),
    );
  if (id === "eat") meal.startEating();
  if (id === "return") meal.startReturn();
  if (id === "seat" || id === "back") {
    phase = "route";
    route.map(id);
  }
  if (id === "milk" || id === "practice")
    milk = new Milk(run, id === "practice", () => {
      if (id === "practice") {
        cancel();
        phase = "result";
        milk = undefined;
      } else go("back");
    });
}
function down(p: Pt) {
  if (milk) milk.down(p);
  else if (phase !== "route" && phase !== "result") meal.down(p);
  else origin = p;
}
let origin: Pt | undefined;
function move(p: Pt) {
  if (milk) milk.move(p);
  else if (phase !== "route" && phase !== "result") meal.move(p);
}
function up(p: Pt) {
  if (milk) milk.up(p);
  else if (
    phase === "route" &&
    origin &&
    Math.hypot(p.x - origin.x, p.y - origin.y) < 28
  )
    route.tap(p);
  else if (phase !== "result" && phase !== "route") meal.up(p);
  origin = undefined;
}

const density = Math.min(
  1.5625,
  Math.max(
    1,
    Math.min(innerWidth / 1280, innerHeight / 800) * devicePixelRatio,
  ),
);
let run = newRun(),
  clock = 0,
  milk: Milk | undefined,
  paused = false,
  ready = false;
let pointer: number | undefined, pressed: string | undefined;
const landscape = () => innerWidth > innerHeight;
function reset() {
  run = newRun();
  route = new Route(run, go);
  meal = new Meal(run, go);
  go("route");
  paused = false;
  if (import.meta.env.DEV && location.search === "?milk") go("milk");
}
function cancel() {
  pointer = undefined;
  pressed = undefined;
  hold("");
  milk?.cancel();
  meal?.cancel();
  origin = undefined;
}
function action(id: string) {
  if (id === "pause" || id === "resume") {
    paused = !paused;
    return;
  }
  if (id === "restart") {
    reset();
    return;
  }
  if (id === "sound") {
    toggle();
    return;
  }
  if (id === "friend" || id === "again") {
    reset();
    if (id === "again") route.action("start");
    return;
  }
  if (id === "practice") {
    go("practice");
    return;
  }
  if (milk) milk.action(id);
  else if (phase === "route") route.action(id);
  else if (phase !== "result") meal.action(id);
}
function bind(canvas: HTMLCanvasElement) {
  const point = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) * 1280) / r.width,
      y: ((e.clientY - r.top) * 800) / r.height,
    };
  };
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (pointer !== undefined || !landscape() || e.button !== 0 || !ready)
      return;
    e.preventDefault();
    unlock();
    canvas.setPointerCapture(e.pointerId);
    const p = point(e);
    pointer = e.pointerId;
    pressed = hit(p);
    hold(pressed || "");
    if (!paused && !pressed) down(p);
  };
  canvas.onpointermove = (e) => {
    if (pointer === e.pointerId && !paused && !pressed) move(point(e));
  };
  canvas.onpointerup = (e) => {
    if (pointer !== e.pointerId) return;
    const id = pressed,
      p = point(e);
    pointer = undefined;
    pressed = undefined;
    hold("");
    if (id) {
      if (hit(p) === id) action(id);
    } else if (!paused) up(p);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = (e) => {
    if (pointer === e.pointerId) cancel();
  };
  window.addEventListener("resize", cancel);
  window.addEventListener("blur", cancel);
  document.addEventListener("visibilitychange", () => {
    cancel();
    if (
      document.hidden &&
      ready &&
      !(phase === "route" && route.mode === "title")
    )
      paused = true;
  });
}
function paint(game: Phaser.Game, delta: number) {
  if (!ready || !landscape()) return;
  const dt = paused ? 0 : Math.min(0.065, delta / 1000);
  const view = paused
    ? "pause"
    : phase === "route"
      ? route.mode
      : milk
        ? milk.mode
        : phase === "serve"
          ? meal.stage
          : phase;
  if (game.canvas.dataset.scene !== view) game.canvas.dataset.scene = view;
  clock += dt;
  if (dt) music(clock, !!milk);
  const g = game.canvas.getContext("2d")!;
  g.save();
  g.setTransform(
    game.canvas.width / 1280,
    0,
    0,
    game.canvas.height / 800,
    0,
    0,
  );
  begin(g, clock);
  if (milk) milk.render();
  else if (phase === "route") route.render(dt);
  else if (phase === "result") diary(run);
  else meal.render(dt);
  for (const [id, x] of [
    ["sound", 1122],
    ["pause", 1210],
  ] as const) {
    sprite(id, x, 56, 72, 72);
    zone(id, x, 56, 79, 79);
  }
  if (muted) {
    g.save();
    g.translate(1122, 56);
    g.rotate(-0.8);
    box(0, 0, 69, 7, "#cc483d");
    g.restore();
  }
  if (paused) {
    buttons.length = 0;
    box(640, 400, 1280, 800, "#31253596");
    panel(640, 400, 542, 374);
    txt("잠깐 쉬어요", 640, 298, 46);
    btn("resume", "계속하기", 640, 400, 376, 86, true);
    btn("restart", "처음부터", 640, 495, 376, 77);
  }
  g.restore();
}
async function boot() {
  const load = document.getElementById("load")!;
  configure(await (await fetch("./school.json")).json());
  const assets = [
    ...new Set([
      backgrounds.table,
      "assets/production/ui.png",
      "assets/production/characters.png",
      "assets/rabbit.png",
      "assets/bear-cat.png",
      "assets/squirrel-owl.png",
      "assets/production/white-milk.png",
      "assets/production/props.png",
      backgrounds.corridor,
      ...Object.values(backgrounds),
      ...Object.values(sprites).map((a) => a.file),
    ]),
  ];
  const read = async (k: string) => {
    const im = new Image();
    im.src = "./" + k;
    await im.decode();
    pics[k] = im;
  };
  await Promise.all([
    ...assets.slice(0, 9).map(read),
    document.fonts.load("30px Jua", "점심시간 대소동"),
  ]);
  class Lunch extends Phaser.Scene {
    create() {
      const game = this.game;
      bind(game.canvas);
      game.canvas.setAttribute("aria-label", "점심시간 대소동");
      game.events.on("postrender", () => paint(game, game.loop.delta));
    }
  }
  new Phaser.Game({
    type: Phaser.CANVAS,
    width: Math.round(1280 * density),
    height: Math.round(800 * density),
    audio: { noAudio: true },
    input: { mouse: false, touch: false, keyboard: false },
    scene: Lunch,
    banner: false,
    backgroundColor: "#fbe3b3",
  });
  await Promise.all(assets.slice(9).map(read));
  load.remove();
  reset();
  ready = true;
  if (import.meta.env.DEV)
    Object.assign(window, {
      inspect: () => ({
        phase,
        route,
        meal,
        milk,
        result: result(run),
        paused,
        muted,
        buttons,
        clock,
      }),
    });
}
boot().catch((e) => {
  console.error(e);
  document.getElementById("load")!.textContent =
    "그림을 불러오지 못했어요. 새로고침해 주세요.";
});
